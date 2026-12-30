---
name: keys-library
description: Integrate @agntn/keys into JavaScript or TypeScript. Use when loading a blockchain, setting its network or calling getAddress and validateAddress in application code.
license: MIT
compatibility: Requires @agntn/keys in the project. Run the example as an ES module with a Node.js version supported by the package's engines field.
---

# Load a chain in JavaScript

Use public test vectors only. The package is experimental and unaudited. Pin the version the project tests against.

Run this as a `.mjs` file in the project:

```js
import { blockchains, useBlockchain } from "@agntn/keys";

const bitcoin = useBlockchain(await blockchains.bitcoin({ network: "testnet" })());
const publicKey = "0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798";
const address = bitcoin.getAddress(publicKey, "legacy");
console.log(address, bitcoin.validateAddress(address));
```

Why the second pair of parentheses? The first call sets the options. The second loads Bitcoin. Pass the result to `useBlockchain` and reuse it for that network.

Expect `mrCDrCybB6J1vRfbwM5hemdJz73FwDBC8r true`. Compare the address too. A mainnet instance can happily validate its own mainnet output.
