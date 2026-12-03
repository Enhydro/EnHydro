// Tone before send. A heuristic reading runs instantly as the person types (the badge glyph);
// the loaded model gives a deeper reading on request. A harsh draft gets a one-tap softer version
// through the rewrite prompt. Nothing here blocks sending.
import type { ToneLabel, ToneReading } from './api'
import type { CompletionClient } from './engine/types'
import { detectLanguage } from './language'

interface Signal {
  re: RegExp
  label: ToneLabel
  weight: number
  why: string
}

const SIGNALS: Signal[] = [
  { re: /\b(?:you always|you never|you didn'?t even|how many times|for the last time|i told you)\b/i, label: 'harsh', weight: 3, why: 'blame' },
  { re: /\b(?:ridiculous|unacceptable|pathetic|useless|incompetent|stupid|idiot\w*|absurd|terrible|awful|disgrace\w*|lazy|careless|sloppy)\b/i, label: 'harsh', weight: 3, why: 'harsh words' },
  { re: /\b(?:obviously|clearly you|as i (?:already )?said|per my last (?:email|message)|again,? i|seriously\??)\b/i, label: 'harsh', weight: 2, why: 'impatience' },
  { re: /\b(?:immediately|asap|right now|no excuses|i expect|you need to|you must|you have to)\b/i, label: 'harsh', weight: 1.5, why: 'demands' },
  { re: /\b(?:damn|hell|wtf|crap|shit\w*|fuck\w*)\b/i, label: 'harsh', weight: 3, why: 'swearing' },
  { re: /!{2,}|\?{2,}|[?!]{3,}/, label: 'harsh', weight: 1.5, why: 'stacked punctuation' },
  { re: /\b(?:sorry to bother|just wondering|i think maybe|if that'?s ok(?:ay)?|i might be wrong|not sure if|hopefully|i hate to ask|no worries if not|just checking)\b/i, label: 'hesitant', weight: 1.5, why: 'hedging' },
  { re: /\b(?:thanks so much|thank you so much|appreciate (?:it|you|this)|love (?:this|it)|happy to|glad to|great to|hope you'?re well|cheers)\b/i, label: 'friendly', weight: 1.5, why: 'warmth' },
  { re: /🙂|😊|😀|😃|😄|🙏|❤️|👍|🎉|:\)|:-\)/u, label: 'friendly', weight: 1, why: 'emoji' },
  { re: /\b(?:dear|sincerely|kind regards|best regards|regarding|pursuant|herewith|furthermore|moreover|accordingly|please find attached|i am writing to)\b/i, label: 'formal', weight: 1.5, why: 'formal phrasing' },
  { re: /\b(?:hey|yeah|yep|nope|gonna|wanna|kinda|lol|haha|btw|tbh|imo|np)\b/i, label: 'casual', weight: 1.5, why: 'casual words' },
  { re: /\b(?:i'?m confident|i recommend|we will|i will|let'?s|the plan is|definitely|certainly)\b/i, label: 'confident', weight: 1, why: 'decisive' }
]

/** Instant tone reading. Null when the text isn't English or has fewer than 3 words. */
export function readTone(text: string): ToneReading | null {
  const words = text.match(/\p{L}+/gu) ?? []
  if (words.length < 3 || detectLanguage(text) === null) return null
  const score = new Map<ToneLabel, number>()
  const signals: string[] = []
  for (const s of SIGNALS) {
    const hits = text.match(new RegExp(s.re.source, s.re.flags.includes('g') ? s.re.flags : s.re.flags + 'g'))
    if (!hits) continue
    score.set(s.label, (score.get(s.label) ?? 0) + s.weight * Math.min(hits.length, 3))
    signals.push(s.why)
  }
  // SHOUTING: several all-caps words of 3+ letters.
  const caps = words.filter((w) => w.length >= 3 && w === w.toUpperCase() && /\p{Lu}/u.test(w))
  if (caps.length >= 2 && caps.length / words.length > 0.15) {
    score.set('harsh', (score.get('harsh') ?? 0) + 2.5)
    signals.push('ALL CAPS')
  }
  let label: ToneLabel = 'neutral'
  let best = 0
  for (const [l, v] of score) {
    if (v > best || (v === best && l === 'harsh')) {
      best = v
      label = l
    }
  }
  // Friendly words do not cancel harsh ones; a harsh signal of weight >= 3 decides.
  const harshScore = score.get('harsh') ?? 0
  if (harshScore >= 3) label = 'harsh'
  const density = best / Math.max(6, words.length / 4)
  const confidence = label === 'neutral' ? 0.5 : Math.min(0.95, 0.4 + density)
  return {
    label,
    harsh: label === 'harsh',
    confidence: Number(confidence.toFixed(2)),
    signals: [...new Set(signals)],
    source: 'heuristic'
  }
}

const TONE_LABELS: readonly ToneLabel[] = ['neutral', 'friendly', 'formal', 'casual', 'confident', 'hesitant', 'harsh']

const TONE_SCHEMA = {
  type: 'object',
  properties: {
    label: { type: 'string', enum: TONE_LABELS },
    confidence: { type: 'number' },
    signals: { type: 'array', items: { type: 'string' } }
  },
  required: ['label', 'confidence', 'signals']
} as const

/** The model prompt for a deeper reading. The fixed start lets the model reuse its cache. */
export function buildTonePrompt(text: string): { prompt: string; schema: object } {
  return {
    prompt:
      'Read the tone of a message before it is sent. Pick one label: ' +
      TONE_LABELS.join(', ') +
      '. "harsh" means the reader is likely to feel blamed, attacked or talked down to. ' +
      'Give a confidence from 0 to 1 and up to 3 short signals (a few words each, quoting the text).' +
      '\n\nMessage:\n' +
      text,
    schema: TONE_SCHEMA
  }
}

/** Model reading; falls back to the heuristic when the model fails or answers out of range. */
export async function readToneDeep(text: string, client: CompletionClient): Promise<ToneReading | null> {
  const quick = readTone(text)
  if (quick === null) return null
  try {
    const { prompt, schema } = buildTonePrompt(text)
    const r = await client.json<{ label: string; confidence: number; signals: string[] }>(prompt, schema, {
      maxTokens: 160
    })
    if (!TONE_LABELS.includes(r.label as ToneLabel)) return quick
    const label = r.label as ToneLabel
    return {
      label,
      harsh: label === 'harsh',
      confidence: Number.isFinite(r.confidence) ? Math.max(0, Math.min(1, r.confidence)) : 0.5,
      signals: Array.isArray(r.signals) ? r.signals.filter((s) => typeof s === 'string').slice(0, 3) : [],
      source: 'llm'
    }
  } catch {
    return quick
  }
}

/** The tones a field's badge draws; a reading outside them ("hesitant") shows as neutral. */
export type BadgeTone = 'neutral' | 'friendly' | 'confident' | 'formal' | 'casual' | 'harsh'
const BADGE_TONES: ReadonlySet<string> = new Set<BadgeTone>(['neutral', 'friendly', 'confident', 'formal', 'casual', 'harsh'])

/** The badge's tone for a draft, harsh first (it offers the softer version). Undefined when unreadable. */
export function badgeTone(text: string): BadgeTone | undefined {
  const reading = readTone(text)
  if (!reading) return undefined
  if (reading.harsh) return 'harsh'
  return BADGE_TONES.has(reading.label) ? (reading.label as BadgeTone) : 'neutral'
}
