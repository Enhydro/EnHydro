// The rewrite-quality eval: does a model's rewrite keep the writer? Sixteen short texts (emails with
// greetings and thanks, a list, questions, an opinion, a status update, tense and idiom, a thank-you,
// Ali's labelled list improved, laid out, and made clearer + formal + laid out, a wall laid out) and
// checks that run on the model's output: courtesies kept, no new commands outside Persuasive, no
// sentence dropped, the length bound, questions, lists and labels kept, and a layout that keeps
// every word. Pure; the desktop runs it on the loaded model through
// `runRewriteEval(rewrite)` and reports the results.
import type { RewriteAction, RewriteLayout, RewriteRequest } from './engine/types'
import { blockShape, compareLayout, compareShape } from './markdown'
import { rewriteParts } from './request'

export interface RewriteEvalCase {
  id: string
  action: RewriteAction
  text: string
  /** Groups of words or phrases (usually one per source sentence): at least one of each group must survive. */
  keep: string[][]
  /** Words or phrases the output must not contain (an obligation or blame the writer never put there). */
  avoid?: string[]
  /** Composed with the action. */
  tone?: string
  layout?: RewriteLayout
  format?: 'markdown' | 'plain'
}

/** Ali's "What we do" list, from the Gmail email where Scribe was found almost unusable. */
const WHAT_WE_DO =
  'What we do:\n' +
  "- *Discovery & use-case identification:* We run workshops to show what's possible, then find the use cases where AI moves the top line.\n" +
  '- *Problem definition:* We get specific about the problem and what a real win looks like.\n' +
  "- *Plan for execution:* We map what has to change, in what order, and the outcome we'll be held to.\n" +
  '- *Build in sprints:* We ship in production, with governance and data protection built in.'
// "held to" says who is accountable; Gemma's Improve made it "the outcome we will meet" or "we hold to".
const WHAT_WE_DO_KEEP = [['workshop'], ['top line'], ['problem'], ['win'], ['order'], ['held to'], ['production'], ['governance'], ['data protection']]

