import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { getHumanizerModelStatus, runHumanizerCompletion } from './humanizer-model'

export type HumanizeTone = 'balanced' | 'casual' | 'professional'
export type HumanizeStrength = 'light' | 'medium' | 'strong'
export type StudioRewriteAction =
  | 'polish'
  | 'shorten'
  | 'expand'
  | 'grammar'
  | 'humanize'
  | 'custom'

export interface HumanScoreAnalysis {
  score: number
  flags: string[]
  sentenceCount: number
  avgSentenceWords: number
}

export interface HumanizeResult {
  ok: boolean
  output: string
  originalScore: number
  humanizedScore: number
  flagsRemoved: string[]
  remainingFlags: string[]
  needsDownload?: boolean
  error?: string
}

export interface StudioRewriteResult {
  ok: boolean
  output: string
  needsDownload?: boolean
  error?: string
}

const AI_CLICHE_PATTERNS: Array<{ label: string; pattern: RegExp; replacement?: string }> = [
  { label: '"delve"', pattern: /\bdelve(?:s|d|ing)?\b/gi, replacement: 'explore' },
  { label: '"tapestry"', pattern: /\btapestry\b/gi, replacement: 'mix' },
  {
    label: '"it is important to note"',
    pattern: /\bit is (?:important|worth) to note that\s+/gi,
    replacement: ''
  },
  {
    label: '"in conclusion"',
    pattern: /\bin conclusion,\s*/gi,
    replacement: ''
  },
  {
    label: '"testament to"',
    pattern: /\ba testament to\b/gi,
    replacement: 'a sign of'
  },
  { label: '"evolving landscape"', pattern: /\b(?:ever-)?evolving landscape\b/gi, replacement: 'space' },
  { label: '"crucial role"', pattern: /\bplays? a (?:crucial|pivotal|vital) role\b/gi, replacement: 'matters' },
  { label: '"underscores"', pattern: /\bunderscores\b/gi, replacement: 'shows' },
  { label: '"moreover / furthermore"', pattern: /^(?:Moreover|Furthermore|Additionally),\s+/gim },
  { label: '"beacon of"', pattern: /\bbeacon of\b/gi, replacement: 'example of' },
  { label: '"foster / leverage"', pattern: /\b(?:leverage|foster)(?:s|d|ing)?\b/gi }
]

export function analyzeHumanScore(text: string): HumanScoreAnalysis {
  const trimmed = text.trim()
  if (!trimmed) {
    return { score: 100, flags: [], sentenceCount: 0, avgSentenceWords: 0 }
  }

  const flags: string[] = []
  let penalty = 0

  for (const rule of AI_CLICHE_PATTERNS) {
    const matches = trimmed.match(rule.pattern)
    if (matches && matches.length > 0) {
      flags.push(`${rule.label} (×${matches.length})`)
      penalty += Math.min(18, matches.length * 8)
    }
  }

  const emDashCount = (trimmed.match(/—/g) ?? []).length
  const words = trimmed.split(/\s+/).filter(Boolean)
  const wordCount = words.length
  if (emDashCount >= 3 && emDashCount > wordCount / 40) {
    flags.push(`em-dash overuse (×${emDashCount})`)
    penalty += 8
  }

  const sentences = trimmed
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
  const sentenceCount = sentences.length
  const lengths = sentences.map((s) => s.split(/\s+/).filter(Boolean).length)
  const avgSentenceWords =
    lengths.length > 0
      ? Math.round((lengths.reduce((sum, n) => sum + n, 0) / lengths.length) * 10) / 10
      : 0

  if (lengths.length >= 4) {
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length
    const variance =
      lengths.reduce((acc, n) => acc + (n - mean) ** 2, 0) / lengths.length
    const stdDev = Math.sqrt(variance)
    if (stdDev < 3.0) {
      flags.push('uniform sentence cadence')
      penalty += 12
    }
  }

  const score = Math.max(5, Math.min(100, Math.round(100 - penalty)))
  return { score, flags, sentenceCount, avgSentenceWords }
}

export function cleanupAiCliches(text: string): string {
  let out = text
  for (const rule of AI_CLICHE_PATTERNS) {
    if (rule.replacement !== undefined) {
      out = out.replace(rule.pattern, rule.replacement)
    }
  }
  return out.replace(/ {2,}/g, ' ').trim()
}

