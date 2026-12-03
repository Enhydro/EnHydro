// The Scribe writing standard: one standard for every rewrite and every review, in the writer's
// own voice. Distilled from three editing disciplines: cut AI slop while keeping the writer's
// voice; write benefits to "you", specifically, in short active sentences (Bly and Ogilvy); lead
// with the point and prove it.
//
// It lives here as DATA (the word and phrase tables the review rules use) and as PROMPT TEXT (the
// block every rewrite prompt starts with). Both come from the same tables, so a word banned in
// review is banned in rewrites too. The prompt text is a constant: identical bytes on every call,
// so the model's prompt cache reuses it, and short enough (~300 tokens) for small models to follow.

/** Banned words and the plain word to use instead ('' = cut it). Base forms; rules inflect them. */
export const SLOP_WORDS: Readonly<Record<string, string>> = {
  delve: 'dig into',
  foster: 'build',
  leverage: 'use',
  utilize: 'use',
  facilitate: 'help',
  empower: 'let',
  streamline: 'simplify',
  robust: 'strong',
  'cutting-edge': 'new',
  'game changer': '',
  tapestry: 'mix',
  realm: 'area',
  beacon: 'example',
  multifaceted: 'complex',
  meticulous: 'careful',
  intricate: 'detailed',
  paramount: 'most important',
  transformative: 'big',
  elevate: 'improve',
  embark: 'start',
  supercharge: 'speed up',
  harness: 'use',
  'ever-evolving': 'changing',
  pivotal: 'key',
  crucial: 'important',
  vital: 'important',
  testament: 'proof',
  landscape: 'market',
  underscore: 'show',
  showcase: 'show',
  unlock: 'open',
  reimagine: 'rethink',
  synergies: '',
  holistic: 'whole',
  'best-in-class': ''
}

/** Verbs among SLOP_WORDS: their -s/-ed/-ing forms are banned too, and the fix is inflected. */
export const SLOP_VERBS: ReadonlySet<string> = new Set([
  'delve',
  'foster',
  'leverage',
  'utilize',
  'facilitate',
  'empower',
  'streamline',
  'elevate',
  'embark',
  'supercharge',
  'harness',
  'underscore',
  'showcase',
  'unlock',
  'reimagine'
])

export interface PhraseFix {
  /** A regex source, matched case-insensitively at word boundaries. */
  pattern: string
  message: string
  /** The replacement; '' cuts the phrase (with a trailing comma and space). null: no mechanical fix. */
  fix: string | null
}

/** Phrases that delay the point. */
export const EMPTY_PHRASES: readonly PhraseFix[] = [
  { pattern: "it(?:'s| is) worth noting(?: that)?", message: 'Empty phrase. Cut it and make the point.', fix: '' },
  { pattern: "it(?:'s| is) important to note(?: that)?", message: 'Empty phrase. Cut it and make the point.', fix: '' },
  { pattern: 'at the end of the day', message: 'Empty phrase. Cut it.', fix: '' },
  { pattern: 'when it comes to', message: 'Empty phrase. Say "for" or "about", or start with the subject.', fix: 'for' },
  { pattern: "in today's (?:world|fast-paced world|digital age)", message: 'Empty phrase. Cut it.', fix: '' },
  { pattern: 'the reality is(?: that)?', message: 'Empty phrase. State the fact.', fix: '' },
  { pattern: 'the truth is(?: that)?', message: 'Empty phrase. State the fact.', fix: '' },
  { pattern: 'going forward', message: 'Empty phrase. Cut it, or name when.', fix: '' },
  { pattern: 'moving forward', message: 'Empty phrase. Cut it, or name when.', fix: '' },
  { pattern: 'at its core', message: 'Empty phrase. Cut it.', fix: '' },
  { pattern: "let's dive in", message: 'Warm-up. Cut it and start with the point.', fix: '' },
  { pattern: "here's the thing", message: 'Warm-up. Cut it and start with the point.', fix: '' },
  {
    pattern: "(?:what|the part) (?:most people|everyone|nobody) (?:miss(?:es)?|gets? wrong|skips?|tells you)",
    message: 'Faux-insight setup. Make the claim on its own.',
    fix: null
  },
  {
    pattern: '(?:might|may|could) (?:potentially|possibly|perhaps)',
    message: 'Double hedge. Keep one word, or none if you are sure.',
    fix: null
  }
]

