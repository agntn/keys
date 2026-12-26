/**
 * Common test fixtures
 * This file contains shared test data used across different test files
 */

// Secp256k1 keys - used for Bitcoin, Ethereum, etc.
export const secp256k1TestVectors = {
  // These are constant test vectors, not meant for production use
  privateKey: "c85ef7d79691fe79573b1a7064c19c1a9819ebdbd1faaab1a8ec92344438aaf4",
  /** The compressed key of `privateKey`, the same bytes ethers derives in `ethereumTestVectors`. */
  publicKeyCompressed: "030947751e3022ecf3016be03ec77ab0ce3c2662b4843898cb068d74f698ccc8ad",
  /** The group order n, one above the largest valid private key. */
  curveOrder: "fffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141",
  /** Bitcoin addresses of the compressed key, by bip_utils 2.9.3, taproot with the BIP86 tweak. */
  addresses: {
    legacy: "1PbwjuQP3y9F3ZnbbWUvue4zpgkQuSbgD5",
    p2sh: "3K3S2AmwUVYHSKaMmtzsxmfmMts1s9RsXe",
    segwit: "bc1q7lhf4defwy62pnx8du74p62daut53revvqv96s",
    taproot: "bc1pf3nev47234920c5aa24t4yzx8g40ncvzqynezyfxxnzdtpdnyjnshehf0j",
  },
};

// Ed25519 keys - used for Solana, Cardano, etc.
export const ed25519TestVectors = {
  // Standard test vector for ed25519
  privateKey: "9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60",
  publicKey: "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a",
};

// BIP39 test vectors
export const bip39TestVectors = {
  mnemonic:
    "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
  seed: "5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4",
  passphrase: "TREZOR",
  seedWithPassphrase:
    "c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04",
};

/** Run through Ian Coleman's `jsbip39.js` at de71c22; the first two are from #281 and #282. */
export const colemanMnemonicVectors = [
  {
    entropy: "00000000",
    mnemonic: "abandon abandon ability",
    passphrase: "",
    seed: "20da140d3dd1df8713cefcc4d54ce0e445b4151027a1ab567b832f6da5fcc5afc1c3a3f199ab78b8e0ab4652efd7f414ac2c9a3b81bceb879a70f377aa0a58f3",
  },
  {
    entropy: "00".repeat(64),
    mnemonic: [...Array.from({ length: 46 }, () => "abandon"), "adult", "regret"].join(" "),
    passphrase: "",
    seed: "98fd41a8fbf57ed7456ab6f7c3bead7b726f9c92ed0a3e0d2c3da838d43ee29cf9dd73173e9ef8daec3bad42ace2bc84c5fe1926314517b9cb8cc56e358089a7",
  },
  {
    entropy: "e45e602fe28b82df",
    mnemonic: "tone vessel armor shallow return hurt",
    passphrase: "TREZOR",
    seed: "977d47e677bd4277edf13f35289e4afa7b644d70c1a8c628815218b79e6a844a56c76d20b176027ceb7b0e4a52c01127e65eeb47a6e109769feecb1f67ed7159",
  },
  {
    entropy: "71ee30b0db87bca2167b8524e77c21adf65a9ce5a480e44113e9f64a65fc8146ea11a325",
    mnemonic:
      "impose immense club require knock extra fly idle ceiling desk anchor fossil grant example notable mosquito tone ancient whip uncle play wrestle agree tail balance bomb dry",
    passphrase: "TREZOR",
    seed: "739afc23f25221cb0887b515d366ac360e3b40102ffbdf2fe69d040d29074e83819b152376f2b8b3cb69c40b86540f422263e187ec74adce23c6262029224bbf",
  },
] as const;

/** The Genesis puzzle's seed, PBKDF2 at two odd counts; fingerprints from agntn/puzzles#545. */
export const pbkdf2RoundsVectors = {
  mnemonic: "scan amateur fit scrap light over fire flip cushion reject hurt ugly",
  passphrase: "Satoshi Nakamoto",
  fingerprints: [
    { rounds: 181_505, fingerprint: "0852014c" },
    { rounds: 200_913, fingerprint: "040e2791" },
  ],
} as const;

/** Three words Coleman's `check` refuses: entropy `00000001` with a checksum bit of 0. */
export const colemanBadChecksum = "abandon abandon able";

/** Trezor's `7f7f...` vector, last six words scattered; 51 of 720 orders pass `@scure/bip39`. */
export const bip39WordOrderVector = {
  mnemonic: "legal winner thank year wave sausage worth useful legal winner thank yellow",
  template: "legal winner thank year wave sausage ? ? ? ? ? ?",
  words: ["yellow", "thank", "winner", "legal", "useful", "worth"],
  orders: 720,
  valid: 51,
  first: "legal winner thank year wave sausage legal thank worth yellow useful winner",
};

/** The typo from #200 and Trezor's `7f7f...` vector with two words off. */
export const bip39WordRepairVectors = {
  typo: {
    written:
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abuot",
    mnemonic:
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
  },
  twoWords: {
    written: "legal winnr thank year wave sausage worth useful legal winner thank yelow",
    mnemonic: "legal winner thank year wave sausage worth useful legal winner thank yellow",
    positions: [2, 12],
    combinations: 54,
    valid: 7,
  },
};

/** The sentence from #372 with offsets counted by hand, and the first three Chinese list words. */
export const bip39TextScanVectors = {
  issue: {
    text: "ABANDON, zzzzz ability abandon.",
    matches: [
      { match: "ABANDON", word: "abandon", zeroBasedIndex: 0, start: 0, end: 7 },
      { match: "ability", word: "ability", zeroBasedIndex: 1, start: 15, end: 22 },
      { match: "abandon", word: "abandon", zeroBasedIndex: 0, start: 23, end: 30 },
    ],
  },
  chinese: {
    text: "的一x是",
    spans: [
      [0, 1, 0],
      [1, 2, 1],
      [3, 4, 2],
    ],
  },
};

/** Glued phrases from #440: the ambiguous one cuts two ways, @scure/bip39 2.4.0 takes the second. */
export const bip39WordSegmentVectors = {
  reference: {
    letters: `${"abandon".repeat(11)}about`,
    mnemonic:
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
  },
  ambiguous: {
    letters: "carpetzoozoozoozoozoozoozoozooartworkable",
    failing: "car pet zoo zoo zoo zoo zoo zoo zoo zoo artwork able",
    passing: "carpet zoo zoo zoo zoo zoo zoo zoo zoo art work able",
  },
};

/** Wallets bip_utils 2.9.3 derives from the BIP39 reference mnemonic at each chain's own path. */
export const slip10WalletVectors = [
  {
    chain: "solana",
    path: "m/44'/501'/0'/0'",
    address: "HAgk14JpMQLgt6rVgv7cBQFJWFto5Dqxi472uT3DKpqk",
  },
  {
    chain: "aptos",
    path: "m/44'/637'/0'/0'/0'",
    address: "0xeb663b681209e7087d681c5d3eed12aaa8e1915e7c87794542c3f96e94b3d3bf",
  },
  {
    chain: "sui",
    path: "m/44'/784'/0'/0'/0'",
    publicKey: "900b4d81eecea3df2f74b14200c4f4cf3f49afaca7a634ffd2cf6ff82bdaecf2",
    address: "0x5e93a736d04fbb25737aa40bee40171ef79f65fae833749e3c089fe7cc2161f1",
  },
] as const;

/** Public, claimed Bitcoin Movie Enigma solution: floflo777/open-crypto-puzzles#24. */
export const invalidChecksumPuzzle = {
  mnemonic:
    "path mad alien apology escape spare miss goddess leopard crime visit clock start first blade guard close barrel term screen matrix toy ghost shine",
  path: "m/84'/0'/0'/0/0",
  address: "bc1q94ecsn0qk8lap2gefrycnms3ruepy889z969a6",
  publicKey: "022c17f7486b4107b42a243a62e4d0919af3e8ee858a272319bffb0536486b9405",
  /** ethers 6.17.0 `HDNodeWallet.fromSeed` over the BIP39 PBKDF2 seed of the same words. */
  withPassphrase: {
    passphrase: " e\u0301 ",
    path: "m/84'/0'/0'/1/2",
    publicKey: "0248b84ccd2a9aefdd556e3550eb4dff2de903b2eef7718be305ddc9394f43a5ab",
  },
  /** The same words over SLIP-10 ed25519 to a Solana address, as bip_utils 2.9.3 walks them. */
  solana: {
    path: "m/44'/501'/0'/0'",
    address: "CLZRcJGxvfhGHyHFKnbKiEwgtcYSTfnE2v6v9Wk8e9pg",
  },
};

// Bitcoin test vectors
export const bitcoinTestVectors = {
  // Valid addresses for testing
  addresses: {
    p2pkh: {
      mainnet: "1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2",
      testnet: "mipcBbFg9gMiCh81Kj8tqqdgoZub1ZJRfn",
    },
    p2sh: {
      mainnet: "3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy",
      testnet: "2MzQwSSnBHWHqSAqtTVQ6v47XtaisrJa1Vc",
    },
  },
};

/**
 * `secp256k1TestVectors.privateKey` through ethers 6.17.0: `SigningKey` public keys and the
 * `Wallet` address.
 */
export const ethereumTestVectors = {
  privateKey: secp256k1TestVectors.privateKey,
  publicKey: "030947751e3022ecf3016be03ec77ab0ce3c2662b4843898cb068d74f698ccc8ad",
  publicKeyUncompressed:
    "040947751e3022ecf3016be03ec77ab0ce3c2662b4843898cb068d74f698ccc8ad75aa17564ae80a20bb044ee7a6d903e8e8df624b089c95d66a0570f051e5a05b",
  address: "0xCD2a3d9F938E13CD947Ec05AbC7FE734Df8DD826",
} as const;

/** Disposable key 1 through @solana/web3.js 1.98.4: the `Keypair.fromSeed` public key and address. */
export const solanaTestVectors = {
  /** `Keypair.fromSeed` over bytes 1 to 32, @solana/web3.js 1.99.0. */
  keypair: {
    seed: "0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20",
    json: "[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,121,181,86,46,143,230,84,249,64,120,177,18,232,169,139,167,144,31,133,58,230,149,190,215,224,227,145,11,173,4,150,100]",
    base58:
      "2Ana1pUpv2ZbMVkwF5FXapYeBEjdxDatLn7nvJkhgTSdZd8hbDHTd21as7EAsg7ypityqfsw2pMQKJcVDVcAEsd",
    publicKey: "79b5562e8fe654f94078b112e8a98ba7901f853ae695bed7e0e3910bad049664",
    address: "9C6hybhQ6Aycep9jaUnP6uL9ZYvDjUp1aSkFWPUFJtpj",
    /** Seed 1 to 32 beside another key's public half, which `fromSecretKey` refuses. */
    mismatched:
      "2Ana1pUpv2ZbMVkwF5FXapYeBEjdxDatLn7nvJkhgTSnQV3LRQndW62nHPq9Pg2aG6AAdDHsCpx9RA5NyDE9qdZ",
  },
  privateKey: "0000000000000000000000000000000000000000000000000000000000000001",
  publicKey: "4cb5abf6ad79fbf5abbccafcc269d85cd2651ed4b885b5869f241aedf0a5ba29",
  address: "6ASf5EcmmEHTgDJ4X4ZT5vT6iHVJBXPg5AN5YoTCpGWt",
} as const;

/**
 * PDAs and ATAs from @solana/web3.js 1.99.0 and @solana/spl-token 0.4.15, matched by @solana/kit
 * 8.6.0; `rust` holds the expected values of solana-address's own create_program_address test.
 */
export const solanaProgramAddressVectors = {
  programId: "BPFLoaderUpgradeab1e11111111111111111111111",
  found: [
    {
      seeds: [{ text: "helloWorld" }],
      address: "BkJopytB5Ah8hxg8A9joeGLjQxPVNigk1D8JDj5JkPqq",
      bump: 255,
    },
    {
      seeds: [{ text: "helloWorld" }, { address: "B9Lf9z5BfNPT4d5KMeaBFx8x1G4CULZYR1jA2kmxRDka" }],
      address: "68qXJFFrtaVPghLNwtMNt2U3yRKfj2CswagAhcqR72FA",
      bump: 253,
    },
    {
      seeds: [
        { text: "escrow" },
        { address: "9C6hybhQ6Aycep9jaUnP6uL9ZYvDjUp1aSkFWPUFJtpj" },
        { u64: "42" },
        { hex: "0700" },
        { hex: "01" },
        { hex: "ffffffff" },
      ],
      address: "BrQcc8JxM2yGYypeU885BmQ23CDeHgJXjBg4LTBoueGD",
      bump: 252,
    },
    { seeds: [], address: "DNKLRoKoM7XxX2iW1PTnqo6iP6CPpVDBgeN9hrpu2R2R", bump: 253 },
    {
      seeds: [{ text: "vault" }, { hex: "0000" }],
      address: "GHaK4eNegx4LxuSRMEuybwPkMVKdV97HtTSQMUDxwcn7",
      bump: 252,
    },
  ],
  /** Fifteen seeds of 32 bytes, seed i filled with byte i. */
  full: { address: "8arXiGZsqDfL6sNBdtpkdSKKtTYiRX7qweoMZG49D41n", bump: 255 },
  /** helloWorld with bump 0, off the curve though the canonical bump is 255. */
  zeroBump: {
    seeds: [{ text: "helloWorld" }],
    address: "7zMT2HzjBwWhRpYUgZ8ngN3Yajmyk5ij4h2BMZCJttwP",
  },
  /** Bump 255 puts these seeds on the curve, which web3.js refuses too. */
  onCurve: { seeds: [{ text: "vault" }, { hex: "0000" }], bump: 255 },
  rust: [
    { seeds: ["", "01"], address: "BwqrghZA2htAcqq8dzP1WDAhTXYTYWj7CHxF5j7TDBAe" },
    { seeds: ["e29889", "00"], address: "13yWmRpaTR4r5nAktwLqMpRNr28tnVUZw26rTvPSSB19" },
    {
      seeds: ["54616c6b696e67", "537175697272656c73"],
      address: "2fnQrngrQT4SeLcdToJAD96phoEjNL2man2kfRLCASVk",
    },
  ],
  token: {
    owner: "9C6hybhQ6Aycep9jaUnP6uL9ZYvDjUp1aSkFWPUFJtpj",
    mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    splToken: "FjCjyojZLVYVQ2dEdDKQx76msks96TdH9xqvc8BQ9UUx",
    token2022: "AHWqw6UbnmBi5MtTdkijNmBFZtBRj5WYk6Jz9AHWVs6T",
    /** The helloWorld PDA as owner, which spl-token takes only with allowOwnerOffCurve. */
    pdaOwner: "BkJopytB5Ah8hxg8A9joeGLjQxPVNigk1D8JDj5JkPqq",
    pdaOwned: "EZSkvnaLjYvQw4crJu2wb7gGAEDJoLXFvE14XVZU9Ae1",
  },
} as const;

/** Disposable key 1. */
export const litecoinTestVectors = {
  privateKey: "0000000000000000000000000000000000000000000000000000000000000001",
  publicKey: "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
  publicKeyHash: "751e76e8199196d454941c45d1b3a323f1433bd6",
  address: "LVuDpNCSSj6pQ7t9Pv6d6sUkLKoqDEVUnJ",
  /** Each format of the key, its prefix and program checked once with `@scure/base` 2.4.0. */
  addresses: {
    mainnet: {
      legacy: "LVuDpNCSSj6pQ7t9Pv6d6sUkLKoqDEVUnJ",
      p2sh: "MR8UQSBr5ULwWheBHznrHk2jxyxkHQu8vB",
      segwit: "ltc1qw508d6qejxtdg4y5r3zarvary0c5xw7kgmn4n9",
      p2wsh: "ltc1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3qmu8tk5",
      taproot: "ltc1pmfr3p9j00pfxjh0zmgp99y8zftmd3s5pmedqhyptwy6lm87hf5sszjagvq",
    },
    testnet: {
      legacy: "mrCDrCybB6J1vRfbwM5hemdJz73FwDBC8r",
      p2sh: "QdqJHJa9kv3x4AksVMTQAkD3122J1Pbb8p",
      segwit: "tltc1qw508d6qejxtdg4y5r3zarvary0c5xw7klfsuq0",
      p2wsh: "tltc1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3qsnr4fp",
      taproot: "tltc1pmfr3p9j00pfxjh0zmgp99y8zftmd3s5pmedqhyptwy6lm87hf5ssfaekn4",
    },
  },
  /**
   * ethers 6.17.0 `HDNodeWallet.fromPhrase` with the TREZOR passphrase at
   * `m/<purpose>'/2'/0'/1/2`: purpose, its address type, private key, public key.
   */
  hd: [
    [
      44,
      "legacy",
      "3282733e395ba097d4fd27e5200230627ab2ff5ee67e04dc04919c9d5d485600",
      "022da301385edaa8db654667235e83ee55efe5593fe68769d60818778f4288067e",
    ],
    [
      49,
      "p2sh",
      "76bc000dffb77db140f68da9772a375b35856b23d100f243059c037b52772232",
      "0377151352b1cef4760dfc15802d64472280b7a2b5462a3ffc0e1547f28a11b9c0",
    ],
    [
      84,
      "segwit",
      "44098b21e37b0032915f998ca37745222efd201f76b1b8f72004823232526c19",
      "0306255d1a2346537e2afb8ff0546f8e135640209df38a0e8da2652d4744ecf2c3",
    ],
    [
      86,
      "taproot",
      "9106c4220ad0ff7bcd2c01d9522c4eac4997d463bb75da3271acf7ac47ef7fef",
      "020d12c167a74f47363ca017c419cbed0f1d0b6921b20e76f102264f28410e88c1",
    ],
  ],
} as const;

/**
 * XRP Ledger vectors from ripple-keypairs 3.1.0 and xrpl 5.3.0. `master` is the genesis account
 * of the passphrase `masterpassphrase`; the other seeds carry the entropy 00 to 0f.
 */
export const xrplTestVectors = {
  seeds: {
    master: {
      seed: "snoPBrXtMeMyMHUVTgbuqAfg1SUTb",
      privateKey: "1acaaedece405b2a958212629e16f2eb46b153eee94cdd350fdeff52795525b7",
      publicKey: "0330e7fc9d56bb25d6893ba3f317ae5bcf33b3291bd63db32654a313222f7fd020",
      address: "rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh",
    },
    secp256k1: {
      seed: "sp6JdwovBCsiwnMhXuvZGZtPUoGVj",
      privateKey: "baa795362c6e48b9722325d0dcbd5a1e2cd4935c6cb12816daec50f87487bf84",
      publicKey: "0257cf4f3929f535518d624292d62ace47e9da563d7dfa7ea4c6bc24258ab467b7",
      address: "rU2k1U7W1xToQrFQW8gyWiXQFqVkJwrSn9",
    },
    ed25519: {
      seed: "sEdSJHdnVumf99WfaHTnU8DaQkx5Q4n",
      privateKey: "daa295beed4e2ee94c24015b56af626b4f21ef9f44f2b3d40fc41c90900a6bf1",
      publicKey: "ed951bf8b3b7c8aa4bc1b91790fc1b3ff7155cd729c2e6f038a93f5f3b9035dd85",
      address: "rGMTQpyhaDwWTqmw4dcYHj5NPJhtWNhtRW",
    },
  },
  /** The same seeds read under the other scheme, as `deriveKeypair` does with an algorithm. */
  crossed: {
    secp256k1AsEd25519: {
      seed: "sp6JdwovBCsiwnMhXuvZGZtPUoGVj",
      privateKey: "daa295beed4e2ee94c24015b56af626b4f21ef9f44f2b3d40fc41c90900a6bf1",
      publicKey: "ed951bf8b3b7c8aa4bc1b91790fc1b3ff7155cd729c2e6f038a93f5f3b9035dd85",
      address: "rGMTQpyhaDwWTqmw4dcYHj5NPJhtWNhtRW",
    },
    ed25519AsSecp256k1: {
      seed: "sEdSJHdnVumf99WfaHTnU8DaQkx5Q4n",
      privateKey: "baa795362c6e48b9722325d0dcbd5a1e2cd4935c6cb12816daec50f87487bf84",
      publicKey: "0257cf4f3929f535518d624292d62ace47e9da563d7dfa7ea4c6bc24258ab467b7",
      address: "rU2k1U7W1xToQrFQW8gyWiXQFqVkJwrSn9",
    },
  },
  secp256k1: {
    privateKey: secp256k1TestVectors.privateKey,
    publicKey: "030947751e3022ecf3016be03ec77ab0ce3c2662b4843898cb068d74f698ccc8ad",
    address: "rPbAjuQPsy9EsZ8bbW7vuehzFgkQuSbgDn",
  },
  ed25519: {
    privateKey: ed25519TestVectors.privateKey,
    publicKey: "edd75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a",
    address: "rGoMvPW8NFU9vkcAQVuFj9buMLjxhxRsVS",
  },
  /** Path, public key and address of `bip39TestVectors.mnemonic` through `Wallet.fromMnemonic`. */
  hd: [
    [
      "m/44'/144'/0'/0/0",
      "031d68bc1a142e6766b2bdfb006ccfe135ef2e0e2e94abb5cf5c9ab6104776fbae",
      "rHsMGQEkVNJmpGWs8XUBoTBiAAbwxZN5v3",
    ],
    [
      "m/44'/144'/0'/0/1",
      "038bf420b5271ada2d7479358ff98a29954cf18dc25155184aead05796da737e89",
      "r3AgF9mMBFtaLhKcg96weMhbbEFLZ3mx17",
    ],
    [
      "m/44'/144'/1'/0/0",
      "03ac5dad4e5953653175bf01d566788a3c4c1d101dfc5144a541244b0c68e10446",
      "rNAB7uPziNwZAkdzyeo6xRA9pKTsJxZ6td",
    ],
  ],
  /** X-address of `secp256k1.address`, a format `validateAddress` leaves to the classic one. */
  xAddress: "XVjUbnJUzL9Vb5zXMPdoFURPqGtaRzBkr5DuJfResXEzcKh",
} as const;

/** BIP39 reference wallets from near-seed-phrase 0.2.1, the last at the near-ledger-js default path. */
export const nearTestVectors = {
  wallets: [
    [
      "m/44'/397'/0'",
      "0c158d858a52316667d03d1d04aad51b3b542cd705215810629b78c501492fba",
      "5510e2b44cae6eb807e3e0e45d579dda058c274abcba15e5cb84636f5d1ee412",
      "ed25519:6j4b6zUaty6fD1awqcGCCU9JYGCWYUgdJhQrzfZhqE25",
    ],
    [
      "m/44'/397'/1'",
      "a20b5f6c6f2148bc42fe70cbfa5c367e95672c8bcffddfe4feb1f326dac40e4a",
      "3b93b03253b9715213ec314eb50ecc99d25602ccb5b059f91f51d24710d54326",
      "ed25519:51ZftJ8qPN8mJ3oqgQb3fqPbotQVZfTC4mxLgwz34FTK",
    ],
    [
      "m/44'/397'/0'/0'/1'",
      "f91834d6b845460fe0e9929bff2fbf564b6a9e4b0453af77c0141220ab519942",
      "c571e33e2e36c2c728d617ea77a88e2320c8697eac8b463adfc0128b96825cbf",
      "ed25519:EHk3HArKPRpX7564aTMD7VJdbQRoWA9JvJaEvbta2iSz",
    ],
  ],
} as const;

