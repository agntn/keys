import type { WIFChain } from "./utils/wif/index.ts";

/**
 * Every tool `keys mcp` lists, in its order. The docs count them from here, so a new tool
 * changes the number on the landing and in the OG image without an edit there.
 */
export const TOOL_NAMES = [
  "keys_electrum_wallet_derive",
  "keys_brainwallet_derive",
  "keys_bip39_seed_derive",
  "keys_secp256k1_public_key_convert",
  "keys_secp256k1_nonce_recover",
  "keys_secp256k1_known_nonce_recover",
  "keys_wif_encode",
  "keys_wif_decode",
  "keys_bip38_inspect",
  "keys_bip38_decrypt",
  "keys_store_decrypt",
  "keys_arweave_address_get",
  "keys_wallet_generate",
  "keys_wallet_derive",
  "keys_hd_wallet_derive",
  "keys_hd_wallet_scan",
  "keys_xpub_wallet_derive",
  "keys_bip32_parent_recover",
  "keys_bip85_derive",
  "keys_bip39_generate",
  "keys_bip39_inspect",
  "keys_bip39_entropy_encode",
  "keys_bip39_indices_lookup",
  "keys_bip39_words_lookup",
  "keys_bip39_word_recover",
  "keys_bip39_words_order",
  "keys_bip39_words_repair",
  "keys_bip39_text_scan",
  "keys_bip39_words_segment",
  "keys_address_get",
  "keys_address_validate",
  "keys_script_address_get",
  "keys_descriptor_derive",
  "keys_solana_program_address_get",
  "keys_solana_token_address_get",
  "keys_message_sign",
  "keys_message_verify",
  "keys_message_recover",
  "keys_bip322_sign",
  "keys_bip322_verify",
  "keys_openpgp_inspect",
  "keys_openpgp_verify",
  "keys_transaction_signatures_extract",
  "keys_transaction_signer_recover",
  "keys_bip44_parse",
  "keys_bip44_generate",
] as const;

export type ToolName = (typeof TOOL_NAMES)[number];

/** Longest passphrase the BIP39 seed tool reads. */
export const MAX_BIP39_SEED_INPUT_LENGTH = 4096;

/** Longest phrase the seed and scan tools read: 768 Korean words of 11 code points, and spaces. */
export const MAX_MNEMONIC_LENGTH = 9216;

/** Maximum passphrase and salt length the brainwallet tool takes, in characters. */
export const MAX_BRAINWALLET_INPUT_LENGTH = 4096;

/** KDF cost ceilings of the tools, the same ones `@agntn/hashes` sets on its own. */
export const KDF_COST_LIMITS = {
  N: 2 ** 20,
  r: 32,
  p: 16,
  iterations: 10_000_000,
  rounds: 10_000_000,
  keyLength: 1024,
} as const;

/** Largest scrypt `N * r` per call, 256 MiB of blocks, enough for brainwallet.io and a geth keystore. */
export const MAX_SCRYPT_BLOCKS = 2 ** 21;

/** Maximum keystore JSON length the keystore tool reads, room for the extra fields ethers writes. */
export const MAX_KEYSTORE_LENGTH = 16_384;

/** Maximum keystore password length, in characters. */
export const MAX_KEYSTORE_PASSWORD_LENGTH = 4096;

/** Longest Arweave key the tool reads: a whole 4096-bit keyfile is about 3.3k characters. */
export const MAX_ARWEAVE_KEY_LENGTH = 8192;

/** Maximum address length the BIP38 tool hashes against a key. */
export const MAX_BIP38_ADDRESS_LENGTH = 128;

/** Maximum BIP38 passphrase length, in characters. */
export const MAX_BIP38_PASSPHRASE_LENGTH = 4096;

/** Maximum length of a Base58Check extended key, which serializes to 111 or 112 characters. */
export const MAX_EXTENDED_KEY_LENGTH = 128;

/** BIP85 applications the tools derive, by the name the tools take. */
export const BIP85_APPLICATIONS = [
  "bip39",
  "wif",
  "xprv",
  "hex",
  "base64",
  "base85",
  "dice",
  "nostr",
  "rsa",
] as const;

/** A synchronous 4096-bit search can stall every other tool for tens of seconds. */
export const BIP85_TOOL_RSA_BITS = [2048, 3072] as const;

/** Most dice rolls one tool call prints. */
export const MAX_BIP85_TOOL_ROLLS = 1024;

/** Maximum WIF length; Decred's two byte prefix makes the longest one 53 characters. */
export const MAX_WIF_LENGTH = 54;

