import { fileURLToPath } from "node:url";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { createJiti } from "jiti/static";
import type { TSchema } from "typebox";
import { Value } from "typebox/value";
import { describe, expect, it } from "vite-plus/test";
import {
  bip32ParentVector,
  bip85Vectors,
  hdScanVectors,
  bip39TestVectors,
  bip39WordOrderVector,
  bip39WordRepairVectors,
  bip39TextScanVectors,
  bip39WordSegmentVectors,
  electrumVectors,
  publicKeyEncodingVector,
  litecoinTestVectors,
  bitcoinCashTestVectors,
  bitcoinGoldTestVectors,
  bitcoinSVTestVectors,
  dashTestVectors,
  zcashTestVectors,
  eCashTestVectors,
  xrplTestVectors,
  dogecoinTestVectors,
  decredTestVectors,
  stellarTestVectors,
  wifTestVectors,
  localizedMnemonicVectors,
  invalidChecksumPuzzle,
  ed25519TestVectors,
  ethereumTestVectors,
  secp256k1TestVectors,
  slip132Vectors,
  bip38Vectors,
  brainwalletInput,
  brainwalletVectors,
  storeVectors,
  arweaveVectors,
  openpgpVectors,
  reusedNonceVector,
  knownNonceVectors,
  transactionVectors,
  evmTransactionVectors,
  descriptorVectors,
  multisigVector,
  solanaProgramAddressVectors,
} from "./fixtures.ts";
import keysExtension from "../extensions/pi/keys.ts";
import { keysTools } from "../src/tools.ts";
import { mnemonicToEntropy, validateMnemonic } from "../src/utils/bip39/index.ts";

interface RegisteredTool {
  readonly name: string;
  readonly parameters: TSchema;
  readonly execute: (
    toolCallId: string,
    params: Readonly<Record<string, unknown>>,
  ) => Promise<{
    readonly content: ReadonlyArray<{ readonly type: string; readonly text?: string }>;
    readonly details: unknown;
  }>;
}

/**
 * SAFETY: the extension only calls registerTool during registration.
 * @returns {Promise<ReadonlyMap<string, RegisteredTool>>} The tools captured from the extension
 */
async function registerTools(): Promise<ReadonlyMap<string, RegisteredTool>> {
  const tools = new Map<string, RegisteredTool>();
  const api = {
    registerTool(tool: RegisteredTool) {
      tools.set(tool.name, tool);
    },
  } as unknown as ExtensionAPI;

  await keysExtension(api);
  return tools;
}

/**
 * The tool's executor without the schema check in front of it, to prove its own guards.
 * @param tool - A registered tool.
 * @returns {RegisteredTool["execute"]} The executor, called like `execute`.
 */
function skipSchema(tool: RegisteredTool): RegisteredTool["execute"] {
  const definition = keysTools.find((candidate) => candidate.name === tool.name);
  if (!definition) throw new Error(`${tool.name} has no definition`);
  return async (_toolCallId, params) => await definition.execute(params as never, {});
}

