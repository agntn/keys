import { mod } from "@agntn/curves";
import {
  addPoints,
  ed25519 as curve,
  isIdentity,
  isTorsionFree,
  isValidPoint,
  multiplyGenerator,
  multiplyPoint,
  reduceScalar as reduceHex,
} from "@agntn/curves/ed25519";
import { base58 } from "@agntn/encodings/base58";
import { keccak256 } from "@agntn/hashes";
import { AbstractBlockchain } from "../blockchain.ts";
import { BIP44 } from "../utils/bip44/index.ts";
import {
  bytesToNumberLE,
  concatBytes,
  equalBytes,
  numberToBytesBE,
  randomBytes,
} from "../utils/bytes.ts";
import { decodeMoneroSeed } from "../utils/monero-seed.ts";
import type { AddressType, Curve, KeyOptions, Options, Wallet, WalletOptions } from "../types.ts";

/** Network bytes of the three address kinds, one set per network Monero runs. */
interface AddressPrefixes {
  readonly standard: number;
  readonly integrated: number;
  readonly subaddress: number;
}

const ADDRESS_PREFIXES: Readonly<Record<string, AddressPrefixes>> = {
  mainnet: { standard: 18, integrated: 19, subaddress: 42 },
  testnet: { standard: 53, integrated: 54, subaddress: 63 },
  stagenet: { standard: 24, integrated: 25, subaddress: 36 },
};

/** The largest multiple of l that fits in 32 bytes; draws at or above it would bias the key. */
const DRAW_LIMIT = 15n * curve.l;

/** Bytes of the keccak256 checksum at the end of an address. */
const CHECKSUM_BYTES = 4;

/** Bytes of a standard address or a subaddress: network byte, spend key, view key and checksum. */
const ADDRESS_BYTES = 1 + 32 + 32 + CHECKSUM_BYTES;

/** Bytes of the payment ID an integrated address carries after both keys. */
const PAYMENT_ID_BYTES = 8;

/** Bytes of an integrated address: a standard one with the payment ID before the checksum. */
const INTEGRATED_ADDRESS_BYTES = ADDRESS_BYTES + PAYMENT_ID_BYTES;

/** The largest account or address index, since wallet2 keeps both as uint32. */
const MAX_SUBADDRESS_INDEX = 0xffffffff;

/** Domain tag wallet2 hashes in front of the view key for every subaddress. */
const SUBADDRESS_TAG = new TextEncoder().encode("SubAddr\0");

/** Monero's base58: every eight bytes as eleven characters, whatever their value. */
const BLOCKS = { blocks: true } as const;

/**
 * Reduces 32 little-endian bytes mod l, as Monero's `sc_reduce32` does before a key is used.
 * @param bytes - 32 bytes read as a little-endian number
 * @returns {bigint} The scalar
 */
function reduceScalar(bytes: Uint8Array): bigint {
  return reduceHex(bytes.toHex());
}

/**
 * Writes a scalar the way Monero stores keys.
 * @param scalar - From 0 to l minus 1
 * @returns {Uint8Array} 32 little-endian bytes
 */
function scalarBytes(scalar: bigint): Uint8Array {
  return numberToBytesBE(scalar, 32).toReversed();
}

/**
 * Draws a scalar like Monero's `random32_unbiased`: below 15l, reduced mod l, never zero.
 * @returns {bigint} The scalar
 */
function randomScalar(): bigint {
  for (;;) {
    const draw = bytesToNumberLE(randomBytes(32));
    const scalar = mod(draw, curve.l);
    if (draw < DRAW_LIMIT && scalar !== 0n) return scalar;
  }
}

/**
 * Reads a private key, reduced to the spend key Monero would keep for those bytes.
 * @param keyPrivate - 32 bytes as hex
 * @returns {bigint} The private spend key
 * @throws {RangeError} When the key is not 32 bytes or reduces to zero
 */
function spendScalar(keyPrivate: string): bigint {
  const bytes = Uint8Array.fromHex(keyPrivate);
  if (bytes.length !== 32) throw new RangeError("Monero private key must be 32 bytes");
  const scalar = reduceScalar(bytes);
  if (scalar === 0n) throw new RangeError("Monero private key reduces to zero mod l");
  return scalar;
}

/**
 * The private view key a deterministic wallet derives: keccak256 of the spend key, mod l.
 * @param spend - The private spend key
 * @returns {bigint} The private view key
 */
function viewScalar(spend: bigint): bigint {
  return reduceScalar(keccak256(scalarBytes(spend)));
}

/**
 * Monero's `check_address` on one key: a point, not the identity, in the main subgroup.
 * @param key - 32 bytes of a public key
 * @returns {boolean} Whether a Monero wallet would pay to it
 */
