import { Type, type TString } from "@agntn/tools";
import { GPG_ROLES } from "./utils/bip85/roles.ts";
import {
  MAX_TRANSACTION_JSON_LENGTH,
  TOOL_ADDRESS_TYPES,
  SCRIPT_CHAINS,
  SUI_ADDRESS_TYPES,
  MONERO_SIGNING_KEYS,
  MAX_BIP39_LOOKUP_ITEMS,
  MAX_BIP39_PHRASES_SHOWN,
  MAX_BIP39_PHRASE_LENGTH,
  MAX_BIP39_CHECKSUM_SEARCH,
  DEFAULT_BIP39_PHRASES_SHOWN,
  MAX_BIP39_REPAIR_DISTANCE,
  MAX_BIP39_SCAN_LENGTH,
  MAX_BIP39_SCAN_MATCHES,
  DEFAULT_BIP39_SCAN_MATCHES,
  DEFAULT_BIP39_REPAIR_DISTANCE,
  MAX_ENTROPY_PREIMAGES,
  MAX_ENTROPY_PREIMAGE_LENGTH,
  MNEMONIC_ENTROPY_SCHEMA_PATTERN,
  BIP39_WORD_SCHEMA_PATTERN,
  DERIVATION_PATH_SCHEMA_PATTERN,
  HD_WALLET_PATH_SCHEMA_PATTERN,
  XPUB_PATH_SCHEMA_PATTERN,
  PRIVATE_KEY_SCHEMA_PATTERN,
  SIGNING_KEY_SCHEMA_PATTERN,
  POLKADOT_ADDRESS_TYPES,
  WALLET_SECRET_SCHEMA_PATTERN,
  PUBLIC_KEY_SCHEMA_PATTERN,
  CHAIN_PUBLIC_KEY_SCHEMA_PATTERN,
  RECOVERABLE_SIGNATURE_SCHEMA_PATTERN,
  DIGEST_SCHEMA_PATTERN,
  MESSAGE_SIGNATURE_SCHEMA_PATTERN,
  TOOL_WIF_CHAINS,
  TOOL_NETWORKS,
  CHAIN_NETWORKS,
  MAX_WALLET_SECRET_LENGTH,
  MAX_MONERO_SUBADDRESS_INDEX,
  MONERO_PAYMENT_ID_SCHEMA_PATTERN,
  TOOL_MNEMONIC_WORD_COUNTS,
  MAX_BIP39_SEED_INPUT_LENGTH,
  MAX_MNEMONIC_LENGTH,
  MAX_BIP38_ADDRESS_LENGTH,
  MAX_BIP38_PASSPHRASE_LENGTH,
  MAX_EXTENDED_KEY_LENGTH,
  BIP85_APPLICATIONS,
  BIP85_TOOL_RSA_BITS,
  MAX_BIP85_TOOL_ROLLS,
  MAX_KEYSTORE_LENGTH,
  MAX_ARWEAVE_KEY_LENGTH,
  MAX_OPENPGP_LENGTH,
  OPENPGP_FINGERPRINT_SCHEMA_PATTERN,
  MAX_KEYSTORE_PASSWORD_LENGTH,
  MAX_ADDRESS_LENGTH,
  SCAN_ACCOUNTS,
  SCAN_INDICES,
  MAX_TYPED_DATA_LENGTH,
  MAX_BRAINWALLET_INPUT_LENGTH,
  MAX_SCRYPT_BLOCKS,
  KDF_COST_LIMITS,
  BIP322_SIGNING_TYPES,
  BIP322_SIGNATURE_SCHEMA_PATTERN,
  MAX_BIP322_SIGNATURE_LENGTH,
  HEX_BYTES_SCHEMA_PATTERN,
  MAX_INPUT_INDEX,
  MAX_SPENT_OUTPUTS,
  MAX_SPENT_SCRIPT_HEX_LENGTH,
  MAX_SPENT_SCRIPTS_HEX_LENGTH,
  MAX_TRANSACTION_HEX_LENGTH,
  NONCE_SCALAR_SCHEMA_PATTERN,
  NONCE_SIGNATURE_TYPES,
  MAX_DESCRIPTOR_ADDRESSES,
  MAX_DESCRIPTOR_LENGTH,
  MAX_SCRIPT_HEX_LENGTH,
  SEC1_PUBLIC_KEY_SCHEMA_PATTERN,
  SOLANA_ADDRESS_SCHEMA_PATTERN,
  BUMP_SCHEMA_PATTERN,
  U64_SCHEMA_PATTERN,
} from "./tool-parameters.ts";
import { MAX_MULTISIG_KEYS } from "./utils/script/limits.ts";
import { MAX_PROGRAM_SEED_LENGTH, MAX_PROGRAM_SEEDS } from "./utils/solana-limits.ts";
import { COSMOS_PREFIX_PATTERN } from "./utils/cosmos-prefix.ts";
import { BIP39_LANGUAGES } from "./utils/bip39/languages.ts";

/** The default list is English. Language is never inferred. */
export const BIP39_LANGUAGE_PARAMETER = Type.Optional(
  Type.String({
    enum: BIP39_LANGUAGES,
    minLength: 1,
    maxLength: 19,
    description: "BIP39 word list, never guessed. Default: english",
  }),
);

/** What Coleman's lengths are, shared by every tool that takes them. */
const COLEMAN_DESCRIPTION =
  "Also read Ian Coleman's lengths, any multiple of 3 words from 3 to 768. Not BIP39; wallets refuse them.";

/** Electrum's BIP39 option, shared by the seed and wallet tools. */
const ANY_TEXT_DESCRIPTION =
  "Take any non-blank text that is no valid phrase and stretch it with BIP39's PBKDF2 as it is, case and punctuation kept, as Electrum's BIP39 option does. A valid phrase reads as before. The result warns when it took this path.";

export const ANY_TEXT_PARAMETER = Type.Optional(
  Type.Boolean({ description: `${ANY_TEXT_DESCRIPTION} Default: false` }),
);

export const COLEMAN_PARAMETER = Type.Optional(
  Type.Boolean({
    description: `${COLEMAN_DESCRIPTION} The result says when the length is not BIP39's own. Default: false`,
  }),
);

/** Shared MCP and Pi schema for generating a disposable mnemonic. */
export const GENERATE_MNEMONIC_PARAMETERS = Type.Object(
  {
    language: BIP39_LANGUAGE_PARAMETER,
    words: Type.Optional(
      Type.Integer({
        enum: TOOL_MNEMONIC_WORD_COUNTS,
        description: "Mnemonic word count: 12, 15, 18, 21 or 24. Default: 12",
      }),
    ),
  },
  { additionalProperties: false },
);