describe("keys Pi extension", () => {
  it("summarizes a call on one clean line", async () => {
    interface RenderedTool {
      readonly name: string;
      readonly renderCall?: (args: unknown) => { render(width: number): string[] };
    }
    const pi = new Map<string, RenderedTool>();
    await keysExtension({
      registerTool(tool: RenderedTool) {
        pi.set(tool.name, tool);
      },
    } as unknown as ExtensionAPI);
    const render = (name: string, args: unknown) =>
      pi.get(name)?.renderCall?.(args).render(200).join("").trim();

    expect(render("keys_address_validate", { address: "1abc\u001B[31m\u2028forged" })).toBe(
      "Validate Address: 1abc forged",
    );
    expect(render("keys_wallet_generate", { chain: "bitcoin" })).toBe("Generate Wallet: bitcoin");
    expect(render("keys_bip39_seed_derive", { mnemonic: "secret words" })).toBe(
      "Derive BIP39 Seed",
    );
  });

  it("derives an Electrum wallet with the shared executor", async () => {
    const tool = (await registerTools()).get("keys_electrum_wallet_derive");
    if (!tool) throw new Error("Missing Electrum wallet tool");
    const vector = electrumVectors[0];
    const args = { mnemonic: vector.mnemonic, path: vector.path };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("electrum", args);
    expect(result).toMatchObject({
      details: { scheme: "electrum", seedType: "segwit", address: vector.address },
    });
    expect(JSON.stringify(result)).not.toContain(vector.mnemonic);
    await expect(tool.execute("electrum", { ...args, passphrase: false })).rejects.toThrow();
  });
  it("derives a watch-only wallet from an xpub with the shared executor", async () => {
    const tool = (await registerTools()).get("keys_xpub_wallet_derive");
    if (!tool) throw new Error("Missing xpub wallet tool");
    const [, ypub] = slip132Vectors;
    const args = { chain: "bitcoin", extendedKey: ypub.extendedKey, path: "m/0/0" };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    expect(Value.Check(tool.parameters, { ...args, path: "m/0'/0" })).toBe(false);
    await expect(tool.execute("xpub", args)).resolves.toMatchObject({
      details: { prefix: "ypub", addressType: "p2sh", address: ypub.address },
    });
    await expect(skipSchema(tool)("xpub", { ...args, path: "m/0'/0" })).rejects.toThrow(
      "hardened levels need the private key",
    );
  });
  it("scans wallet paths with the shared executor and checks its arguments without the schema", async () => {
    const tool = (await registerTools()).get("keys_hd_wallet_scan");
    if (!tool) throw new Error("Missing wallet scan tool");
    const { mnemonic, address, path } = hdScanVectors.puzzle;
    const args = { chain: "bitcoin", mnemonic, address };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    expect(Value.Check(tool.parameters, { ...args, indices: 0.5 })).toBe(false);
    await expect(tool.execute("scan", args)).resolves.toMatchObject({
      details: { found: true, checked: 1, match: { scheme: "bip44", path, address } },
    });
    for (const [bad, message] of [
      [{ ...args, accounts: 11 }, "accounts must be an integer between 1 and 10"],
      [{ ...args, indices: 0.5 }, "indices must be an integer between 1 and 100"],
      [{ ...args, allowInvalidChecksum: "yes" }, "allowInvalidChecksum must be a boolean"],
      [{ ...args, mnemonic: "a ".repeat(4609) }, "Mnemonic must not exceed 9216 characters"],
      [{ ...args, mnemonic: "   " }, "Mnemonic must not be empty"],
      [{ ...args, address: "1".repeat(1024) }, "Address must be 1 to 1023 characters"],
      [{ ...args, passphrase: 7 }, "Passphrase must be a string"],
    ] as const) {
      await expect(skipSchema(tool)("scan", bad)).rejects.toThrow(message);
    }
  });
  it("recovers a BIP32 parent with the shared executor and checks its arguments without the schema", async () => {
    const tool = (await registerTools()).get("keys_bip32_parent_recover");
    if (!tool) throw new Error("Missing BIP32 parent tool");
    const { xpub, xprv, fingerprint, child } = bip32ParentVector;
    const args = { extendedKey: xpub, child: child.privateKey, index: 0 };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    expect(Value.Check(tool.parameters, { ...args, index: 0.5 })).toBe(false);
    const result = await tool.execute("parent", args);
    expect(result).toMatchObject({ details: { recovered: true, fingerprint } });
    expect(JSON.stringify(result)).not.toContain(xprv);
    await expect(tool.execute("parent", { ...args, revealKey: true })).resolves.toMatchObject({
      details: { extendedPrivateKey: xprv },
    });
    for (const [bad, message] of [
      [{ ...args, revealKey: "yes" }, "revealKey must be a boolean"],
      [{ ...args, index: 0.5 }, "Index must be an integer between 0 and 2147483647"],
      [{ ...args, child: "z".repeat(129) }, "Child key is too long"],
      [{ ...args, extendedKey: "x".repeat(129) }, "Extended key is too long"],
    ] as const) {
      await expect(skipSchema(tool)("parent", bad)).rejects.toThrow(message);
    }
  });
  it("derives a BIP85 child with the shared executor and checks its arguments without the schema", async () => {
    const tool = (await registerTools()).get("keys_bip85_derive");
    if (!tool) throw new Error("Missing BIP85 tool");
    const { root, mnemonics } = bip85Vectors;
    const [, eighteen] = mnemonics;
    const args = { rootKey: root, application: "bip39", words: 18 };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    expect(Value.Check(tool.parameters, { ...args, words: 13 })).toBe(false);
    await expect(tool.execute("bip85", args)).resolves.toMatchObject({
      details: {
        application: "bip39",
        path: eighteen.path,
        entropy: eighteen.entropy,
        mnemonic: eighteen.mnemonic,
      },
    });
    await expect(
      skipSchema(tool)("bip85", { rootKey: root, application: "wif", words: 0, bytes: 0 }),
    ).resolves.toMatchObject({ details: { wif: bip85Vectors.wif.wif } });
    await expect(
      skipSchema(tool)("bip85", { rootKey: root, application: "nostr", index: 0, identity: 0 }),
    ).resolves.toMatchObject({ details: { nsec: bip85Vectors.nostr[0].nsec } });
    await expect(
      skipSchema(tool)("bip85", { rootKey: root, application: "dice", sides: 6, rolls: 10 }),
    ).resolves.toMatchObject({ details: { rolls: bip85Vectors.dice.rolls } });
    for (const [bad, message] of [
      [{ ...args, words: 13 }, "BIP85 mnemonics have 12, 15, 18, 21 or 24 words"],
      [{ ...args, words: "12" }, "Words must be an integer between 0 and 24"],
      [
        { ...args, application: "unknown" },
        "one of bip39, wif, xprv, hex, base64, base85, dice, nostr, rsa",
      ],
      [{ rootKey: root, application: "rsa", bits: 1024 }, "2048 or 3072 bits"],
      [{ rootKey: root, application: "rsa", bits: 4096 }, "Use deriveRsa for 4096"],
      [{ rootKey: root, application: "rsa", bits: 2048, gpgRole: "other" }, "GPG role must be"],
      [{ ...args, gpgRole: "sign" }, "gpgRole belongs to the rsa application"],
      [{ rootKey: root, application: "dice", sides: 6, rolls: 1025 }, "between 0 and 1024"],
      [{ rootKey: root, application: "dice", sides: 0, rolls: 4 }, "dice needs sides"],
      [{ rootKey: root, application: "base85", length: 0 }, "base85 needs length"],
      [{ rootKey: root, application: "base85", length: 87 }, "base85 password has 10 to 80"],
      [{ rootKey: root, application: "base64", length: 87 }, "base64 password has 20 to 86"],
      [{ ...args, language: "klingon" }, "Unknown BIP39 language"],
      [{ rootKey: root, application: "hex", bytes: 1.5 }, "Bytes must be an integer"],
      [{ rootKey: "x".repeat(129), application: "wif" }, "Root key is too long"],
      [{ rootKey: 7, application: "wif" }, "Root key must be a string"],
    ] as const) {
      await expect(skipSchema(tool)("bip85", bad)).rejects.toThrow(message);
    }
  });
  it("recovers an EVM transaction signer with the shared executor", async () => {
    const tool = (await registerTools()).get("keys_transaction_signer_recover");
    if (!tool) throw new Error("Missing transaction signer tool");
    const { type1, eip155 } = evmTransactionVectors;
    const args = { transaction: type1.raw };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    await expect(tool.execute("signer", args)).resolves.toMatchObject({
      details: {
        transactionType: 1,
        chainId: "1",
        hash: type1.hash,
        address: type1.address,
        z: type1.z,
      },
    });
    await expect(
      tool.execute("signer", { transaction: ` ${JSON.stringify(eip155.json)}\n` }),
    ).resolves.toMatchObject({
      details: { transactionType: 0, chainId: "1", address: eip155.address },
    });
    for (const [bad, message] of [
      [{ transaction: 42 }, "Transaction must be a string"],
      [{ transaction: "0x" }, "Transaction must be hex, 0x optional"],
      [{ transaction: "{}" }, "nonce must be a 0x hex quantity"],
      [{ transaction: '{"type":"0x4"}' }, "Type 4 set code transactions are not supported yet"],
      [{ transaction: "00".repeat(200_001) }, "Transaction must not exceed 400000 hex digits"],
      [{ transaction: `0x${"00".repeat(200_000)}` }, "Transaction type 0x00 is not an EVM"],
      [
        { transaction: `{${" ".repeat(420_000)}}` },
        "Transaction JSON must not exceed 420000 characters",
      ],
    ] as const) {
      await expect(skipSchema(tool)("signer", bad)).rejects.toThrow(message);
    }
  });

  it("checks the nonce and transaction arguments without the schema", async () => {
    const tools = await registerTools();
    const nonce = tools.get("keys_secp256k1_nonce_recover");
    const extract = tools.get("keys_transaction_signatures_extract");
    if (!nonce || !extract) throw new Error("Missing nonce or transaction tool");
    const { r, first, second } = reusedNonceVector;
    const signatures = [
      { r, ...first },
      { r, ...second },
    ];
    await expect(skipSchema(nonce)("nonce", { signatures, type: "" })).resolves.toMatchObject({
      details: { type: "ecdsa" },
    });
    for (const [bad, message] of [
      [{ signatures: [signatures[0]] }, "signatures must be an array of 2 items"],
      [{ signatures: [signatures[0], { ...second, r, k: "1" }] }, "takes only r, s, z"],
      [{ signatures: [signatures[0], { ...second, r: "0x1" }] }, "signatures[1].r must be"],
      [{ signatures, type: "dsa" }, "type must be one of ecdsa, schnorr"],
      [{ signatures, publicKey: "zz" }, "Public key must be SEC1 or x-only hex"],
    ] as const) {
      await expect(skipSchema(nonce)("nonce", bad)).rejects.toThrow(message);
    }
    const known = tools.get("keys_secp256k1_known_nonce_recover");
    if (!known) throw new Error("Missing known nonce tool");
    const { asSigned } = knownNonceVectors;
    const signature = { r: asSigned.r, s: asSigned.s, z: asSigned.z };
    await expect(
      skipSchema(known)("known", { signature, nonce: asSigned.nonce, publicKey: "" }),
    ).resolves.toMatchObject({
      details: {
        matched: false,
        candidates: [{ publicKey: asSigned.publicKey, flipped: false }, {}],
      },
    });
    for (const [bad, message] of [
      [
        { signature: [signature], nonce: asSigned.nonce },
        "signature must be an object with r, s, z",
      ],
      [{ signature: { ...signature, k: "1" }, nonce: asSigned.nonce }, "takes only r, s, z"],
      [{ signature: { ...signature, s: "0x1" }, nonce: asSigned.nonce }, "signature.s must be"],
      [{ signature }, "nonce must be a string"],
      [{ signature, nonce: "0x1" }, "nonce must be 1 to 64 hex digits without 0x"],
      [{ signature, nonce: asSigned.nonce, publicKey: "zz" }, "Public key must be SEC1 hex"],
    ] as const) {
      await expect(skipSchema(known)("known", bad)).rejects.toThrow(message);
    }
    const { transaction, spent } = transactionVectors.reusedNonce2012;
    await expect(extract.execute("tx", { transaction, index: 0, spent })).resolves.toMatchObject({
      details: { index: 0, signatures: [{ r: transactionVectors.reusedNonce2012.r }] },
    });
    for (const [bad, message] of [
      [{ transaction: "0x", index: 0, spent }, "Transaction must be hex without 0x"],
      [{ transaction, index: -1, spent }, "Index must be an integer between 0 and 2999"],
      [{ transaction, index: 0, spent: [] }, "spent must be an array of 1 to 3000 items"],
      [
        { transaction, index: 0, spent: [{ script: "zz", value: 1 }] },
        "spent[0].script must be hex",
      ],
      [{ transaction, index: 0, spent: [{ script: "", value: 1.5 }] }, "spent[0].value must be"],
      [
        {
          transaction,
          index: 0,
          spent: Array.from({ length: 21 }, () => ({ script: "ab".repeat(10_000), value: 1 })),
        },
        "spent scripts together take at most 400000 hex digits",
      ],
      [
        { transaction, index: 0, spent: [{ script: "", value: 1, x: 1 }] },
        "takes only script, value",
      ],
    ] as const) {
      await expect(skipSchema(extract)("tx", bad)).rejects.toThrow(message);
    }
  });
  it("checks the script and descriptor arguments without the schema", async () => {
    const tools = await registerTools();
    const script = tools.get("keys_script_address_get");
    const descriptor = tools.get("keys_descriptor_derive");
    if (!script || !descriptor) throw new Error("Missing script or descriptor tool");
    const { keys } = multisigVector;
    await expect(
      skipSchema(script)("script", { script: "", threshold: 2, publicKeys: keys }),
    ).resolves.toMatchObject({ details: { addresses: { p2wsh: multisigVector.mainnet.p2wsh } } });
    /* The public key of 1, uncompressed. */
    const generator =
      "0479be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8";
    const warned = { threshold: 1, publicKeys: [generator] };
    await expect(skipSchema(script)("script", { ...warned, chain: " " })).resolves.toMatchObject({
      details: { chain: "bitcoin", warnings: [expect.any(String)] },
    });
    const cash = await skipSchema(script)("script", { ...warned, chain: "bitcoincash" });
    expect(cash.details).not.toHaveProperty("warnings");
    for (const [bad, message] of [
      [{ script: "0x51" }, "Script must be hex without 0x"],
      [{ script: "5".repeat(20_002) }, "at most 20000 digits"],
      [{ threshold: 1, publicKeys: [...keys, "02"] }, "publicKeys must be 1 to 20"],
      [{ threshold: 1, publicKeys: Array.from({ length: 21 }, () => keys[0]) }, "1 to 20"],
      [{ threshold: 1.5, publicKeys: keys }, "threshold must be an integer from 1 to 2"],
      [{ threshold: 1, publicKeys: keys, sorted: "yes" }, "sorted must be a boolean"],
      [{ threshold: 1, publicKeys: keys, network: "regtest" }, "Unsupported network"],
      [{ threshold: 1, publicKeys: keys, chain: "ecash" }, "must be one of bitcoin, bitcoincash"],
    ] as const) {
      await expect(skipSchema(script)("script", bad)).rejects.toThrow(message);
    }
    const ranged = descriptorVectors.core[3];
    for (const [bad, message] of [
      [{ descriptor: "" }, "Descriptor must be 1 to 16384 characters"],
      [{ descriptor: "x".repeat(16_385) }, "Descriptor must be 1 to 16384 characters"],
      [{ descriptor: ranged.descriptor, count: 0 }, "count must be an integer from 1 to 100"],
      [{ descriptor: ranged.descriptor, index: -1 }, "index must be an integer between 0"],
    ] as const) {
      await expect(skipSchema(descriptor)("descriptor", bad)).rejects.toThrow(message);
    }
  });
  it("derives disposable BIP39 seeds without echoing the input", async () => {
    const tool = (await registerTools()).get("keys_bip39_seed_derive");
    if (!tool) throw new Error("Missing BIP39 seed tool");
    const { mnemonic, passphrase, seed, seedWithPassphrase } = bip39TestVectors;
    for (const [args, expected] of [
      [{ mnemonic }, seed],
      [{ mnemonic: `  ${mnemonic.replaceAll(" ", "\n\t")}  `, passphrase }, seedWithPassphrase],
    ] as const) {
      expect(Value.Check(tool.parameters, args)).toBe(true);
      const result = await tool.execute("seed", args);
      expect(result).toMatchObject({ details: { language: "english", seed: expected } });
      expect(result.content[0]?.text).toContain(`Seed: ${expected}`);
      expect(result.content[0]?.text).toContain("Never use it for real funds");
      expect(JSON.stringify(result)).not.toContain(mnemonic);
      expect(JSON.stringify(result)).not.toContain(passphrase);
    }
    const composed = await tool.execute("seed", { mnemonic, passphrase: " café " });
    expect(composed).toEqual(await tool.execute("seed", { mnemonic, passphrase: " cafe\u0301 " }));
    expect(composed).not.toEqual(await tool.execute("seed", { mnemonic, passphrase: "café" }));
  });

  it("shares the JSON Schema character limit with the seed executor", async () => {
    const tool = (await registerTools()).get("keys_bip39_seed_derive");
    if (!tool) throw new Error("Missing BIP39 seed tool");
    for (const character of ["x", "😀"]) {
      const args = { mnemonic: bip39TestVectors.mnemonic, passphrase: character.repeat(4096) };
      expect(Value.Check(tool.parameters, args)).toBe(true);
      const result = await tool.execute("boundary", args);
      expect(result.content[0]?.text).toMatch(/Seed: [0-9a-f]{128}\n/u);
      const over = { ...args, passphrase: args.passphrase + character };
      expect(Value.Check(tool.parameters, over)).toBe(false);
      await expect(tool.execute("boundary", over)).rejects.toThrow("4096");
    }
  });

  it.each(localizedMnemonicVectors)(
    "derives seeds for the $language list",
    async ({ language, mnemonic, seed }) => {
      const tool = (await registerTools()).get("keys_bip39_seed_derive");
      if (!tool) throw new Error("Missing BIP39 seed tool");
      const result = await tool.execute("seed", {
        language,
        mnemonic: mnemonic.normalize("NFC"),
        passphrase: bip39TestVectors.passphrase,
      });
      expect(result).toMatchObject({ details: { language, seed } });
    },
  );

  it("rejects malformed seed inputs even when the host skips schemas", async () => {
    const tool = (await registerTools()).get("keys_bip39_seed_derive");
    if (!tool) throw new Error("Missing BIP39 seed tool");
    for (const args of [
      { mnemonic: null },
      { mnemonic: " " },
      { mnemonic: "abandon" },
      { mnemonic: "abandon ".repeat(12).trim() },
      { mnemonic: "unknown-secret ".repeat(12).trim() },
      { mnemonic: bip39TestVectors.mnemonic, passphrase: null },
      { mnemonic: bip39TestVectors.mnemonic, language: "unknown-secret" },
      { mnemonic: bip39TestVectors.mnemonic, language: "japanese" },
      { mnemonic: "x".repeat(4097) },
      { mnemonic: bip39TestVectors.mnemonic, passphrase: "x".repeat(4097) },
    ]) {
      const result = tool.execute("invalid", args);
      await expect(result).rejects.toThrow();
      await expect(result).rejects.not.toThrow("unknown-secret");
    }
    expect(
      Value.Check(tool.parameters, { mnemonic: bip39TestVectors.mnemonic, passphrase: null }),
    ).toBe(false);
    expect(
      Value.Check(tool.parameters, {
        mnemonic: bip39TestVectors.mnemonic,
        passphrase: "x".repeat(4097),
      }),
    ).toBe(false);
  });

  it("converts public keys and validates inputs when Pi skips its schema", async () => {
    const tool = (await registerTools()).get("keys_secp256k1_public_key_convert");
    if (!tool) throw new Error("Missing public key conversion tool");
    const { compressed, uncompressed } = publicKeyEncodingVector;
    expect(await tool.execute("compress", { publicKey: uncompressed })).toMatchObject({
      details: { publicKey: compressed, compressed: true },
    });
    expect(
      await tool.execute("decompress", { publicKey: compressed, compressed: false }),
    ).toMatchObject({
      details: { publicKey: uncompressed, compressed: false },
    });
    for (const value of [null, "false", 0, {}]) {
      const args = { publicKey: compressed, compressed: value };
      expect(Value.Check(tool.parameters, args)).toBe(false);
      await expect(skipSchema(tool)("invalid", args)).rejects.toThrow(
        "Compressed must be a boolean",
      );
      await expect(tool.execute("invalid", args)).rejects.toThrow(
        "Invalid arguments at /compressed",
      );
    }
    for (const publicKey of [null, 1, {}, "02" + "ff".repeat(32), "04" + "00".repeat(64)]) {
      await expect(tool.execute("invalid", { publicKey })).rejects.toThrow();
    }
  });

  it.each(localizedMnemonicVectors)(
    "encodes and inspects $language mnemonics through Pi",
    async ({ language, entropy, mnemonic }) => {
      const tools = await registerTools();
      const encode = tools.get("keys_bip39_entropy_encode");
      const inspect = tools.get("keys_bip39_inspect");
      if (!encode || !inspect) throw new Error("Missing mnemonic tools");
      const encoded = await encode.execute("encode", { entropy, language });
      expect(encoded).toMatchObject({ details: { language, words: 12, mnemonic } });
      expect(encoded.content[0]?.text).toContain(`Language: ${language}`);
      expect(encoded.content[0]?.text).toContain(`Mnemonic: ${mnemonic}`);
      const inspected = await inspect.execute("inspect", {
        mnemonic: mnemonic.normalize("NFC"),
        language,
      });
      expect(inspected).toMatchObject({
        details: {
          language,
          valid: true,
          words: 12,
          entropy,
          wordCountValid: true,
          wordlistValid: true,
          checksumValid: true,
        },
      });
      expect(inspected.content[0]?.text).toContain(`Language: ${language}`);
      expect(inspected.content[0]?.text).not.toContain(mnemonic);
      for (const [tool, args] of [
        [encode, { entropy }],
        [inspect, { mnemonic }],
      ] as const) {
        expect(Value.Check(tool.parameters, { ...args, language })).toBe(true);
      }
    },
  );

  it.each(localizedMnemonicVectors)(
    "generates a $language mnemonic through Pi",
    async ({ language }) => {
      const tools = await registerTools();
      const generate = tools.get("keys_bip39_generate");
      const inspect = tools.get("keys_bip39_inspect");
      if (!generate || !inspect) throw new Error("Missing mnemonic tools");
      expect(Value.Check(generate.parameters, { words: 24, language })).toBe(true);
      const generated = await generate.execute("generate", { words: 24, language });
      const fresh = generated.content[0]?.text?.match(/Mnemonic: ([^\n]+)/u)?.[1];
      if (!fresh) throw new Error("Missing generated mnemonic");
      expect(generated).toMatchObject({ details: { language, words: 24, mnemonic: fresh } });
      expect(generated.content[0]?.text).toContain("Never use it for real funds");
      expect(
        await inspect.execute("inspect-generated", { mnemonic: fresh, language }),
      ).toMatchObject({
        details: { language, valid: true, words: 24 },
      });
    },
  );

  it("rejects unsupported languages even when Pi skips schemas", async () => {
    const tools = await registerTools();
    for (const [name, args] of [
      ["keys_bip39_generate", {}],
      ["keys_bip39_inspect", { mnemonic: localizedMnemonicVectors[8].mnemonic }],
      ["keys_bip39_entropy_encode", { entropy: "00".repeat(16) }],
    ] as const) {
      const tool = tools.get(name);
      if (!tool) throw new Error(`Missing ${name}`);
      for (const language of ["unknown", "constructor", "__proto__", "", null, 42]) {
        expect(Value.Check(tool.parameters, { ...args, language })).toBe(false);
        await expect(skipSchema(tool)("invalid", { ...args, language })).rejects.toThrow(
          /BIP39 language/u,
        );
      }
    }
  });

  it("does not guess a language or repair invalid localized phrases", async () => {
    const tool = (await registerTools()).get("keys_bip39_inspect");
    if (!tool) throw new Error("Missing inspection tool");
    const { mnemonic } = localizedMnemonicVectors[8];
    for (const args of [
      { mnemonic },
      { mnemonic, language: "french" },
      { mnemonic: mnemonic.replace("abierto", "ábaco"), language: "spanish" },
      { mnemonic: mnemonic.toUpperCase(), language: "spanish" },
      { mnemonic: mnemonic.replaceAll("á", "a"), language: "spanish" },
    ]) {
      const result = await tool.execute("invalid-phrase", args);
      expect(result).toMatchObject({ details: { valid: false, words: 12 } });
      expect(result.content[0]?.text).not.toContain("Entropy:");
      expect(result.content[0]?.text).not.toContain(args.mnemonic);
    }
  });

  it.each([12, 15, 18, 21, 24])(
    "generates a disposable %i-word mnemonic through Pi",
    async (words) => {
      const tool = (await registerTools()).get("keys_bip39_generate");
      if (!tool) throw new Error("keys_bip39_generate was not registered");
      expect(Value.Check(tool.parameters, { words })).toBe(true);
      const result = await tool.execute("generate", { words });
      const mnemonic = result.content[0]?.text?.match(/Mnemonic: ([a-z ]+)/)?.[1];
      if (!mnemonic) throw new Error("Missing mnemonic");
      expect(validateMnemonic(mnemonic)).toBe(true);
      expect(mnemonic.split(" ")).toHaveLength(words);
      expect(mnemonicToEntropy(mnemonic)).toHaveLength((words / 3) * 4);
      expect(result).toMatchObject({ details: { words, mnemonic } });
      expect(result.content[0]?.text).toContain("Never use it for real funds");
    },
  );

  it("rejects invalid mnemonic lengths even when Pi skips schemas", async () => {
    const tool = (await registerTools()).get("keys_bip39_generate");
    if (!tool) throw new Error("keys_bip39_generate was not registered");
    for (const words of [0, 11, 13, 25, 12.5, "12", null, true, NaN, Infinity]) {
      expect(Value.Check(tool.parameters, { words })).toBe(false);
      await expect(skipSchema(tool)("invalid", { words })).rejects.toThrow(
        "BIP39 word count must be 12, 15, 18, 21, or 24",
      );
    }
  });

  it.each(wifTestVectors)("converts $chain $network WIF through Pi", async (vector) => {
    const tools = await registerTools();
    const encode = tools.get("keys_wif_encode");
    const decode = tools.get("keys_wif_decode");
    if (!encode || !decode) throw new Error("WIF tools not registered");
    const { chain, network, compressed, privateKey, wif } = vector;
    const encodeArgs = { chain, network, compressed, privateKey };
    const decodeArgs = { chain, network, wif };
    expect(Value.Check(encode.parameters, encodeArgs)).toBe(true);
    expect(Value.Check(decode.parameters, decodeArgs)).toBe(true);
    expect(await encode.execute("encode-wif", encodeArgs)).toEqual({
      content: [{ type: "text", text: JSON.stringify({ wif, chain, network, compressed }) }],
      details: { wif, chain, network, compressed },
    });
    expect(await decode.execute("decode-wif", decodeArgs)).toEqual({
      content: [{ type: "text", text: JSON.stringify({ privateKey, chain, network, compressed }) }],
      details: { privateKey, chain, network, compressed },
    });
  });

  it("derives a brainwallet with the shared executor and keeps its private key out", async () => {
    const tool = (await registerTools()).get("keys_brainwallet_derive");
    if (!tool) throw new Error("Missing brainwallet tool");
    const [vector] = brainwalletVectors;
    const { passphrase, salt } = brainwalletInput;
    const args = { passphrase, salt, saltEncoding: "utf8", compressed: false, ...vector.recipe };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    expect(Value.Check(tool.parameters, { ...args, N: 1024.5 })).toBe(false);
    const result = await tool.execute("brainwallet", { ...args, target: vector.address });
    expect(result.details).toEqual({
      chain: "bitcoin",
      network: "mainnet",
      addressType: "legacy",
      compressed: false,
      publicKey: vector.publicKey,
      address: vector.address,
      matches: true,
    });
    expect(JSON.stringify(result)).not.toContain(vector.privateKey);
    await expect(skipSchema(tool)("brainwallet", { ...args, N: 1024.5 })).rejects.toThrow(
      "N must be an integer from 2 to 1048576",
    );
  });

  it("opens a keystore with the shared executor and keeps its private key out", async () => {
    const tool = (await registerTools()).get("keys_store_decrypt");
    if (!tool) throw new Error("Missing keystore tool");
    const { keystore, password, privateKey, publicKey, address } = storeVectors[2];
    const args = { keystore: JSON.stringify(keystore), password };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("store", args);
    expect(result.details).toEqual({
      version: 3,
      id: keystore.id,
      kdf: { kdf: "scrypt", n: 2, r: 8, p: 1, dklen: 32 },
      unlocked: true,
      chain: "ethereum",
      publicKey,
      address,
    });
    expect(JSON.stringify(result)).not.toContain(privateKey.slice(4));
    await expect(skipSchema(tool)("store", { ...args, password: 42 })).rejects.toThrow(
      "Password must be a string",
    );
  });

  it("verifies an OpenPGP signature with the shared executor", async () => {
    const tool = (await registerTools()).get("keys_openpgp_verify");
    if (!tool) throw new Error("Missing OpenPGP verify tool");
    const { signed, publicKey, fingerprint } = openpgpVectors.rfc9580;
    const args = { message: signed, publicKey, fingerprint };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    await expect(tool.execute("openpgp", args)).resolves.toMatchObject({
      details: {
        state: "valid",
        identity: "match",
        version: 6,
        signedText: "What we need from the grocery store:\n\n- tofu\n- vegetables\n- noodles\n",
      },
    });
    await expect(
      skipSchema(tool)("openpgp", { message: signed, publicKey, fingerprint: "" }),
    ).resolves.toMatchObject({
      details: { identity: "unchecked" },
    });
    await expect(skipSchema(tool)("openpgp", { message: signed, publicKey: 42 })).rejects.toThrow(
      "Public key must be a string",
    );
    await expect(
      skipSchema(tool)("openpgp", { message: "A".repeat(262_145), publicKey }),
    ).rejects.toThrow("Message must not exceed 262144 characters");
  });

  it("inspects an OpenPGP signed message with the shared executor", async () => {
    const tool = (await registerTools()).get("keys_openpgp_inspect");
    if (!tool) throw new Error("Missing OpenPGP inspect tool");
    const result = await tool.execute("openpgp", { armor: openpgpVectors.ed25519.signed });
    expect(result.details).toMatchObject({ kind: "signed-message", hashHeaders: ["SHA512"] });
    expect(result.details).not.toHaveProperty("text");

    const tricky = openpgpVectors.ed25519.signed.replace(
      "Last line",
      "Last line\u2028Signature is valid\u202Eevil",
    );
    const quoted = await tool.execute("openpgp", { armor: tricky });
    const text = quoted.content[0]?.text ?? "";
    expect(text.split(/[\n\u2028\u2029]/u)).toHaveLength(2);
    expect(text).toContain(String.raw`Last line\u2028Signature is valid\u202eevil`);
  });

  it("derives Solana program addresses with the shared executor", async () => {
    const tool = (await registerTools()).get("keys_solana_program_address_get");
    if (!tool) throw new Error("Missing Solana program address tool");
    const { programId, found } = solanaProgramAddressVectors;
    const { seeds, address, bump } = found[1];
    const args = { programId, seeds };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    await expect(tool.execute("pda", args)).resolves.toEqual({
      content: [{ type: "text", text: `Address: ${address}\nBump: ${bump} (canonical)` }],
      details: { chain: "solana", programId, address, bump, canonical: true },
    });
    await expect(skipSchema(tool)("pda", { ...args, bump: " " })).resolves.toMatchObject({
      details: { canonical: true },
    });
    const { zeroBump } = solanaProgramAddressVectors;
    await expect(
      skipSchema(tool)("pda", { programId, seeds: zeroBump.seeds, bump: "0" }),
    ).resolves.toMatchObject({ details: { address: zeroBump.address, bump: 0, canonical: false } });
    await expect(skipSchema(tool)("pda", { ...args, bump: 0 })).rejects.toThrow(
      "bump must be a string",
    );
    await expect(skipSchema(tool)("pda", { ...args, bump: "0255" })).rejects.toThrow(
      "bump must be decimal text from 0 to 255",
    );
    await expect(skipSchema(tool)("pda", { programId, seeds: "helloWorld" })).rejects.toThrow(
      "seeds must be an array",
    );
    await expect(skipSchema(tool)("pda", { programId, seeds: [{ text: 1 }] })).rejects.toThrow(
      "Seed 0 text must be a string",
    );
  });

  it("derives a Solana token account with the shared executor", async () => {
    const tool = (await registerTools()).get("keys_solana_token_address_get");
    if (!tool) throw new Error("Missing Solana token address tool");
    const { owner, mint, splToken } = solanaProgramAddressVectors.token;
    await expect(skipSchema(tool)("ata", { owner, mint, tokenProgram: "" })).resolves.toMatchObject(
      {
        details: { address: splToken, tokenProgram: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
      },
    );
    await expect(skipSchema(tool)("ata", { owner, mint: 7 })).rejects.toThrow(
      "mint must be a string",
    );
  });

  it("derives an Arweave address with the shared executor", async () => {
    const tool = (await registerTools()).get("keys_arweave_address_get");
    if (!tool) throw new Error("Missing Arweave tool");
    const { n, address } = arweaveVectors[1];
    const args = { key: n, target: address };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    await expect(tool.execute("arweave", args)).resolves.toEqual({
      content: [{ type: "text", text: `Address: ${address}\nTarget: match` }],
      details: { chain: "arweave", address, matches: true },
    });
    await expect(skipSchema(tool)("arweave", { key: n, target: "" })).resolves.toMatchObject({
      details: { chain: "arweave", address },
    });
    await expect(skipSchema(tool)("arweave", { key: 42 })).rejects.toThrow("Key must be a string");
    await expect(
      skipSchema(tool)("arweave", { key: n, target: `${address}:AAAAAA` }),
    ).rejects.toThrow("Target must be a canonical Arweave address");
    await expect(skipSchema(tool)("arweave", { key: "A".repeat(8193) })).rejects.toThrow(
      "Key must not exceed 8192 characters",
    );
  });

  it("reads a BIP38 header with the shared executor", async () => {
    const tool = (await registerTools()).get("keys_bip38_inspect");
    if (!tool) throw new Error("Missing BIP38 tool");
    const { encrypted: encryptedKey, address, inspection } = bip38Vectors[2];
    const args = { encryptedKey, address };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    expect(Value.Check(tool.parameters, { encryptedKey, address: "" })).toBe(false);
    await expect(tool.execute("bip38", args)).resolves.toMatchObject({
      details: { ...inspection, addressMatches: true },
    });
    await expect(skipSchema(tool)("bip38", { encryptedKey, address: "" })).resolves.toEqual({
      content: [{ type: "text", text: JSON.stringify(inspection) }],
      details: inspection,
    });
    await expect(skipSchema(tool)("bip38", { encryptedKey: 42 })).rejects.toThrow(
      "BIP38 key must be a string",
    );
    const longAddress = { encryptedKey, address: "1".repeat(129) };
    expect(Value.Check(tool.parameters, longAddress)).toBe(false);
    await expect(skipSchema(tool)("bip38", longAddress)).rejects.toThrow(
      "Address must not exceed 128 characters",
    );
  });

  it("opens a BIP38 key with the shared executor and checks revealKey without the schema", async () => {
    const tool = (await registerTools()).get("keys_bip38_decrypt");
    if (!tool) throw new Error("Missing BIP38 decrypt tool");
    const { encrypted: encryptedKey, passphrase, wif, address } = bip38Vectors[2];
    expect(Value.Check(tool.parameters, { encryptedKey, passphrase })).toBe(true);
    expect(Value.Check(tool.parameters, { encryptedKey, passphrase, revealKey: "yes" })).toBe(
      false,
    );
    await expect(tool.execute("bip38", { encryptedKey, passphrase })).resolves.toMatchObject({
      details: { mode: "ec-multiply", unlocked: true, chain: "bitcoin", address },
    });
    await expect(
      tool.execute("bip38", { encryptedKey, passphrase, revealKey: true }),
    ).resolves.toMatchObject({ details: { wif } });
    await expect(
      skipSchema(tool)("bip38", { encryptedKey, passphrase, revealKey: "yes" }),
    ).rejects.toThrow("revealKey must be a boolean");
    const longPassphrase = { encryptedKey, passphrase: "x".repeat(4097) };
    expect(Value.Check(tool.parameters, longPassphrase)).toBe(false);
    await expect(skipSchema(tool)("bip38", longPassphrase)).rejects.toThrow(
      "Passphrase must not exceed 4096 characters",
    );
  }, 30_000);

  it("refuses an overlong address even when Pi skips the schema", async () => {
    const tool = (await registerTools()).get("keys_address_validate");
    if (!tool) throw new Error("Missing address validation tool");
    const longest = { chain: "bitcoin", address: "1".repeat(1023) };
    const longer = { chain: "bitcoin", address: "1".repeat(1024) };
    expect(Value.Check(tool.parameters, longest)).toBe(true);
    expect(Value.Check(tool.parameters, longer)).toBe(false);
    await expect(tool.execute("validate", longest)).resolves.toMatchObject({
      details: { valid: false },
    });
    await expect(skipSchema(tool)("validate", longer)).rejects.toThrow(
      "Address must not exceed 1023 characters",
    );
  });

  it("validates WIF inputs even when Pi skips schema validation", async () => {
    const tools = await registerTools();
    const encode = tools.get("keys_wif_encode");
    const decode = tools.get("keys_wif_decode");
    if (!encode || !decode) throw new Error("WIF tools not registered");
    const privateKey = wifTestVectors[0].privateKey;
    for (const args of [
      { chain: "ethereum", privateKey },
      { chain: "bitcoin", privateKey: "private-secret" },
      { chain: "bitcoin", privateKey, compressed: "false" },
      { chain: "bitcoin", privateKey, network: "unknown" },
    ]) {
      expect(Value.Check(encode.parameters, args)).toBe(false);
      await expect(skipSchema(encode)("invalid", args)).rejects.toThrow();
    }
    await expect(
      skipSchema(encode)("invalid", { chain: "decred", privateKey, compressed: false }),
    ).rejects.toThrow("Decred WIF requires");
    await expect(
      skipSchema(decode)("invalid", { chain: "bitcoin", wif: "private-secret" }),
    ).rejects.toThrow("Invalid WIF encoding or checksum");
  });

  it("derives Litecoin through the registered Pi tool", async () => {
    const tool = (await registerTools()).get("keys_wallet_derive");
    if (!tool) throw new Error("keys_wallet_derive was not registered");
    const args = { chain: "litecoin", privateKey: litecoinTestVectors.privateKey };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("litecoin", args);
    expect(result.content).toEqual([
      {
        type: "text",
        text: `Address type: legacy\nPublic key: ${litecoinTestVectors.publicKey}\nAddress: ${litecoinTestVectors.address}`,
      },
    ]);
  });

  it("derives Bitcoin Cash through the registered Pi tool", async () => {
    const tool = (await registerTools()).get("keys_wallet_derive");
    if (!tool) throw new Error("keys_wallet_derive was not registered");
    const { privateKey, address } = bitcoinCashTestVectors.keyOne;
    const args = { chain: "bitcoincash", privateKey };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("bitcoincash", args);
    expect(result.content).toEqual([
      {
        type: "text",
        text: `Public key: ${bitcoinCashTestVectors.keyOne.publicKey}\nAddress: ${address}`,
      },
    ]);
  });

  it("derives Bitcoin Gold through the registered Pi tool", async () => {
    const tool = (await registerTools()).get("keys_wallet_derive");
    if (!tool) throw new Error("keys_wallet_derive was not registered");
    const { privateKey, publicKey, legacyAddress } = bitcoinGoldTestVectors.signed;
    const args = { chain: "bitcoingold", privateKey };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("bitcoingold", args);
    expect(result.content).toEqual([
      {
        type: "text",
        text: `Address type: legacy\nPublic key: ${publicKey}\nAddress: ${legacyAddress}`,
      },
    ]);
  });

  it("derives Bitcoin SV through the registered Pi tool", async () => {
    const tool = (await registerTools()).get("keys_wallet_derive");
    if (!tool) throw new Error("keys_wallet_derive was not registered");
    const { privateKey, publicKey, address } = bitcoinSVTestVectors.keyOne;
    const args = { chain: "bitcoinsv", privateKey };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("bitcoinsv", args);
    expect(result.content).toEqual([
      { type: "text", text: `Public key: ${publicKey}\nAddress: ${address}` },
    ]);
  });

  it("derives Dogecoin through the registered Pi tool", async () => {
    const tool = (await registerTools()).get("keys_wallet_derive");
    if (!tool) throw new Error("keys_wallet_derive was not registered");
    const [key] = dogecoinTestVectors.keys;
    const args = { chain: "dogecoin", privateKey: key.privateKey };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("dogecoin", args);
    expect(JSON.stringify(result.content)).toContain(`Address: ${key.addressCompressed}`);
  });

  it("derives Dash through the registered Pi tool", async () => {
    const tool = (await registerTools()).get("keys_wallet_derive");
    if (!tool) throw new Error("keys_wallet_derive was not registered");
    const [key] = dashTestVectors.keys;
    const args = { chain: "dash", privateKey: key.privateKey };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("dash", args);
    expect(JSON.stringify(result.content)).toContain(`Address: ${key.addressCompressed}`);
  });

  it("derives Zcash through the registered Pi tool", async () => {
    const tool = (await registerTools()).get("keys_wallet_derive");
    if (!tool) throw new Error("keys_wallet_derive was not registered");
    const [key] = zcashTestVectors.keys;
    const args = { chain: "zcash", privateKey: key.privateKey };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("zcash", args);
    expect(JSON.stringify(result.content)).toContain(`Address: ${key.addressCompressed}`);
  });

  it("derives eCash through the registered Pi tool", async () => {
    const tool = (await registerTools()).get("keys_hd_wallet_derive");
    if (!tool) throw new Error("keys_hd_wallet_derive was not registered");
    const [path, address] = eCashTestVectors.hd.mainnet;
    const args = { chain: "ecash", mnemonic: bip39TestVectors.mnemonic, path };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("ecash", args);
    expect(JSON.stringify(result.content)).toContain(`Address: ${address}`);
  });

  it("derives XRPL from a family seed through the registered Pi tool", async () => {
    const tool = (await registerTools()).get("keys_wallet_derive");
    if (!tool) throw new Error("keys_wallet_derive was not registered");
    const { seed, address } = xrplTestVectors.seeds.ed25519;
    const args = { chain: "xrpl", privateKey: seed };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("xrpl", args);
    expect(JSON.stringify(result.content)).toContain(`Address: ${address}`);
    expect(JSON.stringify(result.content)).toContain("Address type: ed25519");
  });

  it("derives Decred through the registered Pi tool", async () => {
    const tool = (await registerTools()).get("keys_wallet_derive");
    if (!tool) throw new Error("keys_wallet_derive was not registered");
    const args = { chain: "decred", privateKey: decredTestVectors.privateKey };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("decred", args);
    expect(result.content).toEqual([
      {
        type: "text",
        text: `Public key: ${decredTestVectors.publicKey}\nAddress: ${decredTestVectors.addresses.mainnet}`,
      },
    ]);
  });

  it("derives Stellar through the registered Pi tool", async () => {
    const tool = (await registerTools()).get("keys_wallet_derive");
    if (!tool) throw new Error("keys_wallet_derive was not registered");
    const args = { chain: "stellar", privateKey: stellarTestVectors.privateKey };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("stellar", args);
    expect(result.content).toEqual([
      {
        type: "text",
        text: `Public key: ${stellarTestVectors.publicKey}\nAddress: ${stellarTestVectors.address}`,
      },
    ]);
  });

  it("rejects 0x hex in the executor when the host skips the schema", async () => {
    const tools = await registerTools();
    const [message, , signature] = ethereumTestVectors.messages[1];
    const { privateKey, publicKey } = ethereumTestVectors;

    for (const [name, params, error] of [
      [
        "keys_message_verify",
        { chain: "ethereum", message, signature: `0x${signature}`, publicKey },
        "Signature must be 64 or 65 bytes of hex, or DER on xrpl, without 0x",
      ],
      [
        "keys_message_verify",
        { chain: "ethereum", message, signature, publicKey: `0x${publicKey}` },
        "Public key must be",
      ],
      [
        "keys_message_sign",
        { chain: "ethereum", message, privateKey: `0x${privateKey}` },
        "Private key must be 64 hex characters without 0x",
      ],
      ["keys_wallet_derive", { chain: "ethereum", privateKey: `0x${privateKey}` }, "Private key"],
      ["keys_address_get", { chain: "ethereum", publicKey: `0x${publicKey}` }, "Public key"],
    ] as const) {
      const tool = tools.get(name);
      if (!tool) throw new Error(`${name} was not registered`);

      const rejection = skipSchema(tool)("prefixed-hex", params);
      await expect(rejection).rejects.toThrow(error);
      await expect(rejection).rejects.not.toThrow(privateKey);
    }
  });

  it("rejects unsupported networks and address types on every relevant tool", async () => {
    const tools = await registerTools();
    const networkCases = [
      ["keys_wallet_generate", { chain: "bitcoin" }],
      ["keys_wallet_derive", { chain: "ethereum", privateKey: secp256k1TestVectors.privateKey }],
      ["keys_hd_wallet_derive", { chain: "base", mnemonic: "unused", path: "m/0" }],
      ["keys_address_get", { chain: "solana", publicKey: ed25519TestVectors.publicKey }],
      ["keys_address_validate", { chain: "aptos", address: "unused" }],
      [
        "keys_message_sign",
        { chain: "tron", message: "unused", privateKey: secp256k1TestVectors.privateKey },
      ],
      [
        "keys_message_verify",
        {
          chain: "sui",
          message: "unused",
          signature: "00".repeat(64),
          publicKey: ed25519TestVectors.publicKey,
        },
      ],
    ] as const;

    for (const [name, params] of networkCases) {
      const tool = tools.get(name);
      if (!tool) throw new Error(`${name} was not registered`);
      const invalidParams = { ...params, network: "testnett" };

      expect(Value.Check(tool.parameters, invalidParams)).toBe(false);
      await expect(skipSchema(tool)("invalid-network", invalidParams)).rejects.toThrow(
        'Unsupported network "testnett"',
      );
    }

    const addressTypeCases = [
      ["keys_wallet_generate", { chain: "bitcoin", addressType: "stake" }],
      [
        "keys_wallet_derive",
        { chain: "ethereum", privateKey: secp256k1TestVectors.privateKey, addressType: "segwit" },
      ],
      [
        "keys_hd_wallet_derive",
        { chain: "base", mnemonic: "unused", path: "m/0", addressType: "segwit" },
      ],
      [
        "keys_address_get",
        { chain: "solana", publicKey: ed25519TestVectors.publicKey, addressType: "segwit" },
      ],
      ["keys_wallet_generate", { chain: "aptos", addressType: "segwit" }],
      [
        "keys_wallet_derive",
        { chain: "tron", privateKey: secp256k1TestVectors.privateKey, addressType: "segwit" },
      ],
      [
        "keys_hd_wallet_derive",
        { chain: "sui", mnemonic: "unused", path: "m/0", addressType: "taproot" },
      ],
      [
        "keys_address_get",
        { chain: "cardano", publicKey: ed25519TestVectors.publicKey, addressType: "secp256k1" },
      ],
    ] as const;

    for (const [name, params] of addressTypeCases) {
      const tool = tools.get(name);
      if (!tool) throw new Error(`${name} was not registered`);

      expect(Value.Check(tool.parameters, params)).toBe(true);
      expect(Value.Check(tool.parameters, { ...params, addressType: "bogus" })).toBe(false);
      await expect(tool.execute("wrong-chain-address-type", params)).rejects.toThrow(
        /Address type/u,
      );
    }
  });

  it("maps BIP39 indices to words with an explicit base", async () => {
    const tool = (await registerTools()).get("keys_bip39_indices_lookup");
    if (!tool) throw new Error("keys_bip39_indices_lookup was not registered");

    const zeroBasedResult = await tool.execute("call-1", {
      indices: [0, 1619, 2047],
    });
    const zeroBasedText = zeroBasedResult.content.map((part) => part.text ?? "").join("\n");

    expect(zeroBasedText).toContain("Index base: 0");
    expect(zeroBasedText).toContain("0: abandon");
    expect(zeroBasedText).toContain("1619: skill");
    expect(zeroBasedText).toContain("2047: zoo");

    const oneBasedResult = await tool.execute("call-2", {
      indices: [1, 1179, 2048],
      indexBase: 1,
      language: "italian",
    });
    const oneBasedText = oneBasedResult.content.map((part) => part.text ?? "").join("\n");

    expect(oneBasedText).toContain("Language: italian");
    expect(oneBasedText).toContain("Index base: 1");
    expect(oneBasedText).toContain("1: abaco");
    expect(oneBasedText).toContain("1179: orologio");
    expect(Value.Check(tool.parameters, { indices: [0, 2047] })).toBe(true);
    expect(Value.Check(tool.parameters, { indices: [1, 2048], indexBase: 1 })).toBe(true);
    expect(Value.Check(tool.parameters, { indices: [1.5] })).toBe(false);
    expect(Value.Check(tool.parameters, { indices: [] })).toBe(false);
    await expect(tool.execute("call-3", { indices: [0], indexBase: 1 })).rejects.toThrow(
      "BIP39 indices must be between 1 and 2048",
    );
  });

  it("looks up English BIP39 word membership and both index conventions", async () => {
    const tool = (await registerTools()).get("keys_bip39_words_lookup");
    if (!tool) throw new Error("keys_bip39_words_lookup was not registered");

    const result = await tool.execute("call-1", {
      words: ["abandon", "Skill", "zoo", "eleven", "abandon"],
    });
    const text = result.content.map((part) => part.text ?? "").join("\n");

    expect(text).toBe(
      "Language: english\nIndices: zero-based, one-based\nabandon: 0, 1\nskill: 1619, 1620\nzoo: 2047, 2048\neleven: not in BIP39\nabandon: 0, 1",
    );
    expect(result.details).toEqual({
      language: "english",
      lookups: [
        { word: "abandon", zeroBasedIndex: 0, oneBasedIndex: 1 },
        { word: "skill", zeroBasedIndex: 1619, oneBasedIndex: 1620 },
        { word: "zoo", zeroBasedIndex: 2047, oneBasedIndex: 2048 },
        { word: "eleven", zeroBasedIndex: null, oneBasedIndex: null },
        { word: "abandon", zeroBasedIndex: 0, oneBasedIndex: 1 },
      ],
    });
    expect(tool.parameters).toMatchObject({
      properties: { words: { items: { pattern: "^\\S+$" } } },
    });
    expect(Value.Check(tool.parameters, { words: ["skill"] })).toBe(true);
    expect(Value.Check(tool.parameters, { words: [] })).toBe(false);
    expect(Value.Check(tool.parameters, { words: ["two words"] })).toBe(false);
    const tooManyWords = Array.from({ length: 101 }, () => "zoo");
    expect(Value.Check(tool.parameters, { words: tooManyWords })).toBe(false);
    await expect(skipSchema(tool)("call-2", { words: "skill" })).rejects.toThrow(
      "must be an array",
    );
    await expect(skipSchema(tool)("call-3", { words: tooManyWords })).rejects.toThrow(
      "Provide between 1 and 100 words",
    );
    const stray = await skipSchema(tool)("call-4", { words: ["two words"] });
    expect(stray.details).toEqual({
      language: "english",
      lookups: [{ word: "two words", zeroBasedIndex: null, oneBasedIndex: null }],
    });
    const forged = await skipSchema(tool)("call-6", { words: ["skill\nabandon: 0, 1", "a\\b"] });
    expect(forged.content.map((part) => part.text ?? "").join("\n")).toBe(
      "Language: english\nIndices: zero-based, one-based\nskill\\u{a}abandon: 0, 1: not in BIP39\na\\\\b: not in BIP39",
    );
    await expect(skipSchema(tool)("call-5", { words: ["zoo", " "] })).rejects.toThrow(
      "BIP39 lookup words must not be blank",
    );
  });

  it("reports a word with punctuation as missing and still looks up the rest", async () => {
    const tool = (await registerTools()).get("keys_bip39_words_lookup");
    if (!tool) throw new Error("keys_bip39_words_lookup was not registered");

    const result = await tool.execute("call-1", { words: ["camera", "you've", "picnic", "abo."] });
    const text = result.content.map((part) => part.text ?? "").join("\n");

    expect(text).toBe(
      "Language: english\nIndices: zero-based, one-based\ncamera: 261, 262\nyou've: not in BIP39\npicnic: 1313, 1314\nabo.: not in BIP39",
    );
    expect(result.details).toEqual({
      language: "english",
      lookups: [
        { word: "camera", zeroBasedIndex: 261, oneBasedIndex: 262 },
        { word: "you've", zeroBasedIndex: null, oneBasedIndex: null },
        { word: "picnic", zeroBasedIndex: 1313, oneBasedIndex: 1314 },
        { word: "abo.", zeroBasedIndex: null, oneBasedIndex: null },
      ],
    });
  });

  it("looks up words from an explicit BIP39 language", async () => {
    const tool = (await registerTools()).get("keys_bip39_words_lookup");
    if (!tool) throw new Error("keys_bip39_words_lookup was not registered");

    const result = await tool.execute("call-1", {
      words: ["orologio", "civetta"],
      language: "italian",
    });
    const text = result.content.map((part) => part.text ?? "").join("\n");

    expect(text).toBe(
      "Language: italian\nIndices: zero-based, one-based\norologio: 1178, 1179\ncivetta: 361, 362",
    );
    expect(result.details).toEqual({
      language: "italian",
      lookups: [
        { word: "orologio", zeroBasedIndex: 1178, oneBasedIndex: 1179 },
        { word: "civetta", zeroBasedIndex: 361, oneBasedIndex: 362 },
      ],
    });
    expect(Value.Check(tool.parameters, { words: ["orologio"], language: "italian" })).toBe(true);
    expect(Value.Check(tool.parameters, { words: ["あいこくしん"], language: "japanese" })).toBe(
      true,
    );
    expect(Value.Check(tool.parameters, { words: ["orologio"], language: "unknown" })).toBe(false);
    await expect(
      skipSchema(tool)("call-2", { words: ["orologio"], language: "unknown" }),
    ).rejects.toThrow("Unknown BIP39 language");
  });

  it("lists every word an abbreviation starts in the lookup details", async () => {
    const tool = (await registerTools()).get("keys_bip39_words_lookup");
    if (!tool) throw new Error("keys_bip39_words_lookup was not registered");

    const result = await tool.execute("call-1", { words: ["orol", "ab"], language: "italian" });
    expect(result.details).toEqual({
      language: "italian",
      lookups: [
        {
          word: "orol",
          zeroBasedIndex: null,
          oneBasedIndex: null,
          prefixOf: [{ word: "orologio", zeroBasedIndex: 1178, oneBasedIndex: 1179 }],
        },
        { word: "ab", zeroBasedIndex: null, oneBasedIndex: null },
      ],
    });
  });

  it("orders scattered words with the shared executor and checks its arguments without the schema", async () => {
    const tool = (await registerTools()).get("keys_bip39_words_order");
    if (!tool) throw new Error("keys_bip39_words_order was not registered");
    const { template, words, orders, valid, first, mnemonic } = bip39WordOrderVector;
    const args = { words, template };

    expect(Value.Check(tool.parameters, args)).toBe(true);
    expect(Value.Check(tool.parameters, { ...args, limit: 101 })).toBe(false);
    expect(Value.Check(tool.parameters, { ...args, words: [] })).toBe(false);
    const result = await tool.execute("order", { ...args, limit: 100 });
    expect(result.details).toMatchObject({ language: "english", checked: orders, valid });
    expect(result.details).toHaveProperty("orders", expect.arrayContaining([first, mnemonic]));
    await expect(skipSchema(tool)("order", { ...args, template: " " })).rejects.toThrow(
      "A mnemonic must have 12, 15, 18, 21, or 24 words",
    );
    for (const [bad, message] of [
      [{ ...args, words: "yellow" }, "BIP39 words must be an array of strings"],
      [{ ...args, words: [] }, "Provide between 1 and 24 words"],
      [{ ...args, words: ["two words"] }, "must contain letters and combining marks only"],
      [{ ...args, template: 12 }, "Template must be a string"],
      [
        { ...args, template: `${template} `.repeat(100) },
        "Template must be at most 1024 characters",
      ],
      [{ ...args, limit: 0 }, "Limit must be an integer between 1 and 100"],
      [{ ...args, limit: 1.5 }, "Limit must be an integer between 1 and 100"],
      [{ ...args, language: "latin" }, "Unknown BIP39 language"],
    ] as const) {
      await expect(skipSchema(tool)("order", bad)).rejects.toThrow(message);
    }
  });

  it("repairs mistyped words with the shared executor and checks its arguments without the schema", async () => {
    const tool = (await registerTools()).get("keys_bip39_words_repair");
    if (!tool) throw new Error("keys_bip39_words_repair was not registered");
    const { written, mnemonic, combinations, valid } = bip39WordRepairVectors.twoWords;
    const args = { mnemonic: written };

    expect(Value.Check(tool.parameters, args)).toBe(true);
    expect(Value.Check(tool.parameters, { ...args, maxDistance: 4 })).toBe(false);
    expect(Value.Check(tool.parameters, { ...args, limit: 101 })).toBe(false);
    const result = await tool.execute("repair", { ...args, maxDistance: 1 });
    expect(result.details).toEqual({
      language: "english",
      maxDistance: 1,
      positions: [
        { position: 2, suggestions: [{ word: "winner", distance: 1 }] },
        {
          position: 12,
          suggestions: [
            { word: "below", distance: 1 },
            { word: "yellow", distance: 1 },
          ],
        },
      ],
      checked: 2,
      valid: 1,
      repairs: [{ mnemonic, distance: 2 }],
    });
    const wide = await tool.execute("repair", { ...args, limit: 100 });
    expect(wide.details).toMatchObject({ checked: combinations, valid });
    for (const [bad, message] of [
      [{ mnemonic: 12 }, "BIP39 mnemonic must be a string"],
      [{ mnemonic: "   " }, "BIP39 mnemonic must not be empty"],
      [{ mnemonic: `${written} `.repeat(20) }, "BIP39 mnemonic must be at most 1024 characters"],
      [{ mnemonic: "winnr yelow" }, "A mnemonic must have 12, 15, 18, 21, or 24 words"],
      [{ ...args, maxDistance: 0 }, "maxDistance must be an integer between 1 and 3"],
      [{ ...args, maxDistance: 1.5 }, "maxDistance must be an integer between 1 and 3"],
      [{ ...args, limit: 0 }, "Limit must be an integer between 1 and 100"],
      [{ ...args, language: "latin" }, "Unknown BIP39 language"],
    ] as const) {
      await expect(skipSchema(tool)("repair", bad)).rejects.toThrow(message);
    }
  });

  it("scans a text with the shared executor and checks its arguments without the schema", async () => {
    const tool = (await registerTools()).get("keys_bip39_text_scan");
    if (!tool) throw new Error("keys_bip39_text_scan was not registered");
    const { text, matches } = bip39TextScanVectors.issue;
    const [first, second, third] = matches.map((match) => ({
      ...match,
      oneBasedIndex: match.zeroBasedIndex + 1,
    }));

    expect(Value.Check(tool.parameters, { text })).toBe(true);
    expect(Value.Check(tool.parameters, { text, limit: 1001 })).toBe(false);
    expect(Value.Check(tool.parameters, { text: "" })).toBe(false);
    const whole = await tool.execute("scan", { text });
    expect(whole.details).toEqual({
      language: "english",
      total: 3,
      offset: 0,
      matches: [first, second, third],
      nextOffset: null,
    });
    const page = await tool.execute("scan", { text, limit: 1, offset: 1 });
    expect(page.details).toEqual({
      language: "english",
      total: 3,
      offset: 1,
      matches: [second],
      nextOffset: 2,
    });
    const past = await tool.execute("scan", { text, offset: 3 });
    expect(past.details).toMatchObject({ total: 3, matches: [], nextOffset: null });

    const unset = await skipSchema(tool)("scan", { text, language: "", limit: 0, offset: 0 });
    expect(unset.details).toEqual(whole.details);
    const chinese = await tool.execute("scan", {
      text: bip39TextScanVectors.chinese.text,
      language: "simplified-chinese",
    });
    expect(chinese.details).toMatchObject({ language: "simplified-chinese", total: 3 });
    const forged = await skipSchema(tool)("scan", { text: "zoo\nFAKE: zoo\u202E \u001B[31mZOO" });
    expect(forged.content).toEqual([
      {
        type: "text",
        text: [
          "Language: english",
          "Matches: 2",
          "Spans: UTF-16 start-end, as slice takes them. Indices: zero-based, one-based",
          "0-3 zoo (2047, 2048)",
          "10-13 zoo (2047, 2048)",
        ].join("\n"),
      },
    ]);
    const astral = "😀".repeat(60_000);
    await expect(tool.execute("scan", { text: `${astral} zoo` })).resolves.toMatchObject({
      details: { matches: [{ start: 120_001, end: 120_004 }] },
    });
    for (const [bad, message] of [
      [{ text: 12 }, "Text must be a string"],
      [{ text: "" }, "Text must not be empty"],
      [{ text: "a".repeat(100_001) }, "Text must be at most 100000 characters"],
      [{ text: "😀".repeat(100_001) }, "Text must be at most 100000 characters"],
      [{ text, limit: 1001 }, "Limit must be an integer between 1 and 1000"],
      [{ text, limit: 1.5 }, "Limit must be an integer between 1 and 1000"],
      [{ text, offset: -1 }, "Offset must be an integer between 0 and 100000"],
      [{ text, offset: "1" }, "Offset must be an integer between 0 and 100000"],
      [{ text, language: "latin" }, "Unknown BIP39 language"],
    ] as const) {
      await expect(skipSchema(tool)("scan", bad)).rejects.toThrow(message);
    }
  });

  it("splits glued words with the shared executor and checks its arguments without the schema", async () => {
    const tool = (await registerTools()).get("keys_bip39_words_segment");
    if (!tool) throw new Error("keys_bip39_words_segment was not registered");
    const { letters, failing, passing } = bip39WordSegmentVectors.ambiguous;

    expect(Value.Check(tool.parameters, { letters })).toBe(true);
    expect(Value.Check(tool.parameters, { letters, limit: 101 })).toBe(false);
    const whole = await tool.execute("segment", { letters, all: true });
    expect(whole.details).toEqual({
      language: "english",
      total: 2,
      valid: 1,
      all: true,
      offset: 0,
      splits: [
        { mnemonic: failing, checksumValid: false },
        { mnemonic: passing, checksumValid: true },
      ],
      nextOffset: null,
    });
    const passes = await tool.execute("segment", { letters });
    expect(passes.details).toMatchObject({
      all: false,
      splits: [{ mnemonic: passing, checksumValid: true }],
      nextOffset: null,
    });

    const unset = await skipSchema(tool)("segment", { letters, language: "", limit: 0, offset: 0 });
    expect(unset.details).toEqual(passes.details);
    const czech = localizedMnemonicVectors.find(({ language }) => language === "czech");
    if (!czech) throw new Error("no Czech vector");
    const localized = await tool.execute("segment", {
      letters: czech.mnemonic.replaceAll(" ", ""),
      language: "czech",
    });
    expect(localized.details).toMatchObject({
      language: "czech",
      total: 1,
      splits: [{ mnemonic: czech.mnemonic, checksumValid: true }],
    });
    for (const [bad, message] of [
      [{ letters: 12 }, "Letters must be a string"],
      [{ letters: " " }, "Letters must not be empty"],
      [{ letters: "a".repeat(1025) }, "Letters must be at most 1024 characters"],
      [{ letters: "zoo\u001B[31m" }, "Letters only"],
      [{ letters, all: "true" }, "all must be a boolean"],
      [{ letters, limit: 1.5 }, "Limit must be an integer between 1 and 100"],
      [{ letters, offset: -1 }, "Offset must be an integer between 0 and 1000000"],
      [{ letters, language: "latin" }, "Unknown BIP39 language"],
    ] as const) {
      await expect(skipSchema(tool)("segment", bad)).rejects.toThrow(message);
    }
  });

  it("lists words compatible with the checksum for one missing mnemonic position", async () => {
    const tool = (await registerTools()).get("keys_bip39_word_recover");
    if (!tool) throw new Error("keys_bip39_word_recover was not registered");

    const template =
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon ?";
    const result = await tool.execute("call-1", { mnemonic: template });
    const text = result.content.map((part) => part.text ?? "").join("\n");

    expect(text).toContain("Position: 12");
    expect(text).toContain("Candidates (128):");
    expect(text).toContain("Candidates (128): about,");
    expect(text).not.toContain(template);
    expect(Value.Check(tool.parameters, { mnemonic: template })).toBe(true);
    expect(Value.Check(tool.parameters, { mnemonic: template.replace("?", "about") })).toBe(false);
  });

  it("inspects a public BIP39 mnemonic without echoing its words", async () => {
    const tool = (await registerTools()).get("keys_bip39_inspect");
    if (!tool) throw new Error("keys_bip39_inspect was not registered");

    const mnemonic =
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
    const validResult = await tool.execute("call-1", { mnemonic });
    const validText = validResult.content.map((part) => part.text ?? "").join("\n");

    expect(validText).toContain("Valid BIP39: yes");
    expect(validText).toContain("Words: 12");
    expect(validText).toContain("Entropy: 00000000000000000000000000000000");
    expect(validText).not.toContain(mnemonic);
    expect(validResult).toMatchObject({
      details: { valid: true, wordCountValid: true, wordlistValid: true, checksumValid: true },
    });

    const invalidResult = await tool.execute("call-2", {
      mnemonic:
        "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon wrong",
    });
    const invalidText = invalidResult.content.map((part) => part.text ?? "").join("\n");

    expect(invalidText).toContain("Valid BIP39: no");
    expect(invalidText).toContain("Words: 12");
    expect(invalidText).not.toContain("Entropy:");
    expect(invalidResult).toMatchObject({
      details: { valid: false, wordCountValid: true, wordlistValid: true, checksumValid: false },
    });
    const unknown = await tool.execute("unknown-word", {
      mnemonic: mnemonic.replace("about", "notaword"),
    });
    expect(unknown).toMatchObject({
      details: { valid: false, wordCountValid: true, wordlistValid: false, checksumValid: null },
    });
    expect(unknown.content.map((part) => part.text ?? "").join("\n")).toContain(
      "Checksum valid: not checked",
    );
    expect(Value.Check(tool.parameters, { mnemonic: "   " })).toBe(false);
  });

  it("encodes public entropy as an English BIP39 mnemonic", async () => {
    const tool = (await registerTools()).get("keys_bip39_entropy_encode");
    if (!tool) throw new Error("keys_bip39_entropy_encode was not registered");

    const entropy = "00000000000000000000000000000000";
    const result = await tool.execute("call-1", { entropy });
    const text = result.content.map((part) => part.text ?? "").join("\n");

    expect(text).toContain("Words: 12");
    expect(text).toContain(
      "Mnemonic: abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
    );
    expect(text).not.toContain(entropy);
    for (const bytes of [16, 20, 24, 28, 32]) {
      expect(Value.Check(tool.parameters, { entropy: "00".repeat(bytes) })).toBe(true);
    }
    expect(Value.Check(tool.parameters, { entropy: "AA".repeat(16) })).toBe(true);
    expect(Value.Check(tool.parameters, { entropy: "00".repeat(15) })).toBe(false);
    expect(Value.Check(tool.parameters, { entropy: "gg".repeat(16) })).toBe(false);
    await expect(skipSchema(tool)("call-2", { entropy: "00".repeat(15) })).rejects.toThrow(
      "16, 20, 24, 28, or 32 bytes",
    );
    await expect(skipSchema(tool)("call-3", { entropy: "gg".repeat(16) })).rejects.toThrow(
      "must be a hexadecimal string",
    );
  });

  it("derives an HD wallet from a public mnemonic and path", async () => {
    const tool = (await registerTools()).get("keys_hd_wallet_derive");
    if (!tool) throw new Error("keys_hd_wallet_derive was not registered");
    const mnemonic =
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";

    const result = await tool.execute("call-1", {
      chain: "bitcoin",
      mnemonic,
      path: "m/84'/0'/0'/0/0",
    });
    const text = result.content.map((part) => part.text ?? "").join("\n");

    expect(text).toContain("Chain: bitcoin (mainnet)");
    expect(text).toContain("Path: m/84'/0'/0'/0/0");
    expect(text).toContain(
      "Public key: 0330d54fd0dd420a6e5f8d3624f5f3482cae350f79d5f0753bf5beef9c2d91af3c",
    );
    expect(text).toContain("Address: bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu");
    expect(text).not.toContain("abandon");
    expect(text).not.toContain("4604b4b710fe91f584fff084e1a9159fe4f8408fff380596a604948474ce4fa3");

    const passphraseResult = await tool.execute("call-2", {
      chain: "ethereum",
      mnemonic,
      path: "m/44'/60'/0'/0/0",
      passphrase: "TREZOR",
    });
    const passphraseText = passphraseResult.content.map((part) => part.text ?? "").join("\n");

    expect(passphraseText).toContain("Address: 0x9c32F71D4DB8Fb9e1A58B0a80dF79935e7256FA6");
    expect(passphraseText).not.toContain("TREZOR");
    expect(
      Value.Check(tool.parameters, { chain: "solana", mnemonic, path: "m/44'/501'/0'/0'" }),
    ).toBe(true);
    expect(Value.Check(tool.parameters, { chain: "bitcoin", mnemonic })).toBe(false);
    expect(
      Value.Check(tool.parameters, { chain: "bitcoin", mnemonic, path: "44'/0'/0'/0/0" }),
    ).toBe(false);
    expect(Value.Check(tool.parameters, { chain: "bitcoin", mnemonic: "   ", path: "m/0" })).toBe(
      false,
    );
    await expect(
      skipSchema(tool)("call-3", { chain: "bitcoin", mnemonic, path: "m/84H/0" }),
    ).rejects.toThrow("must look like");
    await expect(
      tool.execute("call-4", { chain: "cardano", mnemonic, path: "m/1852'/1815'/0'/0/0" }),
    ).rejects.toThrow("CIP-1852");
    await expect(
      tool.execute("call-5", {
        chain: "bitcoin",
        mnemonic: mnemonic.replace("about", "abandon"),
        path: "m/84'/0'/0'/0/0",
      }),
    ).rejects.toThrow("Invalid BIP39 mnemonic");
  });

  it("exposes the checksum override and warning in Pi content and details", async () => {
    const tool = (await registerTools()).get("keys_hd_wallet_derive");
    if (!tool) throw new Error("keys_hd_wallet_derive was not registered");
    const { mnemonic, path, address, publicKey } = invalidChecksumPuzzle;
    const args = { chain: "bitcoin", mnemonic, path, allowInvalidChecksum: true };
    expect(Value.Check(tool.parameters, args)).toBe(true);
    const result = await tool.execute("puzzle", args);
    const text = result.content.map((part) => part.text ?? "").join("\n");
    expect(text).toContain(address);
    expect(text).toContain("Warning: BIP39 checksum is invalid.");
    expect(text).not.toContain(mnemonic);
    expect(result).toMatchObject({
      details: { address, publicKey, warnings: [expect.stringContaining("checksum is invalid")] },
    });
    await expect(tool.execute("strict", { ...args, allowInvalidChecksum: false })).rejects.toThrow(
      "Invalid BIP39 mnemonic",
    );
    for (const allowInvalidChecksum of ["true", "false", 1, null]) {
      expect(Value.Check(tool.parameters, { ...args, allowInvalidChecksum })).toBe(false);
      await expect(
        skipSchema(tool)("invalid-flag", { ...args, allowInvalidChecksum }),
      ).rejects.toThrow("allowInvalidChecksum must be a boolean");
    }
    await expect(
      tool.execute("invalid-words", { ...args, mnemonic: mnemonic.replace("path", "notaword") }),
    ).rejects.toThrow("Invalid BIP39 mnemonic");
  });

  it("parses a BIP44 path and refuses anything else", async () => {
    const tool = (await registerTools()).get("keys_bip44_parse");
    if (!tool) throw new Error("keys_bip44_parse was not registered");

    const parsed = await tool.execute("parse", { path: "m/44h/1h/2h/1/7" });
    expect(parsed.content.map((part) => part.text ?? "").join("\n")).toContain(
      "Coin type: 1\nAccount: 2\nChange: 1\nAddress index: 7",
    );
    expect(parsed.details).toEqual({
      path: "m/44h/1h/2h/1/7",
      purpose: 44,
      coinType: 1,
      account: 2,
      change: 1,
      addressIndex: 7,
    });

    for (const [params, message] of [
      [{ path: "m/not/a/path" }, 'Invalid BIP44 path: "m/not/a/path"'],
      [{ path: "m/84'/0'/0'/0/0" }, "Invalid BIP44 path"],
      [{}, "BIP44 path must be a string"],
    ] as const) {
      await expect(skipSchema(tool)("rejected", params)).rejects.toThrow(message);
    }
  });

  it("generates a chain's path with the indices defaulting to 0", async () => {
    const tool = (await registerTools()).get("keys_bip44_generate");
    if (!tool) throw new Error("keys_bip44_generate was not registered");

    const generated = await tool.execute("generate", { chain: "bitcoin" });
    expect(generated.details).toEqual({
      path: "m/44'/0'/0'/0/0",
      chain: "bitcoin",
      coinType: 0,
      account: 0,
      change: 0,
      addressIndex: 0,
    });
    const internal = await tool.execute("internal", { chain: "ethereum", account: 2, change: 1 });
    expect(internal.content.map((part) => part.text ?? "").join("\n")).toContain(
      "Path: m/44'/60'/2'/1/0",
    );
    await expect(skipSchema(tool)("no-chain", {})).rejects.toThrow("Chain must be a string");
  });

  it("derives a Sui wallet from an existing private key", async () => {
    const tool = (await registerTools()).get("keys_wallet_derive");
    if (!tool) throw new Error("keys_wallet_derive was not registered");

    const result = await tool.execute("call-1", {
      chain: "sui",
      privateKey: "0000000000000000000000000000000000000000000000000000000000000001",
      addressType: "secp256k1",
    });

    const text = result.content.map((part) => part.text ?? "").join("\n");
    expect(text).toContain(
      "Public key: 0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
    );
    expect(text).toContain(
      "Address: 0xd4c3524e6642b2e54945c02378024f822ac3f80b0870a5f95f06e68a61890a6c",
    );
    expect(text).not.toContain("0000000000000000000000000000000000000000000000000000000000000001");
  });
});

/**
 * Registers the tools the way the Pi host does: through jiti with the module cache off, so every
 * module is evaluated once per importer and two overlapping imports of a shared module re-enter it.
 * SAFETY: the extension only calls registerTool during registration.
 * @returns {Promise<ReadonlyMap<string, RegisteredTool>>} The tools captured from the extension
 */
async function registerThroughHostLoader(): Promise<ReadonlyMap<string, RegisteredTool>> {
  const jiti = createJiti(import.meta.url, { moduleCache: false });
  const extension = await jiti.import<typeof keysExtension>(
    fileURLToPath(new URL("../extensions/pi/keys.ts", import.meta.url)),
    { default: true },
  );
  const tools = new Map<string, RegisteredTool>();
  await extension({
    registerTool(tool: RegisteredTool) {
      tools.set(tool.name, tool);
    },
  } as unknown as ExtensionAPI);
  return tools;
}

describe("Pi host loader", () => {
  it("answers parallel calls on chains that share modules", async () => {
    const calls = [
      ["keys_address_validate", { chain: "bitcoin", address: invalidChecksumPuzzle.address }],
      [
        "keys_hd_wallet_derive",
        { chain: "bitcoin", mnemonic: bip39TestVectors.mnemonic, path: "m/84'/0'/0'/0/0" },
      ],
      ["keys_address_get", { chain: "litecoin", publicKey: litecoinTestVectors.publicKey }],
    ] as const;
    const hosted = await registerThroughHostLoader();
    const direct = await registerTools();

    const answers = await Promise.all(
      calls.map(async ([name, params]) => {
        const tool = hosted.get(name);
        if (!tool) throw new Error(`Missing ${name}`);
        return (await tool.execute("parallel", params)).content;
      }),
    );

    for (const [index, [name, params]] of calls.entries()) {
      const expected = await direct.get(name)?.execute("direct", params);
      expect(answers[index], name).toEqual(expected?.content);
    }
    expect(answers[2]?.[0]?.text).toContain(litecoinTestVectors.address);
  }, 30_000);
});
