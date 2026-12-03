// Review signals from the writing standard, beside the issues: how much the text talks to "you",
// and a model "So what?" pass that finds claims with no benefit for the reader.
import type { CompletionClient, Issue } from './engine/types'
import { STANDARD_LIMITS, WRITING_STANDARD } from './standard'
import { detectLanguage } from './language'
import { markdownBlocks } from './markdown'
import { scoreText } from './engine/score'

export interface YouWeRatio {
  /** you, your, yours, yourself, yourselves. */
  you: number
  /** we, us, our, ours, ourselves, I, me, my, mine, myself. */
  we: number
  /** you / we; null when there is no we/I (JSON has no Infinity). */
  ratio: number | null
  /** The standard's target: you at least twice we/I. */
  target: number
  meetsTarget: boolean
}

const YOU_RE = /\b(?:you|your|yours|yourself|yourselves)\b/gi
const WE_CI_RE = /\b(?:we|us|our|ours|ourselves|me|my|mine|myself)\b/gi

/**
 * The you:we count. Null when the text doesn't address a reader (no "you" at all, or under 40
 * words), where the ratio means nothing. "I" counts only as the capital pronoun.
 */
export function youWeRatio(text: string): YouWeRatio | null {
  if (detectLanguage(text) === null) return null
  const words = text.match(/\p{L}+/gu)?.length ?? 0
  const you = text.match(YOU_RE)?.length ?? 0
  if (you === 0 || words < 40) return null
  const capitalI = (text.match(/\bI\b/g) ?? []).length
  const we = (text.match(WE_CI_RE)?.length ?? 0) + capitalI
  const target = STANDARD_LIMITS.youToWe
  const ratio = we === 0 ? null : you / we
  return { you, we, ratio, target, meetsTarget: ratio === null || ratio >= target }
}

// ---- "So what?" ----------------------------------------------------------------------------------

export interface SoWhatFinding {
  /** Offsets of the claim in the text. */
  span: [number, number]
  /** The claim as written. */
  claim: string
  /** Why the reader may not see what they get, in one line. */
  why: string
  /**
   * The paragraph rewritten benefit first, using only facts in the text; null when a benefit
   * can't be stated without inventing one (then `why` says what to add).
   */
  rewrite: string | null
  /** The paragraph the rewrite replaces. */
  paragraphSpan: [number, number]
}

const SO_WHAT_SCHEMA = {
  type: 'object',
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          paragraph: { type: 'number' },
          claim: { type: 'string' },
          why: { type: 'string' },
          rewrite: { type: ['string', 'null'] }
        },
        required: ['paragraph', 'claim', 'why', 'rewrite']
      }
    }
  },
  required: ['findings']
} as const

const SO_WHAT_TASK =
  'Task: a "So what?" review. For each numbered paragraph, find claims or features that do not ' +
  'say what the reader gets. For each, ask "so what does the reader get?" up to three times. ' +
  'Return the claim quoted exactly as written, one short line on why it misses the reader, and the ' +
  'paragraph rewritten benefit first. The rewrite may use only facts already in the text; when the ' +
  'benefit would need a fact the text lacks, set rewrite to null and say in "why" what to add ' +
  '(for example "add how much time this saves"). Skip paragraphs that already lead with the benefit. ' +
  'Return at most one finding per paragraph.'

export interface ParagraphRef {
  index: number
  text: string
  start: number
  end: number
}

/**
 * Prose paragraphs with offsets. Read as Markdown blocks, so a list is a list even with no blank line
 * before it ("What we do:" then "- item"); headings, lists, code, quotes and tables are left out.
 */
export function proseParagraphs(text: string): ParagraphRef[] {
  const out: ParagraphRef[] = []
  let index = 0
  for (const b of markdownBlocks(text)) {
    if (b.kind !== 'paragraph') continue
    if ((b.raw.match(/\p{L}+/gu)?.length ?? 0) < 8) continue
    out.push({ index: ++index, text: b.raw, start: b.start, end: b.start + b.raw.length })
  }
  return out
}