/** Accounts the wallet scan walks by default and at most, from account 0. */
export const SCAN_ACCOUNTS = { default: 3, maximum: 10 } as const;

/** Address indices the wallet scan walks by default and at most; 20 is the BIP44 gap limit. */
export const SCAN_INDICES = { default: 20, maximum: 100 } as const;

/** Longest address the tools take: the bech32 limit Cosmos SDK decodes under, 255 payload bytes. */
export const MAX_ADDRESS_LENGTH = 1023;

/** Maximum EIP-712 typed data JSON length the recover tool hashes, in characters. */
export const MAX_TYPED_DATA_LENGTH = 16_384;

/** Supported BIP39 mnemonic lengths for generation tools. */
export const TOOL_MNEMONIC_WORD_COUNTS: readonly number[] = [12, 15, 18, 21, 24];

/** Every blockchain exposed by the tool surfaces. */
export const TOOL_CHAINS = [
  "bitcoin",
  "bitcoincash",
  "bitcoingold",
  "bitcoinsv",
  "litecoin",
  "dash",
  "decred",
  "dogecoin",
  "pepecoin",
  "zcash",
  "ecash",
  "ethereum",
  "base",
  "solana",
  "stellar",
  "aptos",
  "tron",
  "sui",
  "cardano",
  "xrpl",
  "near",
  "cosmos",
  "polkadot",
  "monero",
  "ton",
] as const;

/** Blockchain name accepted by the tool surfaces. */
export type ToolChain = (typeof TOOL_CHAINS)[number];

/** Every network exposed by the tool surfaces. */
export const TOOL_NETWORKS = ["mainnet", "testnet"] as const;

/** Network name accepted by the tool surfaces. */
export type ToolNetwork = (typeof TOOL_NETWORKS)[number];

/** Every network a chain tool takes: the two above, and stagenet on monero. */
export const CHAIN_NETWORKS = [...TOOL_NETWORKS, "stagenet"] as const;

const BITCOIN_ADDRESS_TYPES = ["legacy", "p2sh", "segwit", "p2wsh", "taproot"] as const;
const CARDANO_ADDRESS_TYPES = ["payment", "stake", "enterprise"] as const;
/** Signature schemes Sui takes as its address type. */
export const SUI_ADDRESS_TYPES = ["ed25519", "secp256k1"] as const;
/** Signature schemes the XRP Ledger takes as its address type, its default first. */
const XRPL_ADDRESS_TYPES = ["secp256k1", "ed25519"] as const;
/** Signature schemes Polkadot takes as its address type, its default first. */
export const POLKADOT_ADDRESS_TYPES = ["sr25519", "ed25519"] as const;
/** Monero writes a key pair as a subaddress under this type, the standard address without one. */
const MONERO_ADDRESS_TYPES = ["subaddress"] as const;
/** TON wallet contracts, its default first, each also in the bounceable form. */
const TON_ADDRESS_TYPES = [
  "v4r2",
  "v5r1",
  "v3r2",
  "v4r2-bounceable",
  "v5r1-bounceable",
  "v3r2-bounceable",
] as const;

/** Every address type exposed by the tool surfaces. */
export const TOOL_ADDRESS_TYPES = [
  ...BITCOIN_ADDRESS_TYPES,
  ...CARDANO_ADDRESS_TYPES,
  ...SUI_ADDRESS_TYPES,
  "sr25519",
  ...MONERO_ADDRESS_TYPES,
  ...TON_ADDRESS_TYPES,
] as const;

/** Address types accepted for each tool chain. */
export const TOOL_ADDRESS_TYPES_BY_CHAIN: Readonly<Record<ToolChain, readonly string[]>> = {
  bitcoin: BITCOIN_ADDRESS_TYPES,
  bitcoincash: ["legacy"],
  bitcoingold: ["legacy", "p2sh", "segwit", "p2wsh"],
  bitcoinsv: ["legacy"],
  litecoin: BITCOIN_ADDRESS_TYPES,
  dash: ["legacy"],
  decred: ["legacy"],
  dogecoin: ["legacy"],
  pepecoin: ["legacy"],
  zcash: ["legacy"],
  ecash: ["legacy"],
  ethereum: [],
  base: [],
  solana: [],
  stellar: [],
  aptos: [],
  tron: [],
  sui: SUI_ADDRESS_TYPES,
  cardano: CARDANO_ADDRESS_TYPES,
  xrpl: XRPL_ADDRESS_TYPES,
  near: [],
  cosmos: [],
  polkadot: POLKADOT_ADDRESS_TYPES,
  monero: MONERO_ADDRESS_TYPES,
  ton: TON_ADDRESS_TYPES,
};

