// WritingService: the desktop-side orchestration of the three capabilities, FIX (rules, the
// grammar model, the LLM), CONVERSE (companion) and REMEMBER (store). Pure; platform glue is
// injected. Surfaces that only underline use the IncrementalChecker instead.
import type {
  AcceptedEdit,
  CompletionClient,
  ContextStore,
  EditFeedback,
  GrammarChecker,
  Issue,
  RewriteRequest
} from './engine/types'
import {
  DEFAULT_WRITING_SETTINGS,
  isActive,
  sanitizeWritingSettingsPatch,
  type WritingSettings
} from './engine/settings'
import { RuleProofreader } from './engine/proofread'
import {
  LlmProofreader,
  LlmRewriter,
  buildCompanionPrompt,
  buildRewriteOptionsPrompt,
  parseRewriteOptions
} from './engine/rewrite'
import { mergeIssues } from './engine/merge'
import { compareLayout, compareShape, undoAddedStructure } from './markdown'
import { structureText } from './dictation'
import { rewriteParts } from './request'
import { keepsTense, restoreAuxiliaries } from './engine/auxiliaries'
import { loadEnglishDictionary, type Speller } from './dictionary'
import { detectLanguage } from './language'
import { protectedBlocks, protectedRanges } from './protect'
import { isCleanReview, scoreReview, soWhatReview, wallOfText, youWeRatio, type ReviewSignals } from './review'

export interface WritingServiceDeps {
  completion?: CompletionClient
  store?: ContextStore
  settings?: WritingSettings
  /** Persist settings when they change (teachTerm/setSettings). Keeps settings the single source of truth. */
  persist?: (settings: WritingSettings) => void | Promise<void>
  /** Broad word-validity check (OS dictionary on desktop, bundled list on mobile).
   *  Injected so a real word absent from the compact frequency list isn't flagged. */
  isValidWord?: (word: string) => boolean
  /** The speller used to RECOGNIZE and SUGGEST corrections. Default: the bundled English
   *  dictionary, loaded on first use (call `ready()` before the first check). */
  spell?: Speller
  /** Grammar checker consulted on the live pass in addition to the built-in rules (desktop
   *  supplies a Harper-backed one). Swappable; the engine only knows the GrammarChecker interface. */
  grammar?: GrammarChecker
}

/**
 * Orchestrates the three capabilities: FIX (rules + llm), CONVERSE (companion), REMEMBER (store).
 * checkSync is model-free and instant (per-keystroke); everything else is on-demand.
 */
export class WritingService {
  private ruleProof: RuleProofreader
  private readonly loading: Promise<void>
  private readonly llmProof?: LlmProofreader
  private readonly rewriter?: LlmRewriter
  private readonly completion?: CompletionClient
  private readonly store?: ContextStore
  private readonly persist?: (settings: WritingSettings) => void | Promise<void>
  private readonly isValidWord?: (word: string) => boolean
  private readonly grammar?: GrammarChecker
  settings: WritingSettings

  private knownTerms: Set<string> = new Set()

  constructor(deps: WritingServiceDeps = {}) {
    this.ruleProof = new RuleProofreader(deps.spell ?? null)
    this.loading = deps.spell
      ? Promise.resolve()
      : loadEnglishDictionary().then(
          (s) => {
            this.ruleProof = new RuleProofreader(s)
          },
          () => undefined
        )
    this.settings = deps.settings ?? DEFAULT_WRITING_SETTINGS
    this.store = deps.store
    this.completion = deps.completion
    this.persist = deps.persist
    this.isValidWord = deps.isValidWord
    this.grammar = deps.grammar
    if (deps.completion) {
      this.llmProof = new LlmProofreader(deps.completion)
      this.rewriter = new LlmRewriter(deps.completion)
    }
  }

  /** Resolves when the dictionary is loaded; spelling is skipped before. */
  ready(): Promise<void> {
    return this.loading
  }

  /** Is the grammar model downloaded + loaded? Drives the opt-in download UI. */
  grammarReady(): boolean {
    return this.grammar?.ready() ?? false
  }

