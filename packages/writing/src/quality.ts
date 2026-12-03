// The quality gate: how good the checker is, as numbers CI can hold the line on.
//   - Grammar F0.5 on BEA-2019 dev and CoNLL-2014 (M2 files: tokenised sentences + gold edits).
//   - False flags on clean text: issues per 1,000 words on writing we know is correct.
// The scorer is pure; the CI script reads the corpora from disk and fails the build when a number
// gets worse than the stored baseline. The corpora are not bundled (licences differ).
import type { Issue } from './engine/types'

/** One gold or predicted edit, on token offsets of a whitespace-tokenised sentence. */
export interface Edit {
  start: number
  end: number
  correction: string
}

export interface M2Sentence {
  /** Original tokens. */
  tokens: string[]
  /** Gold edits per annotator. A prediction is scored against the annotator it matches best. */
  annotators: Edit[][]
}

/** Parse an M2 file (`S` lines, then `A start end|||type|||correction|||...|||annotator`). */
export function parseM2(text: string): M2Sentence[] {
  const out: M2Sentence[] = []
  for (const block of text.split(/\r?\n\s*\r?\n/)) {
    const lines = block.split(/\r?\n/).filter(Boolean)
    const s = lines.find((l) => l.startsWith('S '))
    if (!s) continue
    const tokens = s.slice(2).split(' ')
    const byAnnotator = new Map<number, Edit[]>()
    for (const l of lines) {
      if (!l.startsWith('A ')) continue
      const parts = l.slice(2).split('|||')
      const [start, end] = (parts[0] ?? '').split(' ').map(Number)
      const type = parts[1] ?? ''
      const annotator = Number(parts[5] ?? 0)
      const list = byAnnotator.get(annotator) ?? []
      byAnnotator.set(annotator, list)
      if (type === 'noop' || start === -1) continue
      list.push({ start: start as number, end: end as number, correction: parts[2] ?? '' })
    }
    out.push({ tokens, annotators: byAnnotator.size ? [...byAnnotator.values()] : [[]] })
  }
  return out
}

/**
 * Turn issues on `tokens.join(' ')` into token-level edits (first replacement only; advisory
 * issues without a replacement are not edits).
 */
export function issuesToEdits(tokens: string[], issues: Issue[]): Edit[] {
  const starts: number[] = []
  let pos = 0
  for (const t of tokens) {
    starts.push(pos)
    pos += t.length + 1
  }
  const tokenAt = (offset: number, end: boolean): number => {
    for (let i = 0; i < tokens.length; i++) {
      const s = starts[i] as number
      const e = s + (tokens[i] as string).length
      if (!end && offset < e) return i
      if (end && offset <= e) return i + 1
    }
    return tokens.length
  }
  const edits: Edit[] = []
  for (const i of issues) {
    const r = i.replacements[0]
    if (r === undefined) continue
    const start = tokenAt(i.span[0], false)
    const end = Math.max(start, tokenAt(i.span[1], true))
    // Re-tokenise the corrected span so it compares with M2's tokenised corrections.
    const text = tokens.join(' ')
    const sliceStart = starts[start] ?? text.length
    const sliceEnd = end > start ? (starts[end - 1] as number) + (tokens[end - 1] as string).length : sliceStart
    const before = text.slice(sliceStart, Math.max(sliceStart, i.span[0]))
    const after = text.slice(Math.min(i.span[1], sliceEnd), sliceEnd)
    const correction = `${before}${r}${after}`.replace(/\s+/g, ' ').trim()
    edits.push({ start, end, correction })
  }
  return edits
}

export interface Counts {
  tp: number
  fp: number
  fn: number
}

const key = (e: Edit): string => `${e.start}:${e.end}:${e.correction}`

