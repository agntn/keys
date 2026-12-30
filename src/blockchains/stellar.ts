import { create, encodeAddress, InvalidAddressError } from "@agntn/chains";
import { BIP44 } from "../utils/bip44/index.ts";
import { getHardenedPath } from "../utils/bip44/paths.ts";
import { decodeKeyPublic } from "../utils/ed25519.ts";
import { AbstractEd25519Blockchain } from "../utils/ed25519-chains.ts";
import { readPathOptions } from "../utils/options.ts";
import type { AddressType, DerivationPathOptions } from "../types.ts";

/**
 * Stellar blockchain implementation. Addresses are the same on pubnet and testnet, so the
 * network option changes nothing here.
 */
export class Stellar extends AbstractEd25519Blockchain {
  override readonly name = "stellar";
  override readonly bip44 = BIP44.STELLAR;

  /**
   * SEP-0005 puts account `x` at `m/44'/148'/x'` and stops there, so neither a change branch nor
   * an address index has a level to land on.
   * @param options - Account; `change` and `addressIndex` must stay 0
   * @returns {string} The SLIP-10 path
   */
  override getDerivationPath(options?: DerivationPathOptions): string {
    const { account = 0, change = 0, addressIndex = 0 } = readPathOptions(options);
    if (change !== 0 || addressIndex !== 0) {
      throw new RangeError(
        "Stellar paths end at the account, so change and addressIndex must be 0",
      );
    }
    return getHardenedPath(this.bip44, [account]);
  }

  /**
   * Encodes the public key as an account StrKey, the `G` address wallets show.
   * @param keyPublic - The ed25519 public key as hex
   * @param type - Any type throws, Stellar has one address format
   * @returns {string} The 56-character StrKey
   */
  override getAddress(keyPublic: string, type?: AddressType): string {
    this.refuseAddressType(type);
    decodeKeyPublic(keyPublic, "Stellar");
    return encodeAddress(this.name, { kind: "account", strKey: "G", payload: keyPublic });
  }

  /**
   * Accepts account (`G`), muxed account (`M`) and contract (`C`) StrKeys with a valid checksum.
   * Secret seeds (`S`) are not addresses and fail.
   * @param address - The address to check
   * @returns {boolean} Whether the address is a canonical StrKey
   */
  override validateAddress(address: string): boolean {
    try {
      create(this.name).assertAddress(address);
      return true;
    } catch (error) {
      if (error instanceof InvalidAddressError) return false;
      throw error;
    }
  }
}

export default Stellar;