/** Native WIF chains exposed by both agent transports. */
export const TOOL_WIF_CHAINS = [
  "bitcoin",
  "litecoin",
  "dash",
  "decred",
  "dogecoin",
  "pepecoin",
] as const satisfies readonly WIFChain[];

/** Maximum number of words or indices accepted by one BIP39 lookup. */
export const MAX_BIP39_LOOKUP_ITEMS = 100;

/** Most phrases one order, repair or segment call checks against the checksum, about a second. */
export const MAX_BIP39_CHECKSUM_SEARCH = 1_000_000;

/** Longest template, phrase or glued run the order, repair and segment tools take. */
export const MAX_BIP39_PHRASE_LENGTH = 1024;

/** Most phrases one order, repair or segment call lists. */
export const MAX_BIP39_PHRASES_SHOWN = 100;

/** Phrases the order, repair and segment tools list when the caller sets no limit. */
export const DEFAULT_BIP39_PHRASES_SHOWN = 20;

/** Most words outside the list one `keys_bip39_words_repair` call fixes. */
export const MAX_BIP39_REPAIR_WORDS = 2;

/** Most edits `keys_bip39_words_repair` allows between a word and a suggestion. */
export const MAX_BIP39_REPAIR_DISTANCE = 3;

/** Edits `keys_bip39_words_repair` allows when the caller sets no limit. */
export const DEFAULT_BIP39_REPAIR_DISTANCE = 2;

/** Longest text `keys_bip39_text_scan` reads, in characters. */
export const MAX_BIP39_SCAN_LENGTH = 100_000;

/** Most matches one `keys_bip39_text_scan` call lists. */
export const MAX_BIP39_SCAN_MATCHES = 1000;

/** Matches `keys_bip39_text_scan` lists when the caller sets no limit. */
export const DEFAULT_BIP39_SCAN_MATCHES = 100;

/** Most caller texts one inspection hashes against the entropy. */
export const MAX_ENTROPY_PREIMAGES = 100;

/** Longest caller text one inspection hashes, in characters. */
export const MAX_ENTROPY_PREIMAGE_LENGTH = 4096;

/** BIP39 entropy byte lengths accepted by the package. */
export const BIP39_ENTROPY_BYTE_LENGTHS: readonly number[] = [16, 20, 24, 28, 32];

/** JSON Schema pattern for a complete BIP39 entropy value. */
export const BIP39_ENTROPY_SCHEMA_PATTERN = `^(?:${BIP39_ENTROPY_BYTE_LENGTHS.map((bytes) => `[0-9A-Fa-f]{${bytes * 2}}`).join("|")})$`;

/** Most entropy bytes Coleman's lengths spell: 768 words, all 256 bits of SHA-256 as checksum. */
export const MAX_COLEMAN_ENTROPY_BYTES = 1024;

/** JSON Schema pattern for entropy in 4-byte steps; the executor checks what the mode takes. */
export const MNEMONIC_ENTROPY_SCHEMA_PATTERN = `^(?:[0-9A-Fa-f]{8}){1,${MAX_COLEMAN_ENTROPY_BYTES / 4}}$`;

/** JSON Schema pattern for one non-whitespace BIP39 lookup word. */
export const BIP39_WORD_SCHEMA_PATTERN = "^\\S+$";

/** JSON Schema pattern for an absolute derivation path, hardened levels marked with `'` or `h`. */
export const DERIVATION_PATH_SCHEMA_PATTERN = "^m(/[0-9]+['h]?)+$";

/** JSON Schema pattern for an HD wallet path: BIP32, or Substrate junctions and `m` on polkadot. */
export const HD_WALLET_PATH_SCHEMA_PATTERN = "^(?:m(?:/[0-9]+['h]?)*|(?://?[^/]+)+)$";

/** JSON Schema pattern for normal levels below an xpub; hardened ones need the private key. */
export const XPUB_PATH_SCHEMA_PATTERN = "^m(/[0-9]+)+$";

/** JSON Schema pattern for a 32-byte private key, the one size every supported chain signs with. */
export const PRIVATE_KEY_SCHEMA_PATTERN = "^[0-9A-Fa-f]{64}$";

/** JSON Schema pattern for a signing key: 32 bytes, or 64 for a derived sr25519 account. */
export const SIGNING_KEY_SCHEMA_PATTERN = "^(?:[0-9A-Fa-f]{64}){1,2}$";

/** JSON Schema pattern for an XRPL family seed: `s...` for secp256k1, `sEd...` for ed25519. */
export const FAMILY_SEED_SCHEMA_PATTERN = "^s[1-9A-HJ-NP-Za-km-z]{28,30}$";