  /** Update settings (partial), persist, and refresh anything derived. The patch may
   *  arrive over IPC from the renderer, so validate it before merging — a malformed
   *  patch (null arrays/objects, bad enums) must never crash the main process. */
  async updateSettings(patch: Partial<WritingSettings>): Promise<WritingSettings> {
    this.settings = { ...this.settings, ...sanitizeWritingSettingsPatch(patch, this.settings) }
    await this.persist?.(this.settings)
    await this.refreshDictionary()
    return this.settings
  }

  /** Refresh the never-flag dictionary from the shared brain + custom dictionary. */
  async refreshDictionary(): Promise<void> {
    const fromStore = (await this.store?.knownTerms()) ?? new Set<string>()
    this.knownTerms = new Set(
      [...fromStore, ...this.settings.customDictionary].map((t) => t.toLowerCase())
    )
  }

  private isKnownTerm = (word: string): boolean => this.knownTerms.has(word.toLowerCase())

  /** Instant, offline, model-free. Safe to call on every keystroke. */
  checkSync(text: string): Issue[] {
    if (!isActive(this.settings, Date.now())) return []
    if (detectLanguage(text) === null) return []
    return dropProtected(
      text,
      this.ruleProof.check(text, {
        isKnownTerm: this.isKnownTerm,
        isValidWord: this.isValidWord,
        checks: this.settings.checks
      })
    )
  }

  /**
   * The LIVE pass for the in-app editor: instant rules, plus the on-device grammar model when it's
   * downloaded + ready. Rules give immediate feedback; the model adds the grammar the rule catalog
   * can't (agreement, verb forms, its/it's, missing commas). Merged so overlapping flags don't
   * double-underline. Falls back to rules alone when the model isn't ready or errors.
   */
  async check(text: string): Promise<Issue[]> {
    const rules = this.checkSync(text)
    if (!this.grammar?.ready() || !isActive(this.settings, Date.now())) return rules
    let model: Issue[] = []
    try {
      model = dropProtected(text, await this.grammar.check(text))
    } catch {
      return rules
    }
    return mergeIssues([...rules, ...model])
  }

  /** Rules + deeper model pass. On-demand. */
  async checkFull(text: string): Promise<Issue[]> {
    const rules = this.checkSync(text)
    if (!this.llmProof) return rules
    let llm: Issue[] = []
    try {
      llm = dropProtected(text, await this.llmProof.check(text))
    } catch {
      return rules // model unavailable → still return the instant rules
    }
    return mergeIssues([...rules, ...llm])
  }

  /**
   * The review panel: every issue (rules, plus the LLM pass when a model is configured), the score,
   * the writing-standard signals and `clean` (nothing found: the only time to say "Looks good").
   * `soWhat` adds the model "So what?" pass. Send formatted text as Markdown (`requestMarkdown`), so
   * a list is read as a list.
   */
  async review(
    text: string,
    opts: { soWhat?: boolean } = {}
  ): Promise<{ issues: Issue[]; score: number; signals: ReviewSignals; clean: boolean }> {
    const issues = await this.checkFull(text)
    const signals: ReviewSignals = { youWe: youWeRatio(text), wallOfText: wallOfText(text) }
    if (opts.soWhat && this.completion) signals.soWhat = await soWhatReview(text, this.completion)
    return { issues, score: scoreReview(text, issues, signals), signals, clean: isCleanReview({ issues, signals }) }
  }

  /** Rewrite / tone / shorten / translate, streamed. */
  async rewrite(
    req: RewriteRequest,
    onToken: (t: string) => void = () => {},
    /** The UI drops what was streamed; `differences` says why (log it). */
    onReset: (differences: string[]) => void = () => {}
  ): Promise<string> {
    if (!this.rewriter) throw new Error('Rewrite needs a model (no CompletionClient configured).')
    const styleContext = this.settings.companion.useMemoryContext
      ? ((await this.store?.styleContext(this.settings.domain)) ?? '')
      : ''
    return this.rewriter.rewrite(req, this.settings, styleContext, onToken, onReset)
  }

