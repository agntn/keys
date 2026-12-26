import { describe, expect, it } from "vite-plus/test";
import { blockchains, getBlockchainPath } from "../../src/index.ts";
import Dogecoin from "../../src/blockchains/dogecoin.ts";
import Pepecoin from "../../src/blockchains/pepecoin.ts";
import { decode as decodeWIF } from "../../src/utils/wif/index.ts";
import { dogecoinTestVectors, pepecoinTestVectors as vector } from "../fixtures.ts";

describe("Pepecoin", () => {
  it("derives the spent PEP Puzzle 2 address from its published WIF", async () => {
    const chain = await blockchains.pepecoin()();
    const { privateKey, compressed } = decodeWIF(vector.wif, { chain: "pepecoin" });
    const publicKey = chain.getKeyPublic(privateKey, { compressed });
    expect(chain.getAddress(publicKey)).toBe(vector.address);
    expect(getBlockchainPath(chain)).toBe("m/44'/3434'/0'/0/0");
    const dogecoin = new Dogecoin();
    expect(dogecoin.validateAddress(vector.address)).toBe(false);
    expect(chain.validateAddress(dogecoin.getAddress(publicKey))).toBe(false);
  });

  it("accepts Dogecoin's P2SH versions but writes only legacy P2PKH", () => {
    const mainnet = new Pepecoin();
    const testnet = new Pepecoin({ network: "testnet" });
    const publicKey = testnet.getKeyPublic(vector.privateKey);
    expect(testnet.getAddress(publicKey, "legacy")).toBe(vector.testnet);
    for (const address of [vector.address, dogecoinTestVectors.mainnet[1]]) {
      expect(mainnet.validateAddress(address)).toBe(true);
      expect(testnet.validateAddress(address)).toBe(false);
    }
    for (const address of [vector.testnet, dogecoinTestVectors.testnet[1]]) {
      expect(testnet.validateAddress(address)).toBe(true);
      expect(mainnet.validateAddress(address)).toBe(false);
    }
    expect(mainnet.validateAddress(`${vector.address.slice(0, -1)}1`)).toBe(false);
    for (const type of ["p2sh", "segwit", "p2wsh", "taproot"]) {
      expect(() => mainnet.getAddress(publicKey, type)).toThrow("legacy P2PKH only");
    }
    expect(() => new Pepecoin({ network: "regtest" })).toThrow("mainnet and testnet only");
  });
});
