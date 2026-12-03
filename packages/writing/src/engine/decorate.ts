// Pure helper: split text into contiguous segments, each tagged with the issue it
// belongs to (or none). The renderer uses this to paint underlines in a mirror layer
// over a textarea. Kept in the engine (pure, unit-tested) so the UI holds no logic.
import type { Issue } from './types'

export interface Segment {
  text: string
  start: number
  end: number
  issue?: Issue
}

/**
 * Given text and a set of NON-OVERLAPPING issues (run mergeIssues first), return the
 * text broken into segments in order. Segments with an `issue` are the underlined runs.
 * Guarantees the concatenation of all segment texts equals the input exactly.
 */
export function toSegments(text: string, issues: Issue[]): Segment[] {
  const sorted = [...issues]
    .filter((i) => i.span[0] >= 0 && i.span[1] <= text.length && i.span[1] > i.span[0])
    .sort((a, b) => a.span[0] - b.span[0])

  const out: Segment[] = []
  let cursor = 0
  for (const issue of sorted) {
    const [s, e] = issue.span
    if (s < cursor) continue // defensive: skip an overlap that slipped through
    if (s > cursor) out.push({ text: text.slice(cursor, s), start: cursor, end: s })
    out.push({ text: text.slice(s, e), start: s, end: e, issue })
    cursor = e
  }
  if (cursor < text.length) out.push({ text: text.slice(cursor), start: cursor, end: text.length })
  return out
}

/** Remove an issue's span cleanly (for filler/redundant words with no replacement): delete the
 *  span plus ONE adjacent space so no double-space or leading space is left behind. Returns the
 *  new string + caret. Pure + tested. */
export function removeSpan(text: string, issue: Issue): { text: string; caret: number } {
  let [s, e] = issue.span
  // Prefer eating the trailing space; else a leading one.
  if (text[e] === ' ') e += 1
  else if (s > 0 && text[s - 1] === ' ') s -= 1
  return { text: text.slice(0, s) + text.slice(e), caret: s }
}

/** Apply a single replacement to text, returning the new string and new caret offset. */
export function applyReplacement(
  text: string,
  issue: Issue,
  replacement: string
): {
  text: string
  caret: number
} {
  const [s, e] = issue.span
  return { text: text.slice(0, s) + replacement + text.slice(e), caret: s + replacement.length }
}

/** Replace an arbitrary [start, end) range with text; returns new string + caret. */
export function replaceRange(
  text: string,
  start: number,
  end: number,
  replacement: string
): { text: string; caret: number } {
  const s = Math.max(0, Math.min(start, text.length))
  const e = Math.max(s, Math.min(end, text.length))
  return { text: text.slice(0, s) + replacement + text.slice(e), caret: s + replacement.length }
}
