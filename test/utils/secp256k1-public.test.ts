import { hex } from "@agntn/encodings/hex";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { describe, expect, it } from "vite-plus/test";
import { tweakPublicKey } from "../../src/utils/secp256k1/public.ts";
import { secp256k1TestVectors } from "../fixtures.ts";

const publicKey = hex.decode(secp256k1TestVectors.publicKeyCompressed);

describe("secp256k1 public input", () => {
  it("leaves a key as it is under a zero tweak, which BIP341 allows", () => {
    expect(tweakPublicKey(publicKey, { tweak: 0n })).toEqual(publicKey);
    const uncompressed = secp256k1.Point.fromBytes(publicKey).toBytes(false);
    expect(tweakPublicKey(publicKey, { tweak: 0n, compressed: false })).toEqual(uncompressed);
    expect(() => tweakPublicKey(publicKey, { tweak: secp256k1.Point.Fn.ORDER })).toThrow(
      RangeError,
    );
  });
});