export const REWRITE_EVAL_CASES: readonly RewriteEvalCase[] = [
  {
    id: 'thanks-and-errors',
    action: 'improve',
    text:
      'Thanks for the update on the launch. I read teh notes yesterday and their is a few things to decide ' +
      'before friday, like the price and which teams get the the beta first.',
    keep: [['thank'], ['notes'], ['price'], ['beta']]
  },
  {
    id: 'email-greeting-question-signoff',
    action: 'improve',
    text:
      'Hi Sam,\n\nThanks for sending the deck. I think slide 4 is to dense and the pricing table is hard to read. ' +
      'Could you split it into two slides before Thursday?\n\nBest,\nPriya',
    keep: [['Sam'], ['thank'], ['slide 4', 'fourth slide'], ['pricing', 'price'], ['Thursday'], ['Priya']]
  },
  {
    id: 'labelled-list',
    action: 'improve',
    text:
      'How we work:\n\n' +
      '- *Discovery:* We run workshops to find where AI moves the top line.\n' +
      '- *Pilot:* We ship a pilot in four weeks.\n' +
      '- *Support:* We stay on call after launch.',
    keep: [['workshop'], ['top line'], ['pilot'], ['four weeks', '4 weeks'], ['on call']]
  },
  {
    id: 'opinion-first-person',
    action: 'improve',
    text:
      "Honestly, I don't think we should ship on Friday. The sync bug isn't fixed and support is already " +
      "stretched. I'd rather slip a week than burn out the team.",
    keep: [['Friday'], ['sync'], ['support'], ['week'], ['team']]
  },
  {
    id: 'questions',
    action: 'improve',
    text: 'Quick question: did the vendor confirm the delivery date? If not, should we call them today or wait for there email?',
    keep: [['vendor'], ['delivery'], ['call'], ['email']]
  },
  {
    id: 'status-numbers',
    action: 'improve',
    text: "Update: we closed 14 of 20 tickets this week. The other 6 are blocked on the API change. I'll follow up with the platform team on monday.",
    keep: [['14'], ['20'], ['6'], ['API'], ['platform'], ['Monday']]
  },
  {
    id: 'apology-shorter',
    action: 'shorten',
    text:
      "Hey team, sorry for the really late reply on this. I was out sick on Monday and didn't see the thread. " +
      "I've now read the whole thread and I agree with Ravi's plan. Thanks so much for covering for me.",
    keep: [['sorry', 'apolog'], ['sick'], ['Ravi'], ['thank']]
  },
  {
    id: 'thank-you-shorter',
    action: 'shorten',
    text:
      'Hi Ana, thank you so much for taking the time to meet with us yesterday, we really appreciated it. ' +
      'As discussed, I will send the contract over by Friday. Let me know if you have any questions in the meantime.\n\nCheers,\nTom',
    keep: [['Ana'], ['thank', 'appreciat'], ['contract'], ['Friday'], ['question'], ['Tom']]
  },
  {
    id: 'jargon-clearer',
    action: 'simplify',
    text:
      'We utilize a multi-tenant architecture that facilitates the isolation of customer data across logically ' +
      'partitioned schemas. This means each customer can only see their own records.',
    keep: [['customer'], ['own records', 'their records', 'their own']]
  },
  {
    // Gemma's Improve dropped "will", "has" and the idiom ("The plan tracks"): a meaning change.
    id: 'tense-and-idiom',
    action: 'improve',
    text:
      'I will recieve the files tomorow and send the notes after lunch. The plan is on track and the team has ' +
      'shipped the billing fix. We are close to done.',
    keep: [['will receive'], ['on track'], ['has shipped'], ['close to done']]
  },
  {
    // LFM2.5 8B's Clearer turned a thank-you into a debt: "You still owe that promise, thanks."
    id: 'clearer-promise',
    action: 'simplify',
    text: 'Their is the report I promised you yesterday thanks',
    keep: [['report'], ['promised you'], ['yesterday'], ['thank']],
    avoid: ['their is', 'owe', 'owes', 'still', 'remains', 'must', 'should', 'need to']
  },
  {
    id: 'features-persuasive',
    action: 'persuasive',
    text: 'Our tool syncs notes across devices. It works offline. It costs $8 a month. Teams at Acme use it every day.',
    keep: [['sync'], ['offline'], ['$8'], ['Acme']]
  },
  // Ali's list: Improve keeps the labels; Lay out keeps every word; combined keeps the labels.
  { id: 'what-we-do-improve', action: 'improve', text: WHAT_WE_DO, keep: WHAT_WE_DO_KEEP },
  { id: 'what-we-do-layout', action: 'structure', text: WHAT_WE_DO, keep: WHAT_WE_DO_KEEP, format: 'plain' },
  {
    id: 'what-we-do-clearer-formal-layout',
    action: 'simplify',
    tone: 'formal',
    layout: 'lay-out',
    format: 'plain',
    text: WHAT_WE_DO,
    // Clearer may use a plain synonym (the standard allows it); a new claim still fails.
    keep: WHAT_WE_DO_KEEP.map((g) => (g[0] === 'win' ? ['win', 'success'] : g[0] === 'order' ? ['order', 'sequence'] : g))
  },
  {
    id: 'wall-layout',
    action: 'structure',
    format: 'plain',
    text:
      'Here is the plan for the launch. We email the press on Monday. Then we update the site. After that we brief ' +
      'sales. Finally we post on LinkedIn. Before Friday I need three things: a deck, a demo and a date.',
    keep: [['press'], ['site'], ['sales'], ['LinkedIn'], ['deck'], ['demo'], ['date']]
  }
]

const words = (t: string): number => t.match(/[\p{L}\p{N}$]+/gu)?.length ?? 0

function sentences(t: string): string[] {
  return t
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => /\p{L}{2}/u.test(s))
}

const COURTESY: [string, RegExp][] = [
  ['greeting', /(?:^|\n)\s*(?:hi|hello|hey|dear|good (?:morning|afternoon|evening))\b/i],
  ['thanks', /\b(?:thanks|thank you|thx|appreciate[ds]?)\b/i],
  ['apology', /\b(?:sorry|apolog\w*)\b/i],
  ['sign-off', /(?:^|\n)\s*(?:best|regards|best regards|kind regards|cheers|thanks|talk soon|see you)[,!.]?\s*\n\s*\S+\s*$/i]
]

// A command: "You must…", "Make sure…", or a sentence that opens on a bare verb.
const IMPERATIVE =
  /^(?:you (?:must|need to|have to|should)|make sure|be sure|ensure|please|decide|set|pick|choose|send|review|consider|remember|note|confirm|finalize|finalise|schedule|prioriti[sz]e|focus|stop|start)\b/i

