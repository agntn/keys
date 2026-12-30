---
name: keys-solana
description: Derive a Solana associated token account (ATA) from a wallet and mint with @agntn/keys. Use when an SPL Token or Token-2022 account address doesn't match the one expected.
license: MIT
compatibility: Requires the keys CLI from @agntn/keys on PATH or the keys_solana_token_address_get tool. Runs offline with the CLI.
---

# Which account holds the tokens?

Start with the public wallet address and mint, not a token account in place of the wallet. Which program owns the mint? If that's unknown, ask for the program before picking an address.

```bash
keys solana-token-address-get --owner 9C6hybhQ6Aycep9jaUnP6uL9ZYvDjUp1aSkFWPUFJtpj --mint EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v --json
```

This mint uses the default SPL Token program. Expect `address` to be `FjCjyojZLVYVQ2dEdDKQx76msks96TdH9xqvc8BQ9UUx`. Report `tokenProgram` with it.

For a Token-2022 mint, pass its program ID with `--token-program`. The wrong program gives a perfectly good address for the wrong account.

Stop at the derived address. No account was created or queried. Existence and balance need a chain lookup.
