// The /v1/writing/* contract on the desktop gateway (:7878). One API for the browser extension,
// the native overlays, Notes and the app. The desktop implements it; every other surface calls it.
// Request and response bodies are JSON. `rewrite` streams Server-Sent Events.
import type { CheckMode, Issue, IssueCategory, RewriteAction, RewriteLayout } from './engine/types'
import type { ReviewSignals } from './review'

export const WRITING_API = {
  grammar: '/v1/writing/grammar',
  rewrite: '/v1/writing/rewrite',
  tone: '/v1/writing/tone',
  teachTerm: '/v1/writing/teach-term',
  feedback: '/v1/writing/feedback',
  status: '/v1/writing/status'
} as const

export type WritingEndpoint = keyof typeof WRITING_API

/** Why a call failed. The client turns each into the one-line state the plan names. */
export type WritingErrorCode =
  /** The desktop app isn't running or unreachable (client-side only). */
  | 'not-running'
  /** The caller isn't paired with this desktop. */
  | 'unpaired'
  /** Scribe is a Pro feature and this install isn't Pro. */
  | 'not-pro'
  /** A rewrite, tone or review call needs a chat model and none is loaded. */
  | 'no-model'
  /** The model is busy (e.g. a chat reply); the call may retry. */
  | 'busy'
  | 'bad-request'
  | 'internal'

export interface WritingError {
  error: WritingErrorCode
  message: string
  /** For `no-model`: the model the app recommends loading. */
  recommendedModel?: string
}

// ---- POST /v1/writing/grammar ------------------------------------------------

export interface GrammarRequest {
  text: string
  /** The field's formatted content. When sent, the check runs on it as Markdown (so a list is
   *  read as a list) and the response's `text` is the Markdown its offsets point into. */
  html?: string
  /** `live` (default): correctness only. `review`: everything, plus the LLM pass when a model is loaded. */
  mode?: CheckMode
  /** Where the text is, e.g. 'mail.google.com', 'com.apple.mail', 'notes'. Picks the style guide. */
  surface?: string
  /** Review mode only: also run the model "So what?" pass (needs a loaded model). */
  soWhat?: boolean
}

export interface GrammarResponse {
  /** Offsets into `GrammarRequest.text` (or into `text` below when `html` was sent), sorted,
   *  non-overlapping. Empty when `language` is null. */
  issues: Issue[]
  /** When the request sent `html`: the Markdown that was checked. */
  text?: string
  /** Review mode only: true when nothing at all was found (no issue and no signal). A surface
   *  says "Looks good" and shows 100 only when this is true. */
  clean?: boolean
  /** BCP-47 base of the text when it is checkable ('en'); null when the text isn't English. */
  language: string | null
  /** 0-100, only in review mode. */
  score?: number
  /** Review mode only: the you:we ratio and, when asked for, the "So what?" findings. */
  signals?: ReviewSignals
  /** Whether the grammar model took part. Rules always do. */
  grammarModel: GrammarModelState
}

// ---- POST /v1/writing/rewrite (text/event-stream) ----------------------------

/**
 * One rewrite: a wording action, an optional tone and a layout, composed. Build it with
 * `composeRewriteRequest`, read it with `parseRewriteApiRequest` (see ../request.ts).
 *
 * - `action`: the wording (improve, simplify = Clearer, shorten, expand, fix-grammar, persuasive,
 *   translate), or 'tone' when only the tone changes, or 'structure' when only the layout does.
 * - `tone`: with any action ('improve' + 'formal'); with 'tone', the tone to write in.
 * - `layout`: 'keep' (default) keeps lists, labels and paragraphs; 'auto' keeps them and lays out a
 *   result that is a wall of text; 'lay-out' lays the result out in the user's own words.
 *   `{ action: 'structure' }` is the same as layout alone.
 * - `html`: the field's formatted content; `text` stays its plain text for older servers.
 */
export interface RewriteApiRequest {
  text: string
  action: RewriteAction
  /** How many versions: 1 (default; the UI asks for another with `previous`). 3 still works. */
  options?: 1 | 3
  /** The tone to write in, e.g. 'formal', 'casual', 'persuasive'. Any action. */
  tone?: string
  /** 'lay-out' lays the result out (never rewording it); 'auto' only a wall of text; default 'keep'. */
  layout?: RewriteLayout
  /** The field's formatted content (HTML). Lists, labels, emphasis and links survive. */
  html?: string
  /** For action 'translate'. */
  targetLanguage?: string
  /** A voice to emulate. */
  voice?: string
  /** Where the text will be published ('Email', 'Slack', ...). */
  destination?: string
  surface?: string
  /** For a laid-out result: the output format. Default `formatTargetFor(surface)`. */
  format?: 'markdown' | 'plain'
  /** "Another version": the versions already shown. Each request streams one new version. */
  previous?: string[]
  /** The text around the one being rewritten (read only), so the version fits it. */
  context?: string
  /** What the writer wants the text to do, in their own words. */
  direction?: string
  /** What the writer's own records say, for a directed version (see replyFacts). */
  facts?: string
}

