import type { Issue } from '../types'

export interface RuleContext {
  text: string
  /** True if the word is a known name/term (entity, custom dictionary) — never flag it. */
  isKnownTerm: (word: string) => boolean
}

export interface Rule {
  id: string
  /** Which check toggle gates this rule. */
  group: 'style' | 'clarity' | 'punctuation' | 'grammar'
  check(ctx: RuleContext): Issue[]
}