/** The model prompt: the standard (cached prefix), the task, then the numbered paragraphs. */
export function buildSoWhatPrompt(paragraphs: ParagraphRef[]): { prompt: string; schema: object } {
  const body = paragraphs.map((p) => `[${p.index}]\n${p.text}`).join('\n\n')
  return { prompt: `${WRITING_STANDARD}\n\n${SO_WHAT_TASK}\n\nParagraphs:\n${body}`, schema: SO_WHAT_SCHEMA }
}

/**
 * Turn the model's answer into findings with offsets. A claim that isn't quoted exactly from its
 * paragraph is dropped: an offset the model made up would underline the wrong words.
 */
export function parseSoWhat(
  answer: { findings?: { paragraph?: unknown; claim?: unknown; why?: unknown; rewrite?: unknown }[] },
  paragraphs: ParagraphRef[]
): SoWhatFinding[] {
  const out: SoWhatFinding[] = []
  const seen = new Set<number>()
  for (const f of answer.findings ?? []) {
    const p = paragraphs.find((x) => x.index === f.paragraph)
    if (!p || seen.has(p.index) || typeof f.claim !== 'string' || typeof f.why !== 'string') continue
    const claim = f.claim.trim()
    const at = claim ? p.text.indexOf(claim) : -1
    if (at < 0) continue
    const rewrite = typeof f.rewrite === 'string' && f.rewrite.trim() && f.rewrite.trim() !== p.text.trim() ? f.rewrite.trim() : null
    seen.add(p.index)
    out.push({
      span: [p.start + at, p.start + at + claim.length],
      claim,
      why: f.why.trim(),
      rewrite,
      paragraphSpan: [p.start, p.end]
    })
  }
  return out
}

/** Run the "So what?" pass. Empty when the text isn't English, has no prose, or the model fails. */
export async function soWhatReview(text: string, client: CompletionClient): Promise<SoWhatFinding[]> {
  if (detectLanguage(text) === null) return []
  const paragraphs = proseParagraphs(text)
  if (paragraphs.length === 0) return []
  const { prompt, schema } = buildSoWhatPrompt(paragraphs)
  try {
    const answer = await client.json<{ findings?: [] }>(prompt, schema, { maxTokens: 300 * paragraphs.length + 200 })
    return parseSoWhat(answer, paragraphs)
  } catch {
    return []
  }
}

// ---- Wall of text ---------------------------------------------------------------------------------

export interface WallOfTextFinding {
  /** The paragraph. */
  span: [number, number]
  /** Over ~90 words, or 3+ list-like items written inline. */
  reason: 'long-paragraph' | 'inline-list'
  words: number
  /** For 'inline-list': how many items. */
  items?: number
  /** The one-tap fix: lay it out (`layout: 'lay-out'`; 'structure' is its request name). */
  suggest: 'structure'
}

export const WALL_OF_TEXT_WORDS = 90

// 3+ short items in a row: "a, b and c", "a, b, c, or d", or after a colon "x: a, b, c".
// Each item is at most 5 words, so commas between clauses don't count.
const ITEM = '[^,.;:!?\\n]{1,40}'
const INLINE_LIST_RE = new RegExp(
  `(?:^|[:;]\\s*|\\b(?:including|like|such as)\\s+)((?:${ITEM},\\s+)+${ITEM}?\\s+(?:and|or)\\s+${ITEM}|(?:${ITEM},\\s+){2,}${ITEM})`,
  'gi'
)

// A part that opens on one of these continues a clause ("We ship in production, with governance and
// data protection built in"); it is not a list item.
const CLAUSE_START =
  /^(?:with|without|in|on|at|by|for|from|to|of|into|onto|over|under|after|before|then|so|but|because|which|that|who|where|when|while|as|if|though|although|unless|until)\b/i

