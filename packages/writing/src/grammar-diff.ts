// A corrected sentence back into fixes. The T5 corrector returns the whole sentence; each run of
// changed words becomes one Issue over the original words, with the corrected words as its
// replacement. A correction that changes too much has rewritten the meaning: it is dropped.
// Pure: no model, no IO. Any corrector that returns whole sentences (desktop T5 today) uses it.

import type { Issue, IssueCategory } from './engine/types'

export interface WordSpan {
  text: string
  start: number
  end: number
}

const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]/gu
const PUNCT = /^[^\p{L}\p{N}]+$/u
/** More than this share of words changed: the model rewrote, it did not correct. */
const MAX_CHANGED = 0.4

export function wordSpans(text: string, offset = 0): WordSpan[] {
  return [...text.matchAll(WORD)].map((m) => ({
    text: m[0],
    start: offset + m.index,
    end: offset + m.index + m[0].length
  }))
}

/** Words joined as written: no space before punctuation or after an opening bracket or quote. */
export function joinWords(words: string[]): string {
  let out = ''
  for (const w of words) {
    if (!out || /^[.,;:!?%)\]}’”]/.test(w) || /[([{‘“]$/.test(out)) out += w
    else out += ` ${w}`
  }
  return out
}

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j]!
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = cur
    }
  }
  return row[b.length]!
}

function categoryOf(from: string[], to: string[]): IssueCategory {
  if ([...from, ...to].every((w) => PUNCT.test(w))) return 'punctuation'
  if (from.length === 1 && to.length === 1) {
    const [a, b] = [from[0]!.toLowerCase(), to[0]!.toLowerCase()]
    if (a !== b && editDistance(a, b) <= 2 && !PUNCT.test(a)) return 'spelling'
  }
  return 'grammar'
}

/** Fixes from `original` (its words, with offsets) to `corrected` (the model's sentence). */
export function diffToIssues(original: WordSpan[], corrected: string): Issue[] {
  const to = wordSpans(corrected).map((w) => w.text)
  const from = original.map((w) => w.text)
  const n = from.length
  const m = to.length
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i]![j] =
        from[i] === to[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!)
  if (n === 0 || (n - dp[0]![0]!) / n > MAX_CHANGED) return []

  const issues: Issue[] = []
  let i = 0
  let j = 0
  while (i < n || j < m) {
    if (i < n && j < m && from[i] === to[j]) {
      i++
      j++
      continue
    }
    const i0 = i
    const j0 = j
    while ((i < n || j < m) && !(i < n && j < m && from[i] === to[j])) {
      if (i < n && (j >= m || dp[i + 1]![j]! >= dp[i]![j + 1]!)) i++
      else j++
    }
    const removed = from.slice(i0, i)
    const added = to.slice(j0, j)
    // An insertion attaches to the word before it, so there is a span to underline.
    const anchor = removed.length ? null : (original[i0 - 1] ?? original[i0])
    const span: [number, number] = removed.length
      ? [original[i0]!.start, original[i - 1]!.end]
      : [anchor!.start, anchor!.end]
    const replacement = removed.length
      ? joinWords(added)
      : anchor === original[i0 - 1]
        ? joinWords([anchor!.text, ...added])
        : joinWords([...added, anchor!.text])
    const category = categoryOf(removed.length ? removed : [], added)
    issues.push({
      span,
      category,
      severity: category === 'spelling' || category === 'grammar' ? 'error' : 'warning',
      message:
        removed.length === 0
          ? `Add "${joinWords(added)}".`
          : added.length === 0
            ? `Remove "${joinWords(removed)}".`
            : `"${joinWords(removed)}" may be incorrect.`,
      replacements: [replacement],
      source: 'model'
    })
  }
  return issues
}