/** BIP39 wallets from @cosmjs/amino 0.39.0 under three prefixes. */
export const cosmosTestVectors = {
  wallets: [
    [
      "m/44'/118'/0'/0/0",
      "c4a48e2fce1481cd3294b4490f6678090ea98d3d0e5cd984558ab0968741b104",
      "024f4e2ad99c34d60b9ba6283c9431a8418af8673212961f97a77b6377fcd05b62",
      "cosmos19rl4cm2hmr8afy4kldpxz3fka4jguq0auqdal4",
      "osmo19rl4cm2hmr8afy4kldpxz3fka4jguq0a5m7df8",
      "celestia19rl4cm2hmr8afy4kldpxz3fka4jguq0ad2ud9c",
    ],
    [
      "m/44'/118'/0'/0/1",
      "c9ba8e1818baf4ceb063420dcedc7a482056a1580e4dbe797af3484aff7b8651",
      "03a9a0776157f1dee1fe2d65628747059a8796de9a379f3015c4dcf483f64840a6",
      "cosmos1jrkmdcwgq94uaamx6zax2luewlhf7u4kucx3kz",
      "osmo1jrkmdcwgq94uaamx6zax2luewlhf7u4k5r4pqs",
      "celestia1jrkmdcwgq94uaamx6zax2luewlhf7u4kdjhpv0",
    ],
    [
      "m/44'/118'/1'/0/0",
      "3992639e9c460fa71cde7fba107fb9d344ee312293a307fbf9d086e1d535742c",
      "02b74657437c7b173c2f4e442f1c863b24857fa97283385c5ec172ff63ff18b7be",
      "cosmos1tehv5km5e9y706rc2gzk9yyun9dljjjnvyt3u0",
      "osmo1tehv5km5e9y706rc2gzk9yyun9dljjjnylcp2a",
      "celestia1tehv5km5e9y706rc2gzk9yyun9dljjjnaw6pxz",
    ],
  ],
  /** `secp256k1TestVectors.publicKeyCompressed` as cosmjs `pubkeyToAddress` writes it. */
  fixtureAddress: "cosmos17lhf4defwy62pnx8du74p62daut53rev66jw7a",
  /** `toBech32` from @cosmjs/encoding over the bytes 1, 2, 3 and on: 32, 21 and none of them. */
  contractAddress: "cosmos1qypqxpq9qcrsszg2pvxq6rs0zqg3yyc5z5tpwxqergd3c8g7rusqqlvp8l",
  shortAddress: "cosmos1qypqxpq9qcrsszg2pvxq6rs0zqg3yyc5z56fjcee",
  emptyAddress: "cosmos1550dq7",
} as const;

/**
 * The first `MnemonicKey` example of @terra-money/terra.js 3.1.10, on its default coin type 330.
 * The public key is its base64 `SimplePublicKey` in hex, the address bip_utils 2.9.3 writes for it.
 */
export const terraTestVectors = {
  mnemonic:
    "wonder caution square unveil april art add hover spend smile proud admit modify old copper throw crew happy nature luggage reopen exhibit ordinary napkin",
  publicKey: "02cf7ed0b5832538cd89b55084ce93399b186e381684b31388763801439cbdd20a",
  address: "terra1jnzv225hwl3uxc5wtnlgr8mwy6nlt0vztv3qqm",
} as const;

/** Accounts by @polkadot/keyring 14.0.3, ed25519 over `bip39TestVectors.mnemonic`, SS58 0, 2 and 42. */
export const polkadotTestVectors = {
  wallets: [
    [
      "m",
      "9125f505bdef2cb5825b9931769316d3e2f22150786489a04f39b434ec9fb294",
      "14HKDhPM8fr6JB9yk9TGZTsBUdk8WJq1AiMbi1YAzUarv1Jp",
      "FrdjgU9uFbYcHxuZDDKKGQ2mc2icg63YbTrwNpmvBmqUojH",
      "5FM25N8HGtacre9TnWQGRK32d1kUp1Gs6Dd7YiYpSPZLjmj6",
    ],
    [
      "//polkadot//0",
      "9dfc8b8d14658a3bb2c29486ab05756bbd5ae97dbe2d59cfae97e7b1b8f8c8a1",
      "14a9YHn5Mast138yujPzW3NKQw83fZS2gN2QQPmsZAf5NC8U",
      "G9U4Grt8AdLK9wuioA3FquAhuQdmvh54F8fdm4UUsr3vunF",
      "5FdrPxX1VocQZW8Tx6LzMtYAZK8PyFstbsHvF6nX15dZBm9V",
    ],
    [
      "//0",
      "ae2e7e24f9c4e876543384bcae70564d0f71ddb3c4c1a038073ef85d5b8dc972",
      "14wP9JdKnjMX4TNGnURuCUgZk27tvjFAEoo7mTyJLLNsqeJp",
      "GWhfHi8ZK6yNaBCbYBwxHDR2zQV36WCcguNzqFuG3ZrQN4Z",
      "5G15zyNFvx63cvMkpqNu4KrQtQ8FERh2AK4dcAywnFMMf5nB",
    ],
    [
      "//1",
      "5b845af7928306776b5317741e9fec44741ee56f837fd92c51a05c5ddbb0f1b0",
      "134zgAZhE51E5FPYiu3ncedPL1PmoGRHFzQHCoP2sYsgerQ1",
      "EeKC9eVzekgPNCUXxoqNTAEcygMudgKdsWYSAfdoG4fDcT9",
      "5E8hXqJdNHjkdiP2mFznUVoEUPQ86xs9BVfo3WPgKTrAUPcA",
    ],
    [
      `//${"x".repeat(40)}`,
      "5e7eff08792065f0bda465fea7070cea92a4e284e8b6e3a0cc6240226a918ba4",
      "138uEAMvQiU5HSw5zVpueEBmvQsJeTGmwkeFqpMDMKVixr5D",
      "EiDk9SjBJDXbZk1oZaxQ2idDP9tkpXpKdkX5BdpH2ghXdAE",
      "5ECc5q6rYwCbquva2rmuW5Md4nsex9idsFumgXMroEUCnepW",
    ],
  ],
  rootSeed: "4ed8d4b17698ddeaa1f1559f152f87b5d472f725ca86d341bd0276f1b61197e2",
  passphrasePublicKey: "80e6e21d267e282fa99aa8c3395baad684f265d52079b7b70e335818fbbf7c40",
  /** `ed25519TestVectors.publicKey` under the prefixes 0, 2, 42 and 16383. */
  fixtureAddresses: [
    [0, "15sND1xy2556eoAx6eGV6zkURiPJ9T9qJ8XMDHsYTuZezp7f"],
    [2, "HSgj13mnepYxuysui2XroHKigftFpQsg1dcSfA9PckdZJW4"],
    [42, "5Gw54ghuAHodDGAS91DUxqvKa6PeT9bhDdns3ztBupY8pSyn"],
    [16_383, "yNaCRxx8uFM7AMC4JC63m7Z3Me46RXfLrAK3ZYc4FCJHChaHn"],
  ],
} as const;

/**
 * Accounts by @polkadot/util-crypto 14.0.3, `keyFromPath` on sr25519 over the BIP39 mnemonic:
 * path, public key, key half of the secret, SS58 0, 2 and 42. Soft steps there draw a random nonce.
 */
export const polkadotSr25519TestVectors = {
  wallets: [
    [
      "m",
      "66933bd1f37070ef87bd1198af3dacceb095237f803f3d32b173e6b425ed7972",
      "701936e0e7d812861f173d366507a35056421839bda656a94ebf9eb70b1d666b",
      "13KVd4f2a4S5pLp4gTTFezyXdPWx27vQ9vS6xBXJ9yWVd7xo",
      "Etp93jqLeBY8TczVXDJQoWNvMoY8VBSXoYNBYou5ghUBeC1",
      "5EPCUjPxiHAcNooYipQFWr9NmmXJKpNG5RhcntXwbtUySrgH",
    ],
    [
      "//polkadot//0",
      "68852a8ff5ad05623064600d5c02f33fc6546a30e698127fcc05f987d9e4ca38",
      "401e9149591f46c69e017aa11c9b934b4de4e193c2c0fc0e9ae6692fc3206474",
      "13N3YF2JiKJsHjoEkAesZgiSGa19RgDrzvzx7pJvhR9UAiCH",
      "EwN4E77Uu4KbrcAZEQvKVFHZYHjY3UuNp7DMBbXd8LSjYYK",
      "5ERkPumErY3PrCninXbsRXtHQx1VjNfivSGTxXKa9L7wzPfD",
    ],
    [
      "//0",
      "5244eb2b8a9f975c603485c5a76eeec41fdad88aa6ef204b7c56691940ad1671",
      "208c2ccf218c793ecd08f6f9ce0698524e536f5d19103fe584bf6d7fffb7f87d",
      "12rsQBSiizNCu3dZDshfkVwB34XDwiqyVQJP6URvGo31YGdp",
      "ESBvAXXVa7fDASV2wTiWJU2L2op4671sHQeKqiXCWDz6uGu",
      "5DvaFrBesD6jTWd3GEefcM72BSXaFRHqQuZtwBSZii1VMnuP",
    ],
    [
      `//${"x".repeat(40)}`,
      "d0916aa196c0ba2b9439533980246f01b4e9c7f9c19776ce3dae3e46c0481d18",
      "30db47126485b40f044e26fa8da5b4435b0bc44532c9fb54a2796a1951b22f44",
      "15iUA9g1QS42ZMHw6jtoYRMDLKbtiPXuAXVkZWLZCWS2oZ6p",
      "HHng8kpB1oUsU6ruoerJDt4dHtUpknwYQc1nsdA8Dd1NDiX",
      "5GnB1pQwYenZ7pHR96qoQGX4UhcF25ym62mGQDMCeRQWdCLj",
    ],
    [
      "/0",
      "0c4f096369eaeea12066045a810c9e5ea73b81d420c1b606324050ec477ab676",
      "f88bdf08b4d8be4bc493661b1d88fc1fdfa2911f30ed48b5373fd7d1c9e27522",
      "1H946gSKhhSKfnXR8ekj9EDH4DCzfSB8zAVfG3GtfauiuaQ",
      "CrTa5mF6HStdnbTECQoUwm4a2Vo72hDWsGktdKspNmtHUJG",
      "5CLqumRNTvRxt8n1TVbkazQ4RSDZJMt34VS1Vy3vLaZPYJom",
    ],
    [
      "//polkadot/0",
      "c2cb78846562cdbf41fcd022f38316e050829010e4805a2658b8e0a59eb3312b",
      "c0a3ce46e962d9aadce0ac9eecc64d5a8c7c95bab7e06827ef23423d6083b662",
      "15QQjX54qES39Qp8cGuNrmNQn6sPH9Zon2kc91PK49gyWiZN",
      "GyjFW9sbpBVTXd4RLfRcZuG559yPWpr9ursNNfuyrsx5VQa",
      "5GU7bBozyTAZhsocedrNicYFvUsjar1fhY27yiPxW4fTLDKr",
    ],
    [
      "/soft//hard",
      "22a4b002522d29238e8b228ed863c57e50d958ad1d6987be5dbd7263a5ac716d",
      "30b0e1c54c19289e5dd107186b9d935fb046e71158ad4eb28729d1fb3bd4c145",
      "1nRYvsXYkUCCZKKtDci4qMF3BmYx96xQyMxRDVfiafkK37D",
      "DMk4uxLKLDeWg8FhHNkpdt6LA494WMznrUDeanGeHriswp4",
      "5Cr8QbcTgyCim2JovaZhvgX6BZmuFqYpLUdUFvWKAVeE8bYJ",
    ],
    [
      "/1/2",
      "8c31d285c60a02dd9ec8e8fa6169a96bdfe6038eb0c4d5e59eabf7901940a610",
      "70e535140530494a7115c6558a06fe84d9a12d36a97a83acae51f6a088034a49",
      "14ApWF6Ma3jKisvETSrTLuLzhJxyWRH23ohWh3zkPgwM7E2k",
      "Fk92EBALdUn2zjAGWcW6hsqzHFZcnY4RgomvRHMKQ8KfgSD",
      "5FEXMuqHiGTrHLuiVooTCkWqqgyKp7isyJy2Xm1PqbupvYB4",
    ],
  ],
  /** The whole 64-byte secret at `//polkadot//0`, hard all the way down. */
  hardSecret:
    "401e9149591f46c69e017aa11c9b934b4de4e193c2c0fc0e9ae6692fc32064741fde894a2d3ce875619c3e49cc78e0e23da60d4f2dcc0e1d2f24de00426e9f00",
  /** Its mini secret, by schnorrkel 0.11.5 `hard_derive_mini_secret_key` folded as sp-core does. */
  hardSeed: "02fee3fe0acebc6a64313cb4df1e3bf62daf42e16375d5d5398c396c7316474d",
  /** `subkey inspect` of the dev phrase at `//Alice`, as the Substrate docs print it. */
  alice: {
    mnemonic: "bottom drive obey lake curtain smoke basket hold race lonely fit walk",
    seed: "e5be9a5092b81bca64be81d212e7f2f9eba183bb7a90954f7b76361f6edb5c0a",
    publicKey: "d43593c715fdd31c61141abd04a99fd6822c8558854ccde39a5684e7a56da27d",
    address: "5GrwvaEF5zXb26Fz9rcQpDWS57CtERHpNehXCPcNoHGKutQY",
  },
  passphrasePublicKey: "baa4036a6b212012c67b91fd47c2e3e64b65bbd538969544c71b2f905227374c",
  /** `ed25519TestVectors.privateKey` read as a mini secret: `sr25519PairFromSeed`. */
  key: {
    publicKey: "44a996beb1eef7bdcab976ab6d2ca26104834164ecf28fb375600576fcc6eb0f",
    secret:
      "307c83864f2833cb427a2ef1c00a013cfdff2768d980c0a3a520f006904de94f9b4f0afe280b746a778684e75442502057b7473a03f08f96f5a38e9287e01f8f",
  },
} as const;

/**
 * Disposable key 1 through @stellar/stellar-sdk 17.1.0. The HD rows are SEP-0005 test case 1, the
 * SDK derives the same keys.
 */
export const stellarTestVectors = {
  privateKey: "0000000000000000000000000000000000000000000000000000000000000001",
  publicKey: "4cb5abf6ad79fbf5abbccafcc269d85cd2651ed4b885b5869f241aedf0a5ba29",
  address: "GBGLLK7WVV47X5NLXTFPZQTJ3BONEZI62S4ILNMGT4SBV3PQUW5CTECA",
  /** The same key as a secret seed StrKey, which is not an address. */
  secret: "SAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD24K",
  hd: {
    mnemonic: "illness spike retreat truth genius clock brain pass fit cave bargain toe",
    /** Path, the private key at it, the account StrKey. */
    accounts: [
      [
        "m/44'/148'/0'",
        "4d691bc19b44a1383b1a0a130aaca3e05c3c1a371dbe45930ef9b761f7a74691",
        "GDRXE2BQUC3AZNPVFSCEZ76NJ3WWL25FYFK6RGZGIEKWE4SOOHSUJUJ6",
      ],
      [
        "m/44'/148'/1'",
        "88f296c601bafd56fd19d1856ee46670b9e2c87db0455ca792b5d8d588a353f1",
        "GBAW5XGWORWVFE2XTJYDTLDHXTY2Q2MO73HYCGB3XMFMQ562Q2W2GJQX",
      ],
      [
        "m/44'/148'/2'",
        "c085ac991481ef8e847eef47e53f6e0df51ab1673d707d5d85ad441803a6459b",
        "GAY5PRAHJ2HIYBYCLZXTHID6SPVELOOYH2LBPH3LD4RUMXUW3DOYTLXW",
      ],
    ],
  },
  /** A muxed account and a contract StrKey the Stellar SDK accepts, both valid addresses. */
  muxedAddress: "MA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVAAAAAAAAAAAAAJLK",
  contractAddress: "CA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJUWDA",
} as const;

/** Disposable key 1, dcrd stdaddr v4.1.2. */
export const decredTestVectors = {
  privateKey: "00".repeat(31) + "01",
  publicKey: "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
  addresses: {
    mainnet: "DsmcYVbP1Nmag2H4AS17UTvmWXmGeA7nLDx",
    testnet: "TsmfmUitQApgnNxQypdGd2x36djCCpDpERU",
  },
  uncompressedAddresses: {
    mainnet: "DsbnCMAYV13buumdjHuwiJeJWZWvgjZRTbE",
    testnet: "TsbqRLJ3so6i2GSzYgY6rsfa6fUrFMfSDJD",
  },
} as const;

/**
 * Bitcoin Cash P2PKH in CashAddr. `prize` is RetiredCoder's mini-puzzle for puzzle 130: its key
 * hashes to the same hash160 as `1Fo65aKq8s8iquMt6weF1rku1moWVEd5Ua`. Key 1 carries the address
 * libraries quote for `1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH`.
 */
export const bitcoinCashTestVectors = {
  prize: {
    privateKey: "33e7665705359f04f28b88cf897c603c9".padStart(64, "0"),
    publicKeyHash: "a24922852051a9002ebf4c864a55acb75bb4cf75",
    address: "bitcoincash:qz3yjg59ypg6jqpwhaxgvjj44jm4hdx0w5wsxw2qez",
    bitcoinAddress: "1Fo65aKq8s8iquMt6weF1rku1moWVEd5Ua",
  },
  keyOne: {
    privateKey: "00".repeat(31) + "01",
    publicKey: "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
    address: "bitcoincash:qp63uahgrxged4z5jswyt5dn5v3lzsem6cy4spdc2h",
  },
  /**
   * Trezor's device tests on its default seed, twelve times `all`.
   * @see https://github.com/trezor/trezor-firmware/blob/main/tests/device_tests/bitcoin/test_getaddress.py
   */
  hd: {
    mnemonic: Array.from({ length: 12 }, () => "all").join(" "),
    addresses: [
      ["m/44'/145'/0'/0/0", "bitcoincash:qr08q88p9etk89wgv05nwlrkm4l0urz4cyl36hh9sv"],
      ["m/44'/145'/0'/0/1", "bitcoincash:qr23ajjfd9wd73l87j642puf8cad20lfmqdgwvpat4"],
      ["m/44'/145'/0'/1/0", "bitcoincash:qzc5q87w069lzg7g3gzx0c8dz83mn7l02scej5aluw"],
    ],
  },
  /**
   * The spec's encoding table: type, address, hash, over every hash size and four prefixes.
   * @see https://github.com/bitcoincashorg/bitcoincash.org/blob/master/spec/cashaddr.md
   */
  spec: [
    [
      0,
      "bitcoincash:qr6m7j9njldwwzlg9v7v53unlr4jkmx6eylep8ekg2",
      "f5bf48b397dae70be82b3cca4793f8eb2b6cdac9",
    ],
    [
      1,
      "bchtest:pr6m7j9njldwwzlg9v7v53unlr4jkmx6eyvwc0uz5t",
      "f5bf48b397dae70be82b3cca4793f8eb2b6cdac9",
    ],
    [
      1,
      "pref:pr6m7j9njldwwzlg9v7v53unlr4jkmx6ey65nvtks5",
      "f5bf48b397dae70be82b3cca4793f8eb2b6cdac9",
    ],
    [
      15,
      "prefix:0r6m7j9njldwwzlg9v7v53unlr4jkmx6ey3qnjwsrf",
      "f5bf48b397dae70be82b3cca4793f8eb2b6cdac9",
    ],
    [
      0,
      "bitcoincash:q9adhakpwzztepkpwp5z0dq62m6u5v5xtyj7j3h2ws4mr9g0",
      "7adbf6c17084bc86c1706827b41a56f5ca32865925e946ea",
    ],
    [
      1,
      "bchtest:p9adhakpwzztepkpwp5z0dq62m6u5v5xtyj7j3h2u94tsynr",
      "7adbf6c17084bc86c1706827b41a56f5ca32865925e946ea",
    ],
    [
      1,
      "pref:p9adhakpwzztepkpwp5z0dq62m6u5v5xtyj7j3h2khlwwk5v",
      "7adbf6c17084bc86c1706827b41a56f5ca32865925e946ea",
    ],
    [
      15,
      "prefix:09adhakpwzztepkpwp5z0dq62m6u5v5xtyj7j3h2p29kc2lp",
      "7adbf6c17084bc86c1706827b41a56f5ca32865925e946ea",
    ],
    [
      0,
      "bitcoincash:qgagf7w02x4wnz3mkwnchut2vxphjzccwxgjvvjmlsxqwkcw59jxxuz",
      "3a84f9cf51aae98a3bb3a78bf16a6183790b18719126325bfc0c075b",
    ],
    [
      1,
      "bchtest:pgagf7w02x4wnz3mkwnchut2vxphjzccwxgjvvjmlsxqwkcvs7md7wt",
      "3a84f9cf51aae98a3bb3a78bf16a6183790b18719126325bfc0c075b",
    ],
    [
      1,
      "pref:pgagf7w02x4wnz3mkwnchut2vxphjzccwxgjvvjmlsxqwkcrsr6gzkn",
      "3a84f9cf51aae98a3bb3a78bf16a6183790b18719126325bfc0c075b",
    ],
    [
      15,
      "prefix:0gagf7w02x4wnz3mkwnchut2vxphjzccwxgjvvjmlsxqwkc5djw8s9g",
      "3a84f9cf51aae98a3bb3a78bf16a6183790b18719126325bfc0c075b",
    ],
    [
      0,
      "bitcoincash:qvch8mmxy0rtfrlarg7ucrxxfzds5pamg73h7370aa87d80gyhqxq5nlegake",
      "3173ef6623c6b48ffd1a3dcc0cc6489b0a07bb47a37f47cfef4fe69de825c060",
    ],
    [
      1,
      "bchtest:pvch8mmxy0rtfrlarg7ucrxxfzds5pamg73h7370aa87d80gyhqxq7fqng6m6",
      "3173ef6623c6b48ffd1a3dcc0cc6489b0a07bb47a37f47cfef4fe69de825c060",
    ],
    [
      1,
      "pref:pvch8mmxy0rtfrlarg7ucrxxfzds5pamg73h7370aa87d80gyhqxq4k9m7qf9",
      "3173ef6623c6b48ffd1a3dcc0cc6489b0a07bb47a37f47cfef4fe69de825c060",
    ],
    [
      15,
      "prefix:0vch8mmxy0rtfrlarg7ucrxxfzds5pamg73h7370aa87d80gyhqxqsh6jgp6w",
      "3173ef6623c6b48ffd1a3dcc0cc6489b0a07bb47a37f47cfef4fe69de825c060",
    ],
    [
      0,
      "bitcoincash:qnq8zwpj8cq05n7pytfmskuk9r4gzzel8qtsvwz79zdskftrzxtar994cgutavfklv39gr3uvz",
      "c07138323e00fa4fc122d3b85b9628ea810b3f381706385e289b0b25631197d194b5c238beb136fb",
    ],
    [
      1,
      "bchtest:pnq8zwpj8cq05n7pytfmskuk9r4gzzel8qtsvwz79zdskftrzxtar994cgutavfklvmgm6ynej",
      "c07138323e00fa4fc122d3b85b9628ea810b3f381706385e289b0b25631197d194b5c238beb136fb",
    ],
    [
      1,
      "pref:pnq8zwpj8cq05n7pytfmskuk9r4gzzel8qtsvwz79zdskftrzxtar994cgutavfklv0vx5z0w3",
      "c07138323e00fa4fc122d3b85b9628ea810b3f381706385e289b0b25631197d194b5c238beb136fb",
    ],
    [
      15,
      "prefix:0nq8zwpj8cq05n7pytfmskuk9r4gzzel8qtsvwz79zdskftrzxtar994cgutavfklvwsvctzqy",
      "c07138323e00fa4fc122d3b85b9628ea810b3f381706385e289b0b25631197d194b5c238beb136fb",
    ],
    [
      0,
      "bitcoincash:qh3krj5607v3qlqh5c3wq3lrw3wnuxw0sp8dv0zugrrt5a3kj6ucysfz8kxwv2k53krr7n933jfsunqex2w82sl",
      "e361ca9a7f99107c17a622e047e3745d3e19cf804ed63c5c40c6ba763696b98241223d8ce62ad48d863f4cb18c930e4c",
    ],
    [
      1,
      "bchtest:ph3krj5607v3qlqh5c3wq3lrw3wnuxw0sp8dv0zugrrt5a3kj6ucysfz8kxwv2k53krr7n933jfsunqnzf7mt6x",
      "e361ca9a7f99107c17a622e047e3745d3e19cf804ed63c5c40c6ba763696b98241223d8ce62ad48d863f4cb18c930e4c",
    ],
    [
      1,
      "pref:ph3krj5607v3qlqh5c3wq3lrw3wnuxw0sp8dv0zugrrt5a3kj6ucysfz8kxwv2k53krr7n933jfsunqjntdfcwg",
      "e361ca9a7f99107c17a622e047e3745d3e19cf804ed63c5c40c6ba763696b98241223d8ce62ad48d863f4cb18c930e4c",
    ],
    [
      15,
      "prefix:0h3krj5607v3qlqh5c3wq3lrw3wnuxw0sp8dv0zugrrt5a3kj6ucysfz8kxwv2k53krr7n933jfsunqakcssnmn",
      "e361ca9a7f99107c17a622e047e3745d3e19cf804ed63c5c40c6ba763696b98241223d8ce62ad48d863f4cb18c930e4c",
    ],
    [
      0,
      "bitcoincash:qmvl5lzvdm6km38lgga64ek5jhdl7e3aqd9895wu04fvhlnare5937w4ywkq57juxsrhvw8ym5d8qx7sz7zz0zvcypqscw8jd03f",
      "d9fa7c4c6ef56dc4ff423baae6d495dbff663d034a72d1dc7d52cbfe7d1e6858f9d523ac0a7a5c34077638e4dd1a701bd017842789982041",
    ],
    [
      1,
      "bchtest:pmvl5lzvdm6km38lgga64ek5jhdl7e3aqd9895wu04fvhlnare5937w4ywkq57juxsrhvw8ym5d8qx7sz7zz0zvcypqs6kgdsg2g",
      "d9fa7c4c6ef56dc4ff423baae6d495dbff663d034a72d1dc7d52cbfe7d1e6858f9d523ac0a7a5c34077638e4dd1a701bd017842789982041",
    ],
    [
      1,
      "pref:pmvl5lzvdm6km38lgga64ek5jhdl7e3aqd9895wu04fvhlnare5937w4ywkq57juxsrhvw8ym5d8qx7sz7zz0zvcypqsammyqffl",
      "d9fa7c4c6ef56dc4ff423baae6d495dbff663d034a72d1dc7d52cbfe7d1e6858f9d523ac0a7a5c34077638e4dd1a701bd017842789982041",
    ],
    [
      15,
      "prefix:0mvl5lzvdm6km38lgga64ek5jhdl7e3aqd9895wu04fvhlnare5937w4ywkq57juxsrhvw8ym5d8qx7sz7zz0zvcypqsgjrqpnw8",
      "d9fa7c4c6ef56dc4ff423baae6d495dbff663d034a72d1dc7d52cbfe7d1e6858f9d523ac0a7a5c34077638e4dd1a701bd017842789982041",
    ],
    [
      0,
      "bitcoincash:qlg0x333p4238k0qrc5ej7rzfw5g8e4a4r6vvzyrcy8j3s5k0en7calvclhw46hudk5flttj6ydvjc0pv3nchp52amk97tqa5zygg96mtky5sv5w",
      "d0f346310d5513d9e01e299978624ba883e6bda8f4c60883c10f28c2967e67ec77ecc7eeeaeafc6da89fad72d11ac961e164678b868aeeec5f2c1da08884175b",
    ],
    [
      1,
      "bchtest:plg0x333p4238k0qrc5ej7rzfw5g8e4a4r6vvzyrcy8j3s5k0en7calvclhw46hudk5flttj6ydvjc0pv3nchp52amk97tqa5zygg96mc773cwez",
      "d0f346310d5513d9e01e299978624ba883e6bda8f4c60883c10f28c2967e67ec77ecc7eeeaeafc6da89fad72d11ac961e164678b868aeeec5f2c1da08884175b",
    ],
    [
      1,
      "pref:plg0x333p4238k0qrc5ej7rzfw5g8e4a4r6vvzyrcy8j3s5k0en7calvclhw46hudk5flttj6ydvjc0pv3nchp52amk97tqa5zygg96mg7pj3lh8",
      "d0f346310d5513d9e01e299978624ba883e6bda8f4c60883c10f28c2967e67ec77ecc7eeeaeafc6da89fad72d11ac961e164678b868aeeec5f2c1da08884175b",
    ],
    [
      15,
      "prefix:0lg0x333p4238k0qrc5ej7rzfw5g8e4a4r6vvzyrcy8j3s5k0en7calvclhw46hudk5flttj6ydvjc0pv3nchp52amk97tqa5zygg96ms92w6845",
      "d0f346310d5513d9e01e299978624ba883e6bda8f4c60883c10f28c2967e67ec77ecc7eeeaeafc6da89fad72d11ac961e164678b868aeeec5f2c1da08884175b",
    ],
  ],
  /** Checksums that hold under `bitcoincash` over payloads Bitcoin Cash Node pays to, from the CashTokens CHIP. */
  mainnet: [
    "bitcoincash:zr6m7j9njldwwzlg9v7v53unlr4jkmx6eycnjehshe",
    "bitcoincash:ppawqn2h74a4t50phuza84kdp3794pq3ccvm92p8sh",
    "bitcoincash:rpawqn2h74a4t50phuza84kdp3794pq3cct3k50p0y",
    "bitcoincash:pvqqqqqqqqqqqqqqqqqqqqqqzg69v7ysqqqqqqqqqqqqqqqqqqqqqpkp7fqn0",
    "bitcoincash:rvqqqqqqqqqqqqqqqqqqqqqqzg69v7ysqqqqqqqqqqqqqqqqqqqqqn9alsp2y",
  ],
} as const;

