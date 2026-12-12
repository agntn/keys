import { execFile } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { commandName } from "@agntn/tools/cli";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { beforeAll, describe, expect, it } from "vite-plus/test";
import { keysTools } from "../src/tools.ts";
import { bitcoinTestVectors, ethereumTestVectors } from "./fixtures.ts";

const execFileAsync = promisify(execFile);
const root = resolve(import.meta.dirname, "..");
const bin = resolve(root, "dist/cli.mjs");
const hook = resolve(root, "test/record-loads.mjs");

/** What one run of the built bin printed, how it exited, and which modules and packages it loaded. */
interface BinRun {
  readonly code: number;
  readonly modules: readonly string[];
  readonly packages: readonly string[];
  readonly stderr: string;
  readonly stdout: string;
}

/** The streams and exit code execFile attaches to a rejected run. */
interface FailedRun {
  readonly code: number;
  readonly stderr: string;
  readonly stdout: string;
}

/**
 * Reads the exit code and both streams off a rejected execFile call.
 *
 * @param {unknown} error - The rejection.
 * @returns {FailedRun} The run, when the rejection is a failed exit rather than a spawn error.
 */
function failedRun(error: unknown): FailedRun {
  if (
    !(error instanceof Error) ||
    !("code" in error) ||
    typeof error.code !== "number" ||
    !("stdout" in error) ||
    typeof error.stdout !== "string" ||
    !("stderr" in error) ||
    typeof error.stderr !== "string"
  ) {
    throw error;
  }
  return { code: error.code, stdout: error.stdout, stderr: error.stderr };
}

/**
 * The package directory a module URL sits in. pnpm's store paths nest node_modules, so the last
 * one counts.
 *
 * @param {string} url - A module URL the load hook reported.
 * @returns {string | undefined} The package name, or undefined outside node_modules.
 */
