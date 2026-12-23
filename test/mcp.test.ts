import { existsSync, readFileSync } from "node:fs";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { base64 } from "@agntn/encodings/base64";
import { hex } from "@agntn/encodings/hex";
import {
  entropyProfileVectors,
  bip137MessageVectors,
  bip39TestVectors,
  anyTextVectors,
  colemanMnemonicVectors,
  pbkdf2RoundsVectors,
  bitcoinMessageVectors,
  bitcoinTestVectors,
  electrumOldVectors,
  electrumVectors,
  ethereumTestVectors,
  evmRecoverTestVectors,
  tronTestVectors,
  publicKeyEncodingVector,
  litecoinTestVectors,
  bitcoinCashTestVectors,
  bitcoinGoldTestVectors,
  bitcoinSVTestVectors,
  dashTestVectors,
  zcashTestVectors,
  eCashTestVectors,
  xrplTestVectors,
  nearTestVectors,
  cosmosTestVectors,
  dogecoinTestVectors,
  pepecoinTestVectors,
  decredTestVectors,
  stellarTestVectors,
  wifTestVectors,
  localizedMnemonicVectors,
  bip39WordOrderVector,
  bip39WordRepairVectors,
  bip39TextScanVectors,
  bip39WordSegmentVectors,
  bip39EntropyWalletVector,
  invalidChecksumPuzzle,
  slip132PrivateKey,
  secp256k1TestVectors,
  ed25519TestVectors,
  slip132Vectors,
  bip38Vectors,
  bip32ParentVector,
  bip85RsaVectors,
  bip85Vectors,
  hdScanVectors,
  slip10WalletVectors,
  brainwalletInput,
  brainwalletVectors,
  plainBrainwalletVectors,
  warpWalletVectors,
  storeVectors,
  arweaveVectors,
  openpgpVectors,
  bip322Vectors,
  reusedNonceVector,
  knownNonceVectors,
  transactionVectors,
  evmTransactionVectors,
  descriptorVectors,
  cashMultisigVector,
  multisigVector,
  solanaProgramAddressVectors,
  solanaTestVectors,
} from "./fixtures.ts";
import Bitcoin from "../src/blockchains/bitcoin.ts";
import { callTool, createMcpServer, toolListings } from "../src/mcp.ts";
import { serverInfo } from "../src/server-info.ts";
import { getMasterKeyFromSeed } from "../src/utils/bip32/index.ts";
import {
  TOOL_ADDRESS_TYPES_BY_CHAIN,
  TOOL_CHAINS,
  TOOL_NAMES,
  TOOL_NETWORKS,
  MAX_MNEMONIC_LENGTH,
} from "../src/tool-parameters.ts";
import { BIP39_LANGUAGES, loadWordlist as loadBIP39Wordlist } from "../src/utils/bip39/index.ts";
import { scanSchemes } from "../src/utils/hd-scan.ts";
import { decode as decodeWIF, encode as encodeWIF } from "../src/utils/wif/index.ts";

const openConnections: Array<{ close(): Promise<void> }> = [];

async function connectTestClient(): Promise<Client> {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const server = createMcpServer();
  const client = new Client({ name: "keys-test", version: "1.0.0" });
  openConnections.push(client, server);
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return client;
}

function text(content: unknown): string {
  return (content as Array<{ type: string; text?: string }>)
    .map((item) => (item.type === "text" ? (item.text ?? "") : ""))
    .join("");
}

afterEach(async () => {
  await Promise.all(openConnections.splice(0).map((connection) => connection.close()));
});

