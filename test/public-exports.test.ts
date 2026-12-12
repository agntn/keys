import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { hex } from "@agntn/encodings/hex";
import { createJiti } from "jiti/static";
import { build } from "vite-plus";
import { describe, expect, it } from "vite-plus/test";
import type { HDWalletOptions } from "@agntn/keys";
import type { DecodedWIF, WIFOptions } from "@agntn/keys/wif";
import type { BIP39MnemonicInspection } from "@agntn/keys/bip39";
import type { ElectrumSeedType } from "@agntn/keys/electrum";
import type { PublicKeyEncodingOptions } from "@agntn/keys/secp256k1";
import {
  bip32ParentVector,
  bip85Vectors,
  bip38Vectors,
  bip322Vectors,
  brainwalletInput,
  brainwalletVectors,
  storeVectors,
  arweaveVectors,
  bitcoinTestVectors,
  openpgpVectors,
  electrumVectors,
  wifTestVectors,
  localizedMnemonicVectors,
  invalidChecksumPuzzle,
  bip39TestVectors,
  bip39WordOrderVector,
  bip39WordRepairVectors,
  bip39TextScanVectors,
  bip39WordSegmentVectors,
  publicKeyEncodingVector,
  secp256k1MathVectors,
  secp256k1TestVectors,
  transactionVectors,
  evmTransactionVectors,
  multisigVector,
  curveVectors,
  slip132Vectors,
} from "./fixtures.ts";
import { blockchains as sourceChains } from "../src/_blockchains.ts";
import { ELECTRUM_LEGACY_WORDS } from "../src/utils/electrum/legacy.ts";

const EXPORTS = [
  ["@agntn/keys/ai", "/dist/ai.mjs"],
  ["@agntn/keys/arweave", "/dist/utils/arweave/index.mjs"],
  ["@agntn/keys/bip32", "/dist/utils/bip32/index.mjs"],
  ["@agntn/keys/bip322", "/dist/utils/bip322/index.mjs"],
  ["@agntn/keys/bip38", "/dist/utils/bip38/index.mjs"],
  ["@agntn/keys/bip85", "/dist/utils/bip85/index.mjs"],
  ["@agntn/keys/bip39", "/dist/utils/bip39/index.mjs"],
  ["@agntn/keys/brainwallet", "/dist/utils/brainwallet/index.mjs"],
  ["@agntn/keys/curve", "/dist/utils/curve/index.mjs"],
  ["@agntn/keys/descriptor", "/dist/utils/descriptor/index.mjs"],
  ["@agntn/keys/bip44", "/dist/utils/bip44/index.mjs"],
  ["@agntn/keys/electrum", "/dist/utils/electrum/index.mjs"],
  ["@agntn/keys/openpgp", "/dist/utils/openpgp/index.mjs"],
  ["@agntn/keys/script", "/dist/utils/script/index.mjs"],
  ["@agntn/keys/secp256k1", "/dist/utils/secp256k1/index.mjs"],
  ["@agntn/keys/transaction", "/dist/utils/transaction/index.mjs"],
  ["@agntn/keys/slip10", "/dist/utils/slip10/index.mjs"],
  ["@agntn/keys/store", "/dist/utils/store/index.mjs"],
  ["@agntn/keys/wif", "/dist/utils/wif/index.mjs"],
] as const;

