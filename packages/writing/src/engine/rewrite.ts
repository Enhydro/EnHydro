// LLM layer — rewriting, tone, translate, grammar, and the companion (brainstorm/think).
// CoEdIT-style: frame every edit as a short instruction. All model access goes through
// the injected CompletionClient so this stays platform-neutral.
import type { CompletionClient, Issue, RewriteRequest } from './types'
import { defaultSeverityFor } from './types'
import type { WritingSettings } from './settings'
import { KEEP_SHAPE, PERSUASIVE_STANDARD, STRUCTURE_FORMAT, STRUCTURE_STANDARD, WRITING_STANDARD } from '../standard'
import { compareLayout, compareShape, markdownBlocks, rebuildList, replaceBlocks, tightenLists, undoAddedStructure } from '../markdown'
import { structureText } from '../dictation'
import { rewriteParts } from '../request'
import { needsLayout } from '../review'
import { keepsTense, restoreAuxiliaries } from './auxiliaries'
import { stripPreamble } from '../model-output'
import { missingAsks } from './asks'

const ACTION_INSTRUCTION: Record<RewriteRequest['action'], string> = {
  improve:
    'Improve this with the minimum effective edit: fix errors and tighten the wording, sentence by sentence. ' +
    'Cut only filler. Keep every verb in its tense and form, with its helper word ("will receive", "has ' +
    'shipped": never "shipped"), and every idiom ("on track", "held to") as written. Keep it the same length or shorter',
  tone: 'Rewrite this in the requested tone',
  shorten:
    'Make this shorter and tighter without losing the point. Cut filler and repetition, never the greeting, ' +
    'the thanks, a question or an ask',
  expand: 'Expand this with a little more detail, same voice',
  simplify:
    'Rewrite this in plain, simple language, sentence by sentence, keeping each sentence\'s meaning. ' +
    'Keep who does what for whom, every fact and the thanks. Add no blame, debt or duty the text does not have',
  'fix-grammar': 'Fix grammar, spelling, and punctuation only. Do not change the meaning or style',
  translate: 'Translate this',
  persuasive: 'Rewrite this to persuade the reader, benefit first. Keep it within about 15% of the original length',
  structure: 'Lay this out'
}

/**
 * The instruction when the writer said what the text must do. The draft gives the facts and the
 * intent; the direction says what the finished text does. It may grow: questions, a short list, the
 * greeting, thanks and sign-off a message needs.
 */
const DIRECTED_INSTRUCTION =
  'Write the finished version of this draft so it does what the writer wants (below). The direction ' +
  'is their goal in their own shorthand: never copy its wording into the text. Keep every fact, name ' +
  'and promise in the draft and add nothing untrue. Ask each question so the reader knows what ' +
  'to send, with a short example where it helps. Use a short list when there are three or more items. ' +
  'Open with a greeting and close with a sign-off line (Best, Thanks) and the name from the draft or ' +
  'the writer\'s voice; with no name known, end at the sign-off word. Never write a placeholder like [Name]. Keep it as short as the direction allows'

/**
 * Added only when the request carries the message it answers. No sample names or sentences: a
 * small model copies them, and thanks someone for an introduction that never happened.
 */
const REPLY_INSTRUCTION =
  '. It answers the message below: if that message says someone introduced its sender, thank that ' +
  'person by the name it gives; use its specifics (products, platforms, dates) in the questions; and ' +
  'answer what it asked for (a call, a time, a file), saying what happens next and when'

/** A line that is only a fill-in-the-blank ("[Your Name]", "[Company]"): never sent as written. */
const PLACEHOLDER_LINE = /^[ \t]*\[[^\]\n]{1,40}\][ \t]*$/gm

/** The text without placeholder lines, and without the blank lines they leave at the end. */
export function withoutPlaceholders(text: string): string {
  return text.replace(PLACEHOLDER_LINE, '').replace(/\n{3,}/g, '\n\n').trimEnd()
}

function toneClause(s: WritingSettings): string {
  const bits = [`tone: ${s.defaultTone}`, `formality: ${s.formality}`, `audience: ${s.audience}`]
  if (s.domain !== 'general') bits.push(`context: ${s.domain}`)
  if (s.customToneNote) bits.push(`extra: ${s.customToneNote}`)
  return bits.join(', ')
}