function isAddressKey(key: Uint8Array): boolean {
  const point = key.toHex();
  return isValidPoint(point) && !isIdentity(point) && isTorsionFree(point);
}

/**
 * Splits the 64-byte public key into its spend and view halves, both checked like `check_address`.
 * @param keyPublic - Public spend key then public view key, as hex
 * @returns {readonly [Uint8Array, Uint8Array]} The spend and view keys
 * @throws {RangeError} When the key is not 64 bytes or either half is no key Monero pays to
 */
function splitKeyPublic(keyPublic: string): readonly [Uint8Array, Uint8Array] {
  const bytes = Uint8Array.fromHex(keyPublic);
  if (bytes.length !== 64) {
    throw new RangeError("Monero public key must be 64 bytes: the spend key, then the view key");
  }
  const spend = bytes.slice(0, 32);
  const view = bytes.slice(32);
  if (!isAddressKey(spend) || !isAddressKey(view)) {
    throw new RangeError(
      "Monero public keys must be ed25519 points in the main subgroup, not identity",
    );
  }
  return [spend, view];
}

/**
 * Reads a private view key that belongs to the public view key it is given with.
 * @param viewKey - The private view key, 32 bytes of hex, reduced mod l like every wallet keeps it
 * @param publicView - The public view key from the same wallet
 * @returns {Uint8Array} The view key bytes, the exact ones wallet2 hashes for a subaddress
 * @throws {RangeError} When the key is not a reduced scalar or not the one behind `publicView`
 */
function viewKeyBytes(viewKey: string, publicView: ArrayLike<number>): Uint8Array {
  const bytes = Uint8Array.fromHex(viewKey);
  if (bytes.length !== 32) throw new RangeError("Monero view key must be 32 bytes");
  const scalar = bytesToNumberLE(bytes);
  if (scalar === 0n || scalar >= curve.l) {
    throw new RangeError("Monero view key must be a nonzero scalar below l, as wallets keep it");
  }
  if (multiplyGenerator(scalar) !== Uint8Array.from(publicView).toHex()) {
    throw new RangeError("Monero view key does not belong to the public view key it came with");
  }
  return bytes;
}

/**
 * Writes an account or address index as the four little-endian bytes wallet2 hashes.
 * @param value - The index
 * @param name - What the index is, for the error
 * @returns {Uint8Array} Four bytes
 * @throws {RangeError} When the index is not an integer from 0 to 2^32 - 1
 */
function indexBytes(value: number, name: string): Uint8Array {
  if (!Number.isInteger(value) || value < 0 || value > MAX_SUBADDRESS_INDEX) {
    throw new RangeError(`Monero ${name} must be an integer from 0 to ${MAX_SUBADDRESS_INDEX}`);
  }
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, true);
  return bytes;
}

/** Where a subaddress sits: account 0, index 0 is the wallet's standard address. */
export interface SubaddressIndex {
  /** The account, the major index. */
  readonly account: number;
  /** The address within the account, the minor index. */
  readonly index: number;
}

/** A subaddress and the private view key that finds it. */
export interface SubaddressOptions extends SubaddressIndex {
  /** The wallet's private view key, 32 bytes of hex. */
  readonly viewKey: string;
}

/**
 * wallet2's `get_subaddress_secret_key`: keccak256 of the tag, the view key and both indices.
 * @param viewKey - The wallet's private view key, 32 little-endian bytes
 * @param at - The account and the address index
 * @returns {bigint} The scalar `m` the subaddress adds to the spend key
 * @throws {RangeError} When an index falls outside 0 to 2^32 - 1
 */
function subaddressScalar(viewKey: Uint8Array, at: SubaddressIndex): bigint {
  const indices = concatBytes(
    indexBytes(at.account, "account"),
    indexBytes(at.index, "address index"),
  );
  return reduceScalar(keccak256(concatBytes(SUBADDRESS_TAG, viewKey, indices)));
}

/**
 * Appends four bytes of keccak256 and writes the result in Monero's block base58.
 * @param body - Network byte and everything the address carries before its checksum
 * @returns {string} The address
 */
function encodeAddress(body: ArrayLike<number>): string {
  const bytes = Uint8Array.from(body);
  return base58.encode(concatBytes(bytes, keccak256(bytes).subarray(0, CHECKSUM_BYTES)), BLOCKS);
}

/**
 * Refuses an address type for a whole wallet, whose own address is always the standard one.
 * @param type - The type the caller asked for
 * @throws {RangeError} When any type is given
 */
function refuseWalletAddressType(type: AddressType | undefined): void {
  if (type === undefined) return;
  throw new RangeError(
    `A Monero wallet writes its standard address, not ${JSON.stringify(type)}; pick a subaddress by its account and index instead`,
  );
}