/** Bitcoin SV vectors from the BSV Blockchain SDKs, published there as WIF and compact base64. */
export const bitcoinSVTestVectors = {
  keyOne: {
    privateKey: "00".repeat(31) + "01",
    publicKey: "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
    address: "1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH",
    testnetAddress: "mrCDrCybB6J1vRfbwM5hemdJz73FwDBC8r",
  },
  /** A script hash address; the node decodes it, but Genesis rejects every payment to it. */
  p2shAddress: "3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy",
  /**
   * BIP44 keys under SLIP-0044 coin type 236, from bsv-sdk 2.4.0 (py-sdk).
   * @see https://github.com/bsv-blockchain/py-sdk/blob/c16fd32814a0a2c23588f140446069acdb7b5b5e/tests/bsv/hd/test_hd.py
   */
  hd: {
    mnemonic:
      "chief december immune nominee forest scheme slight tornado cupboard post summer program",
    wifs: [
      ["m/44'/236'/0'/0/0", "L4toENSefoBpDJcfGAwrSMcyqBNmfSYjgkAP2qeNujw5oPQGvNtM"],
      ["m/44'/236'/0'/0/1", "KzwYj8kMuNqmxLModB1nyPoZjPskCqPXJHf6oUdpHkBK6ZgDUoHE"],
    ],
  },
} as const;

/**
 * Bitcoin Gold vectors from the node's own tests at BTCGPU v0.21.3.
 * @see https://github.com/BTCGPU/BTCGPU/blob/1b85f0953725812dedcfc5a7ac077c16d419e4ba/test/functional/rpc_signmessage.py
 * @see https://github.com/BTCGPU/BTCGPU/blob/1b85f0953725812dedcfc5a7ac077c16d419e4ba/src/test/data/key_io_valid.json
 */
export const bitcoinGoldTestVectors = {
  /**
   * A testnet key from the node's own tests. The mainnet addresses re-encode the hash160 of
   * `address` with the reference base58 and bech32 encoders under Bitcoin Gold's version byte and
   * `btg` prefix.
   */
  wallet: {
    wif: "cUeKHd5orzT3mz8P9pxyREHfsWtVfgsfDjiZZBcjUBAaGk1BTj7N",
    privateKey: "d2b8a0116d641fe7d3036f8464628fb595b480414c13a301b3d4038c811c28b0",
    publicKey: "03c150061989643d77162902b725409087959f15914649d4f06b6cc3f8c87bb238",
    address: "mpLQjfK79b7CCV4VMJWEWAj5Mpx8Up5zxB",
    segwitTestnetAddress: "tbtg1qvza2pay5kwxw8j2qm6n87wqym3fdr7u53wjd8n",
    legacyAddress: "GSfNrjZ5KRHEVqtAZgBy71reR19GaCw5Lc",
    p2shAddress: "AMqi6hwDz9e94pUg8CiXrYz11kuYZTqgKB",
    segwitAddress: "btg1qvza2pay5kwxw8j2qm6n87wqym3fdr7u5xu3y5e",
  },
  /** Addresses the node decodes, one per format and network. */
  mainnet: [
    "GUHcigT74ggLsmbxHFTLfn2ZUNJUWiXaMG",
    "Aa6QUX6pRcncJN7vm7FG8vsy62gyKuANy6",
    "btg1q5cuatynjmk4szh40mmunszfzh7zrc5xmn8padv",
    "btg1qkw7lz3ahms6e0ajv27mzh7g62tchjpmve4afc29u7w49tddydy2s2vtjh5",
  ],
  testnet: [
    "mhJuoGLgnJC8gdBgBzEigsoyG4omQXejPT",
    "2N5VpzKEuYvZJbmg6eUNGnfrrD1ir92FWGu",
    "tbtg1q74fxwnvhsue0l8wremgq66xzvn48jlc5fkf03n",
    "tbtg1qpt7cqgq8ukv92dcraun9c3n0s3aswrt62vtv8nqmkfpa2tjfghes7zflt9",
  ],
  /** Witness v1 and v2 outputs the node decodes but Bitcoin Gold consensus never protected. */
  unprotected: [
    "btg1p5rgvqejqh9dh37t9g94dd9cm8vtqns7dndgj423egwggsggcdzms7pg7wc",
    "btg1zr4pqk06j6k",
  ],
} as const;

/**
 * Dogecoin vectors from the node's own tests at Dogecoin Core v1.14.9, whose WIFs decode under
 * version byte `0x9e`.
 * @see https://github.com/dogecoin/dogecoin/blob/e0a1c157791544e818c901bd9341896965afbf9d/src/test/key_tests.cpp
 * @see https://github.com/dogecoin/dogecoin/blob/e0a1c157791544e818c901bd9341896965afbf9d/src/test/data/base58_keys_valid.json
 * @see https://github.com/LedgerHQ/ledger-live/blob/b3ffa2f4bf735f2cfeed2a8028ea92d4bc3588e3/libs/coin-modules/coin-bitcoin/src/constants.ts
 */
export const dogecoinTestVectors = {
  /** `strSecret1` and `strSecret2` with the addresses the node gives each key, both encodings. */
  keys: [
    {
      wif: "6JFPe8b4jbpup7petSB98M8tcaqXCigji8fGrC8bEbbDQxQkQ68",
      privateKey: "0f6055b44781882c04d6683d8e11a8282d068ef139a78f9d45e9ba290d1ce25f",
      address: "DSpgzjPyfQB6ZzeSbMWpaZiTTxGf2oBCs4",
      addressCompressed: "D8jZ6R8uuyQwiybupiVs3eDCedKdZ5bYV3",
    },
    {
      wif: "6KLE6U3w8x3rM7nA1ZQxR4KnyEzeirPEt4YaXWdY4roF7Tt96rq",
      privateKey: "9e0d4307370dc9ad2feaa8fbeb2b43eb472b70a928f8c927b30a510f108f3246",
      address: "DR9VqfbWgEHZhNst34KQnABQXpPWXeLAJD",
      addressCompressed: "DP7rGcDbpAvMb1dKup981zNt1heWUuVLP7",
    },
  ],
  /** Ledger Live's first Dogecoin receive address for the BIP39 `abandon ... about` mnemonic. */
  hd: { path: "m/44'/3'/0'/0/0", address: "DBus3bamQjgJULBJtYXpEzDWQRwF5iwxgC" },
  /** `strAddressBad`: a `D` string whose checksum fails. */
  badAddress: "DRjyUS2uuieEPkhZNdQz8hE5YycxVEqSXA",
  /** P2PKH then P2SH, one pair per network. */
  mainnet: ["DD4KSSuBJqcjuTcvUg1CgUKeurPUFeEZkE", "A7HRQk3GFCW2QasvdZxXuYj8kkQK5QrYLs"],
  testnet: ["nhRsrUaxZou6sewjqaS37cJrMRJRgwVXdk", "2MsvyG12kxxipe276Au4zKqvd2xdrBuHWb3"],
} as const;

/** Spent PEP Puzzle 2 vector from https://github.com/agntn/keys/issues/452. */
export const pepecoinTestVectors = {
  wif: "QWUhBLLKFvX5Z1dBARUoANBkLQ93T1TcJDqZm8TgKqzHGy2nhKu3",
  privateKey: "ea9e24a4894fd2d2e5e37ca49b22d3d5b997a8bc2821eb10955f1f05bd058adc",
  address: "PusP4kkiLkZHH156zSxvuyGB5mMA8Ei4k2",
  testnet: "nr8mBwk8p2yDti23PMx6Z7n1xX2vk6obWq",
} as const;

/**
 * Dash vectors from the node's own tests at Dash Core v23.1.8, whose WIFs decode under version
 * byte `0xcc`, and Ledger Live's first receive address for the BIP39 test mnemonic.
 * @see https://github.com/dashpay/dash/blob/728f5055836c6d29806412fc7223ac8fe05af991/src/test/key_tests.cpp
 * @see https://github.com/dashpay/dash/blob/728f5055836c6d29806412fc7223ac8fe05af991/src/test/util_tests.cpp
 * @see https://github.com/dashpay/dash/blob/728f5055836c6d29806412fc7223ac8fe05af991/src/test/data/key_io_valid.json
 * @see https://github.com/LedgerHQ/ledger-live/blob/b3ffa2f4bf735f2cfeed2a8028ea92d4bc3588e3/libs/coin-modules/coin-bitcoin/src/constants.ts
 */
export const dashTestVectors = {
  /** `strSecret1` and `strSecret2` with the addresses the node gives each key, both encodings. */
  keys: [
    {
      wif: "7qh6LYnLN2w2ntz2wwUhRUEgkQ2j8XB16FGw77ZRDZmC29bn7cD",
      privateKey: "12b004fff7f4b69ef8650e767f18f11ede158148b425660723b9f9a66e61f747",
      address: "Xywgfc872nn5CKtpATCoAjZCc4v96pJczy",
      addressCompressed: "XxV9h4Xmv6Pup8tVAQmH97K6grzvDwMG9F",
    },
    {
      wif: "7rve4MxeWFQHGbSYH6J2yaaZd3MBUqoDEwN6ZAZ6ZHmhTT4r3hW",
      privateKey: "b524c28b61c9b2c49b2c7dd4c2d75887abb78768c054bd7c01af4029f6c0d117",
      address: "XpmouUj9KKJ99ZuU331ZS1KqsboeFnLGgK",
      addressCompressed: "Xn7ZrYdExuk79Dm7CJCw7sfUWi2qWJSbRy",
    },
  ],
  /** Ledger Live's first Dash receive address for the BIP39 `abandon ... about` mnemonic. */
  hd: { path: "m/44'/5'/0'/0/0", address: "XoJA8qE3N2Y3jMLEtZ3vcN42qseZ8LvFf5" },
  /** `strAddressBad`: an `X` string whose checksum fails. */
  badAddress: "Xta1praZQjyELweyMByXyiREw1ZRsjXzVP",
  /** P2PKH then P2SH, one pair per network. */
  mainnet: ["XqZHYpoksmbEPtWstAEki3o8pJ8ZsPfXpK", "7XShCrc5u9rZZv7j18WqbUMZMxp8k1Hq4z"],
  testnet: ["yf7WoPrbJCGhLLtpeBe7tteKEKwpvZ1w97", "8yCvxUt2TYKEQb5Ak6n9DYiCx22xfa3Lio"],
} as const;

/**
 * Zcash vectors from zcashd v6.20.0 tests, whose WIFs are Bitcoin's, Ledger Live's first receive
 * address for the BIP39 test mnemonic and the TEX example in ZIP-320.
 * @see https://github.com/zcash/zcash/blob/6966f30a8541b0e5998837dce14250ca9e15b16a/src/test/key_tests.cpp
 * @see https://github.com/zcash/zcash/blob/6966f30a8541b0e5998837dce14250ca9e15b16a/src/test/data/base58_keys_valid.json
 * @see https://github.com/LedgerHQ/ledger-live/blob/b3ffa2f4bf735f2cfeed2a8028ea92d4bc3588e3/libs/coin-modules/coin-bitcoin/src/constants.ts
 * @see https://github.com/zcash/zips/blob/main/zips/zip-0320.rst
 * @see https://github.com/zcash/librustzcash/blob/cd5eae71a000d426a63906be740952b5f232a558/components/zcash_address/src/encoding.rs
 */
export const zcashTestVectors = {
  /** `strSecret1` and `strSecret2` with the addresses the node gives each key, both encodings. */
  keys: [
    {
      wif: "5HxWvvfubhXpYYpS3tJkw6fq9jE9j18THftkZjHHfmFiWtmAbrj",
      privateKey: "12b004fff7f4b69ef8650e767f18f11ede158148b425660723b9f9a66e61f747",
      address: "t1h8SqgtM3QM5e2M8EzhhT1yL2PXXtA6oqe",
      addressCompressed: "t1ffus9J1vhxvFqLoExGBRPjE7BcJxiSCTC",
    },
    {
      wif: "5KC4ejrDjv152FGwP386VD1i2NYc5KkfSMyv1nGy1VGDxGHqVY3",
      privateKey: "b524c28b61c9b2c49b2c7dd4c2d75887abb78768c054bd7c01af4029f6c0d117",
      address: "t1Xxa5ZVPKvs9bGMn7aWTiHjyHvR31XkUst",
      addressCompressed: "t1VJL2dPUyXK7avDRGqhqQA5bw2eEMdhyg6",
    },
  ],
  /** Ledger Live's first Zcash receive address for the BIP39 `abandon ... about` mnemonic. */
  hd: { path: "m/44'/133'/0'/0/0", address: "t1XVXWCvpMgBvUaed4XDqWtgQgJSu1Ghz7F" },
  /** P2PKH then P2SH, one pair per network. */
  mainnet: ["t1T8yaLVhNqxA5KJcmiqqFN88e8DNp2PBfF", "t3VDyGHn9mbyCf448m2cHTu5uXvsJpKHbiZ"],
  testnet: ["tmHMBeeYRuc2eVicLNfP15YLxbQsooCA6jb", "t2Fbo6DBKKVYw1SfrY8bEgz56hYEhywhEN6"],
  /** Sapling and unified addresses from librustzcash, which a transparent driver must refuse. */
  shielded: [
    "zs1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqpq6d8g",
    "u1qpatys4zruk99pg59gcscrt7y6akvl9vrhcfyhm9yxvxz7h87q6n8cgrzzpe9zru68uq39uhmlpp5uefxu0su5uqyqfe5zp3tycn0ecl",
  ],
  /** ZIP-320: the same key hash as a `t1` address and as a TEX address. */
  tex: {
    address: "t1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC",
    tex: "tex1s2rt77ggv6q989lr49rkgzmh5slsksa9khdgte",
  },
} as const;

/**
 * eCash vectors from Bitcoin ABC's CashAddr tests and bip_utils 2.12.2 BIP44 tests on the seed of the
 * BIP39 `abandon ... about` mnemonic.
 * @see https://github.com/Bitcoin-ABC/bitcoin-abc/blob/b53096bc43db49bc90a4c6c39a7c0106d4be2d78/src/test/cashaddrenc_tests.cpp
 * @see https://github.com/ebellocchia/bip_utils/blob/db8b849251e12f52ce8b77830c0d32b7e2de16b5/tests/bip/bip44/test_bip44.py
 */
export const eCashTestVectors = {
  /** `test_encode_address`: each hash as P2PKH and as P2SH under `ecash`. */
  encoded: [
    {
      hash: "76a04053bda0a88bda5177b86a15c3b29f559873",
      p2pkh: "ecash:qpm2qsznhks23z7629mms6s4cwef74vcwva87rkuu2",
      p2sh: "ecash:ppm2qsznhks23z7629mms6s4cwef74vcwv2zrv3l8h",
    },
    {
      hash: "cb481232299cd5743151ac4b2d63ae198e7bb0a9",
      p2pkh: "ecash:qr95sy3j9xwd2ap32xkykttr4cvcu7as4ykdcjcn6n",
      p2sh: "ecash:pr95sy3j9xwd2ap32xkykttr4cvcu7as4ypg9alspw",
    },
    {
      hash: "011f28e473c95f4013d7d53ec5fbc3b42df8ed10",
      p2pkh: "ecash:qqq3728yw0y47sqn6l2na30mcw6zm78dzq653y7pv5",
      p2sh: "ecash:pqq3728yw0y47sqn6l2na30mcw6zm78dzqd3vtezhf",
    },
  ],
  /**
   * bip_utils' first eCash receive addresses. Its mainnet walks Bitcoin Cash's coin type 145, the
   * path older eCash wallets kept, and its testnet walks coin type 1.
   */
  hd: {
    mainnet: ["m/44'/145'/0'/0/0", "ecash:qqyx49mu0kkn9ftfj6hje6g2wfer34yfnqdxfumtxd"],
    testnet: ["m/44'/1'/0'/0/0", "ectest:qqaz6s295ncfs53m86qj0uw6sl8u2kuw0yqy9a2fy0"],
  },
  /** ecash-lib's test key. */
  privateKey: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
} as const;

/**
 * Public WIF interoperability vectors.
 * @see https://github.com/bitcoinjs/wif/blob/master/test/fixtures.json
 * @see https://github.com/litecoin-project/litecoin/blob/master/src/test/data/key_io_valid.json
 * @see https://github.com/decred/dcrd/blob/master/dcrutil/wif_test.go
 * @see https://github.com/dashpay/dash/blob/728f5055836c6d29806412fc7223ac8fe05af991/src/test/data/key_io_valid.json
 * @see https://github.com/dogecoin/dogecoin/blob/e0a1c157791544e818c901bd9341896965afbf9d/src/test/data/base58_keys_valid.json
 */
