import { describe, expect, it } from "vite-plus/test";
import { blockchains, getBlockchainPath } from "../../src/index.ts";
import { decode as decodeWIF } from "../../src/utils/wif/index.ts";
import Zcash, { Zcash as NamedZcash } from "../../src/blockchains/zcash.ts";
import { bip39TestVectors, secp256k1TestVectors, zcashTestVectors as vector } from "../fixtures.ts";

describe("Zcash", () => {
  it("loads through the public registry with SLIP-0044 coin type 133", async () => {
    const chain = await blockchains.zcash()();
    expect(chain).toBeInstanceOf(NamedZcash);
    expect(chain.name).toBe("zcash");
    expect(chain.curve).toBe("secp256k1");
    expect(getBlockchainPath(chain, { account: 0, change: 1, addressIndex: 3 })).toBe(
      "m/44'/133'/0'/1/3",
    );
    expect(() => new Zcash({ network: "regtest" })).toThrow("mainnet and testnet only");
  });

  it.each(vector.keys)("writes the node's address for $wif in both encodings", (key) => {
    const chain = new Zcash();
    expect(decodeWIF(key.wif, { chain: "bitcoin" }).privateKey).toBe(key.privateKey);
    const uncompressed = chain.getKeyPublic(key.privateKey, { compressed: false });
    const compressed = chain.getKeyPublic(key.privateKey);
    expect(chain.getAddress(uncompressed)).toBe(key.address);
    expect(chain.getAddress(compressed, "legacy")).toBe(key.addressCompressed);
  });

  it("writes testnet addresses under tm", () => {
    const chain = new Zcash({ network: "testnet" });
    const address = chain.getAddress(secp256k1TestVectors.publicKeyCompressed);
    expect(address).toMatch(/^tm/u);
    expect(chain.validateAddress(address)).toBe(true);
    expect(new Zcash().validateAddress(address)).toBe(false);
  });

  it("refuses every address type but legacy, and bytes that are not a key", () => {
    const chain = new Zcash();
    const { publicKeyCompressed } = secp256k1TestVectors;
    for (const type of ["p2sh", "segwit", "p2wsh", "taproot", "tex", ""]) {
      expect(() => chain.getAddress(publicKeyCompressed, type)).toThrow("transparent P2PKH only");
    }
    expect(() => chain.getAddress("02" + "00".repeat(32))).toThrow();
  });

  it("validates the node's P2PKH and P2SH vectors on their network only", () => {
    const mainnet = new Zcash();
    const testnet = new Zcash({ network: "testnet" });
    for (const address of vector.mainnet) {
      expect(mainnet.validateAddress(address)).toBe(true);
      expect(testnet.validateAddress(address)).toBe(false);
    }
    for (const address of vector.testnet) {
      expect(testnet.validateAddress(address)).toBe(true);
      expect(mainnet.validateAddress(address)).toBe(false);
    }
  });

  it("accepts the ZIP-320 TEX address beside its t1 twin, on mainnet only", () => {
    const mainnet = new Zcash();
    expect(mainnet.validateAddress(vector.tex.address)).toBe(true);
    expect(mainnet.validateAddress(vector.tex.tex)).toBe(true);
    expect(mainnet.validateAddress(vector.tex.tex.toUpperCase())).toBe(true);
    expect(mainnet.validateAddress(`${vector.tex.tex.slice(0, -1)}q`)).toBe(false);

    const testnet = new Zcash({ network: "testnet" });
    expect(testnet.validateAddress(vector.tex.tex)).toBe(false);
    expect(testnet.validateAddress("textest1s2rt77ggv6q989lr49rkgzmh5slsksa90ej7wz")).toBe(true);
    expect(mainnet.validateAddress("tex1s6lhjzrxspfe0cafgajqkaay8u958fgyzra0d")).toBe(false);
  });

  it("refuses a broken checksum, Bitcoin's prefixes and shielded addresses", () => {
    const chain = new Zcash();
    const [address] = vector.mainnet;
    expect(chain.validateAddress(`${address.slice(0, -1)}G`)).toBe(false);
    expect(chain.validateAddress("CZEnuLZVaXS6oMY3vTNwBE6grg7qpfrGK3")).toBe(false);
    expect(chain.validateAddress("1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH")).toBe(false);
    expect(chain.validateAddress("3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy")).toBe(false);
    expect(
      chain.validateAddress(
        "bc1pw508d6qejxtdg4y5r3zarvary0c5xw7kw508d6qejxtdg4y5r3zarvary0c5xw7kt5nd6y",
      ),
    ).toBe(false);
    for (const address of vector.shielded) {
      expect(chain.validateAddress(address)).toBe(false);
    }
    expect(chain.validateAddress("")).toBe(false);
  });

  it("derives the receive address Ledger Live gives for the public test mnemonic", () => {
    const chain = new Zcash();
    expect(chain.getDerivationPath({ account: 0 })).toBe(vector.hd.path);
    expect(chain.deriveHDWallet(bip39TestVectors.mnemonic, { path: vector.hd.path }).address).toBe(
      vector.hd.address,
    );
  });

  it.each(["m/44'/133'/0'/0/0", "m/49'/133'/0'/0/0", "m/84'/133'/0'/0/0"])(
    "derives %s to a P2PKH address whatever the purpose",
    (path) => {
      const chain = new Zcash();
      const wallet = chain.deriveHDWallet(bip39TestVectors.mnemonic, { path });
      expect(wallet.address).toBe(chain.getAddress(wallet.keys.public));
      expect(wallet.address).toMatch(/^t1/u);
      expect(() =>
        chain.deriveHDWallet(bip39TestVectors.mnemonic, { path, addressType: "p2sh" }),
      ).toThrow("transparent P2PKH only");
    },
  );
});
