import { AbstractBlockchain } from "../blockchain.ts";
import { generateAddress, validateAddress } from "./evm-address.ts";
import { generateKeyPublic as getSecp256k1KeyPublic } from "./secp256k1/keys.ts";
import type { AddressType, KeyOptions } from "../types.ts";

export { generateAddress, toChecksumAddress, validateAddress } from "./evm-address.ts";

/**
 * Shared implementation for EVM-compatible blockchains.
 */
export abstract class AbstractEVMBlockchain extends AbstractBlockchain {
  override readonly curve = "secp256k1";

  override getKeyPublic(keyPrivate: string, options?: KeyOptions): string {
    return getSecp256k1KeyPublic(keyPrivate, options);
  }

  /**
   * EVM addresses take the Keccak-256 of the uncompressed point.
   * @returns {"uncompressed"} The form the address hashes
   */
  protected override get addressKeyForm(): "uncompressed" {
    return "uncompressed";
  }

  override getAddress(keyPublic: string, type?: AddressType): string {
    this.refuseAddressType(type);
    return generateAddress(keyPublic);
  }

  override validateAddress(address: string): boolean {
    return validateAddress(address);
  }
}
