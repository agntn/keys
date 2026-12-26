import { blake256, ripemd160 } from "@agntn/hashes";
import { concatBytes } from "../utils/bytes.ts";
import { createBase58check } from "@agntn/encodings/base58";
import { AbstractBlockchain } from "../blockchain.ts";
import { BIP44 } from "../utils/bip44/index.ts";
import { decodePublicKey } from "../utils/secp256k1/public.ts";
import { generateKeyPublic } from "../utils/secp256k1/keys.ts";
import type { Curve, KeyOptions, Options, Wallet, XpubWallet } from "../types.ts";

const codec = createBase58check(blake256);

/** ECDSA P2PKH prefixes from dcrd chaincfg, mainnet and testnet3. */
const NETWORK_PREFIXES = {
  mainnet: new Uint8Array([0x07, 0x3f]),
  testnet: new Uint8Array([0x0f, 0x21]),
};

/** Decred ECDSA P2PKH wallets. Other address and signature schemes are not supported. */
export class Decred extends AbstractBlockchain {
  override readonly name = "decred";
  override readonly curve: Curve = "secp256k1";
  override readonly bip44 = BIP44.DECRED;

  constructor(options?: Options) {
    super(options);
    if (this.network !== "mainnet" && this.network !== "testnet") {
      throw new RangeError("Decred supports mainnet and testnet only");
    }
  }

  /**
   * Coin type 1 on testnet, the `SLIP0044CoinType` of dcrd's testnet3 parameters.
   * @returns {number} The coin type
   */
  override get coinType(): number {
    return this.network === "testnet" ? BIP44.TESTNET : this.bip44;
  }

  private get prefix(): Uint8Array {
    return this.network === "testnet" ? NETWORK_PREFIXES.testnet : NETWORK_PREFIXES.mainnet;
  }

  override getKeyPublic(keyPrivate: string, options?: KeyOptions): string {
    return generateKeyPublic(keyPrivate, options);
  }

  /** Decred strips leading zeros during HD derivation, unlike standard BIP32. */
  override deriveHDWallet(): Wallet {
    throw new Error("Decred HD derivation is not supported");
  }

  /** An Electrum seed walks the same standard BIP32, so it lands on the same wrong keys. */
  override deriveElectrumWallet(): Wallet {
    throw new Error("Decred HD derivation is not supported");
  }

  /** Decred wallets export `dpub` keys, and its HD derivation is not supported here. */
  override deriveXpubWallet(): XpubWallet {
    throw new Error("Decred HD derivation is not supported");
  }

  override getAddress(keyPublic: string, type = "legacy"): string {
    if (type !== "legacy") throw new RangeError("Decred supports legacy ECDSA P2PKH only");
    decodePublicKey(keyPublic);
    return codec.encode(
      concatBytes(this.prefix, ripemd160(blake256(Uint8Array.fromHex(keyPublic)))),
    );
  }

  override validateAddress(address: string): boolean {
    if (address.length > 54) return false;
    try {
      const payload = codec.decode(address);
      return (
        payload.length === 22 && payload[0] === this.prefix[0] && payload[1] === this.prefix[1]
      );
    } catch {
      return false;
    }
  }
}

export default Decred;
