import { hex } from "@agntn/encodings/hex";
import { sha256 } from "@agntn/hashes";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { describe, expect, it } from "vite-plus/test";
import { tweakPublicKey, verifyEcdsaDigest } from "../../src/utils/secp256k1/public.ts";
import { secp256k1TestVectors } from "../fixtures.ts";

const { privateKey, publicKeyCompressed } = secp256k1TestVectors;
const digest = sha256(new TextEncoder().encode("public input"));
const low = secp256k1.Signature.fromBytes(
  secp256k1.sign(digest, hex.decode(privateKey), { prehash: false }),
);
const high = new secp256k1.Signature(low.r, secp256k1.Point.Fn.neg(low.s));
const publicKey = hex.decode(publicKeyCompressed);

describe("secp256k1 public input", () => {
  it("takes high s only when the caller allows it", () => {
    const signature = high.toBytes("compact");
    expect(verifyEcdsaDigest(signature, { digest, publicKey, lowS: false })).toBe(true);
    expect(verifyEcdsaDigest(signature, { digest, publicKey, lowS: true })).toBe(false);
  });

  it("leaves a key as it is under a zero tweak, which BIP341 allows", () => {
    expect(tweakPublicKey(publicKey, { tweak: 0n })).toEqual(publicKey);
    const uncompressed = secp256k1.Point.fromBytes(publicKey).toBytes(false);
    expect(tweakPublicKey(publicKey, { tweak: 0n, compressed: false })).toEqual(uncompressed);
    expect(() => tweakPublicKey(publicKey, { tweak: secp256k1.Point.Fn.ORDER })).toThrow(
      RangeError,
    );
  });
});
