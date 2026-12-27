import { encodeAddress, type DecodedAddress } from "@agntn/chains";
import { ripemd160, sha256 } from "@agntn/hashes";
import { secp256k1 as curve } from "@agntn/curves/secp256k1";
import { bytesToNumberBE } from "./bytes.ts";
import { encodeBase58Check, validateBase58Check } from "./encoding.ts";
import { decodePublicKey, tweakPublicKey } from "./secp256k1/public.ts";
import { segwit } from "@agntn/encodings/bech32";

/**
 * Create RIPEMD160(SHA256(input)) hash - commonly used in Bitcoin-like blockchains
 * @param data - Input bytes
 * @returns {Uint8Array} Hash160 result
 */
export function hash160(data: Uint8Array): Uint8Array {
  return ripemd160(sha256(data));
}

/**
 * BIP340 tagged hash: SHA-256 over the tag's SHA-256 twice, then the data.
 * @param tag - Tag text, such as `TapTweak`
 * @param data - Bytes to hash
 * @returns {Uint8Array} 32-byte digest
 */
export function taggedHash(tag: string, data: Uint8Array): Uint8Array {
  const tagHash = sha256(new TextEncoder().encode(tag));
  const input = new Uint8Array(tagHash.length * 2 + data.length);
  input.set(tagHash);
  input.set(tagHash, tagHash.length);
  input.set(data, tagHash.length * 2);
  return sha256(input);
}

function generateTaprootProgram(keyPublicBytes: Uint8Array): Uint8Array {
  const internalKey = decodePublicKey(keyPublicBytes.toHex()).slice(1);
  const tweak = bytesToNumberBE(taggedHash("TapTweak", internalKey));

  if (tweak >= curve.n) {
    throw new Error("Invalid Taproot tweak");
  }

  try {
    return tweakPublicKey(Uint8Array.of(0x02, ...internalKey), { tweak }).slice(1);
  } catch {
    throw new Error("Invalid Taproot output point");
  }
}

/**
 * Decodes the SEC1 point first, so bytes that are not a public key never reach a hash.
 * @param keyPublic - The public key as a hex string
 * @param compressedOnly - Demand 33 bytes, the BIP143 rule for version 0 witness programs
 * @returns {Uint8Array} The public key bytes as given
 */
function publicKeyBytes(keyPublic: string, compressedOnly = false): Uint8Array {
  decodePublicKey(keyPublic);
  const bytesKeyPublic = Uint8Array.fromHex(keyPublic);
  if (compressedOnly && bytesKeyPublic.length !== 33) {
    throw new RangeError("SegWit v0 addresses take a compressed public key");
  }
  return bytesKeyPublic;
}

/**
 * Base Bitcoin address options that use version bytes (legacy P2PKH and P2SH)
 */
export type OptionsAddressVersioned = {
  readonly bytesVersion: number;
};

// Use the unified type for both legacy and P2SH addresses
export type OptionsAddressLegacy = OptionsAddressVersioned;
export type OptionsAddressP2SH = OptionsAddressVersioned;

// SegWit (bech32) address options
export type OptionsAddressSegWit = {
  readonly hrp: string; // Human readable part (prefix)
  readonly witnessVersion: number; // Usually 0 for standard P2WPKH, 1 for Taproot
};

/**
 * Options for validating hex addresses
 */
export interface OptionsAddressHex {
  readonly prefix?: string; // Prefix for address (e.g. '0x')
  readonly length?: number; // Expected length without prefix
  readonly caseSensitive?: boolean; // Whether hex is case sensitive
}

/**
 * Create a versioned hash with a version byte
 * @param hash - The hash to version
 * @param bytesVersion - The version byte to use
 * @returns {Uint8Array} Versioned hash with version byte prepended
 * @deprecated Use addSchemeByte instead
 */
export function createVersionedHash(hash: Uint8Array, bytesVersion: number): Uint8Array {
  return addSchemeByte(hash, { schemeByte: bytesVersion });
}

/**
 * Generate Legacy (P2PKH) address for Bitcoin-like blockchains
 * @param keyPublic - The public key as a hex string
 * @param options - Options for address generation with version byte
 * @returns {string} Legacy address
 */
