import { describe, expect, it } from "vite-plus/test";
import { blockchains, getBlockchainPath } from "../../src/index.ts";
import Dash, { Dash as NamedDash } from "../../src/blockchains/dash.ts";
import { bip39TestVectors, dashTestVectors as vector, secp256k1TestVectors } from "../fixtures.ts";

describe("Dash", () => {
  it("loads through the public registry with SLIP-0044 coin type 5", async () => {
    const chain = await blockchains.dash()();
    expect(chain).toBeInstanceOf(NamedDash);
    expect(chain.name).toBe("dash");
    expect(chain.curve).toBe("secp256k1");
    expect(getBlockchainPath(chain, { account: 0, change: 1, addressIndex: 3 })).toBe(
      "m/44'/5'/0'/1/3",
    );
    expect(() => new Dash({ network: "regtest" })).toThrow("mainnet and testnet only");
  });

  it.each(vector.keys)("writes the node's address for $wif in both encodings", (key) => {
    const chain = new Dash();
    const uncompressed = chain.getKeyPublic(key.privateKey, { compressed: false });
    const compressed = chain.getKeyPublic(key.privateKey);
    expect(chain.getAddress(uncompressed)).toBe(key.address);
    expect(chain.getAddress(compressed, "legacy")).toBe(key.addressCompressed);
  });

  it("refuses every address type but legacy, since the chain has no SegWit", () => {
    const chain = new Dash();
    const { publicKeyCompressed } = secp256k1TestVectors;
    for (const type of ["p2sh", "segwit", "p2wsh", "taproot", "cashaddr", ""]) {
      expect(() => chain.getAddress(publicKeyCompressed, type)).toThrow("legacy P2PKH only");
    }
    expect(() => chain.getAddress("02" + "00".repeat(32))).toThrow();
  });

  it("validates the node's P2PKH and P2SH vectors on their network only", () => {
    const mainnet = new Dash();
    const testnet = new Dash({ network: "testnet" });
    for (const address of vector.mainnet) {
      expect(mainnet.validateAddress(address)).toBe(true);
      expect(testnet.validateAddress(address)).toBe(false);
    }
    for (const address of vector.testnet) {
      expect(testnet.validateAddress(address)).toBe(true);
      expect(mainnet.validateAddress(address)).toBe(false);
    }
  });

  it("refuses a broken checksum and Bitcoin's prefixes", () => {
    const chain = new Dash();
    expect(chain.validateAddress(vector.badAddress)).toBe(false);
    expect(chain.validateAddress("1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH")).toBe(false);
    expect(chain.validateAddress("3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy")).toBe(false);
    expect(chain.validateAddress("bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4")).toBe(false);
    expect(chain.validateAddress("")).toBe(false);
  });

  it("derives the receive address Ledger Live gives for the public test mnemonic", () => {
    const chain = new Dash();
    expect(chain.getDerivationPath({ account: 0 })).toBe(vector.hd.path);
    expect(chain.deriveHDWallet(bip39TestVectors.mnemonic, { path: vector.hd.path }).address).toBe(
      vector.hd.address,
    );
  });

  it.each(["m/44'/5'/0'/0/0", "m/49'/5'/0'/0/0", "m/84'/5'/0'/0/0"])(
    "derives %s to a P2PKH address whatever the purpose",
    (path) => {
      const chain = new Dash();
      const wallet = chain.deriveHDWallet(bip39TestVectors.mnemonic, { path });
      expect(wallet.address).toBe(chain.getAddress(wallet.keys.public));
      expect(wallet.address).toMatch(/^X/u);
      expect(() =>
        chain.deriveHDWallet(bip39TestVectors.mnemonic, { path, addressType: "p2sh" }),
      ).toThrow("legacy P2PKH only");
    },
  );
});