/** A 64-byte Solana secret, as id.json or base58, pasted with or without whitespace around it. */
const SOLANA_SECRET = "\\s*(?:\\[[0-9,\\s]+\\]|[1-9A-HJ-NP-Za-km-z]{64,88})\\s*";

/** JSON Schema pattern for a 64-byte Solana secret, as id.json or base58. */
export const SOLANA_SECRET_SCHEMA_PATTERN = `^${SOLANA_SECRET}$`;

/** Longest secret `keys_wallet_derive` reads, room for 25 seed words with loose spacing. */
export const MAX_WALLET_SECRET_LENGTH = 1024;

/** JSON Schema pattern for seed words of a chain's own: Monero's 24 or 25, or TON's 24. */
export const SEED_WORDS_SCHEMA_PATTERN = "^\\s*[A-Za-z]+(?:\\s+[A-Za-z]+){23,24}\\s*$";

/** Largest Monero account or address index, a uint32 in wallet2. */
export const MAX_MONERO_SUBADDRESS_INDEX = 0xffffffff;

/** JSON Schema pattern for the 8-byte payment ID of a Monero integrated address. */
export const MONERO_PAYMENT_ID_SCHEMA_PATTERN = "^[0-9A-Fa-f]{16}$";

/**
 * JSON Schema pattern for the secret a wallet is derived from: a private key, a Polkadot sr25519
 * secret, an XRPL family seed, Monero or TON seed words, or a 64-byte Solana secret as the
 * id.json array or base58.
 */
export const WALLET_SECRET_SCHEMA_PATTERN = `^(?:(?:[0-9A-Fa-f]{64}){1,2}|s[1-9A-HJ-NP-Za-km-z]{28,30}|\\s*[A-Za-z]+(?:\\s+[A-Za-z]+){23,24}\\s*|${SOLANA_SECRET})$`;

/**
 * JSON Schema pattern for a 32-byte ed25519 key, XRPL's 33-byte `ED` form of one, or a compressed
 * or uncompressed SEC1 secp256k1 key.
 */
export const PUBLIC_KEY_SCHEMA_PATTERN =
  "^(?:(?:[Ee][Dd])?[0-9A-Fa-f]{64}|0[23][0-9A-Fa-f]{64}|04[0-9A-Fa-f]{128})$";

/**
 * JSON Schema pattern for the key an address or a signature reads, NEAR's `ed25519:` form and
 * Monero's 64-byte spend and view pair too.
 */
export const CHAIN_PUBLIC_KEY_SCHEMA_PATTERN =
  "^(?:(?:[Ee][Dd])?[0-9A-Fa-f]{64}|0[23][0-9A-Fa-f]{64}|04[0-9A-Fa-f]{128}|[0-9A-Fa-f]{128}|ed25519:[1-9A-HJ-NP-Za-km-z]{32,44})$";

/** JSON Schema pattern for a 64-byte `r||s` or ed25519 signature, or 65 bytes with the recovery byte. */
export const SIGNATURE_SCHEMA_PATTERN = "^[0-9A-Fa-f]{128}(?:[0-9A-Fa-f]{2})?$";

/** JSON Schema pattern for a DER secp256k1 signature, the form XRPL signs messages in. */
export const DER_SIGNATURE_SCHEMA_PATTERN = "^30(?:[0-9A-Fa-f]{2}){7,71}$";

/** JSON Schema pattern for Core's base64 signature: 87 characters, then a `=` that copies often drop. */
export const CORE_SIGNATURE_SCHEMA_PATTERN = "^[A-Za-z0-9+/]{87}=?$";

/** JSON Schema pattern for what the recover tool reads: `r||s||v` hex or Core's base64. */
export const RECOVERABLE_SIGNATURE_SCHEMA_PATTERN = "^(?:[0-9A-Fa-f]{130}|[A-Za-z0-9+/]{87}=?)$";

/** JSON Schema pattern for a 32-byte digest as hex without 0x. */
export const DIGEST_SCHEMA_PATTERN = "^[0-9A-Fa-f]{64}$";

/** JSON Schema pattern for a Monero signature: `SigV2` or `SigV1`, then 64 bytes of base58. */
export const MONERO_SIGNATURE_SCHEMA_PATTERN = "^SigV[12][1-9A-HJ-NP-Za-km-z]{88}$";

/** The two Monero keys `keys_message_sign` signs with. */
export const MONERO_SIGNING_KEYS = ["spend", "view"] as const;