  /** Several distinct rewrites in one completion, for the "pick one of 3" flow. Streams raw
   *  tokens (with `---` lines between versions); resolves with the parsed options. */
  async rewriteOptions(
    req: RewriteRequest,
    count = 3,
    onToken: (t: string) => void = () => {}
  ): Promise<string[]> {
    if (!this.completion) throw new Error('Rewrite needs a model (no CompletionClient configured).')
    const styleContext = this.settings.companion.useMemoryContext
      ? ((await this.store?.styleContext(this.settings.domain)) ?? '')
      : ''
    const parts = rewriteParts(req)
    // Laying out has one right answer: one checked version.
    if (!parts.wording) return [await this.rewrite(req, onToken)]
    const prompt = buildRewriteOptionsPrompt(req, this.settings, styleContext, count)
    const out = await this.completion.stream(prompt, onToken, {
      maxTokens: Math.max(384, req.text.length * count)
    })
    // Each option gets the single version's checks: added layout undone, tense kept, the source's
    // lists, labels and links kept. Options that lose them are dropped.
    const kept = parseRewriteOptions(out)
      .slice(0, count)
      .map((o) => undoAddedStructure(req.text, o).text)
      .map((o) => (keepsTense(req.action) ? restoreAuxiliaries(req.text, o).text : o))
      .filter((o) => compareShape(req.text, o, { labels: req.action !== 'translate' }).same)
    if (kept.length === 0) return [await this.rewrite(req)]
    if (parts.layout === 'keep') return kept
    // Laid out by rules, every word kept: one model call per option would triple the wait.
    return kept.map((o) => {
      const laid = structureText(o, req.format ?? 'plain')
      return compareLayout(o, laid).same ? laid : o
    })
  }

  /** Companion: brainstorm / think-with-me, grounded in the writer's data. */
  async companion(
    prompt: string,
    opts: { selection?: string; onToken?: (t: string) => void } = {}
  ): Promise<string> {
    if (!this.completion)
      throw new Error('Companion needs a model (no CompletionClient configured).')
    const styleContext = this.settings.companion.useMemoryContext
      ? ((await this.store?.styleContext(this.settings.domain)) ?? '')
      : ''
    const full = buildCompanionPrompt(prompt, opts.selection, styleContext)
    return this.completion.stream(full, opts.onToken ?? (() => {}), { maxTokens: 1024 })
  }

  async acceptEdit(edit: AcceptedEdit): Promise<void> {
    if (this.settings.companion.createEntities) await this.store?.recordAccepted(edit)
  }

  async recordFeedback(feedback: EditFeedback): Promise<void> {
    await this.store?.recordFeedback(feedback)
  }

  /** Undo of teachTerm: the word may be flagged again. */
  async forgetTerm(term: string): Promise<void> {
    const t = term.trim()
    if (!t) return
    this.knownTerms.delete(t.toLowerCase())
    const lc = t.toLowerCase()
    if (this.settings.customDictionary.some((w) => w.toLowerCase() === lc)) {
      this.settings = {
        ...this.settings,
        customDictionary: this.settings.customDictionary.filter((w) => w.toLowerCase() !== lc)
      }
      await this.persist?.(this.settings)
    }
  }

  async teachTerm(term: string): Promise<void> {
    const t = term.trim()
    if (!t) return
    this.knownTerms.add(t.toLowerCase())
    if (!this.settings.customDictionary.includes(t)) {
      this.settings = {
        ...this.settings,
        customDictionary: [...this.settings.customDictionary, t]
      }
      await this.persist?.(this.settings)
    }
    await this.store?.teachTerm(t)
  }
}

/** Drop issues inside URLs, emails, handles, tags, code and Markdown syntax. */
function dropProtected(text: string, issues: Issue[]): Issue[] {
  const ranges = [...protectedRanges(text), ...protectedBlocks(text)]
  if (ranges.length === 0) return issues
  return issues.filter((i) => !ranges.some(([s, e]) => i.span[0] < e && i.span[1] > s))
}
