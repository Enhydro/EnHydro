// The words Scribe shows that more than one surface needs, in one place, so the phone, the desktop
// and the browser say the same thing. Brand voice: short, plain, no exclamation marks, no em dashes.
// Page-only lines (the browser badge, site switches) stay with their surface.
import type { IssueCategory } from './engine/types'
import type { Learned, WritingErrorCode } from './api'
import { LAYOUT_LABELS, SAME_TONE_LABEL, TONE_LABELS, WORDING_LABELS } from './engine/types'

export const CATEGORY_LABELS: Readonly<Record<IssueCategory, string>> = {
  spelling: 'Spelling',
  grammar: 'Grammar',
  punctuation: 'Punctuation',
  'word-choice': 'Word choice',
  clarity: 'Clarity',
  style: 'Style',
  tone: 'Tone'
}

/** What a rewrite or check that failed says, per error code. Each line names the next step. */
export const ERROR_COPY: Readonly<Record<WritingErrorCode, string>> = {
  'not-running': "Off Grid AI isn't running.",
  unpaired: 'Pair this device with Off Grid AI first.',
  'not-pro': 'Writing help needs Off Grid AI Pro.',
  'no-model': 'Rewrites need a model. Load one in Off Grid AI.',
  busy: 'Off Grid AI is busy. Try again in a moment.',
  'bad-request': 'That did not work. Try again.',
  internal: 'That did not work. Try again.'
}

export const SCRIBE_COPY = {
  /** Inside Off Grid itself, where "load one in Off Grid" would point at the screen you are on. */
  needsModel: 'Rewrites need a model.',
  grammarDownloading: 'Grammar checks start after the download.',
  wrong: 'Wrong',
  addWord: 'Add to dictionary',
  ignore: 'Ignore',
  reviewAll: 'Review all',
  fixAll: (count: number) => `Fix ${count}`,
  fixed: (count: number) => `${count} fixed`,
  rewrite: 'Rewrite',
  rewriting: 'Rewriting',
  anotherVersion: 'Another version',
  replace: 'Replace',
  copy: 'Copy',
  noFix: 'No one-tap fix',
  nothingToChange: 'Nothing to change',
  issues: (count: number) => (count === 0 ? 'No writing issues' : `${count} writing ${count === 1 ? 'issue' : 'issues'}`)
} as const

/** The card's line for what "Wrong" taught: a word, a kind of fix, or only noted. */
export function learnedLine(learned: Learned | null): string {
  if (learned?.kind === 'term') return `Won't flag "${learned.term}" again`
  if (learned?.kind === 'rule-muted') return "Won't show this kind of fix again"
  return 'Noted'
}

// The text Scribe shows from this package's data. Apps render it as JSX text, so their translation
// collect pass reads this list: `offgrid-i18n collect ... --keys @offgrid/writing`. Counted lines are
// listed with a number: the key rule turns it into a placeholder ("Fix {0}").
export const I18N_KEYS: string[] = [
  ...new Set([
    ...Object.values(CATEGORY_LABELS),
    ...Object.values(ERROR_COPY),
    ...Object.values(SCRIBE_COPY).flatMap((line) =>
      typeof line === 'string' ? [line] : [line(0), line(1), line(2)]
    ),
    learnedLine({ kind: 'rule-muted', ruleId: '' }),
    learnedLine(null),
    ...Object.values(TONE_LABELS),
    ...Object.values(WORDING_LABELS),
    ...Object.values(LAYOUT_LABELS),
    SAME_TONE_LABEL
  ])
]
