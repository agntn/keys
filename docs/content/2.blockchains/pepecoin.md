---
title: Pepecoin
icon: keys:pep
description: Derive a Pepecoin (PEP) address from a WIF or mnemonic. See why Dogecoin accepts the same key and gives you the wrong address.
seo:
  title: Pepecoin (PEP) addresses from WIF and BIP44 mnemonics
---

::chain-facts{driver="pepecoin" curve="secp256k1" formats="legacy P2PKH" coin="3434"}
::

## Which chain wrote this WIF?

[PEP Puzzle 2](https://github.com/agntn/keys/issues/452) has a public solution. The prize is gone. Here's the private key in wallet import format. Try the wrong chain first.

```js
import { blockchains, useBlockchain } from "@agntn/keys";
import { decode } from "@agntn/keys/wif";

const wif = "QWUhBLLKFvX5Z1dBARUoANBkLQ93T1TcJDqZm8TgKqzHGy2nhKu3";
const doge = decode(wif, { chain: "dogecoin" });
const pep = decode(wif, { chain: "pepecoin" });

doge.privateKey === pep.privateKey; // true
```

Not even a lousy checksum error. Pepecoin kept [Dogecoin's](/blockchains/dogecoin) WIF prefix on both networks. Even the compression flag agrees. So where's the difference?

### From the same key to two addresses

```js
const pepecoin = useBlockchain(await blockchains.pepecoin()());
const dogecoin = useBlockchain(await blockchains.dogecoin()());
const publicKey = pepecoin.getKeyPublic(pep.privateKey, { compressed: pep.compressed });

pepecoin.getAddress(publicKey); // PusP4kkiLkZHH156zSxvuyGB5mMA8Ei4k2
dogecoin.getAddress(publicKey).startsWith("D"); // true
```

Both hash the same public key. Dogecoin puts `0x1e` in front of the hash. Pepecoin puts `0x38` there. Then comes the checksum, then base58. Please don't just change the `D` to a `P`.

### What about testnet?

Even the addresses agree there. These are the [Pepecoin Core version bytes](https://github.com/pepecoinppc/pepecoin/blob/4fb5a0cd930c0df82c88292e973a7b7cfa06c4e8/src/chainparams.cpp).

| Network | P2PKH | P2SH | WIF |
| --- | --- | --- | --- |
| mainnet | `0x38` (`P`) | `0x16` | `0x9e` |
| testnet | `0x71` | `0xc4` | `0xf1` |

```js
const testnet = useBlockchain(await blockchains.pepecoin({ network: "testnet" })());
testnet.validateAddress(pepecoin.getAddress(publicKey)); // false
```

`validateAddress` accepts P2PKH and P2SH on the selected network. `getAddress` writes only `legacy` P2PKH. Why refuse `p2sh`? Here that option wraps a SegWit program. Pepecoin has no SegWit.

## Pepecoin's BIP44 path

Got words instead of a WIF? The coin type matters before you even have a key. Pepecoin takes `3434` where Dogecoin takes `3`.

```js
const mnemonic =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const wallet = pepecoin.deriveHDWallet(mnemonic, { path: "m/44'/3434'/0'/0/0" });
```

## Signing a message for Pepecoin Core

The WIF works on both chains. The signature doesn't. [Pepecoin Core](https://github.com/pepecoinppc/pepecoin/blob/4fb5a0cd930c0df82c88292e973a7b7cfa06c4e8/src/validation.cpp#L102) signs the double SHA-256 of two strings, each prefixed by its byte length in CompactSize.

For `hello`, that's `0x19`, the 25 bytes of `Pepecoin Signed Message:\n`, `0x05` and the five bytes of `hello`. The newline counts. Pass `recovered: true` for Core's base64 signature.

```js
pepecoin.signMessage("hello", { privateKey: wallet.keys.private, recovered: true });
```