function packageOf(url: string): string | undefined {
  const dirs = url.match(/\/node_modules\/((?:@[^/]+\/)?[^/]+)\//gu);
  return dirs?.at(-1)?.replaceAll(/^\/node_modules\/|\/$/gu, "");
}

/**
 * Reads the module URLs a run loaded from the hook's report on stderr.
 *
 * @param {string} stderr - What the child wrote to stderr.
 * @returns {string[]} Every module URL the run loaded.
 */
function loadedModules(stderr: string): string[] {
  const report = /@loaded (\[.*\])/u.exec(stderr)?.[1];
  if (report === undefined) {
    throw new Error(`the load hook reported nothing: ${stderr}`);
  }
  const urls: unknown = JSON.parse(report);
  if (!Array.isArray(urls)) {
    throw new TypeError(`the load hook reported something other than a list: ${report}`);
  }
  return urls.map(String);
}

/**
 * Runs the built bin under the load hook. stdin is closed at once, because the server reads it until
 * it ends, and an unknown command exits 1 on purpose, so that run comes back too. `KEYS_DIST=1`
 * keeps the bundle, which a checkout would otherwise swap for the live source.
 *
 * @param {readonly string[]} args - Arguments for the bin.
 * @param {{ readonly dist?: boolean; readonly path?: string }} options - `dist: false` lets the checkout load the source; `path` runs another copy of the bin.
 * @returns {Promise<BinRun>} The exit code, stdout and the loaded modules and packages.
 */
async function runBin(
  args: readonly string[],
  { dist = true, path = bin }: { readonly dist?: boolean; readonly path?: string } = {},
): Promise<BinRun> {
  const { KEYS_DIST: _inherited, ...environment } = process.env;
  const pending = execFileAsync(process.execPath, ["--import", hook, path, ...args], {
    cwd: root,
    encoding: "utf8",
    env: dist ? { ...environment, KEYS_DIST: "1" } : environment,
    timeout: 10_000,
  });
  pending.child.stdin?.end();
  const { code, stdout, stderr } = await pending.then(
    (run) => ({ code: 0, ...run }),
    (error: unknown) => failedRun(error),
  );
  const modules = loadedModules(stderr);
  const packages = modules.map(packageOf).filter((name) => name !== undefined);
  return {
    code,
    modules,
    packages: [...new Set(packages)],
    stderr: stderr.replace(/\n@loaded .*\n$/u, ""),
    stdout,
  };
}

describe("keys usage paths", () => {
  beforeAll(() => {
    if (!existsSync(bin)) {
      throw new Error("dist/cli.mjs is missing, run pnpm build first");
    }
  });

  it.each([
    { args: ["--help"], code: 0, usage: "USAGE keys <command> [OPTIONS]" },
    { args: ["-h"], code: 0, usage: "USAGE keys <command> [OPTIONS]" },
    { args: ["mcp", "--help"], code: 0, usage: "USAGE keys mcp" },
    { args: ["address-get", "--help"], code: 0, usage: "USAGE keys address-get [OPTIONS]" },
    { args: ["no-such-command"], code: 1, usage: "" },
  ])("keys $args prints the usage without the server stack", async ({ args, code, usage }) => {
    const run = await runBin(args);
    expect(run.code).toBe(code);
    expect(run.stdout).toContain(usage);
    expect(run.packages).not.toContain("@modelcontextprotocol/server");
    expect(run.packages).not.toContain("@noble/curves");
    expect(run.packages).not.toContain("@scure/bip39");
  });

  it("keys lists one command per tool next to mcp", async () => {
    const { stdout } = await runBin(["--help"]);
    for (const tool of keysTools) expect(stdout).toContain(`  ${commandName(tool)} `);
    expect(stdout).toMatch(/^ {2}mcp {2,}Run the keys MCP server over stdio$/mu);
  });

  it("keys runs a tool with flags from its schema and refuses a bad one in one line", async () => {
    const key = ["--chain", "bitcoin", "--private-key", "00".repeat(31) + "01"];
    const text = await runBin(["wallet-derive", ...key]);
    const json = await runBin(["wallet-derive", ...key, "--json"]);
    const refused = await runBin(["wallet-derive", "--chain", "bitcoin", "--private-key", "zz"]);

    expect(text.code).toBe(0);
    expect(text.stdout).toContain("Address: 1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH");
    expect(JSON.parse(json.stdout)).toMatchObject({
      address: "1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH",
    });
    expect(refused).toMatchObject({ code: 1, stdout: "" });
    expect(refused.stderr).toMatch(/^Invalid arguments at --private-key: [^\n]*\n$/u);
  });

  it("keeps the original address alongside its EIP-55 spelling in JSON", async () => {
    const { address } = ethereumTestVectors;
    const run = await runBin([
      "address-validate",
      "--chain",
      "ethereum",
      "--address",
      address.toLowerCase(),
      "--json",
    ]);

    expect(JSON.parse(run.stdout)).toMatchObject({
      address: address.toLowerCase(),
      valid: true,
      checksumAddress: address,
    });
  });

  it("keeps the requested network and names the one that matched in JSON", async () => {
    const { testnet } = bitcoinTestVectors.addresses.p2pkh;
    const run = await runBin([
      "address-validate",
      "--chain",
      "bitcoin",
      "--address",
      testnet,
      "--json",
    ]);

    expect(JSON.parse(run.stdout)).toMatchObject({
      network: "mainnet",
      valid: false,
      otherNetwork: "testnet",
    });
  });

  it("keys takes the text to scan as a bare word", async () => {
    const run = await runBin(["bip39-text-scan", "Legal WINNER", "--limit", "1"]);

    expect(run).toMatchObject({ code: 0, stderr: "" });
    expect(run.stdout.split("\n").slice(1, 5)).toEqual([
      "Matches: 2, listing 1 from 0",
      "Spans: UTF-16 start-end, as slice takes them. Indices: zero-based, one-based",
      "0-5 Legal: legal (1019, 1020)",
      "Next offset: 1",
    ]);
  });

  it("keys takes the glued letters as a bare word", async () => {
    const run = await runBin(["bip39-words-segment", "carpetzoozoozoozoozoozoozoozooartworkable"]);

    expect(run).toMatchObject({ code: 0, stderr: "" });
    expect(run.stdout.split("\n").slice(1, 5)).toEqual([
      "Splits: 2",
      "Valid checksum: 1",
      "All passing splits, shortest phrases first:",
      "carpet zoo zoo zoo zoo zoo zoo zoo zoo art work able",
    ]);
  });

  it("keys mcp loads the server stack once it runs and the executors on the first call", async () => {
    const { code, packages } = await runBin(["mcp"]);
    expect(code).toBe(0);
    expect(packages).toContain("@modelcontextprotocol/server");
    expect(packages).not.toContain("@noble/curves");
  });

  it("keys mcp runs the live source from a checkout and the bundle under KEYS_DIST=1", async () => {
    const sourceRoot = new URL("../src/", import.meta.url).href;
    const live = await runBin(["mcp"], { dist: false });
    const bundled = await runBin(["mcp"]);

    expect(live.code).toBe(0);
    expect(live.modules).toContain(`${sourceRoot}mcp.ts`);
    expect(bundled.code).toBe(0);
    expect(bundled.modules.filter((url) => url.startsWith(sourceRoot))).toEqual([]);
  });

  it("keys mcp keeps the bundle when the package sits under node_modules", async () => {
    const cache = resolve(root, "node_modules/.cache");
    mkdirSync(cache, { recursive: true });
    const copy = mkdtempSync(join(cache, "keys-cli-"));
    try {
      for (const entry of ["dist", "src", "package.json"]) {
        cpSync(resolve(root, entry), join(copy, entry), { recursive: true });
      }
      const run = await runBin(["mcp"], { dist: false, path: join(copy, "dist/cli.mjs") });
      const copiedSource = pathToFileURL(join(copy, "src")).href;

      expect(run.code).toBe(0);
      expect(run.modules.filter((url) => url.startsWith(copiedSource))).toEqual([]);
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  });

  it("keys mcp runs the live source in a checkout with production dependencies only", async () => {
    const copy = mkdtempSync(join(tmpdir(), "keys-prod-"));
    try {
      for (const entry of ["dist", "src", "package.json"]) {
        cpSync(resolve(root, entry), join(copy, entry), { recursive: true });
      }
      const manifest: unknown = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
      const dependencies =
        typeof manifest === "object" && manifest !== null && "dependencies" in manifest
          ? Object.keys(manifest.dependencies ?? {})
          : [];
      for (const name of dependencies) {
        mkdirSync(join(copy, "node_modules", name, ".."), { recursive: true });
        symlinkSync(resolve(root, "node_modules", name), join(copy, "node_modules", name));
      }
      const run = await runBin(["mcp"], { dist: false, path: join(copy, "dist/cli.mjs") });
      const copiedSource = pathToFileURL(join(copy, "src")).href;

      expect(run.code).toBe(0);
      expect(run.modules).toContain(`${copiedSource}/mcp.ts`);
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  });
});

/* Connects to `keys mcp`, where `dist: false` lets the checkout serve `src/`. */
async function connect(
  dist: boolean,
  mode: "legacy" | Readonly<{ pin: "2026-07-28" }>,
): Promise<Client> {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] =>
        entry[0] !== "KEYS_DIST" && entry[0] !== "NODE_OPTIONS" && entry[1] !== undefined,
    ),
  );
  const client = new Client(
    { name: "keys-test", version: "1.0.0" },
    { versionNegotiation: { mode } },
  );
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [bin, "mcp"],
      env: dist ? { ...env, KEYS_DIST: "1" } : env,
      stderr: "ignore",
    }),
  );
  return client;
}

describe("keys mcp protocol versions", () => {
  const builds = [
    { from: "source", dist: false },
    { from: "bundle", dist: true },
  ];
  const toolNames = keysTools.map((tool) => tool.name);

  it.each(builds)("lets a client pinned to 2026 listen, from the $from", async ({ dist }) => {
    const client = await connect(dist, { pin: "2026-07-28" });
    try {
      expect(client.getNegotiatedProtocolVersion()).toBe("2026-07-28");
      const subscription = await client.listen({ toolsListChanged: true });
      expect((await client.listTools()).tools.map((tool) => tool.name)).toEqual(toolNames);
      await subscription.close();
    } finally {
      await client.close();
    }
  });

  it.each(builds)("still opens a 2025 client with initialize, from the $from", async ({ dist }) => {
    const client = await connect(dist, "legacy");
    try {
      expect(client.getNegotiatedProtocolVersion()).toMatch(/^2025-/u);
      expect((await client.listTools()).tools.map((tool) => tool.name)).toEqual(toolNames);
    } finally {
      await client.close();
    }
  });
});
