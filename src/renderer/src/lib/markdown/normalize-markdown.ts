// Rewrites every math form a model writes ($...$, $$...$$, \(...\), \[...\]) into the only forms
// remark-math is given: `$$ body $$` inline, and a `$$` block on its own lines for display. Money,
// code, raw HTML and link destinations are left as written, and unfinished math stays visible text.

import { preprocessChatMarkdown } from '@offgrid/sync'
import type { Nodes } from 'mdast'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'

type Range = readonly [start: number, end: number]

interface Token {
  text: string
  end: number
  kind: 'math' | 'prose' | 'bare-dollar'
}

const parser = unified().use(remarkParse).use(remarkGfm)

/** Only block-container markers and indentation: what may stand before display math on its line. */
const CONTAINER_PREFIX = /^(?:[ \t]*(?:>|(?:[-*+]|\d{1,9}[.)])(?=[ \t])))*[ \t]*$/
const LIST_MARKER = /(?:[-*+]|\d{1,9}[.)])(?=[ \t])/g
const BLANK_LINE = /^[ \t>\r]*$/
const TABLE_ROW = /^[ \t>]*\|/
const WORD_OR_DOLLAR_BEFORE = /[\p{L}\p{N}$]/u
const WORD_OR_DOLLAR_AFTER = /[\p{L}\p{N}_$]/u
const WHITESPACE = /\s/
const QUOTE_PREFIX = /^(?:[ \t]*>)*/