export function generateAddressLegacy(keyPublic: string, options: OptionsAddressLegacy): string {
  const bytesKeyPublic = publicKeyBytes(keyPublic);

  // Hash the public key with hash160 (RIPEMD160(SHA256(pubkey)))
  const hashPubKey = hash160(bytesKeyPublic);

  // Create versioned hash
  const hashVersioned = createVersionedHash(hashPubKey, options.bytesVersion);

  // Encode with Base58Check
  return encodeBase58Check(hashVersioned);
}

/**
 * Validate a Bitcoin-like Legacy (P2PKH) address
 * @param address - The address to validate
 * @param options - Options for address validation with version byte
 * @returns {boolean} Whether the address is valid
 */
export function validateAddressLegacy(address: string, options: OptionsAddressLegacy): boolean {
  // Get expected prefix for this version
  const prefix = options.bytesVersion === 0x00 ? "1" : undefined;

  // Use common validation function
  return validateBase58Check(address, { bytesVersion: options.bytesVersion, prefix });
}

/**
 * Generate P2SH address for Bitcoin-like blockchains
 * @param keyPublic - The public key as a hex string
 * @param options - Options for address generation with version byte
 * @returns {string} P2SH address
 */
export function generateAddressP2SH(keyPublic: string, options: OptionsAddressP2SH): string {
  const bytesKeyPublic = publicKeyBytes(keyPublic, true);

  // Hash the public key with hash160 (RIPEMD160(SHA256(pubkey)))
  const hashPubKey = hash160(bytesKeyPublic);

  // Create redeem script (simplification, real P2SH would be more complex)
  const redeemScript = new Uint8Array(hashPubKey.length + 2);
  redeemScript[0] = 0x00; // OP_0
  redeemScript[1] = 0x14; // 20 bytes length
  redeemScript.set(hashPubKey, 2);

  // Hash the redeem script
  const hashRedeemScript = hash160(redeemScript);

  // Create versioned hash
  const hashVersioned = createVersionedHash(hashRedeemScript, options.bytesVersion);

  // Encode with Base58Check
  return encodeBase58Check(hashVersioned);
}

/**
 * Validate a P2SH address
 * @param address - The address to validate
 * @param options - Options for address validation with version byte
 * @returns {boolean} Whether the address is valid
 */
export function validateAddressP2SH(address: string, options: OptionsAddressP2SH): boolean {
  // Get expected prefix for this version
  const prefix = options.bytesVersion === 0x05 ? "3" : undefined;

  // Use common validation function
  return validateBase58Check(address, { bytesVersion: options.bytesVersion, prefix });
}

function segwitMainnet(hrp: string): string | undefined {
  if (hrp === "bc") return "bitcoin";
  if (hrp === "ltc") return "litecoin";
  if (hrp === "btg") return "bitcoingold";
  return undefined;
}

function witnessProgram(version: number, program: Uint8Array): DecodedAddress | undefined {
  const { length } = program;
  if (version === 0) {
    if (length === 20) return { kind: "p2wpkh", payload: program.toHex() };
    if (length === 32) return { kind: "p2wsh", payload: program.toHex() };
    return undefined;
  }
  if (version !== 1 || length < 2 || length > 40) return undefined;
  const payload = program.toHex();
  if (length === 32) return { kind: "p2tr", payload };
  if (payload === "4e73") return { kind: "p2a", payload };
  return { kind: "witness", version, payload };
}

/**
 * Leave custom prefixes, future versions and length errors to the original codec.
 * @param program - Witness program, without the version
 * @param options - Network prefix and witness version
 * @returns {string} The Bech32 or Bech32m address
 */
export function encodeWitnessProgram(program: Uint8Array, options: OptionsAddressSegWit): string {
  const { hrp, witnessVersion: version } = options;
  const chain = segwitMainnet(hrp);
  if (chain) {
    const address = witnessProgram(version, program);
    if (address) return encodeAddress(chain, address);
  }
  return segwit.encode(hrp, version, program);
}

/**
 * Generate SegWit (bech32 or bech32m) address for Bitcoin-like blockchains
 * @param keyPublic - The public key as a hex string
 * @param options - Options for SegWit address generation, and the type of a v0 address
 *   ('p2wpkh' by default, or 'p2wsh')
 * @returns {string} SegWit address (bech32 or bech32m format, depending on witness version)
 */
