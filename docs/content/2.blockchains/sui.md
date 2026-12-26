---
title: Sui
icon: i-token-sui
description: ed25519 or secp256k1 on one chain. Blake2b over a flag byte and the public key.
---

::chain-facts{driver="sui" curve="ed25519, secp256k1" formats="0x hex (Blake2b)" coin="784"}
::

## Load it

```js
import { useBlockchain, blockchains } from "@agntn/keys";

const suiChain = useBlockchain(await blockchains.sui()());
suiChain.curve; // ['ed25519', 'secp256k1']
```

## Two curves, one option

Sui accepts several signature schemes and tags each key with a flag byte. The driver supports two of them:

| Scheme | Flag | Public key |
| --- | --- | --- |
| `ed25519` (default) | `0x00` | 32 bytes |
| `secp256k1` | `0x01` | 33 bytes, compressed |

secp256r1 (`0x02`) and multisig (`0x03`) aren't implemented. Pass one of them, or any other unknown scheme, and you get a `RangeError`. The driver won't quietly fall back to ed25519 instead.

The address is `Blake2b-256(flag + publicKey)` with `0x` in front. Because the flag is part of the hash, the same private key gives two unrelated addresses depending on the scheme.

```js
// ed25519, the default
const wallet = suiChain.generateWallet();

// secp256k1: the address type doubles as the scheme
const walletSecp = suiChain.generateWallet({ addressType: "secp256k1" });
```

Passing `"secp256k1"` as the address type sets the scheme for the key as well, so `generateWallet`, `deriveWallet`, and `deriveHDWallet` all stay consistent with one option. When you go step by step you have to say it twice:

```js
const secpKey = suiChain.getKeyPublic(privateKey, { scheme: "secp256k1" });
const secpAddress = suiChain.getAddress(secpKey, "secp256k1");
```

Forget the second one and `getAddress` throws. The default flag is ed25519, and a 33 byte secp256k1 key isn't 32 bytes. Good thing, too. Hashed under the wrong flag, that key gives an address that validates, looks fine, and no key can ever spend from. The same check catches an ed25519 key passed as `secp256k1`. An uncompressed secp256k1 key is fine, it gets compressed first, because the compressed form is the only one Sui hashes.

## Validation

```js
suiChain.validateAddress("0x7e08ac7940568c91564ddc6f5f3bf91b15a9334194ab7855daeac51c5cc74936"); // true
suiChain.validateAddress("7e08ac7940568c91564ddc6f5f3bf91b15a9334194ab7855daeac51c5cc74936"); // false
```

`0x` and 64 hex characters, any case. No checksum, same caveat as Aptos.

## Mnemonics

ed25519 goes through SLIP-10 and needs every segment hardened, `m/44'/784'/0'/0'/0'`. secp256k1 goes through BIP32 and takes the usual `m/54'/784'/0'/0/0` shape. Pass the scheme as the address type and the driver picks the right derivation:

```js
suiChain.deriveHDWallet(mnemonic, { path: "m/44'/784'/0'/0'/0'" }).address; // ed25519
suiChain.deriveHDWallet(mnemonic, { path: "m/54'/784'/0'/0/0", addressType: "secp256k1" }).address;
```
