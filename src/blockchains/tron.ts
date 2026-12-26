import { keccak256 } from "@agntn/hashes";
import { AbstractBlockchain } from "../blockchain.ts";
import { addSchemeByte } from "../utils/address.ts";
import { encodeBase58Check, validateBase58Check } from "../utils/encoding.ts";
import { decodePublicKey } from "../utils/secp256k1/public.ts";
import { generateKeyPublic } from "../utils/secp256k1/keys.ts";
import type { AddressType, Curve, KeyOptions } from "../types.ts";

const ADDRESS_PREFIX_BYTE = 0x41;
const ADDRESS_PREFIX_CHAR = "T";

/** TRON blockchain implementation. */
export class Tron extends AbstractBlockchain {
  override readonly name = "tron";
  override readonly curve: Curve = "secp256k1";
  override readonly bip44 = 195;

  override getKeyPublic(keyPrivate: string, options?: KeyOptions): string {
    return generateKeyPublic(keyPrivate, options);
  }

  /**
   * TRON addresses take the Keccak-256 of the uncompressed point, as on Ethereum.
   * @returns {"uncompressed"} The form the address hashes
   */
  protected override get addressKeyForm(): "uncompressed" {
    return "uncompressed";
  }

  override getAddress(keyPublic: string, type?: AddressType): string {
    this.refuseAddressType(type);
    const keyBytesForHashing = decodePublicKey(keyPublic, { compressed: false }).slice(1);

    const addressBytes = keccak256(keyBytesForHashing).slice(-20);
    return encodeBase58Check(addSchemeByte(addressBytes, { schemeByte: ADDRESS_PREFIX_BYTE }));
  }

  override validateAddress(address: string): boolean {
    return validateBase58Check(address, {
      bytesVersion: ADDRESS_PREFIX_BYTE,
      prefix: ADDRESS_PREFIX_CHAR,
    });
  }
}

export default Tron;