const wifContext = {
  chain: Type.String({
    enum: TOOL_WIF_CHAINS,
    description: `Native WIF chain: ${TOOL_WIF_CHAINS.join(", ")}`,
  }),
  network: Type.Optional(
    Type.String({
      enum: TOOL_NETWORKS,
      description: "Expected network. Default: mainnet; Decred testnet means testnet3",
    }),
  ),
};

/** Shared MCP and Pi schema for exporting a disposable private key. */
export const WIF_ENCODE_PARAMETERS = Type.Object(
  {
    ...wifContext,
    privateKey: Type.String({
      minLength: 64,
      maxLength: 64,
      pattern: PRIVATE_KEY_SCHEMA_PATTERN,
      description: "Disposable private key as 64 hex characters without 0x",
    }),
    compressed: Type.Optional(
      Type.Boolean({ description: "Compressed public key. Default: true; Decred requires true" }),
    ),
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi schema for reading a disposable WIF. */
export const WIF_DECODE_PARAMETERS = Type.Object(
  {
    ...wifContext,
    wif: Type.String({
      minLength: 1,
      maxLength: 54,
      pattern: "^[1-9A-HJ-NP-Za-km-z]+$",
      description: "Public or disposable WIF string",
    }),
  },
  { additionalProperties: false },
);

/** Not `encrypted`: Codex rejects every OMP request while a tool has a field by that name. */
const bip38Key = {
  encryptedKey: Type.String({
    minLength: 1,
    maxLength: 64,
    pattern: "^[1-9A-HJ-NP-Za-km-z]+$",
    description: "BIP38 encrypted private key, 58 characters starting with 6P",
  }),
};

/** Shared MCP and Pi schema for reading a BIP38 key without its passphrase. */
export const INSPECT_BIP38_PARAMETERS = Type.Object(
  {
    ...bip38Key,
    address: Type.Optional(
      Type.String({
        minLength: 1,
        maxLength: MAX_BIP38_ADDRESS_LENGTH,
        description: "Address to compare with the address hash stored in the key",
      }),
    ),
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi schema for opening a BIP38 key with its passphrase. */
export const DECRYPT_BIP38_PARAMETERS = Type.Object(
  {
    ...bip38Key,
    passphrase: Type.String({
      maxLength: MAX_BIP38_PASSPHRASE_LENGTH,
      description: "Public or disposable passphrase, NFC normalized and hashed as UTF-8",
    }),
    revealKey: Type.Optional(
      Type.Boolean({
        description:
          "Also return the mainnet WIF when the passphrase is right, so it enters the transcript. Default: false",
      }),
    ),
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi schema for opening a Web3 Secret Storage keystore. */
export const DECRYPT_STORE_PARAMETERS = Type.Object(
  {
    keystore: Type.String({
      minLength: 2,
      maxLength: MAX_KEYSTORE_LENGTH,
      description:
        "Version 3 keystore JSON (UTC--... file) from geth, ethers, Foundry or MyEtherWallet, as text",
    }),
    password: Type.String({
      maxLength: MAX_KEYSTORE_PASSWORD_LENGTH,
      description: "Public or disposable password, hashed as UTF-8 without normalization",
    }),
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi schema for an Arweave address from a keyfile or its modulus. */
export const GET_ARWEAVE_ADDRESS_PARAMETERS = Type.Object(
  {
    key: Type.String({
      minLength: 1,
      maxLength: MAX_ARWEAVE_KEY_LENGTH,
      description:
        "Arweave keyfile JSON (an RSA JWK), or just its modulus n as unpadded base64url. Only n is read, so n alone keeps the private members out of the transcript",
    }),
    target: Type.Optional(
      Type.String({
        minLength: 43,
        maxLength: 43,
        pattern: "^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$",
        description: "Arweave address to compare with the derived one, 43 base64url characters",
      }),
    ),
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi schema for SEC1 public key conversion. */
export const CONVERT_PUBLIC_KEY_PARAMETERS = Type.Object(
  {
    publicKey: Type.String({
      minLength: 66,
      maxLength: 130,
      pattern: "^(?:0[23][0-9A-Fa-f]{64}|04[0-9A-Fa-f]{128})$",
      description: "Compressed or uncompressed SEC1 secp256k1 public key as hex, without 0x",
    }),
    compressed: Type.Optional(
      Type.Boolean({ description: "Output compressed SEC1 encoding. Default: true" }),
    ),
  },
  { additionalProperties: false },
);

/**
 * r, s or z of a signature for the nonce tool.
 * @param description - What the value is
 * @returns {TString} The schema
 */
function nonceScalar(description: string): TString {
  return Type.String({ maxLength: 64, pattern: NONCE_SCALAR_SCHEMA_PATTERN, description });
}

export const RECOVER_SECP256K1_NONCE_PARAMETERS = Type.Object(
  {
    type: Type.Optional(
      Type.String({
        enum: [...NONCE_SIGNATURE_TYPES],
        description:
          "ecdsa for legacy and SegWit v0 signatures, schnorr for BIP340 as Taproot signs. Default: ecdsa",
      }),
    ),
    signatures: Type.Array(
      Type.Object(
        {
          r: nonceScalar("r as hex without 0x, the same in both; for schnorr the x of R"),
          s: nonceScalar("s as hex without 0x, low or high"),
          z: nonceScalar(
            "The digest the signature signs as hex without 0x: the sighash keys_transaction_signatures_extract gives, or the message for schnorr",
          ),
        },
        { additionalProperties: false },
      ),
      { minItems: 2, maxItems: 2, description: "The two signatures that share r" },
    ),
    publicKey: Type.Optional(
      Type.String({
        pattern: PUBLIC_KEY_SCHEMA_PATTERN,
        description:
          "Key the result must match: SEC1 hex, or x-only for schnorr, which needs it. Without one, ecdsa answers with the key both signatures verify under",
      }),
    ),
  },
  { additionalProperties: false },
);

export const RECOVER_SECP256K1_KNOWN_NONCE_PARAMETERS = Type.Object(
  {
    signature: Type.Object(
      {
        r: nonceScalar("r as hex without 0x"),
        s: nonceScalar("s as hex without 0x, as the signature carries it"),
        z: nonceScalar("The digest the signature signs as hex without 0x"),
      },
      { additionalProperties: false, description: "The one ECDSA signature" },
    ),
    nonce: nonceScalar("The nonce k as hex without 0x, big endian, 1 to n - 1"),
    publicKey: Type.Optional(
      Type.String({
        pattern: SEC1_PUBLIC_KEY_SCHEMA_PATTERN,
        description:
          "The signer's key as SEC1 hex. Without it the answer lists both keys the signature fits",
      }),
    ),
  },
  { additionalProperties: false },
);

export const EXTRACT_TRANSACTION_SIGNATURES_PARAMETERS = Type.Object(
  {
    transaction: Type.String({
      minLength: 2,
      maxLength: MAX_TRANSACTION_HEX_LENGTH,
      pattern: HEX_BYTES_SCHEMA_PATTERN,
      description: "Raw signed transaction as hex without 0x, with its witnesses",
    }),
    index: Type.Integer({
      minimum: 0,
      maximum: MAX_INPUT_INDEX,
      description: "Input to read, from 0",
    }),
    spent: Type.Array(
      Type.Object(
        {
          script: Type.String({
            maxLength: MAX_SPENT_SCRIPT_HEX_LENGTH,
            pattern: HEX_BYTES_SCHEMA_PATTERN,
            description: "scriptPubKey of the spent output as hex without 0x",
          }),
          value: Type.Integer({
            minimum: 0,
            maximum: Number.MAX_SAFE_INTEGER,
            description: "Value of the spent output in satoshis",
          }),
        },
        { additionalProperties: false },
      ),
      {
        minItems: 1,
        maxItems: MAX_SPENT_OUTPUTS,
        description: `The output this input spends, or one per input in order. A Taproot input needs every one unless it signs with ANYONECANPAY; SegWit inputs need the value. All scripts together take at most ${MAX_SPENT_SCRIPTS_HEX_LENGTH} hex digits`,
      },
    ),
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi schema for the signer of an EVM transaction, raw or as JSON. */
export const RECOVER_TRANSACTION_SIGNER_PARAMETERS = Type.Object(
  {
    transaction: Type.String({
      minLength: 2,
      maxLength: MAX_TRANSACTION_JSON_LENGTH,
      description:
        "The signed transaction: raw hex, 0x optional, as eth_getRawTransactionByHash returns it, or the object eth_getTransactionByHash returns, as JSON. A JSON hash or from that disagrees with the rebuilt transaction is an error",
    }),
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi schema for deriving a disposable BIP39 seed. */
export const DERIVE_BIP39_SEED_PARAMETERS = Type.Object(
  {
    mnemonic: Type.String({
      minLength: 1,
      maxLength: MAX_MNEMONIC_LENGTH,
      pattern: "\\S",
      description: "Public or disposable BIP39 mnemonic; whitespace is collapsed",
    }),
    passphrase: Type.Optional(
      Type.String({
        maxLength: MAX_BIP39_SEED_INPUT_LENGTH,
        description: "BIP39 passphrase. Default: empty. NFKD normalized, never trimmed",
      }),
    ),
    language: BIP39_LANGUAGE_PARAMETER,
    coleman: COLEMAN_PARAMETER,
    anyText: ANY_TEXT_PARAMETER,
    rounds: Type.Optional(
      Type.Integer({
        minimum: 1,
        maximum: KDF_COST_LIMITS.rounds,
        description:
          "PBKDF2-HMAC-SHA512 rounds. Default: 2048, the only count BIP39 knows; any other gives a seed wallet apps never derive",
      }),
    ),
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi parameters for an explicitly selected Electrum wallet. */
export const DERIVE_ELECTRUM_WALLET_PARAMETERS = Type.Object(
  {
    mnemonic: Type.String({
      minLength: 1,
      maxLength: 4096,
      pattern: "\\S+",
      description:
        "Complete public or disposable Electrum phrase: standard, SegWit, or an old (pre-2.0) seed as words or 32 or 64 hex digits",
    }),
    path: Type.Optional(
      Type.String({
        minLength: 1,
        maxLength: 256,
        pattern: DERIVATION_PATH_SCHEMA_PATTERN,
        description:
          "Exact BIP32 path, required for standard and SegWit seeds; no path search or inference. Old seeds take change and index instead",
      }),
    ),
    passphrase: Type.Optional(
      Type.String({
        maxLength: 4096,
        description:
          "Electrum seed extension. Normalized like the phrase; default empty. Old seeds take none",
      }),
    ),
    change: Type.Optional(
      Type.Integer({
        minimum: 0,
        maximum: 1,
        description: "Old seeds only: 0 for receiving, 1 for change. Default: 0",
      }),
    ),
    index: Type.Optional(
      Type.Integer({
        minimum: 0,
        maximum: 2147483647,
        description: "Old seeds only: address index on that chain. Default: 0",
      }),
    ),
    network: Type.Optional(
      Type.String({ enum: TOOL_NETWORKS, description: "Bitcoin network. Default: mainnet" }),
    ),
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi parameters for a salted or plain brainwallet with an explicit recipe. */
export const DERIVE_BRAINWALLET_PARAMETERS = Type.Object(
  {
    passphrase: Type.String({
      maxLength: MAX_BRAINWALLET_INPUT_LENGTH,
      description: "Public or disposable passphrase, hashed as UTF-8, never trimmed or normalized",
    }),
    salt: Type.Optional(
      Type.String({
        maxLength: MAX_BRAINWALLET_INPUT_LENGTH,
        description:
          "scrypt, pbkdf2 and warpwallet only, required there: salt, read as saltEncoding says. Empty for none",
      }),
    ),
    saltEncoding: Type.Optional(
      Type.String({
        enum: ["utf8", "hex"],
        description:
          "scrypt, pbkdf2 and warpwallet only, required there: utf8 hashes the salt text, hex decodes it to bytes first",
      }),
    ),
    kdf: Type.String({
      enum: ["scrypt", "pbkdf2", "sha256", "keccak256", "sha3_256", "warpwallet"],
      description:
        "scrypt takes N, r and p; pbkdf2 takes iterations and digest. sha256 (brainwallet.org), keccak256 and sha3_256 (FIPS 202, not keccak256) hash the passphrase straight into the key, with no salt. warpwallet takes only the salt and fixes its own costs",
    }),
    N: Type.Optional(
      Type.Integer({
        minimum: 2,
        maximum: KDF_COST_LIMITS.N,
        description: `scrypt only, required there: CPU and memory cost, a power of 2. N * r at most ${MAX_SCRYPT_BLOCKS}`,
      }),
    ),
    r: Type.Optional(
      Type.Integer({
        minimum: 1,
        maximum: KDF_COST_LIMITS.r,
        description: "scrypt only, required there: block size",
      }),
    ),
    p: Type.Optional(
      Type.Integer({
        minimum: 1,
        maximum: KDF_COST_LIMITS.p,
        description: "scrypt only, required there: parallelization",
      }),
    ),
    iterations: Type.Optional(
      Type.Integer({
        minimum: 1,
        maximum: KDF_COST_LIMITS.iterations,
        description:
          "pbkdf2: required iteration count. sha256, keccak256 and sha3_256: how many times the digest runs, default 1",
      }),
    ),
    digest: Type.Optional(
      Type.String({
        enum: ["sha256", "sha512"],
        description: "pbkdf2 only, required there: hash under HMAC",
      }),
    ),
    keyLength: Type.Optional(
      Type.Integer({
        minimum: 1,
        maximum: KDF_COST_LIMITS.keyLength,
        description: "KDF output length in bytes. Default: 32",
      }),
    ),
    hashed: Type.Optional(
      Type.String({
        enum: ["bytes", "hex"],
        description:
          "scrypt and pbkdf2 only, required there: what SHA-256 reads after the KDF to make the key, its raw bytes or their lowercase hex as text (brainwallet.io)",
      }),
    ),
    chain: Type.Optional(
      Type.String({
        enum: ["bitcoin", "ethereum"],
        description: "Chain of the address: bitcoin writes P2PKH. Default: bitcoin",
      }),
    ),
    compressed: Type.Optional(
      Type.Boolean({
        description:
          "bitcoin only, required there: compressed SEC1 public key for the address. Old brainwallets write uncompressed",
      }),
    ),
    network: Type.Optional(
      Type.String({ enum: TOOL_NETWORKS, description: "Network. Default: mainnet" }),
    ),
    target: Type.Optional(
      Type.String({
        minLength: 1,
        maxLength: MAX_ADDRESS_LENGTH,
        description: "Address to compare with the derived one",
      }),
    ),
  },
  { additionalProperties: false },
);

/** No chain list: a wrong name gets the whole list back. */
const chainArgument = Type.String({
  description: "Chain name, such as bitcoin; a wrong one lists them all",
  minLength: 1,
  maxLength: 32,
});

const networkArgument = Type.Optional(
  Type.String({
    description: "Default: mainnet; stagenet is monero only",
    enum: CHAIN_NETWORKS,
  }),
);

const prefixArgument = Type.Optional(
  Type.String({
    description: "cosmos bech32, default cosmos; polkadot SS58, 0 (42 on testnet)",
    pattern: COSMOS_PREFIX_PATTERN,
  }),
);

const coinTypeArgument = Type.Optional(
  Type.Integer({
    description:
      "cosmos only: SLIP-0044 coin type of the path, for a chain the built-in table gets wrong. Default: the chain registry's for prefix, such as 330 for terra, else 118",
    minimum: 0,
    maximum: 0x7f_ff_ff_ff,
  }),
);

const addressTypeArgument = Type.Optional(
  Type.String({
    description: "Address type of the chain, such as segwit, taproot or stake",
    enum: TOOL_ADDRESS_TYPES,
  }),
);

export const GENERATE_WALLET_PARAMETERS = Type.Object(
  {
    chain: chainArgument,
    network: networkArgument,
    addressType: addressTypeArgument,
    prefix: prefixArgument,
  },
  { additionalProperties: false },
);

const moneroAccountArgument = Type.Optional(
  Type.Integer({
    description:
      "monero only: account of the subaddress, the major index monero-wallet-cli shows. Default: 0",
    minimum: 0,
    maximum: MAX_MONERO_SUBADDRESS_INDEX,
  }),
);

const moneroAddressIndexArgument = Type.Optional(
  Type.Integer({
    description:
      "monero only: address within the account, the minor index. Account 0, index 0 is the standard address. Default: 0",
    minimum: 0,
    maximum: MAX_MONERO_SUBADDRESS_INDEX,
  }),
);

export const DERIVE_WALLET_PARAMETERS = Type.Object(
  {
    chain: chainArgument,
    privateKey: Type.String({
      pattern: WALLET_SECRET_SCHEMA_PATTERN,
      maxLength: MAX_WALLET_SECRET_LENGTH,
      description:
        "Private key as 64 hex characters without 0x. On polkadot also the 128-character sr25519 secret of an account past a /soft junction. On xrpl also a family seed: s... for secp256k1, sEd... for ed25519. On monero also the 25 seed words, on ton the 24 words TON wallets write. On solana also the 64-byte secret, as the id.json array or the base58 that Phantom exports",
    }),
    addressType: addressTypeArgument,
    network: networkArgument,
    prefix: prefixArgument,
    compressed: Type.Optional(
      Type.Boolean({
        description:
          "secp256k1 only: SEC1 form of the public key, which a legacy address hashes. Old wallets and brainwallets wrote uncompressed. ethereum, base and tron hash the uncompressed key and refuse true, sui and xrpl refuse false. Default: true",
      }),
    ),
    account: moneroAccountArgument,
    addressIndex: moneroAddressIndexArgument,
  },
  { additionalProperties: false },
);

export const DERIVE_HD_WALLET_PARAMETERS = Type.Object(
  {
    chain: chainArgument,
    mnemonic: Type.Optional(
      Type.String({
        description: "BIP39 mnemonic in the selected language. Pass this or entropy, not both",
        minLength: 1,
        maxLength: MAX_MNEMONIC_LENGTH,
        pattern: "\\S",
      }),
    ),
    entropy: Type.Optional(
      Type.String({
        description:
          "BIP39 entropy as 32, 40, 48, 56, or 64 hexadecimal characters, encoded into words of the selected language; with coleman any multiple of 8 characters up to 2048. Pass this or mnemonic, not both",
        pattern: MNEMONIC_ENTROPY_SCHEMA_PATTERN,
      }),
    ),
    language: BIP39_LANGUAGE_PARAMETER,
    path: Type.String({
      description:
        "Derivation path such as m/84'/0'/0'/0/0; on polkadot //hard and /soft junctions such as //polkadot/0, or m for the root key",
      pattern: HD_WALLET_PATH_SCHEMA_PATTERN,
    }),
    passphrase: Type.Optional(
      Type.String({
        description:
          "BIP39 passphrase, the ///password of a Substrate URI on polkadot. Default: empty",
      }),
    ),
    allowInvalidChecksum: Type.Optional(
      Type.Boolean({
        description:
          "Accept an invalid checksum with a warning. Words from the selected list and BIP39 word counts are still required. Default: false",
      }),
    ),
    coleman: Type.Optional(
      Type.Boolean({
        description: `${COLEMAN_DESCRIPTION} The wallet then carries a warning; polkadot refuses it. Default: false`,
      }),
    ),
    anyText: Type.Optional(
      Type.Boolean({ description: `${ANY_TEXT_DESCRIPTION} Polkadot refuses it. Default: false` }),
    ),
    addressType: addressTypeArgument,
    network: networkArgument,
    prefix: prefixArgument,
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi schema for scanning the common wallet paths for an address. */
export const SCAN_HD_WALLET_PARAMETERS = Type.Object(
  {
    chain: chainArgument,
    mnemonic: Type.String({
      description:
        "Public or disposable BIP39 mnemonic in the selected language; on bitcoin also a native Electrum seed",
      minLength: 1,
      maxLength: MAX_MNEMONIC_LENGTH,
      pattern: "\\S",
    }),
    address: Type.String({
      description: "Target address on the chain and network",
      minLength: 1,
      maxLength: MAX_ADDRESS_LENGTH,
      pattern: "\\S",
    }),
    passphrase: Type.Optional(
      Type.String({
        description: "BIP39 passphrase, also used as the Electrum seed extension. Default: empty",
      }),
    ),
    language: BIP39_LANGUAGE_PARAMETER,
    allowInvalidChecksum: Type.Optional(
      Type.Boolean({
        description: "Scan BIP39 words that fail only the checksum, with a warning. Default: false",
      }),
    ),
    coleman: COLEMAN_PARAMETER,
    anyText: ANY_TEXT_PARAMETER,
    accounts: Type.Optional(
      Type.Integer({
        minimum: 1,
        maximum: SCAN_ACCOUNTS.maximum,
        description: `Accounts walked from 0 where a path has an account level. Default: ${SCAN_ACCOUNTS.default}`,
      }),
    ),
    indices: Type.Optional(
      Type.Integer({
        minimum: 1,
        maximum: SCAN_INDICES.maximum,
        description: `Address indices walked from 0, on the receiving and change branches. Default: ${SCAN_INDICES.default}`,
      }),
    ),
    network: networkArgument,
    prefix: prefixArgument,
    coinType: coinTypeArgument,
  },
  { additionalProperties: false },
);

export const DERIVE_XPUB_WALLET_PARAMETERS = Type.Object(
  {
    chain: chainArgument,
    extendedKey: Type.String({
      description:
        "Extended public key: xpub, or tpub on testnet; Bitcoin, Bitcoin Gold and Litecoin also take ypub and zpub (upub and vpub), Litecoin Ltub and Mtub (ttub)",
      minLength: 1,
      maxLength: 128,
      pattern: "^[1-9A-HJ-NP-Za-km-z]+$",
    }),
    path: Type.String({
      description: "Normal levels below the key, such as m/0/0 for the first receiving address",
      maxLength: 256,
      pattern: XPUB_PATH_SCHEMA_PATTERN,
    }),
    addressType: addressTypeArgument,
    network: networkArgument,
    prefix: prefixArgument,
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi schema for recovering a parent key from its xpub and a leaked child. */
export const RECOVER_BIP32_PARENT_PARAMETERS = Type.Object(
  {
    extendedKey: Type.String({
      description:
        "Extended public key of the parent: xpub, ypub, zpub, tpub, upub, vpub, Ltub, Mtub or ttub",
      minLength: 1,
      maxLength: MAX_EXTENDED_KEY_LENGTH,
      pattern: "^[1-9A-HJ-NP-Za-km-z]+$",
    }),
    child: Type.String({
      description:
        "Public or disposable private key of a normal child: its xprv, a WIF, or 64 hex digits without 0x",
      minLength: 1,
      maxLength: MAX_EXTENDED_KEY_LENGTH,
      pattern: "^[0-9A-Za-z]+$",
    }),
    index: Type.Optional(
      Type.Integer({
        minimum: 0,
        maximum: 0x7fffffff,
        description:
          "Child index below the parent, normal only. Required for a WIF or hex key; an xprv carries its own",
      }),
    ),
    revealKey: Type.Optional(
      Type.Boolean({
        description:
          "Also return the parent xprv when the child belongs to it, so it enters the transcript. Default: false",
      }),
    ),
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi schema for BIP85 child entropy from a master key. */
export const DERIVE_BIP85_PARAMETERS = Type.Object(
  {
    rootKey: Type.String({
      description:
        "Master extended private key at depth 0: xprv, or tprv on testnet. Public or disposable only",
      minLength: 1,
      maxLength: MAX_EXTENDED_KEY_LENGTH,
      pattern: "^[1-9A-HJ-NP-Za-km-z]+$",
    }),
    application: Type.String({
      enum: BIP85_APPLICATIONS,
      description:
        "What to derive: bip39 a mnemonic (application 39), wif a Bitcoin Core hdseed (2), xprv a child master key (32), hex raw bytes (128169), base64 or base85 a password (707764, 707785), dice rolls (89101), nostr an nsec (128002), rsa a private key (828365)",
    }),
    index: Type.Optional(
      Type.Integer({
        minimum: 0,
        maximum: 0x7fffffff,
        description:
          "Child index, before the subkey for GPG. Default: 0. nostr counts accounts from 1 and reads 0 as 1",
      }),
    ),
    words: Type.Optional(
      Type.Integer({
        enum: TOOL_MNEMONIC_WORD_COUNTS,
        description: "bip39 only: word count, 12, 15, 18, 21 or 24. Default: 12",
      }),
    ),
    language: BIP39_LANGUAGE_PARAMETER,
    bytes: Type.Optional(
      Type.Integer({
        minimum: 16,
        maximum: 64,
        description: "hex only: how many bytes to keep, 16 to 64. Default: 64",
      }),
    ),
    length: Type.Optional(
      Type.Integer({
        minimum: 10,
        maximum: 86,
        description:
          "base64 and base85 only, required there: characters, 20 to 86 for base64, 10 to 80 for base85",
      }),
    ),
    sides: Type.Optional(
      Type.Integer({
        minimum: 2,
        maximum: 0x7fffffff,
        description: "dice only, required there: sides of the die, 2 to 2147483647",
      }),
    ),
    rolls: Type.Optional(
      Type.Integer({
        minimum: 1,
        maximum: MAX_BIP85_TOOL_ROLLS,
        description: `dice only, required there: how many rolls, 1 to ${MAX_BIP85_TOOL_ROLLS}`,
      }),
    ),
    identity: Type.Optional(
      Type.Integer({
        minimum: 1,
        maximum: 0x7fffffff,
        description: "nostr only: key namespace, from 1. Default: 1",
      }),
    ),
    bits: Type.Optional(
      Type.Integer({
        enum: BIP85_TOOL_RSA_BITS,
        description: "rsa only, required there: modulus size in bits. Use the library for 4096",
      }),
    ),
    gpgRole: Type.Optional(
      Type.String({
        enum: GPG_ROLES,
        description:
          "rsa only: certify for the primary key, encrypt, authenticate or sign for a subkey. Omit for plain RSA",
      }),
    ),
  },
  { additionalProperties: false },
);

export const INSPECT_MNEMONIC_PARAMETERS = Type.Object(
  {
    language: BIP39_LANGUAGE_PARAMETER,
    mnemonic: Type.String({
      description: "BIP39 mnemonic candidate",
      minLength: 1,
      pattern: "\\S",
    }),
    preimages: Type.Optional(
      Type.Array(Type.String({ maxLength: MAX_ENTROPY_PREIMAGE_LENGTH }), {
        description:
          "Candidate texts, such as puzzle answers, hashed as exact UTF-8 bytes with MD5, SHA-1 and SHA-256 and compared with the entropy",
        maxItems: MAX_ENTROPY_PREIMAGES,
      }),
    ),
    coleman: COLEMAN_PARAMETER,
  },
  { additionalProperties: false },
);

export const ENCODE_BIP39_ENTROPY_PARAMETERS = Type.Object(
  {
    language: BIP39_LANGUAGE_PARAMETER,
    entropy: Type.String({
      description:
        "BIP39 entropy as 32, 40, 48, 56, or 64 hexadecimal characters; with coleman any multiple of 8 characters up to 2048",
      pattern: MNEMONIC_ENTROPY_SCHEMA_PATTERN,
    }),
    coleman: COLEMAN_PARAMETER,
  },
  { additionalProperties: false },
);

export const LOOKUP_BIP39_INDICES_PARAMETERS = Type.Object(
  {
    indices: Type.Array(
      Type.Integer({
        description: "A position from 0 to 2047 for base 0, or 1 to 2048 for base 1",
        minimum: 0,
        maximum: 2048,
      }),
      { minItems: 1, maxItems: MAX_BIP39_LOOKUP_ITEMS },
    ),
    language: BIP39_LANGUAGE_PARAMETER,
    indexBase: Type.Optional(
      Type.Integer({
        enum: [0, 1],
        description: "Whether positions start at 0 or 1. Default: 0",
      }),
    ),
  },
  { additionalProperties: false },
);

export const LOOKUP_BIP39_WORDS_PARAMETERS = Type.Object(
  {
    words: Type.Array(
      Type.String({
        description: "A word to check against the selected BIP39 list",
        minLength: 1,
        maxLength: 32,
        pattern: BIP39_WORD_SCHEMA_PATTERN,
      }),
      { minItems: 1, maxItems: MAX_BIP39_LOOKUP_ITEMS },
    ),
    language: BIP39_LANGUAGE_PARAMETER,
  },
  { additionalProperties: false },
);

export const RECOVER_MNEMONIC_WORD_PARAMETERS = Type.Object(
  {
    mnemonic: Type.String({
      description: "BIP39 mnemonic template in the selected language containing one ? placeholder",
      minLength: 1,
      pattern: "\\?",
    }),
    language: BIP39_LANGUAGE_PARAMETER,
  },
  { additionalProperties: false },
);

export const ORDER_BIP39_WORDS_PARAMETERS = Type.Object(
  {
    words: Type.Array(
      Type.String({
        description: "A word whose position is unknown",
        minLength: 1,
        maxLength: 32,
        pattern: BIP39_WORD_SCHEMA_PATTERN,
      }),
      { minItems: 1, maxItems: 24 },
    ),
    template: Type.Optional(
      Type.String({
        description:
          "The phrase with known words in place and ? in each open position, one ? per word. Default: every position open",
        minLength: 1,
        maxLength: MAX_BIP39_PHRASE_LENGTH,
        pattern: "\\?",
      }),
    ),
    language: BIP39_LANGUAGE_PARAMETER,
    limit: Type.Optional(
      Type.Integer({
        description: `Most valid orders to list, from 1 to ${MAX_BIP39_PHRASES_SHOWN}. Default: 20`,
        minimum: 1,
        maximum: MAX_BIP39_PHRASES_SHOWN,
      }),
    ),
  },
  { additionalProperties: false },
);

export const REPAIR_BIP39_WORDS_PARAMETERS = Type.Object(
  {
    mnemonic: Type.String({
      description:
        "The phrase as written, with one or two words that are not in the selected BIP39 list",
      minLength: 1,
      maxLength: MAX_BIP39_PHRASE_LENGTH,
      pattern: "\\S",
    }),
    language: BIP39_LANGUAGE_PARAMETER,
    maxDistance: Type.Optional(
      Type.Integer({
        description: `Most edits between a written word and a suggestion, from 1 to ${MAX_BIP39_REPAIR_DISTANCE}. Default: ${DEFAULT_BIP39_REPAIR_DISTANCE}`,
        minimum: 1,
        maximum: MAX_BIP39_REPAIR_DISTANCE,
      }),
    ),
    limit: Type.Optional(
      Type.Integer({
        description: `Most repaired phrases to list, from 1 to ${MAX_BIP39_PHRASES_SHOWN}. Default: ${DEFAULT_BIP39_PHRASES_SHOWN}`,
        minimum: 1,
        maximum: MAX_BIP39_PHRASES_SHOWN,
      }),
    ),
  },
  { additionalProperties: false },
);

export const SCAN_BIP39_TEXT_PARAMETERS = Type.Object(
  {
    text: Type.String({
      description: "Text to scan, exactly as copied",
      minLength: 1,
      maxLength: MAX_BIP39_SCAN_LENGTH,
    }),
    language: BIP39_LANGUAGE_PARAMETER,
    limit: Type.Optional(
      Type.Integer({
        description: `Most matches to list, from 1 to ${MAX_BIP39_SCAN_MATCHES}. Default: ${DEFAULT_BIP39_SCAN_MATCHES}`,
        minimum: 1,
        maximum: MAX_BIP39_SCAN_MATCHES,
      }),
    ),
    offset: Type.Optional(
      Type.Integer({
        description: "Matches to skip, the next offset a call reported. Default: 0",
        minimum: 0,
        maximum: MAX_BIP39_SCAN_LENGTH,
      }),
    ),
  },
  { additionalProperties: false },
);

export const SEGMENT_BIP39_WORDS_PARAMETERS = Type.Object(
  {
    letters: Type.String({
      description:
        "The words glued together, spaces and line breaks ignored, letters only. Example: carpetzoo for carpet zoo",
      minLength: 1,
      maxLength: MAX_BIP39_PHRASE_LENGTH,
      pattern: "\\S",
    }),
    language: BIP39_LANGUAGE_PARAMETER,
    all: Type.Optional(
      Type.Boolean({
        description:
          "List every split, each marked pass or fail, instead of only the ones whose checksum passes. Default: false",
      }),
    ),
    limit: Type.Optional(
      Type.Integer({
        description: `Most splits to list, from 1 to ${MAX_BIP39_PHRASES_SHOWN}. Default: ${DEFAULT_BIP39_PHRASES_SHOWN}`,
        minimum: 1,
        maximum: MAX_BIP39_PHRASES_SHOWN,
      }),
    ),
    offset: Type.Optional(
      Type.Integer({
        description: "Listed splits to skip, the next offset a call reported. Default: 0",
        minimum: 0,
        maximum: MAX_BIP39_CHECKSUM_SEARCH,
      }),
    ),
  },
  { additionalProperties: false },
);

export const GET_ADDRESS_PARAMETERS = Type.Object(
  {
    chain: chainArgument,
    publicKey: Type.String({
      pattern: CHAIN_PUBLIC_KEY_SCHEMA_PATTERN,
      description:
        "Public key as hex without 0x: 32-byte ed25519 or sr25519 (on xrpl also its ED form, on near also ed25519: and base58), compressed or uncompressed SEC1 secp256k1, or on monero the 64-byte public spend and view keys",
    }),
    addressType: addressTypeArgument,
    network: networkArgument,
    prefix: prefixArgument,
    paymentId: Type.Optional(
      Type.String({
        pattern: MONERO_PAYMENT_ID_SCHEMA_PATTERN,
        description:
          "monero only: 8-byte payment ID as 16 hex characters, which turns the standard address into an integrated one",
      }),
    ),
  },
  { additionalProperties: false },
);

export const VALIDATE_ADDRESS_PARAMETERS = Type.Object(
  {
    chain: chainArgument,
    address: Type.String({
      description: "Address to validate",
      minLength: 1,
      maxLength: MAX_ADDRESS_LENGTH,
    }),
    network: networkArgument,
    prefix: prefixArgument,
  },
  { additionalProperties: false },
);

export const SIGN_MESSAGE_PARAMETERS = Type.Object(
  {
    chain: chainArgument,
    message: Type.String({ description: "Message to sign" }),
    privateKey: Type.String({
      pattern: SIGNING_KEY_SCHEMA_PATTERN,
      description:
        "Private key as 64 hex characters without 0x; on polkadot also the 128-character sr25519 secret of an account past a /soft junction",
    }),
    network: networkArgument,
    prefix: prefixArgument,
    addressType: Type.Optional(
      Type.String({
        description: "polkadot only: the scheme that signs, sr25519 or ed25519. Default: sr25519",
        enum: POLKADOT_ADDRESS_TYPES,
      }),
    ),
    recovered: Type.Optional(
      Type.Boolean({
        description:
          "Return the recoverable form: 65-byte r||s||v hex on ethereum, base and tron, the form ethers, viem and TronWeb read; base64 of a header byte, r and s on the Bitcoin family and decred, the form signmessage prints. Default: false",
      }),
    ),
    signingKey: Type.Optional(
      Type.String({
        description:
          "Monero only: which key signs, spend or view, as monero-wallet-cli sign --spend or --view. privateKey stays the spend key. Default: spend",
        enum: MONERO_SIGNING_KEYS,
      }),
    ),
    account: moneroAccountArgument,
    addressIndex: moneroAddressIndexArgument,
  },
  { additionalProperties: false },
);

export const VERIFY_MESSAGE_PARAMETERS = Type.Object(
  {
    chain: chainArgument,
    message: Type.String({ description: "Original message" }),
    signature: Type.String({
      pattern: MESSAGE_SIGNATURE_SCHEMA_PATTERN,
      description:
        "Signature as hex without 0x: 64 bytes, or 65 with the recovery byte; DER on xrpl secp256k1, as ripple-keypairs signs. The Bitcoin family and decred also take signmessage's base64, monero takes SigV2 or SigV1 as its wallets print it",
    }),
    publicKey: Type.String({
      pattern: CHAIN_PUBLIC_KEY_SCHEMA_PATTERN,
      description:
        "Public key as hex without 0x: 32-byte ed25519 or sr25519 (on near also ed25519: and base58), or compressed or uncompressed SEC1 secp256k1. On monero the 64-byte public spend then view key of the address, or of the subaddress that signed",
    }),
    network: networkArgument,
    prefix: prefixArgument,
  },
  { additionalProperties: false },
);

export const RECOVER_MESSAGE_PARAMETERS = Type.Object(
  {
    chain: chainArgument,
    message: Type.Optional(
      Type.String({
        description:
          "Message that was signed: personal_sign on ethereum and base, TIP-191 on tron, signmessage on the Bitcoin family and decred. Pass exactly one of message, typedData and digest",
      }),
    ),
    typedData: Type.Optional(
      Type.String({
        minLength: 2,
        maxLength: MAX_TYPED_DATA_LENGTH,
        description:
          "EIP-712 typed data as JSON, the eth_signTypedData_v4 shape: types, primaryType, domain and message, addresses as 0x hex. Ethereum, base and tron",
      }),
    ),
    digest: Type.Optional(
      Type.String({
        pattern: DIGEST_SCHEMA_PATTERN,
        description:
          "32-byte digest as hex without 0x, the hash ecrecover takes, for a contract that recovers the signer itself. Ethereum, base and tron",
      }),
    ),
    signature: Type.String({
      pattern: RECOVERABLE_SIGNATURE_SCHEMA_PATTERN,
      description:
        "On ethereum, base and tron 65 bytes of r||s||v as hex without 0x, v as 27, 28, 0 or 1. On the Bitcoin family and decred base64 as bitcoin-cli signmessage, Electrum and Sparrow print it",
    }),
    address: Type.Optional(
      Type.String({
        description: "Address the signer should hold, compared with the recovered key",
        minLength: 1,
        maxLength: MAX_ADDRESS_LENGTH,
      }),
    ),
    network: networkArgument,
  },
  { additionalProperties: false },
);

export const BIP322_SIGN_PARAMETERS = Type.Object(
  {
    message: Type.String({ description: "Message to sign, read as UTF-8" }),
    privateKey: Type.String({
      pattern: PRIVATE_KEY_SCHEMA_PATTERN,
      description: "Private key as 64 hex characters without 0x",
    }),
    addressType: Type.String({
      enum: BIP322_SIGNING_TYPES,
      description:
        "Bitcoin address to sign for: segwit (P2WPKH) and taproot get a simple signature, p2sh (P2SH-P2WPKH) and legacy (P2PKH) a full one",
    }),
    network: networkArgument,
    compressed: Type.Optional(
      Type.Boolean({
        description: "legacy only: sign for the address of the compressed key. Default: true",
      }),
    ),
  },
  { additionalProperties: false },
);

export const BIP322_VERIFY_PARAMETERS = Type.Object(
  {
    address: Type.String({
      description: "Bitcoin address that signed: P2PKH, P2SH-P2WPKH, P2WPKH or P2TR",
      minLength: 1,
      maxLength: MAX_ADDRESS_LENGTH,
    }),
    message: Type.String({ description: "Message that was signed, read as UTF-8" }),
    signature: Type.String({
      minLength: 1,
      maxLength: MAX_BIP322_SIGNATURE_LENGTH,
      pattern: BIP322_SIGNATURE_SCHEMA_PATTERN,
      description:
        "BIP322 signature: smp (simple) or ful (full) and base64, unprefixed base64 read as simple, or signmessage's base64 for a P2PKH address",
    }),
    network: networkArgument,
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi schema for reading an OpenPGP key block or signed message. */
export const INSPECT_OPENPGP_PARAMETERS = Type.Object(
  {
    armor: Type.String({
      minLength: 1,
      maxLength: MAX_OPENPGP_LENGTH,
      description:
        "ASCII-armored -----BEGIN PGP PUBLIC KEY BLOCK----- or -----BEGIN PGP SIGNED MESSAGE-----, BEGIN and END lines included",
    }),
  },
  { additionalProperties: false },
);

/** Shared MCP and Pi schema for verifying an OpenPGP cleartext signature. */
export const VERIFY_OPENPGP_PARAMETERS = Type.Object(
  {
    message: Type.String({
      minLength: 1,
      maxLength: MAX_OPENPGP_LENGTH,
      description:
        "Whole cleartext signed message, from -----BEGIN PGP SIGNED MESSAGE----- to -----END PGP SIGNATURE-----, line breaks and whitespace as received",
    }),
    publicKey: Type.String({
      minLength: 1,
      maxLength: MAX_OPENPGP_LENGTH,
      description:
        "ASCII-armored public key block of the signer. Nothing gets fetched from a keyserver",
    }),
    fingerprint: Type.Optional(
      Type.String({
        minLength: 40,
        maxLength: 80,
        pattern: OPENPGP_FINGERPRINT_SCHEMA_PATTERN,
        description:
          "Full fingerprint you already trust for the signer, 40 hex digits for a version 4 key or 64 for version 6, spaces allowed. Without it, identity stays unchecked",
      }),
    ),
  },
  { additionalProperties: false },
);

export const GET_SCRIPT_ADDRESS_PARAMETERS = Type.Object(
  {
    script: Type.Optional(
      Type.String({
        minLength: 2,
        maxLength: MAX_SCRIPT_HEX_LENGTH,
        pattern: HEX_BYTES_SCHEMA_PATTERN,
        description:
          "Redeem or witness script as hex without 0x, such as a known redeemScript. Leave out to build a multisig from publicKeys",
      }),
    ),
    threshold: Type.Optional(
      Type.Integer({
        minimum: 1,
        maximum: MAX_MULTISIG_KEYS,
        description: "Signatures the multisig needs, m of m-of-n; goes with publicKeys",
      }),
    ),
    publicKeys: Type.Optional(
      Type.Array(Type.String({ pattern: SEC1_PUBLIC_KEY_SCHEMA_PATTERN }), {
        minItems: 1,
        maxItems: MAX_MULTISIG_KEYS,
        description: `Multisig keys as compressed or uncompressed SEC1 hex, 1 to ${MAX_MULTISIG_KEYS}, in script order unless sorted`,
      }),
    ),
    sorted: Type.Optional(
      Type.Boolean({
        description: "Sort publicKeys by their bytes, as BIP67 and sortedmulti do. Default: false",
      }),
    ),
    chain: Type.Optional(
      Type.String({
        enum: SCRIPT_CHAINS,
        description: "bitcoincash writes CashAddr. Default: bitcoin",
      }),
    ),
    network: networkArgument,
  },
  { additionalProperties: false },
);

export const DERIVE_DESCRIPTOR_PARAMETERS = Type.Object(
  {
    descriptor: Type.String({
      minLength: 1,
      maxLength: MAX_DESCRIPTOR_LENGTH,
      description:
        "Output descriptor, with or without #checksum: pkh, wpkh, sh, wsh or tr. Keys are hex, WIF, xpub or xprv with /NUM and /NUMh steps and an optional final /*",
    }),
    index: Type.Optional(
      Type.Integer({
        minimum: 0,
        maximum: 0x7fffffff,
        description: "First index of a ranged descriptor, one with /*. Default: 0",
      }),
    ),
    count: Type.Optional(
      Type.Integer({
        minimum: 1,
        maximum: MAX_DESCRIPTOR_ADDRESSES,
        description: `Addresses of a ranged descriptor from index on, up to ${MAX_DESCRIPTOR_ADDRESSES}. Default: 1`,
      }),
    ),
    network: networkArgument,
  },
  { additionalProperties: false },
);

/**
 * A Solana address, 32 bytes of base58.
 * @param description - What the address is
 * @returns {TString} The schema
 */
function solanaAddress(description: string): TString {
  return Type.String({ pattern: SOLANA_ADDRESS_SCHEMA_PATTERN, description });
}

export const GET_SOLANA_PROGRAM_ADDRESS_PARAMETERS = Type.Object(
  {
    programId: solanaAddress("The program that owns the address, base58"),
    seeds: Type.Array(
      Type.Object(
        {
          text: Type.Optional(
            Type.String({ maxLength: MAX_PROGRAM_SEED_LENGTH, description: "UTF-8 text" }),
          ),
          hex: Type.Optional(
            Type.String({
              maxLength: MAX_PROGRAM_SEED_LENGTH * 2,
              pattern: HEX_BYTES_SCHEMA_PATTERN,
              description: "Raw bytes as hex without 0x",
            }),
          ),
          address: Type.Optional(solanaAddress("A wallet, mint or program, base58")),
          u64: Type.Optional(
            Type.String({
              pattern: U64_SCHEMA_PATTERN,
              description: "A decimal integer as 8 little-endian bytes, like to_le_bytes()",
            }),
          ),
        },
        { additionalProperties: false },
      ),
      {
        maxItems: MAX_PROGRAM_SEEDS - 1,
        description: `Seeds in program order, one of text, hex, address or u64 each, up to ${MAX_PROGRAM_SEED_LENGTH} bytes`,
      },
    ),
    bump: Type.Optional(
      Type.String({
        pattern: BUMP_SCHEMA_PATTERN,
        description:
          "A known bump from 0 to 255 as decimal text, appended as the last seed. Default: the canonical one",
      }),
    ),
  },
  { additionalProperties: false },
);

export const GET_SOLANA_TOKEN_ADDRESS_PARAMETERS = Type.Object(
  {
    owner: solanaAddress("The wallet that holds the tokens, base58"),
    mint: solanaAddress("The token's mint, base58"),
    tokenProgram: Type.Optional(
      solanaAddress(
        "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb for a Token-2022 mint. Default: TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
      ),
    ),
  },
  { additionalProperties: false },
);

export const BIP44_PARSE_PARAMETERS = Type.Object(
  {
    path: Type.String({
      description: "BIP44 path to parse, such as m/44'/0'/0'/0/0",
      minLength: 1,
    }),
  },
  { additionalProperties: false },
);

export const BIP44_GENERATE_PARAMETERS = Type.Object(
  {
    chain: chainArgument,
    account: Type.Optional(
      Type.Integer({
        description: "Account index. Default: 0",
        minimum: 0,
      }),
    ),
    change: Type.Optional(
      Type.Integer({
        description:
          "Change branch: 0 for external, 1 for internal; on Cardano the CIP-1852 role, up to 5. Default: 0",
        minimum: 0,
      }),
    ),
    addressIndex: Type.Optional(
      Type.Integer({
        description: "Address index. Default: 0",
        minimum: 0,
      }),
    ),
    addressType: Type.Optional(
      Type.String({
        description:
          "Signature scheme on Sui, ed25519 or secp256k1. Default: ed25519. xrpl paths are secp256k1 only",
        enum: SUI_ADDRESS_TYPES,
      }),
    ),
    network: networkArgument,
    prefix: prefixArgument,
    coinType: coinTypeArgument,
  },
  { additionalProperties: false },
);
