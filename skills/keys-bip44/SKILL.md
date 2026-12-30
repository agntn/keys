---
name: keys-bip44
description: Read a BIP44 wallet path with @agntn/keys. Use when the account number, change branch or address index is unclear, or a path uses h instead of apostrophes.
license: MIT
compatibility: Requires the keys CLI from @agntn/keys on PATH or the keys_bip44_parse tool. Runs offline with the CLI.
---

# Which zero was the account?

Parse the full path as given. No wallet or seed needed.

```bash
keys bip44-parse --path m/44h/1h/2h/1/7 --json
```

Read the fields from left to right. Here `purpose` is 44, `coinType` is 1 and `account` is 2. The next 1 is `change`, not the coin type again. It picks the internal branch. `addressIndex` is 7, the eighth address. Branch 0 is for receiving.

`h` and `'` both mark hardened levels. Put paths with apostrophes in double quotes in the shell.

Did the parser refuse `m/84'/0'/0'/0/0`? That's a BIP84 path. Don't change 84 to 44 to make the parser happy.
