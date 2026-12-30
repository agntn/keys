---
name: keys-public-key
description: Convert a secp256k1 public key between compressed and uncompressed SEC1 hex with @agntn/keys. Use when the same public key gives two different Bitcoin legacy addresses.
license: MIT
compatibility: Requires the keys CLI from @agntn/keys on PATH or the keys_secp256k1_public_key_convert and keys_address_get tools. Runs offline with the CLI.
---

# One point, two Bitcoin addresses

Start with a published SEC1 public key in hex, without `0x`. Keep a copy of the input. A bare x coordinate is missing the choice of y. Don't guess a prefix or ask for a private key.

```bash
keys secp256k1-public-key-convert --public-key 0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798 --no-compressed --json
```

The expanded `publicKey` starts with `04` and takes 130 hex characters. Pass it back with `--compressed` instead of `--no-compressed`. Expect the original 66 hex characters.

Still getting two different legacy addresses? Run this once per encoding. Change only `--public-key`.

```bash
keys address-get --chain bitcoin --address-type legacy --public-key 0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798
```

The compressed form gives `1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH`. Bitcoin hashes the bytes, not the point. Keep the encoding next to each address in the result.
