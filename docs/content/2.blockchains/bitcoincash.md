---
title: Bitcoin Cash
icon: i-token-bch
description: Bitcoin's key and hash written as CashAddr. One address type and Bitcoin's message preamble. Base58 stays out on purpose.
---

::chain-facts{driver="bitcoincash" curve="secp256k1" formats="legacy P2PKH in CashAddr" coin="145"}
::

## Load it

```js
import { useBlockchain, blockchains } from "@agntn/keys";

const bchChain = useBlockchain(await blockchains.bitcoincash()());
const testnet = useBlockchain(await blockchains.bitcoincash({ network: "testnet" })());
```

Mainnet and testnet only, anything else throws in the constructor. Testnet3, testnet4, scalenet and chipnet all use the same `bchtest` prefix, so one testnet driver covers them.

## The address

The hash is Bitcoin's, `RIPEMD160(SHA256(pubkey))`, byte for byte. Only the writing changes. A version byte goes in front, the whole thing is regrouped into 5-bit digits, and CashAddr adds a 40-bit checksum taken over the prefix too.

| Network | Prefix | Starts with |
| --- | --- | --- |
| mainnet | `bitcoincash` | `bitcoincash:q` |
| testnet | `bchtest` | `bchtest:q` |

```js
const privateKey = "0000000000000000000000000000000000000000000000000000000000000001";
const publicKey = bchChain.getKeyPublic(privateKey);

bchChain.getAddress(publicKey); // bitcoincash:qp63uahgrxged4z5jswyt5dn5v3lzsem6cy4spdc2h
testnet.getAddress(publicKey); // bchtest:qp63uahgrxged4z5jswyt5dn5v3lzsem6cq85x00dt
```

That's `1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH` on Bitcoin, same key, same hash. The prefix is always written out, because that's the form wallets and explorers print.

`legacy` is the only type and it means pay to pubkey hash. It doesn't mean base58: the base58 form of that hash is a Bitcoin address, so the driver never produces it. Ask for `"p2sh"`, `"segwit"` or anything else and `getAddress` throws a `RangeError`. Bitcoin's `p2sh` type wraps a segwit program, and there's no segwit on Bitcoin Cash, so a quiet fallback here could only lose money. A real script has its [own function](#multisig-and-other-scripts).

## Validation

```js
bchChain.validateAddress("bitcoincash:qp63uahgrxged4z5jswyt5dn5v3lzsem6cy4spdc2h"); // true
bchChain.validateAddress("qp63uahgrxged4z5jswyt5dn5v3lzsem6cy4spdc2h"); // true, prefix left off
bchChain.validateAddress("1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH"); // false, base58
```

It reads CashAddr the way Bitcoin Cash Node does. The prefix is optional. Upper or lower case works, a mix of both doesn't. The checksum is always computed under the driver's own prefix, so a testnet or eCash address fails like a typo would. Past the checksum, the version byte has to agree with the hash length, and the type and length have to be ones the node pays to: pubkey hashes over 20 bytes, script hashes over 20 or 32, plus the token-aware twins CashTokens added (`z...` and `r...`).

Base58 is refused even though the node still takes it. Its bytes say Bitcoin, and agntn/chains draws the same line.

## Multisig and other scripts

The driver knows one key at a time. A multisig goes through `@agntn/keys/script`, same as on [Bitcoin](/blockchains/bitcoin#multisig-and-other-scripts), only with the chain named:

```js
import { address, multisig } from "@agntn/keys/script";

const one = "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"; // public key of 1
const two = "02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5"; // public key of 2

const script = multisig([one, two], { threshold: 1 });
address(script, { chain: "bitcoincash", addressType: "p2sh" });
// bitcoincash:ppx89yqmhlkuhphw797sa99ndk7re8eezgank404mj
address(script, { chain: "bitcoincash", addressType: "p2sh32" });
// bitcoincash:p0shr0yvmjma4d7wek3tkly46ctnzgvj2vpdjmdfspmkss8m50wf7szxuqgmq
```

One script, two addresses, and both can be spent. `p2sh` is the 20 byte HASH160 everybody knows. `p2sh32` is a double SHA-256, all 32 bytes of it, so the address got longer. Checking a multisig against an address? Length tells you which one you're holding.

Leave `chain` out of the `p2sh` call and a `3...` address comes back: the same 20 bytes, dressed for Bitcoin.

Bitcoin stops a P2SH script at 520 bytes. Here it's 9,997, an odd number with a boring reason. The node caps the whole `scriptSig` at 10,000 and pushing the script costs 3. `p2wsh` throws, because there's no segwit to wrap. Agents get both addresses from `keys_script_address_get` with `chain: "bitcoincash"`.

## Mnemonics

BIP32 on `m/44'/145'/account'/change/index`. The purpose level doesn't pick a format here the way it does on Bitcoin, since there's only one.

```js
const mnemonic = "all all all all all all all all all all all all";

bchChain.deriveHDWallet(mnemonic, { path: "m/44'/145'/0'/0/0" }).address;
// bitcoincash:qr08q88p9etk89wgv05nwlrkm4l0urz4cyl36hh9sv, what a Trezor shows for that seed
```

WIF is Bitcoin's too, prefix `0x80`. `encode(privateKey, { chain: "bitcoin" })` from `@agntn/keys/wif` gives the string a Bitcoin Cash wallet imports.

## Signing

Bitcoin Cash Node kept Bitcoin's `"\x18Bitcoin Signed Message:\n"`, so the digest is identical: compact size lengths, double SHA-256, secp256k1. A Bitcoin Cash signature and a Bitcoin signature over the same key and message are the same 64 bytes of `r||s` hex. Same story with `{ recovered: true }`: you get the base64 with a header byte, the string Bitcoin gives. `recoverMessageSigner` reads the key back, and `getAddress` turns it into the CashAddr.

## Where it lives

`src/blockchains/bitcoincash.ts` has the prefixes and the address rules. It extends `AbstractCashAddrBlockchain` in `src/utils/bitcoin.ts`: CashAddr P2PKH under one prefix per network, on top of the keys and signed messages of the Bitcoin base. The CashAddr codec is in `src/utils/cashaddr.ts`, script addresses in `src/utils/script/`.
