---
title: Bitcoin
icon: i-token-btc
description: secp256k1 with five address formats from legacy to taproot on mainnet and testnet.
---

::chain-facts{driver="bitcoin" curve="secp256k1" formats="legacy, p2sh, segwit, p2wsh, taproot" coin="0"}
::

## Load it

```js
import { useBlockchain, blockchains } from "@agntn/keys";

const bitcoinChain = useBlockchain(await blockchains.bitcoin()());
const testnetChain = useBlockchain(await blockchains.bitcoin({ network: "testnet" })());
```

Or import the class directly from `@agntn/keys/blockchains/bitcoin` and call `new Bitcoin()`.

Mainnet and testnet only, anything else throws in the constructor. Signet uses the testnet prefixes, so a testnet driver writes its addresses. Regtest keeps the testnet base58 bytes but writes segwit under `bcrt`, and there is no table for that.

## Five formats

| Type | Mainnet | Testnet | Encoding |
| --- | --- | --- | --- |
| `legacy` (default) | `1...` | `m...` or `n...` | base58check, version `0x00` / `0x6f` |
| `p2sh` | `3...` | `2...` | base58check, version `0x05` / `0xc4` |
| `segwit` | `bc1q...` | `tb1q...` | bech32, witness v0, P2WPKH |
| `p2wsh` | `bc1q...` | `tb1q...` | bech32, witness v0, script hash |
| `taproot` | `bc1p...` | `tb1p...` | bech32m, witness v1 |

```js
const publicKey = bitcoinChain.getKeyPublic(privateKey);

bitcoinChain.getAddress(publicKey); // 1...
bitcoinChain.getAddress(publicKey, "p2sh"); // 3...
bitcoinChain.getAddress(publicKey, "segwit"); // bc1q...
bitcoinChain.getAddress(publicKey, "taproot"); // bc1p...

bitcoinChain.generateWallet({ addressType: "segwit" }); // whole wallet, segwit address
```

Legacy and p2sh both start from `RIPEMD160(SHA256(pubkey))`. p2sh wraps that hash in a `0 <20 bytes>` redeem script and hashes again. Segwit puts the same 20 bytes behind witness version 0. Taproot is the real thing: the x only key gets tweaked with `TapTweak` per BIP341, so the address matches what Bitcoin Core derives for a key path spend, not a shortcut that only looks right.

## Validation

```js
bitcoinChain.validateAddress("1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2"); // true
bitcoinChain.validateAddress("3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy"); // true
bitcoinChain.validateAddress("bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4"); // true
bitcoinChain.validateAddress("bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0"); // true
```

The prefix picks the decoder, then the checksum has to hold. A mainnet driver rejects testnet addresses and the other way round, which is what you want and occasionally what surprises you in a test.

## Mnemonics

`deriveHDWallet` reads the BIP43 purpose when you don't pass an address type:

```js
bitcoinChain.deriveHDWallet(mnemonic, { path: "m/84'/0'/0'/0/0" }).address; // bc1q..., segwit from purpose 84
bitcoinChain.deriveHDWallet(mnemonic, { path: "m/86'/0'/0'/0/0" }).address; // bc1p..., taproot from purpose 86
bitcoinChain.deriveHDWallet(mnemonic, { path: "m/44'/0'/0'/0/0", addressType: "segwit" }); // explicit type wins
```

Purpose 44 is legacy, 49 is p2sh, 84 segwit, 86 taproot. Anything else with no explicit type falls back to legacy. A puzzle phrase with a broken checksum goes through with `{ allowInvalidChecksum: true }`, the [wallets guide](/guide/wallets#puzzle-mnemonics) has the details.

## WIF

```js
import { encode, decode } from "@agntn/keys/wif";

encode(privateKey, { chain: "bitcoin" }); // K... or L..., compressed
encode(privateKey, { chain: "bitcoin", compressed: false }); // 5...
encode(privateKey, { chain: "bitcoin", network: "testnet" }); // c...

decode("KwDiBf89QgGbjEhKnhXJuH7LrciVrZi3qYjgd9M7rFU73sVHnoWn", { chain: "bitcoin" }).compressed; // true
```

Version `0x80` on mainnet, `0xef` on testnet, a trailing `0x01` when the public key is compressed. `decode` checks the prefix against the chain and network you name, so a testnet WIF on a mainnet call throws instead of handing you a key for the wrong network.

## Reading r, s and z out of a transaction

For a signed input use `extractSignatures` from `@agntn/transactions/bitcoin`. You'll need the output it spends too. Agents get `transactions_signatures_extract` from [@agntn/transactions](https://github.com/agntn/transactions).

## Multisig and other scripts

A 2-of-2 pays to a script. Which of the two keys do you pass to `getAddress`? Neither. Build the script with both:

```js
import { address, multisig } from "@agntn/transactions/bitcoin/script";

const one = "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798";
const two = "02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5";

const script = multisig([one, two], { threshold: 2 }); // OP_2 <one> <two> OP_2 OP_CHECKMULTISIG
address(script, { addressType: "p2wsh" }); // "bc1qnwvyc7aw8m7acw3lpgs0lqdlaz0drls8luf72cs5nmn9f0kcghdse7d78q"
address(script, { addressType: "p2sh" }); // "33RQmypKhD6f4tMquiR5a3C6dRT7eBpaiG"
address(script, { addressType: "p2sh-p2wsh" }); // "3FN44kGaMLLdhxsFgedfBBzjwUtZNEA22T"
```

Order matters. Same keys, other order, other address. Add `sorted: true` next to the threshold and the keys line up by their bytes, as BIP67 and `sortedmulti` want. Any other script goes in as bytes. P2SH stops at 520 bytes, the witness types at 10,000. A bigger script throws. No address nobody can spend.

Agents get all three addresses from `transactions_script_address_get`. Bitcoin Cash writes script addresses its own way, and that's [one option away](/blockchains/bitcoincash#multisig-and-other-scripts).

If you used `ScriptNetwork`, import `Network` from `@agntn/transactions/bitcoin/script` instead.

### Descriptors

If your wallet gave you a descriptor, keep it. It already says which script to build and in what order. Here's the same 2-of-2 with the keys from above:

```js
import { parse } from "@agntn/transactions/bitcoin/descriptor";

const descriptor = parse(`wsh(multi(2,${one},${two}))`);
descriptor.checksum; // "e7d75zev"
descriptor.derive().address; // "bc1qnwvyc7aw8m7acw3lpgs0lqdlaz0drls8luf72cs5nmn9f0kcghdse7d78q"
```

Agents get `transactions_descriptor_derive`. A WIF or xprv in the descriptor lands in the transcript, so keep those disposable.

## Where it lives

`src/blockchains/bitcoin.ts` holds the network table. Looking for the five address formats? They're in `AbstractBitcoinBlockchain` in `src/utils/bitcoin.ts`. Litecoin and Bitcoin Gold share that code. It validates addresses and reads the purpose from HD paths too.

One level down, `AbstractBitcoinKeyBlockchain` handles the keys. Zcash uses it directly. Bitcoin SV, Dash, Dogecoin and Pepecoin get it through `AbstractBitcoinP2PKHBlockchain`. Bitcoin Cash and eCash go through `AbstractCashAddrBlockchain`.

Even TRON borrows the hashing and encoding helpers in `src/utils/address.ts` and `src/utils/encoding.ts`. So does the custom chain example.
