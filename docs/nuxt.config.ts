import { resolve } from "node:path";
import { keysTheme } from "./shiki-theme";

/** Bundled from the checkout's sources: no dist/ needed, imports resolve from the root. */
const librarySource = resolve(import.meta.dirname, "../src");

/** What src/index.ts and src/tools.ts import at runtime, resolved from the root's node_modules. */
const libraryDependencies = [
  "@agntn/ciphers",
  "@agntn/curves",
  "@agntn/encodings",
  "@agntn/hashes",
  "@agntn/tools",
  "@noble/curves",
  "@scure/bip32",
  "@scure/bip39",
  "micro-key-producer",
];

/** Every subpath src/ imports, dynamic ones too, so dev bundles them up front, not on demand. */
const libraryEntries = [
  "@agntn/curves/bip340",
  "@agntn/curves/brainpoolp256r1",
  "@agntn/curves/brainpoolp384r1",
  "@agntn/curves/brainpoolp512r1",
  "@agntn/curves/ed25519",
  "@agntn/curves/ed448",
  "@agntn/curves/p256",
  "@agntn/curves/p384",
  "@agntn/curves/p521",
  "@agntn/curves/secp256k1",
  "@agntn/curves/sr25519",
  "@agntn/encodings/armor",
  "@agntn/encodings/base32",
  "@agntn/encodings/base64",
  "@agntn/encodings/base58",
  "@agntn/encodings/base85",
  "@agntn/encodings/bech32",
  "@agntn/encodings/rlp",
  "@agntn/hashes",
  "@noble/curves/ed25519.js",
  "@noble/curves/secp256k1.js",
  "@scure/bip32",
  "@scure/bip39",
  "@scure/bip39/wordlists/czech.js",
  "@scure/bip39/wordlists/english.js",
  "@scure/bip39/wordlists/french.js",
  "@scure/bip39/wordlists/italian.js",
  "@scure/bip39/wordlists/japanese.js",
  "@scure/bip39/wordlists/korean.js",
  "@scure/bip39/wordlists/portuguese.js",
  "@scure/bip39/wordlists/simplified-chinese.js",
  "@scure/bip39/wordlists/spanish.js",
  "@scure/bip39/wordlists/traditional-chinese.js",
  "micro-key-producer/slip10.js",
];

