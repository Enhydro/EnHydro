// "How do I…" for the guide's Ask box. Every flow here is checked against the app's code: its step
// labels are the app's own words, in the order you reach them, and each app's test fails when a
// label no longer appears in its source. A question that matches a flow is answered with that flow
// word for word, by code, not by a model: a small phone model reworded paths and invented menus
// (17 Nov). The model answers only what no flow covers, with the closest flows as facts.
// The knowledge base is built ahead of time (scripts/build-guide-kb.mts) and shipped; the app only
// scores a question against it.

import { GUIDE_FLOWS, GUIDE_KB_INDEX, GUIDE_NOT_SUPPORTED } from './guide-kb.generated'
import MiniSearch from 'minisearch'
import { GUIDE_KB_OPTIONS, guideTerm } from './guide-terms'
import {
  GUIDE_KB_VECTOR_DIM,
  GUIDE_KB_VECTOR_MODEL,
  GUIDE_KB_VECTORS
} from './guide-kb-vectors.generated'

export { GUIDE_FLOWS, GUIDE_NOT_SUPPORTED, GUIDE_KB_VECTOR_MODEL }

/** Where a flow is done: one of the apps, or across devices. */
export type GuideFlowSurface = 'desktop' | 'mobile' | 'extension' | 'cross'
/** A platform a flow is limited to, as the code gates it. */
export type GuideFlowPlatform =
  'ios' | 'android' | 'mac' | 'windows' | 'linux' | 'chrome' | 'firefox'

export interface GuideFlow {
  id: string
  surface: GuideFlowSurface
  /** What it does, as a short instruction: "Use the phone's GPU for faster answers". */
  task: string
  /** Ways people ask for it: what a question is matched on, with the task. */
  ask: string[]
  /** The app's own labels in the order you tap them. "(…)" is an action, not a label; "<…>" is a
   * name the app fills in; "A / B" is a choice. */
  steps: string[]
  note?: string
  /** What it gives the person, in one line. */
  explain?: string
  /** The guide topic whose card shows with the answer. */
  topic: string
  pro?: boolean
  only?: GuideFlowPlatform[]
  /** Words to look for in the source instead of the steps, where a label is built in code. */
  check?: string[]
  /** Where the last control is: path in its repo, with a line. */
  source: string
  /** What must be true for this flow to work, and the entry to show when it is not: "both on the
   * same Wi-Fi" → add the computer by address. A follow-up such as "what if we're not on the same
   * Wi-Fi?" goes to `otherwise`. */
  requires?: GuideFlowRequirement[]
  /** Entries a person usually wants after this one, offered as follow-ups under the answer. */
  next?: string[]
}

export interface GuideFlowRequirement {
  /** The condition as the note says it: "both devices on the same Wi-Fi". */
  when: string
  /** The flow or not-supported answer for when it is not true. */
  otherwise: string
}

export interface GuideNotSupported {
  id: string
  surface: GuideFlowSurface
  ask: string[]
  /** That it is not there, in one sentence. */
  answer: string
  /** What to do instead: a real path. */
  instead: string
  topic: string
  only?: GuideFlowPlatform[]
  source: string
}

/** One entry of the knowledge base: a flow, or something the app does not do. */
export type GuideFlowEntry =
  { kind: 'flow'; item: GuideFlow } | { kind: 'not-supported'; item: GuideNotSupported }
export type GuideFlowMatch = GuideFlowEntry & {
  score: number
  coverage: number
  /** How close the question is in meaning (cosine, 0 to 1) to the entry's nearest phrasing. Only
   * when the question came with its vector. */
  meaning?: number
}

/** How a question is asked: on which platform, and, when the app could embed it with
 * GUIDE_KB_VECTOR_MODEL, its vector, so it is matched by meaning as well as by words. */
