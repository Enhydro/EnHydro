// Common mistakes the live check catches on its own, without the grammar model: confused words
// (their/there/they're, your/you're, its/it's, then/than, loose/lose, affect/effect), lowercase
// day and month names and acronyms, and "there is" before a plural. Each rule fires only in a
// frame where the mistake is near certain, gives the exact fix, and touches nothing else.
import type { Issue } from '../types'
import type { Rule } from './types'

function capitalizeLike(sample: string, word: string): string {
  return sample[0] && sample[0] !== sample[0].toLowerCase() ? word.charAt(0).toUpperCase() + word.slice(1) : word
}

function fix(
  text: string,
  re: RegExp,
  ruleId: string,
  replacement: (m: RegExpMatchArray) => string | null,
  message: (to: string) => string,
  /** Which capture group is the word to replace (0 = the whole match). */
  group = 0
): Issue[] {
  const out: Issue[] = []
  for (const m of text.matchAll(re)) {
    const word = m[group] as string
    const to = replacement(m)
    if (to === null) continue
    const start = (m.index ?? 0) + (group === 0 ? 0 : m[0].indexOf(word))
    out.push({
      span: [start, start + word.length],
      category: 'grammar',
      severity: 'warning',
      message: message(to),
      replacements: [capitalizeLike(word, to)],
      source: 'rules',
      ruleId
    })
  }
  return out
}

/** Nouns people own: "their car", never "there car". Only nouns, so "there first" stays alone. */
const OWNED =
  'own|car|cars|house|houses|home|homes|team|teams|family|families|friend|friends|kids|children|parents|mom|dad|' +
  'mother|father|dog|dogs|cat|phone|phones|job|jobs|money|office|company|companies|name|names|email|emails|' +
  'account|accounts|idea|ideas|product|products|customers|clients|business|website|app|data|life|lives|boss|manager'

/** Words that make "there" existential ("Is there car parking?"), so the next word isn't owned. */
const EXISTENTIAL_BEFORE = /\b(?:is|are|was|were|isn't|aren't|wasn't|weren't|be|been|being|get|go|went|over|in|out|from|up|down|here and)\s+$/i

export const theirThere: Rule = {
  id: 'their-there',
  group: 'grammar',
  check: ({ text }) => [
    // "their is a few things" → "there"
    ...fix(
      text,
      /\b(their)\s+(?:is|are|was|were|isn't|aren't|wasn't|weren't|has been|have been)\b/gi,
      'their-there',
      () => 'there',
      () => 'Did you mean "there"?',
      1
    ),
    // "there car", "there own" → "their" (not after "is there", "over there")
    ...fix(
      text,
      new RegExp(`\\b(there)\\s+(?:${OWNED})\\b`, 'gi'),
      'their-there',
      (m) => (EXISTENTIAL_BEFORE.test(text.slice(Math.max(0, (m.index ?? 0) - 14), m.index ?? 0)) ? null : 'their'),
      () => 'Did you mean "their" (belongs to them)?',
      1
    ),
    // "they're house" → "their"
    ...fix(text, new RegExp(`\\b(they[’']re)\\s+(?:${OWNED})\\b`, 'gi'), 'their-there', () => 'their', () => 'Did you mean "their" (belongs to them)?', 1),
    // "there going to" → "they're" (not "is there going to be")
    ...fix(
      text,
      /\b(there)\s+(?:going|coming|doing|trying|getting|making|planning)\s+to\b/gi,
      'their-there',
      (m) => (EXISTENTIAL_BEFORE.test(text.slice(Math.max(0, (m.index ?? 0) - 14), m.index ?? 0)) ? null : "they're"),
      () => 'Did you mean "they\'re" (they are)?',
      1
    ),
    // "their going to" → "they're"
    ...fix(
      text,
      /\b(their)\s+(?:going|coming|doing|trying|getting|making|planning)\s+to\b/gi,
      'their-there',
      () => "they're",
      () => 'Did you mean "they\'re" (they are)?',
      1
    ),
    // "on the way their." → "there": "their" always owns a next word, so it never ends a clause.
    ...fix(text, /\b(their)(?=\s*[.!?,;:]|\s*$)/gi, 'their-there', () => 'there', () => 'Did you mean "there" (a place)?', 1)
  ]
}

/** Things a reply is about: "you're message" is "your message". Misspellings too, so "you're mesage" is caught. */
const MESSAGED =
  'message|messages|mesage|messege|msg|question|questions|order|orders|file|files|feedback|reply|call|meeting|' +
  'plan|plans|request|invoice|password|address|number|document|documents|project|projects|photo|photos|help|work|time|email'

export const youreYour: Rule = {
  id: 'youre-your',
  group: 'grammar',
  check: ({ text }) =>
    fix(
      text,
      new RegExp(`\\b(you[’']re)\\s+(?:${OWNED}|${MESSAGED})\\b`, 'gi'),
      'youre-your',
      () => 'your',
      () => 'Did you mean "your" (belongs to you)?',
      1
    )
}