export const wifTestVectors = [
  {
    wif: "KwDiBf89QgGbjEhKnhXJuH7LrciVrZi3qYjgd9M7rFU73sVHnoWn",
    privateKey: "0000000000000000000000000000000000000000000000000000000000000001",
    chain: "bitcoin",
    network: "mainnet",
    compressed: true,
  },
  {
    wif: "5HpHagT65TZzG1PH3CSu63k8DbpvD8s5ip4nEB3kEsreAnchuDf",
    privateKey: "0000000000000000000000000000000000000000000000000000000000000001",
    chain: "bitcoin",
    network: "mainnet",
    compressed: false,
  },
  {
    wif: "KxhEDBQyyEFymvfJD96q8stMbJMbZUb6D1PmXqBWZDU2WvbvVs9o",
    privateKey: "2bfe58ab6d9fd575bdc3a624e4825dd2b375d64ac033fbc46ea79dbab4f69a3e",
    chain: "bitcoin",
    network: "mainnet",
    compressed: true,
  },
  {
    wif: "KzrA86mCVMGWnLGBQu9yzQa32qbxb5dvSK4XhyjjGAWSBKYX4rHx",
    privateKey: "6c4313b03f2e7324d75e642f0ab81b734b724e13fec930f309e222470236d66b",
    chain: "bitcoin",
    network: "mainnet",
    compressed: true,
  },
  {
    wif: "5JdxzLtFPHNe7CAL8EBC6krdFv9pwPoRo4e3syMZEQT9srmK8hh",
    privateKey: "6c4313b03f2e7324d75e642f0ab81b734b724e13fec930f309e222470236d66b",
    chain: "bitcoin",
    network: "mainnet",
    compressed: false,
  },
  {
    wif: "cRD9b1m3vQxmwmjSoJy7Mj56f4uNFXjcWMCzpQCEmHASS4edEwXv",
    privateKey: "6c4313b03f2e7324d75e642f0ab81b734b724e13fec930f309e222470236d66b",
    chain: "bitcoin",
    network: "testnet",
    compressed: true,
  },
  {
    wif: "92Qba5hnyWSn5Ffcka56yMQauaWY6ZLd91Vzxbi4a9CCetaHtYj",
    privateKey: "6c4313b03f2e7324d75e642f0ab81b734b724e13fec930f309e222470236d66b",
    chain: "bitcoin",
    network: "testnet",
    compressed: false,
  },
  {
    wif: "L5oLkpV3aqBjhki6LmvChTCV6odsp4SXM6FfU2Gppt5kFLaHLuZ9",
    privateKey: "fffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364140",
    chain: "bitcoin",
    network: "mainnet",
    compressed: true,
  },
  {
    wif: "6vqpCruyRS9bEY6ZVrL8S9EL5h2MnQZffzzqrpNP9i8YozvXTKs",
    privateKey: "e2993b1b4a8b1e00c024715e106d7c79ada82528b80b938a566cfc71f9ffcf42",
    chain: "litecoin",
    network: "mainnet",
    compressed: false,
  },
  {
    wif: "T5MZ5z9WqJxzVxYyVPecTJUSDkzDWrUYe1JuSX2AqJ9jKmLJrvTE",
    privateKey: "44b78d45adc801a65949661d5df1c4a44f532cd422be413a505d776784ddbe25",
    chain: "litecoin",
    network: "mainnet",
    compressed: true,
  },
  {
    wif: "927w9fGHSbrUEWHdfBd5AU4mDFmhEnBkxLyfsRn4oNwPTLQw7qS",
    privateKey: "466d8cbefaa702b2f597ade1c4f9fa4b0e709527e214443990c13e3fdcb53deb",
    chain: "litecoin",
    network: "testnet",
    compressed: false,
  },
  {
    wif: "cQaeKQwuakynYD9iebyxsKiBKF8RT3G6zoqRNUDybMsAimANRypo",
    privateKey: "597b8f070b98ee1f997fa3cb976466fa0e931256246b8c7177d2b067eed06ad7",
    chain: "litecoin",
    network: "testnet",
    compressed: true,
  },
  {
    wif: "7sUh9RiHaovsNoNToDz3gfSzbETZBodKCY8ZkLtxbDdcEueuNdd",
    privateKey: "fdeca3b08e38af53d7c4c60e3ad208ce5066441036e9f191e0b75036a77f65e2",
    chain: "dash",
    network: "mainnet",
    compressed: false,
  },
  {
    wif: "XK9kG3y8JeDgSNrXdomWiCiBMs7D2eNJSrux1rx7GuGLWpMxEH3w",
    privateKey: "eaa4752443233fbe8f8943bf956de595665c38ffff23827e17c10cdc1c27a028",
    chain: "dash",
    network: "mainnet",
    compressed: true,
  },
  {
    wif: "938BPMAhPitw3MZW9V5UBFVtKwJRkzJGkQuS4EsGiczaHH7Xed6",
    privateKey: "caae6c9810626198ff778740f88ddcf102aeb81daee289c044c4a4571c4b6f28",
    chain: "dash",
    network: "testnet",
    compressed: false,
  },
  {
    wif: "cRUCRTHRBX9rA9CXDvVEmuPMyRfWNvg8gpMiFiN77wNTJetkFari",
    privateKey: "7400f4b8e0b843f880c32d81e91bdea04cd7a3819b32275fc3298af4c7ec87eb",
    chain: "dash",
    network: "testnet",
    compressed: true,
  },
  {
    wif: "PmQdMn8xafwaQouk8ngs1CccRCB1ZmsqQxBaxNR4vhQi5a5QB5716",
    privateKey: "0c28fca386c7a227600b2fe50b7cae11ec86d3bf1fbe471be89827e19d72aa1d",
    chain: "decred",
    network: "mainnet",
    compressed: true,
  },
  {
    wif: "PtWVDUidYaiiNT5e2Sfb1Ah4evbaSopZJkkpFBuzkJYcYteugvdFg",
    privateKey: "dda35a1488fb97b6eb3fe6e9ef2a25814e396fb5dc295fe994b96789b21a0398",
    chain: "decred",
    network: "testnet",
    compressed: true,
  },
  {
    wif: "6K7a8wZW8A1oZxNd7wZz8PhgAAaDxybkzNpD1sGVvmSaBmc3Hg2",
    privateKey: "81517fd848ebfeda7e2c684e7a3f5ebbb28b15d52d33d8a201d8873a0cdaf761",
    chain: "dogecoin",
    network: "mainnet",
    compressed: false,
  },
  {
    wif: "QP5rQxpaP8HHPEdCEqxTjiHGWRvsyPvzZJeJ9BCxpfT13FN9VesQ",
    privateKey: "0e017cc6ad98c6646a1139114e8dcd9bf2537f3e0306a2f43dea03f91fea370a",
    chain: "dogecoin",
    network: "mainnet",
    compressed: true,
  },
  {
    wif: "96MAePnF8ppQm8165ABvzSEShnNy3vgxjmMhcqEkQVZ9FtPV2XL",
    privateKey: "73423bf1fa6526ee571f3b4b4ad19799c81d40ce5c18a37d87dc38b55746627d",
    chain: "dogecoin",
    network: "testnet",
    compressed: false,
  },
  {
    wif: "ckaDjxhDsVyZTHLUF7uoojCXVYcciUGeEk53VFzKUJsKUKhnbUnZ",
    privateKey: "ae03398655b29f80badf1e6909e75ccf9bcdb6062e8886d0aca4b3d46a82aa83",
    chain: "dogecoin",
    network: "testnet",
    compressed: true,
  },
  {
    wif: pepecoinTestVectors.wif,
    privateKey: pepecoinTestVectors.privateKey,
    chain: "pepecoin",
    network: "mainnet",
    compressed: true,
  },
] as const;

/**
 * trezor/python-mnemonic vectors.json, blob d362a5d4eb1ba800a52aec30116915cd4576e1fd. Seeds take
 * the passphrase TREZOR; bip_utils 2.9.3 walks the file's xprv to `publicKey` at m/44'/0'/0'/0/0.
 */
export const localizedMnemonicVectors = [
  {
    language: "czech",
    entropy: "00000000000000000000000000000000",
    mnemonic:
      "abdikace abdikace abdikace abdikace abdikace abdikace abdikace abdikace abdikace abdikace abdikace agrese",
    seed: "872501bed75c98fbf943a67907bf394995f337e9adfa23687282d1135c262421715a0bcccfe2d3f5f8b72c8e2fa12a7a7267f8047b744557f4a9d49d11ccc75f",
    publicKey: "03c3d520649e4c4606f227fbe2b820160e42ef0d67b2b064de5087cc5a4f8a61c9",
  },
  {
    language: "english",
    entropy: "00000000000000000000000000000000",
    mnemonic:
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
    seed: "c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04",
    publicKey: "027440c6c46ec617a202f44bc886a249b10f98a8ff5d8a0aa56a350ab930a0ec79",
  },
  {
    language: "french",
    entropy: "00000000000000000000000000000000",
    mnemonic:
      "abaisser abaisser abaisser abaisser abaisser abaisser abaisser abaisser abaisser abaisser abaisser abeille",
    seed: "3bf3366c40256d7e2fca716fddf8673425c7c7e444af290ee1edf1bbf095e6e78a7190253f3e46f1e2069345d4b05ac17b242faa225c0a3e4d268976744e0698",
    publicKey: "032334a2a0f4a99f173a9969e49ff3c56f7f14cb0568290a811151ea6f90c4c989",
  },
  {
    language: "italian",
    entropy: "00000000000000000000000000000000",
    mnemonic: "abaco abaco abaco abaco abaco abaco abaco abaco abaco abaco abaco abete",
    seed: "d2ae4bbd4efc4aba345b66dc2bfa4ea280d85810945ba4e100707694d5731c5a42ac0d0308ba9ad176966879328f1aa014fbcbeb46d671d9475c38254bf1eeb7",
    publicKey: "02dbe54c899032b3bb7bbcbb6433b3687b84d406b41b0f7783ce7a092a7a768ac1",
  },
  {
    language: "japanese",
    entropy: "00000000000000000000000000000000",
    mnemonic:
      "あいこくしん　あいこくしん　あいこくしん　あいこくしん　あいこくしん　あいこくしん　あいこくしん　あいこくしん　あいこくしん　あいこくしん　あいこくしん　あおぞら",
    seed: "5a6c23b5abdd5c3e1f7d77ad25ecd715647bdafb44dab324c730a76a45d7421daccee1a4ff0739715a2c56a8a9f1e527a5e3496224d91293bfcd9b5393bfff83",
    publicKey: "0386aaed2ca3dc1a355750fd0271acb637863697839cedaa864121f797da8c8f4d",
  },
  {
    language: "korean",
    entropy: "00000000000000000000000000000000",
    mnemonic: "가격 가격 가격 가격 가격 가격 가격 가격 가격 가격 가격 가능",
    seed: "a253d07f616223e337b6fa257632a2cc37e1ba36ff0bc7cf5a943366fa1b9ef02d6aa0333da51c17902951634b8aa81b6692a194b07f4f8c542335d73c96aad3",
    publicKey: "02f2462f739bd5821cace852b30fee8469a82787b1be8d9b11f8e143efe7da1ff9",
  },
  {
    language: "portuguese",
    entropy: "00000000000000000000000000000000",
    mnemonic:
      "abacate abacate abacate abacate abacate abacate abacate abacate abacate abacate abacate abater",
    seed: "ab9742b024a1e8bd241b76f8b3a157e9d442da60277bc8f36b8b23afe163de79414fb49fd1a8dd26f4ea7f0dc965c760b3b80727557bdca61e1f0b0f069952f2",
    publicKey: "0373bf2b3fc281366ce506b19e4fb856f46ef2daed97e97ac7e63dd3021ed50c27",
  },
  {
    language: "simplified-chinese",
    entropy: "7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f",
    mnemonic: "枪 疫 霉 尝 俩 闹 饿 贤 枪 疫 霉 卿",
    seed: "816a69d6866891b246b4d33f54d6d2be624470141754396205d039bdd8003949fec4340253dde4c8e11437a181ad992f56d5b976eb9fbe48f4c5e5fec60a27e1",
    publicKey: "0302bbf52c0d90821847e94083dcb5d07551e13fce05535aafb4f8f0a5465c3563",
  },
  {
    language: "spanish",
    entropy: "00000000000000000000000000000000",
    mnemonic: "ábaco ábaco ábaco ábaco ábaco ábaco ábaco ábaco ábaco ábaco ábaco abierto",
    seed: "29a2ee16de47d07025de37e7d9c596869439f9bcd26a702d2bae64db2bf0f68383841c5444b5b3bd39dd720d2ebe59969e110e5955c8e6d32c6c3294fd87439b",
    publicKey: "02d13489b33e3d047f3334cc92381d407c83d980e60caec4e5168a6a8855f83881",
  },
  {
    language: "traditional-chinese",
    entropy: "7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f7f",
    mnemonic: "槍 疫 黴 嘗 倆 鬧 餓 賢 槍 疫 黴 卿",
    seed: "f38af46f6bc3222b0f5aa14dd5b8b506e51131510f2450ec9fb52c28617cfa59d436055fe542e25dfa01415639d2171e41796f169f8bbc18516941dfdee8fb72",
    publicKey: "03dc885f3390356ecbbf56cbd030f461dd065b6bcbb717b0a363a1ba5afaa10cf1",
  },
] as const;

/** Twelve Italian `abaco`, so only the checksum fails. bip_utils 2.9.3 key at m/44'/0'/0'/0/0. */
export const italianBadChecksumVector = {
  mnemonic: "abaco abaco abaco abaco abaco abaco abaco abaco abaco abaco abaco abaco",
  publicKey: "02e6391a22382eb89842b0a808e9f16d20bc6153c886fb94a2e840b7a09d9f420f",
} as const;

/** Pascal Boyart's Paris mural: words from the author's solution, entropy from agntn/keys#271. */
export const frenchMuralMnemonic = {
  entropy: "199e96675bf360b47cd99136be09eec3",
  french:
    "banquier usure mensonge peuple combat espoir union citoyen conduire triomphe horizon jaune",
  english: "book visa oil retire current focus vibrant cram cute utility knife make",
} as const;

/** Quizchain block 74 in agntn/puzzles: entropy from the thread, public key from its claim. */
export const bip39EntropyWalletVector = {
  entropy: "0a7c902815f9dc9d26057280592b2553",
  path: "m/44'/0'/0'/0/0",
  publicKey: "0312b422a56647895f549b81db0f36a964479696ec86b374be8b353167257825dd",
  address: "1HbUcHKfpkUSssNtcfS3vKzdTMue3EByMQ",
} as const;

/** SEC 2 v2 section 2.4.1: secp256k1 generator G, in SEC1 encodings. */
export const publicKeyEncodingVector = {
  compressed: "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
  uncompressed:
    "0479be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798" +
    "483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8",
};

/** G, its negation and 2G as SEC1 hex, the usual published secp256k1 constants. */
export const secp256k1MathVectors = {
  g: publicKeyEncodingVector.compressed,
  minusG: "0379be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
  twoG: "02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5",
};

/** y^2 = x^3 + 2x + 2 over F17, where (5, 1) has order 19, from Paar and Pelzl, chapter 9. */
export const curveVectors = {
  paar: { a: 2n, b: 2n, p: 17n, order: 19n },
} as const;

/** Electrum 9da4c342 tests/test_mnemonic.py; addresses checked with Electrum 4.8.1. */
export const electrumVectors = [
  {
    name: "english",
    mnemonic: "wild father tree among universe such mobile favorite target dynamic credit identify",
    passphrase: "",
    seed: "aac2a6302e48577ab4b46f23dbae0774e2e62c796f797d0a1b5faeb528301e3064342dafb79069e7c4c6b8c38ae11d7a973bec0d4f70626f8cc5184a8d0b0756",
    seedType: "segwit",
    path: "m/0'/0/0",
    publicKey: "022e085af92c30eabc5fdd71b29a82cb8fba988ae5cc44831d5718ee673cd30cf1",
    address: "bc1q4794m2uuw9jmjszmplfj4wvvr5j272fpnx2cse",
  },
  {
    name: "english_with_passphrase",
    mnemonic: "wild father tree among universe such mobile favorite target dynamic credit identify",
    passphrase: "Did you ever hear the tragedy of Darth Plagueis the Wise?",
    seed: "4aa29f2aeb0127efb55138ab9e7be83b36750358751906f86c662b21a1ea1370f949e6d1a12fa56d3d93cadda93038c76ac8118597364e46f5156fde6183c82f",
    seedType: "segwit",
    path: "m/0'/0/0",
    publicKey: "023ee11455fef61d50886604a18c0463185cdbeda57a88e4b31d11aabef4701c09",
    address: "bc1qd95tuv3qp38wjnw0u56m6t8ku4hl66vwjr72az",
  },
  {
    name: "japanese",
    mnemonic:
      "なのか ひろい しなん まなぶ つぶす さがす おしゃれ かわく おいかける けさき かいとう さたん",
    passphrase: "",
    seed: "d3eaf0e44ddae3a5769cb08a26918e8b308258bcb057bb704c6f69713245c0b35cb92c03df9c9ece5eff826091b4e74041e010b701d44d610976ce8bfb66a8ad",
    seedType: "standard",
    path: "m/0/0",
    publicKey: "027e127c4a73642f907749504c6de35f6146726204efaa6dd6b7c9d72f9f3d7dba",
    address: "1EHQKxw2CJ1Mf8ePxQx66TtwP4x3fg2hYi",
  },
  {
    name: "chinese",
    mnemonic: "眼 悲 叛 改 节 跃 衡 响 疆 股 遂 冬",
    passphrase: "",
    seed: "0b9077db7b5a50dbb6f61821e2d35e255068a5847e221138048a20e12d80b673ce306b6fe7ac174ebc6751e11b7037be6ee9f17db8040bb44f8466d519ce2abf",
    seedType: "segwit",
    path: "m/0'/0/0",
    publicKey: "02ca595d8a4a8e117dafb627738fbc88f258f6f75303e80d6ea11c9567ca81ac26",
    address: "bc1qe26k9rvz2frkjkepsml7jku9ses5jupls7t8e9",
  },
  {
    name: "chinese_with_passphrase",
    mnemonic: "眼 悲 叛 改 节 跃 衡 响 疆 股 遂 冬",
    passphrase: "给我一些测试向量谷歌",
    seed: "6c03dd0615cf59963620c0af6840b52e867468cc64f20a1f4c8155705738e87b8edb0fc8a6cee4085776cb3a629ff88bb1a38f37085efdbf11ce9ec5a7fa5f71",
    seedType: "segwit",
    path: "m/0'/0/0",
    publicKey: "039a474a7aa049251c44406c1c7d9558bea69175b69986db0178f22fb2a3ea5dae",
    address: "bc1qqxxe9jvuv4jc9c5mee5y7x7y7ttap422u68kva",
  },
  {
    name: "spanish",
    mnemonic:
      "almíbar tibio superar vencer hacha peatón príncipe matar consejo polen vehículo odisea",
    passphrase: "",
    seed: "18bffd573a960cc775bbd80ed60b7dc00bc8796a186edebe7fc7cf1f316da0fe937852a969c5c79ded8255cdf54409537a16339fbe33fb9161af793ea47faa7a",
    seedType: "standard",
    path: "m/0/0",
    publicKey: "0346188ff23aa9de6188cfbfb6786c0ba6b875b8b588946e10b158f92ff4b019b3",
    address: "1FckJut2asycDsV3qADcZf3htcjqgxw3Fw",
  },
  {
    name: "spanish_with_passphrase",
    mnemonic:
      "almíbar tibio superar vencer hacha peatón príncipe matar consejo polen vehículo odisea",
    passphrase: "araña difícil solución término cárcel",
    seed: "363dec0e575b887cfccebee4c84fca5a3a6bed9d0e099c061fa6b85020b031f8fe3636d9af187bf432d451273c625e20f24f651ada41aae2c4ea62d87e9fa44c",
    seedType: "standard",
    path: "m/0/0",
    publicKey: "0250fcc6b6d6bef9390cb78cbb716a7c95be8787210e72231ce820d2a743376550",
    address: "1PnidNAh53Et2pWmvpwn7eHEELUvt6mK29",
  },
  {
    name: "spanish2",
    mnemonic: "equipo fiar auge langosta hacha calor trance cubrir carro pulmón oro áspero",
    passphrase: "",
    seed: "001ebce6bfde5851f28a0d44aae5ae0c762b600daf3b33fc8fc630aee0d207646b6f98b18e17dfe3be0a5efe2753c7cdad95860adbbb62cecad4dedb88e02a64",
    seedType: "segwit",
    path: "m/0'/0/0",
    publicKey: "0265439f9f47c031595c163acc0b3d0d561ae98af1b902b4bbb01aa43627ae5abf",
    address: "bc1qv09z768ffaqf4hp7rx5gqlfpnxtmagz303wx97",
  },
  {
    name: "spanish3",
    mnemonic: "vidrio jabón muestra pájaro capucha eludir feliz rotar fogata pez rezar oír",
    passphrase:
      "¡Viva España! repiten veinte pueblos y al hablar dan fe del ánimo español... ¡Marquen arado martillo y clarín",
    seed: "c274665e5453c72f82b8444e293e048d700c59bf000cacfba597629d202dcf3aab1cf9c00ba8d3456b7943428541fed714d01d8a0a4028fc3a9bb33d981cb49f",
    seedType: "segwit",
    path: "m/0'/0/0",
    publicKey: "02b3d453ef7a9a956cffecaa22e1e4bd33dde432603e75108d659ad6319bc37192",
    address: "bc1q0fp4hfqy8zylxrfv50mxtehdc9xe0crjet3q4y",
  },
] as const;

/**
 * SLIP-0132 test vectors (satoshilabs/slips slip-0132.md): account keys of the BIP39
 * `abandon … about` mnemonic and the address at `0/0` below each.
 */
export const slip132Vectors = [
  {
    prefix: "xpub",
    addressType: "legacy",
    path: "m/44'/0'/0'",
    extendedKey:
      "xpub6BosfCnifzxcFwrSzQiqu2DBVTshkCXacvNsWGYJVVhhawA7d4R5WSWGFNbi8Aw6ZRc1brxMyWMzG3DSSSSoekkudhUd9yLb6qx39T9nMdj",
    address: "1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA",
  },
  {
    prefix: "ypub",
    addressType: "p2sh",
    path: "m/49'/0'/0'",
    extendedKey:
      "ypub6Ww3ibxVfGzLrAH1PNcjyAWenMTbbAosGNB6VvmSEgytSER9azLDWCxoJwW7Ke7icmizBMXrzBx9979FfaHxHcrArf3zbeJJJUZPf663zsP",
    address: "37VucYSaXLCAsxYyAPfbSi9eh4iEcbShgf",
  },
  {
    prefix: "zpub",
    addressType: "segwit",
    path: "m/84'/0'/0'",
    extendedKey:
      "zpub6rFR7y4Q2AijBEqTUquhVz398htDFrtymD9xYYfG1m4wAcvPhXNfE3EfH1r1ADqtfSdVCToUG868RvUUkgDKf31mGDtKsAYz2oz2AGutZYs",
    address: "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu",
  },
] as const;

/** SLIP-0132 private counterpart of the `xpub` vector, which the watch-only path refuses. */
export const slip132PrivateKey =
  "xprv9xpXFhFpqdQK3TmytPBqXtGSwS3DLjojFhTGht8gwAAii8py5X6pxeBnQ6ehJiyJ6nDjWGJfZ95WxByFXVkDxHXrqu53WCRGypk2ttuqncb";

/**
 * BIP32 test vector 2 (bitcoin/bips bip-0032.mediawiki): the master xpub and xprv, its normal
 * child m/0, and the hardened m/0/2147483647' below that child with the child's xpub.
 */
export const bip32ParentVector = {
  xpub: "xpub661MyMwAqRbcFW31YEwpkMuc5THy2PSt5bDMsktWQcFF8syAmRUapSCGu8ED9W6oDMSgv6Zz8idoc4a6mr8BDzTJY47LJhkJ8UB7WEGuduB",
  xprv: "xprv9s21ZrQH143K31xYSDQpPDxsXRTUcvj2iNHm5NUtrGiGG5e2DtALGdso3pGz6ssrdK4PFmM8NSpSBHNqPqm55Qn3LqFtT2emdEXVYsCzC2U",
  fingerprint: "bd16bee5",
  child: {
    index: 0,
    xpub: "xpub69H7F5d8KSRgmmdJg2KhpAK8SR3DjMwAdkxj3ZuxV27CprR9LgpeyGmXUbC6wb7ERfvrnKZjXoUmmDznezpbZb7ap6r1D3tgFxHmwMkQTPH",
    xprv: "xprv9vHkqa6EV4sPZHYqZznhT2NPtPCjKuDKGY38FBWLvgaDx45zo9WQRUT3dKYnjwih2yJD9mkrocEZXo1ex8G81dwSM1fwqWpWkeS3v86pgKt",
    privateKey: "abe74a98f6c7eabee0428f53798f0ab8aa1bd37873999041703c742f15ac7e1e",
  },
  hardenedGrandchild:
    "xprv9wSp6B7kry3Vj9m1zSnLvN3xH8RdsPP1Mh7fAaR7aRLcQMKTR2vidYEeEg2mUCTAwCd6vnxVrcjfy2kRgVsFawNzmjuHc2YmYRmagcEPdU9",
} as const;

