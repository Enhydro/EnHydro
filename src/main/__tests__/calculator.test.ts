import { describe, expect, it } from 'vitest'
import { evaluateExpression } from '../calculator'

describe('evaluateExpression', () => {
  it.each([
    ['(3 + 4) * 2', 14],
    ['-2.5 + 10 / 4', 0],
    ['2 * -(3 + 1)', -8],
    ['.5 + .25', 0.75],
    ['2 ** 3', 8],
    ['2 ** 3 ** 2', 512],
    ['2 * 3 ** 2', 18],
    ['2^10', 1024],
    ['-2^2', -4],
    ['2^-2', 0.25],
    ['4839 × 2917', 14115363],
    ['2^53', 9007199254740992]
  ])('evaluates %s', (expression, expected) => {
    expect(evaluateExpression(expression)).toBe(expected)
  })

  it.each([
    ['sin(30 deg)', 0.5],
    ['sin(30°) + cos(60 degrees)', 1],
    ['deg(pi / 2)', 90],
    ['sin(rad(90))', 1],
    ['atan2(1, 1)', Math.PI / 4],
    ['sqrt(7921)', 89],
    ['cbrt(27) + root(32, 5) + root(-8, 3)', 3],
    ['ln(e^3)', 3],
    ['log(1000) + log2(8) + log(81, 3)', 10],
    ['1.5e3 + 2E-1', 1500.2],
    ['2pi', 2 * Math.PI],
    ['3(4 + 1)', 15],
    ['5!', 120],
    ['nCr(52, 5)', 2598960],
    ['nPr(5, 2)', 20],
    ['15% of 2340', 351],
    ['2340 * 15%', 351],
    ['17 % 5', 2],
    ['17 mod 5', 2],
    ['gcd(48, 18) + lcm(4, 6)', 18],
    ['mean(2, 4, 9)', 5],
    ['median(9, 1, 5, 3)', 4],
    ['stdev(2, 4, 4, 4, 5, 5, 7, 9)', Math.sqrt(32 / 7)],
    ['pstdev(2, 4, 4, 4, 5, 5, 7, 9)', 2],
    ['round(pi, 4)', 3.1416],
    ['speed_of_light', 299792458]
  ])('evaluates the scientific %s', (expression, expected) => {
    expect(evaluateExpression(expression)).toBeCloseTo(expected, 10)
  })

  it.each([
    '',
    'process.exit(1)',
    'constructor(1)',
    '__proto__',
    '2 *** 3',
    '1 + (2',
    '1 2',
    'sin 30',
    'atan2(1)'
  ])('rejects %s', (value) => {
    expect(() => evaluateExpression(value)).toThrow()
  })

  it.each([
    ['1 / 0', 'divides by zero'],
    ['sqrt(-1)', 'not a real number'],
    ['171!', 'too large'],
    ['2.5!', 'whole number'],
    ['sine(1)', 'unknown name "sine"'],
    ['1+'.repeat(600), 'too long']
  ])('says why %s cannot be worked out', (expression, reason) => {
    expect(() => evaluateExpression(expression)).toThrow(reason)
  })
})
