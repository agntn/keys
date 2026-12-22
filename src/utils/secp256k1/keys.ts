import { decodeKeyPrivate } from "./decode.ts";
import { publicKeyOf } from "./secret.ts";

type KeyPublicOptions = {
  readonly compressed?: boolean;
};

/**
 * Generates a public key from a private key using secp256k1 elliptic curve
 * Used by Bitcoin, Litecoin, Dogecoin and other similar blockchains
 *
 * @param keyPrivate - The private key as a hex string
 * @param options - Options for public key generation
 * @returns {string} The public key as a hex string
 */
export function generateKeyPublic(keyPrivate: string, options: KeyPublicOptions = {}): string {
  const { compressed = true } = options;
  return publicKeyOf(decodeKeyPrivate(keyPrivate), { compressed }).toHex();
}