export default defineNuxtConfig({
  extends: ["docus"],
  alias: {
    "@agntn/keys": resolve(librarySource, "index.ts"),
  },
  vite: {
    resolve: {
      /** Bare imports in ../src resolve upwards from the importer and skip docs/node_modules. */
      dedupe: libraryDependencies,
    },
    optimizeDeps: {
      include: libraryEntries,
    },
  },
  devtools: { enabled: false },
  telemetry: false,
  site: {
    url: "https://keys.agntn.dev",
    name: "@agntn/keys",
  },
  /** Keyspace has no markdown twin, so agents get the page itself, not a `/raw` 404. */
  agentDiscovery: {
    excludePrefixes: { extend: ["/keyspace"] },
  },
  /** Docus lists `content/` only and leaves app routes out, so the Vue pages come from here. */
  sitemap: {
    sources: ["/api/__sitemap__/pages"],
  },
  llms: {
    domain: "https://keys.agntn.dev",
    title: "@agntn/keys",
    description:
      "Keys to addresses to signatures on a whole pile of chains from a mnemonic or from nothing at all",
    sections: [
      {
        title: "MCP Server",
        description: "The tools of `keys mcp` and the page tools of this site over Streamable HTTP.",
        links: [
          {
            title: "MCP endpoint",
            href: "https://keys.agntn.dev/mcp",
            description:
              "Add it to any MCP client as an HTTP server, for example `claude mcp add --transport http keys https://keys.agntn.dev/mcp`.",
          },
        ],
      },
      {
        title: "Explorer",
        links: [
          {
            title: "Keyspace",
            href: "https://keys.agntn.dev/keyspace",
            description:
              "Walk secp256k1 private keys in the browser and derive addresses for every chain in the package",
          },
        ],
      },
      /** Left alone, agent discovery lumps guide and chains together and calls the landing `/`. */
      {
        title: "Guide",
        contentCollection: "docs",
        contentFilters: [{ field: "path", operator: "LIKE", value: "/guide%" }],
      },
      {
        title: "Blockchains",
        contentCollection: "docs",
        contentFilters: [{ field: "path", operator: "LIKE", value: "/blockchains%" }],
      },
    ],
  },
  icon: {
    /** The token set's PEPE is a different coin. */
    customCollections: [
      {
        prefix: "keys",
        icons: {
          pep: {
            width: 24,
            height: 24,
            body: '<path fill="currentColor" fill-rule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 1 0 0-22ZM8 6h5a4.5 4.5 0 0 1 0 9h-2.5v3H8zm2.5 2.5v4H13a2 2 0 1 0 0-4z"/>',
          },
        },
      },
    ],
    clientBundle: {
      icons: [
        "keys:pep",
        "lucide:arrow-down",
        "lucide:arrow-left",
        "lucide:arrow-right",
        "lucide:arrow-up",
        "lucide:arrow-up-right",
        "lucide:book-open",
        "lucide:boxes",
        "lucide:check",
        "lucide:check-circle",
        "lucide:chevron-down",
        "lucide:chevron-left",
        "lucide:chevron-right",
        "lucide:chevrons-up-down",
        "lucide:circle-help",
        "lucide:circle-plus",
        "lucide:copy",
        "lucide:cpu",
        "lucide:dices",
        "lucide:expand",
        "lucide:key",
        "lucide:key-round",
        "lucide:link",
        "lucide:loader-circle",
        "lucide:map-pin",
        "lucide:plus",
        "lucide:shield-alert",
        "lucide:wallet",
        "simple-icons:github",
        "simple-icons:npm",
        "token:ada",
        "token:apt",
        "token:atom",
        "token:base",
        "token:bch",
        "token:bsv",
        "token:btc",
        "token:btg",
        "token:dash",
        "token:dcr",
        "token:dot",
        "token:doge",
        "token:eth",
        "token:ltc",
        "token:sol",
        "token:sui",
        "token:ton",
        "token:trx",
        "token:xec",
        "token:xlm",
        "token:xmr",
        "token:near",
        "token:xrp",
        "token:zec",
        "vscode-icons:file-type-js",
        "vscode-icons:file-type-json",
        "vscode-icons:file-type-shell",
        "vscode-icons:file-type-typescript",
      ],
    },
  },
  colorMode: {
    preference: "dark",
  },
  app: {
    head: {
      link: [
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
      meta: [
        { name: "theme-color", media: "(prefers-color-scheme: dark)", content: "#0b0d10" },
        { name: "theme-color", media: "(prefers-color-scheme: light)", content: "#eef1f4" },
        { name: "apple-mobile-web-app-title", content: "keys" },
        { property: "og:locale", content: "en_US" },
        { name: "author", content: "oritwoen" },
      ],
    },
  },
  ogImage: {
    defaults: {
      alt: "@agntn/keys. Keys to addresses to signatures on a whole pile of chains",
    },
  },
  nitro: {
    preset: "cloudflare_module",
    /**
     * One MCP SDK in the worker. The toolkit builds its server from one copy and `agents` checks it
     * with `instanceof` against another. pnpm splits them by the peers each one resolves.
     */
    alias: {
      "@modelcontextprotocol/sdk": resolve(
        import.meta.dirname,
        "node_modules/@modelcontextprotocol/sdk/dist/esm",
      ),
    },
    compatibilityDate: "2026-09-03",
    /** The library writes bigint literals, which have no es2019 form. The worker runs them as they are. */
    esbuild: { options: { target: "es2022" } },
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
  },
  /** Nuxt's own prerender option. The same keys under `nitro.prerender` are deprecated. */
  prerender: {
    crawlLinks: true,
    routes: ["/", "/keyspace", "/sitemap.xml", "/robots.txt", "/llms.txt", "/llms-full.txt"],
  },
  typescript: {
    /** Types only: src/tools.ts and the /mcp adapter see one `ToolDefinition`, the copy here. */
    serverTsConfig: {
      compilerOptions: {
        paths: {
          "@agntn/tools": ["../node_modules/@agntn/tools/dist/index.d.mts"],
          "@agntn/tools/toolkit": ["../node_modules/@agntn/tools/dist/toolkit.d.mts"],
        },
      },
    },
  },
  compatibilityDate: "2026-09-03",
  /** Fonts live in public/fonts and app/assets/fonts.css, where nuxt-og-image reads them from. */
  css: ["~/assets/fonts.css"],
  fonts: {
    families: [
      { name: "Figtree", provider: "local", weights: [400, 500] },
      { name: "Fira Code", provider: "local", weights: [400, 500] },
    ],
  },
  content: {
    database: {
      type: "d1",
      bindingName: "DB",
    },
    build: {
      markdown: {
        highlight: {
          // One theme of CSS variables for both modes; app.css gives the variables their light and dark values.
          theme: {
            default: keysTheme,
            light: keysTheme,
            dark: keysTheme,
          },
        },
      },
    },
  },
});
