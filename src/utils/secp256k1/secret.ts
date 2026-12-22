import { sign as signBip340 } from "@agntn/curves/bip340";
import { multiplyGenerator, secp256k1 as curve, sign } from "@agntn/curves/secp256k1";
import { bytesToNumberBE, numberToBytesBE, randomBytes } from "../bytes.ts";
import { type PointEncoding, digestHex } from "./public.ts";

/** An ECDSA signature with low s, and the id that recovers its key. */
interface RecoverableSignature {
  /** 64 bytes, r then s. */
  readonly signature: Uint8Array;
  /** 0 to 3, as Core and Ethereum carry it. */
  readonly recovery: number;
}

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

/**
 * Sign a digest that's already hashed, with k from RFC 6979.
 * @param digest - The digest, read up to 32 bytes
 * @param secret - 32 bytes
 * @returns {RecoverableSignature} The signature and its recovery id
 * @throws {RangeError} When the secret is out of range
 */
export function signEcdsaDigest(digest: Uint8Array, secret: Uint8Array): RecoverableSignature {
  const { signature, recovery } = sign(secret.toHex(), { digest: digestHex(digest) });
  return { signature: Uint8Array.fromHex(signature), recovery };
}

/**
 * Sign by BIP340 with fresh randomness.
 * @param message - Any bytes, a sighash for Taproot
 * @param secret - 32 bytes
 * @returns {Uint8Array} 64 bytes, x of R then s
 * @throws {RangeError} When the secret is out of range
 */
export function signSchnorr(message: Uint8Array, secret: Uint8Array): Uint8Array {
  return Uint8Array.fromHex(signBip340(secret.toHex(), { message: message.toHex() }));
}
