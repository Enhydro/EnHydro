// Showing and applying issues in a text box, one rule for every surface: which group a card shows,
// which issue the caret is on, the key an Ignore is remembered by (synced between devices, so it is
// the same everywhere), and fixing one or all. Pure; works on the engine's Issue.
import type { Issue, IssueCategory } from './engine/types'
import { MODE_CATEGORIES } from './engine/types'

/** The four groups a card and the review show: spelling, grammar and punctuation are correctness. */
export type IssueGroup = 'correctness' | 'clarity' | 'style' | 'tone'

export const ISSUE_GROUP: Readonly<Record<IssueCategory, IssueGroup>> = {
  spelling: 'correctness',
  grammar: 'correctness',
  punctuation: 'correctness',
  clarity: 'clarity',
  style: 'style',
  'word-choice': 'style',
  tone: 'tone'
}

export const issueGroup = (category: IssueCategory): IssueGroup => ISSUE_GROUP[category]

/** Live underlines show correctness only; clarity, style and tone wait for the review. */
export const isLive = (issue: Issue): boolean => MODE_CATEGORIES.live.has(issue.category)

/** The issue under or touching the caret. */
export function issueAt(issues: readonly Issue[], caret: number): Issue | null {
  return issues.find((i) => i.span[0] <= caret && caret <= i.span[1]) ?? null
}

/**
 * The key an Ignore is remembered by: the rule and the flagged words, not the offsets, so it
 * survives edits elsewhere. Synced between devices, so every surface must build it this way.
 */
export function ignoreKey(text: string, issue: Issue): string {
  return `${issue.ruleId ?? issue.category}:${text.slice(issue.span[0], issue.span[1]).toLowerCase()}`
}

/** Valid against this text: inside it, non-empty, and still covering what it flagged. */
export function stillValid(text: string, issue: Issue, flagged?: string): boolean {
  const [start, end] = issue.span
  if (start < 0 || end > text.length || end <= start) return false
  return flagged === undefined || text.slice(start, end) === flagged
}

/**
 * Move the remaining issues past an edit at [start, end) that inserted `inserted` characters.
 * Issues the edit touched are dropped; the next check finds them again if they still apply.
 */
export function shiftIssues(
  issues: readonly Issue[],
  edit: { readonly start: number; readonly end: number; readonly inserted: number }
): Issue[] {
  const delta = edit.inserted - (edit.end - edit.start)
  const out: Issue[] = []
  for (const issue of issues) {
    if (issue.span[1] <= edit.start) out.push(issue)
    else if (issue.span[0] >= edit.end) out.push({ ...issue, span: [issue.span[0] + delta, issue.span[1] + delta] })
  }
  return out
}

/**
 * The issues "Fix all" applies, right to left so earlier offsets stay true: only those with a
 * fix, and of two that overlap, the one further on is kept (its fix lands first).
 */
export function fixAllOrder(issues: readonly Issue[]): Issue[] {
  const out: Issue[] = []
  let floor = Infinity
  for (const issue of [...issues].filter((i) => i.replacements.length > 0).sort((a, b) => b.span[0] - a.span[0])) {
    if (issue.span[1] > floor) continue
    out.push(issue)
    floor = issue.span[0]
  }
  return out
}

/** Apply every issue's first fix ("Fix all"). `fixed` is how many, for the "N fixed" line. */
export function fixAll(text: string, issues: readonly Issue[]): { text: string; fixed: number } {
  let next = text
  const order = fixAllOrder(issues)
  for (const issue of order) next = next.slice(0, issue.span[0]) + (issue.replacements[0] as string) + next.slice(issue.span[1])
  return { text: next, fixed: order.length }
}

/**
 * Fixes sure enough to apply without asking (dictation does): one replacement, an error, spelling
 * or punctuation. Applied right to left so offsets hold.
 */
export function applySureFixes(text: string, issues: readonly Issue[]): string {
  const sure = issues.filter(
    (i) => i.severity === 'error' && i.replacements.length === 1 && (i.category === 'spelling' || i.category === 'punctuation')
  )
  return fixAll(text, sure).text
}