/**
 * PyCryptodome 4.6.0 RSA.generate(bits, randfunc=SHAKE256.new(data=entropy).read)
 * from the BIP85 master below. SHA-256 covers n:e:d:p:q in unpadded lowercase hex.
 */
export const bip85RsaVectors = [
  {
    bits: 2048,
    index: 0,
    path: "m/83696968'/828365'/2048'/0'",
    entropy:
      "e3ff02b1f0b934357cc0952225bb0e90081005b0cc992c5ed22f6fb8e9c628a3a0f138f9324e33ed4ba7250e43dd66d725a4e4c683dcf5a3b4015b82bcf71934",
    digest: "c55050cac3ea81942ee6eb9ac8aedd2fdf680a2e438713118e0981b4e727af8e",
  },
  {
    bits: 3072,
    index: 7,
    path: "m/83696968'/828365'/3072'/7'",
    entropy:
      "7fbd72236882a5f7897a4c5027749765c902a160847934565d6b51876a854f3b7588ba4c10a25ecc83c208c03f9dca8551c74ff5cd78f6ad6c1b9c53d0621652",
    digest: "ba1a22d6e8792996e00e9475f2936d86a4d0994c529ae2227bbe4133a175f91b",
  },
  {
    bits: 4096,
    index: 1,
    path: "m/83696968'/828365'/4096'/1'",
    entropy:
      "a6fdf91d4f4a0cadaf3d20d638744b574306725aababa0ab7136f8f8b88c5a4c5ca6104646d695cd95a72ad15e6e6912e263762eab951bfcea8e9939ed7c03f4",
    digest: "6e088713eec71b508ad8411cceb004894f95c0eb062ba441e95d36366c6d8566",
  },
] as const;

/** BIP85 2.1.0 test vectors from one master key, bitcoin/bips bip-0085.mediawiki. */
export const bip85Vectors = {
  root: "xprv9s21ZrQH143K2LBWUUQRFXhucrQqBpKdRRxNVq2zBqsx8HVqFk2uYo8kmbaLLHRdqtQpUm98uKfu3vca1LqdGhUtyoFnCNkfmXRyPXLjbKb",
  cases: [
    {
      path: "m/83696968'/0'/0'",
      entropy:
        "efecfbccffea313214232d29e71563d941229afb4338c21f9517c41aaa0d16f00b83d2a09ef747e7a64e8e2bd5a14869e693da66ce94ac2da570ab7ee48618f7",
    },
    {
      path: "m/83696968'/0'/1'",
      entropy:
        "70c6e3e8ebee8dc4c0dbba66076819bb8c09672527c4277ca8729532ad711872218f826919f6b67218adde99018a6df9095ab2b58d803b5b93ec9802085a690e",
    },
  ],
  mnemonics: [
    {
      words: 12,
      path: "m/83696968'/39'/0'/12'/0'",
      entropy: "6250b68daf746d12a24d58b4787a714b",
      mnemonic: "girl mad pet galaxy egg matter matrix prison refuse sense ordinary nose",
    },
    {
      words: 18,
      path: "m/83696968'/39'/0'/18'/0'",
      entropy: "938033ed8b12698449d4bbca3c853c66b293ea1b1ce9d9dc",
      mnemonic:
        "near account window bike charge season chef number sketch tomorrow excuse sniff circle vital hockey outdoor supply token",
    },
    {
      words: 24,
      path: "m/83696968'/39'/0'/24'/0'",
      entropy: "ae131e2312cdc61331542efe0d1077bac5ea803adf24b313a4f0e48e9c51f37f",
      mnemonic:
        "puppy ocean match cereal symbol another shed magic wrap hammer bulb intact gadget divorce twin tonight reason outdoor destroy simple truth cigar social volcano",
    },
  ],
  wif: {
    path: "m/83696968'/2'/0'",
    entropy: "7040bb53104f27367f317558e78a994ada7296c6fde36a364e5baf206e502bb1",
    wif: "Kzyv4uF39d4Jrw2W7UryTHwZr1zQVNk4dAFyqE6BuMrMh1Za7uhp",
  },
  xprv: {
    path: "m/83696968'/32'/0'",
    /** The key half, the last 32 bytes; BIP85 prints it as the derived entropy. */
    privateKey: "ead0b33988a616cf6a497f1c169d9e92562604e38305ccd3fc96f2252c177682",
    extendedPrivateKey:
      "xprv9s21ZrQH143K2srSbCSg4m4kLvPMzcWydgmKEnMmoZUurYuBuYG46c6P71UGXMzmriLzCCBvKQWBUv3vPB3m1SATMhp3uEjXHJ42jFg7myX",
  },
  hex: {
    path: "m/83696968'/128169'/64'/0'",
    entropy:
      "492db4698cf3b73a5a24998aa3e9d7fa96275d85724a91e71aa2d645442f878555d078fd1f1f67e368976f04137b1f7a0d19232136ca50c44614af72b5582a5c",
  },
  /** 80 bytes of the DRNG seeded with the entropy of the first case. */
  drng: "b78b1ee6b345eae6836c2d53d33c64cdaf9a696487be81b03e822dc84b3f1cd883d7559e53d175f243e4c349e822a957bbff9224bc5dde9492ef54e8a439f6bc8c7355b87a925a37ee405a7502991111",
  base64: {
    path: "m/83696968'/707764'/21'/0'",
    length: 21,
    entropy:
      "74a2e87a9ba0cdd549bdd2f9ea880d554c6c355b08ed25088cfa88f3f1c4f74632b652fd4a8f5fda43074c6f6964a3753b08bb5210c8f5e75c07a4c2a20bf6e9",
    password: "dKLoepugzdVJvdL56ogNV",
  },
  base85: {
    path: "m/83696968'/707785'/12'/0'",
    length: 12,
    entropy:
      "f7cfe56f63dca2490f65fcbf9ee63dcd85d18f751b6b5e1c1b8733af6459c904a75e82b4a22efff9b9e69de2144b293aa8714319a054b6cb55826a8e51425209",
    password: "_s`{TW89)i4`",
  },
  dice: {
    path: "m/83696968'/89101'/6'/10'/0'",
    sides: 6,
    entropy:
      "5e41f8f5d5d9ac09a20b8a5797a3172b28c806aead00d27e36609e2dd116a59176a738804236586f668da8a51b90c708a4226d7f92259c69f64c51124b6f6cd2",
    rolls: [1, 0, 0, 2, 0, 1, 5, 5, 2, 4],
  },
  nostr: [
    {
      identity: 1,
      index: 1,
      path: "m/83696968'/128002'/1'/1'",
      entropy: "ff6eb0fcdf1ef87a2a06b0d7884d495b486d0faa210e9f80f23fd649d6e114d2",
      nsec: "nsec1lahtplxlrmu852sxkrtcsn2ftdyx6ra2yy8flq8j8ltyn4hpznfq23uvqz",
    },
    {
      identity: 1,
      index: 2,
      path: "m/83696968'/128002'/1'/2'",
      entropy: "917628689652288f6983c8a01db516d0697d5198dcf9de9010597f5e322fba6e",
      nsec: "nsec1j9mzs6yk2g5g76vrezspmdgk6p5h65vcmnuaayqst9l4uv30hfhqje0jyh",
    },
    {
      identity: 2,
      index: 1,
      path: "m/83696968'/128002'/2'/1'",
      entropy: "fa2e784291b1fd347ba3624672e3090cb2cee34b8567180336e3aa290d02715b",
      nsec: "nsec1lgh8ss53k87ng7arvfr89ccfpjevac6ts4n3sqekuw4zjrgzw9dsq3uelh",
    },
  ],
} as const;

/**
 * BIP38 test vectors (bitcoin/bips bip-0038.mediawiki): the header of each key, read without its
 * passphrase, and the passphrase and WIF the spec gives. `address` is the one the spec lists; the
 * compressed vector lists none. The first passphrase is decomposed and NFC turns it into `cf93...`.
 */
export const bip38Vectors = [
  {
    encrypted: "6PRW5o9FLp4gJDDVqJQKJFTpMvdsSGJxMYHtHaQBF3ooa8mwD69bapcDQn",
    address: "16ktGzmfrurhbhi6JGqsMWf7TyqK9HNAeF",
    passphrase: "\u03D2\u0301\u0000\u{10400}\u{1F4A9}",
    wif: "5Jajm8eQ22H3pGWLEVCXyvND8dQZhiQhoLJNKjYXk9roUFTMSZ4",
    inspection: {
      mode: "non-ec",
      flagByte: 0xc0,
      compressed: false,
      hasLotSequence: false,
      addressHash: "f4e775a8",
    },
  },
  {
    encrypted: "6PYNKZ1EAgYgmQfmNVamxyXVWHzK5s6DGhwP4J5o44cvXdoY7sRzhtpUeo",
    address: undefined,
    passphrase: "TestingOneTwoThree",
    wif: "L44B5gGEpqEDRS9vVPz7QT35jcBG2r3CZwSwQ4fCewXAhAhqGVpP",
    inspection: {
      mode: "non-ec",
      flagByte: 0xe0,
      compressed: true,
      hasLotSequence: false,
      addressHash: "43be4179",
    },
  },
  {
    encrypted: "6PfQu77ygVyJLZjfvMLyhLMQbYnu5uguoJJ4kMCLqWwPEdfpwANVS76gTX",
    address: "1PE6TQi6HTVNz5DLwB1LcpMBALubfuN2z2",
    passphrase: "TestingOneTwoThree",
    wif: "5K4caxezwjGCGfnoPTZ8tMcJBLB7Jvyjv4xxeacadhq8nLisLR2",
    inspection: {
      mode: "ec-multiply",
      flagByte: 0x00,
      compressed: false,
      hasLotSequence: false,
      addressHash: "62b5b722",
      ownerEntropy: "a50dba6772cb9383",
      ownerSalt: "a50dba6772cb9383",
    },
  },
  {
    encrypted: "6PgNBNNzDkKdhkT6uJntUXwwzQV8Rr2tZcbkDcuC9DZRsS6AtHts4Ypo1j",
    address: "1Jscj8ALrYu2y9TD8NrpvDBugPedmbj4Yh",
    passphrase: "MOLON LABE",
    wif: "5JLdxTtcTHcfYcmJsNVy1v2PMDx432JPoYcBTVVRHpPaxUrdtf8",
    inspection: {
      mode: "ec-multiply",
      flagByte: 0x04,
      compressed: false,
      hasLotSequence: true,
      addressHash: "bb458cef",
      ownerEntropy: "4fca5a974040f001",
      ownerSalt: "4fca5a97",
      lot: 263183,
      sequence: 1,
    },
  },
] as const;

/**
 * Salted brainwallets of `example passphrase` with `example salt`. Each `privateKey` comes from
 * Python's `hashlib.scrypt` or `pbkdf2_hmac` and `sha256`; public key and addresses from it.
 */
export const brainwalletVectors = [
  {
    recipe: { kdf: "scrypt", N: 1024, r: 8, p: 1, hashed: "hex" },
    compressed: false,
    privateKey: "89d8021942b4241334ca682fbe2a212ee94920f4ea55c345743e1429d9bbd74a",
    publicKey:
      "04230b1e542924b40e8fa88667c93daa19e68288f7e7fede1ce6d9357679bfc942697e337b1ac45889076f6fc172c8e02d6d484e1bbca220dbd43b761600299d57",
    address: "12j4woaXhDT5YfdmHSaC8hDUG4X8di7JAM",
    testnetAddress: "mhF2ErfWWEtLKn7P11YZxcRo847qc5XhUb",
  },
  {
    recipe: { kdf: "scrypt", N: 1024, r: 8, p: 1, hashed: "bytes" },
    compressed: false,
    privateKey: "c1cc2e47e68caf25a7dcc4e8c9058d979df41d2316019af163a0b0a039ddef1e",
    publicKey:
      "044e7663f74542805c5d31768e6239a5a78fbd8af5e6a127c15b0fa61ee400131c6f663dccd4f404305472cfdda7d461a938a775dcdbe51c41e11c75504e1cb156",
    address: "1J9JW57dqgrH6TGuXRnLp8BKSP3QWLjt72",
    testnetAddress: "mxfFo8CceiHXsZkXEzkie3PeJNe7QH4TSb",
  },
  {
    recipe: { kdf: "pbkdf2", iterations: 1000, digest: "sha512", hashed: "bytes" },
    compressed: true,
    privateKey: "1e1e4bf6918c3f5713adffaee6faea3fb3859a761d4fefeb0a1dae82c6c7193b",
    publicKey: "03ee2b4bbf4bc8b3820a992c24ca166f7e7df660f7cce0ee9dfaf38c96680b59cc",
    address: "1CA2Xkf5EGW5yqwxAMnDzSGLJRQRK8r8CV",
    testnetAddress: "mrfypok43HwLkxRZsvkbpMUfAR18DbVCgq",
  },
  {
    recipe: { kdf: "pbkdf2", iterations: 1000, digest: "sha256", hashed: "hex", keyLength: 64 },
    compressed: true,
    privateKey: "d930872d990ef9c789771f480b8aba1edc0cc1f197b6538fb84ab1d8ccb775b9",
    publicKey: "032920154c36303cc151514c0d5cfbf5b7a3df72267169d9bd236e304221024ab2",
    address: "143jSNCEzfsBEKriKVcLnRHC5ScioHpqrX",
    testnetAddress: "miZgjRHDohJS1SLL34aicLVWwSDRhcGQV2",
  },
] as const;

/**
 * Plain brainwallets, `rushwallet/1` first. Keys by `@agntn/hashes`, addresses by `keys mcp`.
 * SHA3 `abc` is the FIPS 202 vector, its address from `@agntn/curves` and `@agntn/encodings`.
 */
export const plainBrainwalletVectors = [
  {
    passphrase: "5784623964023 578462396402",
    recipe: { kdf: "sha256" },
    chain: "bitcoin",
    compressed: false,
    privateKey: "af9a17713338d255ca023b7014c2c9dfcbef656d61a3370156bb804269b74a0d",
    publicKey:
      "040f5492295b3374ac3d746beb5b1e3629f19e4b7caa228e7d02a1862430e237a7c406b11d339dea846001feb79410a4bd61212f2022538c13cb24b5ad0cb44d52",
    address: "1NKUXbr2URfQyzREPUzoj4MR4ytF5mEm8u",
  },
  {
    passphrase: "example passphrase",
    recipe: { kdf: "sha256", iterations: 3 },
    chain: "bitcoin",
    compressed: true,
    privateKey: "bddfabd33719c10fa1701f6da9ea7a9caa829b906d860a2d21ca1c39aa5d0eda",
    publicKey: "030c892dea4afc3ff5c22ed654b2082a4abe1ebb5bc5fb52e0d951db15c66fab10",
    address: "1BUUmQB5bjarzbQRb23czCexTmrWPdv8u8",
  },
  {
    passphrase: "example passphrase",
    recipe: { kdf: "keccak256" },
    chain: "ethereum",
    compressed: undefined,
    privateKey: "80c6781db380d4b92b845801b889b1f04ea93433fac5b19c9d0be7edb0b6e5e7",
    publicKey: "0248877131c564fe7001a1e8c3abc13a2cc30144b4bfc9527e38a09fab0577bac2",
    address: "0x98f5895db6EA91E06A60A875662ea0a626944866",
  },
  {
    passphrase: "abc",
    recipe: { kdf: "sha3_256" },
    chain: "bitcoin",
    compressed: true,
    privateKey: "3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532",
    publicKey: "03a93aa47d0154a9726b3c30df4ec2cd6e9a990183d1ebdc5981f297f95b359a1a",
    address: "14maSzk1vRMdAgz6GTPmzsyZTQYSu5SoS9",
  },
] as const;

/**
 * WarpWallet keys of `Je`, checked with `node:crypto`. The first is WarpWallet challenge 1
 * (`warp/challenge-1` in `agntn/puzzles`), its public key from the claim transaction.
 */
export const warpWalletVectors = [
  {
    passphrase: "Je",
    salt: "",
    privateKey: "20f5df9cba8251e90a66d3aa1ca2849b12eaca135abb837671ac4a2bc2014e2b",
    publicKey:
      "045f751d820a69524eb71d48ddc6a231ba019b1461f58b0266cbbec617f9e80c6e573582b37014ce7ba7eaf9031265c5f022d8cb286f2194344f207eaa44bb51af",
    address: "1JKb1617p68H5MPkoNaMtaJCqKDU3h8qSn",
  },
  {
    passphrase: "Je",
    salt: "a@b.c",
    privateKey: "ec0ab56e294ad0ca880f4fd6ec0968ee7d084762288d0842a8f15bd44903b15a",
  },
] as const;

/** Passphrase and salt of `brainwalletVectors`, the salt also as the hex the tool takes. */
export const brainwalletInput = {
  passphrase: "example passphrase",
  salt: "example salt",
  saltHex: "6578616d706c652073616c74",
} as const;

/**
 * Version 3 keystores. The first three are geth's `accounts/keystore/testdata/v3_test_vector.json`,
 * the two short keys from early geth that dropped leading zeros. The last one comes from ethers v6
 * `encryptKeystoreJsonSync` with fixed salt, IV and UUID, and writes `Crypto` capitalized.
 * Addresses and public keys from ethers.
 */
export const storeVectors = [
  {
    name: "geth pbkdf2",
    keystore: {
      crypto: {
        cipher: "aes-128-ctr",
        cipherparams: { iv: "6087dab2f9fdbbfaddc31a909735c1e6" },
        ciphertext: "5318b4d5bcd28de64ee5559e671353e16f075ecae9f99c7a79a38af5f869aa46",
        kdf: "pbkdf2",
        kdfparams: {
          c: 262144,
          dklen: 32,
          prf: "hmac-sha256",
          salt: "ae3cd4e7013836a3df6bd7241b12db061dbe2c6785853cce422d148a624ce0bd",
        },
        mac: "517ead924a9d0dc3124507e3393d175ce3ff7c1e96529c6c555ce9e51205e9b2",
      },
      id: "3198bc9c-6672-5ab3-d995-4942343ae5b6",
      version: 3,
    },
    password: "testpassword",
    privateKey: "7a28b5ba57c53603b0b07b56bba752f7784bf506fa95edc395f5cf6c7514fe9d",
    publicKey: "0332d87c5cd4b31d81c5b010af42a2e413af253dc3a91bd3d53c6b2c45291c3de7",
    address: "0x008AeEda4D805471dF9b2A5B0f38A0C3bCBA786b",
  },
  {
    name: "geth 31 byte key",
    keystore: {
      crypto: {
        cipher: "aes-128-ctr",
        cipherparams: { iv: "e0c41130a323adc1446fc82f724bca2f" },
        ciphertext: "9517cd5bdbe69076f9bf5057248c6c050141e970efa36ce53692d5d59a3984",
        kdf: "scrypt",
        kdfparams: {
          dklen: 32,
          n: 2,
          r: 8,
          p: 1,
          salt: "711f816911c92d649fb4c84b047915679933555030b3552c1212609b38208c63",
        },
        mac: "d5e116151c6aa71470e67a7d42c9620c75c4d23229847dcc127794f0732b0db5",
      },
      id: "fecfc4ce-e956-48fd-953b-30f8b52ed66c",
      version: 3,
    },
    password: "foo",
    privateKey: "00fa7b3db73dc7dfdf8c5fbdb796d741e4488628c41fc4febd9160a866ba0f35",
    publicKey: "0380eabc89985bd5928ce8ae28daceec6491d8f0d9891b5fe439f4b420138e818a",
    address: "0xd1E64E5480bFaf733Ba7D48712DEcb8227797a4e",
  },
  {
    name: "geth 30 byte key",
    keystore: {
      crypto: {
        cipher: "aes-128-ctr",
        cipherparams: { iv: "3ca92af36ad7c2cd92454c59cea5ef00" },
        ciphertext: "108b7d34f3442fc26ab1ab90ca91476ba6bfa8c00975a49ef9051dc675aa",
        kdf: "scrypt",
        kdfparams: {
          dklen: 32,
          n: 2,
          r: 8,
          p: 1,
          salt: "d0769e608fb86cda848065642a9c6fa046845c928175662b8e356c77f914cd3b",
        },
        mac: "75d0e6759f7b3cefa319c3be41680ab6beea7d8328653474bd06706d4cc67420",
      },
      id: "a37e1559-5955-450d-8075-7b8931b392b2",
      version: 3,
    },
    password: "foo",
    privateKey: "000081c29e8142bb6a81bef5a92bda7a8328a5c85bb2f9542e76f9b0f94fc018",
    publicKey: "0210e472f71385288eba6e66a8d63beb83fc663d962e8546bc61e1035d59ed634a",
    address: "0x31e9D1e6D844bd3a536800Ef8d8Be6A9975Db509",
  },
  {
    name: "ethers scrypt",
    keystore: {
      address: "008aeeda4d805471df9b2a5b0f38a0c3bcba786b",
      id: "33333333-3333-4333-b333-333333333333",
      version: 3,
      Crypto: {
        cipher: "aes-128-ctr",
        cipherparams: { iv: "22222222222222222222222222222222" },
        ciphertext: "8bf4b5ca6bdf32b5ac036bb2cffa775045e38cffa364c4e9e3916899cac0e952",
        kdf: "scrypt",
        kdfparams: {
          salt: "1111111111111111111111111111111111111111111111111111111111111111",
          n: 1024,
          dklen: 32,
          p: 1,
          r: 8,
        },
        mac: "25c8e4853b36ed31a5068ebcc98429b4d486e4e62b5eae1c989acbc769d26061",
      },
    },
    password: "zażółć gęślą jaźń",
    privateKey: "7a28b5ba57c53603b0b07b56bba752f7784bf506fa95edc395f5cf6c7514fe9d",
    publicKey: "0332d87c5cd4b31d81c5b010af42a2e413af253dc3a91bd3d53c6b2c45291c3de7",
    address: "0x008AeEda4D805471dF9b2A5B0f38A0C3bCBA786b",
  },
] as const;

/**
 * Old seeds: Electrum 94a400fa `test_electrum_seed_old`, then hex and 24 words of our own.
 * Every key and address checked with Electrum 4.8.1 `keystore.from_seed`.
 */