export async function humanizeText(
  _api: ProMainApi,
  text: string,
  options: { tone?: HumanizeTone; strength?: HumanizeStrength } = {}
): Promise<HumanizeResult> {
  const source = text.trim()
  if (!source) {
    return {
      ok: false,
      output: '',
      originalScore: 100,
      humanizedScore: 100,
      flagsRemoved: [],
      remainingFlags: [],
      error: 'Enter some text to humanize.'
    }
  }

  const before = analyzeHumanScore(source)
  const modelStatus = getHumanizerModelStatus()
  if (!modelStatus.downloaded) {
    return {
      ok: false,
      output: source,
      originalScore: before.score,
      humanizedScore: before.score,
      flagsRemoved: [],
      remainingFlags: before.flags,
      needsDownload: true,
      error: 'Download the Humanizer model from Hugging Face first.'
    }
  }

  const MAX_HUMANIZE_CHARS = 12_000
  if (source.length > MAX_HUMANIZE_CHARS) {
    return {
      ok: false,
      output: source,
      originalScore: before.score,
      humanizedScore: before.score,
      flagsRemoved: [],
      remainingFlags: before.flags,
      error: `Text is too long to humanize at once (${source.length.toLocaleString()} characters; max ${MAX_HUMANIZE_CHARS.toLocaleString()}). Select a shorter passage and try again.`
    }
  }

  const strength = options.strength ?? 'medium'
  const temperature = strength === 'strong' ? 0.78 : strength === 'light' ? 0.45 : 0.65

  let rawReply: string
  try {
    rawReply = await runHumanizerCompletion(source, { temperature })
  } catch (err) {
    return {
      ok: false,
      output: source,
      originalScore: before.score,
      humanizedScore: before.score,
      flagsRemoved: [],
      remainingFlags: before.flags,
      error: err instanceof Error ? err.message : String(err)
    }
  }

  const cleaned = cleanupAiCliches(rawReply)
  const after = analyzeHumanScore(cleaned)
  const remainingSet = new Set(after.flags)
  const flagsRemoved = before.flags.filter((f) => !remainingSet.has(f))

  return {
    ok: true,
    output: cleaned,
    originalScore: before.score,
    humanizedScore: after.score,
    flagsRemoved,
    remainingFlags: after.flags
  }
}

export async function rewriteStudioText(
  api: ProMainApi,
  text: string,
  action: StudioRewriteAction,
  options: { customPrompt?: string; tone?: HumanizeTone; strength?: HumanizeStrength } = {}
): Promise<StudioRewriteResult> {
  const source = text.trim()
  if (!source) {
    return { ok: false, output: '', error: 'Select text or write in the editor first.' }
  }

  if (action === 'humanize') {
    const res = await humanizeText(api, source, {
      tone: options.tone,
      strength: options.strength
    })
    return {
      ok: res.ok,
      output: res.output,
      ...(res.needsDownload ? { needsDownload: true } : {}),
      ...(res.error ? { error: res.error } : {})
    }
  }

  if (api.llm.usesRemoteTextModel() || !api.llm.hasTextModel()) {
    return {
      ok: false,
      output: '',
      error: 'Load a local text model to run Document Editor AI actions.'
    }
  }

  const MAX_REWRITE_CHARS = 12_000
  if (source.length > MAX_REWRITE_CHARS) {
    return {
      ok: false,
      output: '',
      error: `Text is too long to rewrite at once (${source.length.toLocaleString()} characters; max ${MAX_REWRITE_CHARS.toLocaleString()}). Select a shorter passage and try again.`
    }
  }

  const instructions: Record<Exclude<StudioRewriteAction, 'humanize'>, string> = {
    polish:
      'Polish this text for clarity, flow, and readability while preserving its meaning and Markdown formatting.',
    shorten: 'Make this text significantly more concise while keeping all essential facts.',
    expand: 'Expand this text with helpful detail, examples, and clear structure.',
    grammar: 'Fix spelling, grammar, and punctuation errors without changing tone or structure.',
    custom: options.customPrompt?.trim() || 'Improve this text.'
  }

  const maxRewriteTokens = Math.min(4_096, Math.max(1_536, Math.ceil(source.length / 2) + 256))
  const reply = await api.llm.chatMessages(
    [
      {
        role: 'system',
        content:
          'You are a precise writing editor. Return ONLY the edited text with no extra commentary.'
      },
      { role: 'user', content: `${instructions[action]}\n\n---\n${source}` }
    ],
    45_000,
    maxRewriteTokens,
    { temperature: action === 'grammar' ? 0.2 : 0.5 }
  )

  return { ok: true, output: reply.trim() }
}