/**
 * One SSE `data:` payload. Tokens of different options may interleave. `reset`: drop what was
 * streamed for that option (the rewrite changed the text's shape and is being redone).
 */
export type RewriteStreamEvent =
  | { type: 'token'; option: number; text: string }
  | { type: 'reset'; option: number }
  | { type: 'done'; options: string[] }
  | ({ type: 'error' } & WritingError)

export const REWRITE_STREAM_CONTENT_TYPE = 'text/event-stream'

/**
 * One poll of a running rewrite, for hosts that read the stream in steps (the extension's
 * `rewriteRead`) instead of over SSE.
 */
export interface RewriteReadResponse {
  /** The text from `from` (default 0) up to what is written now. */
  text: string
  /** The text's length now: the `from` for the next read. */
  length: number
  /** Changes when the version is redone (it broke the text's shape): drop what was read, read from 0. */
  restarts: number
  /** True while the chat model starts; the text begins once it has. */
  warming?: boolean
  done: boolean
  error?: WritingErrorCode
}

/** Encode one event as an SSE frame. */
export function encodeRewriteEvent(event: RewriteStreamEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`
}

/**
 * Parse SSE frames from a buffer. Returns the complete events and the unparsed tail to prepend
 * to the next chunk. Frames that aren't valid JSON events are skipped.
 */
export function parseRewriteEvents(buffer: string): { events: RewriteStreamEvent[]; rest: string } {
  const events: RewriteStreamEvent[] = []
  const frames = buffer.split(/\r?\n\r?\n/)
  const rest = frames.pop() ?? ''
  for (const frame of frames) {
    const data = frame
      .split(/\r?\n/)
      .filter((l) => l.startsWith('data:'))
      .map((l) => l.slice(5).replace(/^ /, ''))
      .join('\n')
    if (!data) continue
    try {
      const e = JSON.parse(data) as RewriteStreamEvent
      if (e && typeof e === 'object' && typeof e.type === 'string') events.push(e)
    } catch {
      // not an event
    }
  }
  return { events, rest }
}

// ---- POST /v1/writing/tone ---------------------------------------------------

export type ToneLabel = 'neutral' | 'friendly' | 'formal' | 'casual' | 'confident' | 'hesitant' | 'harsh'

export interface ToneReading {
  label: ToneLabel
  /** True when a softer version is worth offering before send. */
  harsh: boolean
  /** 0-1. */
  confidence: number
  /** Short reasons, e.g. 'ALL CAPS', 'blame ("you always")'. */
  signals: string[]
  source: 'heuristic' | 'llm'
}

export interface ToneRequest {
  text: string
  /** Ask the loaded model when the heuristic is unsure. Default false (heuristic only, instant). */
  deep?: boolean
}

export interface ToneResponse {
  /** Null when the text isn't English or is too short to read. */
  tone: ToneReading | null
}

// ---- POST /v1/writing/teach-term ---------------------------------------------

export interface TeachTermRequest {
  term: string
  /** Undo: forget the term again. */
  remove?: boolean
}

export interface TeachTermResponse {
  term: string
  known: boolean
}

// ---- POST /v1/writing/feedback -----------------------------------------------

export interface FeedbackRequest {
  original: string
  suggested: string
  accepted: boolean
  category: IssueCategory
  ruleId?: string
  surface?: string
}

/** What "Wrong" taught, so the card can say it in one line and offer Undo. */
export type Learned =
  | { kind: 'term'; term: string }
  | { kind: 'rule-muted'; ruleId: string }

export interface FeedbackResponse {
  learned: Learned | null
}

// ---- GET /v1/writing/status --------------------------------------------------

export type GrammarModelState =
  | { state: 'absent' }
  | { state: 'downloading'; progress: number }
  | { state: 'ready' }
  | { state: 'error'; message: string }

export interface StatusResponse {
  pro: boolean
  /** Rules and spelling are always available once the app runs. */
  rules: true
  grammarModel: GrammarModelState
  rewriteModel: {
    loaded: boolean
    name?: string
    recommended?: string
    /** True while the chat model starts; rewrites begin once it has. */
    warming?: boolean
  }
  /** The engine version, for cache invalidation on the client. */
  version: string
}