/** The writing standard every rewrite follows (see ../standard.ts). Kept under its PR 23 name. */
export const NO_AI_TELLS = WRITING_STANDARD

/**
 * Build the rewrite prompt. `styleContext` is the user's own voice/preferences from the shared brain.
 * A request with a wording action builds the wording prompt (tone composed in, the layout kept);
 * layout alone builds the layout prompt. A combined request's layout is a second pass over the
 * wording result (see rewriteKeepingShape), so it is never in this prompt.
 */
export function buildRewritePrompt(
  req: RewriteRequest,
  settings: WritingSettings,
  styleContext = ''
): string {
  const parts = rewriteParts(req)
  if (!parts.wording) return buildLayoutPrompt(req.text, req.format)
  // Fixed text first, so every rewrite shares a byte-identical prefix the model can cache. Translate
  // keeps the source's own phrasing, so the English standard doesn't apply to it.
  const out: string[] = []
  if (parts.wording !== 'translate') out.push(WRITING_STANDARD)
  if (parts.wording === 'persuasive' || /^persuasive$/i.test(parts.tone ?? '')) out.push(PERSUASIVE_STANDARD)
  const direction = req.direction?.trim()
  // A direction asks for new content (questions, a list, a sign-off), so the draft's shape is not kept.
  if (!direction) out.push(KEEP_SHAPE)
  if (styleContext.trim()) {
    out.push(
      `The writer's voice and context (match it, do not quote it):\n${styleContext.trim()}`
    )
  }
  let instr = direction ? DIRECTED_INSTRUCTION : ACTION_INSTRUCTION[parts.wording]
  if (parts.wording === 'tone') {
    // A per-request tone (from the tone row) overrides the default; else use settings.
    instr += parts.tone
      ? ` (tone: ${parts.tone}, formality: ${settings.formality}, audience: ${settings.audience})`
      : ` (${toneClause(settings)})`
  } else if (parts.tone && !direction) {
    // Tone composes with any wording action: "Shorter" + "Formal".
    instr += `. Write it in a ${parts.tone} tone`
  }
  if (parts.wording === 'translate')
    instr += ` to ${req.targetLanguage ?? settings.translateTo ?? 'English'}`
  // Voice/personality (e.g. "David Ogilvy") and destination (e.g. "Twitter/X") sharpen the output:
  // knowing who to sound like and where it's published lets the model tailor register + length.
  if (req.voice) out.push(`Write in the voice of ${req.voice}. Emulate the craft, not a caricature.`)
  if (req.destination) out.push(channelGuidance(req.destination))
  if (direction) {
    // Directed: the message it answers, the draft, then the goal last, nearest the answer, so a
    // small model plans from the goal instead of echoing it.
    out.push(`${instr}${req.context?.trim() ? REPLY_INSTRUCTION : ''}.`)
    if (req.context?.trim())
      out.push(`The message this answers, or the text around it (read only: use it, never repeat it):\n${req.context.trim()}`)
    if (req.facts?.trim())
      out.push(`What the writer's own records say (read only: use what helps, never say where it came from):\n${req.facts.trim()}`)
    out.push(`The writer's draft:\n${req.text}`)
    let goal = `The writer's goal, in their own shorthand (do what it means, never quote it): ${direction}`
    if (parts.tone) goal += `\nWrite it in a ${parts.tone} tone.`
    if (parts.wording === 'translate') goal += `\nWrite it in ${req.targetLanguage ?? settings.translateTo ?? 'English'}.`
    out.push(`${goal}\n\nReturn only the finished text, no preamble, no quotes.`)
  } else {
    out.push(
      `${instr}. Return only the rewritten text, no preamble, no quotes.\n\nText:\n${req.text}`
    )
    // After the text, so everything before it stays a cached prefix.
    if (req.context?.trim())
      out.push(`The text around it, so your version fits (read only: do not rewrite, repeat or return it):\n${req.context.trim()}`)
  }
  if (req.previous?.length) out.push(previousBlock(req.previous))
  return out.join('\n\n')
}

/**
 * The layout prompt: the layout rules and the target format, then the text. No writing standard:
 * its "fix errors, cut filler" is rewording, which laying out never does. Byte-stable prefix.
 */