export const itsOwn: Rule = {
  id: 'its-own',
  group: 'grammar',
  check: ({ text }) => fix(text, /\b(it[’']s)\s+own\b/gi, 'its-own', () => 'its', () => 'Did you mean "its" (belongs to it)?', 1)
}

/**
 * "Its better to…" → "It's": only where "its" can't own the next word (a verb, an adverb, an article,
 * or "better" ending a comparison), so "its best feature" and "its own" stay alone.
 */
export const itsIts: Rule = {
  id: 'its-its',
  group: 'grammar',
  check: ({ text }) =>
    fix(
      text,
      /\b(its)\s+(?:been|not|a|an|going|getting|always|never|already|just|really|very|so|too|still|actually|probably|about|like|ok|okay|fine|true|possible|worth|better(?=\s+(?:to|than|if|that|now)\b|\s*[.,!?]))\b/gi,
      'its-its',
      () => "it's",
      () => 'Did you mean "it\'s" (it is)?',
      1
    )
}

/** "It's to long." → "too": "to" before an adjective that ends the clause (or "for"/"to") is "too". */
export const tooTo: Rule = {
  id: 'too-to',
  group: 'grammar',
  check: ({ text }) =>
    fix(
      text,
      /\b(to)\s+(?:long|late|much|many|big|small|early|hard|busy|soon|far|expensive|slow|fast|high|low|short|loud|hot|cold|tired|old|young)(?=\s*[.,!?;:]|\s*$|\s+(?:for|to)\b)/gi,
      'too-to',
      () => 'too',
      () => 'Did you mean "too" (more than enough)?',
      1
    )
}

/** "im going" → "I'm": "im" alone before a word that follows "I am". */
export const imIm: Rule = {
  id: 'im-im',
  group: 'grammar',
  check: ({ text }) =>
    fix(
      text,
      /\b(im)\s+(?:a|an|the|not|so|going|sure|in|at|on|here|home|fine|good|ok|okay|done|just|really|very|also|still|trying|working|looking|getting|coming|happy|sorry|glad|free|busy|tired|ready|back|out|off)\b/g,
      'im-im',
      () => "I'm",
      () => 'Did you mean "I\'m" (I am)?',
      1
    )
}

/** A missing apostrophe after a person: "i cant", "we dont". Only after a pronoun, where the
 *  word can't be the noun ("cant", "wont"). */
const CONTRACTIONS: Record<string, string> = {
  cant: "can't", dont: "don't", wont: "won't", didnt: "didn't", doesnt: "doesn't", isnt: "isn't",
  wasnt: "wasn't", couldnt: "couldn't", wouldnt: "wouldn't", shouldnt: "shouldn't", havent: "haven't"
}

export const missingApostrophe: Rule = {
  id: 'missing-apostrophe',
  group: 'grammar',
  check: ({ text }) =>
    fix(
      text,
      new RegExp(`\\b(?:i|you|we|they|he|she|it|who)\\s+(${Object.keys(CONTRACTIONS).join('|')})\\b`, 'gi'),
      'missing-apostrophe',
      (m) => CONTRACTIONS[(m[1] as string).toLowerCase()] ?? null,
      (to) => `Did you mean "${to}"?`,
      1
    )
}

/** Everyday verbs, for "can we moved" → "move". A list, so the base form is always right. */
const BASE_VERBS =
  'move ask call talk finish start push change schedule reschedule share book cancel confirm check review ' +
  'update plan discuss decide help join add use want try stop pick fix look work open close sign print ' +
  'email text reply answer follow order pay walk visit return turn jump watch listen wait stay accept ' +
  'explain arrange approve prepare deliver complete submit attend invite remind delay postpone'
const DOUBLED = new Set(['plan', 'stop'])
function pastOf(base: string): string[] {
  if (base === 'cancel') return ['cancelled', 'canceled']
  if (DOUBLED.has(base)) return [`${base}${base.slice(-1)}ed`]
  if (base.endsWith('e')) return [`${base}d`]
  if (/[^aeiou]y$/.test(base)) return [`${base.slice(0, -1)}ied`]
  return [`${base}ed`]
}
const BASE_OF = new Map(BASE_VERBS.split(' ').flatMap((b) => pastOf(b).map((p) => [p, b] as const)))

/** After "can", "will", "should" and the like the verb stays in its base form: "can we move". */
export const modalBaseForm: Rule = {
  id: 'modal-base-form',
  group: 'grammar',
  check: ({ text }) =>
    fix(
      text,
      /\b(?:can|could|will|would|shall|should|may|might|must)\s+(?:(?:i|you|we|they|he|she|it)\s+)?([a-z]+ed)\b/gi,
      'modal-base-form',
      (m) => BASE_OF.get((m[1] as string).toLowerCase()) ?? null,
      (to) => `After "can", "will" or "should", use "${to}".`,
      1
    )
}

/** "meet tomorrow's." → "tomorrow": a day word ending the clause owns nothing, so it takes no "'s". */
export const dayPossessive: Rule = {
  id: 'day-possessive',
  group: 'grammar',
  check: ({ text }) =>
    fix(
      text,
      /\b((?:tomorrow|today|tonight|yesterday)(?:[’']s|s))(?=\s*[.!?,;:]|\s*$)/gi,
      'day-possessive',
      (m) => (m[1] as string).replace(/[’']?s$/i, ''),
      (to) => `Did you mean "${to}"?`,
      1
    )
}

const COMPARATIVES =
  'better|worse|more|less|fewer|greater|bigger|smaller|faster|slower|higher|lower|larger|longer|shorter|older|younger|' +
  'easier|harder|cheaper|earlier|stronger|weaker|richer|poorer|smarter|safer|simpler|clearer|rather|other'

export const thenThan: Rule = {
  id: 'then-than',
  group: 'grammar',
  // "better then" → "than"; a comma or "and" before "then" is a sequence ("do more, then rest").
  check: ({ text }) =>
    fix(text, new RegExp(`\\b(?:${COMPARATIVES})\\s+(then)\\b`, 'gi'), 'then-than', () => 'than', () => 'Did you mean "than" (a comparison)?', 1)
}

export const looseLose: Rule = {
  id: 'loose-lose',
  group: 'grammar',
  // "They loose the dogs" (release) is a real verb, so a bare pronoun is not a verb slot here.
  check: ({ text }) => unique([
    // A verb slot: "will loose", "to loose", "loose weight" → "lose"
    ...fix(
      text,
      /\b(?:will|won't|to|can|can't|could|would|might|may|must|don't|didn't|doesn't|never|not|gonna)\s+(loose)\b(?!\s+(?:ends?|fit|change|thread|screw|leaf)\b)/gi,
      'loose-lose',
      () => 'lose',
      () => 'Did you mean "lose" (to not keep)?',
      1
    ),
    ...fix(text, /\b(loose)\s+(?:weight|track|money|sleep|interest|focus|the game|the match)\b/gi, 'loose-lose', () => 'lose', () => 'Did you mean "lose" (to not keep)?', 1),
    // An adjective slot: "a lose end", "too lose" → "loose"
    ...fix(text, /\b(lose)\s+(?:ends?|fit|change|connection|screws?|threads?|leaf|cannon)\b/gi, 'loose-lose', () => 'loose', () => 'Did you mean "loose" (not tight)?', 1),
    ...fix(text, /\b(?:too|very|so|came|come|comes|break|broke|cut)\s+(lose)\b(?!\s+(?:the|a|an|my|your|our|their|his|her|it|track|weight|money|sleep|interest|focus)\b)/gi, 'loose-lose', () => 'loose', () => 'Did you mean "loose" (not tight)?', 1)
  ])
}

/** One issue per span: two frames may match the same word ("will loose the game"). */
function unique(issues: Issue[]): Issue[] {
  const seen = new Set<string>()
  return issues.filter((i) => {
    const k = `${i.span[0]}:${i.span[1]}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

const OBJECTS = 'the|you|your|our|their|my|his|her|its|it|us|them|me|him|everyone|people|users|customers|sales|performance|results'

export const affectEffect: Rule = {
  id: 'affect-effect',
  group: 'grammar',
  check: ({ text }) => [
    // A verb slot before an object: "will effect the" → "affect" ("effect change" means cause, so not before change)
    ...fix(
      text,
      new RegExp(`\\b(?:will|won't|to|can|can't|could|would|might|may|does|did|doesn't|didn't|not|this|that|it)\\s+(effects?|effected)\\s+(?:${OBJECTS})\\b`, 'gi'),
      'affect-effect',
      (m) => {
        const w = (m[1] as string).toLowerCase()
        return w === 'effected' ? 'affected' : w === 'effects' ? 'affects' : 'affect'
      },
      (to) => `Did you mean "${to}" (to influence)?`,
      1
    ),
    // "side affects" is always "side effects".
    ...fix(text, /\bside\s+(affects?)\b/gi, 'affect-effect', (m) => ((m[1] as string).toLowerCase().endsWith('s') ? 'effects' : 'effect'), (to) => `Did you mean "${to}" (a result)?`, 1),
    // A noun slot: "an affect on" → "effect"
    ...fix(
      text,
      /\b(?:a|an|the|no|any|positive|negative|big|huge|little|great|significant|real|lasting|desired|net)\s+(affects?)\b(?=\s+(?:on|of)\b|[.,;!?]|$)/gim,
      'affect-effect',
      (m) => ((m[1] as string).toLowerCase().endsWith('s') ? 'effects' : 'effect'),
      (to) => `Did you mean "${to}" (a result)?`,
      1
    )
  ]
}

// March, May and August are also ordinary words; they are left alone.
const CALENDAR = 'monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|april|june|july|september|october|november|december'

export const calendarCapitals: Rule = {
  id: 'calendar-capitals',
  group: 'grammar',
  check: ({ text }) =>
    fix(
      text,
      // Lower case only, not part of an identifier, path or tag (friday.md, my_friday, /friday).
      new RegExp(`(?<![\\w./#@-])(?:${CALENDAR})s?(?![\\w/@-]|\\(|\\.[a-z])`, 'g'),
      'calendar-capitals',
      (m) => (m[0] as string).charAt(0).toUpperCase() + (m[0] as string).slice(1),
      (to) => `Day and month names take a capital: "${to}".`
    )
}

// Acronyms written in lower case ("tts", "llm"). Only ones that are never an ordinary word, so
// "ram", "rag" and "gif" stay out. The speller skips these words; this rule owns them.
const ACRONYMS = 'tts|stt|asr|llm|gpu|cpu|npu|api|url|uri|pdf|html|css|json|xml|yaml|sdk|ocr|ssd|usb|faq|csv|ssh|vpn|iot'

/** Lower-case acronyms (and their plurals) the speller leaves to `acronymCapitals`. */
export const LOWERCASE_ACRONYM = new RegExp(`^(?:${ACRONYMS})s?$`)

export const acronymCapitals: Rule = {
  id: 'acronym-capitals',
  group: 'grammar',
  check: ({ text }) =>
    fix(
      text,
      // Lower case only, not part of an identifier, path, tag or file name (tts.ts, /api, #llm).
      new RegExp(`(?<![\\w./#@-])(?:${ACRONYMS})s?(?![\\w/@-]|\\(|\\.[a-z])`, 'g'),
      'acronym-capitals',
      (m) => {
        const w = m[0] as string
        // A plural keeps its small "s" (apis → APIs); "css" is an acronym, not "cs" + s.
        const plural = w.endsWith('s') && LOWERCASE_ACRONYM.test(w.slice(0, -1))
        return plural ? `${w.slice(0, -1).toUpperCase()}s` : w.toUpperCase()
      },
      (to) => `Acronyms take capitals: "${to}".`
    )
}

// Nouns that end in "s" but are singular or uncountable.
const NOT_PLURAL = /(?:ss|us|is|news|series|species|physics|mathematics|analytics|economics|means|gas|lens|bus|plus|status|success|process|access|progress)$/i
const PLURAL_DETERMINERS = 'a few|few|several|many|some|two|three|four|five|six|seven|eight|nine|ten|lots of|a lot of|a couple of|a number of|a bunch of|plenty of|loads of|tons of|multiple|various|numerous|both'
const SINGULAR_AFTER_A = /^(?:few|lot|couple|number|bunch|variety|range|set|series|handful|dozen|host|total|pair|great|good|plenty|majority|minority|lot)$/i

export const thereIsAgreement: Rule = {
  id: 'there-is-agreement',
  group: 'grammar',
  check: ({ text }) => [
    // "there is a few things" → "there are"; "there was several" → "were"; "there's a few" → "there are"
    ...fix(
      text,
      new RegExp(`\\b(?:there|their)\\s*(is|was|[’']s)\\s+(?:${PLURAL_DETERMINERS})\\s+(\\w+)\\b`, 'gi'),
      'there-is-agreement',
      (m) => {
        const noun = m[2] as string
        if (!/s$/i.test(noun) || NOT_PLURAL.test(noun)) return null
        const verb = (m[1] as string).toLowerCase()
        return verb === 'was' ? 'were' : verb === 'is' ? 'are' : ' are'
      },
      (to) => `Agreement: the noun is plural, so "${to.trim()}".`,
      1
    ),
    // "there are a problem" → "there is" (not "a few", "a lot of", "a couple of")
    ...fix(
      text,
      /\b(?:there|their)\s+(are|were)\s+(?:a|an)\s+(\w+)\b(?!\s+of\b)/gi,
      'there-is-agreement',
      (m) => (SINGULAR_AFTER_A.test(m[2] as string) ? null : (m[1] as string).toLowerCase() === 'were' ? 'was' : 'is'),
      (to) => `Agreement: the noun is singular, so "${to}".`,
      1
    )
  ]
}

export const CONFUSABLE_RULES: Rule[] = [theirThere, youreYour, itsOwn, itsIts, tooTo, imIm, missingApostrophe, modalBaseForm, dayPossessive, thenThan, looseLose, affectEffect, calendarCapitals, acronymCapitals, thereIsAgreement]