export interface GuideAskOptions {
  platform?: GuideFlowPlatform
  vector?: ArrayLike<number>
  /** The flow the last answer showed (guideLastFlowId). A follow-up about one of its conditions
   * ("what if we're not on the same Wi-Fi?") is answered from its `requires`. */
  after?: string
}

type GuideApp = 'desktop' | 'mobile'

// ── Matching: MiniSearch (BM25 ranking, typo and prefix matching) over the index the build wrote.
// No model, so the same question always finds the same flow.

const ENTRIES: GuideFlowEntry[] = [
  ...GUIDE_FLOWS.map((item) => ({ kind: 'flow' as const, item })),
  ...GUIDE_NOT_SUPPORTED.map((item) => ({ kind: 'not-supported' as const, item }))
]

let search: MiniSearch | null = null
const kb = (): MiniSearch => (search ??= MiniSearch.loadJSON(GUIDE_KB_INDEX, GUIDE_KB_OPTIONS))

function visible(entry: { only?: GuideFlowPlatform[] }, platform?: GuideFlowPlatform): boolean {
  return !entry.only || !platform || entry.only.includes(platform)
}

/** Which device a cross-device step moves to: "(on the phone)", "(in the browser extension)". */
const STEP_DEVICE: Array<[Exclude<GuideFlowSurface, 'cross'>, RegExp]> = [
  ['extension', /browser extension/i],
  ['mobile', /\bphone\b/i],
  ['desktop', /\b(computer|desktop app)\b/i]
]

/** The devices a flow or not-supported answer is done on. A cross-device flow names each one in its
 * switch steps, so "Pair two computers" is the computer's alone (17 Nov). */
export function guideFlowDevices(entry: GuideFlowEntry): Set<Exclude<GuideFlowSurface, 'cross'>> {
  const { surface } = entry.item
  if (surface !== 'cross') return new Set([surface])
  const devices = new Set<Exclude<GuideFlowSurface, 'cross'>>()
  for (const step of entry.kind === 'flow' ? entry.item.steps : [])
    if (SWITCH.test(step.trim()))
      for (const [device, words] of STEP_DEVICE) if (words.test(step)) devices.add(device)
  return devices
}

/** The device a cross-device flow starts on: its first switch step. */
function startDevice(entry: GuideFlowEntry): Exclude<GuideFlowSurface, 'cross'> | null {
  if (entry.kind !== 'flow' || entry.item.surface !== 'cross') return null
  const first = entry.item.steps.find((step) => SWITCH.test(step.trim()))
  return first ? (STEP_DEVICE.find(([, words]) => words.test(first))?.[0] ?? null) : null
}

/** The device a question says something is sent from: "send a file from my computer to my phone".
 * Only for moving things: in "pair my computer from the phone", "from" is where you tap. */
function fromDevice(question: string): Exclude<GuideFlowSurface, 'cross'> | null {
  if (!/\b(send|share|copy|move|transfer|get)\b/i.test(question)) return null
  return deviceAfter(question, 'from')
}

/** The device a question says something is sent to: "send a file to my laptop". */
function toDevice(question: string): Exclude<GuideFlowSurface, 'cross'> | null {
  if (!/\b(send|share|copy|move|transfer)\b/i.test(question)) return null
  return deviceAfter(question, 'to')
}

function deviceAfter(
  question: string,
  word: 'from' | 'to'
): Exclude<GuideFlowSurface, 'cross'> | null {
  const named = new RegExp(
    `\\b${word} (?:my |the |this |your |a |another )?(\\w+(?: \\w+)?)`,
    'i'
  ).exec(question)?.[1]
  return named ? (DEVICES.find(([, words]) => words.test(named))?.[0] ?? null) : null
}

const DEVICES_OF = new Map<GuideFlowEntry, Set<Exclude<GuideFlowSurface, 'cross'>>>()
const devicesOf = (entry: GuideFlowEntry): Set<Exclude<GuideFlowSurface, 'cross'>> =>
  DEVICES_OF.get(entry) ?? DEVICES_OF.set(entry, guideFlowDevices(entry)).get(entry)!