function inlineListItems(sentence: string): number {
  let best = 0
  for (const m of sentence.matchAll(INLINE_LIST_RE)) {
    const items = (m[1] as string).split(/,\s+(?:and\s+|or\s+)?|\s+(?:and|or)\s+/).map((x) => x.trim()).filter(Boolean)
    // Real list items are short and parallel; long clauses joined by commas are prose.
    if (items.length < 3 || !items.every((x) => x.split(/\s+/).length <= 5)) continue
    if (items.slice(1).some((x) => CLAUSE_START.test(x))) continue
    best = Math.max(best, items.length)
  }
  return best
}

/**
 * Paragraphs that read as a wall of text. Prose paragraphs only; lists, code and tables are skipped.
 * A paragraph the writer already broke into lines (one item or point per line) is judged line by
 * line: it is laid out, so only a line that is itself a wall is flagged.
 */
export function wallOfText(text: string): WallOfTextFinding[] {
  if (detectLanguage(text) === null) return []
  const out: WallOfTextFinding[] = []
  for (const p of proseParagraphs(text)) {
    let at = p.start
    const lines = p.text.split('\n')
    const parts = lines.length >= 3 ? lines.map((l) => ({ text: l, start: (at += l.length + 1) - l.length - 1 })) : [{ text: p.text, start: p.start }]
    for (const part of parts) {
      const span: [number, number] = [part.start, part.start + part.text.length]
      const words = part.text.match(/\p{L}+/gu)?.length ?? 0
      if (words > WALL_OF_TEXT_WORDS) {
        out.push({ span, reason: 'long-paragraph', words, suggest: 'structure' })
        continue
      }
      const items = Math.max(0, ...part.text.split(/(?<=[.!?])\s+/).map(inlineListItems))
      if (items >= 3) out.push({ span, reason: 'inline-list', words, items, suggest: 'structure' })
    }
  }
  return out
}

export interface ReviewSignals {
  /** Null when the text doesn't address a reader. */
  youWe: YouWeRatio | null
  /** Paragraphs to offer the Structure rewrite for. Empty when none. */
  wallOfText: WallOfTextFinding[]
  /** Present only when the "So what?" pass ran (on request, with a model loaded). */
  soWhat?: SoWhatFinding[]
}

/**
 * True when a review found nothing: no issue and no signal (no wall of text, no "So what?" finding,
 * "you" at target or not measured). The one test for "Looks good": a surface never shows it, or a
 * score of 100, beside an issue or a signal.
 */
export function isCleanReview(review: { issues: readonly Issue[]; signals: ReviewSignals }): boolean {
  const { issues, signals } = review
  return (
    issues.length === 0 &&
    signals.wallOfText.length === 0 &&
    (signals.soWhat?.length ?? 0) === 0 &&
    (signals.youWe?.meetsTarget ?? true)
  )
}

/**
 * The review score: the issues (scoreText), with each signal weighed as a suggestion. 100 only for a
 * clean review, so the number, the list and "Looks good" tell one story.
 */
export function scoreReview(text: string, issues: readonly Issue[], signals: ReviewSignals): number {
  const signalCount =
    signals.wallOfText.length + (signals.soWhat?.length ?? 0) + (signals.youWe && !signals.youWe.meetsTarget ? 1 : 0)
  const asIssues: Issue[] = Array.from({ length: signalCount }, () => ({
    span: [0, 0],
    category: 'clarity',
    severity: 'suggestion',
    message: '',
    replacements: [],
    source: 'rules'
  }))
  const score = scoreText(text, [...issues, ...asIssues])
  return isCleanReview({ issues, signals }) ? score : Math.min(99, score)
}

/**
 * Does the text need laying out? A wall of text (see wallOfText) or a prose paragraph of more than 4
 * sentences. A text that is already laid out (Ali's labelled list) needs no model call.
 */
export function needsLayout(text: string): boolean {
  if (wallOfText(text).length) return true
  return proseParagraphs(text).some((p) => p.text.split(/(?<=[.!?])\s+/).filter((x) => /\p{L}/u.test(x)).length > 4)
}

