import { BIP44 } from "../utils/bip44/index.ts";
import { AbstractBitcoinP2PKHBlockchain } from "../utils/bitcoin.ts";
import type { Options } from "../types.ts";

/** Pepecoin Core 4fb5a0c, src/chainparams.cpp and src/validation.cpp. */
const NETWORK_PARAMS = {
  mainnet: { bytesVersionP2PKH: 0x38, bytesVersionP2SH: 0x16 },
  testnet: { bytesVersionP2PKH: 0x71, bytesVersionP2SH: 0xc4 },
} as const;

/** Pepecoin wallets write P2PKH but also recognize P2SH. */
export class Pepecoin extends AbstractBitcoinP2PKHBlockchain {
  override readonly name = "pepecoin";
  override readonly bip44 = BIP44.PEPECOIN;
  protected override readonly messagePreamble = "\u0019Pepecoin Signed Message:\n";

  constructor(options?: Options) {
    super(options, { label: "Pepecoin", networks: NETWORK_PARAMS });
  }
}

export default Pepecoin;
