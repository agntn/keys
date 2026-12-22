import { hex } from "@agntn/encodings/hex";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { describe, expect, it } from "vite-plus/test";
import { readStrictDer, writeDer } from "../../src/utils/secp256k1/public.ts";
import { isSecretKey, signEcdsaDigest } from "../../src/utils/secp256k1/secret.ts";
import { signMessage } from "../../src/utils/signing.ts";
import { secp256k1TestVectors } from "../fixtures.ts";

const { privateKey } = secp256k1TestVectors;
const secret = hex.decode(privateKey);
const order = secp256k1.Point.Fn.ORDER;

/* A number as 32 big endian bytes. */
function bytes(value: bigint): Uint8Array {
  return hex.decode(value.toString(16).padStart(64, "0"));
}

describe("secp256k1 secret keys", () => {
  it("takes 1 to n minus 1 in exactly 32 bytes", () => {
    expect([1n, order - 1n].map((value) => isSecretKey(bytes(value)))).toEqual([true, true]);
    expect([0n, order, order + 1n].map((value) => isSecretKey(bytes(value)))).toEqual([
      false,
      false,
      false,
    ]);
    expect(isSecretKey(bytes(1n).subarray(1))).toBe(false);
    expect(isSecretKey(new Uint8Array([0, ...bytes(1n)]))).toBe(false);
  });

  it.each([0, 1, 31, 32, 33, 64, 100])("signs a %i byte digest as noble does", (length) => {
    const digest = Uint8Array.from({ length }, (_, index) => 255 - index);
    const recovered = secp256k1.sign(digest, secret, { prehash: false, format: "recovered" });
    const { signature, recovery } = signEcdsaDigest(digest, secret);
    expect([recovery, ...signature]).toEqual([...recovered]);
    expect(signMessage(digest, { privateKey, hash: false })).toBe(hex.encode(signature));
  });

  it.each([
    ["one byte", 1n, 0x7fn],
    ["a padded byte", 0x80n, 0xffn],
    ["a zero inside", 0x01_00n, 0x80_00n],
    ["full width", order - 1n, order >> 1n],
  ])("writes DER integers of %s as noble does", (_, r, s) => {
    const signature = new secp256k1.Signature(r, s);
    const der = writeDer(signature.toBytes("compact"));
    expect(der).toEqual(signature.toBytes("der"));
    expect(readStrictDer(der)).toEqual(signature.toBytes("compact"));
  });
});