// ---- a review from the wire, and merged with the local check ----

const rec = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {})

function spanIn(raw: unknown, length: number): [number, number] | null {
  if (!Array.isArray(raw) || raw.length !== 2) return null
  const [s, e] = raw as [unknown, unknown]
  return Number.isInteger(s) && Number.isInteger(e) && (s as number) >= 0 && (e as number) > (s as number) && (e as number) <= length
    ? [s as number, e as number]
    : null
}

/**
 * The signals from a review reply, checked against the text they were found in: malformed or
 * out-of-range parts are dropped, and the you:we ratio is worked out again from the counts.
 */
export function parseReviewSignals(raw: unknown, length: number): ReviewSignals {
  const r = rec(raw)
  const yw = rec(r.youWe)
  let youWe: YouWeRatio | null = null
  if (typeof yw.you === 'number' && typeof yw.we === 'number') {
    const target = typeof yw.target === 'number' ? yw.target : STANDARD_LIMITS.youToWe
    const ratio = yw.we === 0 ? null : yw.you / yw.we
    youWe = { you: yw.you, we: yw.we, ratio, target, meetsTarget: ratio === null || ratio >= target }
  }
  const list = <T>(v: unknown, read: (x: unknown) => T | null): T[] =>
    Array.isArray(v) ? v.map(read).filter((x): x is T => x !== null) : []
  const wallOfText = list(r.wallOfText, (x): WallOfTextFinding | null => {
    const w = rec(x)
    const span = spanIn(w.span, length)
    if (!span || (w.reason !== 'long-paragraph' && w.reason !== 'inline-list') || typeof w.words !== 'number') return null
    return { span, reason: w.reason, words: w.words, ...(typeof w.items === 'number' ? { items: w.items } : {}), suggest: 'structure' }
  })
  const out: ReviewSignals = { youWe, wallOfText }
  if (Array.isArray(r.soWhat)) {
    out.soWhat = list(r.soWhat, (x): SoWhatFinding | null => {
      const f = rec(x)
      const span = spanIn(f.span, length)
      const paragraphSpan = spanIn(f.paragraphSpan, length) ?? span
      if (!span || !paragraphSpan || typeof f.claim !== 'string' || typeof f.why !== 'string') return null
      return { span, claim: f.claim, why: f.why, rewrite: typeof f.rewrite === 'string' && f.rewrite.trim() ? f.rewrite : null, paragraphSpan }
    })
  }
  return out
}

export const NO_SIGNALS: ReviewSignals = { youWe: null, wallOfText: [] }

export interface MergedReview {
  issues: Issue[]
  signals: ReviewSignals
  score: number
  clean: boolean
}

/**
 * The desktop's review with the local live check's issues added where the desktop has none at that
 * place (the desktop's issue wins a place it already marked), so a review never reads clean while
 * the page underlines a word. Score and `clean` come from the same rule as the review itself; the
 * score is also never above the desktop's own. `desktop` null: the desktop did not answer, and the
 * local check alone shows.
 */
export function mergeReview(
  desktop: { issues: readonly Issue[]; signals?: ReviewSignals; score?: number | null } | null,
  local: readonly Issue[],
  text: string
): MergedReview {
  const kept: Issue[] = []
  for (const issue of [...(desktop?.issues ?? []), ...local]) {
    if (!kept.some((k) => issue.span[0] < k.span[1] && k.span[0] < issue.span[1])) kept.push(issue)
  }
  kept.sort((a, b) => a.span[0] - b.span[0] || a.span[1] - b.span[1])
  const signals = desktop?.signals ?? NO_SIGNALS
  const ours = scoreReview(text, kept, signals)
  const score = typeof desktop?.score === 'number' ? Math.min(desktop.score, ours) : ours
  return { issues: kept, signals, score: Math.round(score), clean: isCleanReview({ issues: kept, signals }) }
}