export function buildLayoutPrompt(text: string, format: 'markdown' | 'plain' = 'plain'): string {
  return `${STRUCTURE_STANDARD}\n\n${STRUCTURE_FORMAT[format]}\n\n${ACTION_INSTRUCTION.structure}. Return only the laid-out text, no preamble, no quotes.\n\nText:\n${text}`
}

/** "Another version": the versions already shown, which the new one must differ from. */
function previousBlock(previous: string[]): string {
  return (
    'Versions already shown (do not repeat them; write a different one under the same rules):\n' +
    previous.map((p, k) => `[${k + 1}]\n${p.trim()}`).join('\n\n')
  )
}

// Per-channel writing guidance so a rewrite fits where it'll be published. Falls back to a generic
// line for an unknown destination.
const CHANNEL_GUIDANCE: Record<string, string> = {
  'Landing page': 'For a landing page: lead with the outcome for the reader, scannable, one clear idea per line, a strong benefit-first headline feel.',
  Email: 'For an email: a clear subject-worthy first line, short paragraphs, one ask, conversational but tight.',
  WhatsApp: 'For WhatsApp: very short, casual, plain, a line or two, no formal sign-off.',
  'Twitter/X': 'For Twitter/X: under 280 characters, punchy, no hashtags unless essential, one idea.',
  LinkedIn: 'For LinkedIn: professional but human, a hook first line, short paragraphs, no buzzword salad.',
  SMS: 'For an SMS: one or two short sentences, plain and direct.',
  Slack: 'For Slack: brief, direct, informal, no salutations.'
}
function channelGuidance(destination: string): string {
  return CHANNEL_GUIDANCE[destination] ?? `Tailor this for ${destination}: match its usual length, format, and register.`
}

/** Companion prompt: brainstorm / think-with-me, grounded in the writer's data. */
export function buildCompanionPrompt(
  userPrompt: string,
  selection = '',
  styleContext = ''
): string {
  const parts = [
    WRITING_STANDARD,
    "You are the writer's companion. Be brief and concrete. Help them say their point better."
  ]
  if (styleContext.trim())
    parts.push(`What you know about the writer and their work:\n${styleContext.trim()}`)
  if (selection.trim()) parts.push(`The text they are working on:\n${selection.trim()}`)
  parts.push(userPrompt.trim())
  return parts.join('\n\n')
}

const PROOFREAD_SCHEMA = {
  type: 'object',
  properties: {
    issues: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          start: { type: 'number' },
          end: { type: 'number' },
          category: { type: 'string' },
          message: { type: 'string' },
          replacement: { type: 'string' }
        },
        required: ['start', 'end', 'message']
      }
    }
  },
  required: ['issues']
} as const

interface LlmIssue {
  start: number
  end: number
  category?: string
  message: string
  replacement?: string
}

const LLM_CATEGORIES: ReadonlySet<Issue['category']> = new Set([
  'spelling',
  'grammar',
  'punctuation',
  'style',
  'clarity',
  'tone',
  'word-choice'
])

/** Deeper grammar/clarity pass via the model. On-demand (not per keystroke). */
export class LlmProofreader {
  constructor(private readonly client: CompletionClient) {}

  async check(text: string): Promise<Issue[]> {
    const prompt =
      'Find grammar, clarity, and word-choice problems in the text. ' +
      'Return character offsets (start, end) into the exact text given, a short message, ' +
      'and a replacement when you have one.\n\nText:\n' +
      text
    const res = await this.client.json<{ issues: LlmIssue[] }>(prompt, PROOFREAD_SCHEMA, {
      maxTokens: 1024
    })
    const out: Issue[] = []
    for (const r of res.issues ?? []) {
      // Number.isFinite rejects NaN/Infinity — `typeof NaN === 'number'` and every NaN
      // comparison is false, so without this a NaN offset slips past the range checks
      // and produces a [NaN, NaN] span that corrupts applyReplacement.
      if (!Number.isFinite(r.start) || !Number.isFinite(r.end) || r.end <= r.start) continue
      if (r.start < 0 || r.end > text.length) continue
      const category = (
        LLM_CATEGORIES.has(r.category as Issue['category']) ? r.category : 'grammar'
      ) as Issue['category']
      out.push({
        span: [r.start, r.end],
        category,
        severity: defaultSeverityFor(category),
        message: r.message,
        replacements: r.replacement ? [r.replacement] : [],
        source: 'llm'
      })
    }
    return out
  }
}

