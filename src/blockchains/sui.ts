import { blake2b } from "@agntn/hashes";
import { addSchemeByte, createPrefixedAddress, validateAddressHex } from "../utils/address.ts";
import { BIP44Change, getBIP32Path, getHardenedPath } from "../utils/bip44/paths.ts";
import { AbstractDualCurveBlockchain } from "../utils/dual-curve.ts";
import { decodeKeyPublic, generateKeyPublic as getEd25519KeyPublic } from "../utils/ed25519.ts";
import { readPathOptions } from "../utils/options.ts";
import { convertPublicKey } from "../utils/secp256k1/index.ts";
import { generateKeyPublic as getSecp256k1KeyPublic } from "../utils/secp256k1/keys.ts";
import type { AddressType, DerivationPathOptions, KeyOptions } from "../types.ts";

const CURVES = ["ed25519", "secp256k1"] as const;
const SIGNATURE_SCHEME_FLAGS = {
  ED25519: 0x00,
  SECP256K1: 0x01,
  SECP256R1: 0x02,
  MULTISIG: 0x03,
} as const;

/** Purpose level of the BIP32 path the Sui SDK walks for secp256k1 keys. */
const SECP256K1_PURPOSE = 54;

/** Sui blockchain implementation. */
export class Sui extends AbstractDualCurveBlockchain {
  override readonly name = "sui";
  override readonly curve = CURVES;
  override readonly bip44 = 784;

  /**
   * The Sui SDK walks `m/44'/784'/account'/change'/index'` for ed25519 and
   * `m/54'/784'/account'/change/index` for secp256k1; the scheme in the options picks one.
   * @param account - Account index
   * @param change - Change branch
   * @param addressIndex - Address index
   * @param options - Key options that may carry the scheme
   * @returns {string} The path for that scheme
   */
  override getDerivationPath(options?: DerivationPathOptions): string {
    const {
      account = 0,
      change = BIP44Change.EXTERNAL,
      addressIndex = 0,
    } = readPathOptions(options);
    if (this.resolveCurve(options) === "secp256k1") {
      return getBIP32Path(SECP256K1_PURPOSE, {
        coinType: this.bip44,
        account,
        change,
        addressIndex,
      });
    }
    return getHardenedPath(this.bip44, [account, change, addressIndex]);
  }

  override getKeyPublic(keyPrivate: string, options?: KeyOptions): string {
    if (this.resolveCurve(options) === "secp256k1") {
      return getSecp256k1KeyPublic(keyPrivate, { compressed: true });
    }
    return getEd25519KeyPublic(keyPrivate);
  }

  /**
   * Ed25519, the scheme Sui wallets use unless told otherwise.
   * @returns {AddressType} `ed25519`
   */
  override get defaultAddressType(): AddressType {
    return "ed25519";
  }

  /**
   * Sui secp256k1 addresses hash the compressed key.
   * @returns {"compressed"} The form the address hashes
   */
  protected override get addressKeyForm(): "compressed" {
    return "compressed";
  }

  override getAddress(keyPublic: string, type: string = this.defaultAddressType): string {
    const scheme = type.toLowerCase();
    if (scheme !== "ed25519" && scheme !== "secp256k1") {
      throw new RangeError(
        `Address type ${JSON.stringify(type)} is not supported for sui. Supported: ed25519, secp256k1`,
      );
    }
    const keyPublicBytes =
      scheme === "secp256k1"
        ? Uint8Array.fromHex(convertPublicKey(keyPublic))
        : decodeKeyPublic(keyPublic, "Sui");
    const flagByte =
      scheme === "secp256k1" ? SIGNATURE_SCHEME_FLAGS.SECP256K1 : SIGNATURE_SCHEME_FLAGS.ED25519;
    const input = addSchemeByte(keyPublicBytes, { schemeByte: flagByte });
    return createPrefixedAddress(blake2b(input, 32));
  }

  override validateAddress(address: string): boolean {
    return validateAddressHex(address, {
      prefix: "0x",
      length: 64,
      caseSensitive: false,
    });
  }
}

export default Sui;
