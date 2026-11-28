import { describe, it, expect } from "vite-plus/test";
import {
  countWordSplits,
  entropyToMnemonic,
  loadWordlist,
  splitWords,
  validateMnemonic,
} from "../../src/utils/bip39";
import { bip39WordSegmentVectors, localizedMnemonicVectors } from "../fixtures";

/* Every split of the letters as a phrase, with its checksum verdict. */
const phrases = (letters: string, wordlist?: readonly string[]): Array<[string, boolean]> =>
  Array.from(splitWords(letters, { wordlist }), ({ words, checksumValid }) => [
    words.join(" "),
    checksumValid,
  ]);

describe("BIP39 word splits", () => {
  it("reads the reference phrase back out of its glued letters", () => {
    const { letters, mnemonic } = bip39WordSegmentVectors.reference;

    expect(countWordSplits(letters)).toBe(1n);
    expect(phrases(letters)).toEqual([[mnemonic, true]]);
  });

  it("lists both readings of carpet and lets the checksum pick", () => {
    const { letters, failing, passing } = bip39WordSegmentVectors.ambiguous;

    expect(countWordSplits(letters)).toBe(2n);
    expect(phrases(letters)).toEqual([
      [failing, false],
      [passing, true],
    ]);
  });

  it("gives no split, not a partial one, when a letter fits no word", () => {
    const { letters } = bip39WordSegmentVectors.reference;

    expect(countWordSplits(`${letters}x`)).toBe(0n);
    expect(phrases(`x${letters}`)).toEqual([]);
    expect(phrases("carpet")).toEqual([]);
  });

  it("drops spaces and line breaks, and folds case and Unicode form", () => {
    const { letters, mnemonic } = bip39WordSegmentVectors.reference;
    const broken = `${letters.slice(0, 40).toUpperCase()}\n  ${letters.slice(40)}`;

    expect(phrases(broken)).toEqual([[mnemonic, true]]);
    expect(phrases(mnemonic)).toEqual([[mnemonic, true]]);
  });

  it("reads a composed accent as the decomposed one the Spanish list stores", async () => {
    const wordlist = await loadWordlist("spanish");
    const [first] = wordlist;
    if (first === undefined) throw new Error("empty Spanish list");
    const composed = first.normalize("NFC").repeat(12);

    expect(composed).not.toContain(first);
    expect(countWordSplits(composed, { wordlist })).toBe(1n);
  });

  it("counts every split it yields at every word count", () => {
    const words = entropyToMnemonic(new Uint8Array(32).fill(0x7f)).split(" ").slice(0, 9);
    const letters = [...words, "car", "pet", "art", "work", "kit", "ten"].join("");
    const found = phrases(letters);

    expect(found.map(([phrase]) => phrase.split(" ").length)).toEqual([12, 15]);
    expect(BigInt(found.length)).toBe(countWordSplits(letters));
    expect(new Set(found.map(([phrase]) => phrase)).size).toBe(found.length);
    for (const [phrase, checksumValid] of found) {
      expect(phrase.replaceAll(" ", "")).toBe(letters);
      expect(validateMnemonic(phrase)).toBe(checksumValid);
    }
  });

  it.each(localizedMnemonicVectors.filter(({ language }) => !language.includes("chinese")))(
    "splits the $language reference phrase with its own list",
    async ({ language, mnemonic }) => {
      const wordlist = await loadWordlist(language);
      const found = phrases(mnemonic.replaceAll(/\s/gu, ""), wordlist);

      expect(found).toContainEqual([mnemonic.normalize("NFKD").replaceAll("\u3000", " "), true]);
    },
  );

  it("splits a Chinese phrase one character per word", async () => {
    const [chinese] = localizedMnemonicVectors.filter(({ language }) =>
      language.includes("chinese"),
    );
    if (chinese === undefined) throw new Error("no Chinese vector");
    const wordlist = await loadWordlist(chinese.language);

    expect(phrases(chinese.mnemonic.replaceAll(" ", ""), wordlist)).toEqual([
      [chinese.mnemonic, true],
    ]);
  });

  it.each([
    ["zoo1", RangeError, "Letters only"],
    ["zoo-zoo", RangeError, "Letters only"],
    [12, TypeError, "takes the letters as a string"],
  ] as const)("refuses %j", (letters, type, message) => {
    expect(() => countWordSplits(letters as string)).toThrow(type);
    expect(() => [...splitWords(letters as string)]).toThrow(message);
  });

  it("refuses positional options and a list of the wrong size", () => {
    expect(() => countWordSplits("zoo", [] as never)).toThrow(TypeError);
    expect(() => countWordSplits("zoo", { wordlist: ["zoo"] })).toThrow("2048 words");
  });
});
