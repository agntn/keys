import { wordlist as english } from "@scure/bip39/wordlists/english.js";
import { checksumTest } from "./order.ts";
import { normalizeWord } from "./scan.ts";
import { assertOptions } from "../options.ts";

const MNEMONIC_WORD_COUNTS: readonly number[] = [12, 15, 18, 21, 24];
const MAX_WORDS = 24;

/** Which list the glued words come from. */
export interface WordSplitOptions {
  /** BIP39 word list to split by, from `loadWordlist`. Default: English. */
  readonly wordlist?: readonly string[];
}

/** One way to cut the letters into list words, and whether that phrase passes the checksum. */
export interface WordSplit {
  /** The words in the list's spelling. */
  readonly words: readonly string[];
  readonly checksumValid: boolean;
}

/** List words that start at one letter: the letter just past each, and its index. */
type Edges = ReadonlyArray<readonly [end: number, zeroBasedIndex: number]>;

interface SplitGraph {
  readonly wordlist: readonly string[];
  readonly edges: readonly Edges[];
  /** Covers of the letters from each position on, by the number of words they take. */
  readonly ways: ReadonlyArray<readonly bigint[]>;
}

/**
 * Folds the run to the lists' form and drops the spaces a line break or a copy leaves in it.
 * @param letters - The glued words as written
 * @param caller - Function name for the errors
 * @returns {ReadonlyArray<string>} Code points in NFKD and lowercase
 */
function foldLetters(letters: string, caller: string): readonly string[] {
  if (typeof letters !== "string") throw new TypeError(`${caller} takes the letters as a string`);
  const folded = normalizeWord(letters).replaceAll(/\s/gu, "");
  if (!/^[\p{L}\p{M}]*$/u.test(folded)) {
    throw new RangeError("Letters only: digits and punctuation are no part of a BIP39 word");
  }
  return Array.from(folded);
}

/**
 * Finds every list word that starts at each letter of the run.
 * @param letters - Code points of the run
 * @param wordlist - BIP39 word list
 * @returns {ReadonlyArray<Edges>} Words by start position
 */
function findWords(letters: readonly string[], wordlist: readonly string[]): readonly Edges[] {
  const indices = new Map<string, number>();
  for (const [index, word] of wordlist.entries()) {
    const folded = normalizeWord(word);
    if (!indices.has(folded)) indices.set(folded, index);
  }
  const longest = Math.max(...Array.from(indices.keys(), (word) => Array.from(word).length));
  return letters.map((_, start) =>
    Array.from({ length: Math.min(longest, letters.length - start) }, (_unused, offset) => {
      const end = start + offset + 1;
      return [end, indices.get(letters.slice(start, end).join("")) ?? -1] as const;
    }).filter(([, index]) => index !== -1),
  );
}

/**
 * Counts the covers of each tail of the run, from the last letter back.
 * @param edges - Words by start position
 * @returns {ReadonlyArray<ReadonlyArray<bigint>>} Covers by start position and word count
 */
function countCovers(edges: readonly Edges[]): ReadonlyArray<readonly bigint[]> {
  const ways = Array.from({ length: edges.length + 1 }, (_, start) =>
    Array.from({ length: MAX_WORDS + 1 }, (_unused, count): bigint =>
      start === edges.length && count === 0 ? 1n : 0n,
    ),
  );
  for (let start = edges.length - 1; start >= 0; start--) {
    const here = ways[start] ?? [];
    for (const [end] of edges[start] ?? []) {
      const after = ways[end] ?? [];
      for (let count = 1; count <= MAX_WORDS; count++) {
        here[count] = (here[count] ?? 0n) + (after[count - 1] ?? 0n);
      }
    }
  }
  return ways;
}

/**
 * Checks the options and builds the words and cover counts of the run.
 * @param letters - The glued words as written
 * @param options - Word list
 * @param caller - Function name for the errors
 * @returns {SplitGraph} Words by start position and covers by word count
 */