/**
 * The flows and not-supported answers a question is about, best first. `coverage` is the share of
 * the question's words the entry matched: a question with words no entry has ("a lighthouse at
 * dusk") covers little and is left to the model.
 *
 * Only flows done on the app asking, or on a device the question names ("…on my computer?"), are
 * searched. A named device's flows rank up, and one that joins the two ranks first: from the phone,
 * "pair with my computer" is pairing the phone, not pairing two computers.
 */
export function guideFindFlows(
  app: GuideApp,
  question: string,
  options: GuideAskOptions & { max?: number } = {}
): GuideFlowMatch[] {
  if (options.vector) return findByMeaning(app, question, options.vector, options)
  const asked = new Set(GUIDE_KB_OPTIONS.tokenize(question).map(guideTerm).filter(Boolean))
  if (asked.size === 0) return []
  const named = namedSurfaces(question)
  // The app asking is always in scope: on the computer, "is there an Android app?" is the
  // computer's own page about the phone app.
  const meant = new Set<GuideFlowSurface>([app, ...named])
  const inScope = (entry: GuideFlowEntry): boolean =>
    [...devicesOf(entry)].some((device) => meant.has(device))
  const onNamed = (entry: GuideFlowEntry): boolean =>
    [...devicesOf(entry)].some((device) => named.has(device) && device !== app)
  const joins = (entry: GuideFlowEntry): boolean => onNamed(entry) && devicesOf(entry).has(app)
  // "From my computer to my phone" and "from my phone to my computer" share every word: which way
  // it goes is in where it starts.
  // Sent "to my laptop" from the phone starts on the phone.
  const to = toDevice(question)
  const from = fromDevice(question) ?? (to && to !== app ? app : null)
  const way = (entry: GuideFlowEntry): number => {
    const start = (from || to) && startDevice(entry)
    if (!start) return 1
    return from ? (start === from ? 1.3 : 0.75) : start === to ? 0.75 : 1
  }
  const lift = (entry: GuideFlowEntry): number =>
    (joins(entry) ? 1.5 : onNamed(entry) ? 1.3 : 1) * way(entry)
  return kb()
    .search(question, {
      boost: { lead: 2 },
      prefix: (term) => term.length > 4,
      fuzzy: (term) => (term.length >= 5 ? 0.2 : false),
      filter: (r) => {
        const entry = ENTRIES[r.id as number]!
        return visible(entry.item, options.platform) && inScope(entry)
      },
      boostDocument: (id) => lift(ENTRIES[id as number]!)
    })
    .slice(0, options.max ?? 3)
    .map((r) => {
      // How much of the question the entry's task and phrasings say: its steps alone do not count.
      const inLead = Object.values(r.match).filter((fields) => fields.includes('lead')).length
      return {
        ...ENTRIES[r.id as number]!,
        score: r.score,
        coverage: Math.min(1, inLead / asked.size)
      } as GuideFlowMatch
    })
}

// ── Meaning: the question's vector against every phrasing's (scripts/embed-guide-kb.mts), with the
// word score above folded in. Measured on questions written apart from the knowledge base
// (test/guide-howto-eval.test.mjs): meaning finds the right flow first far more often than words
// alone ("use my graphics card", "get rid of a chat"), and words still settle what meaning blurs
// (which device, which way). Same scope as the word search: this app, or a device the question names.

/** How much the word score (as a share of the best one) adds to the meaning score. */
const WORD_WEIGHT = 0.3

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const B64_VALUE = new Map([...B64].map((c, i) => [c, i]))

