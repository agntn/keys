---
name: keys-xpub
description: Derive a Bitcoin receiving or change address from a published account xpub, ypub or zpub with @agntn/keys. Use when a watch-only wallet shows a different address at the same index.
license: MIT
compatibility: Requires the keys CLI from @agntn/keys on PATH or the keys_xpub_wallet_derive tool. Runs offline with the CLI.
---

# Start where the account key starts

Use published test keys only. A personal xpub gives away a whole branch of addresses. Keep it out of chat and shell history. Never ask for an xprv or seed.

For an account export, take only the levels below the account. The first receiving address is `m/0/0`. The first change address is `m/1/0`.

```bash
keys xpub-wallet-derive --chain bitcoin --extended-key zpub6rFR7y4Q2AijBEqTUquhVz398htDFrtymD9xYYfG1m4wAcvPhXNfE3EfH1r1ADqtfSdVCToUG868RvUUkgDKf31mGDtKsAYz2oz2AGutZYs --path m/0/0 --json
```

Expect `addressType` to be `segwit` and `address` to be `bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu`. The account already covers `m/84'/0'/0'` here. Replaying those hardened levels won't work.

A Bitcoin `zpub` selects SegWit and a `ypub` selects P2SH. Plain `xpub`? It's less talkative. For a known BIP84 account pass `--address-type segwit`. For BIP49 use `--address-type p2sh`. If the export doesn't say, report the assumption with the path instead of declaring the wallet wrong.
