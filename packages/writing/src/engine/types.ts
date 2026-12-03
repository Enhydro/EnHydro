// Scribe engine — core contracts.
//
// This module is PURE: it must not import electron, react, the DOM, node built-ins, or
// anything app-specific. Everything platform-bound is injected through the ports
// (CompletionClient, ContextStore, DictionaryProvider) so the same engine runs in a content
// script, a Web Worker, Node and Hermes.

export type IssueCategory =
  | 'spelling'
  | 'grammar'
  | 'punctuation'
  | 'style'
  | 'clarity'
  | 'tone'
  | 'word-choice'

export type IssueSeverity = 'error' | 'warning' | 'suggestion'

/**
 * The single ordering of severities — higher = more serious. Shared by merge
 * (priority when two flags overlap) and score (penalty weight per issue) so the
 * two never drift. Do not redefine this map anywhere else.
 */
export const SEVERITY_RANK: Record<IssueSeverity, number> = {
  error: 3,
  warning: 2,
  suggestion: 1
}

/**
 * The DEFAULT severity for a category, used when a producer (e.g. the LLM pass)
 * has no per-item severity of its own. The rule catalog sets explicit per-rule
 * severities that intentionally override this — this is only the fallback.
 */
export const CATEGORY_SEVERITY: Record<IssueCategory, IssueSeverity> = {
  spelling: 'warning',
  grammar: 'warning',
  punctuation: 'suggestion',
  style: 'suggestion',
  clarity: 'suggestion',
  tone: 'suggestion',
  'word-choice': 'suggestion'
}

/** The default severity for a category (single source of truth). */
export function defaultSeverityFor(category: IssueCategory): IssueSeverity {
  return CATEGORY_SEVERITY[category]
}

export type IssueSource = 'rules' | 'llm' | 'model'

/**
 * A grammar checker the engine consults on the live pass in addition to the built-in rules. Desktop
 * supplies a GECToR-backed one (a small on-device model specialized for grammatical error
 * correction). Injected so the engine stays portable and the implementation is swappable — the rest
 * of the app depends on this interface, never the concrete checker. Returns issues in the same
 * contract everything else speaks.
 */
export interface GrammarChecker {
  check(text: string): Promise<Issue[]>
  /** True once the underlying model is downloaded + loaded and ready to check. */
  ready(): boolean
}

/** A single flagged span in the text. The one contract both engines + the UI speak. */
export interface Issue {
  /** [start, end) character offsets into the ORIGINAL text. */
  span: [start: number, end: number]
  category: IssueCategory
  severity: IssueSeverity
  /** Human-readable explanation, e.g. "Passive voice — consider active". */
  message: string
  /** Ordered best-first. May be empty (advisory only). */
  replacements: string[]
  source: IssueSource
  /** Stable id of the rule that produced this (rules only). */
  ruleId?: string
}

// ---- Ports (injected per platform) -----------------------------------------

/**
 * How deep a check goes. `live` is correctness only (spelling, grammar, punctuation): the
 * underlines shown while typing. `review` adds clarity, style and word choice for the side panel.
 */
export type CheckMode = 'live' | 'review'

/** The categories each mode may show. Single source of truth for the live/review split. */
export const MODE_CATEGORIES: Record<CheckMode, ReadonlySet<IssueCategory>> = {
  live: new Set<IssueCategory>(['spelling', 'grammar', 'punctuation']),
  review: new Set<IssueCategory>([
    'spelling',
    'grammar',
    'punctuation',
    'style',
    'clarity',
    'tone',
    'word-choice'
  ])
}

/**
 * Names and terms the user knows (contacts, CRM entities, added words). Never flagged as
 * misspellings. Synchronous because the live check asks per word; the host keeps the set in
 * memory and refreshes it on its own schedule.
 */
export interface DictionaryProvider {
  /** True when `word` is known. Case-insensitive. */
  has(word: string): boolean
  /** Changes whenever the set changes, so a checker drops results computed with the old set. */
  readonly version: number
}

/** The local model transport. Desktop wraps the llama gateway; mobile wraps llama.rn. */
export interface CompletionClient {
  /** Grammar/JSON-constrained completion. Returns the parsed object. */
  json<T>(prompt: string, schema: object, opts?: { maxTokens?: number }): Promise<T>
  /** Streaming completion. Calls onToken per chunk; resolves with the full text. */
  stream(
    prompt: string,
    onToken: (t: string) => void,
    opts?: { maxTokens?: number }
  ): Promise<string>
}

export interface AcceptedEdit {
  original: string
  replacement: string
  category: IssueCategory
  /** App/surface the edit happened in, e.g. 'chat', 'Gmail'. */
  surface?: string
}

export interface EditFeedback {
  original: string
  suggested: string
  accepted: boolean
  category: IssueCategory
}

/**
 * The shared brain. Desktop implements this over crm/rag/preferences; mobile over
 * its own stores. Every method has a safe no-op default so the engine runs without it.
 */
export interface ContextStore {
  /** Entity names + aliases + custom dictionary → never flag these as misspellings. */
  knownTerms(): Promise<Set<string>>
  /** Composed "how you write" block (style guides + learned + observed), prepended to
   *  rewrite/companion prompts. `domain` activates scoped style guides. */
  styleContext(domain?: string): Promise<string>
  recordAccepted(edit: AcceptedEdit): Promise<void>
  recordFeedback(feedback: EditFeedback): Promise<void>
  teachTerm(term: string): Promise<void>
}