/** Base64 to signed bytes, without atob or Buffer: the same in every app's runtime. */
function int8FromBase64(text: string): Int8Array {
  const clean = text.replace(/=+$/, '')
  const out = new Int8Array(Math.floor((clean.length * 3) / 4))
  let bits = 0
  let count = 0
  let at = 0
  for (const c of clean) {
    bits = (bits << 6) | B64_VALUE.get(c)!
    count += 6
    if (count >= 8) {
      count -= 8
      out[at++] = (bits >> count) & 0xff
    }
  }
  return out
}

let MEANINGS: Array<Int8Array | null> | null = null
/** Each entry's phrasing vectors, decoded once, by entry position. */
const meanings = (): Array<Int8Array | null> =>
  (MEANINGS ??= ENTRIES.map((e) =>
    GUIDE_KB_VECTORS[e.item.id] ? int8FromBase64(GUIDE_KB_VECTORS[e.item.id]!.v) : null
  ))

/** Cosine of a unit question vector to the nearest of an entry's int8 phrasing vectors. */
function nearest(question: Float32Array, vectors: Int8Array): number {
  let best = -1
  for (let row = 0; row + GUIDE_KB_VECTOR_DIM <= vectors.length; row += GUIDE_KB_VECTOR_DIM) {
    let dot = 0
    for (let i = 0; i < GUIDE_KB_VECTOR_DIM; i++) dot += question[i]! * vectors[row + i]!
    if (dot > best) best = dot
  }
  return best / 127
}

function unit(vector: ArrayLike<number>): Float32Array | null {
  if (vector.length !== GUIDE_KB_VECTOR_DIM) return null
  const out = Float32Array.from(vector)
  let norm = 0
  for (const x of out) norm += x * x
  norm = Math.sqrt(norm)
  if (!Number.isFinite(norm) || norm === 0) return null
  for (let i = 0; i < out.length; i++) out[i]! /= norm
  return out
}

function findByMeaning(
  app: GuideApp,
  question: string,
  vector: ArrayLike<number>,
  options: { platform?: GuideFlowPlatform; max?: number }
): GuideFlowMatch[] {
  const q = unit(vector)
  // A vector of the wrong size is from another model: words alone, as with no vector.
  if (!q) return guideFindFlows(app, question, { platform: options.platform, max: options.max })
  const byWords = guideFindFlows(app, question, { platform: options.platform, max: 40 })
  const top = byWords[0]?.score ?? 1
  const words = new Map(byWords.map((m) => [m.item.id, m]))
  const meant = new Set<GuideFlowSurface>([app, ...namedSurfaces(question)])
  const vectors = meanings()
  const found: GuideFlowMatch[] = []
  ENTRIES.forEach((entry, i) => {
    if (!visible(entry.item, options.platform)) return
    if (![...devicesOf(entry)].some((device) => meant.has(device))) return
    const own = vectors[i]
    if (!own) return
    const meaning = nearest(q, own)
    const byWord = words.get(entry.item.id)
    found.push({
      ...entry,
      meaning,
      score: meaning + WORD_WEIGHT * ((byWord?.score ?? 0) / top),
      coverage: byWord?.coverage ?? 0
    })
  })
  return found.sort((a, b) => b.score - a.score).slice(0, options.max ?? 3)
}

const WHERE: Record<GuideFlowSurface, Record<GuideApp, string>> = {
  desktop: { desktop: '', mobile: 'On your computer, in Off Grid AI Desktop:' },
  mobile: { desktop: 'On your phone, in the Off Grid AI app:', mobile: '' },
  extension: {
    desktop: 'In the browser extension:',
    mobile: 'In the browser extension on your computer:'
  },
  cross: { desktop: '', mobile: '' }
}

const DEVICES: Array<[Exclude<GuideFlowSurface, 'cross'>, RegExp]> = [
  ['mobile', /\b(phone|iphone|android|mobile)\b/i],
  ['extension', /\b(browser|extension|chrome|firefox)\b/i],
  ['desktop', /\b(computer|desktop|mac|macbook|laptop|pc|windows|linux)\b/i]
]