export class LlmRewriter {
  constructor(private readonly client: CompletionClient) {}

  /** One version, streamed, keeping the Markdown block shape (see rewriteKeepingShape). */
  rewrite(
    req: RewriteRequest,
    settings: WritingSettings,
    styleContext: string,
    onToken: (t: string) => void,
    onReset: (differences: string[]) => void = () => {}
  ): Promise<string> {
    return rewriteKeepingShape(this.client, req, settings, styleContext, onToken, onReset)
  }
}

/** Strip what models wrap answers in: a code fence or surrounding quotes. */
function unwrap(out: string): string {
  const t = stripPreamble(out).trim()
  const fence = /^```(?:markdown|md)?\n([\s\S]*?)\n```$/.exec(t)
  if (fence) return fence[1] as string
  const quoted = /^["“]([\s\S]*)["”]$/.exec(t)
  return quoted && !/["“”]/.test(quoted[1] as string) ? (quoted[1] as string) : t
}

/**
 * A rewrite that comes back with the source's lists and links, laid out when asked. Wording and
 * layout are separate passes, each checked:
 *
 * - Wording (any action but Structure) keeps the Markdown block shape. Layout the model added that
 *   the source lacks (a list, a heading, bold) is undone locally, with no retry. If a source list was
 *   lost or flattened, a label or a link dropped, asks once more with the differences named; if that
 *   fails too, rewrites each list item and paragraph on its own and puts them back in the source's
 *   structure. Translate is checked the same way, except that its labels are translated too.
 * - Layout (`layout: 'lay-out'`, or action Structure; or `'auto'` when the result is a wall of
 *   text) lays out the wording result, or the source when there is no wording action, and never
 *   rewords it (see layOut).
 *
 * `onReset(differences)` tells the UI to drop what was streamed (the text being replaced) and says
 * why, for the host's log.
 */
export async function rewriteKeepingShape(
  client: CompletionClient,
  req: RewriteRequest,
  settings: WritingSettings,
  styleContext: string,
  onToken: (t: string) => void,
  onReset: (differences: string[]) => void = () => {}
): Promise<string> {
  const parts = rewriteParts(req)
  if (!parts.wording) return layOut(client, req.text, req.format, onToken, onReset)
  const worded = await rewordKeepingShape(client, req, settings, styleContext, onToken, onReset)
  if (parts.layout === 'keep' || !needsLayout(worded)) return worded
  onReset(['laying out the rewrite'])
  return layOut(client, worded, req.format, onToken, onReset)
}

/** The wording pass: the source's block shape kept (see rewriteKeepingShape). */
async function rewordKeepingShape(
  client: CompletionClient,
  req: RewriteRequest,
  settings: WritingSettings,
  styleContext: string,
  onToken: (t: string) => void,
  onReset: (differences: string[]) => void
): Promise<string> {
  const prompt = buildRewritePrompt(req, settings, styleContext)
  // A directed version grows (questions, a list, a sign-off), so its shape is never checked.
  if (req.direction?.trim()) {
    const maxTokens = Math.max(700, req.text.length * 4)
    const out = unwrap(await client.stream(prompt, onToken, { maxTokens }))
    const clean = withoutPlaceholders(out)
    // Every ask in the draft stays: a small model can merge or drop one. Asked once more, by name.
    const missing = missingAsks(req.text, clean)
    if (missing.length) {
      onReset([`kept ${missing.length === 1 ? 'an ask' : 'the asks'} it left out`])
      const again =
        `${prompt}\n\nA first version left out ${missing.length === 1 ? 'this ask' : 'these asks'} from the draft: ` +
        `${missing.map((m) => `"${m}"`).join(', ')}. Write the whole text again with every ask in it.`
      const raw = unwrap(await client.stream(again, onToken, { maxTokens }))
      const redo = withoutPlaceholders(raw)
      if (!redo) {
        onToken(clean)
        return clean
      }
      if (redo !== raw) onToken(redo)
      return redo
    }
    if (clean !== out) {
      // "[Your Name]" when no name is known: the sign-off stands alone instead.
      onReset(['removed a placeholder'])
      onToken(clean)
    }
    return clean
  }
  const maxTokens = Math.max(256, req.text.length)
  const streamed = unwrap(await client.stream(prompt, onToken, { maxTokens }))
  const shapeOpts = { labels: req.action !== 'translate' }
  const local = undoAddedStructure(req.text, streamed)
  const tense = keepsTense(req.action) ? restoreAuxiliaries(req.text, local.text) : { text: local.text, restored: [] }
  const first = tense.text
  const check = compareShape(req.text, first, shapeOpts)
  if (check.same) {
    const fixed = [...local.undone, ...tense.restored.map((p) => `restored "${p}"`)]
    if (fixed.length) {
      // Replace what was streamed with the corrected text; no second request.
      onReset(fixed)
      onToken(first)
    }
    return first
  }

  onReset(check.differences)
  const strict =
    `${prompt}\n\nYour last answer changed the structure (${check.differences.join('; ')}). ` +
    'Answer again with exactly the same list items, labels and links as the text.'
  const secondRaw = undoAddedStructure(req.text, unwrap(await client.stream(strict, onToken, { maxTokens }))).text
  const second = keepsTense(req.action) ? restoreAuxiliaries(req.text, secondRaw).text : secondRaw
  const secondCheck = compareShape(req.text, second, shapeOpts)
  if (secondCheck.same) return second

  onReset(secondCheck.differences)
  const piece = async (text: string): Promise<string> => {
    if (!/\p{L}{2}/u.test(text)) return text
    const out = unwrap(await client.stream(buildRewritePrompt({ ...req, text, previous: undefined, context: undefined, layout: 'keep' }, settings, styleContext), () => {}, { maxTokens: Math.max(128, text.length * 2) }))
    // One piece stays one piece: no list markers, no blank lines.
    return out.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '').replace(/\s*\n\s*\n\s*/g, ' ').trim() || text
  }
  const blocks = markdownBlocks(req.text)
  const replaced = new Map<number, string>()
  for (const [k, b] of blocks.entries()) {
    if (b.kind === 'list') {
      const bodies: string[] = []
      for (const it of b.items ?? []) bodies.push(await piece(it.body))
      replaced.set(k, rebuildList(b, bodies))
    } else if (b.kind === 'paragraph') {
      replaced.set(k, await piece(b.raw))
    }
  }
  const assembled = replaceBlocks(req.text, blocks, replaced)
  // If even the pieces broke a link, keep the source rather than lose it.
  const final = compareShape(req.text, assembled, shapeOpts).same ? assembled : req.text
  onToken(final)
  return final
}

