// What a one-tap rewrite takes from a text box: the block around the caret or a selection, whether
// it is worth a rewrite, and the text around it for context. One rule for every surface (desktop,
// the browser extension, the phones), read as Markdown blocks so a list goes whole, with its items
// and labels, and keeps its shape. Pure.
import { markdownBlocks } from './markdown'

/** A span of the text and its words. */
export interface RewriteSpan {
  readonly start: number
  readonly end: number
  readonly text: string
}

/** A block worth one tap: two or more sentences, or a long single one. */
export const MIN_SENTENCES = 2
export const MIN_WORDS = 25
/** How much text on each side goes along as context. */
export const CONTEXT_CHARS = 600

const SENTENCE_END = /[.!?…]["'”’)\]]*(?=\s|$)/g

export function sentenceCount(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  const ends = [...trimmed.matchAll(SENTENCE_END)]
  const last = ends.at(-1)
  const tail = last ? trimmed.slice((last.index ?? 0) + last[0].length).trim() : trimmed
  return ends.length + (tail ? 1 : 0)
}

export const wordCount = (text: string): number => text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu)?.length ?? 0

/** Is this worth a rewrite? Two or more sentences, or a long single one. */
export const worthImproving = (text: string): boolean =>
  sentenceCount(text) >= MIN_SENTENCES || wordCount(text) >= MIN_WORDS

/** [start, end) of the line around `caret` (a chat box or an email puts one paragraph per line). */
export function lineAt(text: string, caret: number): [number, number] {
  const at = Math.max(0, Math.min(caret, text.length))
  const start = text.lastIndexOf('\n', at - 1) + 1
  const next = text.indexOf('\n', at)
  return [start, next < 0 ? text.length : next]
}

/** Blocks a rewrite may take: prose, lists, quotes, headings. Never code or tables. */
const REWRITABLE = new Set(['paragraph', 'list', 'quote', 'heading'])
/** Blocks that go whole, so their shape goes with them. */
const WHOLE = new Set(['list', 'quote'])

/**
 * [start, end) of what to rewrite around `caret`: a whole list or quote; in prose, the line. Null
 * in code, a table or between blocks. A caret in the spaces just typed after the last word is
 * still in the block.
 */
export function blockAt(text: string, caret: number): [number, number] | null {
  for (const block of markdownBlocks(text)) {
    const end = block.start + block.raw.replace(/\s+$/, '').length
    const spaces = /^[ \t]*/.exec(text.slice(end))?.[0].length ?? 0
    if (caret < block.start || caret > end + spaces) continue
    if (!REWRITABLE.has(block.kind)) return null
    if (WHOLE.has(block.kind)) return [block.start, end]
    const [lineStart, lineEnd] = lineAt(text, caret)
    return [Math.max(lineStart, block.start), Math.min(lineEnd, end)]
  }
  return null
}

/**
 * [start, end) of what to rewrite for a selection: every block it touches, whole, by the same rule
 * as the caret. Spaces and blank lines at either end are left out, so a drag down to the start of
 * the next paragraph ends before it and Replace never joins two paragraphs.
 */
export function selectionAt(text: string, start: number, end: number): [number, number] {
  let from = Math.min(start, end)
  let to = Math.max(start, end)
  while (from < to && /\s/.test(text[from] ?? '')) from++
  while (to > from && /\s/.test(text[to - 1] ?? '')) to--
  const first = blockAt(text, from)
  // The last selected character, not the caret after it.
  const last = blockAt(text, Math.max(from, to - 1))
  return [first ? first[0] : from, last ? last[1] : to]
}

/** The block around the caret, without its outer spaces, when it is worth a rewrite. */
export function paragraphAt(text: string, caret: number): RewriteSpan | null {
  if (caret < 0 || caret > text.length) return null
  const span = blockAt(text, caret)
  if (!span) return null
  const raw = text.slice(span[0], span[1])
  const lead = raw.length - raw.trimStart().length
  const body = raw.trim()
  if (!worthImproving(body)) return null
  return { start: span[0] + lead, end: span[0] + lead + body.length, text: body }
}

/** The text on each side of a span, so a rewrite keeps to what comes before and after. Send it as `context`. */
export function contextAround(text: string, p: { start: number; end: number }): string {
  const before = text.slice(Math.max(0, p.start - CONTEXT_CHARS), p.start)
  const after = text.slice(p.end, p.end + CONTEXT_CHARS)
  return `${before}[…]${after}`.trim()
}

/** The text ends a sentence (a closing quote or bracket may follow): time to ask the model. */
export const finishedSentence = (text: string): boolean => /[.!?…]["'”’)\]]*\s*$/.test(text)