function buildGraph(letters: string, options: WordSplitOptions, caller: string): SplitGraph {
  assertOptions(options, `${caller}(letters, { wordlist })`);
  const { wordlist = english } = options;
  if (!Array.isArray(wordlist) || wordlist.length !== 2048) {
    throw new TypeError(`${caller} takes a BIP39 word list of 2048 words, from loadWordlist`);
  }
  const edges = findWords(foldLetters(letters, caller), wordlist);
  return { wordlist, edges, ways: countCovers(edges) };
}

/**
 * Counts the splits `splitWords` yields, so the cost shows before the loop.
 * @param letters - The glued words, spaces ignored
 * @param options - Word list, English by default
 * @returns {bigint} Splits `splitWords` yields, 0 when a letter belongs to no word
 * @throws {TypeError} On letters, options or a word list of the wrong type
 * @throws {RangeError} On a digit or punctuation in the letters
 */
export function countWordSplits(letters: string, options: WordSplitOptions = {}): bigint {
  const { ways } = buildGraph(letters, options, "countWordSplits");
  return MNEMONIC_WORD_COUNTS.reduce((total, count) => total + (ways[0]?.[count] ?? 0n), 0n);
}

/**
 * Finds the next word of the walk at one depth, one that leaves letters enough for the rest.
 * @param graph - Words and cover counts of the run
 * @param step - Where this depth starts, its next word to try and the words still to place
 * @returns {readonly [number, number, number] | undefined} Its end, index and the next try
 */
function nextWord(
  graph: SplitGraph,
  step: { readonly start: number; readonly from: number; readonly left: number },
): readonly [end: number, zeroBasedIndex: number, tried: number] | undefined {
  const words = graph.edges[step.start] ?? [];
  for (let tried = step.from; tried < words.length; tried++) {
    const [end, index] = words[tried] ?? [0, 0];
    if ((graph.ways[end]?.[step.left - 1] ?? 0n) > 0n) return [end, index, tried + 1];
  }
  return undefined;
}

/**
 * Walks the splits of one word count in order of position, cutting short words first.
 * @param graph - Words and cover counts of the run
 * @param count - Words in each split
 * @yields {Uint16Array} The word indices of one split, reused between yields
 */
function* coversOf(graph: SplitGraph, count: number): Generator<Uint16Array, void, undefined> {
  const placed = new Uint16Array(count);
  const starts = [0];
  const tried = [0];
  while (tried.length > 0) {
    const depth = tried.length - 1;
    const found =
      depth === count
        ? undefined
        : nextWord(graph, {
            start: starts[depth] ?? 0,
            from: tried[depth] ?? 0,
            left: count - depth,
          });
    if (depth === count) yield placed;
    if (found === undefined) {
      starts.pop();
      tried.pop();
    } else {
      const [end, index, next] = found;
      tried[depth] = next;
      placed[depth] = index;
      starts.push(end);
      tried.push(0);
    }
  }
}

/**
 * Yields every way to cut glued letters into a BIP39 phrase, each with its checksum.
 * @param letters - The glued words, spaces ignored
 * @param options - Word list, English by default
 * @yields {WordSplit} One split, shorter phrases first, then by where the words end
 * @throws {TypeError} On letters, options or a word list of the wrong type
 * @throws {RangeError} On a digit or punctuation in the letters
 */
export function* splitWords(
  letters: string,
  options: WordSplitOptions = {},
): Generator<WordSplit, void, undefined> {
  const graph = buildGraph(letters, options, "splitWords");
  for (const count of MNEMONIC_WORD_COUNTS) {
    if ((graph.ways[0]?.[count] ?? 0n) === 0n) continue;
    const passes = checksumTest(count);
    for (const placed of coversOf(graph, count)) {
      yield {
        words: Array.from(placed, (index) => graph.wordlist[index] ?? ""),
        checksumValid: passes(placed),
      };
    }
  }
}
