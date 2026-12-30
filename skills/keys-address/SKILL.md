---
name: keys-address
description: Check an address against a specific chain and network with @agntn/keys. Use when a Bitcoin address fails on mainnet or an Ethereum address needs its EIP-55 spelling.
license: MIT
compatibility: Requires the keys CLI from @agntn/keys on PATH or the keys_address_validate tool. Runs offline with the CLI.
---

# Right address, wrong network?

Which chain and network did the sender mean? Ask if either is missing. Keep the original case. The address is enough, leave the seed out of it.

```bash
keys address-validate --chain bitcoin --network mainnet --address mrCDrCybB6J1vRfbwM5hemdJz73FwDBC8r --json
```

Read `valid`, not the exit code. Here it's `false`. `otherNetwork` says `testnet`, but the question was about mainnet. Report both and leave the requested network alone.

For Ethereum and Base, check the exact input first. Lowercasing a bad mix of capitals before the check throws away the evidence. When `valid` is true, report `checksumAddress` alongside the original if they differ.

A pass says nothing about who owns the address or what's in it.