export const electrumOldVectors = [
  {
    name: "vector",
    mnemonic:
      "powerful random nobody notice nothing important anyway look away hidden message over",
    hexSeed: "acb740e454c3134901d7c8f16497cc1c",
    masterPublicKey:
      "e9d4b7866dd1e91c862aebf62a49548c7dbf7bcc6e4b7b8c9da820c7737968df9c09d5a3e271dc814a29981f81b3faaf2737b551ef5dcc6189cf0f8252c442b3",
    children: [
      {
        change: 0,
        index: 0,
        publicKey:
          "045f7ba332df2a7b4f5d13f246e307c9174cfa9b8b05f3b83410a3c23ef8958d610be285963d67c7bc1feb082f168fa9877c25999963ff8b56b242a852b23e25ed",
        address: "1FJEEB8ihPMbzs2SkLmr37dHyRFzakqUmo",
      },
      {
        change: 1,
        index: 0,
        publicKey:
          "04c291245c2ee3babb2a35c39389df56540867f93794215f743b9aa97f5ba114c4cdee8d49d877966728b76bc649bb349efd73adef1d77452a9aac26f8c51ae1dd",
        address: "1KRW8pH6HFHZh889VDq6fEKvmrsmApwNfe",
      },
      {
        change: 0,
        index: 5,
        publicKey:
          "04935970bd7c9e51bfe8e1135bb89a8ce09f8876d60d81ba4432f5e6fa394e6d09c9ba78f8d87aa7c519892a6adb5e7b39702379411dd7ba49f324f8c7e4e51f17",
        address: "19iKVhJM5LYQWgecruHP3CjvhK2jmL1cHg",
      },
    ],
  },
  {
    name: "hex32",
    mnemonic: "00112233445566778899aabbccddeeff",
    masterPublicKey:
      "8209d4eb034ca5f7ec2783b52f1905f81a2a0e6aaace9277833d868e4531989a5abe1162beaf6e86e97f97618ef79f1e2ce3beef1cfd65243c35e4199a3b7c81",
    children: [
      {
        change: 0,
        index: 0,
        publicKey:
          "0443f5a3a03ee20f4cdb7ed7d12521db4a0fe09324d7f8363ae50bd17e509e7f5740de821f35c7cd45e7a74bd5e32e28d7e33b26dfe35a0d5ae5eab04073a0c167",
        address: "1JWcDJsfwi2oFYdWYq3qMQPW52mu2XPUyY",
      },
      {
        change: 1,
        index: 0,
        publicKey:
          "042d9b00840b01934c8d28bcc59e8643e54ba3e48d15d5d13c1296ba0bb935d8ae18b58e4c43a7adfac5a6604c08a627052f72d18a70c20210827cad1e4bfde5c0",
        address: "1FRP6p5MoagpJABos6y95KhoKshYjTcbLB",
      },
      {
        change: 0,
        index: 5,
        publicKey:
          "04534078d0fb75f8773633e2eafe6acd731ca8da0fd4aa0a4ed789abd281433a8a740cf31a7823f04649e7e4c610b46969c4ebf66126f5c7509d0390caf566fdf8",
        address: "12AxrizFd89sXtkgcqEokzLGC8hLdhUSgg",
      },
    ],
  },
  {
    name: "hex64",
    mnemonic: "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff",
    masterPublicKey:
      "419b285b5750889fe303ed2aef2e5d554ecbf3d7816a9b56b9efd048c58d7018ca82eea9e60782c72ef2d90f93fb7e75cdab7f1a8d873d3ef31e3c7880814e05",
    children: [
      {
        change: 0,
        index: 0,
        publicKey:
          "04be24f1058514d73c34bdf92777a1008cf20803bb635568875cd19ab8dc598655eac680230c723d1c95088f3bdcbb81a7d9d23f134c932d523ef8c3e0f2143fb8",
        address: "14UzaxxhBMk3Ardn2GKthzAnHTifMCLMzg",
      },
      {
        change: 1,
        index: 0,
        publicKey:
          "0453b81c6389e4cce576bf3af3bfd621dd5c28cbea6d4dc15d0a665d1550ffa47024ebda1f55119716cc94f0f4cfccf529dc94d2aeede973a4c05dd6adb4550049",
        address: "14B5L6G39ybSK7TcBCZ2Kii4wrVK6C5Uim",
      },
      {
        change: 0,
        index: 5,
        publicKey:
          "0476d7fbad6344a30d6adc86e4509f0ed0b12a5774ff8328f8bafd984e611516ff9a4fa7ffb1488106dbf949b3ae99296eff829a551f6975021c918ae8f523c2c4",
        address: "1M3HM6nzkYL783CPx9coFtAnxFBWrgsJLp",
      },
    ],
  },
  {
    name: "words24",
    mnemonic:
      "like like like like like like like like like like like like like like like like like like like like like like like like",
    masterPublicKey:
      "60cd6d0d5d7f32b92c9ee7b37ff37c2327eaf22a6df66613b6f11fca22145465fd8a576a9ba858dd2426dd149714f0d0ad66cecd186e810b6148bf9f84d34a15",
    children: [
      {
        change: 0,
        index: 0,
        publicKey:
          "0417a4667a00a6395a5c99e06c24f8f5dc8a545a72559a0bcdec2ce67fa1b962359a2506f44fdab6aca989e662a92ac4d107f6078d6d6144933fdfdc76df72e937",
        address: "13advkyrVrsYnnURbdtsDa4p8CaG7tLFc7",
      },
      {
        change: 1,
        index: 0,
        publicKey:
          "04459a0c87fb8bbc6d3330c3c3837f3cb187a10a21242da5de6494aa7db161d3735d2b8937fa287a0c442e9c2bff034ffdae2091aa7e5e16847e8d118e46fcb6e2",
        address: "16WPFmLPcqKwnLui1g5bXUDKmKqBq4LUM5",
      },
      {
        change: 0,
        index: 5,
        publicKey:
          "041d07c359f567f28548646bb28814680f7052b88f0160e8b6014dff2f299263bc4ec2eefdd4627c8c66f1208262febc0cbff7ae6bda0633d69fa70577d94d2f32",
        address: "13PFwGsbfpbsPC3oGJjNRv2G3Nbzf9Ef6Y",
      },
    ],
  },
] as const;

/** Addresses the wallet scan has to reach, each from a source outside this library. */
export const hdScanVectors = {
  /** Solved quizchain block 74, the vector of agntn/keys#188. */
  puzzle: {
    mnemonic: "apology tonight anxiety cloud oven excess object purity leopard sing sing poet",
    address: "1HbUcHKfpkUSssNtcfS3vKzdTMue3EByMQ",
    path: "m/44'/0'/0'/0/0",
  },
  /** First receiving addresses of the BIP84 and BIP86 test vectors, from the reference mnemonic. */
  segwit: { address: "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu", path: "m/84'/0'/0'/0/0" },
  taproot: {
    address: "bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr",
    path: "m/86'/0'/0'/0/0",
  },
  /** Ledger's root Solana address of the reference mnemonic, from qntx/kobe's vectors. */
  solanaRoot: { address: "D2PPQSYFe83nDzk96FqGumVU8JA7J8vj2Rhjc2oXzEi5", path: "m/44'/501'" },
  /** bip32 2.0.5 and tweetnacl 1.0.3 in incognitochain/incognito-extension-2.0's Sollet test. */
  sollet: {
    mnemonic: "iron language purpose cargo access peanut insane pencil still burst sing nurse",
    address: "FTTRznSXjgQg8CxfvsgxbKCNTYCZ3m6kNVTxaXyj2zNC",
    path: "m/501'/0'/0/0",
  },
} as const;

/** Entropy that means something. Digests from coreutils `md5sum`, `sha1sum` and `sha256sum`. */
export const entropyProfileVectors = {
  text: {
    entropy: "68656c6c6f20776f726c642031323334",
    text: "hello world 1234",
    mnemonic: "half clock brand tattoo alter response situate milk cage maze mimic harbor",
  },
  md5Empty: "d41d8cd98f00b204e9800998ecf8427e",
  sha1Satoshi: "df60cdc9182e4ce7d68b6baaaf2312f27a7a025c",
  sha256Bitcoin: "6b88c087247aa2f07ee1c5956b8e1a9f4c7f892a70e324f1bb3d161e05ca107b",
  md5Given: { text: "red blue green", digest: "0f26a0352db2265b7ce21e58c8525881" },
} as const;

/**
 * Core's sighash.json (sighash reversed), the signed BIP143 examples, BIP341 `keyPathSpending[0]`
 * and txid 9ec4bc49...c4b1 from 2012, two inputs under one nonce and loose DER.
 */
export const transactionVectors = {
  legacy: {
    none: {
      transaction:
        "2f7353dd02e395b0a4d16da0f7472db618857cd3de5b9e2789232952a9b154d249102245fd030000000151617fd88f103280b85b0a198198e438e7cab1a4c92ba58409709997cc7a65a619eb9eec3c0200000003636aabffffffff0397481c0200000000045300636a0dc97803000000000009d389030000000003ac6a53134007bb",
      script: "0000536552526a",
      index: 0,
      hashType: -1912746174,
      sighash: "30c4cd4bd6b291f7e9489cc4b4440a083f93a7664ea1f93e77a9597dab8ded9c",
    },
    single: {
      transaction:
        "6f62138301436f33a00b84a26a0457ccbfc0f82403288b9cbae39986b34357cb2ff9b889b302000000045253655335a7ff6701bac9960400000000086552ab656352635200000000",
      script: "6aac51",
      index: 0,
      hashType: 1444414211,
      sighash: "502a2435fd02898d2ff3ab08a3c19078414b32ec9b73d64a944834efc9dae10c",
    },
    allAnyoneCanPay: {
      transaction:
        "e3cdbfb4014d90ae6a4401e85f7ac717adc2c035858bf6ff48979dd399d155bce1f150daea0300000002ac51a67a0d39017f6c71040000000005535200535200000000",
      script: "",
      index: 0,
      hashType: -1899950911,
      sighash: "c1c7df8206e661d593f6455db1d61a364a249407f88e99ecad05346e495b38d7",
    },
    codeSeparator: {
      transaction:
        "b240517501334021240427adb0b413433641555424f6d24647211e3e6bfbb22a8045cbda2f000000000071bac8630112717802000000000000000000",
      script: "6a5165abac52656551",
      index: 0,
      hashType: 1790414254,
      sighash: "2c8be597620d95abd88f9c1cf4967c1ae3ca2309f3afec8928058c9598660e9e",
    },
  },
  p2wpkh: {
    transaction:
      "01000000000102fff7f7881a8099afa6940d42d1e7f6362bec38171ea3edf433541db4e4ad969f00000000494830450221008b9d1dc26ba6a9cb62127b02742fa9d754cd3bebf337f7a55d114c8e5cdd30be022040529b194ba3f9281a99f2b1c0a19c0489bc22ede944ccf4ecbab4cc618ef3ed01eeffffffef51e1b804cc89d182d279655c3aa89e815b1b309fe287d9b2b55d57b90ec68a0100000000ffffffff02202cb206000000001976a9148280b37df378db99f66f85c95a783a76ac7a6d5988ac9093510d000000001976a9143bde42dbee7e4dbe6a21b2d50ce2f0167faa815988ac000247304402203609e17b84f6a7d30c80bfa610b5b4542f32a8a0d5447a12fb1366d7f01cc44a0220573a954c4518331561406f90300e8f3358f51928d43c212a8caed02de67eebee0121025476c2e83188368da1ff3e292e7acafcdb3566bb0ad253f62fc70f07aeee635711000000",
    spent: [
      {
        script: "2103c9f4836b9a4f77fc0d81f7bcb01b7f1b35916864b9476c241ce9fc198bd25432ac",
        value: 625000000,
      },
      {
        script: "00141d0f172a0ecb48aee1be1f2687d2963ae33f71a1",
        value: 600000000,
      },
    ],
    sighash: "c37af31116d1b27caf68aae9e3ac82f1477929014d5b917657d0eb49478cb670",
    publicKey: "025476c2e83188368da1ff3e292e7acafcdb3566bb0ad253f62fc70f07aeee6357",
    p2pkPublicKey: "03c9f4836b9a4f77fc0d81f7bcb01b7f1b35916864b9476c241ce9fc198bd25432",
  },
  p2shP2wpkh: {
    transaction:
      "01000000000101db6b1b20aa0fd7b23880be2ecbd4a98130974cf4748fb66092ac4d3ceb1a5477010000001716001479091972186c449eb1ded22b78e40d009bdf0089feffffff02b8b4eb0b000000001976a914a457b684d7f0d539a46a45bbc043f35b59d0d96388ac0008af2f000000001976a914fd270b1ee6abcaea97fea7ad0402e8bd8ad6d77c88ac02473044022047ac8e878352d3ebbde1c94ce3a10d057c24175747116f8288e5d794d12d482f0220217f36a485cae903c713331d877c1f64677e3622ad4010726870540656fe9dcb012103ad1d8e89212f0b92c74d23bb710c00662ad1470198ac48c43f7d6f93a2a2687392040000",
    spent: [
      {
        script: "a9144733f37cf4db86fbc2efed2500b4f4e49f31202387",
        value: 1000000000,
      },
    ],
    sighash: "64f3b0f4dd2bb3aa1ce8566d220cc74dda9df97d8490cc81d89d735c92e59fb6",
    publicKey: "03ad1d8e89212f0b92c74d23bb710c00662ad1470198ac48c43f7d6f93a2a26873",
  },
  p2shP2wsh: {
    transaction:
      "0100000000010136641869ca081e70f394c6948e8af409e18b619df2ed74aa106c1ca29787b96e0100000023220020a16b5755f7f6f96dbd65f5f0d6ab9418b89af4b1f14a1bb8a09062c35f0dcb54ffffffff0200e9a435000000001976a914389ffce9cd9ae88dcc0631e88a821ffdbe9bfe2688acc0832f05000000001976a9147480a33f950689af511e6e84c138dbbd3c3ee41588ac080047304402206ac44d672dac41f9b00e28f4df20c52eeb087207e8d758d76d92c6fab3b73e2b0220367750dbbe19290069cba53d096f44530e4f98acaa594810388cf7409a1870ce01473044022068c7946a43232757cbdf9176f009a928e1cd9a1a8c212f15c1e11ac9f2925d9002205b75f937ff2f9f3c1246e547e54f62e027f64eefa2695578cc6432cdabce271502473044022059ebf56d98010a932cf8ecfec54c48e6139ed6adb0728c09cbe1e4fa0915302e022007cd986c8fa870ff5d2b3a89139c9fe7e499259875357e20fcbb15571c76795403483045022100fbefd94bd0a488d50b79102b5dad4ab6ced30c4069f1eaa69a4b5a763414067e02203156c6a5c9cf88f91265f5a942e96213afae16d83321c8b31bb342142a14d16381483045022100a5263ea0553ba89221984bd7f0b13613db16e7a70c549a86de0cc0444141a407022005c360ef0ae5a5d4f9f2f87a56c1546cc8268cab08c73501d6b3be2e1e1a8a08824730440220525406a1482936d5a21888260dc165497a90a15669636d8edca6b9fe490d309c022032af0c646a34a44d1f4576bf6a4a74b67940f8faa84c7df9abe12a01a11e2b4783cf56210307b8ae49ac90a048e9b53357a2354b3334e9c8bee813ecb98e99a7e07e8c3ba32103b28f0c28bfab54554ae8c658ac5c3e0ce6e79ad336331f78c428dd43eea8449b21034b8113d703413d57761b8b9781957b8c0ac1dfe69f492580ca4195f50376ba4a21033400f6afecb833092a9a21cfdf1ed1376e58c5d1f47de74683123987e967a8f42103a6d48b1131e94ba04d9737d61acdaa1322008af9602b3b14862c07a1789aac162102d8b661b0b3302ee2f162b09e07a55ad5dfbe673a9f01d9f0c19617681024306b56ae00000000",
    spent: [
      {
        script: "a9149993a429037b5d912407a71c252019287b8d27a587",
        value: 987654321,
      },
    ],
    signatures: [
      [
        1,
        "185c0be5263dce5b4bb50a047973c1b6272bfbd0103a89444597dc40b248ee7c",
        "0307b8ae49ac90a048e9b53357a2354b3334e9c8bee813ecb98e99a7e07e8c3ba3",
      ],
      [
        2,
        "e9733bc60ea13c95c6527066bb975a2ff29a925e80aa14c213f686cbae5d2f36",
        "03b28f0c28bfab54554ae8c658ac5c3e0ce6e79ad336331f78c428dd43eea8449b",
      ],
      [
        3,
        "1e1f1c303dc025bd664acb72e583e933fae4cff9148bf78c157d1e8f78530aea",
        "034b8113d703413d57761b8b9781957b8c0ac1dfe69f492580ca4195f50376ba4a",
      ],
      [
        129,
        "2a67f03e63a6a422125878b40b82da593be8d4efaafe88ee528af6e5a9955c6e",
        "033400f6afecb833092a9a21cfdf1ed1376e58c5d1f47de74683123987e967a8f4",
      ],
      [
        130,
        "781ba15f3779d5542ce8ecb5c18716733a5ee42a6f51488ec96154934e2c890a",
        "03a6d48b1131e94ba04d9737d61acdaa1322008af9602b3b14862c07a1789aac16",
      ],
      [
        131,
        "511e8e52ed574121fc1b654970395502128263f62662e076dc6baf05c2e6a99b",
        "02d8b661b0b3302ee2f162b09e07a55ad5dfbe673a9f01d9f0c19617681024306b",
      ],
    ],
  },
  taproot: {
    unsigned:
      "02000000097de20cbff686da83a54981d2b9bab3586f4ca7e48f57f5b55963115f3b334e9c010000000000000000d7b7cab57b1393ace2d064f4d4a2cb8af6def61273e127517d44759b6dafdd990000000000fffffffff8e1f583384333689228c5d28eac13366be082dc57441760d957275419a418420000000000fffffffff0689180aa63b30cb162a73c6d2a38b7eeda2a83ece74310fda0843ad604853b0100000000feffffffaa5202bdf6d8ccd2ee0f0202afbbb7461d9264a25e5bfd3c5a52ee1239e0ba6c0000000000feffffff956149bdc66faa968eb2be2d2faa29718acbfe3941215893a2a3446d32acd050000000000000000000e664b9773b88c09c32cb70a2a3e4da0ced63b7ba3b22f848531bbb1d5d5f4c94010000000000000000e9aa6b8e6c9de67619e6a3924ae25696bb7b694bb677a632a74ef7eadfd4eabf0000000000ffffffffa778eb6a263dc090464cd125c466b5a99667720b1c110468831d058aa1b82af10100000000ffffffff0200ca9a3b000000001976a91406afd46bcdfd22ef94ac122aa11f241244a37ecc88ac807840cb0000000020ac9a87f5594be208f8532db38cff670c450ed2fea8fcdefcc9a663f78bab962b0065cd1d",
    signed:
      "020000000001097de20cbff686da83a54981d2b9bab3586f4ca7e48f57f5b55963115f3b334e9c010000000000000000d7b7cab57b1393ace2d064f4d4a2cb8af6def61273e127517d44759b6dafdd990000000000fffffffff8e1f583384333689228c5d28eac13366be082dc57441760d957275419a41842000000006b4830450221008f3b8f8f0537c420654d2283673a761b7ee2ea3c130753103e08ce79201cf32a022079e7ab904a1980ef1c5890b648c8783f4d10103dd62f740d13daa79e298d50c201210279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798fffffffff0689180aa63b30cb162a73c6d2a38b7eeda2a83ece74310fda0843ad604853b0100000000feffffffaa5202bdf6d8ccd2ee0f0202afbbb7461d9264a25e5bfd3c5a52ee1239e0ba6c0000000000feffffff956149bdc66faa968eb2be2d2faa29718acbfe3941215893a2a3446d32acd050000000000000000000e664b9773b88c09c32cb70a2a3e4da0ced63b7ba3b22f848531bbb1d5d5f4c94010000000000000000e9aa6b8e6c9de67619e6a3924ae25696bb7b694bb677a632a74ef7eadfd4eabf0000000000ffffffffa778eb6a263dc090464cd125c466b5a99667720b1c110468831d058aa1b82af10100000000ffffffff0200ca9a3b000000001976a91406afd46bcdfd22ef94ac122aa11f241244a37ecc88ac807840cb0000000020ac9a87f5594be208f8532db38cff670c450ed2fea8fcdefcc9a663f78bab962b0141ed7c1647cb97379e76892be0cacff57ec4a7102aa24296ca39af7541246d8ff14d38958d4cc1e2e478e4d4a764bbfd835b16d4e314b72937b29833060b87276c030141052aedffc554b41f52b521071793a6b88d6dbca9dba94cf34c83696de0c1ec35ca9c5ed4ab28059bd606a4f3a657eec0bb96661d42921b5f50a95ad33675b54f83000141ff45f742a876139946a149ab4d9185574b98dc919d2eb6754f8abaa59d18b025637a3aa043b91817739554f4ed2026cf8022dbd83e351ce1fabc272841d2510a010140b4010dd48a617db09926f729e79c33ae0b4e94b79f04a1ae93ede6315eb3669de185a17d2b0ac9ee09fd4c64b678a0b61a0a86fa888a273c8511be83bfd6810f0247304402202b795e4de72646d76eab3f0ab27dfa30b810e856ff3a46c9a702df53bb0d8cc302203ccc4d822edab5f35caddb10af1be93583526ccfbade4b4ead350781e2f8adcd012102f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f90141a3785919a2ce3c4ce26f298c3d51619bc474ae24014bcdd31328cd8cfbab2eff3395fa0a16fe5f486d12f22a9cedded5ae74feb4bbe5351346508c5405bcfee0020141ea0c6ba90763c2d3a296ad82ba45881abb4f426b3f87af162dd24d5109edc1cdd11915095ba47c3a9963dc1e6c432939872bc49212fe34c632cd3ab9fed429c4820141bbc9584a11074e83bc8c6759ec55401f0ae7b03ef290c3139814f545b58a9f8127258000874f44bc46db7646322107d4d86aec8e73b8719a61fff761d75b5dd9810065cd1d",
    spent: [
      {
        script: "512053a1f6e454df1aa2776a2814a721372d6258050de330b3c6d10ee8f4e0dda343",
        value: 420000000,
      },
      {
        script: "5120147c9c57132f6e7ecddba9800bb0c4449251c92a1e60371ee77557b6620f3ea3",
        value: 462000000,
      },
      {
        script: "76a914751e76e8199196d454941c45d1b3a323f1433bd688ac",
        value: 294000000,
      },
      {
        script: "5120e4d810fd50586274face62b8a807eb9719cef49c04177cc6b76a9a4251d5450e",
        value: 504000000,
      },
      {
        script: "512091b64d5324723a985170e4dc5a0f84c041804f2cd12660fa5dec09fc21783605",
        value: 630000000,
      },
      {
        script: "00147dd65592d0ab2fe0d0257d571abf032cd9db93dc",
        value: 378000000,
      },
      {
        script: "512075169f4001aa68f15bbed28b218df1d0a62cbbcf1188c6665110c293c907b831",
        value: 672000000,
      },
      {
        script: "5120712447206d7a5238acc7ff53fbe94a3b64539ad291c7cdbc490b7577e4b17df5",
        value: 546000000,
      },
      {
        script: "512077e30a5522dd9f894c3f8b8bd4c4b2cf82ca7da8a3ea6a239655c39c050ab220",
        value: 588000000,
      },
    ],
    inputs: [
      {
        index: 0,
        hashType: 3,
        sighash: "2514a6272f85cfa0f45eb907fcb0d121b808ed37c6ea160a5a9046ed5526d555",
      },
      {
        index: 1,
        hashType: 131,
        sighash: "325a644af47e8a5a2591cda0ab0723978537318f10e6a63d4eed783b96a71a4d",
      },
      {
        index: 3,
        hashType: 1,
        sighash: "bf013ea93474aa67815b1b6cc441d23b64fa310911d991e713cd34c7f5d46669",
      },
      {
        index: 4,
        hashType: 0,
        sighash: "4f900a0bae3f1446fd48490c2958b5a023228f01661cda3496a11da502a7f7ef",
      },
      {
        index: 6,
        hashType: 2,
        sighash: "15f25c298eb5cdc7eb1d638dd2d45c97c4c59dcaec6679cfc16ad84f30876b85",
      },
      {
        index: 7,
        hashType: 130,
        sighash: "cd292de50313804dabe4685e83f923d2969577191a3e1d2882220dca88cbeb10",
      },
      {
        index: 8,
        hashType: 129,
        sighash: "cccb739eca6c13a8a89e6e5cd317ffe55669bbda23f2fd37b0f18755e008edd2",
      },
    ],
  },
  reusedNonce2012: {
    transaction:
      "0100000002f64c603e2f9f4daf70c2f4252b2dcdb07cc0192b7238bc9c3dacbae555baf701010000008a4730440220d47ce4c025c35ec440bc81d99834a624875161a26bf56ef7fdc0f5d52f843ad1022044e1ff2dfd8102cf7a47c21d5c9fd5701610d04953c6836596b4fe9dd2f53e3e014104dbd0c61532279cf72981c3584fc32216e0127699635c2789f549e0730c059b81ae133016a69c21e23f1859a95f06d52b7bf149a8f2fe4e8535c8a829b449c5ffffffffff29f841db2ba0cafa3a2a893cd1d8c3e962e8678fc61ebe89f415a46bc8d9854a010000008a4730440220d47ce4c025c35ec440bc81d99834a624875161a26bf56ef7fdc0f5d52f843ad102209a5f1c75e461d7ceb1cf3cab9013eb2dc85b6d0da8c3c6e27e3a5a5b3faa5bab014104dbd0c61532279cf72981c3584fc32216e0127699635c2789f549e0730c059b81ae133016a69c21e23f1859a95f06d52b7bf149a8f2fe4e8535c8a829b449c5ffffffffff01a0860100000000001976a91470792fb74a5df745bac07df6fe020f871cbb293b88ac00000000",
    spent: [
      {
        script: "76a91470792fb74a5df745bac07df6fe020f871cbb293b88ac",
        value: 130000,
      },
      {
        script: "76a91470792fb74a5df745bac07df6fe020f871cbb293b88ac",
        value: 20000,
      },
    ],
    r: "d47ce4c025c35ec440bc81d99834a624875161a26bf56ef7fdc0f5d52f843ad1",
    publicKey:
      "04dbd0c61532279cf72981c3584fc32216e0127699635c2789f549e0730c059b81ae133016a69c21e23f1859a95f06d52b7bf149a8f2fe4e8535c8a829b449c5ff",
  },
} as const;

