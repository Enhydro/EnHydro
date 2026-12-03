// The rewrite request contract: what to do (a wording action), how it should sound (a tone) and
// how it is laid out (keep, or lay out), in one request. Every surface builds its request with
// `composeRewriteRequest` and every server reads it with `parseRewriteApiRequest`, so a field added
// here reaches the engine without each host picking fields by hand.
import type { RewriteAction, RewriteLayout, RewriteRequest, WordingAction } from './engine/types'
import { REWRITE_ACTIONS } from './engine/types'
import type { RewriteApiRequest } from './api'
import { formatTargetFor } from './format-targets'
import { htmlToMarkdown } from './html'

/** A request read as its three choices. `wording` null: lay out only, never reword. */
export interface RewriteParts {
  wording: WordingAction | null
  tone: string | null
  layout: RewriteLayout
}

/** Read a request as wording + tone + layout. `action: 'structure'` is layout with no wording. */
export function rewriteParts(req: Pick<RewriteRequest, 'action' | 'tone' | 'layout'>): RewriteParts {
  const tone = req.tone?.trim() || null
  if (req.action === 'structure') return { wording: null, tone: null, layout: 'lay-out' }
  return { wording: req.action, tone, layout: req.layout === 'lay-out' || req.layout === 'auto' ? req.layout : 'keep' }
}

export interface RewriteChoice {
  text: string
  /** The field's formatted content; the server works on it as Markdown. */
  html?: string
  /** The wording action; omit (or null) to only change tone or layout. */
  action?: WordingAction | null
  tone?: string | null
  layout?: RewriteLayout
  format?: 'markdown' | 'plain'
  surface?: string
  targetLanguage?: string
  voice?: string
  destination?: string
  previous?: string[]
  /** The text around it (read only). */
  context?: string
  /** What the writer wants it to do, in their own words. */
  direction?: string
}

/**
 * The request for a picker's choices, readable by a server that predates `layout` too: tone alone
 * is action 'tone'; layout alone is action 'structure'. Null when nothing is chosen.
 */
export function composeRewriteRequest(choice: RewriteChoice): RewriteApiRequest | null {
  const tone = choice.tone?.trim() || undefined
  const layout = choice.layout ?? 'keep'
  const action: RewriteAction | null = choice.action ?? (tone ? 'tone' : layout === 'lay-out' ? 'structure' : null)
  if (!action) return null
  return {
    text: choice.text,
    action,
    ...(choice.html ? { html: choice.html } : {}),
    ...(tone ? { tone } : {}),
    ...(layout !== 'keep' && action !== 'structure' ? { layout } : {}),
    ...(choice.format ? { format: choice.format } : {}),
    ...(choice.surface ? { surface: choice.surface } : {}),
    ...(choice.targetLanguage ? { targetLanguage: choice.targetLanguage } : {}),
    ...(choice.voice ? { voice: choice.voice } : {}),
    ...(choice.destination ? { destination: choice.destination } : {}),
    ...(choice.previous?.length ? { previous: choice.previous } : {}),
    ...(choice.context?.trim() ? { context: choice.context } : {}),
    ...(choice.direction?.trim() ? { direction: choice.direction.trim() } : {})
  }
}

const MAX_TEXT = 100_000
/** A direction is a line or two the writer typed, not a document. */
export const MAX_DIRECTION = 2000
const MAX_FACTS = 6000

const str = (v: unknown, max = 200): string | undefined =>
  typeof v === 'string' && v.trim() && v.length <= max ? v : undefined

/**
 * Validate a rewrite request body from any host (HTTP, the extension's bridge, IPC). Unknown
 * fields are dropped, known ones are type-checked. Returns the request or the one-line reason.
 */
export function parseRewriteApiRequest(body: unknown): { request: RewriteApiRequest } | { error: string } {
  const b = (body ?? {}) as Record<string, unknown>
  const text = typeof b.text === 'string' && b.text.length <= MAX_TEXT ? b.text : undefined
  const html = typeof b.html === 'string' && b.html.length <= MAX_TEXT * 4 ? b.html : undefined
  if (!text?.trim() && !html?.trim()) return { error: 'Send the text to rewrite.' }
  const action = b.action as RewriteAction
  if (!(REWRITE_ACTIONS as readonly string[]).includes(action)) return { error: 'That rewrite is not known.' }
  const previous = Array.isArray(b.previous) && b.previous.every((p) => typeof p === 'string') ? (b.previous as string[]) : undefined
  const tone = str(b.tone)
  const targetLanguage = str(b.targetLanguage)
  const voice = str(b.voice)
  const destination = str(b.destination)
  const surface = str(b.surface, 500)
  const context = typeof b.context === 'string' && b.context.trim() && b.context.length <= MAX_TEXT ? b.context : undefined
  const direction = str(b.direction, MAX_DIRECTION)?.trim()
  const facts = str(b.facts, MAX_FACTS)
  return {
    request: {
      text: text ?? '',
      action,
      options: b.options === 3 ? 3 : 1,
      ...(html ? { html } : {}),
      ...(tone ? { tone } : {}),
      ...(b.layout === 'lay-out' || b.layout === 'auto' || b.layout === 'keep' ? { layout: b.layout } : {}),
      ...(b.format === 'markdown' || b.format === 'plain' ? { format: b.format } : {}),
      ...(targetLanguage ? { targetLanguage } : {}),
      ...(voice ? { voice } : {}),
      ...(destination ? { destination } : {}),
      ...(surface ? { surface } : {}),
      ...(previous?.length ? { previous } : {}),
      ...(context ? { context } : {}),
      ...(direction ? { direction } : {}),
      ...(direction && facts ? { facts } : {})
    }
  }
}

/** The text a request is about, as Markdown: `html` converted when sent, else `text`. */
export function requestMarkdown(req: { text: string; html?: string }): string {
  if (req.html?.trim()) {
    const md = htmlToMarkdown(req.html)
    if (md.trim()) return md
  }
  return req.text
}

/** The engine request for an API request: the Markdown text, the layout format for its surface. */
export function toRewriteRequest(req: RewriteApiRequest): RewriteRequest {
  const parts = rewriteParts(req)
  return {
    text: requestMarkdown(req),
    action: req.action,
    ...(req.tone ? { tone: req.tone } : {}),
    ...(parts.layout !== 'keep' && req.action !== 'structure' ? { layout: parts.layout } : {}),
    ...(parts.layout !== 'keep' ? { format: req.format ?? formatTargetFor(req.surface) } : {}),
    ...(req.targetLanguage ? { targetLanguage: req.targetLanguage } : {}),
    ...(req.voice ? { voice: req.voice } : {}),
    ...(req.destination ? { destination: req.destination } : {}),
    ...(req.previous?.length ? { previous: req.previous } : {}),
    ...(req.context ? { context: req.context } : {}),
    ...(req.direction?.trim() ? { direction: req.direction.trim() } : {}),
    ...(req.direction?.trim() && req.facts?.trim() ? { facts: req.facts.trim() } : {})
  }
}
