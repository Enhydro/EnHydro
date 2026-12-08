/** The named constants and functions the calculator understands. Angles are in radians. */

export const CONSTANTS: Readonly<Record<string, number>> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
  tau: 2 * Math.PI,
  phi: (1 + Math.sqrt(5)) / 2,
  // SI values (CODATA 2022).
  speed_of_light: 299_792_458,
  planck: 6.62607015e-34,
  boltzmann: 1.380649e-23,
  avogadro: 6.02214076e23,
  elementary_charge: 1.602176634e-19,
  gravitational_constant: 6.6743e-11,
  standard_gravity: 9.80665,
  gas_constant: 8.31446261815324,
  electron_mass: 9.1093837139e-31,
  proton_mass: 1.67262192595e-27
}

export interface CalculatorFunction {
  /** How many arguments it takes; `max` is Infinity for a list. */
  min: number
  max: number
  apply(...values: number[]): number
}

const one = (apply: (x: number) => number): CalculatorFunction => ({ min: 1, max: 1, apply })
const two = (apply: (a: number, b: number) => number): CalculatorFunction => ({
  min: 2,
  max: 2,
  apply: (a, b) => apply(a!, b!)
})
const list = (apply: (values: number[]) => number, min = 1): CalculatorFunction => ({
  min,
  max: Number.POSITIVE_INFINITY,
  apply: (...values) => apply(values)
})

/** 170! is the largest factorial a double can hold. */
const MAX_FACTORIAL = 170

function wholeNumber(value: number, what: string): number {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${what} needs a whole number of zero or more`)
  }
  return value
}

export function factorial(value: number): number {
  const n = wholeNumber(value, 'factorial')
  if (n > MAX_FACTORIAL) throw new Error('the factorial is too large')
  let result = 1
  for (let i = 2; i <= n; i += 1) result *= i
  return result
}

/** Ordered selections of k from n. */
function permutations(n: number, k: number): number {
  wholeNumber(n, 'a selection')
  wholeNumber(k, 'a selection')
  if (k > n) return 0
  if (k > 1_000) throw new Error('the selection is too large')
  let result = 1
  for (let i = 0; i < k; i += 1) {
    result *= n - i
    if (!Number.isFinite(result)) throw new Error('the selection is too large')
  }
  return result
}

function combinations(n: number, k: number): number {
  wholeNumber(n, 'a selection')
  wholeNumber(k, 'a selection')
  if (k > n) return 0
  const steps = Math.min(k, n - k)
  if (steps > 1_000) throw new Error('the selection is too large')
  let result = 1
  // Each step is itself a whole number of combinations, so no precision is lost on the way.
  for (let i = 1; i <= steps; i += 1) {
    result = (result * (n - i + 1)) / i
    if (!Number.isFinite(result)) throw new Error('the selection is too large')
  }
  return result
}

function greatestDivisor(a: number, b: number): number {
  if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Error('gcd needs whole numbers')
  let [x, y] = [Math.abs(a), Math.abs(b)]
  while (y !== 0) [x, y] = [y, x % y]
  return x
}

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0)
const mean = (values: number[]): number => sum(values) / values.length

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2
}

/** `lost` is 1 for a sample of a larger group and 0 for the whole group. */
function variance(values: number[], lost: 0 | 1): number {
  const average = mean(values)
  return sum(values.map((value) => (value - average) ** 2)) / (values.length - lost)
}

/** A negative number has a real root only for an odd degree. */
function root(value: number, degree: number): number {
  if (value < 0 && Math.abs(degree % 2) === 1) return -((-value) ** (1 / degree))
  return value ** (1 / degree)
}

export const FUNCTIONS: Readonly<Record<string, CalculatorFunction>> = {
  sqrt: one(Math.sqrt),
  cbrt: one(Math.cbrt),
  root: two(root),
  pow: two((a, b) => a ** b),
  exp: one(Math.exp),
  ln: one(Math.log),
  log: {
    min: 1,
    max: 2,
    // Base ten unless a base is given.
    apply: (...[x, ...base]) =>
      base.length === 0 ? Math.log10(x!) : Math.log(x!) / Math.log(base[0]!)
  },
  log10: one(Math.log10),
  log2: one(Math.log2),
  sin: one(Math.sin),
  cos: one(Math.cos),
  tan: one(Math.tan),
  asin: one(Math.asin),
  acos: one(Math.acos),
  atan: one(Math.atan),
  atan2: two(Math.atan2),
  sinh: one(Math.sinh),
  cosh: one(Math.cosh),
  tanh: one(Math.tanh),
  asinh: one(Math.asinh),
  acosh: one(Math.acosh),
  atanh: one(Math.atanh),
  deg: one((radians) => (radians * 180) / Math.PI),
  rad: one((degrees) => (degrees * Math.PI) / 180),
  abs: one(Math.abs),
  sign: one(Math.sign),
  floor: one(Math.floor),
  ceil: one(Math.ceil),
  trunc: one(Math.trunc),
  round: {
    min: 1,
    max: 2,
    apply: (x, places = 0) => Math.round(x! * 10 ** places) / 10 ** places
  },
  mod: two((a, b) => a % b),
  factorial: one(factorial),
  ncr: two(combinations),
  npr: two(permutations),
  gcd: two(greatestDivisor),
  lcm: two((a, b) => (a === 0 || b === 0 ? 0 : Math.abs(a * b) / greatestDivisor(a, b))),
  hypot: list((values) => Math.hypot(...values)),
  min: list((values) => Math.min(...values)),
  max: list((values) => Math.max(...values)),
  sum: list(sum),
  mean: list(mean),
  median: list(median),
  variance: list((values) => variance(values, 1), 2),
  stdev: list((values) => Math.sqrt(variance(values, 1)), 2),
  pstdev: list((values) => Math.sqrt(variance(values, 0)))
}