/** Monero standard, sub and integrated addresses; the private key is the spend key alone. */
export class Monero extends AbstractBlockchain {
  override readonly name = "monero";
  override readonly curve: Curve = "ed25519";
  override readonly bip44 = BIP44.MONERO;
  /** Network byte every standard address of this instance starts with. */
  readonly addressPrefix: number;
  /** Network byte of a subaddress on this network. */
  readonly subaddressPrefix: number;
  /** Network byte of an integrated address on this network. */
  readonly integratedAddressPrefix: number;

  constructor(options?: Options) {
    super(options);
    const prefixes = Object.hasOwn(ADDRESS_PREFIXES, this.network)
      ? ADDRESS_PREFIXES[this.network]
      : undefined;
    if (prefixes === undefined) {
      throw new RangeError(
        `Monero networks are mainnet, testnet and stagenet, not ${JSON.stringify(this.network)}`,
      );
    }
    this.addressPrefix = prefixes.standard;
    this.subaddressPrefix = prefixes.subaddress;
    this.integratedAddressPrefix = prefixes.integrated;
  }

  /**
   * Draws a spend key like Monero's `random32_unbiased`: below 15l, reduced mod l, never zero.
   * @returns {string} The private spend key as hex
   */
  override generateKeyPrivate(): string {
    return scalarBytes(randomScalar()).toHex();
  }

  /**
   * Both public keys of the wallet behind a spend key: spend key times G, then the view key's.
   * @param keyPrivate - The private spend key as hex, reduced mod l when it is not already
   * @param _options - Unused, Monero keys have one form
   * @returns {string} 64 bytes of hex, the public spend key and then the public view key
   */
  override getKeyPublic(keyPrivate: string, _options?: KeyOptions): string {
    const spend = spendScalar(keyPrivate);
    return multiplyGenerator(spend) + multiplyGenerator(viewScalar(spend));
  }

  /**
   * The private view key of the wallet behind a spend key, which a view only wallet needs.
   * @param keyPrivate - The private spend key as hex
   * @returns {string} The private view key as hex
   */
  getViewKey(keyPrivate: string): string {
    return scalarBytes(viewScalar(spendScalar(keyPrivate))).toHex();
  }

  /**
   * Writes the wallet with the spend key reduced, the key a Monero wallet would show for it.
   * @param keyPrivate - The private spend key as hex
   * @param options - Key options; any address type throws, the wallet writes its standard address
   * @returns {Wallet} The wallet with its standard address
   */
  override deriveWallet(keyPrivate: string, options: WalletOptions = {}): Wallet {
    const { addressType, ...keyOptions } = options;
    refuseWalletAddressType(addressType);
    const spend = scalarBytes(spendScalar(keyPrivate)).toHex();
    return super.deriveWallet(spend, keyOptions);
  }

  /**
   * Draws a new wallet and writes its standard address.
   * @param options - Key options; any address type throws, the wallet writes its standard address
   * @returns {Wallet} The new wallet
   */
  override generateWallet(options: WalletOptions = {}): Wallet {
    const { addressType, ...keyOptions } = options;
    refuseWalletAddressType(addressType);
    return super.generateWallet(keyOptions);
  }

  /**
   * Restores a wallet from its seed words, as monero-wallet-cli `--restore-deterministic-wallet`.
   * @param seed - 25 English seed words, or the 24 without the checksum word
   * @param options - Key options; any address type throws, the wallet writes its standard address
   * @returns {Wallet} The wallet of the seed, the reduced spend key as its private key
   */
  override deriveSeedWallet(seed: string, options?: WalletOptions): Wallet {
    return this.deriveWallet(decodeMoneroSeed(seed).toHex(), options);
  }

  /**
   * Monero wallets restore from their own seed words, so there is no BIP44 path to build.
   * @returns {string} Never returns
   * @throws {RangeError} Always, naming what to use instead
   */
  override getDerivationPath(): string {
    throw new RangeError("Monero wallets restore from their 25-word seed, not a BIP44 path");
  }

  /**
   * BIP39 words make no Monero wallet any of the official ones would restore.
   * @returns {Wallet} Never returns
   * @throws {Error} Always, pointing at the seed words instead
   */
  override deriveHDWallet(): Wallet {
    throw new Error(
      "Monero does not derive from BIP39 words; restore the wallet from its 25-word seed instead",
    );
  }

