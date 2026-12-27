import { encodeAddress } from "@agntn/chains";
import { hex } from "@agntn/encodings/hex";
import { describe, expect, it } from "vite-plus/test";
import { blockchains, getBlockchainPath } from "../../src/index.ts";
import Bitcoin from "../../src/blockchains/bitcoin.ts";
import BitcoinCash from "../../src/blockchains/bitcoincash.ts";
import ECash, { ECash as NamedECash } from "../../src/blockchains/ecash.ts";
import { decodeCashAddr, encodeCashAddr } from "../../src/utils/cashaddr.ts";
import {
  bip39TestVectors,
  bitcoinCashTestVectors,
  eCashTestVectors as vector,
  secp256k1TestVectors,
} from "../fixtures.ts";

describe("eCash", () => {
  it("loads through the public registry with SLIP-0044 coin type 899", async () => {
    const chain = await blockchains.ecash()();
    expect(chain).toBeInstanceOf(NamedECash);
    expect(chain.name).toBe("ecash");
    expect(chain.curve).toBe("secp256k1");
    expect(getBlockchainPath(chain, { account: 0, change: 1, addressIndex: 3 })).toBe(
      "m/44'/899'/0'/1/3",
    );
    expect(() => new ECash({ network: "regtest" })).toThrow(
      "eCash supports mainnet and testnet only",
    );
  });

  it("keeps the two mainnets apart even when both key hashes are zero", () => {
    const keyHash = { kind: "p2pkh", payload: "00".repeat(20) } as const;
    const bch = encodeAddress("bitcoincash", keyHash);
    const xec = encodeAddress("ecash", keyHash);
    expect(bch).toBe(`bitcoincash:${"q".repeat(34)}fnhks603`);
    expect(xec).toBe(`ecash:${"q".repeat(34)}s7ratqfx`);
    const bitcoinCash = new BitcoinCash();
    const ecash = new ECash();
    expect(bitcoinCash.validateAddress(bch)).toBe(true);
    expect(ecash.validateAddress(xec)).toBe(true);
    expect(bitcoinCash.validateAddress(xec.slice("ecash:".length))).toBe(false);
    expect(ecash.validateAddress(bch.slice("bitcoincash:".length))).toBe(false);
  });

  it("writes the P2PKH address Bitcoin ABC gives the key's hash", () => {
    const chain = new ECash();
    const { privateKey, publicKeyCompressed } = secp256k1TestVectors;
    const hash = decodeCashAddr(chain.getAddress(publicKeyCompressed), "ecash")?.hash;
    expect(hex.encode(hash ?? new Uint8Array())).toBe(
      hex.encode(
        decodeCashAddr(new BitcoinCash().getAddress(publicKeyCompressed), "bitcoincash")?.hash ??
          new Uint8Array(1),
      ),
    );
    expect(chain.deriveWallet(privateKey).address).toBe(chain.getAddress(publicKeyCompressed));
    for (const { hash: hashHex, p2pkh } of vector.encoded) {
      expect(encodeCashAddr(hex.decode(hashHex), { prefix: "ecash", type: 0 })).toBe(p2pkh);
    }
  });

  it("uses the ectest prefix on testnet and keeps each network to its own", () => {
    const mainnet = new ECash();
    const testnet = new ECash({ network: "testnet" });
    const address = testnet.getAddress(secp256k1TestVectors.publicKeyCompressed);
    expect(address).toMatch(/^ectest:q/u);
    expect(testnet.validateAddress(address)).toBe(true);
    expect(mainnet.validateAddress(address)).toBe(false);
    expect(testnet.validateAddress(vector.encoded[0].p2pkh)).toBe(false);
  });

  it("refuses every address type but legacy and bytes that are not a point", () => {
    const chain = new ECash();
    const { publicKeyCompressed } = secp256k1TestVectors;
    for (const type of ["p2sh", "segwit", "p2wsh", "taproot", "cashaddr"]) {
      expect(() => chain.getAddress(publicKeyCompressed, type)).toThrow(
        "eCash supports legacy P2PKH only",
      );
    }
    expect(() => chain.getAddress("02" + "00".repeat(32))).toThrow();
  });

  it.each(vector.encoded)("validates Bitcoin ABC's P2PKH and P2SH for $hash", (entry) => {
    const chain = new ECash();
    for (const address of [entry.p2pkh, entry.p2sh]) {
      expect(chain.validateAddress(address)).toBe(true);
      expect(chain.validateAddress(address.slice("ecash:".length))).toBe(true);
      expect(chain.validateAddress(address.toUpperCase())).toBe(true);
      expect(new BitcoinCash().validateAddress(address)).toBe(false);
    }
  });

  it.each(bitcoinCashTestVectors.mainnet)(
    "takes Bitcoin Cash payload %s under ecash only where Bitcoin ABC pays to it",
    (address) => {
      const content = decodeCashAddr(address, "bitcoincash");
      if (content === undefined) throw new Error(`${address} does not decode`);
      const moved = encodeCashAddr(content.hash, { prefix: "ecash", type: content.type });
      const paid = content.type < 2 && content.hash.length === 20;
      expect(new ECash().validateAddress(moved)).toBe(paid);
      expect(new ECash().validateAddress(address)).toBe(false);
    },
  );

  it("refuses base58, a broken checksum and hashes other than 20 bytes", () => {
    const chain = new ECash();
    const [{ p2pkh }] = vector.encoded;
    expect(
      chain.validateAddress(new Bitcoin().getAddress(secp256k1TestVectors.publicKeyCompressed)),
    ).toBe(false);
    expect(chain.validateAddress(`${p2pkh.slice(0, -1)}3`)).toBe(false);
    expect(
      chain.validateAddress(encodeCashAddr(new Uint8Array(24), { prefix: "ecash", type: 0 })),
    ).toBe(false);
    expect(
      chain.validateAddress(encodeCashAddr(new Uint8Array(32), { prefix: "ecash", type: 1 })),
    ).toBe(false);
    expect(chain.validateAddress("")).toBe(false);
  });

  it("derives bip_utils' first receive address on each network", () => {
    const [mainnetPath, mainnetAddress] = vector.hd.mainnet;
    const [testnetPath, testnetAddress] = vector.hd.testnet;
    expect(
      new ECash().deriveHDWallet(bip39TestVectors.mnemonic, { path: mainnetPath }).address,
    ).toBe(mainnetAddress);
    expect(
      new ECash({ network: "testnet" }).deriveHDWallet(bip39TestVectors.mnemonic, {
        path: testnetPath,
      }).address,
    ).toBe(testnetAddress);
  });

  it("writes the coin type 1 path bip_utils walks on testnet", () => {
    expect(new ECash({ network: "testnet" }).getDerivationPath()).toBe(vector.hd.testnet[0]);
  });

  it.each(["m/44'/899'/0'/0/0", "m/44'/1899'/0'/0/0", "m/84'/899'/0'/0/0"])(
    "derives %s to a P2PKH address whatever the path",
    (path) => {
      const chain = new ECash();
      const wallet = chain.deriveHDWallet(bip39TestVectors.mnemonic, { path });
      expect(wallet.address).toBe(chain.getAddress(wallet.keys.public));
      expect(wallet.address).toMatch(/^ecash:q/u);
      expect(() =>
        chain.deriveHDWallet(bip39TestVectors.mnemonic, { path, addressType: "p2sh" }),
      ).toThrow("legacy P2PKH only");
    },
  );
});