// ---- Rewrite requests -------------------------------------------------------

/** Every rewrite action, in one canonical list. Other code validates an
 *  incoming action against this array; the RewriteAction type is derived from it
 *  so the two can never drift. */
export const REWRITE_ACTIONS = [
  'improve',
  'tone',
  'shorten',
  'expand',
  'simplify',
  'fix-grammar',
  'translate',
  /** Improve, plus the "so what?" x3, "you" over "we" and benefit-first order. */
  'persuasive',
  /** Lay out only, never reword: the same as `layout: 'lay-out'` with no wording action. Kept for
   *  callers that send it; new callers send a wording action (or none) plus `layout`. */
  'structure'
] as const

export type RewriteAction = (typeof REWRITE_ACTIONS)[number]

/** The actions that change wording: every action but Structure (which is a layout, not an action). */
export type WordingAction = Exclude<RewriteAction, 'structure'>

/** The wording row a picker shows, in order. Translate and Tone take their own extra field. */
export const WORDING_ACTIONS: readonly WordingAction[] = [
  'improve',
  'simplify',
  'shorten',
  'expand',
  'fix-grammar',
  'persuasive',
  'translate'
]

/**
 * Tones a picker offers. `tone` is free text, so a host may send its own too. Persuasive is an
 * action, not a tone: it brings its own rules (benefit first, "you" over "we"), so it shows once.
 */
export const REWRITE_TONES = ['formal', 'casual', 'friendly', 'confident'] as const

export type RewriteTone = (typeof REWRITE_TONES)[number]

/**
 * `keep`: the text keeps its own layout (lists, paragraphs, labels), whatever the action.
 * `auto`: the layout is kept, and a result that is a wall of text (needsLayout) is laid out. What
 * Improve does on every surface: formatting comes with the rewrite, with no switch for it.
 * `lay-out`: the text is laid out for reading (real lists as lists, short paragraphs) with the
 * user's own words: never reworded, every label, list and link kept, checked after the model.
 */
export type RewriteLayout = 'keep' | 'auto' | 'lay-out'

export const REWRITE_LAYOUTS: readonly RewriteLayout[] = ['keep', 'auto', 'lay-out']

// ---- What every surface calls them (one source, so phone, desktop and browser say the same words) ----

export const WORDING_LABELS: Readonly<Record<WordingAction, string>> = {
  improve: 'Improve',
  simplify: 'Clearer',
  shorten: 'Shorter',
  expand: 'Longer',
  'fix-grammar': 'Fix grammar',
  persuasive: 'Persuasive',
  translate: 'Translate',
  tone: 'Change tone'
}

export const TONE_LABELS: Readonly<Record<RewriteTone, string>> = {
  formal: 'Formal',
  casual: 'Casual',
  friendly: 'Friendly',
  confident: 'Confident'
}

/** The tone row's "no tone chosen" choice (sends no tone). */
export const SAME_TONE_LABEL = 'Same tone'

/** The layout switch: off keeps the text's layout, on lays it out. */
export const LAYOUT_LABELS: Readonly<Record<RewriteLayout, string>> = {
  keep: 'Keep layout',
  auto: 'Layout as needed',
  'lay-out': 'Lay out'
}

/** The rows a picker draws, in order, ready to map. */
export const WORDING_OPTIONS: readonly { id: WordingAction; label: string }[] = WORDING_ACTIONS.map((id) => ({ id, label: WORDING_LABELS[id] }))
export const TONE_OPTIONS: readonly { id: RewriteTone; label: string }[] = REWRITE_TONES.map((id) => ({ id, label: TONE_LABELS[id] }))

export interface RewriteRequest {
  text: string
  action: RewriteAction
  /** For action 'translate'. */
  targetLanguage?: string
  /** The tone to write in, with any wording action ('improve' + 'formal'). For action 'tone' it
   *  overrides the default tone, as before. */
  tone?: string
  /** Keep the layout (default) or lay the result out. Composes with every action and tone. */
  layout?: RewriteLayout
  /** A voice/personality to emulate, e.g. 'David Ogilvy' or a template style. Any action. */
  voice?: string
  /** Where the text will be published, e.g. 'Email', 'Twitter/X', 'LinkedIn'. Tailors format +
   *  length + register to the channel. Any action. */
  destination?: string
  /** For a laid-out result (`layout: 'lay-out'` or action 'structure'): Markdown where the field
   *  renders it, plain line breaks where not. Default from `formatTargetFor(surface)`. */
  format?: 'markdown' | 'plain'
  /** Versions already shown: the model writes a different one ("another version"). */
  previous?: string[]
  /** The text around the one being rewritten, so the version fits what comes before and after.
   *  Read only: it is never rewritten or returned. */
  context?: string
  /** What the writer wants the text to do, in their own words ("ask for stage, budget and
   *  timeline"). The version is written to do that: it may add questions, a list, a greeting or a
   *  sign-off, so the shape of the draft is not kept. */
  direction?: string
  /** For a directed version: what the writer's own records say (their name, the people named,
   *  free times). Read only; used where it helps, never quoted as a source. See replyFacts. */
  facts?: string
}
