import { addPoints, convertPoint, multiplyGenerator } from "@agntn/curves/secp256k1";

/** The one refusal for a public key that isn't a SEC1 point, shared with `convertPublicKey`. */
export const INVALID_PUBLIC_KEY = "Invalid SEC1 secp256k1 public key";

/** SEC1 output form; the point stays the same. */
export interface PointEncoding {
  readonly compressed?: boolean;
}

/**
 * Decode a SEC1 public key under one error.
 * @param keyPublic - SEC1 hex, compressed or not
 * @param encoding - Output form, compressed by default
 * @returns {Uint8Array} The same point as SEC1 bytes
 * @throws {Error} When the key is no SEC1 point
 */
export function decodePublicKey(keyPublic: string, encoding: PointEncoding = {}): Uint8Array {
  try {
    return Uint8Array.fromHex(convertPoint(keyPublic, encoding));
  } catch {
    throw new Error(INVALID_PUBLIC_KEY);
  }
}

/**
 * Add tweak times G to a key, as Taproot and old Electrum do. Zero leaves it be, as BIP341 allows.
 * @param publicKey - SEC1 bytes
 * @param options - Tweak from 0 to n minus 1, and the output form
 * @returns {Uint8Array} The tweaked key, compressed by default
 * @throws {RangeError} When the tweak is out of range or the sum is infinity
 */
export function tweakPublicKey(
  publicKey: Uint8Array,
  options: PointEncoding & { readonly tweak: bigint },
): Uint8Array {
  const { tweak, compressed } = options;
  const key = publicKey.toHex();
  if (tweak === 0n) return Uint8Array.fromHex(convertPoint(key, { compressed }));
  return Uint8Array.fromHex(addPoints(key, multiplyGenerator(tweak), { compressed }));
}