/**
 * Mainnet transactions, one per signing rule, each `json` from `eth_getTransactionByHash`. The raw
 * form of `preEip155` and `type1` is rebuilt from it and hashes to `hash`. Each key derives `from`.
 */
export const evmTransactionVectors = {
  preEip155: {
    raw: "0xf86780862d79883d2000825208945df9b87991262f6ba471f09758cde1c0fc1de734827a69801ca088ff6cf0fefd94db46111149ae4bfc179e9b94721fffd821d38d16464b3f71d0a045e0aff800961cfce805daef7016b9b675c137a6a41a548f7b60a3484c06a33a",
    json: {
      type: "0x0",
      nonce: "0x0",
      gasPrice: "0x2d79883d2000",
      gas: "0x5208",
      to: "0x5df9b87991262f6ba471f09758cde1c0fc1de734",
      value: "0x7a69",
      input: "0x",
      r: "0x88ff6cf0fefd94db46111149ae4bfc179e9b94721fffd821d38d16464b3f71d0",
      s: "0x45e0aff800961cfce805daef7016b9b675c137a6a41a548f7b60a3484c06a33a",
      v: "0x1c",
      hash: "0x5c504ed432cb51138bcf09aa5e8a410dd4a1e204ef84bfed1be16dfba1b22060",
      from: "0xa1e4380a3b1f749673e270229993ee55f35663b4",
    },
    hash: "0x5c504ed432cb51138bcf09aa5e8a410dd4a1e204ef84bfed1be16dfba1b22060",
    publicKey:
      "04376fc429acc35e610f75b14bc96242b13623833569a5bb3d72c17be7e51da0bb58e48e2462a59897cead8ab88e78709f9d24fd6ec24d1456f43aae407a8970e4",
    address: "0xA1E4380A3B1f749673E270229993eE55F35663b4",
    z: "19b1e28c14f33e74b96b88eba97d4a4fc8a97638d72e972310025b7e1189b049",
  },
  eip155: {
    raw: "0xf8a980850649534e0082cb32946b175474e89094c44da98b954eedeac495271d0f80b844a9059cbb000000000000000000000000d8d8bc3bb68ec59a8491af4257522dfe4f0b94120000000000000000000000000000000000000000000000056bc75e2d6310000026a06c4de940075ed7c67661cc141747c80bffdd5a48d0a9c49fedc95ff53270a72ca034f8ce13d98c42ff8af4e93f399aa20e44988973c1b0ae24d3c9bfbb4ef7ba81",
    json: {
      type: "0x0",
      chainId: "0x1",
      nonce: "0x0",
      gasPrice: "0x649534e00",
      gas: "0xcb32",
      to: "0x6b175474e89094c44da98b954eedeac495271d0f",
      value: "0x0",
      input:
        "0xa9059cbb000000000000000000000000d8d8bc3bb68ec59a8491af4257522dfe4f0b94120000000000000000000000000000000000000000000000056bc75e2d63100000",
      r: "0x6c4de940075ed7c67661cc141747c80bffdd5a48d0a9c49fedc95ff53270a72c",
      s: "0x34f8ce13d98c42ff8af4e93f399aa20e44988973c1b0ae24d3c9bfbb4ef7ba81",
      v: "0x26",
      hash: "0x91968c60519866e1a982177ffca22d60520904e53ae6d11814fbc501ad0289bd",
      from: "0x6f85d220c70abb69a1205b96b566c1ed5d9c3831",
    },
    hash: "0x91968c60519866e1a982177ffca22d60520904e53ae6d11814fbc501ad0289bd",
    publicKey:
      "04f1100d322a28855e242c57d4481192396ac2b50926568e4e12f3a6f2a44e34c9be14b2ebb7352f739ac3aad9563634de2ee2b07352682039deceaeb12ae2fafc",
    address: "0x6f85D220C70abB69a1205B96b566c1eD5d9c3831",
    z: "464935fd6a513df7a77f031ce2b4e0e4b14e3675832b16ccd18274e05b28c35d",
  },
  type1: {
    raw: "0x01f9039f018218bf85105e34df0083048a949410a0847c2d170008ddca7c3a688124f49363003280b902e4c11695480000000000000000000000004b274e4a9af31c20ed4151769a88ffe63d9439960000000000000000000000008510211a852f0c5994051dd85eaef73112a82eb5000000000000000000000000000000000000000000000000000000000000012000000000000000000000000000bad4de000000000000000000000000607816a600000000000000000000000000000000000000000000000000000000000002200000000000000000000000000000000000000000000000000000001146aa2600000000000000000000000000000000000000000000000000000000000001bc9b000000000000000000000000eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee000000000000000000000000482579f93dc13e6b434e38b5a0447ca543d88a4600000000000000000000000000000000000000000000000000000000000000c42df546f40000000000000000000000004b274e4a9af31c20ed4151769a88ffe63d943996000000000000000000000000eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee0000000000000000000000007d93f93d41604572119e4be7757a7a4a43705f080000000000000000000000000000000000000000000000003782dace9d90000000000000000000000000000000000000000000000000000000000000000000a00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000082b5a61569b5898ac347c82a594c86699f1981aa88ca46a6a00b8e4f27b3d17bdf3714e7c0ca6a8023b37cca556602fce7dc7daac3fcee1ab04bbb3b94c10dec301cc57266db6567aa073efaa1fa6669bdc6f0877b0aeab4e33d18cb08b8877f08931abf427f11bade042177db48ca956feb114d6f5d56d1f5889047189562ec545e1c000000000000000000000000000000000000000000000000000000000000f84ff7946856ccf24beb7ed77f1f24eee5742f7ece5557e2e1a00000000000000000000000000000000000000000000000000000000000000001d694b1dd690cc9af7bb1a906a9b5a94f94191cc553cec080a0d52f3dbcad3530e73fcef6f4a75329b569a8903bf6d8109a960901f251a37af3a00ecf570e0c0ffa6efdc6e6e49be764b6a1a77e47de7bb99e167544ffbbcd65bc",
    json: {
      type: "0x1",
      chainId: "0x1",
      nonce: "0x18bf",
      gasPrice: "0x105e34df00",
      gas: "0x48a94",
      to: "0x10a0847c2d170008ddca7c3a688124f493630032",
      value: "0x0",
      accessList: [
        {
          address: "0x6856ccf24beb7ed77f1f24eee5742f7ece5557e2",
          storageKeys: ["0x0000000000000000000000000000000000000000000000000000000000000001"],
        },
        {
          address: "0xb1dd690cc9af7bb1a906a9b5a94f94191cc553ce",
          storageKeys: [],
        },
      ],
      input:
        "0xc11695480000000000000000000000004b274e4a9af31c20ed4151769a88ffe63d9439960000000000000000000000008510211a852f0c5994051dd85eaef73112a82eb5000000000000000000000000000000000000000000000000000000000000012000000000000000000000000000bad4de000000000000000000000000607816a600000000000000000000000000000000000000000000000000000000000002200000000000000000000000000000000000000000000000000000001146aa2600000000000000000000000000000000000000000000000000000000000001bc9b000000000000000000000000eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee000000000000000000000000482579f93dc13e6b434e38b5a0447ca543d88a4600000000000000000000000000000000000000000000000000000000000000c42df546f40000000000000000000000004b274e4a9af31c20ed4151769a88ffe63d943996000000000000000000000000eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee0000000000000000000000007d93f93d41604572119e4be7757a7a4a43705f080000000000000000000000000000000000000000000000003782dace9d90000000000000000000000000000000000000000000000000000000000000000000a00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000082b5a61569b5898ac347c82a594c86699f1981aa88ca46a6a00b8e4f27b3d17bdf3714e7c0ca6a8023b37cca556602fce7dc7daac3fcee1ab04bbb3b94c10dec301cc57266db6567aa073efaa1fa6669bdc6f0877b0aeab4e33d18cb08b8877f08931abf427f11bade042177db48ca956feb114d6f5d56d1f5889047189562ec545e1c000000000000000000000000000000000000000000000000000000000000",
      r: "0xd52f3dbcad3530e73fcef6f4a75329b569a8903bf6d8109a960901f251a37af3",
      s: "0xecf570e0c0ffa6efdc6e6e49be764b6a1a77e47de7bb99e167544ffbbcd65bc",
      yParity: "0x0",
      v: "0x0",
      hash: "0x851bad0415758075a1eb86776749c829b866d43179c57c3e4a4b9359a0358231",
      from: "0x1ced2cef30d40bb3617f8d455071b69f3b12d06f",
    },
    hash: "0x851bad0415758075a1eb86776749c829b866d43179c57c3e4a4b9359a0358231",
    publicKey:
      "04ba095a84aec66fc31bd5b9939b99846d9ba339ebf65375aed50c3384f7b6b7689592282be76fd178dad103954c86b186e254ec034f20aa9eaba40585a3e9872a",
    address: "0x1cED2cef30d40Bb3617F8d455071b69F3B12D06f",
    z: "894d999ea27537def37534b3d55df3fed4e1492b31e9f640774432d21cf4512c",
  },
  type2: {
    raw: "0x02f87301068405f5e100850299e45aba82520894f755aaace22fcfdcd4e300a3f26249000d95f1b28803b4860307b3664f80c080a03945159237a25c17a158194a90cf98a8cac028616751fc9b318a9aa2cdfd2beea05195431bd190114cb0562ca747c5784b0833369520916ee35ba8d2a78147d662",
    json: {
      type: "0x2",
      chainId: "0x1",
      nonce: "0x6",
      gas: "0x5208",
      maxFeePerGas: "0x299e45aba",
      maxPriorityFeePerGas: "0x5f5e100",
      to: "0xf755aaace22fcfdcd4e300a3f26249000d95f1b2",
      value: "0x3b4860307b3664f",
      accessList: [],
      input: "0x",
      r: "0x3945159237a25c17a158194a90cf98a8cac028616751fc9b318a9aa2cdfd2bee",
      s: "0x5195431bd190114cb0562ca747c5784b0833369520916ee35ba8d2a78147d662",
      yParity: "0x0",
      v: "0x0",
      hash: "0x3131dd70cd075e62d2d790e920f2049b7bb25d2640c8ecf534257aed01aa3134",
      from: "0x9c2f44efad0c1e852a09df9939e6daf061140caf",
      gasPrice: "0x1de33dc41",
    },
    hash: "0x3131dd70cd075e62d2d790e920f2049b7bb25d2640c8ecf534257aed01aa3134",
    publicKey:
      "04e1a30fe567710a3592a56eb479d251fe7456e1f0791c39bf54691a50edab08b44904515ff30c07f354815bb2a45d83576ee8e320ab52058b35e715611fbc4f9d",
    address: "0x9C2F44EFAd0c1E852a09dF9939e6DaF061140CaF",
    z: "9b5cfa17969993d9a389747871fd5a80e82d829b276fa8245492806182b84ea6",
  },
} as const;

/** BIP 381 to 387 descriptors with scripts at indices 0 to 2; Core v31.1 checksums, addresses. */
export const descriptorVectors = {
  generator: "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
  double: "02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5",
  bip: [
    {
      descriptor: "pkh([deadbeef/1/2'/3/4']L4rK1yDtCWekvXuE6oXD9jCYfFNV2cWRpVuPLBcCU2z8TrisoyY1)",
      scripts: ["76a9149a1c78a507689f6f54b847ad1cef1e614ee23f1e88ac"],
    },
    {
      descriptor:
        "pkh(04a34b99f22c790c4e36b2b3c2c35a36db06226e41c692fc82b8b56ac1c540c5bd5b8dec5235a0fa8722476c7709c02559e3aa73aa03918ba2d492eea75abea235)",
      scripts: ["76a914b5bd079c4d57cc7fc28ecf8213a6b791625b818388ac"],
    },
    {
      descriptor: "sh(pk(03a34b99f22c790c4e36b2b3c2c35a36db06226e41c692fc82b8b56ac1c540c5bd))",
      scripts: ["a9141857af51a5e516552b3086430fd8ce55f7c1a52487"],
    },
    {
      descriptor: "sh(pkh(03a34b99f22c790c4e36b2b3c2c35a36db06226e41c692fc82b8b56ac1c540c5bd))",
      scripts: ["a9141a31ad23bf49c247dd531a623c2ef57da3c400c587"],
    },
    {
      descriptor:
        "pkh([bd16bee5/2147483647h]xpub69H7F5dQzmVd3vPuLKtcXJziMEQByuDidnX3YdwgtNsecY5HRGtAAQC5mXTt4dsv9RzyjgDjAQs9VGVV6ydYCHnprc9vvaA5YtqWyL6hyds/0)",
      scripts: ["76a914ebdc90806a9c4356c1c88e42216611e1cb4c1c1788ac"],
    },
    {
      descriptor:
        "wpkh([ffffffff/13']xpub69H7F5d8KSRgmmdJg2KhpAK8SR3DjMwAdkxj3ZuxV27CprR9LgpeyGmXUbC6wb7ERfvrnKZjXoUmmDznezpbZb7ap6r1D3tgFxHmwMkQTPH/1/2/*)",
      scripts: [
        "0014326b2249e3a25d5dc60935f044ee835d090ba859",
        "0014af0bd98abc2f2cae66e36896a39ffe2d32984fb7",
        "00141fa798efd1cbf95cebf912c031b8a4a6e9fb9f27",
      ],
    },
    {
      descriptor:
        "sh(wpkh(xprv9s21ZrQH143K3QTDL4LXw2F7HEK3wJUD2nW2nRk4stbPy6cq3jPPqjiChkVvvNKmPGJxWUtg6LnF5kejMRNNU3TGtRBeJgk33yuGBxrMPHi/10/20/30/40/*h))",
      scripts: [
        "a9149a4d9901d6af519b2a23d4a2f51650fcba87ce7b87",
        "a914bed59fc0024fae941d6e20a3b44a109ae740129287",
        "a9148483aa1116eb9c05c482a72bada4b1db24af654387",
      ],
    },
    {
      descriptor: "wsh(pkh(03a34b99f22c790c4e36b2b3c2c35a36db06226e41c692fc82b8b56ac1c540c5bd))",
      scripts: ["0020338e023079b91c58571b20e602d7805fb808c22473cbc391a41b1bd3a192e75b"],
    },
    {
      descriptor: "wsh(pk(03a34b99f22c790c4e36b2b3c2c35a36db06226e41c692fc82b8b56ac1c540c5bd))",
      scripts: ["00202e271faa2325c199d25d22e1ead982e45b64eeb4f31e73dbdf41bd4b5fec23fa"],
    },
    {
      descriptor:
        "sh(wsh(pkh(03a34b99f22c790c4e36b2b3c2c35a36db06226e41c692fc82b8b56ac1c540c5bd)))",
      scripts: ["a914b61b92e2ca21bac1e72a3ab859a742982bea960a87"],
    },
    {
      descriptor:
        "sh(multi(2,[00000000/111'/222]xprvA1RpRA33e1JQ7ifknakTFpgNXPmW2YvmhqLQYMmrj4xJXXWYpDPS3xz7iAxn8L39njGVyuoseXzU6rcxFLJ8HFsTjSyQbLYnMpCqE2VbFWc,xprv9uPDJpEQgRQfDcW7BkF7eTya6RPxXeJCqCJGHuCJ4GiRVLzkTXBAJMu2qaMWPrS7AANYqdq6vcBcBUdJCVVFceUvJFjaPdGZ2y9WACViL4L/0))",
      scripts: ["a91445a9a622a8b0a1269944be477640eedc447bbd8487"],
    },
    {
      descriptor:
        "wsh(multi(2,xprv9s21ZrQH143K31xYSDQpPDxsXRTUcvj2iNHm5NUtrGiGG5e2DtALGdso3pGz6ssrdK4PFmM8NSpSBHNqPqm55Qn3LqFtT2emdEXVYsCzC2U/2147483647'/0,xprv9vHkqa6EV4sPZHYqZznhT2NPtPCjKuDKGY38FBWLvgaDx45zo9WQRUT3dKYnjwih2yJD9mkrocEZXo1ex8G81dwSM1fwqWpWkeS3v86pgKt/1/2/*,xprv9s21ZrQH143K3QTDL4LXw2F7HEK3wJUD2nW2nRk4stbPy6cq3jPPqjiChkVvvNKmPGJxWUtg6LnF5kejMRNNU3TGtRBeJgk33yuGBxrMPHi/10/20/30/40/*'))",
      scripts: [
        "0020b92623201f3bb7c3771d45b2ad1d0351ea8fbf8cfe0a0e570264e1075fa1948f",
        "002036a08bbe4923af41cf4316817c93b8d37e2f635dd25cfff06bd50df6ae7ea203",
        "0020a96e7ab4607ca6b261bfe3245ffda9c746b28d3f59e83d34820ec0e2b36c139c",
      ],
    },
    {
      descriptor:
        "wsh(multi(20,KzoAz5CanayRKex3fSLQ2BwJpN7U52gZvxMyk78nDMHuqrUxuSJy,KwGNz6YCCQtYvFzMtrC6D3tKTKdBBboMrLTsjr2NYVBwapCkn7Mr,KxogYhiNfwxuswvXV66eFyKcCpm7dZ7TqHVqujHAVUjJxyivxQ9X,L2BUNduTSyZwZjwNHynQTF14mv2uz2NRq5n5sYWTb4FkkmqgEE9f,L1okJGHGn1kFjdXHKxXjwVVtmCMR2JA5QsbKCSpSb7ReQjezKeoD,KxDCNSST75HFPaW5QKpzHtAyaCQC7p9Vo3FYfi2u4dXD1vgMiboK,L5edQjFtnkcf5UWURn6UuuoFrabgDQUHdheKCziwN42aLwS3KizU,KzF8UWFcEC7BYTq8Go1xVimMkDmyNYVmXV5PV7RuDicvAocoPB8i,L3nHUboKG2w4VSJ5jYZ5CBM97oeK6YuKvfZxrefdShECcjEYKMWZ,KyjHo36dWkYhimKmVVmQTq3gERv3pnqA4xFCpvUgbGDJad7eS8WE,KwsfyHKRUTZPQtysN7M3tZ4GXTnuov5XRgjdF2XCG8faAPmFruRF,KzCUbGhN9LJhdeFfL9zQgTJMjqxdBKEekRGZX24hXdgCNCijkkap,KzgpMBwwsDLwkaC5UrmBgCYaBD2WgZ7PBoGYXR8KT7gCA9UTN5a3,KyBXTPy4T7YG4q9tcAM3LkvfRpD1ybHMvcJ2ehaWXaSqeGUxEdkP,KzJDe9iwJRPtKP2F2AoN6zBgzS7uiuAwhWCfGdNeYJ3PC1HNJ8M8,L1xbHrxynrqLKkoYc4qtoQPx6uy5qYXR5ZDYVYBSRmCV5piU3JG9,KzRedjSwMggebB3VufhbzpYJnvHfHe9kPJSjCU5QpJdAW3NSZxYS,Kyjtp5858xL7JfeV4PNRCKy2t6XvgqNNepArGY9F9F1SSPqNEMs3,L2D4RLHPiHBidkHS8ftx11jJk1hGFELvxh8LoxNQheaGT58dKenW,KyLPZdwY4td98bKkXqEXTEBX3vwEYTQo1yyLjX2jKXA63GBpmSjv))",
      scripts: ["0020376bd8344b8b6ebe504ff85ef743eaa1aa9272178223bcb6887e9378efb341ac"],
    },
    {
      descriptor: "tr(a34b99f22c790c4e36b2b3c2c35a36db06226e41c692fc82b8b56ac1c540c5bd)",
      scripts: ["512077aab6e066f8a7419c5ab714c12c67d25007ed55a43cadcacb4d7a970a093f11"],
    },
    {
      descriptor:
        "tr(xprvA1RpRA33e1JQ7ifknakTFpgNXPmW2YvmhqLQYMmrj4xJXXWYpDPS3xz7iAxn8L39njGVyuoseXzU6rcxFLJ8HFsTjSyQbLYnMpCqE2VbFWc/0/*,pk(xprvA1RpRA33e1JQ7ifknakTFpgNXPmW2YvmhqLQYMmrj4xJXXWYpDPS3xz7iAxn8L39njGVyuoseXzU6rcxFLJ8HFsTjSyQbLYnMpCqE2VbFWc/1/*))",
      scripts: [
        "512078bc707124daa551b65af74de2ec128b7525e10f374dc67b64e00ce0ab8b3e12",
        "512001f0a02a17808c20134b78faab80ef93ffba82261ccef0a2314f5d62b6438f11",
        "512021024954fcec88237a9386fce80ef2ced5f1e91b422b26c59ccfc174c8d1ad25",
      ],
    },
    {
      descriptor:
        "tr(a34b99f22c790c4e36b2b3c2c35a36db06226e41c692fc82b8b56ac1c540c5bd,{pk(xprvA2JDeKCSNNZky6uBCviVfJSKyQ1mDYahRjijr5idH2WwLsEd4Hsb2Tyh8RfQMuPh7f7RtyzTtdrbdqqsunu5Mm3wDvUAKRHSC34sJ7in334/0),{{pk(xpub6ERApfZwUNrhLCkDtcHTcxd75RbzS1ed54G1LkBUHQVHQKqhMkhgbmJbZRkrgZw4koxb5JaHWkY4ALHY2grBGRjaDMzQLcgJvLJuZZvRcEL),pk(02df12b7035bdac8e3bab862a3a83d06ea6b17b6753d52edecba9be46f5d09e076)},pk(L4rK1yDtCWekvXuE6oXD9jCYfFNV2cWRpVuPLBcCU2z8TrisoyY1)}})",
      scripts: ["512071fff39599a7b78bc02623cbe814efebf1a404f5d8ad34ea80f213bd8943f574"],
    },
    {
      descriptor:
        "tr(50929b74c1a04954b78b4b6035e97a5e078a5a0f28ec96d547bfee9ace803ac0,sortedmulti_a(2,[00000000/111'/222]xprvA1RpRA33e1JQ7ifknakTFpgNXPmW2YvmhqLQYMmrj4xJXXWYpDPS3xz7iAxn8L39njGVyuoseXzU6rcxFLJ8HFsTjSyQbLYnMpCqE2VbFWc,xprv9uPDJpEQgRQfDcW7BkF7eTya6RPxXeJCqCJGHuCJ4GiRVLzkTXBAJMu2qaMWPrS7AANYqdq6vcBcBUdJCVVFceUvJFjaPdGZ2y9WACViL4L/0))",
      scripts: ["512016fa6a6ba7e98c54b5bf43b3144912b78a61b60b02f6a74172b8dcb35b12bc30"],
    },
    {
      descriptor:
        "tr(50929b74c1a04954b78b4b6035e97a5e078a5a0f28ec96d547bfee9ace803ac0,sortedmulti_a(2,xpub6ERApfZwUNrhLCkDtcHTcxd75RbzS1ed54G1LkBUHQVHQKqhMkhgbmJbZRkrgZw4koxb5JaHWkY4ALHY2grBGRjaDMzQLcgJvLJuZZvRcEL/*,xpub68NZiKmJWnxxS6aaHmn81bvJeTESw724CRDs6HbuccFQN9Ku14VQrADWgqbhhTHBaohPX4CjNLf9fq9MYo6oDaPPLPxSb7gwQN3ih19Zm4Y/0/0/*))",
      scripts: [
        "5120abd47468515223f58a1a18edfde709a7a2aab2b696d59ecf8c34f0ba274ef772",
        "5120fe62e7ed20705bd1d3678e072bc999acb014f07795fa02cb8f25a7aa787e8cbd",
        "51201311093750f459039adaa2a5ed23b0f7a8ae2c2ffb07c5390ea37e2fb1050b41",
      ],
    },
  ],
  core: [
    {
      descriptor:
        "wsh(multi(2,0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798,02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5))",
      checksum: "e7d75zev",
      addresses: ["bc1qnwvyc7aw8m7acw3lpgs0lqdlaz0drls8luf72cs5nmn9f0kcghdse7d78q"],
    },
    {
      descriptor:
        "tr(0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798,{pk(02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5),pkh(0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798)})",
      checksum: "03sk89am",
      addresses: ["bc1pwgupz6agmgdltvcz287xzqqfjjwdfffl33g0g4e5zf2lcvfhj9dsrcy5kf"],
    },
    {
      descriptor:
        "tr(0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798,pkh(02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5))",
      addresses: ["bc1pptw3pzy7xtj0fflss9rryyargekdy3cm4ya4vnnq5r9804c9erls70zeww"],
    },
    {
      descriptor:
        "wsh(sortedmulti(1,02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5,xpub6ERApfZwUNrhLCkDtcHTcxd75RbzS1ed54G1LkBUHQVHQKqhMkhgbmJbZRkrgZw4koxb5JaHWkY4ALHY2grBGRjaDMzQLcgJvLJuZZvRcEL/0/*))",
      checksum: "r2fy2fzj",
      first: 5,
      addresses: [
        "bc1q3aut6vqv60hdsm4pe2mvz3jf6yh65hnexkzcdw796mu7x0ntpc4q8fay6w",
        "bc1q4a9q8r6whz8x20dxmcxvwn54l3fjfzkgtzq5km8x4zpep8x89lus07kwvh",
        "bc1qf3svjksfgxe9lfv02ytts68u9exk7xztfng87p5vv0hjdlam75fq6al4eg",
      ],
    },
    {
      descriptor:
        "tr(tpubD6NzVbkrYhZ4Y529GvCkRKDNJ6AAF8VptYbpg3GSbqTkUQnNi3cYTzzDtjPqfcoZdii14nQRPLt4A9LCHGUUzL6RC3z1ZPUdP1yCaAwR3nZ/2/*)",
      network: "testnet",
      checksum: "arkg57je",
      addresses: [
        "tb1p88p72aflunwmqdd7t5v3gqcjdapxpuexnmznuuchr86sxj0nx9mqe8la9q",
        "tb1ppfrknfvxfhjdt69e9xe30jv4vns34xly27jrsgtm64ssvpynx26qee26nl",
      ],
    },
  ],
  /** The valid checksum of BIP380. */
  checksum: { descriptor: "raw(deadbeef)", checksum: "89f8spxm" },
} as const;