/** "Studies show" with no source. */
export const WEASEL_PHRASES: readonly string[] = [
  'studies (?:show|have shown|suggest|prove)',
  'research (?:shows|has shown|suggests|proves)',
  'experts (?:agree|say|believe)',
  'many (?:argue|believe|say)',
  'some (?:say|argue)',
  'critics (?:say|argue)',
  'industry reports (?:suggest|show)',
  "it(?:'s| is) widely (?:believed|accepted|known)",
  'widely regarded as'
]

/** Openers that announce a summary of what the reader just read. */
export const SUMMARY_OPENERS: readonly string[] = [
  'in conclusion',
  'in summary',
  'to sum up',
  'to summarize',
  'to conclude',
  'all in all',
  'overall',
  'ultimately'
]

/** Trailing "-ing" commentary: ", highlighting the team's commitment to ...". */
export const ING_ANALYSIS: readonly string[] = [
  'highlighting',
  'underscoring',
  'reflecting',
  'showcasing',
  'emphasizing',
  'emphasising',
  'demonstrating',
  'signaling',
  'signalling',
  'illustrating',
  'cementing',
  'solidifying',
  'reinforcing',
  'marking'
]

/**
 * Chat shorthand and what it stands for. These are words, not typos: the speller never flags them
 * (it offered "plus" for "pls", "the" for "thx", "limo" for "imo"). The review suggests spelling
 * them out, as style; the live check stays quiet. '' = known, nothing to suggest ("FYI" reads fine).
 */
export const CHAT_SHORTHAND: Readonly<Record<string, string>> = {
  pls: 'please',
  plz: 'please',
  thx: 'thanks',
  thnx: 'thanks',
  tx: 'thanks',
  ty: 'thank you',
  btw: 'by the way',
  u: 'you',
  ur: 'your',
  imo: 'in my opinion',
  imho: 'in my opinion',
  idk: "I don't know",
  lmk: 'let me know',
  tbh: 'to be honest',
  afaik: 'as far as I know',
  iirc: 'if I remember correctly',
  np: 'no problem',
  msg: 'message',
  rn: 'right now',
  fyi: '',
  asap: '',
  eod: '',
  eta: '',
  ooo: '',
  wfh: '',
  tbd: '',
  lol: ''
}

export const STANDARD_LIMITS = {
  /** A sentence over this many words is flagged in review. */
  longSentenceWords: 25,
  /** "Long" for the run rule: more than this many words. */
  runSentenceWords: 20,
  /** This many long sentences in a row is flagged. */
  longRun: 3,
  /** Em dashes in one paragraph that make a cluster. */
  dashCluster: 2,
  /** "You" should outnumber "we/I" by this much in text that addresses a reader. */
  youToWe: 2
} as const

const banned = Object.keys(SLOP_WORDS).join(', ')

/**
 * The standard as the opening block of every rewrite, companion and review prompt. Byte-stable.
 * These rules hold in every mode: the writer's voice, meaning and order, and no slop. Reader-first
 * rewriting ("you", benefit first, leading with the point) is Persuasive only; in Improve it turned
 * a thank-you note into a list of commands.
 */
