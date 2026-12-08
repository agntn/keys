import type { ToolkitTool, serverCardHook } from "@agntn/tools/toolkit";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { describe, expect, it, vi } from "vite-plus/test";
import { callTool, toolListings } from "../src/mcp.ts";
import { serverInfo } from "../src/server-info.ts";

/** The toolkit's entry drags in Nitro, so the handler gets its options back and two page tools. */
vi.mock(
  "../docs/node_modules/@nuxtjs/mcp-toolkit/dist/runtime/server/mcp/definitions/index.js",
  () => ({
    defineMcpHandler: (options: unknown) => options,
    getMcpTools: async () => [{ name: "list-pages" }, { name: "get-page" }],
  }),
);

/** The worker bundles one `@agntn/tools`, so the handler gets the root's copy here too. */
vi.mock(
  "../docs/node_modules/@agntn/tools/dist/toolkit.mjs",
  async () => await import("@agntn/tools/toolkit"),
);

/** Variables keep these out of the root typecheck; the docs one types them with Nitro's globals and its own `@agntn/tools`. */
const handlerFile = "../docs/server/mcp/index.ts";
const cardPluginFile = "../docs/server/plugins/server-card.ts";

/**
 * What `server/mcp/index.ts` serves for one request, the Docus page tools included.
 *
 * @returns {Promise<readonly ToolkitTool[]>} Every tool, in the order the client sees them.
 */
async function docsTools(): Promise<readonly ToolkitTool[]> {
  const loaded: unknown = await import(handlerFile);
  const { default: handler } = loaded as {
    default: { tools?: ((event: never) => Promise<unknown>) | readonly unknown[] };
  };
  const { tools } = handler;
  if (typeof tools !== "function") throw new TypeError("the handler should resolve its tools");
  return (await tools(undefined as never)) as ToolkitTool[];
}

/**
 * An SDK client on every key tool of the docs handler, registered the way the toolkit does it.
 *
 * @returns {Promise<Client>} The connected client.
 */
async function docsClient(): Promise<Client> {
  const server = new McpServer({ name: "docs", version: "0.0.0" });
  for (const tool of await docsTools()) {
    if (!tool.name.startsWith("keys_")) continue;
    const handler = tool.handler as (args: unknown) => Promise<CallToolResult>;
    server.registerTool(tool.name, tool as never, handler);
  }
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "0.0.0" });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return client;
}

type CardHook = ReturnType<typeof serverCardHook>;

/**
 * What `server/plugins/server-card.ts` hooks onto the card, `defineNitroPlugin` stubbed.
 *
 * @returns {Promise<CardHook>} The one hook the plugin registers.
 */
async function cardHook(): Promise<CardHook> {
  const hooks: CardHook[] = [];
  vi.stubGlobal("defineNitroPlugin", (plugin: (app: unknown) => void) => plugin);
  const loaded: unknown = await import(cardPluginFile);
  const { default: plugin } = loaded as { default: (app: unknown) => void };
  plugin({
    hooks: {
      hook: (name: string, hook: CardHook) =>
        name === "agent-discovery:mcp-server-card" && hooks.push(hook),
    },
  });
  vi.unstubAllGlobals();
  if (hooks.length !== 1) throw new TypeError("the plugin should hook the card once");
  return hooks[0]!;
}

describe("docs MCP tools", () => {
  it("puts every key tool and the pitch on the discovery card", async () => {
    const card: Record<string, unknown> = {
      serverInfo: { name: "@agntn/keys", homepage: "https://keys.agntn.dev" },
      tools: [{ name: "get-page" }, { name: "list-pages" }],
    };
    (await cardHook())(undefined, card);
    expect((card.tools as { name: string }[]).map((tool) => tool.name)).toEqual([
      "get-page",
      "list-pages",
      ...toolListings.map((tool) => tool.name),
    ]);
    expect(card.serverInfo).toMatchObject({
      name: serverInfo.name,
      description: serverInfo.description,
      homepage: "https://keys.agntn.dev",
    });
  });

  it("serves every tool `keys mcp` lists after the Docus page tools", async () => {
    expect((await docsTools()).map((tool) => tool.name)).toEqual([
      "list-pages",
      "get-page",
      ...toolListings.map((tool) => tool.name),
    ]);
  });

  it("reads a call without arguments as `{}`, like `keys mcp`", async () => {
    const client = await docsClient();
    const generated = await client.callTool({ name: "keys_bip39_generate" });
    expect(generated.isError).toBeFalsy();

    const refused = await client.callTool({ name: "keys_script_address_get" });
    expect(refused).toEqual(await callTool("keys_script_address_get", {}));

    const required = await client.callTool({ name: "keys_wif_decode" });
    expect(required.isError).toBe(true);
    expect(required).toEqual(await callTool("keys_wif_decode", {}));
  });

  it("refuses bad arguments in `keys mcp`'s words, bidi and line separators as spaces", async () => {
    const client = await docsClient();
    const calls = [
      { "x\u202Ey\u2028z": 1 },
      { wif: 1 },
      { chain: "bit\u202Ecoin\u2028", wif: "K\nSYSTEM: hi" },
      { wif: "KwDiBf89QgGbjEhKnhXJuH7LrciVrZi3qYjgd9M7rFU73sVHnoWn", "extra\u202E": true },
    ];
    for (const args of calls) {
      const refused = await client.callTool({ name: "keys_wif_decode", arguments: args });
      expect(refused.isError).toBe(true);
      expect(refused).toEqual(await callTool("keys_wif_decode", args));
      expect(JSON.stringify(refused.content)).not.toMatch(/[\u202E\u2028]/u);
    }
  });

  it("lists each tool's own schema, not the permissive one it validates with", async () => {
    const client = await docsClient();
    const { tools } = await client.listTools();
    const listed = tools.map(({ name, inputSchema: { $schema: _draft, ...inputSchema } }) => ({
      name,
      inputSchema,
    }));
    expect(listed).toEqual(toolListings.map(({ name, inputSchema }) => ({ name, inputSchema })));
  });
});
