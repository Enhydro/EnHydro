/**
 * A scientific calculator that parses the expression itself, so nothing a model writes is ever run
 * as code. Errors name what was wrong, so the model can correct its next call.
 */
import { CONSTANTS, factorial, FUNCTIONS } from './calculator-functions'

const NUMBER = /^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i
const NAME = /^(?:π|[a-z_][a-z0-9_]*)/i
const MAX_LENGTH = 1_000
/** Digits kept in a fraction: enough to hide binary rounding, as in sin(30 deg) = 0.5. */
const SIGNIFICANT_DIGITS = 15

/** Symbols people and models write for the plain operators. */
function plain(source: string): string {
  return source.replace(/×|·/g, '*').replace(/÷/g, '/').replace(/−/g, '-')
}

class Parser {
  private index = 0

  constructor(private readonly source: string) {}

  parse(): number {
    const value = this.expression()
    this.skipWhitespace()
    if (this.index !== this.source.length) {
      throw new Error(`unexpected "${this.source.slice(this.index, this.index + 10)}"`)
    }
    return value
  }

  private expression(): number {
    let value = this.term()
    for (;;) {
      if (this.consume('+')) value += this.term()
      else if (this.consume('-')) value -= this.term()
      else return value
    }
  }

  private term(): number {
    let value = this.unary()
    for (;;) {
      if (this.consume('*')) value *= this.unary()
      else if (this.consume('/')) value /= this.unary()
      else if (this.consume('%') || this.consumeWord('mod')) value %= this.unary()
      else if (this.consumeWord('of')) value *= this.unary()
      // 2pi and 3(4 + 1) multiply; two numbers side by side do not.
      else if (this.startsName() || this.peek() === '(') value *= this.unary()
      else return value
    }
  }

  /** A sign binds looser than a power: -2^2 is -4. */
  private unary(): number {
    if (this.consume('+')) return this.unary()
    if (this.consume('-')) return -this.unary()
    return this.power()
  }

  private power(): number {
    const base = this.postfix()
    return this.consume('**') || this.consume('^') ? base ** this.unary() : base
  }

  private postfix(): number {
    let value = this.primary()
    for (;;) {
      if (this.consume('!')) value = factorial(value)
      else if (this.consume('°') || this.consumeWord('degrees') || this.consumeWord('deg', '(')) {
        value = (value * Math.PI) / 180
      } else if (this.consumePercent()) value /= 100
      else return value
    }
  }

  private primary(): number {
    if (this.consume('(')) {
      const value = this.expression()
      if (!this.consume(')')) throw new Error('unclosed parenthesis')
      return value
    }
    this.skipWhitespace()
    const number = NUMBER.exec(this.rest())
    if (number) {
      this.index += number[0].length
      return Number(number[0])
    }
    const name = NAME.exec(this.rest())
    if (!name) throw new Error('a number was expected')
    this.index += name[0].length
    return this.named(name[0].toLowerCase())
  }

  private named(name: string): number {
    if (Object.hasOwn(CONSTANTS, name)) return CONSTANTS[name]!
    if (!Object.hasOwn(FUNCTIONS, name)) throw new Error(`unknown name "${name}"`)
    const fn = FUNCTIONS[name]!
    if (!this.consume('(')) throw new Error(`${name} needs parentheses`)
    const values = [this.expression()]
    while (this.consume(',')) values.push(this.expression())
    if (!this.consume(')')) throw new Error('unclosed parenthesis')
    if (values.length < fn.min || values.length > fn.max) {
      throw new Error(`${name} was given the wrong number of values`)
    }
    return fn.apply(...values)
  }

  /** A % with no value after it means "per cent"; otherwise it is the remainder operator. */
  private consumePercent(): boolean {
    this.skipWhitespace()
    if (this.source[this.index] !== '%') return false
    const after = this.source.slice(this.index + 1).trimStart()
    const remainder = /^[\d.(π]|^[a-z_]/i.test(after) && !/^of\b/i.test(after)
    if (remainder) return false
    this.index += 1
    return true
  }

  /** Consumes a whole word, unless it is followed by `unlessBefore` (deg(x) is a function). */
  private consumeWord(word: string, unlessBefore?: string): boolean {
    this.skipWhitespace()
    const name = NAME.exec(this.rest())?.[0]
    if (name?.toLowerCase() !== word) return false
    const after = this.source.slice(this.index + word.length).trimStart()
    if (unlessBefore && after.startsWith(unlessBefore)) return false
    this.index += word.length
    return true
  }

  private startsName(): boolean {
    this.skipWhitespace()
    return NAME.test(this.rest())
  }

  private peek(): string {
    this.skipWhitespace()
    return this.source[this.index] ?? ''
  }

  private rest(): string {
    return this.source.slice(this.index)
  }

  private consume(token: string): boolean {
    this.skipWhitespace()
    if (!this.source.startsWith(token, this.index)) return false
    // A lone * must not take half of a ** power sign.
    if (token === '*' && this.source[this.index + 1] === '*') return false
    this.index += token.length
    return true
  }

  private skipWhitespace(): void {
    while (/\s/.test(this.source[this.index] ?? '')) this.index += 1
  }
}

export function evaluateExpression(expression: string): number {
  if (expression.length > MAX_LENGTH) throw new Error('the expression is too long')
  const value = new Parser(plain(expression)).parse()
  if (Number.isNaN(value)) throw new Error('the result is not a real number')
  if (!Number.isFinite(value)) throw new Error('the result is too large or divides by zero')
  // Whole numbers are kept exactly; only fractions are trimmed.
  return Number.isInteger(value) ? value : Number(value.toPrecision(SIGNIFICANT_DIGITS))
}
