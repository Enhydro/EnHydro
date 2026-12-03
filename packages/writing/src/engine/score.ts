// A 0-100 writing score from the current issues. Pure + deterministic (same text +
// issues always scores the same), length-normalized so a long clean document isn't
// punished for a single typo. Errors weigh most, suggestions least.
import type { Issue } from './types'
import { SEVERITY_RANK } from './types'
import { tokenizeWords } from './segment'

// Same ordering as merge — errors weigh most, suggestions least.
const WEIGHT = SEVERITY_RANK

export function scoreText(text: string, issues: Issue[]): number {
  const words = tokenizeWords(text).length
  if (words === 0) return 100
  const penalty = issues.reduce((sum, i) => sum + WEIGHT[i.severity], 0)
  const raw = 100 - Math.round((penalty / Math.max(words, 12)) * 100)
  return Math.max(0, Math.min(100, raw))
}