export const WRITING_STANDARD =
  "Writing rules. Apply them inside the task below, in the writer's own voice. Never invent facts, names or numbers.\n" +
  "1. Keep the writer's voice: their words, their person (I, we, you), their mood, bluntness, humour and real doubt. " +
  'A statement stays a statement; never turn it into a command.\n' +
  "2. Keep every sentence's meaning and every claim as the writer made it: synonyms are fine, new claims are not " +
  '("moves the top line" never becomes "drives revenue growth"). Keep who does what to whom, and who answers ' +
  'for what ("the outcome we\'ll be held to" never becomes "the outcome we meet"). Never add a number the text does not have.\n' +
  '3. Keep greetings, thanks, sign-offs, questions and every ask. Keep the order unless a sentence is unclear.\n' +
  '4. Make the minimum effective edit: fix errors, cut filler, prefer short active sentences and direct verbs ' +
  '("decided", not "made a decision"; "is", not "serves as").\n' +
  `5. No AI tells. Never use: ${banned}. ` +
  'No "it\'s worth noting", "at the end of the day", "when it comes to", "in order to", "going forward". ' +
  'No "not X, it\'s Y", "what most people miss", colon reveals, trailing "-ing" commentary, ' +
  '"studies show" without a source, rhetorical questions, mic-drop endings, stacked fragments, ' +
  'em dashes, curly quotes, exclamation stacks, emoji in work writing, or hedges like "might potentially".'

/**
 * Added after WRITING_STANDARD for the Persuasive mode only: reader-first, benefit-first, and
 * allowed to reorder, but never to add a sentence (a benefit lead-in and a closer took a 21-word
 * source to 162%). Byte-stable.
 */
export const PERSUASIVE_STANDARD =
  "Persuasive mode. Here, and only here, you may reorder and reframe the text's own sentences for the reader. " +
  'Lead with the point. Write to the reader as "you", about twice as often as "we" or "I". For each claim, ask ' +
  '"so what does the reader get?" and reword that same sentence to say the benefit, not the feature. Add no new ' +
  'sentence: no lead-in, no closer, no ask the text does not have. Keep the length within about 15% of the ' +
  'original. Be specific with the names, numbers and dates the text has; cut sentences that would fit any ' +
  "company. Still keep the thanks, every ask and the meaning. Use only facts in the text."


/**
 * Every mode but Structure: lists and links come back exactly (compareShape checks that); prose
 * may be reworded, and Persuasive may reorder it. Byte-stable; follows WRITING_STANDARD.
 */
export const KEEP_SHAPE =
  'The text is Markdown. Keep every list exactly: the same items in the same order and list type, each ' +
  'lead label (like **Label:** or *Label:*) word for word with its emphasis. Keep every link and its URL. ' +
  'Rewrite only the wording inside list items. Keep paragraph breaks unless the task asks you to reorder. ' +
  'Never add a list, a heading or bold the text does not have.'

/**
 * Laying out: the layout changes, the words never do. No "lead with the point" (that reorders), no
 * joining words (that rewords). Laid-out text is checked word for word afterwards (see
 * `compareLayout`), so this is the prompt's half of the rule. Byte-stable.
 */
export const STRUCTURE_STANDARD =
  'Lay out this text for easy reading. Change only the layout: line breaks, blank lines and list markers. ' +
  'Keep every word exactly as written, in the same order, with its spelling, capitals and punctuation. ' +
  'Do not reword, reorder, add or drop a word; you may drop "and" or "or" before the last item of a list ' +
  'you make. Keep every existing list, every lead label (like *Label:* or **Label:**) word for word with ' +
  'its emphasis, all emphasis and every link. Keep a list tight: one item per line, no blank lines between ' +
  'items. Break a paragraph of more than 4 sentences into paragraphs of 2 to 4 sentences that belong ' +
  'together. Turn 3 or more parallel items written inline into "- " bullets, or "1. " for steps; never ' +
  'force prose into bullets when two sentences read better. No headings, no new bold, no emoji.'

/** How Structure output is written, per target. */
export const STRUCTURE_FORMAT: Readonly<Record<'markdown' | 'plain', string>> = {
  markdown: 'Format: Markdown (the field renders it): "- " bullets, "1. " steps, blank lines between paragraphs.',
  plain:
    'Format: plain text (the field shows Markdown as symbols): "- " bullets, "1. " steps, no new * or #, ' +
    'real line breaks, a blank line between paragraphs.'
}