function stripTexComment(line: string): string {
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '%' && line[i - 1] !== '\\') {
      return line.slice(0, i)
    }
  }
  return line
}
/** After a `$`, these mean the sign itself is being written about, as in `Price ($)`. */
const PUNCTUATION_AFTER_OPENER = /[)\]},.;:!?]/
const BRACKET_BEFORE_CLOSER = /[([{]/
/** `${name}` and `$(command)` in a shell line. */
const EXPANSION_AFTER_CLOSER = /[{(]/
const TEX_SYNTAX = /[\\^_=]/
const STANDALONE_WORD = /(?:^|[\s(])\p{L}{2,}(?=[\s),.;:]|$)/u

interface DocumentRanges {
  /** Nothing inside these changes. */
  protected: Range[]
  /** Pipes in math here would split a cell. */
  tables: Range[]
}

function documentRangesOf(source: string): DocumentRanges {
  const ranges: Range[] = []
  const tables: Range[] = []
  const visit = (node: Nodes): void => {
    const start = node.position?.start.offset
    const end = node.position?.end.offset
    if (start !== undefined && end !== undefined) {
      switch (node.type) {
        case 'table':
          tables.push([start, end])
          break
        case 'code':
        case 'inlineCode':
        case 'html':
        case 'definition':
        case 'image':
        case 'imageReference':
          ranges.push([start, end])
          return
        case 'link':
          // A bare URL in a TeX argument (`\href{https://…}`) belongs to the formula around it.
          if (source[start] !== '[') {
            if (source[start - 1] !== '{') ranges.push([start, end])
            return
          }
          ranges.push([linkDestinationStart(source, node.children, start, end), end])
          break
      }
    }
    if ('children' in node) for (const child of node.children) visit(child)
  }
  visit(parser.parse(source))
  return { protected: mergeRanges(ranges), tables }
}

/** Where `](url)` begins in `[label](url)`: the first `]` after the label's last child. */
function linkDestinationStart(
  source: string,
  children: readonly Nodes[],
  start: number,
  end: number
): number {
  const labelEnd = children.at(-1)?.position?.end.offset ?? start + 1
  const bracket = source.indexOf(']', labelEnd)
  return bracket === -1 || bracket > end ? end : bracket
}

function mergeRanges(ranges: Range[]): Range[] {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0])
  const merged: [number, number][] = []
  for (const [start, end] of sorted) {
    const last = merged.at(-1)
    if (last && start <= last[1]) last[1] = Math.max(last[1], end)
    else merged.push([start, end])
  }
  return merged
}

function lineStartOf(source: string, index: number): number {
  return source.lastIndexOf('\n', index - 1) + 1
}

function lineEndOf(source: string, index: number): number {
  const end = source.indexOf('\n', index)
  return end === -1 ? source.length : end
}

function opensLine(source: string, index: number): boolean {
  return CONTAINER_PREFIX.test(source.slice(lineStartOf(source, index), index))
}

function closesLine(source: string, end: number): boolean {
  return source.slice(end, lineEndOf(source, end)).trim() === ''
}

function startsBlankLine(source: string, index: number): boolean {
  return BLANK_LINE.test(source.slice(index, lineEndOf(source, index)))
}

/** The index of `closer` before `to`, skipping backslash pairs; -1 past a blank line. */
function findCloser(source: string, from: number, to: number, closer: string): number {
  let index = from
  while (index + closer.length <= to) {
    if (source.startsWith(closer, index)) return index
    const char = source[index]
    if (char === '\\') {
      index += 2
      continue
    }
    if (char === '\n' && startsBlankLine(source, index + 1)) return -1
    index++
  }
  return -1
}

function dollarRunLength(source: string, index: number, to: number): number {
  let end = index
  while (end < to && source[end] === '$') end++
  return end - index
}

/** The next run of exactly two dollars before `to`; -1 past a blank line. */
function findDoubleDollarCloser(source: string, from: number, to: number): number {
  let index = from
  while (index < to) {
    const char = source[index]
    if (char === '\\') {
      index += 2
      continue
    }
    if (char === '\n' && startsBlankLine(source, index + 1)) return -1
    if (char === '$') {
      const run = dollarRunLength(source, index, to)
      if (run === 2) return index
      index += run
      continue
    }
    index++
  }
  return -1
}

/** The first unescaped `$` after a single-dollar opener, on its line; -1 if it cannot close. */
function findSingleDollarCloser(source: string, from: number, to: number): number {
  let index = from
  while (index < to) {
    const char = source[index]
    if (char === '\\') {
      index += 2
      continue
    }
    if (char === '\n') return -1
    if (char === '$') {
      const before = source[index - 1] ?? ''
      const after = source[index + 1] ?? ''
      const closes =
        !WHITESPACE.test(before) &&
        !BRACKET_BEFORE_CLOSER.test(before) &&
        !WORD_OR_DOLLAR_AFTER.test(after) &&
        !EXPANSION_AFTER_CLOSER.test(after)
      return closes ? index : -1
    }
    index++
  }
  return -1
}

function stripContainer(line: string, quoteDepth: number): string {
  let rest = line
  for (let depth = 0; depth < quoteDepth; depth++) {
    const marker = /^[ \t]*>/.exec(rest)
    if (!marker) break
    rest = rest.slice(marker[0].length)
  }
  return rest.replace(/^[ \t]+/, '')
}

/** On one line, because a `$$` starting a later line would be read as a block fence. */
function onOneLine(source: string, opener: number, body: string): string {
  const quotes = QUOTE_PREFIX.exec(source.slice(lineStartOf(source, opener), opener))?.[0] ?? ''
  const quoteDepth = quotes.split('>').length - 1
  const lines = body.split('\n')
  return lines
    .map((line, index) => {
      const content = (index === 0 ? line : stripContainer(line, quoteDepth)).replace(/\r$/, '')
      // A TeX comment on an earlier line would swallow everything joined after it.
      return index === lines.length - 1 ? content : stripTexComment(content)
    })
    .join(' ')
}

function isInTable(source: string, index: number, tables: readonly Range[]): boolean {
  // The line test covers a header row, which pipe math keeps from parsing as a table beforehand.
  return (
    tables.some(([start, end]) => index >= start && index < end) ||
    TABLE_ROW.test(source.slice(lineStartOf(source, index), index))
  )
}

function inlineMath(
  source: string,
  opener: number,
  body: string,
  end: number,
  tables: readonly Range[]
): Token {
  const line = onOneLine(source, opener, body)
  const safeBody = isInTable(source, opener, tables)
    ? line.replace(/(?<!\\)\|/g, String.raw`\vert{}`)
    : line
  return { text: `$$ ${safeBody} $$`, end, kind: 'math' }
}

function displayMath(source: string, opener: number, body: string, end: number): Token {
  const prefix = source.slice(lineStartOf(source, opener), opener)
  const continuation = prefix.replace(LIST_MARKER, (marker) => ' '.repeat(marker.length))
  const quoteDepth = prefix.split('>').length - 1
  const lines = body
    .split('\n')
    .map((line, index) =>
      index === 0 ? line.replace(/^[ \t]+/, '') : stripContainer(line, quoteDepth)
    )
  while (lines.length > 0 && lines[0]!.trim() === '') lines.shift()
  while (lines.length > 0 && lines.at(-1)!.trim() === '') lines.pop()
  return { text: ['$$', ...lines, '$$'].join(`\n${continuation}`), end, kind: 'math' }
}

function prose(text: string, end: number): Token {
  return { text, end, kind: 'prose' }
}

/** Words with no TeX in them: a sentence, not a formula. */
function readsAsProse(body: string): boolean {
  return !TEX_SYNTAX.test(body) && STANDALONE_WORD.test(body)
}

/** Prose between two delimiters that a sentence mentions, as in `use $$ for display and $$`. */
function isSpacedProse(body: string): boolean {
  return /^\s/.test(body) && /\s$/.test(body) && readsAsProse(body)
}

function readParenthesisMath(
  source: string,
  index: number,
  to: number,
  tables: readonly Range[]
): Token {
  const closer = findCloser(source, index + 2, to, String.raw`\)`)
  if (closer === -1) return prose(String.raw`\(`, index + 2)
  const body = source.slice(index + 2, closer)
  if (body.trim() === '' || isSpacedProse(body)) return prose(String.raw`\(`, index + 2)
  return inlineMath(source, index, body, closer + 2, tables)
}

function readBracketMath(
  source: string,
  index: number,
  to: number,
  tables: readonly Range[]
): Token {
  const literal = prose(String.raw`\[`, index + 2)
  const closer = findCloser(source, index + 2, to, String.raw`\]`)
  if (closer === -1) return literal
  const end = closer + 2
  if (source[end] === '(') return literal
  const body = source.slice(index + 2, closer)
  if (body.trim() === '') return literal
  if (opensLine(source, index) && closesLine(source, end)) {
    return displayMath(source, index, body, end)
  }
  return TEX_SYNTAX.test(body) ? inlineMath(source, index, body, end, tables) : literal
}

function readDoubleDollarMath(
  source: string,
  index: number,
  to: number,
  tables: readonly Range[]
): Token {
  const literal = prose(String.raw`\$\$`, index + 2)
  const closer = findDoubleDollarCloser(source, index + 2, to)
  if (closer === -1) return literal
  const body = source.slice(index + 2, closer)
  if (body.trim() === '') return literal
  const end = closer + 2
  if (opensLine(source, index) && closesLine(source, end)) {
    return displayMath(source, index, body, end)
  }
  return isSpacedProse(body) ? literal : inlineMath(source, index, body, end, tables)
}

function readSingleDollarMath(
  source: string,
  index: number,
  to: number,
  tables: readonly Range[]
): Token {
  const bareDollar: Token = { text: '$', end: index + 1, kind: 'bare-dollar' }
  const before = source[index - 1] ?? ''
  const after = source[index + 1] ?? ''
  if (
    WORD_OR_DOLLAR_BEFORE.test(before) ||
    after === '' ||
    WHITESPACE.test(after) ||
    PUNCTUATION_AFTER_OPENER.test(after)
  ) {
    return bareDollar
  }
  const closer = findSingleDollarCloser(source, index + 1, to)
  if (closer === -1) return bareDollar
  const body = source.slice(index + 1, closer)
  // `$100 (in US$)` is two amounts around some words, not a formula starting with 100.
  if (/^\d/.test(body) && readsAsProse(body)) return bareDollar
  return inlineMath(source, index, body, closer + 1, tables)
}

function readToken(source: string, index: number, to: number, tables: readonly Range[]): Token {
  const char = source[index]
  if (char === '\\') {
    const next = source[index + 1]
    if (index + 1 < to && next === '(') return readParenthesisMath(source, index, to, tables)
    if (index + 1 < to && next === '[') return readBracketMath(source, index, to, tables)
    const end = Math.min(index + 2, to)
    return prose(source.slice(index, end), end)
  }
  if (char === '$') {
    const run = dollarRunLength(source, index, to)
    if (run === 1) return readSingleDollarMath(source, index, to, tables)
    if (run === 2) return readDoubleDollarMath(source, index, to, tables)
    return prose(String.raw`\$`.repeat(run), index + run)
  }
  const special = source.slice(index, to).search(/[\\$]/)
  const end = special === -1 ? to : index + special
  return prose(source.slice(index, end), end)
}

/** Math and prose for the text between two protected ranges. */
function normalizeText(source: string, from: number, to: number, tables: readonly Range[]): string {
  const output: string[] = []
  let pending = ''
  let previous: Token['kind'] | null = null
  const flush = (): void => {
    if (pending) output.push(preprocessChatMarkdown(pending))
    pending = ''
  }
  let index = from
  while (index < to) {
    const token = readToken(source, index, to, tables)
    if (token.kind === 'math') {
      // A bare `$` beside the math's own `$$` would make a longer run and break the delimiter.
      if (previous === 'bare-dollar') pending = `${pending.slice(0, -1)}\\$`
      flush()
      output.push(token.text)
    } else {
      pending += previous === 'math' && token.kind === 'bare-dollar' ? '\\$' : token.text
    }
    previous = token.kind
    index = token.end
  }
  flush()
  return output.join('')
}

export function normalizeMarkdown(source: string): string {
  const output: string[] = []
  let cursor = 0
  const ranges = documentRangesOf(source)
  for (const [start, end] of ranges.protected) {
    if (start > cursor) output.push(normalizeText(source, cursor, start, ranges.tables))
    output.push(source.slice(Math.max(start, cursor), end))
    cursor = Math.max(cursor, end)
  }
  if (cursor < source.length) {
    output.push(normalizeText(source, cursor, source.length, ranges.tables))
  }
  return output.join('')
}