export function generateAddressSegWit(
  keyPublic: string,
  options: OptionsAddressSegWit & { readonly type?: "p2wpkh" | "p2wsh" },
): string {
  const { type = "p2wpkh" } = options;
  const bytesKeyPublic = publicKeyBytes(keyPublic, options.witnessVersion === 0);

  let programBytes: Uint8Array;

  if (options.witnessVersion === 1) {
    programBytes = generateTaprootProgram(bytesKeyPublic);
  } else if (type === "p2wsh") {
    // For P2WSH, we hash the script (in this case, a simple pubkey script)
    const script = new Uint8Array(bytesKeyPublic.length + 2);
    script[0] = 0x21; // Length of pubkey (33 bytes)
    script.set(bytesKeyPublic, 1);
    script[script.length - 1] = 0xac; // OP_CHECKSIG

    programBytes = sha256(script);
  } else {
    // For P2WPKH, use hash160
    programBytes = hash160(bytesKeyPublic);
  }

  return encodeWitnessProgram(programBytes, options);
}

/**
 * Check the witness program length: 20 (P2WPKH) or 32 (P2WSH) bytes for v0,
 * 32 bytes (x-only pubkey) for v1 Taproot, unrestricted for future versions
 * @param data - The decoded witness program bytes
 * @param witnessVersion - The witness version the program was decoded for
 * @returns {boolean} Whether the program length is valid
 */
function hasValidWitnessProgramLength(data: Uint8Array, witnessVersion: number): boolean {
  if (witnessVersion === 0) {
    return data.length === 20 || data.length === 32;
  }
  if (witnessVersion === 1) {
    return data.length === 32;
  }

  return true;
}

/**
 * Validate a Bitcoin-like SegWit (bech32 or bech32m) address
 * @param address - The address to validate
 * @param options - Options for SegWit address validation
 * @returns {boolean} Whether the address is valid
 */
export function validateAddressSegWit(address: string, options: OptionsAddressSegWit): boolean {
  try {
    const { prefix, version, program } = segwit.decode(address);
    return (
      prefix === options.hrp &&
      version === options.witnessVersion &&
      hasValidWitnessProgramLength(program, version)
    );
  } catch {
    // If decoding fails, the address is invalid
    return false;
  }
}

/**
 * Validate a hex address with common format like 0x-prefixed addresses
 * Used by Ethereum, Sui, Aptos and others
 *
 * @param address - Address to validate
 * @param options - Validation options
 * @returns {boolean} Whether the address is valid
 */
export function validateAddressHex(address: string, options: OptionsAddressHex = {}): boolean {
  // Set defaults
  const prefix = options.prefix || "0x";
  const expectedLength = options.length ?? 40;
  const caseSensitive = options.caseSensitive ?? false;

  // Check prefix
  if (!address.startsWith(prefix)) {
    return false;
  }

  // Remove prefix and check length
  const addressWithoutPrefix = address.slice(prefix.length);
  if (addressWithoutPrefix.length !== expectedLength) {
    return false;
  }

  // Create regex pattern based on case sensitivity
  const pattern = caseSensitive
    ? new RegExp(`^[0-9a-f]{${expectedLength}}$`)
    : new RegExp(`^[0-9a-fA-F]{${expectedLength}}$`);

  // Check if it's valid hex
  return pattern.test(addressWithoutPrefix);
}

/**
 * Create a standard prefixed hash address
 * Used by Ethereum, Sui, Aptos and others
 *
 * @param hash - Hash bytes to use as address
 * @param prefix - Prefix to add (default: '0x')
 * @returns {string} Prefixed hex address
 */
export function createPrefixedAddress(hash: Uint8Array, prefix: string = "0x"): string {
  return prefix + hash.toHex();
}

/**
 * Helper function to create a byte array with scheme/flag byte and data
 * Used by many blockchains like Sui, Aptos
 *
 * @param data - The main data bytes
 * @param options - The scheme or flag byte, and whether to prepend it (the default) or append it
 * @returns {Uint8Array} Combined byte array
 */
export function addSchemeByte(
  data: Uint8Array,
  options: { readonly schemeByte: number; readonly prepend?: boolean },
): Uint8Array {
  const { schemeByte, prepend = true } = options;
  // Create new array with extra byte
  const result = new Uint8Array(data.length + 1);

  if (prepend) {
    // Scheme byte at the beginning
    result[0] = schemeByte;
    result.set(data, 1);
  } else {
    // Scheme byte at the end
    result.set(data);
    result[data.length] = schemeByte;
  }

  return result;
}