  /**
   * Writes the address of a key pair: network byte, both public keys and four bytes of keccak256.
   * @param keyPublic - The public spend key then the public view key, 64 bytes of hex
   * @param type - `subaddress` for the pair of a subaddress, as `getSubaddressKeyPublic` gives it;
   * left out for the standard address
   * @returns {string} The 95-character address
   * @throws {RangeError} When the type is neither left out nor `subaddress`
   */
  override getAddress(keyPublic: string, type?: AddressType): string {
    if (type !== undefined && type !== "subaddress") {
      throw new RangeError(
        `Monero writes standard addresses and subaddresses, not ${JSON.stringify(type)}; an integrated address comes from getIntegratedAddress`,
      );
    }
    const prefix = type === undefined ? this.addressPrefix : this.subaddressPrefix;
    const [spend, view] = splitKeyPublic(keyPublic);
    return encodeAddress(concatBytes(Uint8Array.of(prefix), spend, view));
  }

  /**
   * Both public keys of a subaddress as wallet2 derives them; a view key is the only secret needed.
   * @param keyPublic - The wallet's public spend key then public view key, 64 bytes of hex
   * @param options - The wallet's private view key as 32 bytes of hex, the account (the major
   * index) and the address within it (the minor index)
   * @returns {string} 64 bytes of hex; account 0, index 0 is the wallet's own pair
   * @throws {RangeError} When a key is malformed, the view key is not the wallet's, or an index
   * falls outside 0 to 2^32 - 1
   */
  getSubaddressKeyPublic(keyPublic: string, options: SubaddressOptions): string {
    const { viewKey, ...at } = options;
    const [spend, view] = splitKeyPublic(keyPublic);
    const secret = viewKeyBytes(viewKey, view);
    const m = subaddressScalar(secret, at);
    if (at.account === 0 && at.index === 0) return concatBytes(spend, view).toHex();
    const subSpend = addPoints(spend.toHex(), multiplyGenerator(m));
    return subSpend + multiplyPoint(subSpend, bytesToNumberLE(secret));
  }

  /**
   * The address monero-wallet-cli lists at an account and index, the standard one at 0/0.
   * @param keyPublic - The wallet's public spend key then public view key, 64 bytes of hex
   * @param options - The wallet's private view key as 32 bytes of hex, the account (the major
   * index) and the address within it (the minor index)
   * @returns {string} The 95-character address
   * @throws {RangeError} Like `getSubaddressKeyPublic`
   */
  getSubaddress(keyPublic: string, options: SubaddressOptions): string {
    const pair = this.getSubaddressKeyPublic(keyPublic, options);
    const standard = options.account === 0 && options.index === 0;
    return this.getAddress(pair, standard ? undefined : "subaddress");
  }

  /**
   * The standard address with an 8-byte payment ID inside, as `integrated_address` writes it.
   * @param keyPublic - The wallet's public spend key then public view key, 64 bytes of hex
   * @param paymentId - The payment ID, 8 bytes of hex
   * @returns {string} The 106-character address
   * @throws {RangeError} When a key is malformed or the payment ID is not 8 bytes
   */
  getIntegratedAddress(keyPublic: string, paymentId: string): string {
    const [spend, view] = splitKeyPublic(keyPublic);
    const id = /^[0-9a-f]{16}$/iu.test(paymentId) ? Uint8Array.fromHex(paymentId) : undefined;
    if (id === undefined) throw new RangeError("Monero payment ID must be 8 bytes of hex");
    return encodeAddress(concatBytes(Uint8Array.of(this.integratedAddressPrefix), spend, view, id));
  }

  /**
   * Checks any of the three kinds on this network like `check_address`: checksum and both keys.
   * @param address - The address to check
   * @returns {boolean} Whether a wallet on this network would pay to it
   */
  override validateAddress(address: string): boolean {
    let bytes: Uint8Array;
    try {
      bytes = base58.decode(address, BLOCKS);
    } catch {
      return false;
    }
    if (!this.hasAddressLayout(bytes)) return false;
    const body = bytes.subarray(0, bytes.length - CHECKSUM_BYTES);
    if (!equalBytes(keccak256(body).subarray(0, CHECKSUM_BYTES), bytes.subarray(body.length))) {
      return false;
    }
    try {
      splitKeyPublic(body.subarray(1, ADDRESS_BYTES - CHECKSUM_BYTES).toHex());
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Whether the network byte and the length agree on one of the three kinds of this network.
   * @param bytes - The decoded address
   * @returns {boolean} Whether the layout is one a wallet here writes
   */
  private hasAddressLayout(bytes: ArrayLike<number>): boolean {
    const prefix = bytes[0];
    if (bytes.length === INTEGRATED_ADDRESS_BYTES) return prefix === this.integratedAddressPrefix;
    if (bytes.length !== ADDRESS_BYTES) return false;
    return prefix === this.addressPrefix || prefix === this.subaddressPrefix;
  }
}

export default Monero;