/** Score one sentence: the annotator that gives the best F0.5 wins (as in the M2 scorer). */
export function scoreSentence(predicted: Edit[], gold: M2Sentence): Counts {
  let best: Counts | null = null
  let bestF = -1
  for (const ann of gold.annotators) {
    const g = new Set(ann.map(key))
    const p = new Set(predicted.map(key))
    let tp = 0
    for (const k of p) if (g.has(k)) tp++
    const c = { tp, fp: p.size - tp, fn: g.size - tp }
    const f = fBeta(c)
    if (f > bestF || (f === bestF && best && c.tp > best.tp)) {
      best = c
      bestF = f
    }
  }
  return best ?? { tp: 0, fp: predicted.length, fn: 0 }
}

export function fBeta(c: Counts, beta = 0.5): number {
  const p = c.tp + c.fp === 0 ? 1 : c.tp / (c.tp + c.fp)
  const r = c.tp + c.fn === 0 ? 1 : c.tp / (c.tp + c.fn)
  if (p + r === 0) return 0
  const b2 = beta * beta
  return ((1 + b2) * p * r) / (b2 * p + r)
}

export interface GrammarScore extends Counts {
  precision: number
  recall: number
  f05: number
  sentences: number
}

/** Corpus-level F0.5 for a checker over M2 sentences. */
export async function scoreM2(
  sentences: M2Sentence[],
  check: (text: string) => Issue[] | Promise<Issue[]>
): Promise<GrammarScore> {
  const total: Counts = { tp: 0, fp: 0, fn: 0 }
  for (const s of sentences) {
    const issues = await check(s.tokens.join(' '))
    const c = scoreSentence(issuesToEdits(s.tokens, issues), s)
    total.tp += c.tp
    total.fp += c.fp
    total.fn += c.fn
  }
  return {
    ...total,
    precision: total.tp + total.fp === 0 ? 1 : total.tp / (total.tp + total.fp),
    recall: total.tp + total.fn === 0 ? 1 : total.tp / (total.tp + total.fn),
    f05: fBeta(total),
    sentences: sentences.length
  }
}

export interface FalseFlagScore {
  words: number
  flags: number
  /** Flags per 1,000 words. */
  per1k: number
  /** The flagged text, for the CI log. */
  samples: { text: string; message: string }[]
}

/** Every issue on clean text is a false flag. */
export async function scoreFalseFlags(
  documents: string[],
  check: (text: string) => Issue[] | Promise<Issue[]>
): Promise<FalseFlagScore> {
  let words = 0
  let flags = 0
  const samples: { text: string; message: string }[] = []
  for (const d of documents) {
    words += (d.match(/\p{L}+/gu) ?? []).length
    const issues = await check(d)
    flags += issues.length
    for (const i of issues) {
      if (samples.length < 50) samples.push({ text: d.slice(i.span[0], i.span[1]), message: i.message })
    }
  }
  return { words, flags, per1k: words === 0 ? 0 : (flags * 1000) / words, samples }
}

export interface QualityBaseline {
  bea2019DevF05?: number
  conll2014F05?: number
  falseFlagsPer1k?: number
}

/** The gate: a lower F0.5 or more false flags than the baseline fails. */
export function compareToBaseline(
  now: QualityBaseline,
  baseline: QualityBaseline,
  tolerance = 0.002
): { pass: boolean; failures: string[] } {
  const failures: string[] = []
  const lower = (k: 'bea2019DevF05' | 'conll2014F05'): void => {
    const a = now[k]
    const b = baseline[k]
    if (a !== undefined && b !== undefined && a < b - tolerance) failures.push(`${k} ${a.toFixed(4)} < ${b.toFixed(4)}`)
  }
  lower('bea2019DevF05')
  lower('conll2014F05')
  const ff = now.falseFlagsPer1k
  const fb = baseline.falseFlagsPer1k
  if (ff !== undefined && fb !== undefined && ff > fb + tolerance * 100) failures.push(`falseFlagsPer1k ${ff.toFixed(2)} > ${fb.toFixed(2)}`)
  return { pass: failures.length === 0, failures }
}
