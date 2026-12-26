import { secp256k1 } from "@agntn/curves/secp256k1";
import { taggedHash } from "../address.ts";
import { bytesToNumberBE, concatBytes } from "../bytes.ts";
import { tweakPublicKey } from "../secp256k1/public.ts";

/**
 * Orders two nodes the way BIP341 hashes a branch: the smaller one first.
 * @param left - One node
 * @param right - The other node
 * @returns {boolean} Whether `left` sorts before or equal to `right`
 */
function sortsFirst(left: Uint8Array, right: Uint8Array): boolean {
  for (let index = 0; index < left.length; index++) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return difference < 0;
  }
  return true;
}

/**
 * Hashes two nodes into their BIP341 branch, the smaller one first.
 * @param left - One node
 * @param right - The other node
 * @returns {Uint8Array} The `TapBranch` hash
 */
export function tapBranch(left: Uint8Array, right: Uint8Array): Uint8Array {
  const pair = sortsFirst(left, right) ? [left, right] : [right, left];
  return taggedHash("TapBranch", concatBytes(...pair));
}

/**
 * Tweaks the internal key by the root into the output key, or undefined when the tweak breaks.
 * @param internal - x-only internal key
 * @param root - Merkle root of the script tree, empty for a key path only output
 * @returns {Uint8Array | undefined} The compressed output key
 */
export function tweakedKey(internal: Uint8Array, root: Uint8Array): Uint8Array | undefined {
  const tweak = bytesToNumberBE(taggedHash("TapTweak", concatBytes(internal, root)));
  if (tweak >= secp256k1.n) return undefined;
  try {
    return tweakPublicKey(concatBytes(Uint8Array.of(2), internal), { tweak });
  } catch {
    return undefined;
  }
}