/** Local clean-up of a layout: lists stay tight, and bold the source never had comes off. */
function tidyLayout(source: string, out: string): string {
  const tight = tightenLists(out)
  return /(\*\*|__)\S/.test(source) ? tight : tight.replace(/(\*\*|__)(\S(?:.*?\S)?)\1/g, '$2')
}

/**
 * Lay `source` out without rewording it. Text that is already laid out (no wall, no paragraph over
 * 4 sentences) comes back as it is, with no model call. Otherwise streams the model's layout and
 * checks it word for word,
 * with every list, label and link (compareLayout). If it changed the words, asks once more with the
 * difference named; if that fails too, lays the text out by rules (paragraphs and inline lists,
 * every word kept), and if even that would change a word, returns the source as written.
 */
export async function layOut(
  client: CompletionClient,
  source: string,
  format: 'markdown' | 'plain' = 'plain',
  onToken: (t: string) => void,
  onReset: (differences: string[]) => void = () => {}
): Promise<string> {
  if (!needsLayout(source)) {
    onToken(source)
    return source
  }
  const maxTokens = Math.max(256, source.length)
  const prompt = buildLayoutPrompt(source, format)
  const streamed = unwrap(await client.stream(prompt, onToken, { maxTokens }))
  const first = tidyLayout(source, streamed)
  const check = compareLayout(source, first)
  if (check.same) {
    if (first !== streamed) {
      onReset(['tidied the layout'])
      onToken(first)
    }
    return first
  }
  onReset(check.differences)
  const strict =
    `${prompt}\n\nYour last answer changed the text (${check.differences.join('; ')}). ` +
    'Answer again with exactly the same words in the same order. Change only line breaks and list markers.'
  const secondRaw = unwrap(await client.stream(strict, onToken, { maxTokens }))
  const second = tidyLayout(source, secondRaw)
  const secondCheck = compareLayout(source, second)
  if (secondCheck.same) {
    if (second !== secondRaw) {
      onReset(['tidied the layout'])
      onToken(second)
    }
    return second
  }
  onReset(secondCheck.differences)
  const byRules = structureText(source, format)
  const final = compareLayout(source, byRules).same ? byRules : source
  onToken(final)
  return final
}