/** The 2-of-2 of G and 2G from agntn/keys#192; Core v31.1 `decodescript` gives these addresses. */
export const multisigVector = {
  keys: [
    "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
    "02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5",
  ],
  script:
    "52210279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f817982102c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee552ae",
  mainnet: {
    p2sh: "33RQmypKhD6f4tMquiR5a3C6dRT7eBpaiG",
    p2wsh: "bc1qnwvyc7aw8m7acw3lpgs0lqdlaz0drls8luf72cs5nmn9f0kcghdse7d78q",
    "p2sh-p2wsh": "3FN44kGaMLLdhxsFgedfBBzjwUtZNEA22T",
  },
  testnet: {
    p2sh: "2MtycqikMJfc1GfzPar2xBzBMqmfHSdGF9s",
    p2wsh: "tb1qnwvyc7aw8m7acw3lpgs0lqdlaz0drls8luf72cs5nmn9f0kcghdswkm3a0",
    "p2sh-p2wsh": "2N6vG8VCbxnqyukVoMnFXo8z19q6jCJiChQ",
  },
} as const;

/** The 1-of-2 of the same keys from agntn/keys#480; libauth 3.0.0 writes these four addresses. */
export const cashMultisigVector = {
  script:
    "51210279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f817982102c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee552ae",
  mainnet: {
    p2sh: "bitcoincash:ppx89yqmhlkuhphw797sa99ndk7re8eezgank404mj",
    p2sh32: "bitcoincash:p0shr0yvmjma4d7wek3tkly46ctnzgvj2vpdjmdfspmkss8m50wf7szxuqgmq",
  },
  testnet: {
    p2sh: "bchtest:ppx89yqmhlkuhphw797sa99ndk7re8eezgepjjdzuw",
    p2sh32: "bchtest:p0shr0yvmjma4d7wek3tkly46ctnzgvj2vpdjmdfspmkss8m50wf7n9hzcmwj",
  },
} as const;

/**
 * Monero seeds and the wallets behind them. The first two seed the wallets of Monero's own
 * `tests/functional_tests/transfer.py`, which asserts both addresses; monero-python 1.1.1 gives
 * every key and the third seed, whose 32 bytes need reducing mod l before they are a spend key.
 */
export const moneroTestVectors = {
  wallets: [
    {
      seed: "velvet lymph giddy number token physics poetry unquoted nibs useful sabotage limits benches lifestyle eden nitrogen anvil fewest avoid batch vials washing fences goat unquoted",
      spendKey: "148d78d2aba7dbca5cd8f6abcfb0b3c009ffbdbea1ff373d50ed94d78286640e",
      viewKey: "49774391fa5e8d249fc2c5b45dadef13534bf2483dede880dac88f061e809100",
      publicKey:
        "1b3bd040020d3712ab84992b773d0a965134eb2df0392fb84af95de8a17be2ab231c9bf8341c6a870d92e3fb98063a90a355fb8dbf74a8561b9d7f9273247e99",
      address:
        "42ey1afDFnn4886T7196doS9GPMzexD9gXpsZJDwVjeRVdFCSoHnv7KPbBeGpzJBzHRCAs9UxqeoyFQMYbqSWYTfJJQAWDm",
    },
    {
      seed: "peeled mixture ionic radar utopia puddle buying illness nuns gadget river spout cavernous bounced paradise drunk looking cottage jump tequila melting went winter adjust spout",
      spendKey: "609ae8e228a871c37b61292ff898dd144db5d784804cc4a971bf74aff3acb70a",
      viewKey: "3c2afc906377b0c596136916726e904719350eb9535e286afa703641dd6a7f03",
      publicKey:
        "47335f3ceae62690c602dc20cdb6bd461dfb409f7322844e0092dbb4000c796cb8954f72ccc4bf16d93600d0cfba6be32def0ca114bf7147c20c42769bef4cfc",
      address:
        "44Kbx4sJ7JDRDV5aAhLJzQCjDz2ViLRduE3ijDZu3osWKBjMGkV1XPk4pfDUMqt1Aiezvephdqm6YD19GKFD9ZcXVUTp6BW",
    },
    {
      seed: "satin upcoming females later roared ultimate cajun adjust unnoticed peeled roped hiding else gifts dwindling cell vipers last evenings king uneven richly icing dime evenings",
      spendKey: "dbf4e305f122f008f7974c3f33d9deaa825833e4d7ec398901e1066e47d9a70c",
      viewKey: "0ed7791d24f68dc33963e85ec09578c67ae622cf1f3492333edc0d335ee70105",
      publicKey:
        "37dd88ea7a906e28f7c60edbb8a21b622263756379c0e4969d4b3813641042753d8634feac744a0c8d120c65419d6f923320dc70d257e241cb039ed01b1e16dc",
      address:
        "43jtzqTMD257rSVsdtJznEHR2WEHumEF5SC9czE81qYmLcNvmk8gu5j36m8ugiJ7oLRTKauM4q8YqC1GwFiMWiZjRqB4QQo",
    },
  ],
  /** The 32 bytes the third seed spells, which reduce to its spend key. */
  unreducedKey: "f7e369612dc8cc2903f2e7e2a28f52a5835833e4d7ec398901e1066e47d9a7cc",
  /** The third wallet on the other two networks, from monero-python 1.1.1. */
  testnet:
    "9uHSV67cVPB7rSVsdtJznEHR2WEHumEF5SC9czE81qYmLcNvmk8gu5j36m8ugiJ7oLRTKauM4q8YqC1GwFiMWiZjRucrqXt",
  stagenet:
    "53ww5gNJrdB7rSVsdtJznEHR2WEHumEF5SC9czE81qYmLcNvmk8gu5j36m8ugiJ7oLRTKauM4q8YqC1GwFiMWiZjRqLYV4u",
  /** The first wallet in monero-wallet-cli 0.18.5.3 offline, account 1 from `account new`. */
  subaddresses: [
    {
      account: 0,
      index: 1,
      address:
        "84QRUYawRNrU3NN1VpFRndSukeyEb3Xpv8qZjjsoJZnTYpDYceuUTpog13D7qPxpviS7J29bSgSkR11hFFoXWk2yNdsR9WF",
    },
    {
      account: 0,
      index: 2,
      address:
        "85M4M1RVRcoEeC8sdSxN1ef6GhQYChSfKPWkB4FLKYJiSWuMXXT4Ewv8BHCRzSJB4ZYvXUcFxN4DPcVu6uwoPNRvQ1QwaXB",
    },
    {
      account: 0,
      index: 3,
      address:
        "862oiydSvvBUynhpD6peZZFGDJM2QRskfckUMUgkZJPKXodj1qC8kcFRgc9iDEB68XfDGUvDKBy7h5ikYEbfP2upBK9oVXS",
    },
    {
      account: 1,
      index: 0,
      address:
        "82pP87g1Vkd3LUMssBCumk3MfyEsFqLAaGDf6oxddu61EgSFzt8gCwUD4tr3kp9TUfdPs2CnpD7xLZzyC1Ei9UsW3oyCWDf",
    },
    {
      account: 1,
      index: 1,
      address:
        "87qyoPVaEcWikVBmG1TaP1KumZ3hB3Q5f4wZRjuppNdwYjWzs2RgbLYQgtpdu2YdoTT3EZhiUGaPJQt2FsykeFZbCtaGXU4",
    },
  ],
  /** `integrated_address 1234567890abcdef` in the same wallet. */
  integrated: {
    paymentId: "1234567890abcdef",
    address:
      "4CMe2PUhs4J4886T7196doS9GPMzexD9gXpsZJDwVjeRVdFCSoHnv7KPbBeGpzJBzHRCAs9UxqeoyFQMYbqSWYTfSbyvqonpbf2Tzcs8kx",
  },
  /** The third wallet's subaddress 0/1 and integrated address on the other two networks. */
  networks: [
    {
      network: "testnet",
      subaddress:
        "BYS42uwVgwZbpA4rSbcEmPJWrjdf72NjvPb1YynYBQQRgXo2R9QeKkDf6mY3K9eCJa3KsPEfHffVVMqRV6q9ympAGXTHcyQ",
      integrated:
        "A4z7Vtw76eh7rSVsdtJznEHR2WEHumEF5SC9czE81qYmLcNvmk8gu5j36m8ugiJ7oLRTKauM4q8YqC1GwFiMWiZjdoxzmtesLagU3fNDzf",
    },
    {
      network: "stagenet",
      subaddress:
        "72Vtf7qBGibbpA4rSbcEmPJWrjdf72NjvPb1YynYBQQRgXo2R9QeKkDf6mY3K9eCJa3KsPEfHffVVMqRV6q9ympAGUKLdrp",
      integrated:
        "5Dec6VBoTth7rSVsdtJznEHR2WEHumEF5SC9czE81qYmLcNvmk8gu5j36m8ugiJ7oLRTKauM4q8YqC1GwFiMWiZjdoxzmtesLagU3WcADY",
    },
  ],
} as const;

/**
 * Owners as arweave.net GraphQL serves them, `owner { key address }` of each transaction.
 * Both wallets come from agntn/keys#137 and were swept long ago. Public halves only.
 */
export const arweaveVectors = [
  {
    transaction: "-znsFI31cjd4kYHwoBcvzXh7434d4xWuu8XF12Ofiy8",
    n: "1hygsGbdpG91R5-8_tMsfh9I_JWeLpfMIJFcjSU_MjIabxIQJP0UyHEhUCGn2MbMZA8SYMsRAKdoGyZuy04D5nrO61NRYNP8d0BY0QiUdjLqHA8IzUVqy4GQSO1PFhUVP4Jl3EIAafw-qeVqoP0V7fRxs_UW8D_vE4wTWSfJGCrKQCkTNyWoS_8Pb8ml6gcTfLoX5ahJakwRhsTa8Ne2aGJU5ANY1JcmEumD2XDyooiCaRPbZuiWHUNHyJQosvQGmWQsovxRjIL3drddZqn4LN0ic9HbeFHJ-S-HSKJ5XgSkatw5Id-GBUk_tcAET_4YHiF_eSNtmkFTDdUtKzrsESk9ivD0kl89KAwGpZnob86fccgQ0b837i63whxBMKopMhNySDIgojORzl-88MXQmLD74yuo2RbKPJJ2bFaiLeUXQOlHNNaZ6nDUZlSDC8f4V9D5RC8BBI3Pv9yYmGOBHI9bjCdw7HhfJyaiXOof7DTBrkoAx8PKoE5wUXpAQv5OnuKMJhu0ZBWS7yQnjA5iKXWYe40T0Krsgo-f2zb3x0KuwzmjRBsu-44RL1kbVY6BtI8okd-TyuoJFPnk25ZFnH9fW2wcZIjU-Ky7H25QGB2M-MQa2FXwRXOY8qNBsB_RBdBj1tCV9chDny4FBExEnHOT72ajsVN7BHOB0dMLvFc",
    address: "PbdTDYikdddWfNFlDt2aZokALXKe1mJVSC9TALUBNv8",
  },
  {
    transaction: "B1DKP6EzPW2WeDo-bhhNMbXqAEieo-4eaH47P5O2sVQ",
    n: "s8Vqn1wMqJNrRsU3vxe7pAjJyhH-ziofaTTbi_4GxY9aXhQS1HTSNyHi5KN076b_gWjA6xKTTHH--NbDRL3yemSJO3PEli-EYzkfnZ6Q_DBJlYQGq2A77nTQItnTgK-1jdlLw9-q_beVignkwbYgsOCcfGx6lAC5fs0pnJ3cz4XZ2IyD-RPhduZEXjWJeh8ca8mamH4LX2AKUdhVQo69WTOXLwGoLnhctRJCEsVLaByLsHiq4WFoB26EYYYjdOEG85v9ypRyaHM2EXt5cDnq04p4IwnGM0dWQtmLDtCSK9W5XCnddNLlX5WgbSHpNlSZT4Q4XB-HKHVzUHYHUrRJQbtvnzPmp7LiTDvpnfIjQaHYOU1XrwE-hAUH-pkeLRIEF3bJU6_wNPJ8vQcPZlJ6MsDE5YU96II8oFqSsP17UJao8Q74kVo3vSplUzjYBQNz540irQFizyYEacvTZ9kn607We-P22ooIrYyeBlnkpULtn5uEozotoHo8Agr_TR4TfeqHLbNTnGv3bcyox572Ar7agPi9RRIhsme_RUsvVSOXoEHKoSOlzJM5kUIUkIKkKfbT8rOGukYREAPkl3cX27DnBdErR0Qy3hYz59zmwqHphOqCa9v_32jvWq45RQ5ca0fUQOmjYbQc6VrPgPHw04W4ghBJJvZLPn9KD0MgqB8",
    address: "2pwE_LEzD0z6m_ENCDIta9YTBKXW9FFCURrx1yJoO7w",
  },
] as const;

/**
 * TON wallets from @ton/crypto 3.3.0 and @ton/ton 16.3.0, the locked phrase under `hunter2`.
 * Each address set holds the raw, bounceable and non-bounceable form.
 */
export const tonTestVectors = {
  phrase:
    "open you repeat drift approve view between cover myth feed rice cloud library index chase crime minute roast vault error kid abandon velvet vacuum",
  lockedPhrase:
    "follow robust mule labor what beach truth embark express spoil gadget quiz benefit ability east drink apart prevent lake mixture alcohol wrong pass hand",
  privateKey: "8d563095269157517b883bb4f765ddfceec30bb9d6d227170e898fa9e1faade2",
  publicKey: "fa86305ed66920ddc1b041db6ba756147b7e627d5bcffbe5cd2bfd0039fa9152",
  mainnet: {
    v3r2: [
      "0:1c3c1f04b90430573297d94ca73661359cf6c0ce2328c2b78360e6d575eca20a",
      "EQAcPB8EuQQwVzKX2UynNmE1nPbAziMowreDYObVdeyiCoZl",
      "UQAcPB8EuQQwVzKX2UynNmE1nPbAziMowreDYObVdeyiCtug",
    ],
    v4r2: [
      "0:f1ac29b9def55428e2208f57f7222ca32c360bbda051f7e0f967155d1f99d754",
      "EQDxrCm53vVUKOIgj1f3IiyjLDYLvaBR9-D5ZxVdH5nXVJzC",
      "UQDxrCm53vVUKOIgj1f3IiyjLDYLvaBR9-D5ZxVdH5nXVMEH",
    ],
    v5r1: [
      "0:1aec04ef24593140def78fcfcf8997846f9fb214fbecec90c7cd07ec1c60213b",
      "EQAa7ATvJFkxQN73j8_PiZeEb5-yFPvs7JDHzQfsHGAhOyTl",
      "UQAa7ATvJFkxQN73j8_PiZeEb5-yFPvs7JDHzQfsHGAhO3kg",
    ],
  },
  testnet: {
    v3r2: [
      "0:1c3c1f04b90430573297d94ca73661359cf6c0ce2328c2b78360e6d575eca20a",
      "kQAcPB8EuQQwVzKX2UynNmE1nPbAziMowreDYObVdeyiCj3v",
      "0QAcPB8EuQQwVzKX2UynNmE1nPbAziMowreDYObVdeyiCmAq",
    ],
    v4r2: [
      "0:f1ac29b9def55428e2208f57f7222ca32c360bbda051f7e0f967155d1f99d754",
      "kQDxrCm53vVUKOIgj1f3IiyjLDYLvaBR9-D5ZxVdH5nXVCdI",
      "0QDxrCm53vVUKOIgj1f3IiyjLDYLvaBR9-D5ZxVdH5nXVHqN",
    ],
    v5r1: [
      "0:b5719c419e19f99b1d928e00bd281b867914ba4cd544c1fcde15d81638124deb",
      "kQC1cZxBnhn5mx2SjgC9KBuGeRS6TNVEwfzeFdgWOBJN66YO",
      "0QC1cZxBnhn5mx2SjgC9KBuGeRS6TNVEwfzeFdgWOBJN6_vL",
    ],
  },
  bip39: [
    [
      "m/44'/607'/0'",
      "b477ef5ed17fb8a2b8faddd7a9835a227243a82c70b190c7af4896155aa7df9f",
      "UQAzWZa6nM5mJev91wGc7VCSfBoIsYRqKJpV78N8Add9-RKY",
      "UQBHyu-oZVDHRYQ1-rKlGqpHy5yAqanPBirEQNMNOmfHLtaT",
    ],
    [
      "m/44'/607'/1'",
      "ee7d43cd863e47480496a7ab9e8ff8daaa220cb90d21747800b3e07fdf49152e",
      "UQDVJucJT96vGh_bYm3e5uzenasiTOwA9orUHQiyhNsKmBrP",
      "UQAockb65N9NqreZHrYfhipG94Q_gZYTBkV0mvaopLEEzOgi",
    ],
    [
      "m/44'/607'/0'/0'/0'/0'",
      "e9e687151cbe21cba3153a3d3c02fde8f6cc04e9843d49ac043f3440993c415e",
      "UQAhEnZmOZ4XCJ1BKsvvt4D1DobiFgIf8nbZdTiT0l-8mOpj",
      "UQCr0pJvwmgWeI7Wu0TaRn77bD0m7JkkbnGRCxRUxhbyvbdS",
    ],
  ],
} as const;

/** Deployed mainnet wallets and their `get_public_key`, read through toncenter on 2026-10-20. */
export const tonChainWallets = [
  [
    "v4r2",
    "25bf0159c7aefdde0a21522fbd3c4b0a29d45a56322596301abfff77907f710d",
    "0:46635CBDD634C45992509A7BE7F1341E8744A01B4BFA5336EE7D62EBD342D6CC",
  ],
  [
    "v4r2",
    "4e3c6090eb3c57d29f16b1fcdc818979fa05c100d6970ef5dd44ecc9a30db80c",
    "0:B7F6D83B736DC011C8AA756027218005DADDC74AE7FDBCBBF6DB40C646C620BF",
  ],
  [
    "v5r1",
    "38456bbf50aef15caff8246298ce609366dfcc0eddfa4214bc24d838abc90b7f",
    "0:E047B8D9CBD0FCF08042DDD2B8A842636FD0FC5A67C26CBF6FFB8163B23CE6ED",
  ],
] as const;

/** Seeds from Electrum 4.8.4 `bip39_to_seed`, run with Python's hashlib. */
export const anyTextVectors = [
  {
    text: "Hello world, this is any text",
    passphrase: "",
    seed: "063958e59a5e6da59e9c302e94c67c0beda4127d155f5cf65300bb2b722393755f94e726c1d1eb2eef8228d2d931c95613d60635a3ed39265f5cb06ce5ca365d",
  },
  {
    text: "Hello world, this is any text",
    passphrase: "TREZOR",
    seed: "cea013319e17e853ae43feb97e029ec7c644b3b5987e10da4b3f213933fc16cd634f8af7a868bc0c06288522a33e50f5f7593dc442d2d884c5ac91363580b5c3",
  },
  {
    text: "one two three four five six seven eight nine ten eleven twelve",
    passphrase: "",
    seed: "fa2d629dd4c8d030209ff3bc32dab8ed985d7d785a7f0fcd8b85fd68b6577b232014dbbac07540d88acd36acee7ffae6c5a0a27a0d39eb2c21b8971708d285e1",
  },
  {
    text: "Zażółć gęślą jaźń",
    passphrase: "",
    seed: "0edee7469473241d248d450416c813c585a7b1b644ceabe17f6ba559aec219473662cf2a1455f04f7cc8433687977cc1c6b437cf0baf9162d08e974c4b4cacd0",
  },
] as const;
