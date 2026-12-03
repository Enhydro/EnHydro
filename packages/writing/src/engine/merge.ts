// Merge issues from multiple sources into a clean, non-overlapping set. Highest
// priority wins an overlap so the user never sees two underlines fighting over the
// same words. Output is sorted by position for rendering.
import type { Issue } from './types'
import { SEVERITY_RANK } from './types'

function priority(i: Issue): number {
  // Errors first; rules beat llm on ties (rules are precise/local).
  return SEVERITY_RANK[i.severity] * 10 + (i.source === 'rules' ? 1 : 0)
}

function overlaps(a: Issue, b: Issue): boolean {
  return a.span[0] < b.span[1] && b.span[0] < a.span[1]
}

export function mergeIssues(issues: Issue[]): Issue[] {
  // Prefer higher priority, then the more specific (shorter) span.
  const ranked = [...issues].sort((a, b) => {
    const p = priority(b) - priority(a)
    if (p !== 0) return p
    return a.span[1] - a.span[0] - (b.span[1] - b.span[0])
  })

  const kept: Issue[] = []
  for (const cand of ranked) {
    if (kept.some((k) => overlaps(k, cand))) continue
    kept.push(cand)
  }
  return kept.sort((a, b) => a.span[0] - b.span[0] || a.span[1] - b.span[1])
}
