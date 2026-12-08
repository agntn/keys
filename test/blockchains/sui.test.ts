import { describe, it, expect } from "vite-plus/test";
import { ed25519 } from "@noble/curves/ed25519.js";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { hex } from "@agntn/encodings/hex";
import { bip39TestVectors, slip10WalletVectors, suiTestVectors } from "../fixtures";
import Sui from "../../src/blockchains/sui";
import Ethereum from "../../src/blockchains/ethereum";
import { useBlockchain } from "../../src/blockchain";
import type { Options } from "../../src/types";

describe("Sui", () => {
  describe("Mainnet", () => {
    const blockchain = useBlockchain(new Sui());

    // Test vectors
    const keyPrivate = "0000000000000000000000000000000000000000000000000000000000000001";
    const keyPublicEd25519 = "4cb5abf6ad79fbf5abbccafcc269d85cd2651ed4b885b5869f241aedf0a5ba29";
    const addressEd25519 = "0xd0c2c91eda34bbfbaec6cfb9c7bb913e57dab3cbec4018a4b3f5e55531cd63af";

    const keyPublicSecp256k1 = "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798";
    const addressSecp256k1 = "0xd4c3524e6642b2e54945c02378024f822ac3f80b0870a5f95f06e68a61890a6c";

    describe("Keys and addresses", () => {
      it("should generate correct Ed25519 public key", () => {
        expect(blockchain.getKeyPublic(keyPrivate, { scheme: "ed25519" })).toBe(keyPublicEd25519);
      });

      it("should generate correct Secp256k1 public key", () => {
        expect(blockchain.getKeyPublic(keyPrivate, { scheme: "secp256k1" })).toBe(
          keyPublicSecp256k1,
        );
      });

      it("should generate correct Ed25519 Sui address", () => {
        expect(blockchain.getAddress(keyPublicEd25519, "ed25519")).toBe(addressEd25519);
      });

      it("should generate correct Secp256k1 Sui address", () => {
        expect(blockchain.getAddress(keyPublicSecp256k1, "secp256k1")).toBe(addressSecp256k1);
      });

      it.each([33, 65])("rejects an ed25519 public key with %i bytes", (bytes) => {
        expect(() => blockchain.getAddress("02".repeat(bytes), "ed25519")).toThrow(
          "Sui public key must be 32 bytes",
        );
      });

      it("writes the address of the compressed key for an uncompressed secp256k1 key", () => {
        const uncompressed = secp256k1.Point.fromHex(keyPublicSecp256k1).toHex(false);
        expect(blockchain.getAddress(uncompressed, "secp256k1")).toBe(addressSecp256k1);
      });

      it.each([keyPublicEd25519, `02${"00".repeat(32)}`])(
        "rejects %s as a secp256k1 public key",
        (keyPublic) => {
          expect(() => blockchain.getAddress(keyPublic, "secp256k1")).toThrow(
            "Invalid SEC1 secp256k1 public key",
          );
        },
      );

      it("should default to Ed25519 when no scheme is specified", () => {
        expect(blockchain.getKeyPublic(keyPrivate)).toBe(keyPublicEd25519);
        expect(blockchain.getAddress(keyPublicEd25519)).toBe(addressEd25519);
      });

      it("rejects a scheme it has no flag for instead of writing an ed25519 address", () => {
        expect(blockchain.getAddress(keyPublicSecp256k1, "SECP256K1")).toBe(addressSecp256k1);
        expect(() => blockchain.getAddress(keyPublicEd25519, "secp256r1")).toThrow(
          'Address type "secp256r1" is not supported for sui',
        );
        expect(() => blockchain.deriveWallet(keyPrivate, { scheme: "secp256r1" })).toThrow(
          "Supported: ed25519, secp256k1",
        );
      });

      it("rejects an unknown scheme instead of keying, deriving and signing on ed25519", () => {
        const options = { scheme: "secp256r1" };
        const unsupported =
          'Scheme "secp256r1" is not supported for sui. Supported: ed25519, secp256k1';
        expect(blockchain.getKeyPublic(keyPrivate, { scheme: "SECP256K1" })).toBe(
          keyPublicSecp256k1,
        );
        expect(() => blockchain.getKeyPublic(keyPrivate, options)).toThrow(unsupported);
        expect(() =>
          blockchain.getDerivationPath({ account: 0, change: 0, addressIndex: 0, ...options }),
        ).toThrow(unsupported);
        expect(() => blockchain.signMessage("hi", { privateKey: keyPrivate, ...options })).toThrow(
          unsupported,
        );
        expect(() =>
          blockchain.verifyMessage("hi", {
            signature: "00".repeat(64),
            publicKey: keyPublicEd25519,
            ...options,
          }),
        ).toThrow(unsupported);
        expect(() =>
          blockchain.deriveHDWallet(bip39TestVectors.mnemonic, {
            path: "m/44'/784'/0'/0'/0'",
            ...options,
          }),
        ).toThrow(unsupported);
      });
    });

    it("uses the key scheme when generating a wallet address", () => {
      const wallet = blockchain.generateWallet({ scheme: "secp256k1" });

      expect(wallet.address).toBe(blockchain.getAddress(wallet.keys.public, "secp256k1"));
      expect(() => blockchain.getAddress(wallet.keys.public, "ed25519")).toThrow(
        "Sui public key must be 32 bytes",
      );
    });

    it("uses the key scheme when deriving a wallet address", () => {
      const wallet = blockchain.deriveWallet(keyPrivate, { scheme: "secp256k1" });

      expect(wallet.keys.public).toBe(keyPublicSecp256k1);
      expect(wallet.address).toBe(addressSecp256k1);
      expect(
        blockchain.deriveWallet(keyPrivate, { scheme: "ed25519", addressType: "secp256k1" }),
      ).toEqual(wallet);
    });

    describe("Address validation", () => {
      it("should validate correct Sui addresses", () => {
        expect(blockchain.validateAddress?.(addressEd25519)).toBe(true);
        expect(blockchain.validateAddress?.(addressSecp256k1)).toBe(true);
      });

      it("should reject invalid addresses", () => {
        // Wrong prefix
        expect(
          blockchain.validateAddress?.(
            "7e50de9ffb8ebbd709f774966c0a653f2bdecd96f3fe68f0d957fc9e855b3a13",
          ),
        ).toBe(false);

        // Wrong length
        expect(
          blockchain.validateAddress?.(
            "0x7e50de9ffb8ebbd709f774966c0a653f2bdecd96f3fe68f0d957fc9e855b3a",
          ),
        ).toBe(false);

        // Invalid characters
        expect(
          blockchain.validateAddress?.(
            "0x7e50de9ffb8ebbd709f774966c0a653f2bdecd96f3fe68f0d957fc9e855b3a1z",
          ),
        ).toBe(false);
      });
    });
  });

  describe("Testnet", () => {
    const options: Options = { network: "testnet" };
    const testnetBlockchain = useBlockchain(new Sui(options));

    describe("blockchain interface", () => {
      it("has correct name", () => {
        expect(testnetBlockchain.name).toBe("sui");
      });

      it("supports multiple curves", () => {
        expect(testnetBlockchain.curve).toEqual(["ed25519", "secp256k1"]);
      });

      it("has network property set to testnet", () => {
        expect(testnetBlockchain.network).toBe("testnet");
      });
    });

    describe("Keys and addresses", () => {
      const keyPrivate = "0000000000000000000000000000000000000000000000000000000000000001";
      const keyPublicEd25519 = "4cb5abf6ad79fbf5abbccafcc269d85cd2651ed4b885b5869f241aedf0a5ba29";
      const addressEd25519 = "0xd0c2c91eda34bbfbaec6cfb9c7bb913e57dab3cbec4018a4b3f5e55531cd63af";

      const keyPublicSecp256k1 =
        "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798";
      const addressSecp256k1 = "0xd4c3524e6642b2e54945c02378024f822ac3f80b0870a5f95f06e68a61890a6c";

      it("should generate the same addresses as mainnet", () => {
        // Sui addresses are the same on testnet and mainnet
        expect(testnetBlockchain.getKeyPublic(keyPrivate, { scheme: "ed25519" })).toBe(
          keyPublicEd25519,
        );
        expect(testnetBlockchain.getAddress(keyPublicEd25519, "ed25519")).toBe(addressEd25519);

        expect(testnetBlockchain.getKeyPublic(keyPrivate, { scheme: "secp256k1" })).toBe(
          keyPublicSecp256k1,
        );
        expect(testnetBlockchain.getAddress(keyPublicSecp256k1, "secp256k1")).toBe(
          addressSecp256k1,
        );
      });
    });
  });

  describe("HD wallets from mnemonics", () => {
    const blockchain = useBlockchain(new Sui());
    const { mnemonic } = bip39TestVectors;
    const [, , vector] = slip10WalletVectors;
    const { path } = vector;

    it("generates the SDK path for each scheme", () => {
      expect(blockchain.getDerivationPath()).toBe(path);
      expect(
        blockchain.getDerivationPath({ account: 1, change: 0, addressIndex: 2, scheme: "ed25519" }),
      ).toBe("m/44'/784'/1'/0'/2'");
      expect(
        blockchain.getDerivationPath({
          account: 1,
          change: 0,
          addressIndex: 2,
          scheme: "secp256k1",
        }),
      ).toBe("m/54'/784'/1'/0/2");
      expect(() =>
        blockchain.getDerivationPath({
          account: 0,
          change: 2,
          addressIndex: 0,
          scheme: "secp256k1",
        }),
      ).toThrow(RangeError);
    });

    it("derives the ed25519 wallet over SLIP-10 by default", () => {
      const wallet = blockchain.deriveHDWallet(mnemonic, { path });

      expect(wallet.keys.public).toBe(vector.publicKey);
      expect(wallet.address).toBe(vector.address);
    });

    it("switches to BIP32 when the scheme is secp256k1", () => {
      const options = { scheme: "secp256k1" };
      const secp256k1Path = blockchain.getDerivationPath({
        account: 0,
        change: 0,
        addressIndex: 0,
        ...options,
      });
      expect(secp256k1Path).toBe("m/54'/784'/0'/0/0");
      const fromAddressType = blockchain.deriveHDWallet(mnemonic, {
        path: secp256k1Path,
        addressType: "secp256k1",
      });
      const fromScheme = blockchain.deriveHDWallet(mnemonic, { path: secp256k1Path, ...options });

      expect(fromAddressType).toEqual(fromScheme);
      expect(fromAddressType.keys.public).toMatch(/^0[23][0-9a-f]{64}$/);
      expect(fromAddressType).toEqual(
        blockchain.deriveWallet(fromAddressType.keys.private, { addressType: "secp256k1" }),
      );
      expect(fromAddressType.address).not.toBe(
        blockchain.deriveHDWallet(mnemonic, { path }).address,
      );
    });
  });

  describe("Message signing", () => {
    const blockchain = useBlockchain(new Sui());
    const vector = suiTestVectors;

    it.each(vector.messages)(
      "signs @mysten/sui signPersonalMessage vector %# on both schemes",
      (...[message, digest, ed25519Signature, secp256k1Signature]) => {
        const digestBytes = hex.decode(digest);
        expect(
          ed25519.verify(
            hex.decode(ed25519Signature),
            digestBytes,
            hex.decode(vector.ed25519.publicKey),
          ),
        ).toBe(true);
        expect(
          secp256k1.verify(
            hex.decode(secp256k1Signature),
            digestBytes,
            hex.decode(vector.secp256k1.publicKey),
            { prehash: true },
          ),
        ).toBe(true);

        const schemes = [
          ["ed25519", vector.ed25519.publicKey, ed25519Signature],
          ["secp256k1", vector.secp256k1.publicKey, secp256k1Signature],
        ] as const;
        for (const [scheme, publicKey, signature] of schemes) {
          const options = { scheme };
          expect(
            blockchain.signMessage(message, { privateKey: vector.privateKey, ...options }),
          ).toBe(signature);
          expect(
            blockchain.signMessage(new TextEncoder().encode(message), {
              privateKey: vector.privateKey,
              ...options,
            }),
          ).toBe(signature);
          expect(blockchain.verifyMessage(message, { signature, publicKey, ...options })).toBe(
            true,
          );
          expect(
            blockchain.verifyMessage(message + "!", { signature, publicKey, ...options }),
          ).toBe(false);
          expect(
            blockchain.verifyMessage(message, { signature: "invalid", publicKey, ...options }),
          ).toBe(false);
        }
      },
    );

    it("signs ed25519 without a scheme", () => {
      const [message, , signature] = vector.messages[1];
      expect(blockchain.signMessage(message, { privateKey: vector.privateKey })).toBe(signature);
      expect(
        blockchain.verifyMessage(message, { signature, publicKey: vector.ed25519.publicKey }),
      ).toBe(true);
    });

    it("rejects a signature from the other scheme", () => {
      const [message, , ed25519Signature, secp256k1Signature] = vector.messages[1];
      expect(
        blockchain.verifyMessage(message, {
          signature: secp256k1Signature,
          publicKey: vector.ed25519.publicKey,
        }),
      ).toBe(false);
      expect(
        blockchain.verifyMessage(message, {
          signature: ed25519Signature,
          publicKey: vector.secp256k1.publicKey,
          scheme: "secp256k1",
        }),
      ).toBe(false);
    });

    it("refuses the recovery byte on either scheme", () => {
      const [message, , ed25519Signature, secp256k1Signature] = vector.messages[1];
      expect(
        blockchain.verifyMessage(message, {
          signature: ed25519Signature + "1b",
          publicKey: vector.ed25519.publicKey,
        }),
      ).toBe(false);
      expect(
        blockchain.verifyMessage(message, {
          signature: secp256k1Signature + "1c",
          publicKey: vector.secp256k1.publicKey,
          scheme: "secp256k1",
        }),
      ).toBe(false);
      expect(() =>
        /* @ts-expect-error Sui's options have no recovery flag, but a JavaScript caller can send one. */
        blockchain.signMessage(message, { privateKey: vector.privateKey, recovered: true }),
      ).toThrow(/flag\|\|signature\|\|publicKey/);
      expect(() =>
        blockchain.signMessage(message, {
          privateKey: vector.privateKey,
          scheme: "secp256k1",
          /* @ts-expect-error The same flag on the secp256k1 scheme. */
          recovered: true,
        }),
      ).toThrow(/flag\|\|signature\|\|publicKey/);
    });

    it("rejects a raw ed25519 signature and an Ethereum preamble one", () => {
      const [message, , ed25519Signature, secp256k1Signature] = vector.messages[1];
      const raw = hex.encode(
        ed25519.sign(new TextEncoder().encode(message), hex.decode(vector.privateKey)),
      );
      const ethereum = new Ethereum().signMessage(message, { privateKey: vector.privateKey });

      expect(raw).not.toBe(ed25519Signature);
      expect(
        blockchain.verifyMessage(message, { signature: raw, publicKey: vector.ed25519.publicKey }),
      ).toBe(false);
      expect(ethereum).not.toBe(secp256k1Signature);
      expect(
        blockchain.verifyMessage(message, {
          signature: ethereum,
          publicKey: vector.secp256k1.publicKey,
          scheme: "secp256k1",
        }),
      ).toBe(false);
    });
  });
});
