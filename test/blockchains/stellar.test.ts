import { create } from "@agntn/chains";
import { describe, expect, it } from "vite-plus/test";
import { stellarTestVectors } from "../fixtures";
import Stellar from "../../src/blockchains/stellar";
import { useBlockchain } from "../../src/blockchain";

describe("Stellar", () => {
  const blockchain = useBlockchain(new Stellar());
  const vector = stellarTestVectors;

  describe("Keys and addresses", () => {
    it("derives the ed25519 public key", () => {
      expect(blockchain.getKeyPublic(vector.privateKey)).toBe(vector.publicKey);
    });

    it("encodes the public key as an account StrKey", () => {
      expect(blockchain.getAddress(vector.publicKey)).toBe(vector.address);
    });

    it("writes an account even when the same 32 bytes also name a SEP-23 contract", () => {
      const payload = "3f0c34bf93ad0d9971d04ccc90f705511c838aad9734a4a2fb0d7a03fc7fe89a";
      const account = blockchain.getAddress(payload);
      expect(account).toBe("GA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVSGZ");
      expect(blockchain.validateAddress(account)).toBe(true);
      const stellar = create("stellar");
      expect(stellar.decodeAddress(account)).toMatchObject({ strKey: "G", payload });
      expect(stellar.decodeAddress(vector.contractAddress)).toMatchObject({ strKey: "C", payload });
    });

    it("gives the same address on testnet", () => {
      const testnet = useBlockchain(new Stellar({ network: "testnet" }));
      expect(testnet.getAddress(vector.publicKey)).toBe(vector.address);
    });

    it("rejects a public key that is not 32 bytes", () => {
      expect(() => blockchain.getAddress(vector.publicKey.slice(2))).toThrow(RangeError);
      expect(() => blockchain.getAddress(vector.publicKey + "00")).toThrow(RangeError);
    });

    it("generates a wallet whose address validates", () => {
      const wallet = blockchain.generateWallet();
      expect(wallet.keys.private).toMatch(/^[0-9a-f]{64}$/);
      expect(wallet.address).toMatch(/^G[A-Z2-7]{55}$/);
      expect(blockchain.validateAddress(wallet.address)).toBe(true);
      expect(blockchain.getAddress(wallet.keys.public)).toBe(wallet.address);
    });
  });

  describe("Address validation", () => {
    it.each([
      ["account", vector.address],
      ["SEP-5 account", vector.hd.accounts[0][2]],
      ["muxed account", vector.muxedAddress],
      [
        "muxed account with ID zero",
        "MA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJUAAAAAAAAAAAACJUQ",
      ],
      ["contract", vector.contractAddress],
    ])("accepts a %s StrKey", (_label, address) => {
      expect(blockchain.validateAddress(address)).toBe(true);
    });

    it.each([
      ["a secret seed", vector.secret],
      ["a wrong checksum", vector.address.slice(0, -1) + "B"],
      ["lowercase", vector.address.toLowerCase()],
      ["lowercase after the type letter", `G${vector.address.slice(1).toLowerCase()}`],
      ["a truncated key", vector.address.slice(0, -1)],
      ["padding", vector.address + "="],
      ["a muxed account with a non-zero trailing bit", vector.muxedAddress.slice(0, -1) + "L"],
      [
        "a non-zero trailing bit on ID zero",
        "MA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJUAAAAAAAAAAAACJUR",
      ],
      [
        "a bad muxed checksum",
        "MA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJUAAAAAAAAAAAACJUO",
      ],
      ["a Bitcoin address", "1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2"],
      ["an empty string", ""],
    ])("rejects %s", (_label, address) => {
      expect(blockchain.validateAddress(address)).toBe(false);
    });
  });

  describe("HD derivation", () => {
    it.each(vector.hd.accounts)("derives SEP-0005 account %s", (path, privateKey, address) => {
      const wallet = blockchain.deriveHDWallet(vector.hd.mnemonic, { path });
      expect(wallet.keys.private).toBe(privateKey);
      expect(wallet.address).toBe(address);
      expect(wallet.warnings).toBeUndefined();
    });

    it("refuses an unhardened segment", () => {
      expect(() =>
        blockchain.deriveHDWallet(vector.hd.mnemonic, { path: "m/44'/148'/0" }),
      ).toThrow();
    });

    it("generates the SEP-0005 account path and nothing deeper", () => {
      for (const [index, [path, , address]] of vector.hd.accounts.entries()) {
        expect(blockchain.getDerivationPath({ account: index })).toBe(path);
        expect(blockchain.deriveHDWallet(vector.hd.mnemonic, { path }).address).toBe(address);
      }
      expect(() => blockchain.getDerivationPath({ account: 0, change: 1 })).toThrow(RangeError);
      expect(() =>
        blockchain.getDerivationPath({ account: 0, change: 0, addressIndex: 1 }),
      ).toThrow(RangeError);
    });
  });
});