/** The devices a question names. */
function namedSurfaces(question: string): Set<GuideFlowSurface> {
  return new Set(DEVICES.filter(([, words]) => words.test(question)).map(([surface]) => surface))
}

/** A cross-device step that moves to another device: "(on the phone)". */
const SWITCH =
  /^\((?:on|in) (?:the |this |that |your )?(?:first |second |new |other )?(?:computer|phone|browser extension|desktop app)\)$/i

/** A flow's steps, numbered; moving to another device starts a new list under its name. */
function sayFlowSteps(steps: string[]): string {
  const lines: string[] = []
  let n = 0
  for (const step of steps) {
    if (SWITCH.test(step.trim())) {
      lines.push(`${sayStep(step)}:`)
      n = 0
    } else lines.push(`${++n}. ${sayStep(step)}`)
  }
  return lines.join('\n')
}

/** A step said as the app says it: labels as they are, actions without their brackets. */
function sayStep(step: string): string {
  const action = /^\((.*)\)$/.exec(step.trim())
  if (!action) return step
  const text = action[1]!
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** A flow or not-supported answer as the guide shows it, with its topic's card when this app has it. */
export function guideFlowText(
  app: GuideApp,
  match: GuideFlowEntry,
  topicIds?: Set<string>,
  platform?: GuideFlowPlatform
): string {
  const card = !topicIds || topicIds.has(match.item.topic) ? [`[[show:${match.item.topic}]]`] : []
  const where = WHERE[match.item.surface][app]
  if (match.kind === 'not-supported') {
    const n = match.item
    return [[where, n.answer].filter(Boolean).join(' '), n.instead, ...card].join('\n\n')
  }
  const f = match.item
  const extra = [f.explain, f.note, f.pro ? 'Part of Off Grid AI Pro.' : '']
    .filter(Boolean)
    .join(' ')
  const followUps = guideFollowUps(app, f.id, platform).map((n) => `[[next:${n.id}|${n.label}]]`)
  return [
    [where, `${f.task}:`].filter(Boolean).join(' '),
    sayFlowSteps(f.steps),
    ...(extra ? [extra] : []),
    ...card,
    ...(followUps.length > 0 ? [followUps.join('\n')] : []),
    `[[flow:${f.id}]]`
  ].join('\n\n')
}

// A question is answered with one flow's steps only when that flow says most of the question and
// clearly beats the next one; when several are close, the person picks, so code never states a
// path that was not meant. Measured on every phrasing in the knowledge base and on questions written
// apart from it (test/guide-howto-eval.test.mjs), which hold these numbers to account.
const SURE_COVERAGE = 0.6
/** The best flow wins outright when the next one scores less than this share of it. */
const CLEAR_LEAD = 0.7
/** Flows within this share of the best are offered to pick from. */
const PICK_WITHIN = 0.6
const PICK_MAX = 3
/** By meaning: below this closeness the nearest flow is not what was asked; the model answers. */
const MEANING_FLOOR = 0.55
/** By meaning: the best wins outright when it leads the next by this much. */
const MEANING_LEAD = 0.2
/** By meaning: flows within this much of the best are offered to pick from. */
const MEANING_PICK_WITHIN = 0.12
const TROUBLE =
  /\b(why|crash\w*|slow\w*|error\w*|fail\w*|broken|stuck|freez\w*|hang\w*|not working|doesn'?t work|won'?t|can'?t find|missing)\b/i

/** What a flow or not-supported answer is called in a list to pick from, said from the app asking. */
function pickLabel(app: GuideApp, match: GuideFlowEntry): string {
  // "On your phone, in the Off Grid AI app:" → "on your phone".
  const where = WHERE[match.item.surface][app]
    .replace(/:$/, '')
    .replace(/, in (?:the Off Grid AI app|Off Grid AI Desktop)$/, '')
  // A not-supported answer is named by what was asked, as a task: "Undo deleting a chat".
  const asked =
    match.kind === 'flow'
      ? match.item.task
      : match.item.ask[0]!.replace(/\?$/, '').replace(
          /^(how (do|can) i|can i|can it|is there a way to|does it)\s+/i,
          ''
        )
  const what = asked.charAt(0).toUpperCase() + asked.slice(1)
  return where ? `${what} (${where.replace(/^On /, 'on ').replace(/^In /, 'in ')})` : what
}

/** How a guide answer says "pick one": the flow's id and its label. Apps show it as a row to tap. */
const pickMarker = (app: GuideApp, match: GuideFlowEntry): string =>
  `[[pick:${match.item.id}|${pickLabel(app, match)}]]`

export type GuideFlowOutcome =
  | { kind: 'flow'; match: GuideFlowMatch }
  | { kind: 'pick'; matches: GuideFlowMatch[] }
  | { kind: 'model' }

/** What the guide does with a question: one flow's steps, a short list to pick from, or the model. */
export function guideFlowOutcome(
  app: GuideApp,
  question: string,
  options: GuideAskOptions = {}
): GuideFlowOutcome {
  // A follow-up about a condition of the flow just shown is that condition's branch (18 Nov: "what
  // if we're not on the same Wi-Fi?" after the network scan went to the model, which answered Sync).
  const branch = options.after ? guideBranchFor(options.after, question, options.platform) : null
  if (branch) return { kind: 'flow', match: { ...branch, score: 1, coverage: 1 } }
  // "Why does it crash?" is a problem to work out, not a path to follow: the model answers it,
  // with the closest flows as facts, rather than a flow that only shares its words.
  if (TROUBLE.test(question)) return { kind: 'model' }
  const found = guideFindFlows(app, question, { ...options, max: PICK_MAX + 1 })
  if (found[0]?.meaning !== undefined) {
    const best = found[0]
    if (best.meaning! < MEANING_FLOOR) return { kind: 'model' }
    if (!found[1] || best.score - found[1].score >= MEANING_LEAD)
      return { kind: 'flow', match: best }
    return {
      kind: 'pick',
      matches: found.filter((m) => best.score - m.score <= MEANING_PICK_WITHIN).slice(0, PICK_MAX)
    }
  }
  const best = found[0]
  if (!best || best.coverage < SURE_COVERAGE) return { kind: 'model' }
  const next = found[1]
  if (!next || next.score < best.score * CLEAR_LEAD) return { kind: 'flow', match: best }
  return {
    kind: 'pick',
    matches: found.filter((m) => m.score >= best.score * PICK_WITHIN).slice(0, PICK_MAX)
  }
}

// ── The flow graph: conditions and follow-ups.

const entryById = (id: string): GuideFlowEntry | undefined => ENTRIES.find((e) => e.item.id === id)
const STOP = new Set([
  'the',
  'and',
  'both',
  'are',
  'with',
  'for',
  'you',
  'your',
  'has',
  'have',
  'must',
  'need',
  'needs',
  'be',
  'on',
  'in',
  'a',
  'an',
  'of',
  'to',
  'is',
  'it',
  'that',
  'this',
  'or'
])
const conditionWords = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/wi-?fi/g, 'wifi')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
/** "not", "different", "away": the question is about the condition failing. */
const NEGATED =
  /\b(not|no|don'?t|doesn'?t|isn'?t|aren'?t|without|different|another|other|away|outside|lack|missing)\b/i

/**
 * The branch a follow-up asks for: the `otherwise` of the condition of `afterId` that the question
 * says is not met, by the condition's own words. Null when the question is not about one.
 */
export function guideBranchFor(
  afterId: string,
  question: string,
  platform?: GuideFlowPlatform
): GuideFlowEntry | null {
  const prior = entryById(afterId)
  if (prior?.kind !== 'flow' || !prior.item.requires?.length || !NEGATED.test(question)) return null
  const asked = new Set(conditionWords(question))
  let best: { entry: GuideFlowEntry; share: number } | null = null
  for (const r of prior.item.requires) {
    const words = conditionWords(r.when)
    if (words.length === 0) continue
    const share = words.filter((w) => asked.has(w)).length / words.length
    const entry = entryById(r.otherwise)
    if (entry && visible(entry.item, platform) && share >= 0.5 && (!best || share > best.share))
      best = { entry, share }
  }
  return best?.entry ?? null
}

/** What to offer under a flow's answer: each condition's branch, then its follow-ups. */
export function guideFollowUps(
  app: GuideApp,
  id: string,
  platform?: GuideFlowPlatform
): Array<{ id: string; label: string }> {
  const entry = entryById(id)
  if (entry?.kind !== 'flow') return []
  const out: Array<{ id: string; label: string }> = []
  const seen = new Set<string>([id])
  for (const r of entry.item.requires ?? []) {
    const other = entryById(r.otherwise)
    if (!other || seen.has(other.item.id) || !visible(other.item, platform)) continue
    seen.add(other.item.id)
    out.push({ id: other.item.id, label: `Not ${r.when}? ${pickLabel(app, other)}` })
  }
  for (const n of entry.item.next ?? []) {
    const other = entryById(n)
    if (!other || seen.has(n) || !visible(other.item, platform)) continue
    seen.add(n)
    out.push({ id: n, label: pickLabel(app, other) })
  }
  return out.slice(0, 4)
}

/** The flow the latest guide answer in these texts showed, newest last; for `after`. */
export function guideLastFlowId(answers: string[]): string | undefined {
  for (let i = answers.length - 1; i >= 0; i--) {
    const m = /\[\[flow:([a-z0-9-]+)\]\]/i.exec(answers[i]!)
    if (m) return m[1]
  }
  return undefined
}

/**
 * The answer to a "how do I…" or "can it…" question, straight from checked flows: the app's own
 * labels in order, no model; or, when a few flows fit about as well, those to pick from as
 * [[pick:id|label]] lines. Null when no flow fits well enough; the model answers those.
 */
export function guideFlowAnswer(
  app: GuideApp,
  question: string,
  topics: Array<{ id: string }>,
  options: GuideAskOptions = {}
): string | null {
  const outcome = guideFlowOutcome(app, question, options)
  if (outcome.kind === 'model') return null
  if (outcome.kind === 'flow')
    return guideFlowText(app, outcome.match, new Set(topics.map((t) => t.id)), options.platform)
  return ['Which one?', ...outcome.matches.map((m) => pickMarker(app, m))].join('\n')
}

/** The steps for a flow the person picked from a list, by its id. Null for an id no longer known. */
export function guideFlowAnswerById(
  app: GuideApp,
  id: string,
  topics: Array<{ id: string }>,
  platform?: GuideFlowPlatform
): string | null {
  const entry = ENTRIES.find((e) => e.item.id === id)
  return entry ? guideFlowText(app, entry, new Set(topics.map((t) => t.id)), platform) : null
}

/** Flows found for a question, as facts for the model: the exact path, Free or Pro. */
export function guideFlowFacts(app: GuideApp, found: GuideFlowMatch[]): string {
  const lines = found.map((m) => {
    const where = WHERE[m.item.surface][app]
    if (m.kind === 'not-supported')
      return `- ${where ? `${where} ` : ''}${m.item.ask[0]}: not possible. ${m.item.answer} Instead: ${m.item.instead}`
    const f = m.item
    return `- ${where ? `${where} ` : ''}${f.task}: ${f.steps.map(sayStep).join(' → ')}. ${f.pro ? 'Pro.' : 'Free.'}${f.note ? ` ${f.note}` : ''}`
  })
  return [
    'Exact steps in the app (give them exactly as written, in this order; never other menus):',
    ...lines
  ].join('\n')
}
