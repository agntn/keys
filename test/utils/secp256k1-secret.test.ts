import { hex } from "@agntn/encodings/hex";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { describe, expect, it } from "vite-plus/test";
import { isSecretKey } from "../../src/utils/secp256k1/secret.ts";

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
});
