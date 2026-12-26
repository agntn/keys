import { AbstractBlockchain } from "../blockchain.ts";
import { generateKeyPublic } from "./ed25519.ts";
import type { Curve, KeyOptions } from "../types.ts";

/** Base for ed25519 chains: 32-byte keys that have one form. */
export abstract class AbstractEd25519Blockchain extends AbstractBlockchain {
  override readonly curve: Curve = "ed25519";

  override getKeyPublic(keyPrivate: string, _options?: KeyOptions): string {
    return generateKeyPublic(keyPrivate);
  }
}