/** Static and dynamic import specifiers in the built ESM. */
const IMPORT_SPECIFIER = /(?:from|import)\s*\(?\s*["']([^"']+)["']/g;

/** Package part of a bare specifier, `@scope/name` or `name`; relative paths do not match. */
const PACKAGE_NAME = /^(?:@[^/.][^/]*\/)?[^/.][^/]*/u;

describe("Public WIF exports", () => {
  it("imports the built API and preserves compression when deriving a wallet", async () => {
    const { encode, decode } = await import("@agntn/keys/wif");
    const { blockchains } = await import("@agntn/keys");
    const vector = wifTestVectors[1];
    const options: WIFOptions = { chain: vector.chain, compressed: vector.compressed };
    expect(encode(vector.privateKey, options)).toBe(vector.wif);
    const decoded: DecodedWIF = decode(vector.wif, options);
    const btc = await blockchains.bitcoin()();
    const wallet = btc.deriveWallet(decoded.privateKey, { compressed: decoded.compressed });
    expect(wallet).toEqual(btc.deriveWallet(vector.privateKey, { compressed: false }));
    expect(wallet.address).not.toBe(btc.deriveWallet(decoded.privateKey).address);
  });

  it("keeps WIF out of the root entry", async () => {
    const root = await import("@agntn/keys");
    expect(root).not.toHaveProperty("encodeWIF");
    expect(root).not.toHaveProperty("decodeWIF");
  });
});

describe("Public BIP44 exports", () => {
  it("builds and parses a path from the built package", async () => {
    const { BIP44, BIP44Change, getPath, parse } = await import("@agntn/keys/bip44");
    const path = getPath(BIP44.LITECOIN, {
      account: 1,
      change: BIP44Change.INTERNAL,
      addressIndex: 4,
    });
    expect(path).toBe("m/44'/2'/1'/1/4");
    expect(parse(path)).toEqual({
      purpose: 44,
      coinType: 2,
      account: 1,
      change: 1,
      addressIndex: 4,
    });
  });

  it("keeps BIP44 out of the root entry and the other path shapes private", async () => {
    const root = await import("@agntn/keys");
    for (const name of ["BIP44", "BIP44Change", "getBIP44Path", "parseBIP44Path"]) {
      expect(root).not.toHaveProperty(name);
    }
    expect(root).toHaveProperty("getBlockchainPath");
    const bip44 = await import("@agntn/keys/bip44");
    expect(new Set(Object.keys(bip44))).toEqual(
      new Set(["BIP44", "BIP44Change", "getPath", "parse"]),
    );
  });
});

describe("Public secp256k1 exports", () => {
  it("converts a public key from the built package", async () => {
    const { convertPublicKey } = await import("@agntn/keys/secp256k1");
    const { compressed, uncompressed } = publicKeyEncodingVector;
    const options: PublicKeyEncodingOptions = { compressed: false };
    expect(convertPublicKey(compressed, options)).toBe(uncompressed);
    expect(convertPublicKey(uncompressed)).toBe(compressed);
  });

  it("adds points and lifts x from the built package", async () => {
    const { addPoints, liftX } = await import("@agntn/keys/secp256k1");
    const { g, minusG, twoG } = secp256k1MathVectors;
    expect(addPoints(g, g)).toBe(twoG);
    expect(liftX(g.slice(2))).toEqual({ even: g, odd: minusG });
  });

  it("keeps the conversion out of the root entry and key generation private", async () => {
    const root = await import("@agntn/keys");
    expect(root).not.toHaveProperty("convertSecp256k1PublicKey");
    const secp256k1 = await import("@agntn/keys/secp256k1");
    expect(new Set(Object.keys(secp256k1))).toEqual(
      new Set([
        "convertPublicKey",
        "addPoints",
        "subtractPoints",
        "negatePoint",
        "multiplyPoint",
        "multiplyGenerator",
        "addScalars",
        "subtractScalars",
        "multiplyScalars",
        "invertScalar",
        "liftX",
        "isOnCurve",
        "recoverReusedNonce",
        "recoverKnownNonce",
      ]),
    );
  });
});

describe("Public curve exports", () => {
  it("does arithmetic on a curve the caller defines from the built package", async () => {
    const { defineCurve, doublePoint, pointOrder } = await import("@agntn/keys/curve");
    const { paar } = curveVectors;
    const curve = defineCurve(paar);
    expect(doublePoint(curve, { x: 5n, y: 1n })).toEqual({ x: 6n, y: 3n });
    expect(pointOrder(curve, { x: 5n, y: 1n })).toBe(paar.order);
  });

  it("exports the curve toolkit from its subpath only", async () => {
    const root = await import("@agntn/keys");
    expect(root).not.toHaveProperty("defineCurve");
    const curve = await import("@agntn/keys/curve");
    expect(new Set(Object.keys(curve))).toEqual(
      new Set([
        "defineCurve",
        "isOnCurve",
        "addPoints",
        "doublePoint",
        "negatePoint",
        "multiplyPoint",
        "countPoints",
        "listPoints",
        "pointOrder",
        "discreteLog",
        "MAX_COUNTED_PRIME",
        "MAX_FILTERED_PRIME",
        "MAX_ORDER_PRIME",
        "MAX_LOG_ORDER",
      ]),
    );
  });
});

describe("Public brainwallet exports", () => {
  it("derives a brainwallet key from the built package, and nothing else from there", async () => {
    const brainwallet = await import("@agntn/keys/brainwallet");
    const [vector] = brainwalletVectors;
    const { passphrase, salt } = brainwalletInput;
    expect(hex.encode(brainwallet.derive(passphrase, { ...vector.recipe, salt }))).toBe(
      vector.privateKey,
    );
    expect(Object.keys(brainwallet)).toEqual(["derive"]);
    expect(await import("@agntn/keys")).not.toHaveProperty("derive");
  });
});

describe("Public BIP38 exports", () => {
  it("reads and opens a BIP38 key from the built package, and nothing else from there", async () => {
    const bip38 = await import("@agntn/keys/bip38");
    const { encrypted, passphrase, wif, address } = bip38Vectors[3];
    expect(bip38.decrypt(encrypted, passphrase)).toMatchObject({ wif, address });
    expect(() => bip38.decrypt(encrypted, "wrong")).toThrow(bip38.BIP38PassphraseError);
    expect(new Set(Object.keys(bip38))).toEqual(
      new Set(["BIP38PassphraseError", "decrypt", "inspect"]),
    );
    expect(await import("@agntn/keys")).not.toHaveProperty("BIP38PassphraseError");
  }, 20_000);
});

describe("Public BIP322 exports", () => {
  it("verifies and signs from the built package, outside the root", async () => {
    const bip322 = await import("@agntn/keys/bip322");
    const { address, message, signature } = bip322Vectors.unprefixed;
    expect(bip322.verify(address, { message, signature }).state).toBe("valid");
    const signed = bip322.sign(message, {
      privateKey: secp256k1TestVectors.privateKey,
      addressType: "taproot",
    });
    expect(signed.startsWith("smp")).toBe(true);
    expect(new Set(Object.keys(bip322))).toEqual(new Set(["sign", "verify"]));
    expect(await import("@agntn/keys")).not.toHaveProperty("verify");
  });
});

describe("Public script and descriptor exports", () => {
  it("builds the 2-of-2 of #192 both ways from the built package, outside the root", async () => {
    const script = await import("@agntn/keys/script");
    const descriptor = await import("@agntn/keys/descriptor");
    const [g, double] = multisigVector.keys;
    expect(
      script.address(script.multisig([g, double], { threshold: 2 }), { addressType: "p2wsh" }),
    ).toBe(multisigVector.mainnet.p2wsh);
    expect(descriptor.parse(`wsh(multi(2,${g},${double}))`).derive().address).toBe(
      multisigVector.mainnet.p2wsh,
    );
    expect(new Set(Object.keys(script))).toEqual(
      new Set([
        "address",
        "multisig",
        "MAX_MULTISIG_KEYS",
        "MAX_P2SH_SCRIPT_SIZE",
        "MAX_P2WSH_SCRIPT_SIZE",
      ]),
    );
    expect(new Set(Object.keys(descriptor))).toEqual(new Set(["checksum", "parse"]));
    expect(await import("@agntn/keys")).not.toHaveProperty("multisig");
  });
});

describe("Public transaction exports", () => {
  it("reads the reused r of 2012 and recovers its key from the built package", async () => {
    const transaction = await import("@agntn/keys/transaction");
    const { recoverReusedNonce } = await import("@agntn/keys/secp256k1");
    const { spent, r } = transactionVectors.reusedNonce2012;
    const [a, b] = [0, 1].flatMap((index) =>
      transaction.extractSignatures(transactionVectors.reusedNonce2012.transaction, {
        index,
        spent,
      }),
    );
    expect([a?.r, b?.r]).toEqual([r, r]);
    if (a === undefined || b === undefined) throw new Error("missing signature");
    expect(recoverReusedNonce([a, b]).publicKey).toMatch(/^0[23]dbd0c615/u);
    expect(new Set(Object.keys(transaction))).toEqual(
      new Set([
        "SIGHASH_ALL",
        "SIGHASH_ANYONECANPAY",
        "SIGHASH_DEFAULT",
        "SIGHASH_NONE",
        "SIGHASH_SINGLE",
        "decode",
        "extractSignatures",
        "legacySighash",
        "recoverSigner",
        "segwitSighash",
        "taprootSighash",
      ]),
    );
    expect(await import("@agntn/keys")).not.toHaveProperty("extractSignatures");
  });

  it("reads the outputs of a SegWit transaction from the built package", async () => {
    const { decode } = await import("@agntn/keys/transaction");
    const [first] = decode(transactionVectors.p2wpkh.transaction).outputs;
    expect(first?.value).toBe(112_340_000n);
    expect(await import("@agntn/keys")).not.toHaveProperty("decode");
  });

  it("matches Core's legacy sighashes from the built package", async () => {
    const { decode, legacySighash } = await import("@agntn/keys/transaction");
    for (const row of Object.values(transactionVectors.legacy)) {
      const digest = legacySighash(decode(row.transaction), {
        index: row.index,
        scriptCode: hex.decode(row.script),
        hashType: row.hashType,
      });
      expect(hex.encode(Uint8Array.from(digest).reverse())).toBe(row.sighash);
    }
  });

  it("matches BIP143 for P2WPKH and every hash type of the 6-of-6 from the built package", async () => {
    const { decode, segwitSighash, SIGHASH_ALL } = await import("@agntn/keys/transaction");
    const { p2wpkh, p2shP2wsh } = transactionVectors;
    const witnessOutput = p2wpkh.spent[1];
    if (witnessOutput === undefined) throw new Error("missing P2WPKH output");
    const keyHash = hex.decode(witnessOutput.script).subarray(2);
    const digest = segwitSighash(decode(p2wpkh.transaction), {
      index: 1,
      scriptCode: Uint8Array.of(0x76, 0xa9, 0x14, ...keyHash, 0x88, 0xac),
      amount: BigInt(witnessOutput.value),
      hashType: SIGHASH_ALL,
    });
    expect(hex.encode(digest)).toBe(p2wpkh.sighash);

    const multisig = decode(p2shP2wsh.transaction);
    const witnessScript = multisig.inputs[0]?.witness.at(-1) ?? new Uint8Array(0);
    const digests = p2shP2wsh.signatures.map(([hashType]) =>
      hex.encode(
        segwitSighash(multisig, {
          index: 0,
          scriptCode: witnessScript,
          amount: BigInt(p2shP2wsh.spent[0]?.value ?? 0),
          hashType,
        }),
      ),
    );
    expect(digests).toEqual(p2shP2wsh.signatures.map(([, z]) => z));
  });

  it("matches every BIP341 key path input from the built package", async () => {
    const { decode, taprootSighash } = await import("@agntn/keys/transaction");
    const { taproot } = transactionVectors;
    const unsigned = decode(taproot.unsigned);
    const spent = taproot.spent.map((output) => ({
      value: BigInt(output.value),
      script: hex.decode(output.script),
    }));
    const digests = taproot.inputs.map((input) =>
      hex.encode(taprootSighash(unsigned, { index: input.index, spent, hashType: input.hashType })),
    );
    expect(digests).toEqual(taproot.inputs.map((input) => input.sighash));
    expect(await import("@agntn/keys")).not.toHaveProperty("taprootSighash");
  });

  it("recovers an EVM transaction signer from the built package", async () => {
    const { recoverSigner } = await import("@agntn/keys/transaction");
    const { type2 } = evmTransactionVectors;
    expect(recoverSigner(type2.raw)).toMatchObject({ publicKey: type2.publicKey, chainId: 1n });
    expect(recoverSigner(type2.json).address).toBe(type2.address);
    expect(await import("@agntn/keys")).not.toHaveProperty("recoverSigner");
  });
});

describe("Public BIP32 exports", () => {
  it("recovers a parent from the built package, outside the root", async () => {
    const { recoverParent, BIP32ChildMismatchError } = await import("@agntn/keys/bip32");
    const { xpub, xprv, child } = bip32ParentVector;
    expect(recoverParent(xpub, { child: child.xprv }).parent.privateExtendedKey).toBe(xprv);
    expect(() => recoverParent(xpub, { child: hex.decode(child.privateKey), index: 1 })).toThrow(
      BIP32ChildMismatchError,
    );
    expect(await import("@agntn/keys")).not.toHaveProperty("recoverParent");
  });
});

describe("Public keystore exports", () => {
  it("opens and writes a keystore from the built package, and nothing else from there", async () => {
    const store = await import("@agntn/keys/store");
    const { keystore, password, privateKey } = storeVectors[1];
    expect(hex.encode(store.decrypt(keystore, password))).toBe(privateKey);
    const file = store.encrypt(hex.decode(privateKey), {
      password,
      kdf: { kdf: "pbkdf2", c: 16 },
    });
    expect(hex.encode(store.decrypt(file, password))).toBe(privateKey);
    expect(() => store.decrypt(keystore, "wrong")).toThrow(store.KeystorePasswordError);
    expect(new Set(Object.keys(store))).toEqual(
      new Set(["KeystorePasswordError", "decrypt", "encrypt", "inspect"]),
    );
    expect(await import("@agntn/keys")).not.toHaveProperty("encrypt");
  });
});

describe("Public Arweave exports", () => {
  it("derives and checks an Arweave address from the built package, and nothing else", async () => {
    const arweave = await import("@agntn/keys/arweave");
    const { n, address } = arweaveVectors[1];
    expect(arweave.getAddress({ kty: "RSA", n })).toBe(address);
    expect(arweave.validateAddress(address)).toBe(true);
    expect(new Set(Object.keys(arweave))).toEqual(new Set(["getAddress", "validateAddress"]));
  });
});

describe("Public BIP85 exports", () => {
  it("derives every application from the built package, and nothing else", async () => {
    const bip85 = await import("@agntn/keys/bip85");
    const { root, cases, mnemonics, wif, xprv, hex: raw } = bip85Vectors;
    expect(hex.encode(bip85.deriveEntropy(root, cases[0].path))).toBe(cases[0].entropy);
    expect((await bip85.deriveMnemonic(root, { words: 24 })).mnemonic).toBe(mnemonics[2].mnemonic);
    expect(bip85.deriveWif(root).wif).toBe(wif.wif);
    expect(bip85.deriveXprv(root).extendedPrivateKey).toBe(xprv.extendedPrivateKey);
    expect(hex.encode(bip85.deriveHex(root).entropy)).toBe(raw.entropy);
    const { base64, base85, dice, nostr } = bip85Vectors;
    expect(bip85.deriveBase64Password(root, { length: 21 }).password).toBe(base64.password);
    expect(bip85.deriveBase85Password(root, { length: 12 }).password).toBe(base85.password);
    expect(bip85.deriveDice(root, { sides: 6, rolls: 10 }).rolls).toEqual(dice.rolls);
    expect(bip85.deriveNostr(root).nsec).toBe(nostr[0].nsec);
    expect(bip85.deriveRsa(root, { bits: 2048 }).key.e).toBe(65537n);
    expect(hex.encode(bip85.drng(hex.decode(cases[0].entropy), 80))).toBe(bip85Vectors.drng);
    expect(new Set(Object.keys(bip85))).toEqual(
      new Set([
        "BIP85_PURPOSE",
        "deriveBase64Password",
        "deriveBase85Password",
        "deriveDice",
        "deriveEntropy",
        "deriveHex",
        "deriveMnemonic",
        "deriveNostr",
        "deriveRsa",
        "deriveWif",
        "deriveXprv",
        "drng",
      ]),
    );
  });
});

describe("Public AI SDK exports", () => {
  it("validates an address through the built map, and exports nothing else", async () => {
    const ai = await import("@agntn/keys/ai");
    const address = bitcoinTestVectors.addresses.p2pkh.mainnet;
    const output: unknown = await ai.keysAiTools.keys_address_validate.execute?.(
      { chain: "bitcoin", address },
      { toolCallId: "packed", messages: [], context: {} },
    );
    expect((output as { text: string }).text).toContain("is a valid bitcoin address");
    expect(Object.keys(ai)).toEqual(["keysAiTools"]);
  });
});

describe("Public OpenPGP exports", () => {
  it("verifies a cleartext signature from the built package, and exports nothing else", async () => {
    const openpgp = await import("@agntn/keys/openpgp");
    const { signed, publicKey, fingerprint } = openpgpVectors.rsa;
    expect(openpgp.verify(signed, { publicKey, fingerprint })).toMatchObject({
      state: "valid",
      identity: "match",
    });
    expect(openpgp.inspect(publicKey)).toMatchObject({ primary: { fingerprint } });
    expect(new Set(Object.keys(openpgp))).toEqual(new Set(["inspect", "verify"]));
  });
});

describe("Public derivation exports", () => {
  it("exports explicit Electrum derivation from the built package", async () => {
    const { deriveSeed, inspect } = await import("@agntn/keys/electrum");
    const { blockchains } = await import("@agntn/keys");
    const { getMasterKeyFromSeed } = await import("@agntn/keys/bip32");
    const vector = electrumVectors[0];
    const seedType: ElectrumSeedType = inspect(vector.mnemonic);
    expect(seedType).toBe("segwit");
    const { seed } = deriveSeed(vector.mnemonic);
    expect(Buffer.from(seed).toString("hex")).toBe(vector.seed);
    const child = getMasterKeyFromSeed(seed).derive(vector.path);
    if (!child.privateKey) throw new Error("Missing private key");
    const bitcoin = await blockchains.bitcoin()();
    expect(
      bitcoin.deriveWallet(Buffer.from(child.privateKey).toString("hex"), {
        compressed: true,
        addressType: "segwit",
      }).address,
    ).toBe(vector.address);
  });

  it("keeps Electrum out of the root entry", async () => {
    const root = await import("@agntn/keys");
    expect(root).not.toHaveProperty("deriveElectrumSeed");
    expect(root).not.toHaveProperty("inspectElectrumMnemonic");
    expect(root).not.toHaveProperty("normalize");
    const electrum = await import("@agntn/keys/electrum");
    expect(new Set(Object.keys(electrum))).toEqual(
      new Set([
        "deriveOldMasterPublicKey",
        "deriveOldPublicKey",
        "deriveSeed",
        "inspect",
        "normalize",
      ]),
    );
  });

  it("exports Electrum normalization from the built package", async () => {
    const { deriveSeed, normalize } = await import("@agntn/keys/electrum");
    const { mnemonic, seed } = electrumVectors[0];
    const typed = `  ${mnemonic.toUpperCase().replaceAll(" ", "\t")}  `;
    expect(normalize(typed)).toBe(mnemonic);
    expect(Buffer.from(deriveSeed(typed).seed).toString("hex")).toBe(seed);
    expect(normalize("\u6F22 \u5B57")).toBe("\u6F22\u5B57");
    expect(() => normalize("\uD800")).toThrow(TypeError);
  });

  it("exports checksum diagnostics and the explicit HD override from the built package", async () => {
    const { blockchains } = await import("@agntn/keys");
    const { inspect } = await import("@agntn/keys/bip39");
    const { mnemonic, path, address } = invalidChecksumPuzzle;
    const inspection: BIP39MnemonicInspection = inspect(mnemonic);
    expect(inspection).toMatchObject({
      valid: false,
      wordCountValid: true,
      wordlistValid: true,
      checksumValid: false,
    });
    const options: HDWalletOptions = { path, allowInvalidChecksum: true };
    const chain = await blockchains.bitcoin()();
    expect(() => chain.deriveHDWallet(mnemonic, { path })).toThrow("Invalid BIP39 mnemonic");
    const wallet = chain.deriveHDWallet(mnemonic, options);
    expect(wallet.address).toBe(address);
    expect(wallet.warnings).toEqual([expect.stringContaining("checksum is invalid")]);
  });

  it("orders scattered words and expands abbreviations from the built package", async () => {
    const { orderWords, countWordOrders, lookupPrefixes } = await import("@agntn/keys/bip39");
    const { template, words, orders, mnemonic } = bip39WordOrderVector;
    expect(countWordOrders(words, { template })).toBe(BigInt(orders));
    let position = 0;
    for (const order of orderWords(words, { template })) {
      position++;
      if (order.join(" ") === mnemonic) break;
    }
    expect(position).toBe(37);
    expect(await lookupPrefixes(["abou"])).toEqual([
      { prefix: "abou", matches: [{ word: "about", zeroBasedIndex: 3 }] },
    ]);
  });

  it("repairs a mistyped word from the built package", async () => {
    const { repairWords, suggestWords } = await import("@agntn/keys/bip39");
    const { written, mnemonic } = bip39WordRepairVectors.typo;
    expect(suggestWords(written, { maxDistance: 1 })).toEqual([
      { position: 12, suggestions: [{ word: "about", zeroBasedIndex: 3, distance: 1 }] },
    ]);
    expect(repairWords(written)[0]).toEqual({ words: mnemonic.split(" "), distance: 1 });
  });

  it("scans a text for list words from the built package", async () => {
    const { scanText } = await import("@agntn/keys/bip39");
    const { text, matches } = bip39TextScanVectors.issue;
    expect(scanText(text)).toEqual(matches);
  });

  it("splits glued words from the built package", async () => {
    const { countWordSplits, splitWords } = await import("@agntn/keys/bip39");
    const { letters, passing } = bip39WordSegmentVectors.ambiguous;
    expect(countWordSplits(letters)).toBe(2n);
    expect([...splitWords(letters)].filter(({ checksumValid }) => checksumValid)).toEqual([
      { words: passing.split(" "), checksumValid: true },
    ]);
  });

  it("drops the family from BIP39 export names", async () => {
    const bip39 = await import("@agntn/keys/bip39");
    for (const name of [
      "inspect",
      "loadWordlist",
      "lookupIndices",
      "lookupWords",
      "lookupPrefixes",
      "orderWords",
      "countWordOrders",
      "repairWords",
      "suggestWords",
      "scanText",
      "countWordSplits",
      "splitWords",
    ])
      expect(bip39).toHaveProperty(name);
    for (const name of [
      "inspectBIP39Mnemonic",
      "loadBIP39Wordlist",
      "lookupBIP39Indices",
      "lookupBIP39Words",
    ])
      expect(bip39).not.toHaveProperty(name);
  });

  it("loads localized lists for the published BIP39 codec", async () => {
    const { loadWordlist, bip39, generateMnemonic, validateMnemonic } =
      await import("@agntn/keys/bip39");
    expect(validateMnemonic(generateMnemonic())).toBe(true);
    for (const { language, entropy, mnemonic } of localizedMnemonicVectors) {
      const wordlist = await loadWordlist(language);
      expect(bip39.entropyToMnemonic(Buffer.from(entropy, "hex"), wordlist)).toBe(mnemonic);
      expect(bip39.validateMnemonic(mnemonic.normalize("NFC"), wordlist)).toBe(true);
      expect(Buffer.from(bip39.mnemonicToEntropy(mnemonic, wordlist)).toString("hex")).toBe(
        entropy,
      );
    }
  });

  it.each(EXPORTS)("resolves %s", (specifier, path) => {
    expect(import.meta.resolve(specifier).endsWith(path)).toBe(true);
  });

  it("imports no Node builtin anywhere the library entry reaches", () => {
    const specifiers = new Set<string>();
    const visited = new Set<string>();
    const walk = (file: string): void => {
      if (visited.has(file)) {
        return;
      }
      visited.add(file);
      for (const [, specifier = ""] of readFileSync(file, "utf8").matchAll(IMPORT_SPECIFIER)) {
        if (specifier.startsWith(".")) {
          walk(resolve(dirname(file), specifier));
        } else if (specifier !== "") {
          specifiers.add(specifier);
        }
      }
    };
    walk(fileURLToPath(import.meta.resolve("@agntn/keys")));
    expect(visited.size).toBeGreaterThan(1);
    expect([...specifiers].filter((specifier) => specifier.startsWith("node:"))).toEqual([]);
  });
});

/** One chunk of a consumer build, with the modules it took in. */
interface BundleChunk {
  readonly code: string;
  readonly moduleIds: readonly string[];
}

describe("Consumer bundles", () => {
  /**
   * Builds an app that imports one export from the built package.
   * @param name - Export the app imports and logs
   * @param from - Package entry the export comes from
   * @returns {Promise<BundleChunk[]>} Every chunk the Vite build emits
   */
  const bundle = async (name: string, from = "@agntn/keys"): Promise<BundleChunk[]> => {
    const result = await build({
      configFile: false,
      logLevel: "silent",
      plugins: [
        {
          name: "entry",
          enforce: "pre",
          resolveId: (id) => (id === "entry" ? "\0entry" : null),
          load: (id) =>
            id === "\0entry" ? `import { ${name} } from "${from}"; console.log(${name});` : null,
        },
      ],
      build: { write: false, minify: false, rollupOptions: { input: "entry" } },
    });
    const outputs = Array.isArray(result) ? result : [result];
    return outputs.flatMap((output) =>
      "output" in output
        ? output.output.flatMap((chunk) =>
            chunk.type === "chunk" ? [{ code: chunk.code, moduleIds: chunk.moduleIds }] : [],
          )
        : [],
    );
  };

  /**
   * Finds @agntn packages bundled from more than one install.
   * @param chunks - Chunks of one consumer build
   * @returns {[string, string[]][]} Package names with the version of each copy
   */
  const duplicatePackages = (chunks: readonly BundleChunk[]): [string, string[]][] => {
    const roots = new Map<string, Set<string>>();
    for (const id of chunks.flatMap((chunk) => chunk.moduleIds)) {
      const [root, name] = /^.*\/node_modules\/(@agntn\/[^/]+)\//u.exec(id) ?? [];
      if (root !== undefined && name !== undefined) {
        roots.set(name, (roots.get(name) ?? new Set()).add(root));
      }
    }
    const readVersion = (root: string): string => {
      const manifest: unknown = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
      if (
        typeof manifest === "object" &&
        manifest !== null &&
        "version" in manifest &&
        typeof manifest.version === "string"
      ) {
        return manifest.version;
      }
      throw new Error(`${root}/package.json has no version`);
    };
    return [...roots]
      .filter(([, copies]) => copies.size > 1)
      .map(([name, copies]): [string, string[]] => [name, [...copies].map(readVersion)]);
  };

  it.each([
    ["encode", "@agntn/keys/wif"],
    ["decode", "@agntn/keys/wif"],
    ["convertPublicKey", "@agntn/keys/secp256k1"],
    ["defineCurve", "@agntn/keys/curve"],
    ["derive", "@agntn/keys/brainwallet"],
    ["decrypt", "@agntn/keys/store"],
    ["getAddress", "@agntn/keys/arweave"],
    ["verify", "@agntn/keys/openpgp"],
    ["decrypt", "@agntn/keys/bip38"],
    ["deriveWif", "@agntn/keys/bip85"],
    ["verify", "@agntn/keys/bip322"],
    ["decode", "@agntn/keys/transaction"],
    ["extractSignatures", "@agntn/keys/transaction"],
    ["recoverSigner", "@agntn/keys/transaction"],
    ["taprootSighash", "@agntn/keys/transaction"],
    ["multisig", "@agntn/keys/script"],
    ["parse", "@agntn/keys/descriptor"],
  ])(
    "leaves the chain registry, the Electrum list and duplicate @agntn packages out of an app importing %s from %s",
    async (name, from) => {
      const chunks = await bundle(name, from);
      expect(chunks).toHaveLength(1);
      expect(chunks[0]?.code).not.toContain([...ELECTRUM_LEGACY_WORDS].slice(0, 8).join(" "));
      expect(duplicatePackages(chunks)).toEqual([]);
    },
  );

  it("still splits every chain into its own chunk for an app importing blockchains", async () => {
    expect((await bundle("blockchains")).length).toBeGreaterThan(Object.keys(sourceChains).length);
  });
});

describe("Published dependencies", () => {
  it("declares exactly the packages the built files import", () => {
    const dist = fileURLToPath(new URL("../dist/", import.meta.url));
    const imported = new Set<string>();
    for (const file of readdirSync(dist, { recursive: true, encoding: "utf8" })) {
      if (!/\.m[jt]s$/u.test(file)) {
        continue;
      }
      for (const [, specifier = ""] of readFileSync(join(dist, file), "utf8").matchAll(
        IMPORT_SPECIFIER,
      )) {
        const name = PACKAGE_NAME.exec(specifier)?.[0];
        if (name !== undefined && !name.startsWith("node:")) {
          imported.add(name);
        }
      }
    }
    const manifest = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ) as { dependencies: Record<string, string> };
    expect(imported).toEqual(new Set(Object.keys(manifest.dependencies)));
  });
});

