import { invert, isPrime, power } from "@agntn/curves";

/** RSA components in PyCryptodome order, p < q. */
export interface RsaKey {
  readonly n: bigint;
  readonly e: bigint;
  readonly d: bigint;
  readonly p: bigint;
  readonly q: bigint;
}

const EXPONENT = 65537n;
const ROUNDS = { 2048: 4, 3072: 3, 4096: 2 } as const;

/**
 * Candidates and Miller-Rabin bases share a single cursor, including rejected draws.
 * @param width - Bytes per draw, half the modulus width
 * @param prefix - BIP85 DRNG from byte zero
 * @returns {() => bigint} The next unsigned big-endian draw
 */
function draws(width: number, prefix: (bytes: number) => Uint8Array): () => bigint {
  let stream = prefix(width * 64);
  let offset = 0;
  return () => {
    if (offset === stream.length) stream = prefix(stream.length * 2);
    const bytes = stream.subarray(offset, offset + width);
    offset += width;
    return BigInt(`0x${bytes.toHex()}`);
  };
}

/**
 * PyCryptodome tests the first 100 primes before drawing any witnesses.
 * @param candidate - Odd factor candidate
 * @returns {boolean} Whether no prime through 541 divides it
 */
function passesSieve(candidate: bigint): boolean {
  for (let divisor = 3n; divisor <= 541n; divisor += 2n) {
    if (candidate % divisor === 0n) return false;
  }
  return true;
}

/**
 * @param candidate - Odd factor candidate
 * @param base - Miller-Rabin witness drawn from the DRNG
 * @returns {boolean} Whether this round passes
 */
function passesRound(candidate: bigint, base: bigint): boolean {
  const minusOne = candidate - 1n;
  let odd = minusOne;
  while (odd % 2n === 0n) odd >>= 1n;
  let value = power(base, odd, { modulus: candidate });
  if (value === 1n || value === minusOne) return true;
  for (let exponent = odd * 2n; exponent < minusOne; exponent *= 2n) {
    value = (value * value) % candidate;
    if (value === minusOne) return true;
  }
  return false;
}

interface Search {
  readonly bits: 2048 | 3072 | 4096;
  readonly draw: () => bigint;
}

/**
 * Fixed-base checks and the Lucas test in isPrime consume no DRNG bytes.
 * @param candidate - Odd factor candidate
 * @param search - Modulus size and shared stream
 * @returns {boolean} Whether the candidate passed every primality test
 */
function probablePrime(candidate: bigint, search: Search): boolean {
  if (!passesSieve(candidate)) return false;
  for (let round = 0; round < ROUNDS[search.bits]; round++) {
    let base = search.draw() + 2n;
    while (base > candidate - 2n) base = search.draw() + 2n;
    if (!passesRound(candidate, base)) return false;
  }
  return isPrime(candidate);
}

/**
 * Both factors must exceed sqrt(2^(bits - 1)) to guarantee a full-width modulus.
 * @param search - Modulus size and shared stream
 * @param first - Factor to keep the second one away from
 * @returns {bigint} The next probable prime
 */
function factor(search: Search, first?: bigint): bigint {
  const half = BigInt(search.bits / 2);
  const high = 1n << (half - 1n);
  const minimumSquare = 1n << (2n * half - 1n);
  const distance = 1n << (half - 100n);
  for (;;) {
    const candidate = search.draw() | high | 1n;
    if (candidate * candidate <= minimumSquare || candidate % EXPONENT === 1n) continue;
    if (first !== undefined && candidate >= first - distance && candidate <= first + distance)
      continue;
    if (probablePrime(candidate, search)) return candidate;
  }
}

function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

/**
 * RSA.generate uses the least positive inverse modulo lcm(p - 1, q - 1).
 * @param bits - Modulus size
 * @param prefix - BIP85 DRNG from byte zero
 * @returns {RsaKey} The private and public components
 */
export function generateRsa(bits: Search["bits"], prefix: (bytes: number) => Uint8Array): RsaKey {
  const search = { bits, draw: draws(bits / 16, prefix) };
  for (;;) {
    const first = factor(search);
    const second = factor(search, first);
    const [p, q] = first < second ? [first, second] : [second, first];
    const lambda = ((p - 1n) / gcd(p - 1n, q - 1n)) * (q - 1n);
    const d = invert(EXPONENT, lambda);
    if (d >= 1n << BigInt(bits / 2)) return { n: p * q, e: EXPONENT, d, p, q };
  }
}