describe("keys MCP server", () => {
  it("introduces itself with a description and icons the site serves", async () => {
    const client = await connectTestClient();

    expect(client.getServerVersion()).toEqual(serverInfo);
    for (const icon of serverInfo.icons) {
      const file = new URL(`../docs/public${new URL(icon.src).pathname}`, import.meta.url);
      expect(existsSync(file), icon.src).toBe(true);
    }
  });

  it.each([1, 12, 24, 100])("labels both indices once for a %i-word lookup", async (size) => {
    const client = await connectTestClient();
    const words = Array.from({ length: size }, (_, index) => (index % 2 === 0 ? "ZOO" : "eleven"));
    const result = await client.callTool({
      name: "keys_bip39_words_lookup",
      arguments: { words },
    });
    expect(result.isError).not.toBe(true);
    expect(text(result.content).split("\n")).toEqual([
      "Language: english",
      "Indices: zero-based, one-based",
      ...Array.from({ length: size }, (_, index) =>
        index % 2 === 0 ? "zoo: 2047, 2048" : "eleven: not in BIP39",
      ),
    ]);
  });

  it("derives an explicitly selected Electrum wallet through MCP", async () => {
    const client = await connectTestClient();
    const vector = electrumVectors[0];
    const result = await client.callTool({
      name: "keys_electrum_wallet_derive",
      arguments: { mnemonic: vector.mnemonic, path: vector.path },
    });
    expect(result.isError).not.toBe(true);
    expect(text(result.content)).toContain(vector.address);
    expect(text(result.content)).toContain("Scheme: electrum");
    expect(text(result.content)).not.toContain(vector.mnemonic);
    for (const args of [
      { mnemonic: "secret-phrase", path: vector.path },
      { mnemonic: vector.mnemonic, path: vector.path, passphrase: false },
    ]) {
      const failed = await client.callTool({
        name: "keys_electrum_wallet_derive",
        arguments: args,
      });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).not.toContain("secret-phrase");
    }
  });
  it("derives an old Electrum seed by change and index through MCP", async () => {
    const client = await connectTestClient();
    const [vector] = electrumOldVectors;
    const child = vector.children[1];
    const result = await client.callTool({
      name: "keys_electrum_wallet_derive",
      arguments: { mnemonic: vector.mnemonic, change: child.change, index: child.index },
    });
    expect(result.isError).not.toBe(true);
    expect(text(result.content)).toBe(
      [
        "Scheme: electrum",
        "Seed type: old",
        "Chain: bitcoin (mainnet)",
        `Master public key: ${vector.masterPublicKey}`,
        `Change: ${child.change}`,
        `Index: ${child.index}`,
        `Public key: ${child.publicKey}`,
        `Address: ${child.address}`,
      ].join("\n"),
    );
    for (const [args, message] of [
      [{ mnemonic: vector.mnemonic, change: 2 }, "change"],
      [{ mnemonic: vector.mnemonic, path: "m/0/0" }, "Old Electrum seeds have no BIP32 path"],
    ] as const) {
      const failed = await client.callTool({
        name: "keys_electrum_wallet_derive",
        arguments: args,
      });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(message);
      expect(text(failed.content)).not.toContain(vector.mnemonic);
    }
  });

  it("derives a BIP39 seed through MCP", async () => {
    const client = await connectTestClient();
    const result = await client.callTool({
      name: "keys_bip39_seed_derive",
      arguments: { mnemonic: bip39TestVectors.mnemonic },
    });
    expect(result.isError).not.toBe(true);
    expect(text(result.content)).toContain(bip39TestVectors.seed);
  });

  it("rejects invalid seed inputs without echoing secrets through MCP", async () => {
    const client = await connectTestClient();
    for (const args of [
      { mnemonic: "abandon ".repeat(12).trim() },
      { mnemonic: "unknown-secret" },
      { mnemonic: bip39TestVectors.mnemonic, passphrase: false },
      { mnemonic: bip39TestVectors.mnemonic, language: "unknown-secret" },
      { mnemonic: bip39TestVectors.mnemonic, extra: "unknown-secret" },
    ]) {
      const result = await client.callTool({ name: "keys_bip39_seed_derive", arguments: args });
      expect(result.isError).toBe(true);
      expect(text(result.content)).not.toContain("unknown-secret");
    }
  });

  it("names the BIP39 check a seed input fails through MCP", async () => {
    const client = await connectTestClient();
    for (const [args, reason] of [
      [{ mnemonic: "abandon ".repeat(12).trim() }, "the checksum does not match"],
      [
        { mnemonic: bip39TestVectors.mnemonic, language: "french" },
        "word 12 is not in the french list",
      ],
    ] as const) {
      const result = await client.callTool({ name: "keys_bip39_seed_derive", arguments: args });
      expect(result.isError).toBe(true);
      expect(text(result.content)).toContain(`Invalid BIP39 mnemonic: ${reason}`);
      expect(text(result.content)).not.toContain("allowInvalidChecksum");
    }
  });

  it("runs PBKDF2 at the rounds an agent asks for through MCP", async () => {
    const client = await connectTestClient();
    const { mnemonic, passphrase, fingerprints } = pbkdf2RoundsVectors;
    const [{ rounds, fingerprint }] = fingerprints;

    const result = await client.callTool({
      name: "keys_bip39_seed_derive",
      arguments: { mnemonic, passphrase, rounds },
    });
    expect(result.isError).not.toBe(true);
    const seed = /Seed: ([0-9a-f]{128})/u.exec(text(result.content))?.[1] ?? "";
    expect(getMasterKeyFromSeed(hex.decode(seed)).fingerprint.toString(16).padStart(8, "0")).toBe(
      fingerprint,
    );
    expect(text(result.content)).toContain("Warning: Not BIP39's 2048 PBKDF2 rounds");

    const standard = await client.callTool({
      name: "keys_bip39_seed_derive",
      arguments: { mnemonic: bip39TestVectors.mnemonic, rounds: 2048 },
    });
    expect(text(standard.content)).toContain(`Seed: ${bip39TestVectors.seed}`);
    expect(text(standard.content)).not.toContain("Warning");

    for (const bad of [0, 10_000_001, 1.5, "2048"]) {
      const refused = await client.callTool({
        name: "keys_bip39_seed_derive",
        arguments: { mnemonic, rounds: bad },
      });
      expect(refused.isError).toBe(true);
      expect(text(refused.content)).not.toContain(mnemonic);
    }
  }, 30_000);

  it("stretches any text through MCP only when asked", async () => {
    const client = await connectTestClient();
    const [plain, salted] = anyTextVectors;
    const call = async (name: string, args: Readonly<Record<string, unknown>>) =>
      client.callTool({ name, arguments: args });

    const seed = await call("keys_bip39_seed_derive", {
      mnemonic: salted.text,
      passphrase: salted.passphrase,
      anyText: true,
    });
    expect(seed.isError).not.toBe(true);
    expect(text(seed.content)).toContain(`Seed: ${salted.seed}`);
    expect(text(seed.content)).toContain("Warning: Not a BIP39 phrase");

    const standard = await call("keys_bip39_seed_derive", {
      mnemonic: bip39TestVectors.mnemonic,
      anyText: true,
    });
    expect(text(standard.content)).toContain(`Seed: ${bip39TestVectors.seed}`);
    expect(text(standard.content)).not.toContain("Warning");

    const wallet = await call("keys_hd_wallet_derive", {
      chain: "bitcoin",
      mnemonic: plain.text,
      path: "m/44'/0'/0'/0/0",
      anyText: true,
    });
    expect(wallet.isError).not.toBe(true);
    expect(text(wallet.content)).toContain("Warning: Not a BIP39 phrase");
    const address = /Address: (\S+)/u.exec(text(wallet.content))?.[1];

    const scanned = await call("keys_hd_wallet_scan", {
      chain: "bitcoin",
      mnemonic: plain.text,
      address,
      anyText: true,
    });
    expect(text(scanned.content)).toContain("m/44'/0'/0'/0/0");
    expect(text(scanned.content)).toContain("Warning: Not a BIP39 phrase");

    const strictScan = await call("keys_hd_wallet_scan", {
      chain: "bitcoin",
      mnemonic: plain.text,
      address,
    });
    expect(strictScan.isError).toBe(true);
    expect(text(strictScan.content)).toContain("Invalid BIP39 mnemonic");

    for (const [name, args, message] of [
      ["keys_bip39_seed_derive", { mnemonic: plain.text }, "Invalid BIP39 mnemonic"],
      [
        "keys_hd_wallet_derive",
        { chain: "bitcoin", mnemonic: plain.text, path: "m/44'/0'/0'/0/0" },
        "Invalid BIP39 mnemonic",
      ],
      [
        "keys_hd_wallet_derive",
        { chain: "polkadot", mnemonic: plain.text, path: "m", anyText: true },
        "drop anyText",
      ],
      [
        "keys_hd_wallet_derive",
        { chain: "bitcoin", mnemonic: "a".repeat(9217), path: "m/44'/0'/0'/0/0", anyText: true },
        "must not have more than 9216 characters",
      ],
    ] as const) {
      const refused = await call(name, args);
      expect(refused.isError).toBe(true);
      expect(text(refused.content)).toContain(message);
      expect(text(refused.content)).not.toContain(args.mnemonic);
    }
  });

  it("reads Coleman's lengths through MCP only when asked", async () => {
    const client = await connectTestClient();
    const [three, , six] = colemanMnemonicVectors;
    const call = async (name: string, args: Readonly<Record<string, unknown>>) =>
      client.callTool({ name, arguments: args });

    const strict = await call("keys_bip39_inspect", { mnemonic: three.mnemonic });
    expect(text(strict.content)).toContain("Valid BIP39: no");
    expect(text(strict.content)).toContain("Word count valid: no");

    const inspected = await call("keys_bip39_inspect", { mnemonic: three.mnemonic, coleman: true });
    expect(text(inspected.content)).toContain("Valid Coleman: yes");
    expect(text(inspected.content)).toContain("BIP39 length: no, only Coleman's tool reads it");
    expect(text(inspected.content)).toContain(`Entropy: ${three.entropy}`);

    const seed = await call("keys_bip39_seed_derive", {
      mnemonic: six.mnemonic,
      passphrase: six.passphrase,
      coleman: true,
    });
    expect(text(seed.content)).toContain(`Seed: ${six.seed}`);
    expect(text(seed.content)).toContain("Warning: Not a BIP39 length");

    const encoded = await call("keys_bip39_entropy_encode", {
      entropy: six.entropy,
      coleman: true,
    });
    expect(text(encoded.content)).toContain(`Mnemonic: ${six.mnemonic}`);
    expect(text(encoded.content)).toContain("Warning: Not a BIP39 length");

    const wallet = await call("keys_hd_wallet_derive", {
      chain: "bitcoin",
      entropy: three.entropy,
      path: "m/44'/0'/0'/0/0",
      coleman: true,
    });
    expect(wallet.isError).not.toBe(true);
    expect(text(wallet.content)).toContain("Warning: Not a BIP39 length");
    const address = /Address: (\S+)/u.exec(text(wallet.content))?.[1];

    const scanned = await call("keys_hd_wallet_scan", {
      chain: "bitcoin",
      mnemonic: three.mnemonic,
      address,
      coleman: true,
    });
    expect(text(scanned.content)).toContain("m/44'/0'/0'/0/0");
    expect(text(scanned.content)).toContain("Warning: Not a BIP39 length");

    for (const [name, args, message] of [
      [
        "keys_bip39_seed_derive",
        { mnemonic: three.mnemonic },
        "3 words, expected 12, 15, 18, 21 or 24",
      ],
      ["keys_bip39_entropy_encode", { entropy: three.entropy }, "coleman takes any multiple of 4"],
      [
        "keys_hd_wallet_derive",
        { chain: "polkadot", mnemonic: three.mnemonic, path: "m", coleman: true },
        "Polkadot reads BIP39 lengths only",
      ],
      ["keys_bip39_inspect", { mnemonic: three.mnemonic, coleman: "yes" }, "coleman"],
      [
        "keys_hd_wallet_scan",
        {
          chain: "bitcoin",
          mnemonic: three.mnemonic,
          address: "1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH",
        },
        "3 words, expected 12, 15, 18, 21 or 24",
      ],
    ] as const) {
      const failed = await call(name, args);
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(message);
    }
  });

  it("takes back the longest phrase Coleman's lengths spell through MCP", async () => {
    const client = await connectTestClient();
    let longest = 0;
    for (const language of BIP39_LANGUAGES) {
      const words = await loadBIP39Wordlist(language);
      const word = Math.max(...words.map((entry) => Array.from(entry).length));
      longest = Math.max(longest, word * 768 + 767);
    }
    expect(MAX_MNEMONIC_LENGTH).toBeGreaterThanOrEqual(longest);

    const encoded = await client.callTool({
      name: "keys_bip39_entropy_encode",
      arguments: { entropy: "00".repeat(1024), coleman: true },
    });
    const mnemonic = /Mnemonic: ([a-z ]+)/u.exec(text(encoded.content))?.[1];
    expect(mnemonic?.length).toBeGreaterThan(4096);
    const seed = await client.callTool({
      name: "keys_bip39_seed_derive",
      arguments: { mnemonic, coleman: true },
    });
    expect(text(seed.content)).toMatch(/Seed: [0-9a-f]{128}/u);
    const scanned = await client.callTool({
      name: "keys_hd_wallet_scan",
      arguments: {
        chain: "bitcoin",
        mnemonic,
        address: "1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH",
        indices: 1,
        accounts: 1,
        coleman: true,
      },
    });
    expect(scanned.isError).not.toBe(true);
    expect(text(scanned.content)).toContain("Warning: Not a BIP39 length");
  });

  it("converts public keys through MCP and rejects invalid points", async () => {
    const client = await connectTestClient();
    const { compressed, uncompressed } = publicKeyEncodingVector;
    for (const [publicKey, flag, expected] of [
      [compressed, false, uncompressed],
      [uncompressed, true, compressed],
    ] as const) {
      const result = await client.callTool({
        name: "keys_secp256k1_public_key_convert",
        arguments: { publicKey, compressed: flag },
      });
      expect(result.isError).not.toBe(true);
      expect(JSON.parse(text(result.content))).toEqual({ publicKey: expected, compressed: flag });
    }
    for (const args of [
      { publicKey: "02" + "ff".repeat(32) },
      { publicKey: compressed, compressed: "false" },
      { publicKey: compressed, chain: "bitcoin" },
    ]) {
      const result = await client.callTool({
        name: "keys_secp256k1_public_key_convert",
        arguments: args,
      });
      expect(result.isError).toBe(true);
    }
  });

  it("encodes and inspects localized mnemonics through MCP", async () => {
    const client = await connectTestClient();
    for (const { language, entropy, mnemonic } of localizedMnemonicVectors) {
      const encoded = await client.callTool({
        name: "keys_bip39_entropy_encode",
        arguments: { language, entropy },
      });
      expect(encoded.isError).not.toBe(true);
      expect(text(encoded.content)).toContain(`Language: ${language}`);
      expect(text(encoded.content)).toContain(`Mnemonic: ${mnemonic}`);
      const inspected = await client.callTool({
        name: "keys_bip39_inspect",
        arguments: { language, mnemonic },
      });
      expect(inspected.isError).not.toBe(true);
      expect(text(inspected.content)).toContain(`Language: ${language}`);
      expect(text(inspected.content)).toContain(`Entropy: ${entropy}`);
      expect(text(inspected.content)).toContain("Word count valid: yes");
      expect(text(inspected.content)).toContain("Wordlist valid: yes");
      expect(text(inspected.content)).toContain("Checksum valid: yes");
    }
    const generated = await client.callTool({
      name: "keys_bip39_generate",
      arguments: { language: "japanese", words: 15 },
    });
    expect(generated.isError).not.toBe(true);
    const mnemonic = /Mnemonic: ([^\n]+)/u.exec(text(generated.content))?.[1];
    expect(mnemonic?.split("\u3000")).toHaveLength(15);
    const inspected = await client.callTool({
      name: "keys_bip39_inspect",
      arguments: { language: "japanese", mnemonic },
    });
    expect(text(inspected.content)).toContain("Valid BIP39: yes");
    for (const [name, args] of [
      ["keys_bip39_generate", {}],
      ["keys_bip39_inspect", { mnemonic }],
      ["keys_bip39_entropy_encode", { entropy: "00".repeat(16) }],
    ] as const) {
      const result = await client.callTool({
        name,
        arguments: { ...args, language: "unsupported-secret" },
      });
      expect(result.isError).toBe(true);
      expect(text(result.content)).not.toContain("unsupported-secret");
    }
  });

  it("generates fresh mnemonics with a default length through MCP", async () => {
    const client = await connectTestClient();
    const mnemonics: string[] = [];
    for (const args of [{}, {}, { words: 24 }]) {
      const result = await client.callTool({ name: "keys_bip39_generate", arguments: args });
      expect(result.isError).not.toBe(true);
      const mnemonic = /Mnemonic: ([a-z ]+)/.exec(text(result.content))?.[1];
      if (!mnemonic) throw new Error("Missing mnemonic");
      expect(mnemonic.split(" ")).toHaveLength(args.words ?? 12);
      expect(text(result.content)).toContain("Never use it for real funds");
      const inspected = await client.callTool({
        name: "keys_bip39_inspect",
        arguments: { mnemonic },
      });
      expect(text(inspected.content)).toContain("Valid BIP39: yes");
      mnemonics.push(mnemonic);
    }
    expect(new Set(mnemonics).size).toBe(3);
    const listed = await client.listTools();
    expect(
      listed.tools.find((tool) => tool.name === "keys_bip39_generate")?.annotations,
    ).toMatchObject({ readOnlyHint: false, idempotentHint: false, openWorldHint: false });
    for (const args of [{ words: 13 }, { words: "12" }, { words: null }, { extra: true }]) {
      const result = await client.callTool({ name: "keys_bip39_generate", arguments: args });
      expect(result.isError).toBe(true);
    }
  });

  it.each(wifTestVectors)("converts $chain $network WIF through MCP", async (vector) => {
    const client = await connectTestClient();
    const { chain, network, compressed, privateKey, wif } = vector;
    const encoded = await client.callTool({
      name: "keys_wif_encode",
      arguments: { chain, network, compressed, privateKey },
    });
    expect(encoded.isError).not.toBe(true);
    expect(JSON.parse(text(encoded.content))).toEqual({ chain, network, compressed, wif });
    const decoded = await client.callTool({
      name: "keys_wif_decode",
      arguments: { chain, network, wif },
    });
    expect(decoded.isError).not.toBe(true);
    expect(JSON.parse(text(decoded.content))).toEqual({ chain, network, compressed, privateKey });
  });

  it("rejects malformed WIF tool inputs without echoing secrets", async () => {
    const client = await connectTestClient();
    const secret = "burner-secret-not-valid-WIF";
    for (const args of [
      { chain: "ethereum", wif: secret },
      { chain: "bitcoin", wif: secret },
      { chain: "bitcoin", wif: "1".repeat(55) },
      { chain: "bitcoin", wif: "111", network: "unknown" },
      { chain: "bitcoin", wif: "111", extra: secret },
    ]) {
      const result = await client.callTool({ name: "keys_wif_decode", arguments: args });
      expect(result.isError).toBe(true);
      expect(text(result.content)).not.toContain(secret);
    }
    const vector = wifTestVectors[0];
    const wrongChain = await client.callTool({
      name: "keys_wif_decode",
      arguments: { chain: "litecoin", wif: vector.wif },
    });
    expect(wrongChain.isError).toBe(true);
    expect(text(wrongChain.content)).not.toContain(vector.wif);
  });

  it("reads a BIP38 header and checks an address through MCP", async () => {
    const client = await connectTestClient();
    const { encrypted: encryptedKey, address, inspection } = bip38Vectors[3];

    const response = await client.callTool({
      name: "keys_bip38_inspect",
      arguments: { encryptedKey, address },
    });
    expect(response.isError).not.toBe(true);
    expect(JSON.parse(text(response.content))).toEqual({ ...inspection, addressMatches: true });

    const omitted = await client.callTool({
      name: "keys_bip38_inspect",
      arguments: { encryptedKey: bip38Vectors[0].encrypted },
    });
    expect(JSON.parse(text(omitted.content))).toEqual(bip38Vectors[0].inspection);

    for (const [args, message] of [
      [
        { encryptedKey: encryptedKey.slice(0, -1) + "1" },
        "Invalid BIP38 base58 encoding or checksum",
      ],
      [{ encryptedKey: "0OIl" }, "Invalid arguments at /encryptedKey"],
      [{ encryptedKey, extra: true }, "Invalid arguments"],
    ] as const) {
      const failed = await client.callTool({ name: "keys_bip38_inspect", arguments: args });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(message);
    }
  });

  it("verifies an OpenPGP cleartext signature through MCP, identity kept apart", async () => {
    const client = await connectTestClient();
    const { signed, publicKey, fingerprint, subkey } = openpgpVectors.ed25519;

    const matched = await client.callTool({
      name: "keys_openpgp_verify",
      arguments: { message: signed, publicKey, fingerprint },
    });
    expect(matched.isError).not.toBe(true);
    expect(text(matched.content)).toMatch(
      new RegExp(
        `^Signature is valid \\(v4 EdDSALegacy Ed25519Legacy, SHA512\\)\nIdentity: match, .+\nPrimary key: ${fingerprint}\nSigning subkey: ${subkey}\nSigned: \\S+\nTrust: `,
        "u",
      ),
    );

    const altered = await client.callTool({
      name: "keys_openpgp_verify",
      arguments: { message: signed.replace("Ten words", "Ten wards"), publicKey },
    });
    expect(text(altered.content)).toMatch(
      /^Signature is invalid \(.+\): The text doesn't match what was signed\nIdentity: unchecked/u,
    );

    for (const [args, message] of [
      [
        { message: signed, publicKey, fingerprint: fingerprint.slice(-16) },
        "Invalid arguments at /fingerprint",
      ],
      [{ message: signed, publicKey: openpgpVectors.p256.publicKey }, `Signed by ${subkey}`],
      [
        {
          message: openpgpVectors.ed448.signedSha384,
          publicKey: openpgpVectors.ed448.publicKey,
        },
        "SHA384 is too short for this key, RFC 9580 asks for at least 512 bits",
      ],
      [
        { message: signed, publicKey: publicKey.replaceAll("PUBLIC", "PRIVATE") },
        "got a private key block",
      ],
    ] as const) {
      const result = await client.callTool({ name: "keys_openpgp_verify", arguments: args });
      expect(text(result.content)).toContain(message);
    }
  });

  it("inspects an OpenPGP key block through MCP without letting a user ID forge a line", async () => {
    const client = await connectTestClient();
    const { publicKey, fingerprint } = openpgpVectors.rsa;
    const result = await client.callTool({
      name: "keys_openpgp_inspect",
      arguments: { armor: publicKey },
    });
    expect(result.isError).not.toBe(true);
    expect(text(result.content)).toBe(
      `Primary key: ${fingerprint} (v4, RSA 3072, created 2026-10-20T11:31:00.000Z, certify, sign)\nUser ID: "RSA Tester <rsa@example.org>"`,
    );
  });

  it("derives an Arweave address through MCP from a keyfile or its modulus", async () => {
    const client = await connectTestClient();
    const [{ n, address }, other] = arweaveVectors;
    const keyfile = JSON.stringify({ kty: "RSA", n, e: "AQAB", d: "private-exponent" });

    const fromFile = await client.callTool({
      name: "keys_arweave_address_get",
      arguments: { key: keyfile, target: address },
    });
    expect(fromFile.isError).not.toBe(true);
    expect(text(fromFile.content)).toBe(`Address: ${address}\nTarget: match`);

    const fromModulus = await client.callTool({
      name: "keys_arweave_address_get",
      arguments: { key: n, target: other.address },
    });
    expect(text(fromModulus.content)).toBe(`Address: ${address}\nTarget: no match`);

    for (const [args, message] of [
      [{ key: '{"kty":"RSA","d":"private-exponent"' }, "Arweave keyfile must be valid JSON"],
      [{ key: JSON.stringify({ kty: "EC", d: "private-exponent" }) }, "must be an RSA JWK"],
      [{ key: `${n}=` }, "Arweave modulus must be unpadded base64url"],
      [{ key: n, target: `${address}:AAAAAA` }, "Invalid arguments at /target"],
      [{ key: "" }, "Invalid arguments at /key"],
    ] as const) {
      const failed = await client.callTool({ name: "keys_arweave_address_get", arguments: args });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(message);
      expect(text(failed.content)).not.toContain("private-exponent");
    }
  });

  it("opens a BIP38 key through MCP, with its WIF only on request", async () => {
    const client = await connectTestClient();
    const { encrypted: encryptedKey, passphrase, wif, address } = bip38Vectors[3];
    const privateKey = decodeWIF(wif, { chain: "bitcoin" }).privateKey;

    const opened = await client.callTool({
      name: "keys_bip38_decrypt",
      arguments: { encryptedKey, passphrase },
    });
    expect(opened.isError).not.toBe(true);
    expect(text(opened.content)).toMatch(
      new RegExp(
        `^BIP38: ec-multiply, uncompressed, lot 263183, sequence 1\nPassphrase: correct\nPublic key: 04[0-9a-f]{128}\nAddress: ${address}$`,
      ),
    );
    for (const secret of [wif, privateKey]) {
      expect(text(opened.content)).not.toContain(secret);
      expect(JSON.stringify(opened.structuredContent ?? {})).not.toContain(secret);
    }

    const revealed = await client.callTool({
      name: "keys_bip38_decrypt",
      arguments: { encryptedKey, passphrase, revealKey: true },
    });
    expect(text(revealed.content)).toBe(`${text(opened.content)}\nWIF: ${wif}`);

    const wrong = await client.callTool({
      name: "keys_bip38_decrypt",
      arguments: { encryptedKey, passphrase: "wrong", revealKey: true },
    });
    expect(wrong.isError).not.toBe(true);
    expect(text(wrong.content)).toBe(
      "BIP38: ec-multiply, uncompressed, lot 263183, sequence 1\nPassphrase: wrong, the address hash does not match",
    );

    for (const [args, message] of [
      [
        { encryptedKey: encryptedKey.slice(0, -1) + "1", passphrase },
        "Invalid BIP38 base58 encoding",
      ],
      [{ encryptedKey, passphrase: 42 }, "Invalid arguments at /passphrase"],
      [{ encryptedKey, passphrase, revealKey: "yes" }, "Invalid arguments at /revealKey"],
      [{ encryptedKey, passphrase, extra: true }, "Invalid arguments"],
    ] as const) {
      const failed = await client.callTool({ name: "keys_bip38_decrypt", arguments: args });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(message);
      expect(text(failed.content)).not.toContain(passphrase);
    }
  }, 30_000);

  it("opens a keystore through MCP without its private key, and reports a wrong password", async () => {
    const client = await connectTestClient();
    const { keystore, password, privateKey, publicKey, address } = storeVectors[3];
    const json = JSON.stringify(keystore);

    const opened = await client.callTool({
      name: "keys_store_decrypt",
      arguments: { keystore: json, password },
    });
    expect(opened.isError).not.toBe(true);
    expect(text(opened.content)).toBe(
      [
        "Keystore: version 3, scrypt (n 1024, r 8, p 1), aes-128-ctr",
        `Stored address: ${address}`,
        "Password: correct",
        `Public key: ${publicKey}`,
        `Address: ${address}`,
      ].join("\n"),
    );
    expect(text(opened.content)).not.toContain(privateKey);
    expect(JSON.stringify(opened.structuredContent ?? {})).not.toContain(privateKey);

    const wrong = await client.callTool({
      name: "keys_store_decrypt",
      arguments: { keystore: json, password: "wrong" },
    });
    expect(wrong.isError).not.toBe(true);
    expect(text(wrong.content)).toContain("Password: wrong, the MAC does not match");
    expect(text(wrong.content)).not.toContain("Public key");

    const costly = {
      ...keystore,
      Crypto: { ...keystore.Crypto, kdfparams: { ...keystore.Crypto.kdfparams, n: 2 ** 21 } },
    };
    for (const [args, message] of [
      [{ keystore: JSON.stringify(costly), password }, "N must be an integer from 2 to 1048576"],
      [{ keystore: "{]", password }, "Keystore must be valid JSON"],
      [{ keystore: json, password: 42 }, "Invalid arguments at /password"],
    ] as const) {
      const failed = await client.callTool({ name: "keys_store_decrypt", arguments: args });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(message);
      expect(text(failed.content)).not.toContain(password);
    }
  });

  it.each(brainwalletVectors)(
    "derives the $recipe.kdf brainwallet at $address through MCP without its private key",
    async ({ recipe, compressed, publicKey, address, privateKey }) => {
      const client = await connectTestClient();
      const { passphrase, salt } = brainwalletInput;
      const response = await client.callTool({
        name: "keys_brainwallet_derive",
        arguments: {
          passphrase,
          salt,
          saltEncoding: "utf8",
          compressed,
          ...recipe,
          target: address,
        },
      });
      expect(response.isError).not.toBe(true);
      expect(text(response.content).split("\n")).toEqual([
        "Chain: bitcoin (mainnet)",
        `Address type: legacy, ${compressed ? "compressed" : "uncompressed"}`,
        `Public key: ${publicKey}`,
        `Address: ${address}`,
        "Target: match",
      ]);
      expect(text(response.content)).not.toContain(privateKey);
      expect(text(response.content)).not.toContain(passphrase);
    },
  );

  it("reads a hex salt, a testnet and a target that differs through MCP", async () => {
    const client = await connectTestClient();
    const [vector, other] = brainwalletVectors;
    const { passphrase, saltHex } = brainwalletInput;
    const response = await client.callTool({
      name: "keys_brainwallet_derive",
      arguments: {
        passphrase,
        salt: saltHex,
        saltEncoding: "hex",
        compressed: vector.compressed,
        ...vector.recipe,
        network: "testnet",
        target: other.testnetAddress,
      },
    });
    expect(text(response.content)).toContain(`Address: ${vector.testnetAddress}`);
    expect(text(response.content)).toContain("Target: no match");
  });

  it.each(plainBrainwalletVectors)(
    "derives the plain $recipe.kdf brainwallet at $address through MCP without its private key",
    async ({ passphrase, recipe, chain, compressed, publicKey, address, privateKey }) => {
      const client = await connectTestClient();
      const response = await client.callTool({
        name: "keys_brainwallet_derive",
        arguments: { passphrase, ...recipe, chain, compressed, target: address.toLowerCase() },
      });
      expect(response.isError).not.toBe(true);
      expect(text(response.content).split("\n")).toEqual([
        `Chain: ${chain} (mainnet)`,
        ...(compressed === undefined
          ? []
          : [`Address type: legacy, ${compressed ? "compressed" : "uncompressed"}`]),
        `Public key: ${publicKey}`,
        `Address: ${address}`,
        `Target: ${chain === "ethereum" ? "match" : "no match"}`,
      ]);
      expect(text(response.content)).not.toContain(privateKey);
      expect(text(response.content)).not.toContain(passphrase);
    },
  );

  it("derives WarpWallet challenge 1 through MCP without its private key", async () => {
    const client = await connectTestClient();
    const [{ passphrase, salt, publicKey, address, privateKey }] = warpWalletVectors;
    const response = await client.callTool({
      name: "keys_brainwallet_derive",
      arguments: {
        passphrase,
        salt,
        saltEncoding: "utf8",
        kdf: "warpwallet",
        compressed: false,
        target: address,
      },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content).split("\n")).toEqual([
      "Chain: bitcoin (mainnet)",
      "Address type: legacy, uncompressed",
      `Public key: ${publicKey}`,
      `Address: ${address}`,
      "Target: match",
    ]);
    expect(text(response.content)).not.toContain(privateKey);
  }, 30_000);

  it("refuses a brainwallet recipe it cannot run exactly, echoing no secret", async () => {
    const client = await connectTestClient();
    const { passphrase, salt } = brainwalletInput;
    const base = { passphrase, salt, saltEncoding: "utf8", hashed: "hex", compressed: false };
    const scrypt = { kdf: "scrypt", N: 1024, r: 8, p: 1 };
    for (const [args, message] of [
      [{ ...base, ...scrypt, iterations: 1000 }, "scrypt does not take iterations"],
      [
        { ...base, kdf: "pbkdf2", iterations: 1000, digest: "sha256", N: 1024 },
        "pbkdf2 does not take N",
      ],
      [{ ...base, ...scrypt, N: 1000 }, "N must be a power of 2"],
      [{ ...base, ...scrypt, N: 2 ** 19, r: 8 }, "N * r must not exceed 2097152"],
      [{ ...base, kdf: "scrypt", N: 1024, r: 8 }, "p must be an integer"],
      [{ ...base, kdf: "pbkdf2", iterations: 1000 }, "digest must be one of sha256, sha512"],
      [{ ...base, ...scrypt, salt: "abc", saltEncoding: "hex" }, "Salt must be hex digit pairs"],
      [{ ...base, ...scrypt, N: 2 ** 21 }, "Invalid arguments at /N"],
      [{ ...base, ...scrypt, compressed: undefined }, "compressed must be a boolean"],
      [{ passphrase, kdf: "scrypt", N: 1024, r: 8, p: 1, compressed: false }, "needs a salt"],
      [{ ...base, kdf: "sha256" }, "sha256 does not take salt, saltEncoding, hashed"],
      [{ passphrase, kdf: "keccak256", N: 1024, compressed: false }, "keccak256 does not take N"],
      [{ ...base, kdf: "sha3_256" }, "sha3_256 does not take salt, saltEncoding, hashed"],
      [{ ...base, kdf: "warpwallet", N: 1024 }, "warpwallet does not take hashed, N"],
      [{ passphrase, kdf: "warpwallet", compressed: false }, "warpwallet needs a salt"],
      [{ passphrase, kdf: "sha256", chain: "ethereum", compressed: true }, "ethereum does not"],
      [{ passphrase, kdf: "sha256", chain: "solana" }, "Invalid arguments at /chain"],
    ] as const) {
      const failed = await client.callTool({ name: "keys_brainwallet_derive", arguments: args });
      expect(failed.isError, message).toBe(true);
      expect(text(failed.content)).toContain(message);
      expect(text(failed.content)).not.toContain(passphrase);
    }
  });

  it.each([
    "README.md",
    "CONTRIBUTING.md",
    "extensions/pi/README.md",
    "docs/DESIGN.md",
    "docs/content/1.guide/1.index.md",
    "docs/app/components/content/LandingHero.vue",
    "docs/app/components/content/LandingHome.vue",
    "docs/app/components/OgImage/Landing.takumi.vue",
  ])("leaves the tool count out of %s, which TOOL_NAMES owns", (file) => {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    expect(text).not.toMatch(/\b\d+ (?:agent |MCP )?tools\b/iu);
    expect(text).not.toMatch(/\b(?:nineteen|twenty|thirty)[a-z-]* (?:agent |MCP )?tools\b/iu);
    expect(text).not.toMatch(/value: "\d+", unit: "", note: "MCP/u);
  });

  it("advertises every keys tool with explicit safety annotations", async () => {
    const client = await connectTestClient();

    const response = await client.listTools();

    expect(response.tools.map((tool) => tool.name)).toEqual(TOOL_NAMES);
    expect(
      response.tools.find((tool) => tool.name === "keys_wallet_generate")?.annotations,
    ).toMatchObject({
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    });
    expect(
      response.tools.find((tool) => tool.name === "keys_message_sign")?.annotations,
    ).toMatchObject({
      readOnlyHint: false,
      destructiveHint: false,
      openWorldHint: false,
    });
    expect(
      response.tools.find((tool) => tool.name === "keys_address_validate")?.annotations,
    ).toMatchObject({
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false,
    });
  });

  it("derives a disposable Bitcoin address from a public mnemonic", async () => {
    const client = await connectTestClient();
    const mnemonic =
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";

    const response = await client.callTool({
      name: "keys_hd_wallet_derive",
      arguments: { chain: "bitcoin", mnemonic, path: "m/84'/0'/0'/0/0" },
    });

    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toContain(
      "Address type: segwit\nPublic key: 0330d54fd0dd420a6e5f8d3624f5f3482cae350f79d5f0753bf5beef9c2d91af3c\nAddress: bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu",
    );
    expect(text(response.content)).not.toContain(mnemonic);
  });

  it("names the path level an HD derivation refuses", async () => {
    const client = await connectTestClient();
    const { mnemonic } = bip39TestVectors;
    for (const [name, args, message] of [
      [
        "keys_hd_wallet_derive",
        { chain: "solana", mnemonic, path: "m/44'/501'/0'/0" },
        "keys_hd_wallet_derive failed: SLIP-10 walks ed25519 down hardened levels only, so level 4 of the derivation path needs ' or h",
      ],
      [
        "keys_hd_wallet_derive",
        { chain: "bitcoin", mnemonic, path: "m/84'/0'/2147483648'" },
        "keys_hd_wallet_derive failed: Level 3 of the derivation path is above 2147483647; mark a hardened level with ' or h instead of adding 2^31",
      ],
      [
        "keys_electrum_wallet_derive",
        { mnemonic: electrumVectors[0]?.mnemonic, path: "m/0/2147483648" },
        "keys_electrum_wallet_derive failed: Level 2 of the derivation path is above 2147483647",
      ],
    ] as const) {
      const refused = await client.callTool({ name, arguments: args });
      expect(refused.isError).toBe(true);
      expect(text(refused.content)).toContain(message);
    }
  });

  it("derives an HD wallet from the BIP39 list the language names", async () => {
    const client = await connectTestClient();
    const path = "m/44'/0'/0'/0/0";
    const { passphrase } = bip39TestVectors;
    for (const { language, mnemonic, publicKey } of localizedMnemonicVectors.filter((vector) =>
      ["italian", "japanese"].includes(vector.language),
    )) {
      const response = await client.callTool({
        name: "keys_hd_wallet_derive",
        arguments: { chain: "bitcoin", mnemonic, path, language, passphrase },
      });
      expect(response.isError).not.toBe(true);
      expect(text(response.content)).toContain(`Public key: ${publicKey}`);
    }

    const italian = localizedMnemonicVectors.find((vector) => vector.language === "italian");
    for (const [args, reason] of [
      [{ mnemonic: italian?.mnemonic }, "none of the words is in the english list"],
      [
        { mnemonic: italian?.mnemonic, allowInvalidChecksum: true },
        "none of the words is in the english list",
      ],
      [{ mnemonic: bip39TestVectors.mnemonic, language: "italian" }, "is in the italian list"],
      [{ mnemonic: italian?.mnemonic, language: "latin" }, "Invalid arguments at /language"],
    ] as const) {
      const rejected = await client.callTool({
        name: "keys_hd_wallet_derive",
        arguments: { chain: "bitcoin", path, ...args },
      });
      expect(rejected.isError).toBe(true);
      expect(text(rejected.content)).toContain(reason);
    }
  });

  it("derives an HD wallet from BIP39 entropy without the words", async () => {
    const client = await connectTestClient();
    const { entropy, path, publicKey, address } = bip39EntropyWalletVector;
    const response = await client.callTool({
      name: "keys_hd_wallet_derive",
      arguments: { chain: "bitcoin", entropy, path },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toContain(`Public key: ${publicKey}\nAddress: ${address}`);
    expect(text(response.content)).not.toContain(entropy);

    for (const vector of localizedMnemonicVectors.filter((item) =>
      ["italian", "japanese"].includes(item.language),
    )) {
      const localized = await client.callTool({
        name: "keys_hd_wallet_derive",
        arguments: {
          chain: "bitcoin",
          entropy: vector.entropy,
          path,
          language: vector.language,
          passphrase: bip39TestVectors.passphrase,
        },
      });
      expect(text(localized.content)).toContain(`Public key: ${vector.publicKey}`);
    }

    for (const [args, reason] of [
      [{ entropy, mnemonic: bip39TestVectors.mnemonic }, "not both"],
      [{}, "Pass a BIP39 mnemonic or its entropy"],
      [{ entropy: "00".repeat(15) }, "Invalid arguments at /entropy"],
    ] as const) {
      const rejected = await client.callTool({
        name: "keys_hd_wallet_derive",
        arguments: { chain: "bitcoin", path, ...args },
      });
      expect(rejected.isError).toBe(true);
      expect(text(rejected.content)).toContain(reason);
    }
  });

  it("recovers a missing word from the BIP39 list the language names", async () => {
    const client = await connectTestClient();
    const italian = localizedMnemonicVectors.find((vector) => vector.language === "italian");
    const template = italian?.mnemonic.replace(/abete$/u, "?");

    const response = await client.callTool({
      name: "keys_bip39_word_recover",
      arguments: { mnemonic: template, language: "italian" },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toMatch(
      /^Language: italian\nPosition: 12\nCandidates \(128\): abete, /u,
    );

    for (const [args, reason] of [
      [{ mnemonic: template }, "None of the mnemonic template words is in the english list"],
      [
        { mnemonic: bip39TestVectors.mnemonic.replace(/^abandon/u, "?"), language: "italian" },
        "is in the italian list",
      ],
      [{ mnemonic: template, language: "latin" }, "Invalid arguments at /language"],
    ] as const) {
      const rejected = await client.callTool({ name: "keys_bip39_word_recover", arguments: args });
      expect(rejected.isError).toBe(true);
      expect(text(rejected.content)).toContain(reason);
    }
  });

  it("resolves abbreviated words and leaves too short ones unresolved", async () => {
    const client = await connectTestClient();
    const result = await client.callTool({
      name: "keys_bip39_words_lookup",
      arguments: { words: ["abou", "acc", "ab", "zoo"] },
    });
    expect(result.isError).not.toBe(true);
    expect(text(result.content).split("\n")).toEqual([
      "Language: english",
      "Indices: zero-based, one-based",
      "abou: not in BIP39, prefix of about (3, 4)",
      "acc: not in BIP39, prefix of access (10, 11), accident (11, 12), account (12, 13), accuse (13, 14)",
      "ab: not in BIP39",
      "zoo: 2047, 2048",
    ]);
  });

  it("orders scattered words and refuses a search over the call limit", async () => {
    const client = await connectTestClient();
    const { template, words, orders, valid, first } = bip39WordOrderVector;

    const result = await client.callTool({
      name: "keys_bip39_words_order",
      arguments: { words, template, limit: 2 },
    });
    expect(result.isError).not.toBe(true);
    const lines = text(result.content).split("\n");
    expect(lines.slice(0, 5)).toEqual([
      "Language: english",
      `Orders checked: ${orders}`,
      `Valid checksum: ${valid}`,
      "First 2, sorted by the list index of the loose words:",
      first,
    ]);
    expect(lines).toHaveLength(6);

    const tenOpen = bip39WordOrderVector.mnemonic.split(" ");
    for (const [args, reason] of [
      [
        { words: tenOpen.slice(2), template: `${tenOpen.slice(0, 2).join(" ")}${" ?".repeat(10)}` },
        "These words have 1814400 orders, over the 1000000 one call checks",
      ],
      [{ words: words.slice(1), template }, "The template has 6 open positions for 5 words"],
      [{ words: ["yelow", ...words.slice(1)], template }, "Word 1 is not in the english list"],
      [{ words, template, limit: 0 }, "Invalid arguments at /limit"],
      [{ words, template: "no placeholder" }, "Invalid arguments at /template"],
    ] as const) {
      const rejected = await client.callTool({ name: "keys_bip39_words_order", arguments: args });
      expect(rejected.isError).toBe(true);
      expect(text(rejected.content)).toContain(reason);
      expect(text(rejected.content)).not.toContain("yelow");
    }
  });

  it("repairs mistyped words with the combinations counted up front", async () => {
    const client = await connectTestClient();
    const { written, mnemonic, combinations, valid } = bip39WordRepairVectors.twoWords;

    const result = await client.callTool({
      name: "keys_bip39_words_repair",
      arguments: { mnemonic: written, limit: 1 },
    });
    expect(result.isError).not.toBe(true);
    expect(text(result.content).split("\n")).toEqual([
      "Language: english",
      "Not in the list: words 2, 12",
      "Word 2, 9 within 2 edits: winner (1), dinner (2), inner (2), minor (2), win (2), wine (2), wing (2), wink (2), winter (2)",
      "Word 12, 6 within 2 edits: below (1), yellow (1), allow (2), elbow (2), glow (2), slow (2)",
      `Combinations checked: ${combinations}`,
      `Valid checksum: ${valid}`,
      "First 1, fewest edits first:",
      `2 edits: ${mnemonic}`,
      "A wrong word that is in the list stays as written. If no phrase here opens the wallet, put ? in its place and use keys_bip39_word_recover.",
    ]);

    const chinese = await loadBIP39Wordlist("simplified-chinese");
    const offList = `x ${chinese.slice(1, 11).join(" ")} y`;
    for (const [args, reason] of [
      [
        { mnemonic: offList, language: "simplified-chinese" },
        "These suggestions make 4194304 combinations, over the 1000000 one call checks",
      ],
      [
        { mnemonic: `qq ${written.split(" ").slice(1).join(" ")}` },
        "Words 1, 2, 12 are not in the english list, and one call repairs 2 at most",
      ],
      [{ mnemonic: written, maxDistance: 4 }, "Invalid arguments at /maxDistance"],
      [{ mnemonic: "   " }, "Invalid arguments at /mnemonic"],
    ] as const) {
      const rejected = await client.callTool({ name: "keys_bip39_words_repair", arguments: args });
      expect(rejected.isError).toBe(true);
      expect(text(rejected.content)).toContain(reason);
      expect(text(rejected.content)).not.toContain("winnr");
    }
  });

  it("scans a text for list words and pages through the matches", async () => {
    const client = await connectTestClient();
    const { text: source } = bip39TextScanVectors.issue;

    const result = await client.callTool({
      name: "keys_bip39_text_scan",
      arguments: { text: source },
    });
    expect(result.isError).not.toBe(true);
    expect(text(result.content).split("\n")).toEqual([
      "Language: english",
      "Matches: 3",
      "Spans: UTF-16 start-end, as slice takes them. Indices: zero-based, one-based",
      "0-7 ABANDON: abandon (0, 1)",
      "15-22 ability (1, 2)",
      "23-30 abandon (0, 1)",
    ]);

    const page = await client.callTool({
      name: "keys_bip39_text_scan",
      arguments: { text: source, limit: 1, offset: 1 },
    });
    expect(text(page.content).split("\n")).toEqual([
      "Language: english",
      "Matches: 3, listing 1 from 1",
      "Spans: UTF-16 start-end, as slice takes them. Indices: zero-based, one-based",
      "15-22 ability (1, 2)",
      "Next offset: 2",
    ]);

    const none = await client.callTool({
      name: "keys_bip39_text_scan",
      arguments: { text: "\u001B[31mforged\nzzzzz" },
    });
    expect(text(none.content)).toBe("Language: english\nMatches: 0");

    for (const [args, reason] of [
      [{ text: "" }, "Invalid arguments at /text"],
      [{ text: source, limit: 1001 }, "Invalid arguments at /limit"],
      [{ text: source, offset: -1 }, "Invalid arguments at /offset"],
      [{ text: source, language: "latin" }, "Invalid arguments at /language"],
      [{ text: source, prefix: true }, 'unknown property "prefix"'],
    ] as const) {
      const rejected = await client.callTool({ name: "keys_bip39_text_scan", arguments: args });
      expect(rejected.isError).toBe(true);
      expect(text(rejected.content)).toContain(reason);
    }
  });

  it("splits glued words and pages through every split with all", async () => {
    const client = await connectTestClient();
    const { letters, failing, passing } = bip39WordSegmentVectors.ambiguous;

    const passes = await client.callTool({
      name: "keys_bip39_words_segment",
      arguments: { letters },
    });
    expect(passes.isError).not.toBe(true);
    expect(text(passes.content).split("\n")).toEqual([
      "Language: english",
      "Splits: 2",
      "Valid checksum: 1",
      "All passing splits, shortest phrases first:",
      passing,
    ]);

    const page = await client.callTool({
      name: "keys_bip39_words_segment",
      arguments: { letters, all: true, limit: 1 },
    });
    expect(text(page.content).split("\n")).toEqual([
      "Language: english",
      "Splits: 2",
      "Valid checksum: 1",
      "Listing 1 of 2 splits from 0, shortest phrases first:",
      `fail: ${failing}`,
      "Next offset: 1",
    ]);
    const next = await client.callTool({
      name: "keys_bip39_words_segment",
      arguments: { letters, all: true, limit: 1, offset: 1 },
    });
    expect(text(next.content)).toContain(`from 1, shortest phrases first:\npass: ${passing}`);
    expect(text(next.content)).not.toContain("Next offset");

    const none = await client.callTool({
      name: "keys_bip39_words_segment",
      arguments: { letters: `${letters}x` },
    });
    expect(text(none.content)).toBe(
      "Language: english\nSplits: 0\nValid checksum: 0\nNo split into 12, 15, 18, 21 or 24 list words covers every letter",
    );

    for (const [args, reason] of [
      [{ letters: " " }, "Invalid arguments at /letters"],
      [{ letters: "a".repeat(1025) }, "Invalid arguments at /letters"],
      [{ letters: "zoo1" }, "Letters only"],
      [{ letters, limit: 101 }, "Invalid arguments at /limit"],
      [{ letters, all: "true" }, "Invalid arguments at /all"],
      [{ letters, language: "latin" }, "Invalid arguments at /language"],
      [{ letters, words: [] }, 'unknown property "words"'],
    ] as const) {
      const rejected = await client.callTool({ name: "keys_bip39_words_segment", arguments: args });
      expect(rejected.isError).toBe(true);
      expect(text(rejected.content)).toContain(reason);
    }
  });

  it("takes the h hardened marker of BIP380 descriptors in every path argument", async () => {
    const client = await connectTestClient();
    const call = async (name: string, args: Readonly<Record<string, string>>) =>
      client.callTool({ name, arguments: args });
    const [electrum] = electrumVectors;

    const wallet = await call("keys_hd_wallet_derive", {
      chain: "bitcoin",
      mnemonic: bip39TestVectors.mnemonic,
      path: "m/84h/0h/0h/0/0",
    });
    expect(text(wallet.content)).toContain(
      "Address type: segwit\nPublic key: 0330d54fd0dd420a6e5f8d3624f5f3482cae350f79d5f0753bf5beef9c2d91af3c",
    );
    const electrumWallet = await call("keys_electrum_wallet_derive", {
      mnemonic: electrum.mnemonic,
      path: electrum.path.replaceAll("'", "h"),
    });
    expect(text(electrumWallet.content)).toContain(electrum.address);
    const parsed = await call("keys_bip44_parse", { path: "m/44h/60h/0h/0/0" });
    expect(text(parsed.content)).toContain("Coin type: 60\nAccount: 0\nChange: 0");

    const rejected = await call("keys_hd_wallet_derive", {
      chain: "bitcoin",
      mnemonic: bip39TestVectors.mnemonic,
      path: "m/84H/0H/0H/0/0",
    });
    expect(rejected.isError).toBe(true);
    expect(text(rejected.content)).toContain("Invalid arguments at /path");
  });

  it("says which address type keys_address_get wrote", async () => {
    const client = await connectTestClient();
    const publicKey = "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798";
    const address = async (args: Readonly<Record<string, string>>): Promise<string> =>
      text((await client.callTool({ name: "keys_address_get", arguments: args })).content);

    expect(await address({ chain: "bitcoin", publicKey })).toBe(
      "Address type: legacy\nAddress: 1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH",
    );
    expect(await address({ chain: "bitcoin", publicKey, addressType: "taproot" })).toContain(
      "Address type: taproot\nAddress: bc1p",
    );
    expect(await address({ chain: "ethereum", publicKey })).toBe(
      "Address: 0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf",
    );
  });

  it("derives a watch-only address from an extended public key through MCP", async () => {
    const client = await connectTestClient();
    const [xpub, , zpub] = slip132Vectors;

    const response = await client.callTool({
      name: "keys_xpub_wallet_derive",
      arguments: { chain: "bitcoin", extendedKey: zpub.extendedKey, path: "m/0/0" },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toBe(
      [
        "Chain: bitcoin (mainnet)",
        "Extended key: zpub",
        "Path: m/0/0",
        "Address type: segwit",
        "Public key: 0330d54fd0dd420a6e5f8d3624f5f3482cae350f79d5f0753bf5beef9c2d91af3c",
        `Address: ${zpub.address}`,
      ].join("\n"),
    );

    for (const [args, message] of [
      [{ extendedKey: xpub.extendedKey, path: "m/0'/0" }, "Invalid arguments at /path"],
      [{ extendedKey: slip132PrivateKey, path: "m/0/0" }, "Extended private keys are not accepted"],
      [{ extendedKey: xpub.extendedKey, path: "m/0", chain: "solana" }, "solana does not derive"],
    ] as const) {
      const failed = await client.callTool({
        name: "keys_xpub_wallet_derive",
        arguments: { chain: "bitcoin", ...args },
      });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(message);
      expect(text(failed.content)).not.toContain(slip132PrivateKey.slice(4, 40));
    }
  });

  it("recovers a BIP32 parent through MCP, with its xprv only on request", async () => {
    const client = await connectTestClient();
    const { xpub, xprv, fingerprint, child, hardenedGrandchild } = bip32ParentVector;
    const recovered = [
      "Extended key: xpub, depth 0",
      "Child index: 0",
      "Parent: recovered",
      `Fingerprint: ${fingerprint}`,
    ].join("\n");

    const opened = await client.callTool({
      name: "keys_bip32_parent_recover",
      arguments: { extendedKey: xpub, child: child.xprv },
    });
    expect(opened.isError).not.toBe(true);
    expect(text(opened.content)).toBe(recovered);
    expect(JSON.stringify(opened)).not.toContain(xprv);

    const wif = encodeWIF(child.privateKey, { chain: "bitcoin" });
    for (const key of [wif, child.privateKey]) {
      const revealed = await client.callTool({
        name: "keys_bip32_parent_recover",
        arguments: { extendedKey: xpub, child: key, index: 0, revealKey: true },
      });
      expect(text(revealed.content)).toBe(`${recovered}\nExtended private key: ${xprv}`);
    }

    const stranger = await client.callTool({
      name: "keys_bip32_parent_recover",
      arguments: { extendedKey: xpub, child: child.privateKey, index: 1, revealKey: true },
    });
    expect(stranger.isError).not.toBe(true);
    expect(text(stranger.content)).toBe(
      [
        "Extended key: xpub",
        "Child index: 1",
        "Parent: not recovered. The child key does not derive from this extended public key at index 1",
      ].join("\n"),
    );

    for (const [args, message] of [
      [{ extendedKey: xpub, child: child.privateKey }, "Index is required unless"],
      [
        { extendedKey: xpub, child: child.privateKey, index: 0x80000000 },
        "Invalid arguments at /index",
      ],
      [{ extendedKey: child.xpub, child: hardenedGrandchild }, "A hardened child does not reveal"],
      [{ extendedKey: xprv, child: child.xprv }, "not a private one"],
      [{ extendedKey: xpub, child: `0x${child.privateKey}` }, "64 hex digits without 0x"],
      [{ extendedKey: xpub, child: "notakey" }, "Child key must be an xprv, a WIF or 64 hex"],
      [
        { extendedKey: xpub, child: child.xprv, revealKey: "yes" },
        "Invalid arguments at /revealKey",
      ],
    ] as const) {
      const failed = await client.callTool({ name: "keys_bip32_parent_recover", arguments: args });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(message);
      expect(text(failed.content)).not.toContain(child.privateKey);
      expect(text(failed.content)).not.toContain(child.xprv.slice(4, 40));
    }
  });

  it("prints BIP85 RSA components in hex with the GPG creation time", async () => {
    const client = await connectTestClient();
    const result = await client.callTool({
      name: "keys_bip85_derive",
      arguments: { rootKey: bip85Vectors.root, application: "rsa", bits: 2048, gpgRole: "certify" },
    });
    const output = text(result.content);
    const [primary] = bip85RsaVectors;
    expect(output).toContain(`Path: ${primary.path}\nEntropy: ${primary.entropy}\n`);
    expect(output).toContain("GPG creation time (Unix seconds): 1231006505");
    expect(output).toMatch(
      /RSA \(hex\): \{"n":"[\da-f]{512}","e":"010001","d":"(?:[\da-f]{2})+","p":"[\da-f]{256}","q":"[\da-f]{256}"\}/u,
    );
  }, 30000);

  it("derives BIP85 children through MCP, one application per call", async () => {
    const client = await connectTestClient();
    const { root, mnemonics, wif, xprv, hex } = bip85Vectors;
    const [twelve] = mnemonics;

    const mnemonic = await client.callTool({
      name: "keys_bip85_derive",
      arguments: { rootKey: root, application: "bip39" },
    });
    expect(mnemonic.isError).not.toBe(true);
    expect(text(mnemonic.content)).toBe(
      [
        "Application: bip39",
        `Path: ${twelve.path}`,
        `Entropy: ${twelve.entropy}`,
        `Mnemonic: ${twelve.mnemonic}`,
        "This secret is saved in the transcript. Never use it for real funds.",
      ].join("\n"),
    );

    const seed = await client.callTool({
      name: "keys_bip85_derive",
      arguments: { rootKey: root, application: "wif" },
    });
    expect(text(seed.content)).toContain(`WIF: ${wif.wif}`);
    const child = await client.callTool({
      name: "keys_bip85_derive",
      arguments: { rootKey: root, application: "xprv" },
    });
    expect(text(child.content)).toContain(`Extended private key: ${xprv.extendedPrivateKey}`);
    const raw = await client.callTool({
      name: "keys_bip85_derive",
      arguments: { rootKey: root, application: "hex", bytes: 64 },
    });
    expect(text(raw.content).split("\n").slice(0, 3)).toEqual([
      "Application: hex",
      `Path: ${hex.path}`,
      `Entropy: ${hex.entropy}`,
    ]);

    const { base64, base85, dice, nostr } = bip85Vectors;
    for (const [args, line] of [
      [{ application: "base64", length: base64.length }, `Password: ${base64.password}`],
      [{ application: "base85", length: base85.length }, `Password: ${base85.password}`],
      [{ application: "dice", sides: dice.sides, rolls: 10 }, `Rolls: ${dice.rolls.join(",")}`],
      [{ application: "nostr" }, `nsec: ${nostr[0].nsec}`],
      [{ application: "nostr", identity: 2 }, `nsec: ${nostr[2].nsec}`],
      [{ application: "nostr", index: 2 }, `nsec: ${nostr[1].nsec}`],
    ] as const) {
      const derived = await client.callTool({
        name: "keys_bip85_derive",
        arguments: { rootKey: root, ...args },
      });
      expect(derived.isError).not.toBe(true);
      expect(text(derived.content).split("\n")[3]).toBe(line);
    }

    for (const [args, message] of [
      [{ rootKey: root, application: "unknown" }, "Invalid arguments at /application"],
      [{ rootKey: root, application: "rsa" }, "rsa needs bits"],
      [{ rootKey: root, application: "rsa", bits: 1024 }, "Invalid arguments at /bits"],
      [{ rootKey: root, application: "rsa", bits: 4096 }, "Invalid arguments at /bits"],
      [{ rootKey: root, application: "hex", bits: 2048 }, "bits belongs to the rsa application"],
      [{ rootKey: root, application: "wif", words: 12 }, "words belongs to the bip39 application"],
      [{ rootKey: root, application: "bip39", bytes: 32 }, "bytes belongs to the hex application"],
      [
        { rootKey: root, application: "hex", length: 20 },
        "length belongs to the base64 and base85 applications, not hex",
      ],
      [{ rootKey: root, application: "wif", sides: 6 }, "sides belongs to the dice application"],
      [{ rootKey: root, application: "dice", identity: 1, sides: 6, rolls: 1 }, "identity belongs"],
      [{ rootKey: root, application: "base64" }, "base64 needs length"],
      [{ rootKey: root, application: "base85", length: 81 }, "10 to 80 characters"],
      [{ rootKey: root, application: "dice", sides: 6 }, "dice needs rolls"],
      [
        { rootKey: root, application: "dice", sides: 6, rolls: 1025 },
        "Invalid arguments at /rolls",
      ],
      [{ rootKey: root, application: "nostr", identity: 0 }, "Invalid arguments at /identity"],
      [{ rootKey: root, application: "hex", bytes: 15 }, "Invalid arguments at /bytes"],
      [{ rootKey: bip32ParentVector.xpub, application: "wif" }, "not an xpub"],
      [{ rootKey: bip32ParentVector.child.xprv, application: "wif" }, "not depth 1"],
    ] as const) {
      const failed = await client.callTool({ name: "keys_bip85_derive", arguments: args });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(message);
      expect(text(failed.content)).not.toContain(root.slice(4, 40));
    }
  });

  it("requires an explicit checksum override and reports the warning through MCP", async () => {
    const client = await connectTestClient();
    const { mnemonic, path, address, publicKey } = invalidChecksumPuzzle;
    const args = { chain: "bitcoin", mnemonic, path };
    const strict = await client.callTool({ name: "keys_hd_wallet_derive", arguments: args });
    expect(strict.isError).toBe(true);
    expect(text(strict.content)).toContain("Invalid BIP39 mnemonic");
    const result = await client.callTool({
      name: "keys_hd_wallet_derive",
      arguments: { ...args, allowInvalidChecksum: true },
    });
    expect(result.isError).not.toBe(true);
    expect(text(result.content)).toContain(address);
    expect(text(result.content)).toContain(publicKey);
    expect(text(result.content)).toContain("Warning: BIP39 checksum is invalid.");
    expect(text(result.content)).not.toContain(mnemonic);
    for (const allowInvalidChecksum of [false, "true", "false", 1, null]) {
      const rejected = await client.callTool({
        name: "keys_hd_wallet_derive",
        arguments: { ...args, allowInvalidChecksum },
      });
      expect(rejected.isError).toBe(true);
    }
    const inspection = await client.callTool({
      name: "keys_bip39_inspect",
      arguments: { mnemonic },
    });
    expect(text(inspection.content)).toContain("Word count valid: yes");
    expect(text(inspection.content)).toContain("Wordlist valid: yes");
    expect(text(inspection.content)).toContain("Checksum valid: no");
    expect(text(inspection.content)).not.toContain("Entropy:");
  });

  it("reads what the entropy of a valid mnemonic looks like through MCP", async () => {
    const client = await connectTestClient();
    const inspect = async (args: Readonly<Record<string, unknown>>): Promise<string> => {
      const result = await client.callTool({ name: "keys_bip39_inspect", arguments: args });
      expect(result.isError, JSON.stringify(args)).not.toBe(true);
      return text(result.content);
    };
    const { text: textVector, md5Given } = entropyProfileVectors;
    expect(await inspect({ mnemonic: textVector.mnemonic })).toContain(
      [
        `Entropy: ${textVector.entropy}`,
        `Entropy text: "${textVector.text}"`,
        "Entropy pattern: none",
        "Entropy preimage: none (14 built-in, 0 given; md5, sha1, sha256)",
      ].join("\n"),
    );
    const encoded = await client.callTool({
      name: "keys_bip39_entropy_encode",
      arguments: { entropy: md5Given.digest },
    });
    const mnemonic = /Mnemonic: ([a-z ]+)/u.exec(text(encoded.content))?.[1];
    expect(await inspect({ mnemonic, preimages: ["red", md5Given.text] })).toContain(
      `Entropy preimage: md5 of "${md5Given.text}" (given)`,
    );
    const zeros = await client.callTool({
      name: "keys_bip39_entropy_encode",
      arguments: { entropy: "00".repeat(32) },
    });
    const zeroMnemonic = /Mnemonic: ([a-z ]+)/u.exec(text(zeros.content))?.[1];
    expect(await inspect({ mnemonic: zeroMnemonic, preimages: ['a\u202E\u0007"b'] })).toContain(
      [
        "Entropy text: none",
        "Entropy pattern: all zeros",
        "Entropy preimage: none (14 built-in, 1 given; sha256)",
      ].join("\n"),
    );
    const dated = await client.callTool({
      name: "keys_bip39_entropy_encode",
      arguments: { entropy: `${"00".repeat(12)}495fab29` },
    });
    const datedMnemonic = /Mnemonic: ([a-z ]+)/u.exec(text(dated.content))?.[1];
    expect(await inspect({ mnemonic: datedMnemonic })).toContain(
      "Entropy pattern: date 2009-01-03T18:15:05.000Z as unix seconds",
    );
    const quoted = await client.callTool({
      name: "keys_bip39_entropy_encode",
      arguments: { entropy: "6865207361696420226869225c6f6b07" },
    });
    const quotedMnemonic = /Mnemonic: ([a-z ]+)/u.exec(text(quoted.content))?.[1];
    expect(await inspect({ mnemonic: quotedMnemonic })).toContain(
      'Entropy text: "he said \\"hi\\"\\\\ok\\u{7}"',
    );
    const separated = await client.callTool({
      name: "keys_bip39_entropy_encode",
      arguments: { entropy: "6c696e65e280a8627265616b696e6721" },
    });
    const separatedMnemonic = /Mnemonic: ([a-z ]+)/u.exec(text(separated.content))?.[1];
    expect(await inspect({ mnemonic: separatedMnemonic })).toContain(
      'Entropy text: "line\\u{2028}breaking!"',
    );
    for (const preimages of [
      "red",
      [1],
      Array.from({ length: 101 }, () => "x"),
      ["x".repeat(4097)],
    ]) {
      const rejected = await client.callTool({
        name: "keys_bip39_inspect",
        arguments: { mnemonic: textVector.mnemonic, preimages },
      });
      expect(rejected.isError).toBe(true);
    }
  });

  it("scans the common wallet paths for an address through MCP", async () => {
    const client = await connectTestClient();
    const scan = async (args: Readonly<Record<string, unknown>>): Promise<string> => {
      const result = await client.callTool({ name: "keys_hd_wallet_scan", arguments: args });
      expect(result.isError, JSON.stringify(args)).not.toBe(true);
      return text(result.content);
    };
    const { puzzle, segwit, taproot } = hdScanVectors;
    const reference = bip39TestVectors.mnemonic;

    expect(
      await scan({ chain: "bitcoin", mnemonic: puzzle.mnemonic, address: puzzle.address }),
    ).toBe(
      [
        "Chain: bitcoin (mainnet)",
        "Match: bip44, 1 address checked",
        `Path: ${puzzle.path}`,
        "Address type: legacy",
        "Public key: 0312b422a56647895f549b81db0f36a964479696ec86b374be8b353167257825dd",
        `Address: ${puzzle.address}`,
      ].join("\n"),
    );
    for (const [vector, scheme] of [
      [segwit, "bip84"],
      [taproot, "bip86"],
    ] as const) {
      const found = await scan({
        chain: "bitcoin",
        mnemonic: reference,
        address: vector.address,
        accounts: 1,
        indices: 1,
      });
      expect(found).toContain(`Match: ${scheme},`);
      expect(found).toContain(`Path: ${vector.path}`);
    }

    const [electrum] = electrumVectors;
    expect(
      await scan({ chain: "bitcoin", mnemonic: electrum.mnemonic, address: electrum.address }),
    ).toContain(`Match: electrum-segwit, 1 address checked\nPath: ${electrum.path}`);
    const [old] = electrumOldVectors;
    const oldChild = old.children[2];
    expect(
      await scan({ chain: "bitcoin", mnemonic: old.mnemonic, address: oldChild.address }),
    ).toContain(`Match: electrum-old, 6 addresses checked\nPath: 0/5`);

    const [solana] = slip10WalletVectors;
    expect(await scan({ chain: "solana", mnemonic: reference, address: solana.address })).toContain(
      `Path: ${solana.path}`,
    );
    const { solanaRoot, sollet } = hdScanVectors;
    expect(
      await scan({ chain: "solana", mnemonic: reference, address: solanaRoot.address }),
    ).toContain(`Match: ledger-root, 41 addresses checked\nPath: ${solanaRoot.path}`);
    expect(
      await scan({ chain: "solana", mnemonic: sollet.mnemonic, address: sollet.address }),
    ).toContain(`Match: sollet, 42 addresses checked\nPath: ${sollet.path}`);
    for (const [path, scheme] of [
      ["m/44'/60'/3'/0/0", "ledger-live"],
      ["m/44'/60'/0'/4", "ledger-legacy"],
      ["m/44'/60'/1'/0/4", "bip44"],
    ] as const) {
      const derived = await client.callTool({
        name: "keys_hd_wallet_derive",
        arguments: { chain: "ethereum", mnemonic: reference, path },
      });
      const address = /Address: (\S+)/u.exec(text(derived.content))?.[1];
      const found = await scan({
        chain: "ethereum",
        mnemonic: reference,
        address,
        accounts: 2,
        indices: 5,
      });
      expect(found, path).toContain(`Match: ${scheme},`);
      expect(found, path).toContain(`Path: ${path}`);
    }

    const { mnemonic, address } = invalidChecksumPuzzle;
    const strict = await client.callTool({
      name: "keys_hd_wallet_scan",
      arguments: { chain: "bitcoin", mnemonic, address },
    });
    expect(strict.isError).toBe(true);
    expect(text(strict.content)).toContain("allowInvalidChecksum scans it");
    expect(text(strict.content)).not.toContain(mnemonic);
    expect(
      await scan({
        chain: "bitcoin",
        mnemonic,
        address,
        allowInvalidChecksum: true,
        accounts: 1,
        indices: 1,
      }),
    ).toContain("Warning: BIP39 checksum is invalid.");
  }, 15_000);

  /* Only `-testnet` schemes add paths on testnet; a scheme on a foreign curve has no derive. */
  it.each(TOOL_CHAINS.filter((chain) => scanSchemes(chain, { network: "mainnet" }) !== undefined))(
    "reaches the address keys_hd_wallet_derive gives on every %s scheme",
    async (chain) => {
      const client = await connectTestClient();
      const mnemonic = bip39TestVectors.mnemonic;
      const schemes = TOOL_NETWORKS.flatMap((network) =>
        (scanSchemes(chain, { network }) ?? [])
          .filter((scheme) => network === "mainnet" || scheme.name.endsWith("-testnet"))
          .filter((scheme) => scheme.curve === undefined)
          .map((scheme) => ({ network, scheme })),
      );
      for (const { network, scheme } of schemes) {
        const path = scheme.path
          .replace("{account}", "0")
          .replace("{change}", "0")
          .replace("{index}", "1");
        const typed = TOOL_ADDRESS_TYPES_BY_CHAIN[chain].length > 0;
        const derived = await client.callTool({
          name: "keys_hd_wallet_derive",
          arguments: {
            chain,
            network,
            mnemonic,
            path,
            ...(typed && scheme.addressType ? { addressType: scheme.addressType } : {}),
          },
        });
        const address = /Address: (\S+)/u.exec(text(derived.content))?.[1];
        const scanned = await client.callTool({
          name: "keys_hd_wallet_scan",
          arguments: { chain, network, mnemonic, address, accounts: 1, indices: 2 },
        });
        const label = `${network} ${scheme.name}`;
        expect(text(scanned.content), label).toContain(`Match: ${scheme.name}, `);
        expect(text(scanned.content), label).toContain(`Path: ${path}\n`);
      }
    },
    20_000,
  );

  it("lists every scheme a scan walked when no path reaches the address", async () => {
    const client = await connectTestClient();
    const result = await client.callTool({
      name: "keys_hd_wallet_scan",
      arguments: {
        chain: "bitcoin",
        mnemonic: bip39TestVectors.mnemonic,
        address: hdScanVectors.puzzle.address,
        accounts: 1,
        indices: 5,
      },
    });
    expect(result.isError).not.toBe(true);
    expect(text(result.content)).toBe(
      [
        "Chain: bitcoin (mainnet)",
        "Match: none, 40 addresses checked",
        "Tried: bip44 m/44'/0'/0'/{0,1}/{0..4} legacy",
        "Tried: bip49 m/49'/0'/0'/{0,1}/{0..4} p2sh",
        "Tried: bip84 m/84'/0'/0'/{0,1}/{0..4} segwit",
        "Tried: bip86 m/86'/0'/0'/{0,1}/{0..4} taproot",
        "Skipped: electrum. Not an Electrum seed",
      ].join("\n"),
    );
  });

  it("refuses a scan no path could answer, echoing no phrase", async () => {
    const client = await connectTestClient();
    const { mnemonic, address } = hdScanVectors.puzzle;
    for (const [args, message] of [
      [{ chain: "litecoin", mnemonic, address }, "not a litecoin mainnet address"],
      [
        { chain: "bitcoin", mnemonic, address, network: "testnet" },
        "not a bitcoin testnet address",
      ],
      [{ chain: "decred", mnemonic, address }, "decred has no wallet paths to scan"],
      [{ chain: "cardano", mnemonic, address }, "cardano has no wallet paths to scan"],
      [
        { chain: "bitcoin", mnemonic: "sing sing poet", address },
        "bip39: Invalid BIP39 mnemonic: 3 words",
      ],
      [
        {
          chain: "bitcoin",
          mnemonic: "science dawn member doll dutch real can brick knife deny drive list",
          address,
        },
        "electrum: Electrum 2FA seeds are multisig and are not derived",
      ],
      [
        { chain: "bitcoin", mnemonic: electrumOldVectors[0].mnemonic, address, passphrase: "x" },
        "electrum: Old Electrum seeds take no passphrase",
      ],
      [{ chain: "bitcoin", mnemonic, address, accounts: 0 }, "Invalid arguments at /accounts"],
      [{ chain: "bitcoin", mnemonic, address, indices: 101 }, "Invalid arguments at /indices"],
      [{ chain: "bitcoin", mnemonic, address, path: "m/0" }, "unknown property"],
    ] as const) {
      const failed = await client.callTool({ name: "keys_hd_wallet_scan", arguments: args });
      expect(failed.isError, message).toBe(true);
      expect(text(failed.content)).toContain(message);
      expect(text(failed.content)).not.toContain("sing sing poet");
    }
  });

  it("derives Litecoin through the MCP schema and executor", async () => {
    const client = await connectTestClient();
    const response = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "litecoin", privateKey: litecoinTestVectors.privateKey },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toContain(litecoinTestVectors.address);
    expect(text(response.content)).not.toContain(litecoinTestVectors.privateKey);
  });

  it("derives the uncompressed Bitcoin and Ethereum wallets through MCP", async () => {
    const client = await connectTestClient();
    const [rushwallet] = plainBrainwalletVectors;
    const bitcoin = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "bitcoin", privateKey: rushwallet.privateKey, compressed: false },
    });
    expect(bitcoin.isError).not.toBe(true);
    expect(text(bitcoin.content).split("\n")).toEqual([
      "Address type: legacy",
      `Public key: ${rushwallet.publicKey}`,
      `Address: ${rushwallet.address}`,
    ]);

    const ethereum = await client.callTool({
      name: "keys_wallet_derive",
      arguments: {
        chain: "ethereum",
        privateKey: ethereumTestVectors.privateKey,
        compressed: false,
      },
    });
    expect(text(ethereum.content).split("\n")).toEqual([
      `Public key: ${ethereumTestVectors.publicKeyUncompressed}`,
      `Address: ${ethereumTestVectors.address}`,
    ]);
  });

  it("refuses a compressed flag the chain's address would ignore", async () => {
    const client = await connectTestClient();
    const privateKey = secp256k1TestVectors.privateKey;
    for (const [args, message] of [
      [{ chain: "ethereum", compressed: true }, "ethereum addresses hash the uncompressed key"],
      [{ chain: "tron", compressed: true }, "tron addresses hash the uncompressed key"],
      [{ chain: "sui", addressType: "secp256k1", compressed: false }, "sui secp256k1 addresses"],
      [{ chain: "sui", compressed: true }, "sui ed25519 keys take no compressed"],
      [{ chain: "solana", compressed: false }, "solana ed25519 keys take no compressed"],
      [{ chain: "bitcoin", addressType: "segwit", compressed: false }, "take a compressed"],
    ] as const) {
      const failed = await client.callTool({
        name: "keys_wallet_derive",
        arguments: { ...args, privateKey },
      });
      expect(failed.isError, message).toBe(true);
      expect(text(failed.content)).toContain(message);
      expect(text(failed.content)).not.toContain(privateKey);
    }
  });

  it("derives and validates Bitcoin Cash through the MCP schema and executor", async () => {
    const client = await connectTestClient();
    const { privateKey, address } = bitcoinCashTestVectors.prize;
    const response = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "bitcoincash", privateKey },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toContain(address);
    expect(text(response.content)).not.toContain(privateKey);

    const validation = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "bitcoincash", address },
    });
    expect(text(validation.content)).toContain("is a valid bitcoincash address");

    const rejected = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "bitcoincash", privateKey, addressType: "segwit" },
    });
    expect(rejected.isError).toBe(true);
    expect(text(rejected.content)).toContain("Supported: legacy");
  });

  it("derives and validates Bitcoin Gold through the MCP schema and executor", async () => {
    const client = await connectTestClient();
    const { privateKey, segwitAddress } = bitcoinGoldTestVectors.signed;
    const response = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "bitcoingold", privateKey, addressType: "segwit" },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toContain(segwitAddress);
    expect(text(response.content)).not.toContain(privateKey);

    const rejected = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "bitcoingold", privateKey, addressType: "taproot" },
    });
    expect(rejected.isError).toBe(true);
    expect(text(rejected.content)).toContain("Supported: legacy, p2sh, segwit, p2wsh");

    const unprotected = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "bitcoingold", address: bitcoinGoldTestVectors.unprotected[0] },
    });
    expect(text(unprotected.content)).toContain("is not a valid bitcoingold address");

    const path = await client.callTool({
      name: "keys_bip44_generate",
      arguments: { chain: "bitcoingold" },
    });
    expect(text(path.content)).toContain("m/44'/156'/0'/0/0");
  });

  it("derives and validates Bitcoin SV through the MCP schema and executor", async () => {
    const client = await connectTestClient();
    const { privateKey, address } = bitcoinSVTestVectors.keyOne;
    const response = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "bitcoinsv", privateKey },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toContain(address);
    expect(text(response.content)).not.toContain(privateKey);

    const rejected = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "bitcoinsv", address: bitcoinSVTestVectors.p2shAddress },
    });
    expect(text(rejected.content)).toContain("is not a valid bitcoinsv address");

    const path = await client.callTool({
      name: "keys_bip44_generate",
      arguments: { chain: "bitcoinsv" },
    });
    expect(text(path.content)).toContain("m/44'/236'/0'/0/0");
  });

  it("derives the Pepecoin puzzle address and its chain's BIP44 path", async () => {
    const client = await connectTestClient();
    const { privateKey, address } = pepecoinTestVectors;
    const wallet = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "pepecoin", privateKey },
    });
    expect(text(wallet.content)).toContain(address);
    expect(text(wallet.content)).not.toContain(privateKey);

    for (const addressType of ["p2sh", "segwit"]) {
      const rejected = await client.callTool({
        name: "keys_wallet_derive",
        arguments: { chain: "pepecoin", privateKey, addressType },
      });
      expect(rejected.isError).toBe(true);
      expect(text(rejected.content)).toContain("Supported: legacy");
    }

    const path = await client.callTool({
      name: "keys_bip44_generate",
      arguments: { chain: "pepecoin" },
    });
    expect(text(path.content)).toContain("m/44'/3434'/0'/0/0");
  });

  it("derives and validates Dogecoin through the MCP schema and executor", async () => {
    const client = await connectTestClient();
    const [key] = dogecoinTestVectors.keys;
    const response = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "dogecoin", privateKey: key.privateKey },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toContain(key.addressCompressed);
    expect(text(response.content)).not.toContain(key.privateKey);

    const rejected = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "dogecoin", privateKey: key.privateKey, addressType: "p2sh" },
    });
    expect(rejected.isError).toBe(true);
    expect(text(rejected.content)).toContain("Supported: legacy");

    const script = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "dogecoin", address: dogecoinTestVectors.mainnet[1] },
    });
    expect(text(script.content)).toContain("is a valid dogecoin address");

    const path = await client.callTool({
      name: "keys_bip44_generate",
      arguments: { chain: "dogecoin" },
    });
    expect(text(path.content)).toContain("m/44'/3'/0'/0/0");
  });

  it("derives and validates Dash through the MCP schema and executor", async () => {
    const client = await connectTestClient();
    const [key] = dashTestVectors.keys;
    const response = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "dash", privateKey: key.privateKey },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toContain(key.addressCompressed);
    expect(text(response.content)).not.toContain(key.privateKey);

    const rejected = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "dash", privateKey: key.privateKey, addressType: "p2sh" },
    });
    expect(rejected.isError).toBe(true);
    expect(text(rejected.content)).toContain("Supported: legacy");

    const script = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "dash", address: dashTestVectors.mainnet[1] },
    });
    expect(text(script.content)).toContain("is a valid dash address");

    const path = await client.callTool({
      name: "keys_bip44_generate",
      arguments: { chain: "dash" },
    });
    expect(text(path.content)).toContain("m/44'/5'/0'/0/0");
  });

  it("derives and validates Zcash through the MCP schema and executor", async () => {
    const client = await connectTestClient();
    const [key] = zcashTestVectors.keys;
    const response = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "zcash", privateKey: key.privateKey },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toContain(key.addressCompressed);
    expect(text(response.content)).not.toContain(key.privateKey);

    const rejected = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "zcash", privateKey: key.privateKey, addressType: "p2sh" },
    });
    expect(rejected.isError).toBe(true);
    expect(text(rejected.content)).toContain("Supported: legacy");

    const tex = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "zcash", address: zcashTestVectors.tex.tex },
    });
    expect(text(tex.content)).toContain("is a valid zcash address");

    const path = await client.callTool({
      name: "keys_bip44_generate",
      arguments: { chain: "zcash" },
    });
    expect(text(path.content)).toContain("m/44'/133'/0'/0/0");
  });

  it("derives and validates eCash through the MCP schema and executor", async () => {
    const client = await connectTestClient();
    const { privateKey } = eCashTestVectors.signed;
    const response = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "ecash", privateKey },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toContain("ecash:q");
    expect(text(response.content)).not.toContain(privateKey);

    const rejected = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "ecash", privateKey, addressType: "p2sh" },
    });
    expect(rejected.isError).toBe(true);
    expect(text(rejected.content)).toContain("Supported: legacy");

    const [{ p2sh }] = eCashTestVectors.encoded;
    const validation = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "ecash", address: p2sh },
    });
    expect(text(validation.content)).toContain("is a valid ecash address");

    const path = await client.callTool({
      name: "keys_bip44_generate",
      arguments: { chain: "ecash" },
    });
    expect(text(path.content)).toContain("m/44'/899'/0'/0/0");
  });

  it("restores Solana from id.json and base58 secrets through MCP", async () => {
    const client = await connectTestClient();
    const { keypair } = solanaTestVectors;
    for (const secret of [keypair.json, keypair.base58, ` ${keypair.base58}\n`]) {
      const response = await client.callTool({
        name: "keys_wallet_derive",
        arguments: { chain: "solana", privateKey: secret },
      });
      expect(response.isError).not.toBe(true);
      expect(text(response.content)).toContain(`Address: ${keypair.address}`);
      expect(text(response.content)).not.toContain(keypair.seed);
      expect(JSON.stringify(response.structuredContent ?? {})).not.toContain(keypair.seed);
    }

    const mismatched = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "solana", privateKey: keypair.mismatched },
    });
    expect(mismatched.isError).toBe(true);
    expect(text(mismatched.content)).toContain("not the public key its seed derives");
    expect(text(mismatched.content)).not.toContain(keypair.mismatched);
  });

  it("derives Solana program and token addresses through MCP", async () => {
    const client = await connectTestClient();
    const { programId, found, onCurve, zeroBump, token } = solanaProgramAddressVectors;
    for (const { seeds, address, bump } of found) {
      const searched = await client.callTool({
        name: "keys_solana_program_address_get",
        arguments: { programId, seeds },
      });
      expect(text(searched.content)).toBe(`Address: ${address}\nBump: ${bump} (canonical)`);
      const given = await client.callTool({
        name: "keys_solana_program_address_get",
        arguments: { programId, seeds, bump: String(bump) },
      });
      expect(text(given.content)).toBe(`Address: ${address}\nBump: ${bump}`);
    }
    const zero = await client.callTool({
      name: "keys_solana_program_address_get",
      arguments: { programId, seeds: zeroBump.seeds, bump: "0" },
    });
    expect(text(zero.content)).toBe(`Address: ${zeroBump.address}\nBump: 0`);

    const ata = await client.callTool({
      name: "keys_solana_token_address_get",
      arguments: { owner: token.owner, mint: token.mint },
    });
    expect(text(ata.content)).toBe(`Address: ${token.splToken}`);
    const ata2022 = await client.callTool({
      name: "keys_solana_token_address_get",
      arguments: {
        owner: token.owner,
        mint: token.mint,
        tokenProgram: "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
      },
    });
    expect(text(ata2022.content)).toBe(`Address: ${token.token2022}`);

    for (const [args, message] of [
      [{ programId, seeds: onCurve.seeds, bump: String(onCurve.bump) }, "ed25519 curve"],
      [{ programId, seeds: [], bump: "256" }, "Invalid arguments at /bump"],
      [{ programId, seeds: [], bump: 0 }, "Invalid arguments at /bump"],
      [{ programId, seeds: [{ text: "a".repeat(33) }] }, "Invalid arguments at /seeds/0/text"],
      [{ programId, seeds: [{ text: "żółw".repeat(5) }] }, "Seed 0 is 35 bytes"],
      [{ programId, seeds: [{ text: "a", hex: "00" }] }, "takes exactly one of"],
      [{ programId, seeds: [{}] }, "takes exactly one of"],
      [{ programId, seeds: [{ u64: "18446744073709551616" }] }, "below 2^64"],
      [{ programId, seeds: [{ address: "z".repeat(44) }] }, "Seed 0 address must be a Solana"],
      [{ programId: "z".repeat(44), seeds: [] }, "programId must be"],
      [{ programId, seeds: Array.from({ length: 16 }, () => ({ hex: "" })) }, "at /seeds"],
    ] as const) {
      const failed = await client.callTool({
        name: "keys_solana_program_address_get",
        arguments: args,
      });
      expect(failed.isError, message).toBe(true);
      expect(text(failed.content)).toContain(message);
    }
  });

  it("derives XRPL from family seeds and checks its DER signatures through MCP", async () => {
    const client = await connectTestClient();
    const { master, ed25519 } = xrplTestVectors.seeds;
    for (const seed of [master, ed25519]) {
      const response = await client.callTool({
        name: "keys_wallet_derive",
        arguments: { chain: "xrpl", privateKey: seed.seed },
      });
      expect(response.isError).not.toBe(true);
      expect(text(response.content)).toContain(`Address: ${seed.address}`);
      expect(text(response.content)).not.toContain(seed.privateKey);
    }

    const elsewhere = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "solana", privateKey: master.seed },
    });
    expect(elsewhere.isError).toBe(true);
    expect(text(elsewhere.content)).toContain("A Solana secret is 64 bytes");

    const { publicKey, address } = xrplTestVectors.ed25519;
    const typed = await client.callTool({
      name: "keys_address_get",
      arguments: { chain: "xrpl", publicKey, addressType: "ed25519" },
    });
    expect(text(typed.content)).toContain(`Address: ${address}`);
    const untyped = await client.callTool({
      name: "keys_address_get",
      arguments: { chain: "xrpl", publicKey },
    });
    expect(untyped.isError).toBe(true);
    expect(text(untyped.content)).toContain("pass ed25519 as the address type");

    const { message, signatures, secp256k1 } = xrplTestVectors;
    const verified = await client.callTool({
      name: "keys_message_verify",
      arguments: {
        chain: "xrpl",
        message,
        signature: signatures.secp256k1,
        publicKey: secp256k1.publicKey,
      },
    });
    expect(text(verified.content)).toBe("Signature is valid");

    const [[path, , hdAddress]] = xrplTestVectors.hd;
    const hd = await client.callTool({
      name: "keys_hd_wallet_derive",
      arguments: { chain: "xrpl", mnemonic: bip39TestVectors.mnemonic, path },
    });
    expect(text(hd.content)).toContain(`Address: ${hdAddress}`);
  });

  it("reads NEAR keys as NEAR prints them and finds the Ledger account", async () => {
    const client = await connectTestClient();
    const [[, , publicKey, nearKey], , [ledgerPath, , ledgerAccount]] = nearTestVectors.wallets;
    const account = await client.callTool({
      name: "keys_address_get",
      arguments: { chain: "near", publicKey: nearKey },
    });
    expect(text(account.content)).toBe(`Address: ${publicKey}`);

    const elsewhere = await client.callTool({
      name: "keys_address_get",
      arguments: { chain: "solana", publicKey: nearKey },
    });
    expect(elsewhere.isError).toBe(true);
    expect(text(elsewhere.content)).toContain(
      "is how NEAR writes a key. Give solana the key in hex",
    );

    const verified = await client.callTool({
      name: "keys_message_verify",
      arguments: {
        chain: "near",
        message: nearTestVectors.message,
        signature: nearTestVectors.signature,
        publicKey: nearKey,
      },
    });
    expect(text(verified.content)).toBe("Signature is valid");

    const named = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "near", address: "alice.near" },
    });
    expect(text(named.content)).toBe("alice.near is not a valid near address");

    const scan = await client.callTool({
      name: "keys_hd_wallet_scan",
      arguments: { chain: "near", mnemonic: bip39TestVectors.mnemonic, address: ledgerAccount },
    });
    expect(text(scan.content)).toContain("Match: ledger,");
    expect(text(scan.content)).toContain(`Path: ${ledgerPath}`);
  });

  it("takes a Cosmos prefix on cosmos and nowhere else", async () => {
    const client = await connectTestClient();
    const [[path, , publicKey, , osmoAddress], , [scanPath, , , , , scanAddress]] =
      cosmosTestVectors.wallets;
    const derived = await client.callTool({
      name: "keys_hd_wallet_derive",
      arguments: { chain: "cosmos", mnemonic: bip39TestVectors.mnemonic, path, prefix: "osmo" },
    });
    expect(text(derived.content)).toContain(`Address: ${osmoAddress}`);

    const address = await client.callTool({
      name: "keys_address_get",
      arguments: { chain: "cosmos", publicKey },
    });
    expect(text(address.content)).toBe(`Address: ${cosmosTestVectors.wallets[0][3]}`);

    const elsewhere = await client.callTool({
      name: "keys_address_get",
      arguments: { chain: "bitcoin", publicKey, prefix: "osmo" },
    });
    expect(elsewhere.isError).toBe(true);
    expect(text(elsewhere.content)).toContain("Leave it out on bitcoin");

    const validated = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "cosmos", address: osmoAddress },
    });
    expect(text(validated.content)).toBe(`${osmoAddress} is not a valid cosmos address`);

    const signed = await client.callTool({
      name: "keys_message_sign",
      arguments: {
        chain: "cosmos",
        message: cosmosTestVectors.message,
        privateKey: cosmosTestVectors.wallets[0][1],
      },
    });
    expect(text(signed.content)).toContain(cosmosTestVectors.signature);

    const verified = await client.callTool({
      name: "keys_message_verify",
      arguments: {
        chain: "cosmos",
        message: cosmosTestVectors.message,
        signature: cosmosTestVectors.signature,
        publicKey,
      },
    });
    expect(text(verified.content)).toBe("Signature is valid");

    const scan = await client.callTool({
      name: "keys_hd_wallet_scan",
      arguments: {
        chain: "cosmos",
        mnemonic: bip39TestVectors.mnemonic,
        address: scanAddress,
        prefix: "celestia",
      },
    });
    expect(text(scan.content)).toContain("Match: bip44,");
    expect(text(scan.content)).toContain(`Path: ${scanPath}`);
  });

  it("derives Decred through the MCP schema and executor", async () => {
    const client = await connectTestClient();
    const response = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "decred", privateKey: decredTestVectors.privateKey },
    });
    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toContain(decredTestVectors.addresses.mainnet);
    expect(text(response.content)).not.toContain(decredTestVectors.privateKey);
  });

  it("derives and signs Stellar through the MCP schema and executor", async () => {
    const client = await connectTestClient();
    const [message, , signature] = stellarTestVectors.messages[1];
    const wallet = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "stellar", privateKey: stellarTestVectors.privateKey },
    });
    expect(wallet.isError).not.toBe(true);
    expect(text(wallet.content)).toContain(stellarTestVectors.address);
    expect(text(wallet.content)).not.toContain(stellarTestVectors.privateKey);

    const signed = await client.callTool({
      name: "keys_message_sign",
      arguments: { chain: "stellar", message, privateKey: stellarTestVectors.privateKey },
    });
    expect(signed.isError).not.toBe(true);
    expect(text(signed.content)).toContain(signature);
  });

  it("signs an Ethereum message with the recovery byte on request", async () => {
    const client = await connectTestClient();
    const [message, , signatureWithV] = ethereumTestVectors.messages[1];

    const plain = await client.callTool({
      name: "keys_message_sign",
      arguments: {
        chain: "ethereum",
        message,
        privateKey: ethereumTestVectors.privateKey,
      },
    });
    expect(text(plain.content)).toContain(signatureWithV.slice(0, 128));
    expect(text(plain.content)).not.toContain(signatureWithV);

    const recovered = await client.callTool({
      name: "keys_message_sign",
      arguments: {
        chain: "ethereum",
        message,
        privateKey: ethereumTestVectors.privateKey,
        recovered: true,
      },
    });
    expect(recovered.isError).not.toBe(true);
    expect(text(recovered.content)).toContain(signatureWithV);

    const verified = await client.callTool({
      name: "keys_message_verify",
      arguments: {
        chain: "ethereum",
        message,
        signature: signatureWithV,
        publicKey: ethereumTestVectors.publicKey,
      },
    });
    expect(text(verified.content)).toContain("Signature is valid");
  });

  it("rejects 0x hex at the schema instead of calling a valid signature invalid", async () => {
    const client = await connectTestClient();
    const [message, , signature] = ethereumTestVectors.messages[1];
    const { privateKey, publicKey } = ethereumTestVectors;

    for (const [name, arguments_, field] of [
      [
        "keys_message_verify",
        { chain: "ethereum", message, signature: `0x${signature}`, publicKey },
        "/signature",
      ],
      [
        "keys_message_verify",
        { chain: "ethereum", message, signature, publicKey: `0x${publicKey}` },
        "/publicKey",
      ],
      [
        "keys_message_sign",
        { chain: "ethereum", message, privateKey: `0x${privateKey}` },
        "/privateKey",
      ],
      ["keys_wallet_derive", { chain: "ethereum", privateKey: `0x${privateKey}` }, "/privateKey"],
      ["keys_address_get", { chain: "ethereum", publicKey: `0x${publicKey}` }, "/publicKey"],
    ] as const) {
      const response = await client.callTool({ name, arguments: arguments_ });
      expect(response.isError).toBe(true);
      expect(text(response.content)).toContain(`Invalid arguments at ${field}`);
    }
  });

  it("reports an error for a chain without a recoverable signature", async () => {
    const client = await connectTestClient();

    const response = await client.callTool({
      name: "keys_message_sign",
      arguments: {
        chain: "solana",
        message: "hello",
        privateKey: secp256k1TestVectors.privateKey,
        recovered: true,
      },
    });

    expect(response.isError).toBe(true);
    expect(text(response.content)).toContain("secp256k1 only");
  });

  it("signs Litecoin Core's base64 and verifies it against the key", async () => {
    const client = await connectTestClient();
    const { privateKey, message, signature } = litecoinTestVectors.signed;

    const signed = await client.callTool({
      name: "keys_message_sign",
      arguments: { chain: "litecoin", network: "testnet", message, privateKey, recovered: true },
    });
    expect(signed.isError).not.toBe(true);
    expect(text(signed.content)).toBe(`Signature: ${signature}`);

    const verified = await client.callTool({
      name: "keys_message_verify",
      arguments: {
        chain: "litecoin",
        message,
        signature,
        publicKey: bitcoinGoldTestVectors.signed.publicKey,
      },
    });
    expect(text(verified.content)).toBe("Signature is valid");
  });

  it("recovers the signer of Core's signature and matches its address", async () => {
    const client = await connectTestClient();
    const { message, compactSignature, address } = bitcoinMessageVectors;

    const response = await client.callTool({
      name: "keys_message_recover",
      arguments: {
        chain: "bitcoin",
        network: "testnet",
        message,
        signature: compactSignature,
        address,
      },
    });

    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toBe(
      [
        "Chain: bitcoin (testnet)",
        `Public key: ${bitcoinGoldTestVectors.signed.publicKey}`,
        `Address: ${address} (legacy)`,
        "Given address: match (legacy)",
      ].join("\n"),
    );
  });

  it("reads Core's signature that lost its trailing = in a copy", async () => {
    const client = await connectTestClient();
    const { message, compactSignature, address } = bitcoinMessageVectors;
    const signature = compactSignature.slice(0, -1);
    expect(signature).toHaveLength(87);

    const recovered = await client.callTool({
      name: "keys_message_recover",
      arguments: { chain: "bitcoin", network: "testnet", message, signature, address },
    });
    expect(recovered.isError).not.toBe(true);
    expect(text(recovered.content)).toContain("Given address: match (legacy)");

    const verified = await client.callTool({
      name: "keys_message_verify",
      arguments: {
        chain: "bitcoin",
        network: "testnet",
        message,
        signature,
        publicKey: bitcoinGoldTestVectors.signed.publicKey,
      },
    });
    expect(text(verified.content)).toBe("Signature is valid");
  });

  it("matches a SegWit address signed under Electrum's P2PKH header, in any case", async () => {
    const client = await connectTestClient();
    const { message, signatures } = bip137MessageVectors;
    const [, , [, segwit, , electrum]] = signatures;
    const signature = base64.encode(hex.decode(electrum));

    const matched = await client.callTool({
      name: "keys_message_recover",
      arguments: { chain: "bitcoin", message, signature, address: segwit.toUpperCase() },
    });
    expect(text(matched.content)).toContain("Given address: match (segwit)");

    const otherMessage = await client.callTool({
      name: "keys_message_recover",
      arguments: { chain: "bitcoin", message: `${message}!`, signature, address: segwit },
    });
    expect(otherMessage.isError).not.toBe(true);
    expect(text(otherMessage.content)).toContain("Given address: no match");
  });

  it("holds a BIP137 header to the one address type it names", async () => {
    const client = await connectTestClient();
    const { message, signatures } = bip137MessageVectors;
    const [, [, p2sh, bip137]] = signatures;
    const signature = base64.encode(hex.decode(bip137));
    const signer = await client.callTool({
      name: "keys_message_recover",
      arguments: { chain: "bitcoin", message, signature, address: p2sh },
    });
    expect(text(signer.content)).toContain(`Address: ${p2sh} (p2sh)`);
    expect(text(signer.content)).toContain("Given address: match (p2sh)");

    const publicKey = /Public key: ([0-9a-f]+)/u.exec(text(signer.content))?.[1] ?? "";
    const segwit = new Bitcoin().getAddress(publicKey, "segwit");
    const response = await client.callTool({
      name: "keys_message_recover",
      arguments: { chain: "bitcoin", message, signature, address: segwit },
    });
    expect(text(response.content)).toContain("Given address: no match");
  });

  it("verifies BIP322 signatures through MCP with the verdict and its reason", async () => {
    const client = await connectTestClient();
    const { address, message, signature } = bip322Vectors.unprefixed;

    const valid = await client.callTool({
      name: "keys_bip322_verify",
      arguments: { address, message, signature },
    });
    expect(valid.isError).not.toBe(true);
    expect(text(valid.content)).toBe(
      "Signature is valid (simple, segwit)\nPublic key: 02c7f12003196442943d8588e01aee840423cc54fc1521526a3b85c2b0cbd58872",
    );

    const [legacy] = bip322Vectors.full;
    const timed = await client.callTool({
      name: "keys_bip322_verify",
      arguments: { address: legacy.address, message: legacy.message, signature: legacy.signature },
    });
    expect(text(timed.content)).toMatch(
      /^Signature is valid \(full, legacy\)\nPublic key: 0[23][0-9a-f]{64}\nValid from lock time 2016 and sequence 2016$/u,
    );

    const wrong = await client.callTool({
      name: "keys_bip322_verify",
      arguments: { address, message: "Hello Worlds", signature },
    });
    expect(wrong.isError).not.toBe(true);
    expect(text(wrong.content)).toBe(
      "Signature is invalid (simple, segwit): ECDSA signature does not verify",
    );

    const [multisig] = bip322Vectors.inconclusive;
    const unknown = await client.callTool({
      name: "keys_bip322_verify",
      arguments: {
        address: multisig.address,
        message: multisig.message,
        signature: multisig.signature,
      },
    });
    expect(text(unknown.content)).toBe(
      "Signature is inconclusive (simple, p2wsh): P2WSH scripts need a script interpreter",
    );

    for (const [args, error] of [
      [{ address, message, signature, network: "testnet" }, "not a valid bitcoin testnet address"],
      [{ address, message, signature: "not base64!" }, "Invalid arguments at /signature"],
      [{ address, message, signature, extra: true }, "Invalid arguments"],
    ] as const) {
      const failed = await client.callTool({ name: "keys_bip322_verify", arguments: args });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(error);
    }
  });

  it("signs by BIP322 through MCP for each address type, verifiable by the verify tool", async () => {
    const client = await connectTestClient();
    const privateKey = secp256k1TestVectors.privateKey;
    for (const addressType of ["legacy", "p2sh", "segwit", "taproot"] as const) {
      const signed = await client.callTool({
        name: "keys_bip322_sign",
        arguments: { message: "disposable", privateKey, addressType },
      });
      expect(signed.isError).not.toBe(true);
      const [, signature = "", address = ""] =
        /^Signature: (\S+)\nAddress: (\S+) \(/u.exec(text(signed.content)) ?? [];
      expect(address).toBe(secp256k1TestVectors.addresses[addressType]);
      const verified = await client.callTool({
        name: "keys_bip322_verify",
        arguments: { address, message: "disposable", signature },
      });
      expect(text(verified.content)).toMatch(/^Signature is valid/u);
    }

    const segwit = await client.callTool({
      name: "keys_bip322_sign",
      arguments: {
        message: "Hello World",
        privateKey: decodeWIF(bip322Vectors.segwitKey, { chain: "bitcoin" }).privateKey,
        addressType: "segwit",
      },
    });
    expect(text(segwit.content)).toBe(
      `Signature: ${bip322Vectors.simple[3]?.signature}\nAddress: ${bip322Vectors.unprefixed.address} (segwit, simple)`,
    );

    const failed = await client.callTool({
      name: "keys_bip322_sign",
      arguments: { message: "x", privateKey, addressType: "segwit", compressed: false },
    });
    expect(failed.isError).toBe(true);
    expect(text(failed.content)).toContain("compressed applies to legacy only");
    expect(text(failed.content)).not.toContain(privateKey);
  });

  it("reads r, s and z of a transaction input through MCP and names each hash type", async () => {
    const client = await connectTestClient();
    const { transaction, spent, r, publicKey } = transactionVectors.reusedNonce2012;
    const legacy = await client.callTool({
      name: "keys_transaction_signatures_extract",
      arguments: { transaction, index: 0, spent: spent.slice(0, 1) },
    });
    expect(legacy.isError).not.toBe(true);
    expect(text(legacy.content)).toBe(
      [
        "Input 0: 1 signature",
        "1. ecdsa SIGHASH_ALL",
        `   r: ${r}`,
        "   s: 44e1ff2dfd8102cf7a47c21d5c9fd5701610d04953c6836596b4fe9dd2f53e3e",
        "   z: c0e2d0a89a348de88fda08211c70d1d7e52ccef2eb9459911bf977d587784c6e",
        `   key: ${publicKey}`,
      ].join("\n"),
    );

    const multisig = await client.callTool({
      name: "keys_transaction_signatures_extract",
      arguments: {
        transaction: transactionVectors.p2shP2wsh.transaction,
        index: 0,
        spent: transactionVectors.p2shP2wsh.spent,
      },
    });
    expect(text(multisig.content).match(/^\d\. ecdsa .+$/gmu)).toEqual([
      "1. ecdsa SIGHASH_ALL",
      "2. ecdsa SIGHASH_NONE",
      "3. ecdsa SIGHASH_SINGLE",
      "4. ecdsa SIGHASH_ALL|ANYONECANPAY",
      "5. ecdsa SIGHASH_NONE|ANYONECANPAY",
      "6. ecdsa SIGHASH_SINGLE|ANYONECANPAY",
    ]);

    const [defaultInput] = transactionVectors.taproot.inputs.filter(
      (input) => input.hashType === 0,
    );
    const schnorr = await client.callTool({
      name: "keys_transaction_signatures_extract",
      arguments: {
        transaction: transactionVectors.taproot.signed,
        index: defaultInput?.index,
        spent: transactionVectors.taproot.spent,
      },
    });
    expect(text(schnorr.content)).toContain("1. schnorr SIGHASH_DEFAULT");

    for (const [args, error] of [
      [{ transaction, index: 2, spent }, "Index must be an input of the transaction, 0 to 1"],
      [{ transaction, index: 0, spent: [...spent, ...spent] }, "one spent output for each"],
      [{ transaction: "0x00", index: 0, spent }, "Invalid arguments at /transaction"],
      [{ transaction, index: 0, spent: [] }, "Invalid arguments at /spent"],
      [{ transaction, index: 0, spent: [{ script: "", value: 1, extra: 1 }] }, "Invalid arguments"],
      [{ transaction, index: 0.5, spent }, "Invalid arguments at /index"],
    ] as const) {
      const failed = await client.callTool({
        name: "keys_transaction_signatures_extract",
        arguments: args,
      });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(error);
    }
  });

  it("recovers the signer of an EVM transaction through MCP, raw or as JSON", async () => {
    const client = await connectTestClient();
    const { preEip155, type2 } = evmTransactionVectors;
    const raw = await client.callTool({
      name: "keys_transaction_signer_recover",
      arguments: { transaction: type2.raw },
    });
    expect(raw.isError).not.toBe(true);
    expect(text(raw.content)).toBe(
      [
        "Type: 2 (EIP-1559), chain 1",
        `Hash: ${type2.hash}`,
        `Public key: ${type2.publicKey}`,
        `Address: ${type2.address}`,
        `r: ${type2.json.r.slice(2)}`,
        `s: ${type2.json.s.slice(2)}`,
        `z: ${type2.z}`,
      ].join("\n"),
    );

    const json = await client.callTool({
      name: "keys_transaction_signer_recover",
      arguments: { transaction: JSON.stringify(preEip155.json) },
    });
    expect(text(json.content)).toMatch(
      new RegExp(
        `^Type: legacy, signed before EIP-155, so no chain id\nHash: ${preEip155.hash}\n`,
        "u",
      ),
    );

    for (const [args, error] of [
      [
        { transaction: `0x03${type2.raw.slice(4)}` },
        "Type 3 blob transactions are not supported yet",
      ],
      [{ transaction: JSON.stringify({ ...type2.json, value: "0x1" }) }, "not the stated hash"],
      [{ transaction: '{"nonce":' }, "Transaction JSON does not parse"],
      [{ transaction: "" }, "Invalid arguments at /transaction"],
      [{ transaction: type2.raw, json: "{}" }, "Invalid arguments"],
    ] as const) {
      const failed = await client.callTool({
        name: "keys_transaction_signer_recover",
        arguments: args,
      });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(error);
    }
  });

  it("gives every address of a multisig or a script through MCP", async () => {
    const client = await connectTestClient();
    const multisig = await client.callTool({
      name: "keys_script_address_get",
      arguments: { threshold: 2, publicKeys: [...multisigVector.keys].reverse(), sorted: true },
    });
    expect(multisig.isError).not.toBe(true);
    expect(text(multisig.content)).toBe(
      [
        `Script: ${multisigVector.script} (71 bytes)`,
        `P2SH: ${multisigVector.mainnet.p2sh}`,
        `P2WSH: ${multisigVector.mainnet.p2wsh}`,
        `P2SH-P2WSH: ${multisigVector.mainnet["p2sh-p2wsh"]}`,
      ].join("\n"),
    );
    const large = await client.callTool({
      name: "keys_script_address_get",
      arguments: { script: "51".repeat(521), network: "testnet" },
    });
    expect(text(large.content).split("\n")).toEqual([
      "P2SH: none, P2SH takes a script of at most 520 bytes, this one is 521",
      expect.stringMatching(/^P2WSH: tb1q/u),
      expect.stringMatching(/^P2SH-P2WSH: 2/u),
    ]);

    const cash = await client.callTool({
      name: "keys_script_address_get",
      arguments: { threshold: 1, publicKeys: multisigVector.keys, chain: "bitcoincash" },
    });
    expect(text(cash.content)).toBe(
      [
        `Script: ${cashMultisigVector.script} (71 bytes)`,
        `P2SH: ${cashMultisigVector.mainnet.p2sh}`,
        `P2SH32: ${cashMultisigVector.mainnet.p2sh32}`,
      ].join("\n"),
    );

    for (const [args, error] of [
      [{ script: multisigVector.script, publicKeys: multisigVector.keys }, "Pass either script"],
      [{ threshold: 2 }, "Pass either script"],
      [{ publicKeys: multisigVector.keys }, "publicKeys need a threshold"],
      [
        { threshold: 3, publicKeys: multisigVector.keys },
        "threshold must be an integer from 1 to 2",
      ],
      [{ script: multisigVector.script, sorted: true }, "threshold and sorted go with publicKeys"],
      [{ script: "0x51" }, "Invalid arguments at /script"],
      [{ threshold: 1, publicKeys: ["02"] }, "Invalid arguments at /publicKeys/0"],
    ] as const) {
      const failed = await client.callTool({ name: "keys_script_address_get", arguments: args });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(error);
    }
  });

  it("derives descriptor addresses and checksums through MCP without echoing a key", async () => {
    const client = await connectTestClient();
    const [plain, , , ranged] = descriptorVectors.core;
    const single = await client.callTool({
      name: "keys_descriptor_derive",
      arguments: { descriptor: `${plain.descriptor}#${plain.checksum}` },
    });
    expect(single.isError).not.toBe(true);
    expect(text(single.content)).toBe(
      `Checksum: ${plain.checksum}, matches the one given\nAddress: ${plain.addresses[0]}`,
    );
    const range = await client.callTool({
      name: "keys_descriptor_derive",
      arguments: { descriptor: ranged.descriptor, index: ranged.first, count: 3 },
    });
    expect(text(range.content)).toBe(
      [
        `Checksum: ${ranged.checksum}`,
        ...ranged.addresses.map((address, offset) => `Index ${ranged.first + offset}: ${address}`),
      ].join("\n"),
    );

    const wif = "L4rK1yDtCWekvXuE6oXD9jCYfFNV2cWRpVuPLBcCU2z8TrisoyY1";
    const secret = await client.callTool({
      name: "keys_descriptor_derive",
      arguments: { descriptor: `wpkh(${wif})` },
    });
    expect(text(secret.content)).toContain("Address: bc1qngw83fg8dz0k749cg7k3emc7v98wy0c74dlrkd");
    expect(JSON.stringify(secret)).not.toContain(wif);

    for (const [args, error] of [
      [{ descriptor: `${plain.descriptor}#qqqqqqqq` }, "does not match the descriptor"],
      [{ descriptor: plain.descriptor, index: 1 }, "has no /* step; leave index and count out"],
      [{ descriptor: ranged.descriptor, index: 2 ** 31 - 1, count: 2 }, "below 2^31"],
      [{ descriptor: ranged.descriptor, count: 101 }, "Invalid arguments at /count"],
      [{ descriptor: `pk(${multisigVector.keys[0]})` }, "pk() has no address here"],
      [{ descriptor: `wpkh(${wif.slice(0, -1)}2)` }, "Key is not hex, a mainnet WIF"],
    ] as const) {
      const failed = await client.callTool({ name: "keys_descriptor_derive", arguments: args });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(error);
      expect(text(failed.content)).not.toContain(wif.slice(0, -1));
    }
  });

  it("recovers a reused nonce key through MCP and answers with the public key alone", async () => {
    const client = await connectTestClient();
    const { r, first, second } = reusedNonceVector;
    const signatures = [
      { r, ...first },
      { r, ...second },
    ];
    const recovered = await client.callTool({
      name: "keys_secp256k1_nonce_recover",
      arguments: { signatures },
    });
    expect(recovered.isError).not.toBe(true);
    expect(text(recovered.content)).toBe(
      [
        "Recovered the private key of 03f973a0b87062c389d125d8199e803b832b6ac6bf7867a4f6cd87506060fc4c58: both signatures verify under it.",
        "The key stays out of this answer; recoverReusedNonce from @agntn/keys/secp256k1 returns it with the nonce.",
      ].join("\n"),
    );
    const everything = JSON.stringify(recovered);
    expect(everything).not.toContain(reusedNonceVector.privateKey);
    expect(everything).not.toContain(reusedNonceVector.nonce);

    const matched = await client.callTool({
      name: "keys_secp256k1_nonce_recover",
      arguments: {
        signatures,
        publicKey: "03f973a0b87062c389d125d8199e803b832b6ac6bf7867a4f6cd87506060fc4c58",
      },
    });
    expect(text(matched.content)).toContain("and it matches publicKey");

    for (const [args, error] of [
      [{ signatures: [signatures[0], { ...second, r: "01" }] }, "different r"],
      [{ signatures: [signatures[0], { r, s: second.s, z: first.z }] }, "same digest"],
      [{ signatures, type: "schnorr" }, "x-only public key"],
      [{ signatures, publicKey: transactionVectors.p2wpkh.publicKey }, "does not match publicKey"],
      [{ signatures: [signatures[0]] }, "Invalid arguments at /signatures"],
      [{ signatures: [signatures[0], { ...signatures[1], k: "1" }] }, "Invalid arguments"],
      [{ signatures, type: "dsa" }, "Invalid arguments at /type"],
    ] as const) {
      const failed = await client.callTool({
        name: "keys_secp256k1_nonce_recover",
        arguments: args,
      });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(error);
    }
  });

  it("recovers a known nonce key through MCP and names public keys alone", async () => {
    const client = await connectTestClient();
    const { asSigned, flipped } = knownNonceVectors;
    const signature = { r: asSigned.r, s: asSigned.s, z: asSigned.z };
    const open = await client.callTool({
      name: "keys_secp256k1_known_nonce_recover",
      arguments: { signature, nonce: asSigned.nonce },
    });
    expect(open.isError).not.toBe(true);
    expect(text(open.content)).toBe(
      [
        "The nonce gives r. The signature verifies under:",
        `${asSigned.publicKey} if the nonce signed s as given`,
        "02e542fcc8f5539fcb3f6f7ff22c16419c9f84824903db3b3d6cf36f77ddfd8afe if the nonce signed n - s and s was flipped afterwards",
        "Pass publicKey to settle which one signed.",
        "The key stays out of this answer; recoverKnownNonce from @agntn/keys/secp256k1 returns it.",
      ].join("\n"),
    );
    expect(JSON.stringify(open)).not.toContain(asSigned.privateKey);

    const settled = await client.callTool({
      name: "keys_secp256k1_known_nonce_recover",
      arguments: {
        signature: { r: flipped.r, s: flipped.s, z: flipped.z },
        nonce: flipped.nonce,
        publicKey: flipped.publicKey,
      },
    });
    expect(text(settled.content)).toBe(
      [
        `Recovered the private key of ${flipped.publicKey}, which matches publicKey: the nonce signed n - s and s was flipped afterwards.`,
        "The key stays out of this answer; recoverKnownNonce from @agntn/keys/secp256k1 returns it.",
      ].join("\n"),
    );

    for (const [args, error] of [
      [{ signature, nonce: flipped.nonce }, "The nonce does not give r"],
      [{ signature, nonce: "0" }, "from 1 to the curve order minus 1"],
      [
        { signature, nonce: asSigned.nonce, publicKey: flipped.publicKey },
        "Neither key the nonce gives matches publicKey",
      ],
      [{ signature }, "must have required properties nonce"],
      [{ signature: { ...signature, k: "1" }, nonce: asSigned.nonce }, "Invalid arguments"],
      [{ signature, nonce: `0x${asSigned.nonce}` }, "Invalid arguments at /nonce"],
      [{ signature, nonce: asSigned.nonce, publicKey: "00".repeat(32) }, "Invalid arguments"],
    ] as const) {
      const failed = await client.callTool({
        name: "keys_secp256k1_known_nonce_recover",
        arguments: args,
      });
      expect(failed.isError).toBe(true);
      expect(text(failed.content)).toContain(error);
      expect(text(failed.content)).not.toContain(asSigned.nonce);
    }
  });

  it("refuses what keys_message_recover cannot read instead of reporting no match", async () => {
    const client = await connectTestClient();
    const { message, compactSignature } = bitcoinMessageVectors;

    for (const [arguments_, error] of [
      [
        {
          chain: "bitcoin",
          message,
          signature: compactSignature,
          address: "1BoatSLRHtKNngkdXEeobR76b53LETtpyX",
        },
        "Address is not a valid bitcoin mainnet address",
      ],
      [{ chain: "ethereum", message, signature: compactSignature }, "65 bytes of r||s||v"],
      [{ chain: "solana", message, signature: compactSignature }, "solana does not write"],
      [{ chain: "bitcoin", message, signature: "00".repeat(65) }, "65 bytes of base64"],
      [
        { chain: "bitcoin", message, signature: "00".repeat(64) },
        "Invalid arguments at /signature",
      ],
    ] as const) {
      const response = await client.callTool({
        name: "keys_message_recover",
        arguments: arguments_,
      });
      expect(response.isError).toBe(true);
      expect(text(response.content)).toContain(error);
    }

    const verified = await client.callTool({
      name: "keys_message_verify",
      arguments: {
        chain: "ethereum",
        message,
        signature: compactSignature,
        publicKey: bitcoinGoldTestVectors.signed.publicKey,
      },
    });
    expect(verified.isError).toBe(true);
    expect(text(verified.content)).toContain("65 bytes of r||s||v");
  });

  it("recovers personal_sign, EIP-712 and digest signers on EVM chains and TRON", async () => {
    const client = await connectTestClient();
    const { personalSign, mail, hunt } = evmRecoverTestVectors;
    const recover = async (arguments_: Readonly<Record<string, unknown>>): Promise<string> => {
      const response = await client.callTool({
        name: "keys_message_recover",
        arguments: arguments_,
      });
      expect(response.isError).not.toBe(true);
      return text(response.content);
    };

    expect(
      await recover({
        chain: "ethereum",
        message: personalSign.message,
        signature: personalSign.signature,
        address: personalSign.address.toLowerCase(),
      }),
    ).toMatch(/^Address: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266\nGiven address: match$/mu);

    expect(
      await recover({
        chain: "ethereum",
        typedData: JSON.stringify(mail.typedData),
        signature: mail.signature,
        address: mail.address,
      }),
    ).toBe(
      [
        "Chain: ethereum (mainnet)",
        `EIP-712 digest: ${mail.digest}`,
        `Public key: ${ethereumTestVectors.publicKeyUncompressed}`,
        `Address: ${mail.address}`,
        "Given address: match",
      ].join("\n"),
    );

    expect(
      await recover({
        chain: "base",
        typedData: JSON.stringify(hunt.typedData),
        signature: hunt.signature,
        address: personalSign.address,
      }),
    ).toContain("Given address: no match");

    expect(
      await recover({ chain: "ethereum", digest: mail.digest, signature: mail.signature }),
    ).toContain(`Address: ${mail.address}`);

    const [message, , signature] = tronTestVectors.messages[1];
    expect(
      await recover({ chain: "tron", message, signature, address: tronTestVectors.address }),
    ).toContain("Given address: match");
  });

  it("refuses recover input it cannot read on EVM chains", async () => {
    const client = await connectTestClient();
    const { mail } = evmRecoverTestVectors;
    for (const [arguments_, error] of [
      [
        { chain: "ethereum", signature: mail.signature },
        "exactly one of message, typedData and digest",
      ],
      [
        { chain: "ethereum", message: "x", digest: mail.digest, signature: mail.signature },
        "exactly one of message, typedData and digest",
      ],
      [
        { chain: "ethereum", typedData: "{nope", signature: mail.signature },
        "Typed data must be JSON",
      ],
      [
        { chain: "ethereum", typedData: "[1,2]", signature: mail.signature },
        "types, primaryType, domain and message",
      ],
      [
        {
          chain: "ethereum",
          typedData: JSON.stringify({ ...mail.typedData, primaryType: "Letter" }),
          signature: mail.signature,
        },
        'Primary type "Letter" is not one of types',
      ],
      [
        { chain: "ethereum", digest: `0x${mail.digest}`, signature: mail.signature },
        "Invalid arguments at /digest",
      ],
      [
        { chain: "bitcoin", digest: mail.digest, signature: mail.signature },
        "bitcoin does not sign digests",
      ],
      [
        { chain: "ethereum", digest: mail.digest, signature: `${mail.signature.slice(0, 128)}1d` },
        "v must be 27, 28, 0 or 1",
      ],
    ] as const) {
      const response = await client.callTool({
        name: "keys_message_recover",
        arguments: arguments_,
      });
      expect(response.isError).toBe(true);
      expect(text(response.content)).toContain(error);
    }
  });

  it("calls a well formed base64 signature that recovers no key invalid, as Core does", async () => {
    const client = await connectTestClient();
    const { message, compactSignature } = bitcoinMessageVectors;
    const publicKey = bitcoinGoldTestVectors.signed.publicKey;
    const empty = base64.encode(Uint8Array.of(31, ...new Uint8Array(64)));
    const header = base64.encode(Uint8Array.of(26, ...base64.decode(compactSignature).subarray(1)));

    const verdict = await client.callTool({
      name: "keys_message_verify",
      arguments: { chain: "bitcoin", message, signature: empty, publicKey },
    });
    expect(verdict.isError).not.toBe(true);
    expect(text(verdict.content)).toBe("Signature is invalid");

    const refused = await client.callTool({
      name: "keys_message_verify",
      arguments: { chain: "bitcoin", message, signature: header, publicKey },
    });
    expect(refused.isError).toBe(true);
    expect(text(refused.content)).toContain("27 to 42");
  });

  it("validates a known Bitcoin address", async () => {
    const client = await connectTestClient();

    const response = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "bitcoin", address: "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu" },
    });

    expect(response.isError).not.toBe(true);
    expect(text(response.content)).toContain("is a valid bitcoin address");
  });

  it("shows EIP-55 once on Base and never repairs a failed checksum", async () => {
    const client = await connectTestClient();
    const { address } = ethereumTestVectors;
    const upper = `0x${address.slice(2).toUpperCase()}`;
    const wrong = address.replace("0xC", "0xc");
    const validate = async (input: string) => {
      const result = await client.callTool({
        name: "keys_address_validate",
        arguments: { chain: "base", address: input },
      });
      return text(result.content);
    };

    expect(await validate(upper)).toBe(`${upper} is a valid base address\nEIP-55: ${address}`);
    expect(await validate(address)).toBe(`${address} is a valid base address`);
    expect(await validate(wrong)).toBe(`${wrong} is not a valid base address`);
  });

  it("names the network an address belongs to when it fails on the other", async () => {
    const client = await connectTestClient();
    const { mainnet, testnet } = bitcoinTestVectors.addresses.p2pkh;

    const onMainnet = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "bitcoin", address: testnet },
    });
    const onTestnet = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "bitcoin", address: mainnet, network: "testnet" },
    });

    expect(text(onMainnet.content)).toBe(
      `${testnet} is not a valid bitcoin address on mainnet, but it is valid on testnet`,
    );
    expect(text(onTestnet.content)).toBe(
      `${mainnet} is not a valid bitcoin address on testnet, but it is valid on mainnet`,
    );
  });

  it("rejects arguments that miss the schema", async () => {
    const client = await connectTestClient();

    const response = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "bitcoin" },
    });

    expect(response.isError).toBe(true);
    expect(text(response.content)).toContain("Invalid arguments");
  });

  it("gives a UTXO testnet coin type 1 in the path and the wallet", async () => {
    const client = await connectTestClient();

    const path = await client.callTool({
      name: "keys_bip44_generate",
      arguments: { chain: "litecoin", network: "testnet" },
    });
    expect(text(path.content)).toBe("Chain: litecoin (BIP44 coin type: 1)\nPath: m/44'/1'/0'/0/0");

    const wallet = await client.callTool({
      name: "keys_wallet_generate",
      arguments: { chain: "bitcoin", network: "testnet" },
    });
    expect(text(wallet.content)).toContain("BIP44: 1\n");
  });

  it("generates paths the ed25519 chains derive and refuses levels they lack", async () => {
    const client = await connectTestClient();
    const { mnemonic } = bip39TestVectors;

    for (const [chain, expected] of [
      ["solana", "m/44'/501'/0'/0'"],
      ["stellar", "m/44'/148'/0'"],
      ["aptos", "m/44'/637'/0'/0'/0'"],
      ["sui", "m/44'/784'/0'/0'/0'"],
      ["near", "m/44'/397'/0'"],
      ["cosmos", "m/44'/118'/0'/0/0"],
    ]) {
      const generated = await client.callTool({
        name: "keys_bip44_generate",
        arguments: { chain },
      });
      expect(generated.isError).not.toBe(true);
      expect(text(generated.content)).toContain(`Path: ${expected}`);

      const derived = await client.callTool({
        name: "keys_hd_wallet_derive",
        arguments: { chain, mnemonic, path: expected },
      });
      expect(derived.isError).not.toBe(true);
      expect(text(derived.content)).toContain("Address: ");
    }

    const cardano = await client.callTool({
      name: "keys_bip44_generate",
      arguments: { chain: "cardano", change: 2 },
    });
    expect(text(cardano.content)).toContain("Path: m/1852'/1815'/0'/2/0");

    const sui = await client.callTool({
      name: "keys_bip44_generate",
      arguments: { chain: "sui", addressType: "secp256k1" },
    });
    expect(text(sui.content)).toContain("Path: m/54'/784'/0'/0/0");

    for (const [arguments_, message] of [
      [{ chain: "stellar", addressIndex: 1 }, "Stellar paths end at the account"],
      [{ chain: "solana", addressIndex: 1 }, "Solana paths end at the change branch"],
      [{ chain: "bitcoin", change: 2 }, "change must be an integer between 0 and 1"],
      [{ chain: "cardano", change: 6 }, "change must be an integer between 0 and 5"],
      [{ chain: "bitcoin", addressType: "secp256k1" }, "is not supported for bitcoin"],
      [
        { chain: "ethereum", addressType: "secp256k1" },
        'Address type "secp256k1" is not supported for ethereum',
      ],
      [{ chain: "bitcoin", addressType: "segwit" }, "Invalid arguments"],
    ] as const) {
      const rejected = await client.callTool({
        name: "keys_bip44_generate",
        arguments: arguments_,
      });
      expect(rejected.isError).toBe(true);
      expect(text(rejected.content)).toContain(message);
    }
  });

  it("fails an unparsable BIP44 path with sanitized text", async () => {
    const client = await connectTestClient();
    const result = await client.callTool({
      name: "keys_bip44_parse",
      arguments: { path: "m/\u009B31m" },
    });
    expect(result.isError).toBe(true);
    expect(text(result.content)).toBe('keys_bip44_parse failed: Invalid BIP44 path: "m/"');
  });

  it("keeps each BIP44 tool to its own arguments at the schema", async () => {
    const client = await connectTestClient();
    const path = "m/44'/0'/0'/0/0";

    for (const [name, arguments_] of [
      ["keys_bip44_parse", {}],
      ["keys_bip44_parse", { chain: "bitcoin", path }],
      ["keys_bip44_parse", { path, account: 1 }],
      ["keys_bip44_parse", { path, addressType: "secp256k1" }],
      ["keys_bip44_generate", {}],
      ["keys_bip44_generate", { account: 1 }],
      ["keys_bip44_generate", { chain: "bitcoin", path }],
    ] as const) {
      const response = await client.callTool({ name, arguments: arguments_ });

      expect(response.isError).toBe(true);
      expect(text(response.content)).toContain("Invalid arguments");
    }

    const parsed = await client.callTool({
      name: "keys_bip44_parse",
      arguments: { path },
    });
    expect(parsed.isError).not.toBe(true);
    expect(text(parsed.content)).toContain("Coin type: 0");
  });

  it("rejects unsupported wallet options at the schema", async () => {
    const client = await connectTestClient();

    for (const arguments_ of [
      { chain: "bitcoin", network: "testnett" },
      { chain: "bitcoin", addressType: "bogus" },
    ]) {
      const response = await client.callTool({
        name: "keys_wallet_generate",
        arguments: arguments_,
      });

      expect(response.isError).toBe(true);
      expect(text(response.content)).toContain("Invalid arguments");
    }
  });

  it("names the allowed values when an option is not one of them", async () => {
    const client = await connectTestClient();

    for (const [name, arguments_, message] of [
      [
        "keys_wallet_generate",
        { chain: "bitcoin", network: "testnett" },
        "Invalid arguments at /network: must be one of mainnet, testnet, stagenet",
      ],
      [
        "keys_wif_decode",
        { chain: "ethereum", wif: wifTestVectors[0].wif },
        "Invalid arguments at /chain: must be one of bitcoin, litecoin, dash, decred, dogecoin, pepecoin",
      ],
      [
        "keys_bip39_generate",
        { words: 13 },
        "Invalid arguments at /words: must be one of 12, 15, 18, 21, 24",
      ],
      [
        "keys_bip39_indices_lookup",
        { indices: [1], indexBase: 2 },
        "Invalid arguments at /indexBase: must be one of 0, 1",
      ],
    ] as const) {
      const response = await client.callTool({ name, arguments: arguments_ });

      expect(response.isError).toBe(true);
      expect(text(response.content)).toBe(message);
    }
  });

  it("rejects prototype property names as unknown tools", async () => {
    const client = await connectTestClient();

    const response = await client.callTool({ name: "toString", arguments: {} });

    expect(response.isError).toBe(true);
    expect(response.content).toEqual([{ type: "text", text: 'Unknown keys tool: "toString"' }]);
  });

  it("removes control bytes from an echoed unknown tool name", async () => {
    const client = await connectTestClient();
    const escape = String.fromCodePoint(27);

    const response = await client.callTool({
      name: `x\nforged${escape}[31m`,
      arguments: {},
    });

    expect(response.isError).toBe(true);
    expect(text(response.content)).not.toContain("\n");
    expect(text(response.content)).not.toContain(escape);
  });

  it("removes control bytes from an echoed invalid address", async () => {
    const client = await connectTestClient();

    const response = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "bitcoin", address: "not-an-address\nforged output" },
    });

    expect(response.isError).not.toBe(true);
    expect(text(response.content)).not.toContain("\n");
    expect(text(response.content)).toContain("is not a valid bitcoin address");
  });

  it("does not echo an invalid private key in errors", async () => {
    const client = await connectTestClient();
    const privateKey = "private-fixture-that-must-not-be-echoed";

    const response = await client.callTool({
      name: "keys_wallet_derive",
      arguments: { chain: "ethereum", privateKey },
    });

    expect(response.isError).toBe(true);
    expect(text(response.content)).not.toContain(privateKey);
  });

  it("names the secp256k1 key a tool cannot use", async () => {
    const { curveOrder } = secp256k1TestVectors;
    const privateKeyError =
      "secp256k1 private key must be 32 bytes of hex, above zero and below the curve order";
    for (const [name, arguments_, error] of [
      [
        "keys_address_get",
        { chain: "bitcoin", publicKey: `02${"00".repeat(32)}` },
        "Invalid SEC1 secp256k1 public key",
      ],
      [
        "keys_address_get",
        { chain: "tron", publicKey: `04${"00".repeat(64)}` },
        "Invalid SEC1 secp256k1 public key",
      ],
      ["keys_wallet_derive", { chain: "ethereum", privateKey: curveOrder }, privateKeyError],
      ["keys_wallet_derive", { chain: "bitcoin", privateKey: "00".repeat(32) }, privateKeyError],
      [
        "keys_message_sign",
        { chain: "decred", privateKey: curveOrder, message: "hi" },
        privateKeyError,
      ],
    ] as const) {
      const response = await callTool(name, arguments_);
      expect(response.isError).toBe(true);
      expect(text(response.content)).toBe(`${name} failed: ${error}`);
    }
  });

  it("keeps repeated parameter descriptions within 64 bytes", async () => {
    const client = await connectTestClient();
    const repeated = new Map<string, number>();

    for (const tool of (await client.listTools()).tools) {
      for (const [name, property] of Object.entries(tool.inputSchema.properties ?? {})) {
        const { description } = property as { description?: unknown };
        if (typeof description !== "string" || Buffer.byteLength(description) <= 64) continue;
        const label = `${name}: ${description}`;
        repeated.set(label, (repeated.get(label) ?? 0) + 1);
      }
    }

    expect([...repeated].filter(([, count]) => count >= 5)).toEqual([]);
  });

  it("gives the polkadot testnet default the prefix description names", async () => {
    const client = await connectTestClient();
    const listed = (await client.listTools()).tools.find(
      (tool) => tool.name === "keys_address_get",
    );
    const publicKey = ed25519TestVectors.publicKey;
    const address = async (prefix?: string) =>
      text(
        (
          await client.callTool({
            name: "keys_address_get",
            arguments: { chain: "polkadot", network: "testnet", publicKey, prefix },
          })
        ).content,
      );

    expect(JSON.stringify(listed?.inputSchema.properties?.prefix)).toContain("42 on testnet");
    expect(await address()).toBe(await address("42"));
    expect(await address()).not.toBe(await address("0"));
  });

  it("names every chain when the chain is wrong, since its description lists none", async () => {
    const client = await connectTestClient();

    const result = await client.callTool({
      name: "keys_address_validate",
      arguments: { chain: "bitcoim", address: "1" },
    });

    expect(result.isError).toBe(true);
    expect(text(result.content)).toContain(`Supported: ${TOOL_CHAINS.join(", ")}`);
  });

  it("exports the listings and calls the server answers with", async () => {
    const client = await connectTestClient();
    const { privateKey, publicKeyCompressed } = secp256k1TestVectors;

    expect((await client.listTools()).tools).toEqual(toolListings);
    for (const [name, arguments_] of [
      ["keys_address_get", { chain: "bitcoin", publicKey: publicKeyCompressed }],
      ["keys_address_get", { chain: "bitcoin", publicKey: publicKeyCompressed, extra: 1 }],
      ["keys_wallet_derive", { chain: "nochain", privateKey }],
      ["keys_missing", {}],
    ] as const) {
      const direct = await callTool(name, arguments_);
      expect(direct).toEqual(await client.callTool({ name, arguments: arguments_ }));
    }
  });
});
