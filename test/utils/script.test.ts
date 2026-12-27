import { hex } from "@agntn/encodings/hex";
import { describe, expect, it } from "vite-plus/test";
import { address, multisig } from "../../src/utils/script/index.ts";
import { segwitAddress } from "../../src/utils/script/script.ts";
import { cashMultisigVector, multisigVector } from "../fixtures.ts";

const [g, double] = multisigVector.keys;
const types = ["p2sh", "p2wsh", "p2sh-p2wsh"] as const;
const uncompressedKey =
  "04a34b99f22c790c4e36b2b3c2c35a36db06226e41c692fc82b8b56ac1c540c5bd5b8dec5235a0fa8722476c7709c02559e3aa73aa03918ba2d492eea75abea235";

describe("Bitcoin witness programs", () => {
  it.each([
    [1, "4e73", "bc1pfeessrawgf"],
    [1, "4e74", "bc1pfe6q5vy3qs"],
    [2, "4e73", "bc1zfeesuqhy82"],
  ] as const)(
    "only treats the exact v1 anchor as an anchor (v%i, %s)",
    (version, program, expected) => {
      expect(segwitAddress(hex.decode(program), { network: "mainnet", version })).toBe(expected);
    },
  );

  it("keeps the codec's length error for a short v0 program", () => {
    expect(() => segwitAddress(new Uint8Array(2), { network: "mainnet", version: 0 })).toThrow(
      "version 0 program of 2 bytes is not 20 or 32",
    );
  });
});

describe("Multisig scripts", () => {
  it("writes the 2-of-2 of G and 2G that Core decodes", () => {
    expect(hex.encode(multisig([g, double], { threshold: 2 }))).toBe(multisigVector.script);
  });

  it("keeps the given order unless sorted, then sorts as BIP67 does", () => {
    expect(hex.encode(multisig([double, g], { threshold: 2 }))).not.toBe(multisigVector.script);
    expect(hex.encode(multisig([double, g], { threshold: 2, sorted: true }))).toBe(
      multisigVector.script,
    );
  });

  it("takes uncompressed keys and 20 keys, the most OP_CHECKMULTISIG counts", () => {
    const uncompressed = multisig([uncompressedKey], { threshold: 1 });
    expect(uncompressed.length).toBe(1 + 66 + 1 + 1);
    const twenty = multisig(
      Array.from({ length: 20 }, () => g),
      { threshold: 20 },
    );
    expect(hex.encode(twenty.subarray(0, 2))).toBe("0114");
    expect(hex.encode(twenty.subarray(-3))).toBe("0114ae");
  });

  it("refuses a threshold or key count out of range and a key off the curve", () => {
    expect(() => multisig([g], { threshold: 0 })).toThrow(
      "threshold must be an integer from 1 to 1",
    );
    expect(() => multisig([g, double], { threshold: 3 })).toThrow(
      "threshold must be an integer from 1 to 2",
    );
    expect(() => multisig([g, double], { threshold: 1.5 })).toThrow("threshold");
    expect(() => multisig([], { threshold: 1 })).toThrow("Multisig takes 1 to 20 keys");
    expect(() =>
      multisig(
        Array.from({ length: 21 }, () => g),
        { threshold: 1 },
      ),
    ).toThrow("1 to 20 keys");
    expect(() => multisig([`02${"00".repeat(32)}`], { threshold: 1 })).toThrow("Invalid SEC1");
  });
});

describe("Script addresses", () => {
  it.each(["mainnet", "testnet"] as const)("matches Core for the 2-of-2 on %s", (network) => {
    const script = hex.decode(multisigVector.script);
    for (const type of types) {
      expect(address(script, { addressType: type, network })).toBe(multisigVector[network][type]);
    }
  });

  it("refuses a P2SH script over 520 bytes but hashes it into P2WSH", () => {
    expect(address(new Uint8Array(520).fill(0x51), { addressType: "p2sh" })).toMatch(/^3/u);
    const large = new Uint8Array(521).fill(0x51);
    expect(() => address(large, { addressType: "p2sh" })).toThrow(
      "P2SH takes a script of at most 520 bytes",
    );
    expect(address(large, { addressType: "p2wsh" })).toMatch(/^bc1q/u);
    expect(() => address(new Uint8Array(10_001), { addressType: "p2sh-p2wsh" })).toThrow(
      "at most 10000 bytes",
    );
  });

  it.each(["mainnet", "testnet"] as const)("writes both Bitcoin Cash types on %s", (network) => {
    const script = multisig([g, double], { threshold: 1 });
    expect(hex.encode(script)).toBe(cashMultisigVector.script);
    for (const addressType of ["p2sh", "p2sh32"] as const) {
      expect(address(script, { chain: "bitcoincash", addressType, network })).toBe(
        cashMultisigVector[network][addressType],
      );
    }
  });

  it.each(["p2sh", "p2sh32"] as const)("gives Bitcoin Cash %s 9,997 bytes", (addressType) => {
    const options = { chain: "bitcoincash", addressType } as const;
    expect(address(new Uint8Array(9997).fill(0x51), options)).toMatch(/^bitcoincash:p/u);
    expect(() => address(new Uint8Array(9998).fill(0x51), options)).toThrow(
      `${addressType.toUpperCase()} takes a script of at most 9997 bytes`,
    );
  });

  it("keeps each chain to its own address types", () => {
    const script = Uint8Array.of(0x51);
    /* @ts-expect-error Bitcoin Cash has no SegWit. */
    expect(() => address(script, { chain: "bitcoincash", addressType: "p2wsh" })).toThrow(
      "Bitcoin Cash address type must be p2sh or p2sh32",
    );
    /* @ts-expect-error P2SH32 without the chain that has it. */
    expect(() => address(script, { addressType: "p2sh32" })).toThrow("p2sh, p2wsh or p2sh-p2wsh");
    /* @ts-expect-error A chain outside the union. */
    expect(() => address(script, { chain: "ecash", addressType: "p2sh" })).toThrow(
      "Chain must be bitcoin or bitcoincash",
    );
  });

  it("refuses an empty script, an unknown type and an unknown network", () => {
    expect(() => address(new Uint8Array(), { addressType: "p2wsh" })).toThrow(
      "Script must not be empty",
    );
    /* @ts-expect-error An address type outside the union. */
    expect(() => address(Uint8Array.of(0x51), { addressType: "p2tr" })).toThrow(
      "p2sh, p2wsh or p2sh-p2wsh",
    );
    /* @ts-expect-error A network outside the union. */
    expect(() => address(Uint8Array.of(0x51), { addressType: "p2sh", network: "regtest" })).toThrow(
      "Network must be mainnet or testnet",
    );
  });
});
