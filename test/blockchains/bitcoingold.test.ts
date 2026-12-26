import { describe, expect, it } from "vite-plus/test";
import { blockchains, getBlockchainPath } from "../../src/index.ts";
import BitcoinGold, { BitcoinGold as NamedBitcoinGold } from "../../src/blockchains/bitcoingold.ts";
import { decode as decodeWIF } from "../../src/utils/wif/index.ts";
import {
  bip39TestVectors,
  bitcoinGoldTestVectors as vector,
  secp256k1TestVectors,
} from "../fixtures.ts";
const walletKey = decodeWIF(vector.wallet.wif, { chain: "bitcoin", network: "testnet" }).privateKey;

describe("Bitcoin Gold", () => {
  it("loads through the public registry with SLIP-0044 coin type 156", async () => {
    const chain = await blockchains.bitcoingold()();
    expect(chain).toBeInstanceOf(NamedBitcoinGold);
    expect(chain.name).toBe("bitcoingold");
    expect(chain.curve).toBe("secp256k1");
    expect(getBlockchainPath(chain, { account: 0, change: 1, addressIndex: 3 })).toBe(
      "m/44'/156'/0'/1/3",
    );
    expect(() => new BitcoinGold({ network: "regtest" })).toThrow("mainnet and testnet only");
  });

  it("writes the node's test key in every format under Bitcoin Gold's prefixes", () => {
    const mainnet = new BitcoinGold();
    const testnet = new BitcoinGold({ network: "testnet" });
    const publicKey = mainnet.getKeyPublic(walletKey);
    expect(publicKey).toBe(vector.wallet.publicKey);
    expect(walletKey).toBe(vector.wallet.privateKey);
    expect(testnet.getAddress(publicKey)).toBe(vector.wallet.address);
    expect(testnet.getAddress(publicKey, "segwit")).toBe(vector.wallet.segwitTestnetAddress);
    expect(mainnet.getAddress(publicKey)).toBe(vector.wallet.legacyAddress);
    expect(mainnet.getAddress(publicKey, "p2sh")).toBe(vector.wallet.p2shAddress);
    expect(mainnet.getAddress(publicKey, "segwit")).toBe(vector.wallet.segwitAddress);
    expect(mainnet.getAddress(publicKey, "p2wsh")).toMatch(/^btg1q.{58}$/u);
  });

  it("refuses taproot, which the chain never activated", () => {
    const chain = new BitcoinGold();
    expect(() => chain.getAddress(secp256k1TestVectors.publicKeyCompressed, "taproot")).toThrow(
      "never activated Taproot",
    );
    expect(() =>
      chain.deriveHDWallet(bip39TestVectors.mnemonic, { path: "m/86'/156'/0'/0/0" }),
    ).toThrow("never activated Taproot");
  });

  it("refuses an address type it does not write instead of falling back to legacy", () => {
    const chain = new BitcoinGold();
    for (const type of ["cashaddr", "p2tr", "payment", ""]) {
      expect(() => chain.getAddress(secp256k1TestVectors.publicKeyCompressed, type)).toThrow(
        "legacy, p2sh, segwit or p2wsh",
      );
    }
  });

  it("validates the node's own address vectors on their network only", () => {
    const mainnet = new BitcoinGold();
    const testnet = new BitcoinGold({ network: "testnet" });
    for (const address of vector.mainnet) {
      expect(mainnet.validateAddress(address)).toBe(true);
      expect(testnet.validateAddress(address)).toBe(false);
    }
    for (const address of vector.testnet) {
      expect(testnet.validateAddress(address)).toBe(true);
      expect(mainnet.validateAddress(address)).toBe(false);
    }
  });

  it("refuses witness v1 and later, Bitcoin's prefixes, and broken checksums", () => {
    const chain = new BitcoinGold();
    for (const address of vector.unprotected) {
      expect(chain.validateAddress(address)).toBe(false);
    }
    expect(chain.validateAddress("1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH")).toBe(false);
    expect(chain.validateAddress("3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy")).toBe(false);
    expect(chain.validateAddress("bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4")).toBe(false);
    expect(chain.validateAddress(vector.mainnet[0].replace(/G$/u, "H"))).toBe(false);
    expect(chain.validateAddress("")).toBe(false);
  });

  it.each([
    ["m/44'/156'/0'/0/0", /^G/u],
    ["m/49'/156'/0'/0/0", /^A/u],
    ["m/84'/156'/0'/0/0", /^btg1q/u],
  ])("reads the purpose of %s for the address type", (path, pattern) => {
    const wallet = new BitcoinGold().deriveHDWallet(bip39TestVectors.mnemonic, { path });
    expect(wallet.address).toMatch(pattern);
  });
});