interface PackedTool {
  readonly name: string;
  readonly execute: (
    toolCallId: string,
    params: Readonly<Record<string, unknown>>,
  ) => Promise<{ readonly content: unknown }>;
}

/** An OMP package root that throws on any runtime import. */
const ompHost = new URL("fixtures/omp-host.ts", import.meta.url);

describe("Published extensions", () => {
  it.each(["pi", "omp"])(
    "runs a tool from the %s extension with only the files npm ships",
    async (host) => {
      const manifest = JSON.parse(
        readFileSync(new URL("../package.json", import.meta.url), "utf8"),
      ) as { files: readonly string[] };
      const cache = fileURLToPath(new URL("../node_modules/.cache/", import.meta.url));
      mkdirSync(cache, { recursive: true });
      const copy = mkdtempSync(join(cache, "keys-files-"));
      try {
        for (const entry of [...manifest.files, "package.json"]) {
          cpSync(fileURLToPath(new URL(`../${entry}`, import.meta.url)), join(copy, entry), {
            recursive: true,
          });
        }
        const jiti = createJiti(import.meta.url, {
          moduleCache: false,
          tryNative: false,
          alias: { "@oh-my-pi/pi-coding-agent": fileURLToPath(ompHost) },
        });
        const extension = await jiti.import<(pi: ExtensionAPI) => Promise<void>>(
          join(copy, "extensions", host, "keys.ts"),
          { default: true },
        );
        const tools = new Map<string, PackedTool>();
        /** SAFETY: the extension only calls registerTool and reads typebox during registration. */
        await extension({
          typebox: { Type: { Unsafe: (schema: unknown) => schema } },
          registerTool(tool: PackedTool) {
            tools.set(tool.name, tool);
          },
        } as unknown as ExtensionAPI);
        const vector = slip132Vectors[2];
        const result = await tools.get("keys_hd_wallet_derive")?.execute("packed", {
          chain: "bitcoin",
          mnemonic: bip39TestVectors.mnemonic,
          path: `${vector.path}/0/0`,
        });

        expect(JSON.stringify(result?.content)).toContain(vector.address);
      } finally {
        rmSync(copy, { recursive: true, force: true });
      }
    },
    30_000,
  );
});