/** JSON Schema pattern for what the verify tool reads: hex as above, Core's base64, SigV2. */
export const MESSAGE_SIGNATURE_SCHEMA_PATTERN =
  "^(?:[0-9A-Fa-f]{128}(?:[0-9A-Fa-f]{2})?|30(?:[0-9A-Fa-f]{2}){7,71}|[A-Za-z0-9+/]{87}=?|SigV[12][1-9A-HJ-NP-Za-km-z]{88})$";

/** Address types `keys_bip322_sign` writes for. */
export const BIP322_SIGNING_TYPES = ["legacy", "p2sh", "segwit", "taproot"] as const;

/** Longest BIP322 signature the verify tool reads, room for a full `to_sign` with large pushes. */
export const MAX_BIP322_SIGNATURE_LENGTH = 8192;

/** JSON Schema pattern for a BIP322 signature: an optional `smp`, `ful` or `pof`, then base64. */
export const BIP322_SIGNATURE_SCHEMA_PATTERN = "^(?:smp|ful|pof)?[A-Za-z0-9+/]*={0,2}$";

/** Longest armored key block or signed message the OpenPGP tools read, in characters. */
export const MAX_OPENPGP_LENGTH = 262_144;

/** A full OpenPGP fingerprint as hex, spaces allowed the way GnuPG groups it. */
export const OPENPGP_FINGERPRINT_SCHEMA_PATTERN = "^[0-9A-Fa-f ]+$";

/** Signature schemes `keys_secp256k1_nonce_recover` solves. */
export const NONCE_SIGNATURE_TYPES = ["ecdsa", "schnorr"] as const;

/** JSON Schema pattern for r, s or z: hex without 0x, up to 64 digits. */
export const NONCE_SCALAR_SCHEMA_PATTERN = "^[0-9A-Fa-f]{1,64}$";

/** Longest raw transaction `keys_transaction_signatures_extract` reads, 200 kB as hex. */
export const MAX_TRANSACTION_HEX_LENGTH = 400_000;

/** Longest transaction JSON the signer tool reads: the raw limit plus the field names. */
export const MAX_TRANSACTION_JSON_LENGTH = 420_000;

/** Longest spent output script it reads, 10 kB as hex, the size Core lets a script run at. */
export const MAX_SPENT_SCRIPT_HEX_LENGTH = 20_000;

/** Most spent outputs one call takes, more than the inputs of the largest standard transaction. */
export const MAX_SPENT_OUTPUTS = 3000;

/** Most hex digits all spent scripts of one call take together, as much as the transaction. */
export const MAX_SPENT_SCRIPTS_HEX_LENGTH = 400_000;

/** Highest input index it takes. */
export const MAX_INPUT_INDEX = MAX_SPENT_OUTPUTS - 1;

/** JSON Schema pattern for whole bytes of hex. */
export const HEX_BYTES_SCHEMA_PATTERN = "^(?:[0-9A-Fa-f]{2})*$";

/** JSON Schema pattern for a compressed or uncompressed SEC1 secp256k1 key. */
export const SEC1_PUBLIC_KEY_SCHEMA_PATTERN = "^(?:0[23][0-9A-Fa-f]{64}|04[0-9A-Fa-f]{128})$";

/** Longest script `keys_script_address_get` hashes, 10,000 bytes as hex, the most P2WSH can run. */
export const MAX_SCRIPT_HEX_LENGTH = 20_000;

/** Chains `keys_script_address_get` writes script addresses for, its default first. */
export const SCRIPT_CHAINS = ["bitcoin", "bitcoincash"] as const;

/** Longest descriptor `keys_descriptor_derive` reads, room for 20 xpubs with origins. */
export const MAX_DESCRIPTOR_LENGTH = 16_384;

/** Most addresses one `keys_descriptor_derive` call lists. */
export const MAX_DESCRIPTOR_ADDRESSES = 100;

/** JSON Schema pattern for a Solana address: base58, the length 32 bytes can take. */
export const SOLANA_ADDRESS_SCHEMA_PATTERN = "^[1-9A-HJ-NP-Za-km-z]{32,44}$";

/** JSON Schema pattern for a PDA bump, 0 to 255 in decimal: OMP sends 0 for a number left out. */
export const BUMP_SCHEMA_PATTERN = "^(?:0|[1-9][0-9]?|1[0-9]{2}|2[0-4][0-9]|25[0-5])$";

/** JSON Schema pattern for a u64 in decimal; the executor checks the upper bound. */
export const U64_SCHEMA_PATTERN = "^(?:0|[1-9][0-9]{0,19})$";