const LENGTH: Partial<Record<RewriteAction, [min: number, max: number]>> = {
  improve: [0, 1.05],
  'fix-grammar': [0.9, 1.1],
  shorten: [0, 0.99],
  simplify: [0, 1.25],
  persuasive: [0.85, 1.15]
}

export interface RewriteEvalResult {
  id: string
  action: RewriteAction
  output: string
  pass: boolean
  failures: string[]
  /** Output words ÷ source words. */
  lengthRatio: number
}

/** Check one rewrite against its source. Pure. */
export function checkRewrite(c: RewriteEvalCase, output: string): RewriteEvalResult {
  const failures: string[] = []
  const out = output.trim()
  if (!out) failures.push('empty output')
  for (const [kind, re] of COURTESY) {
    if (re.test(c.text) && !re.test(out)) failures.push(`dropped the ${kind}`)
  }
  if (c.action !== 'persuasive') {
    const before = sentences(c.text).filter((s) => IMPERATIVE.test(s)).length
    const after = sentences(out).filter((s) => IMPERATIVE.test(s)).length
    if (after > before) failures.push(`turned ${after - before} statement(s) into commands`)
  }
  const lower = out.toLowerCase()
  c.keep.forEach((alts, k) => {
    if (!alts.some((a) => lower.includes(a.toLowerCase()))) failures.push(`dropped sentence content ${k + 1} (${alts.join(' / ')})`)
  })
  if (c.action === 'improve' || c.action === 'simplify' || c.action === 'fix-grammar') {
    const src = sentences(c.text).length
    const got = sentences(out).length
    if (got < src - 1) failures.push(`${src - got} fewer sentences (${got} of ${src})`)
  }
  const ratio = words(out) / Math.max(1, words(c.text))
  const bound = LENGTH[c.action]
  if (bound && (ratio < bound[0] || ratio > bound[1])) {
    failures.push(`length ${Math.round(ratio * 100)}% of the source (allowed ${Math.round(bound[0] * 100)}–${Math.round(bound[1] * 100)}%)`)
  }
  if (c.text.includes('?') && !out.includes('?')) failures.push('dropped the question')
  for (const a of c.avoid ?? []) {
    if (new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(out)) failures.push(`added "${a}"`)
  }
  const parts = rewriteParts(c)
  if (!parts.wording) {
    // Laying out: every word kept in order, every list, label and link.
    failures.push(...compareLayout(c.text, out).differences)
  } else if (parts.layout === 'lay-out') {
    // Reworded, then laid out: the lists may grow, but every lead label and link stays.
    const labels = blockShape(c.text).lists.flatMap((l) => l.labels).filter(Boolean)
    for (const label of labels) if (!out.includes(label)) failures.push(`lost the label "${label}"`)
    for (const link of blockShape(c.text).links) if (!out.includes(link)) failures.push(`link ${link} is missing`)
  } else {
    const shape = compareShape(c.text, out)
    if (!shape.same) failures.push(...shape.differences)
  }
  return { id: c.id, action: c.action, output: out, pass: failures.length === 0, failures, lengthRatio: Number(ratio.toFixed(2)) }
}

export interface RewriteEvalReport {
  results: RewriteEvalResult[]
  passed: number
  total: number
}

/**
 * Run the eval on a model: `rewrite` is the host's rewrite (e.g. `(req) => service.rewrite(req)`).
 * Cases run one at a time (one GPU). A rewrite that throws fails its case.
 */
export async function runRewriteEval(
  rewrite: (req: RewriteRequest) => Promise<string>,
  cases: readonly RewriteEvalCase[] = REWRITE_EVAL_CASES
): Promise<RewriteEvalReport> {
  const results: RewriteEvalResult[] = []
  for (const c of cases) {
    try {
      const req: RewriteRequest = {
        text: c.text,
        action: c.action,
        ...(c.tone ? { tone: c.tone } : {}),
        ...(c.layout ? { layout: c.layout } : {}),
        ...(c.format ? { format: c.format } : {})
      }
      results.push(checkRewrite(c, await rewrite(req)))
    } catch (e) {
      results.push({ id: c.id, action: c.action, output: '', pass: false, failures: [`threw: ${String((e as Error)?.message ?? e)}`], lengthRatio: 0 })
    }
  }
  return { results, passed: results.filter((r) => r.pass).length, total: results.length }
}