// ---- 3-option rewrites --------------------------------------------------------

/** The line the model writes between options. */
export const REWRITE_OPTION_SEPARATOR = '---'

/**
 * Prompt for `count` distinct rewrites in one completion, separated by a line holding only
 * `---`. One completion (not three) keeps the prompt cache warm and the first token fast.
 */
export function buildRewriteOptionsPrompt(
  req: RewriteRequest,
  settings: WritingSettings,
  styleContext = '',
  count = 3
): string {
  const single = buildRewritePrompt(req, settings, styleContext)
  const ask =
    `Write ${count} different versions. They must differ in wording and structure, not only in ` +
    `a word or two. Put a line with only ${REWRITE_OPTION_SEPARATOR} between versions. ` +
    'No numbering, no labels, no preamble.'
  // Insert the multi-version ask before the "Return only the rewritten text" instruction.
  const at = single.lastIndexOf('. Return only the rewritten text')
  if (at < 0) return `${ask}\n\n${single}`
  return `${single.slice(0, at)}. ${ask}${single.slice(at + 1)}`
}

/** Split a finished multi-version completion into clean options (empty ones dropped). */
export function parseRewriteOptions(output: string): string[] {
  return output
    .split(/^\s*-{3,}\s*$/m)
    .map((o) =>
      o
        .trim()
        .replace(/^(?:(?:version|option)\s*\d+\s*[:.)-]\s*|\d+[.)]\s+)/i, '')
        .replace(/^["“](.*)["”]$/s, '$1')
        .trim()
    )
    .filter(Boolean)
}

/**
 * Routes streamed tokens of a multi-version completion to their option index, for the
 * `/v1/writing/rewrite` SSE stream. Holds back a partial line that may turn out to be a separator.
 */
export class RewriteOptionsSplitter {
  private option = 0
  private pending = ''
  private readonly texts: string[] = ['']

  /** Feed a token; returns the text to emit now for each option it touched. */
  push(token: string): { option: number; text: string }[] {
    this.pending += token
    const out: { option: number; text: string }[] = []
    for (;;) {
      const nl = this.pending.indexOf('\n')
      if (nl < 0) break
      const line = this.pending.slice(0, nl + 1)
      this.pending = this.pending.slice(nl + 1)
      if (/^\s*-{3,}\s*$/.test(line)) {
        this.option++
        this.texts.push('')
        continue
      }
      this.emit(line, out)
    }
    // A partial line that cannot be a separator is safe to emit now.
    if (this.pending && !/^\s*-*\s*$/.test(this.pending)) {
      this.emit(this.pending, out)
      this.pending = ''
    }
    return out
  }

  /** Flush and return the final options. */
  finish(): string[] {
    if (this.pending && !/^\s*-{3,}\s*$/.test(this.pending)) this.texts[this.option] += this.pending
    this.pending = ''
    return parseRewriteOptions(this.texts.join(`\n${REWRITE_OPTION_SEPARATOR}\n`))
  }

  private emit(text: string, out: { option: number; text: string }[]): void {
    this.texts[this.option] += text
    const last = out[out.length - 1]
    if (last && last.option === this.option) last.text += text
    else out.push({ option: this.option, text })
  }
}

/** The softer version offered when the tone reading is harsh. */
export function softerRequest(text: string): RewriteRequest {
  return { text, action: 'tone', tone: 'softer and kinder, same point, no blame' }
}
