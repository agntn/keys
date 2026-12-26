import { multiplyGenerator, secp256k1 as curve } from "@agntn/curves/secp256k1";
import { bytesToNumberBE, numberToBytesBE, randomBytes } from "../bytes.ts";
import type { PointEncoding } from "./public.ts";

/**
 * Check that bytes are a private key.
 * @param key - Any bytes
 * @returns {boolean} True for 32 bytes from 1 to n minus 1
 */
export function isSecretKey(key: Uint8Array): boolean {
  if (key.length !== 32) return false;
  const secret = bytesToNumberBE(key);
  return secret > 0n && secret < curve.n;
}

/**
 * Draw a private key by FIPS 186-5 A.2.1: 48 bytes, so the reduction leaves no useful bias.
 * @returns {Uint8Array} 32 bytes
 */
export function randomSecretKey(): Uint8Array {
  const draw = bytesToNumberBE(randomBytes(48));
  return numberToBytesBE((draw % (curve.n - 1n)) + 1n, 32);
}

/**
 * Multiply G by a private key, in the same steps for any key.
 * @param secret - 32 bytes
 * @param encoding - Output form, compressed by default
 * @returns {Uint8Array} The public key as SEC1 bytes
 * @throws {RangeError} When the secret is out of range
 */
export function publicKeyOf(secret: Uint8Array, encoding: PointEncoding = {}): Uint8Array {
  return Uint8Array.fromHex(multiplyGenerator(secret.toHex(), encoding));
}
