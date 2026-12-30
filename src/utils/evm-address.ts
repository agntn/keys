import { encodeAddress } from "@agntn/chains";
import { keccak256 } from "@agntn/hashes";
import { decodePublicKey } from "./secp256k1/public.ts";

/* EVM addresses apart from the chain classes, so a module that needs only an address skips them. */

/**
 * Only the last 20 bytes of the hash make the address.
 * @param keyPublic - Hex public key in either SEC1 form
 * @returns {string} The EIP-55 address
 */
export function generateAddress(keyPublic: string): string {
  const point = decodePublicKey(keyPublic, { compressed: false });
  return toChecksumAddress(keccak256(point.subarray(1)).subarray(-20).toHex());
}

/**
 * Ethereum and Base share the same EIP-55 spelling.
 * @param payload - 20 bytes of hex without `0x`
 * @returns {string} The checksummed address, `0x` included
 */
export function toChecksumAddress(payload: string): string {
  return encodeAddress("ethereum", { kind: "account", payload });
}

/**
 * Only mixed case makes a checksum claim.
 * @param address - Candidate EVM address
 * @returns {boolean} Whether the format and any checksum hold
 */
export function validateAddress(address: string): boolean {
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) return false;
  const hex = address.slice(2);
  return (
    hex === hex.toLowerCase() || hex === hex.toUpperCase() || toChecksumAddress(hex) === address
  );
}
