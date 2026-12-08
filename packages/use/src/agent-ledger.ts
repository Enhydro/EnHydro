/**
 * Bookkeeping the harness owns, so the small models only make choices:
 *
 *   ledger   which plan steps are done. The evaluator's continue(n) moves the plan one step at a
 *            time; a jump over a step needs that step's check met on the page, and a move back
 *            needs proof the step came undone. Done steps stay ✓ in CHECKS on later pages.
 *   gate     a submit-like action (Submit, Save, Send, Pay, Next, Enter in a field) does not run
 *            while a field in its form is empty, left on a default the goal names, or not set to
 *            the value the plan asks for. The actor is told which fields, in PAST.
 *   history  PAST is the entries of the whole run that matter for the current step, picked by a
 *            ranker, plus the newest ones; not only the last 10.
 */
import {
  evaluateCheck,
  fieldValue,
  parseCheck,
  parsedLines,
  pickedPastLines,
  typedCheck,
  unquoteLines,
  type AgentPlanStep,
  type SnapshotLine
} from './agent-contract'
import type { AgentAction } from './agent-grammar'
import type { PageLineScorer } from './agent-page-view'

// ---------- ledger ----------

export interface LedgerMove {
  /** The current step after the move. */
  readonly current: number
  /** Why the move differs from what the evaluator asked, for the guard log. */
  readonly note?: string
}

/**
 * Where continue(asked) may move the plan. done is updated in place.
 * - asked = current: stay.
 * - asked > current: the current step is done (the evaluator vouches for it) unless its field or
 *   checkbox is seen with the wrong value; each further step is passed unless its check is seen
 *   unmet, or it sends something and was not done.
 * - asked < current: only when that step's check is seen unmet now; steps from there are undone.
 */
export function ledgerMove(
  plan: readonly AgentPlanStep[],
  current: number,
  asked: number,
  snapshot: string,
  done: Set<number>
): LedgerMove {
  if (asked === current) return { current }
  if (asked > current) {
    // A field or checkbox seen with the wrong value is not done. A text, address or heading may be
    // gone by now (a toast, a page left behind), so for those the evaluator's word stands.
    const kind = parseCheck(typedCheck(plan[current - 1]?.check, snapshot))?.kind
    if ((kind === 'field' || kind === 'checked') && evaluateCheck(plan[current - 1]?.check, snapshot) === false) {
      return { current, note: `kept step ${current}: its field is not set on the page` }
    }
    if (stepUnset(plan[current - 1]?.title ?? '', snapshot)) {
      return { current, note: `kept step ${current}: the page shows fewer than it adds` }
    }
    done.add(current)
    let to = current + 1
    while (to < asked) {
      // Passed: met on the page, done before, or a check the page cannot test (the evaluator's word
      // stands, as for the current step), but never a step that sends: that needs a real send.
      // An untestable check held the plan at "search" while the booking was already made (25 Nov).
      const met = stepUnset(plan[to - 1]?.title ?? '', snapshot) ? false : evaluateCheck(plan[to - 1]?.check, snapshot)
      const sends = SEND_STEP.test(plan[to - 1]?.title ?? '')
      if (!done.has(to) && (met === false || (met === null && sends))) break
      done.add(to)
      to += 1
    }
    return to === asked ? { current: to } : { current: to, note: `held at step ${to}: asked for ${asked}, step ${to} is not done` }
  }
  if (evaluateCheck(plan[asked - 1]?.check, snapshot) !== false) {
    return { current, note: `kept step ${current}: step ${asked} is done` }
  }
  for (const n of [...done]) if (n >= asked) done.delete(n)
  return { current: asked, note: `back to step ${asked}: its check is no longer met` }
}

/** A plan step whose work is sending something: done only after a real send. */
export const SEND_STEP = /^(send|sending|email|e-mail|mail|message|tell|telling|notify|reply|forward|share)\b/i

// ---------- gate ----------

const COMMIT =
  /\b(submit|search|find|save|send|post|publish|confirm|place order|order|pay|checkout|check out|book|reserve|buy|purchase|create|add|apply|register|sign up|subscribe|next|continue|finish|done|update|request)\b/i
/** A submit button, or one that changes a record ("Rebook free of charge", "Change to this flight"). */
const COMMIT_OR_CHANGE = new RegExp(`${COMMIT.source}|\\b(rebook|change|move|claim|file)\\b`, 'i')
const FIELD = /^(textbox|combobox|spinbutton|checkbox|radio)$/
const REQUIRED = /\*\s*$|\(required\)|\brequired\b/i
/**
 * A field that names the record a form acts on (booking reference, order number, PNR): empty, the
 * form acts on nothing. A site seldom marks it required, it just answers "not found" (26 Nov,
 * flight_cancelled run 5: Claims opened by URL, the reference blank, the claim never filed).
 */
/** A box that asks for an identifier: "Plate number", "Account ID", "Member code". */
export const IDENTIFIER = /\b(number|no|id|code|plate|account|licen[cs]e|registration|reg)\b/i
const RECORD_KEY = /\b(reference|ref|pnr|confirmation (code|number)|(booking|order|ticket|case|claim|tracking|reservation) (code|number|no|id))\b/i

function label(name: string): string {
  return name.replace(REQUIRED, '').replace(/\*/g, '').trim()
}

/**
 * A field's name: its own, else the text just before it at its level, a <label> not tied to its
 * input (25 Nov: the airline's From / To / Date had no accessible names, so the gate missed them).
 */
function fieldName(field: SnapshotLine, lines: readonly SnapshotLine[]): string {
  if (field.name) return field.name
  const at = lines.indexOf(field)
  for (let i = at - 1; i >= Math.max(0, at - 3); i--) {
    const line = lines[i]
    if (!line || line.indent < field.indent) break
    if (line.indent > field.indent) continue
    if (line.role && FIELD.test(line.role)) break
    const text = (line.name || (/:\s*(.+)$/.exec(line.text)?.[1] ?? '')).replace(/^"|"$/g, '').trim()
    if (text) return text
  }
  return ''
}

/** The value a field shows: text, the selected option, or checked / unchecked. */
function shownValue(line: SnapshotLine, lines: readonly SnapshotLine[]): string {
  if (line.role === 'checkbox') return /\[checked\]/.test(line.flags ?? '') ? 'checked' : ''
  const own = fieldValue(line)
  if (own || line.role !== 'combobox') return own
  const at = lines.indexOf(line)
  for (let i = at + 1; i < lines.length && (lines[i]?.indent ?? 0) > line.indent; i++) {
    const option = lines[i]
    // Option lines carry no ref, so their name is read from the text.
    if (option && /\[selected\]/.test(option.text)) return option.name || (/"([^"]+)"/.exec(option.text)?.[1] ?? '')
  }
  return ''
}

/** The lines under line (its subtree). */
function subtree(lines: readonly SnapshotLine[], at: number): SnapshotLine[] {
  const head = lines[at]
  const out: SnapshotLine[] = []
  for (let i = at + 1; i < lines.length && (lines[i]?.indent ?? 0) > (head?.indent ?? 0); i++) out.push(lines[i] as SnapshotLine)
  return out
}

/** The fields of the form the control at index belongs to: the nearest ancestor that holds fields,
 *  short of the page root. */
function formFields(lines: readonly SnapshotLine[], at: number): SnapshotLine[] {
  const isField = (l: SnapshotLine): boolean => Boolean(l.ref && l.role && FIELD.test(l.role) && !/\[disabled\]/.test(l.flags ?? ''))
  let indent = lines[at]?.indent ?? 0
  for (let i = at - 1; i >= 0; i--) {
    const line = lines[i]
    if (!line || line.indent >= indent) continue
    indent = line.indent
    const below = subtree(lines, i)
    // Another submit-like button in here: this is past the control's own form (a page of sections).
    const other = below.some((l) => l !== lines[at] && l.role === 'button' && COMMIT.test(l.name ?? ''))
    const fields = below.filter(isField)
    if (fields.length) return other ? [] : fields
    if (other) return []
  }
  // No form around the control: nothing to wait for. The whole page is not its form (an "Add one
  // checked bag" button was held for the seat grid beside it, a header search box for "Add to cart").
  return []
}

/** The options listed under a dropdown. */
function comboOptions(field: SnapshotLine, lines: readonly SnapshotLine[]): string[] {
  const out: string[] = []
  const at = lines.indexOf(field)
  for (let i = at + 1; i < lines.length && (lines[i]?.indent ?? 0) > field.indent; i++) {
    const line = lines[i]
    const name = line?.name || (/^\s*- '?option "([^"]+)"/.exec(line?.text ?? '')?.[1] ?? '')
    if (name) out.push(name)
  }
  return out
}

/**
 * select(ref,"London") on a dropdown whose options read "London (LON)": the one option the value
 * names, as a rewritten line; null when the value is already an option, or names none or several.
 * A dropdown takes exact option text, so the short name timed out five times (25 Nov).
 */
export function selectOption(line: string, snapshot: string): string | null {
  const m = /^(\s*select\(\s*([\w-]+)\s*,\s*)"((?:[^"\\]|\\.)*)"/.exec(line)
  if (!m) return null
  const [, head, ref, raw] = m
  const want = (raw ?? '').replace(/\\"/g, '"').trim().toLowerCase()
  const lines = parsedLines(snapshot)
  const field = lines.find((l) => l.ref === ref && l.role === 'combobox')
  if (!field || !want) return null
  const options = comboOptions(field, lines)
  if (options.some((o) => o.toLowerCase() === want)) return null
  const named = options.filter((o) => {
    const full = o.toLowerCase()
    return full.replace(/\s*\(.*\)\s*$/, '').trim() === want || full.includes(want)
  })
  if (named.length !== 1) return null
  const option = named[0]!.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  return `${head}"${option}"${line.slice(m[0].length)}`
}

/** Whether the goal names an option: its text, or its text before a code in brackets ("London (LON)"). */
function inGoal(goal: string, option: string): boolean {
  const g = goal.toLowerCase()
  const full = option.toLowerCase().trim()
  let head = full
  if (full.endsWith(')')) {
    const open = full.lastIndexOf('(')
    if (open !== -1 && !full.slice(open + 1, -1).includes('(')) {
      head = full.slice(0, open).trim()
    }
  }
  return [full, head].some((t) => t.length >= 3 && new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(g))
}

function mentions(goal: string, words: string): boolean {
  const escaped = words.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return words.length >= 4 && new RegExp(`\\b${escaped}\\b`).test(goal.toLowerCase())
}

/**
 * Why a submit-like action must wait: the fields of its form that are empty though required or
 * named in the goal, still on a value the goal does not name, or not the value a plan step sets.
 * Empty when the action is not submit-like or the form is complete.
 */
/**
 * What the task requires, written once from the first plan and never changed by a re-plan: the form
 * values the task or its source names (a plan step may say where a value goes, never invent one),
 * and whether something must be sent. Every level reads these, not its own plan (25 Nov: a re-plan
 * wrote "Set Sort to Price", then "Departure time", and the gate held every search for each).
 */
export interface TaskFacts {
  readonly checks: readonly string[]
  readonly send: boolean
  /** The task's own sentence asking for the send, when it has one: the step a plan without it gets. */
  readonly sendAsk?: string
}

const MONTH_NAMES = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const DAY_MONTH = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH_NAMES.join('|')}|${MONTH_NAMES.map((m) => m.slice(0, 3)).join('|')})\\b\\.?`, 'gi')

/** "11 December" in a text, as "11 december" (month spelled out), in order. */
function dayMonths(text: string): string[] {
  return [...text.matchAll(DAY_MONTH)].map((m) => {
    const month = MONTH_NAMES.find((name) => name.startsWith((m[2] ?? '').toLowerCase().slice(0, 3))) ?? ''
    return `${+(m[1] ?? 0)} ${month}`
  })
}

/**
 * A plan step's date is the task's: the task names one date and the step another, so the step takes
 * the task's (25 Nov, run 10: "Search ... on 25 November 2026", today's date from the Known line,
 * for an 11 December flight; the whole run searched the wrong day). The "Known: today is" part of the
 * task is not a date the task asks for.
 */
export function taskDates(plan: readonly AgentPlanStep[], task: string): AgentPlanStep[] {
  const asked = [...new Set(dayMonths(task.replace(/\bKnown:[^\n]*$/i, '').replace(/\btoday is [^;.]*/gi, '')))]
  if (asked.length !== 1) return [...plan]
  const want = asked[0]!
  const [day, month] = want.split(' ')
  const fix = (text: string): string =>
    text.replace(DAY_MONTH, (all, d, m) => {
      const said = `${+d} ${MONTH_NAMES.find((name) => name.startsWith(String(m).toLowerCase().slice(0, 3)))}`
      return said === want ? all : `${day} ${month!.charAt(0).toUpperCase()}${month!.slice(1)}`
    })
  return plan.map((step) => ({ ...step, title: fix(step.title), check: step.check ? fix(step.check) : step.check }))
}

/** The sentence of a task that asks to send something to someone (an address or a named desk). */
export function sendAsk(task: string): string | undefined {
  const trimEdge = (s: string): string => {
    const t = s.trim()
    let start = 0
    while (start < t.length && (t[start] === '(' || t[start] === '"' || t[start] === "'")) start += 1
    let end = t.length
    while (end > start && (t[end - 1] === ')' || t[end - 1] === '"' || t[end - 1] === "'")) end -= 1
    return t.slice(start, end).trim()
  }
  const sentences = task.split(/(?<=[.!?])\s+|\n+/).map(trimEdge)
  // A person named after the verb is someone to write to as well ("tell Priya the new flight"):
  // without it a run that never wrote ended in "success" (26 Nov, flight_cancelled runs 13-14).
  const person = /\b(?:[Tt]ell|[Ee]-?mail|[Nn]otify|[Mm]essage|[Ll]et)\s+([A-Z][a-z]+)\b/
  return sentences.find(
    (t) => /\b(send|e-?mail|tell|notify|forward|reply|message|let)\b/i.test(t) && (/@|\b(desk|team|office|manager)\b/i.test(t) || person.test(t)) && t.length <= 200
  )
}

export function taskFacts(task: string, plan: readonly AgentPlanStep[], seen = ''): TaskFacts {
  // The task alone (its source email is quoted in it): a value a page shows is not one the task asks
  // for (25 Nov: "Price" and "Departure time" both on the results page, each held Search in turn).
  void seen
  const source = task
  const byName = new Map<string, string>()
  const conflicting = new Set<string>()
  for (const step of plan) {
    const check = parseCheck(step.check)
    const keep =
      (check?.kind === 'field' && (check.value === '' || inGoal(source, check.value))) || check?.kind === 'checked'
    if (!check || !keep || !step.check) continue
    const name = check.name
    if (byName.has(name) && byName.get(name) !== step.check) conflicting.add(name)
    byName.set(name, step.check)
  }
  for (const name of conflicting) byName.delete(name)
  // The task decides a send is needed, not the plan (25 Nov, run 5: a plan with no send step, the
  // run ended "success" with the booking made and no mail to travel@).
  const ask = sendAsk(task)
  return { checks: [...byName.values()], send: Boolean(ask) || plan.some((step) => SEND_STEP.test(step.title)), ...(ask ? { sendAsk: ask } : {}) }
}

export function submitGaps(action: AgentAction, snapshot: string, task: string, facts: readonly string[], seen = '', key?: string): string[] {
  const lines = parsedLines(snapshot)
  const target = action.args[0]
  let at = -1
  if ((action.name === 'click' || action.name === 'dblclick') && target?.kind === 'ref') {
    at = lines.findIndex((l) => l.ref === target.ref)
    const control = lines[at]
    if (!control || control.role !== 'button' || !COMMIT.test(control.name ?? '')) return []
  } else if (action.name === 'press' && target?.kind === 'key' && /^enter$/i.test(target.value)) {
    at = lines.findIndex((l) => l.role === 'textbox' && /\[active\]/.test(l.text))
    if (at < 0) return []
  } else return []
  return gapsAt(lines, at, task, facts, seen, key)
}

/** A span of time as one measure: months for months and years, days for days and weeks. */
const SPAN_NUM: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, twelve: 12, eighteen: 18 }
function spanOf(n: string, unit: string): string | null {
  const k = /^\d+$/.test(n) ? Number(n) : SPAN_NUM[n.toLowerCase()]
  if (!k) return null
  const u = unit.toLowerCase()
  return u === 'year' ? `${k * 12}m` : u === 'month' ? `${k}m` : u === 'week' ? `${k * 7}d` : `${k}d`
}
/**
 * The span of time the task asks for ("renew the registration for a year" -> 12 months), or null. The
 * run picked "6 months" on a renewal the task said was for a year, and paid it (27 Nov, ratchet r16).
 */
export function taskSpan(task: string): string | null {
  const t = task.split(/ Known: /)[0] ?? task
  const m = /\bfor\s+(\d+|an?|one|two|three|four|five|six|twelve|eighteen)[\s-]+(day|week|month|year)s?\b/i.exec(t)
  if (m) return spanOf(m[1]!, m[2]!)
  return /\b(?:annual|yearly)\b/i.test(t) ? '12m' : null
}
/** The span an option names at its start ("1 year ($90.00)" -> 12 months), or null. */
function optionSpan(option: string): string | null {
  const m = /^\s*(\d+|an?|one|two|three|four|five|six|twelve|eighteen)[\s-]+(day|week|month|year)s?\b/i.exec(option)
  return m ? spanOf(m[1]!, m[2]!) : null
}

/**
 * The dropdown the form gate would hold a submit for, set by the harness: a form whose dropdown shows
 * an option the task does not name, while the task names another of its options. The gate held
 * Search on "To is Lisbon, the goal says Amsterdam" turn after turn, and the run refilled the form
 * field by field for two minutes (27 Nov, offsite_flight run a). One select at a time; null when none.
 */
export function comboFix(snapshot: string, task: string): string | null {
  const lines = parsedLines(snapshot)
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at]
    if (line?.role !== 'button' || !COMMIT.test(line.name ?? '')) continue
    const fields = formFields(lines, at).filter((f) => f.role === 'combobox' && f.ref && !/\[disabled\]/.test(f.flags ?? ''))
    for (const field of fields) {
      const value = shownValue(field, lines)
      // A dropdown of spans is set to the span the task asks for.
      const span = taskSpan(task)
      if (span && optionSpan(value ?? '') !== span) {
        const spans = comboOptions(field, lines).filter((o) => optionSpan(o) === span)
        if (spans.length === 1 && comboOptions(field, lines).filter((o) => optionSpan(o)).length >= 2) return `select(${field.ref},${JSON.stringify(spans[0])})`
      }
      if (!value || inGoal(task, value)) continue
      const taken = fields.filter((f) => f !== field).map((f) => shownValue(f, lines))
      const fits = comboOptions(field, lines).filter((option) => option !== value && !taken.includes(option) && inGoal(task, option))
      // Two named options (London and Amsterdam both in From's list): the one the task puts with this
      // field ("from London", "to Amsterdam", "London to …" for a From), or none: with one named option
      // alone, "a flight to Berlin" set From to Berlin.
      const esc = (t: string): string => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const head = (o: string): string => esc(o.replace(/\s*\(.*\)\s*$/, '').trim())
      const word = esc((label(fieldName(field, lines)) || fieldName(field, lines)).toLowerCase())
      const origin = /^(?:from|origin|departure|leaving from)$/.test(word)
      const pick = fits.filter((o) => (word && new RegExp(`\\b${word}\\s+(?:the\\s+)?${head(o)}\\b`, 'i').test(task)) || (origin && new RegExp(`\\b${head(o)}\\s+to\\b`, 'i').test(task)))
      if (pick.length === 1) return `select(${field.ref},${JSON.stringify(pick[0])})`
    }
  }
  return null
}

/**
 * What is still open on the page now: the gaps of the first form whose submit button shows any.
 * Every turn, not only at submit: the models see the gap before they press anything (25 Nov:
 * the seat and bag clicked back and forth, the run only ever told "state changed").
 */
export function openGaps(snapshot: string, task: string, facts: readonly string[], seen = '', key?: string): string[] {
  const lines = parsedLines(snapshot)
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at]
    if (line?.role !== 'button' || !COMMIT.test(line.name ?? '')) continue
    const gaps = gapsAt(lines, at, task, facts, seen, key)
    if (gaps.length) return gaps.slice(0, 3)
  }
  return []
}

/**
 * The page's own words for a word the step and the task share: the sentence where the site explains
 * it ("A and F are window seats, C and D are aisle"). The model compares the value against the
 * site's definition; the harness needs no rule about seats, fares or stops (25 Nov: "aisle" booked
 * as 10A, the definition on the page never in view). Null when no such sentence is on the page.
 */
export function pageDefinition(step: string, task: string, snapshot: string): string | null {
  const t = task.toLowerCase()
  const words = [...new Set(step.toLowerCase().match(/[a-z]{4,}/g) ?? [])].filter((w) => new RegExp(`\\b${w}\\b`).test(t))
  if (!words.length) return null
  const sentences = snapshot
    .split('\n')
    .filter((line) => !/^\s*- '?(button|link|radio|checkbox|textbox|combobox|option|searchbox|heading|img|menuitem|tab)\b/.test(line))
    .map((line) => factText(line).replace(/^(paragraph|text|generic|listitem|cell|note)\s*:?\s*/, '').replace(/^"|"$/g, ''))
    .filter((text) => text.length >= 20 && text.length <= 200 && /\b(are|is|means|includes)\b|,/.test(text) && !/^[A-Z][A-Za-z ]{1,30}: /.test(text))
  // The rarest shared word on the page names the definition best ("aisle" over "seat").
  const count = (w: string): number => sentences.filter((x) => new RegExp(`\\b${w}`, 'i').test(x)).length
  const word = words.filter((w) => count(w) > 0).sort((a, b) => count(a) - count(b))[0]
  if (!word) return null
  return sentences.filter((x) => new RegExp(`\\b${word}`, 'i').test(x)).sort((a, b) => a.length - b.length)[0] ?? null
}

/** A field whose own value an action changed: `combobox "To": Amsterdam (AMS)`, `radio "10C" [checked]`. */
const STATE_FACT = /^(textbox|combobox|searchbox|spinbutton|radio|checkbox|option|switch)\b|\[(checked|selected|pressed)\]/

/** "Label: value" facts on a page (status lines split on " · "), label -> value. */
function labelFacts(snapshot: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const m of snapshot.matchAll(/(?:^|·|")\s*([A-Z][\w ]{1,24}):\s+([^·"\n]{1,40})/gm)) out.set(m[1]!.trim(), m[2]!.trim())
  return out
}

/** Status facts the page changed: "Seat was 11C, now not chosen". At most a few. */
export function factChanges(before: string, after: string): string[] {
  const was = labelFacts(before)
  const out: string[] = []
  for (const [label, value] of labelFacts(after)) {
    const old = was.get(label)
    if (old !== undefined && old !== value) out.push(`${label} was ${old}, now ${value}`)
  }
  return out.slice(0, 3)
}

/** What an action changed on the controls, not the new text around them; at most a few. */
export function stateChanges(before: string, after: string): string[] {
  const facts = pageFacts(before, after).filter((f) => STATE_FACT.test(f) && f.length <= 80)
  // The first few, never none: a big change said nothing at all (25 Nov audit).
  return facts.slice(0, 4)
}

/**
 * seen: what the run has read on its pages (RunMemory.text), the email a task points at among it.
 * A value the form must hold comes from the task or a page the run read, never from the plan alone:
 * a plan step can say where a value goes, not invent one (25 Nov: "Set Sort to Price", a sort the
 * task never asked for, then held every search).
 */
function gapsAt(lines: readonly SnapshotLine[], at: number, task: string, facts: readonly string[], seen: string, key?: string): string[] {
  // The task alone says what the form needs: plan titles are a model's words and may invent values.
  const goal = task
  void seen
  const planned = new Map<string, string>()
  for (const fact of facts) {
    const check = parseCheck(fact)
    if (check?.kind === 'field') planned.set(check.name, check.value)
    if (check?.kind === 'checked') planned.set(check.name, check.checked ? 'checked' : '')
  }
  const gaps: string[] = []
  const fields = formFields(lines, at)
  // Radios are one choice: none picked in the form is a gap (25 Nov: "Confirm seat" pressed with
  // no seat chosen, the seat grid being radios).
  const radios = fields.filter((f) => f.role === 'radio')
  if (radios.length && !radios.some((r) => /\[checked\]/.test(r.flags ?? ''))) {
    const want = [...planned.entries()].find(([name, value]) => value === 'checked' && radios.some((r) => r.name === name))?.[0]
    gaps.push(want ? `${want} is not chosen` : 'no option is chosen')
  }
  for (const field of fields.filter((f) => f.role !== 'radio')) {
    const name = fieldName(field, lines)
    const shown = label(name) || name
    const value = shownValue(field, lines)
    const want = planned.get(name) ?? planned.get(shown)
    if (want !== undefined) {
      if (value !== want) gaps.push(want === '' ? `${shown} is not empty` : want === 'checked' ? `${shown} is not checked` : `${shown} is not "${want}"`)
      continue
    }
    const keyField = field.role === 'textbox' && RECORD_KEY.test(shown)
    // The record's own key, read from its page, is what a field that names the record takes: not a
    // flight number or a guess (26 Nov, flight_cancelled run 11: "AA472" typed as the booking reference).
    if (keyField && key && value.replace(/\s+/g, '').toUpperCase() !== key.toUpperCase()) {
      gaps.push(value ? `${shown} is "${value}", the record is ${key}` : `${shown} is empty, the record is ${key}`)
      continue
    }
    // A box that asks for an identifier is never sent empty: "Plate number" went out blank, then a
    // payment reference was typed in it (26 Nov, fine_and_registration Flash run).
    const identifier = field.role === 'textbox' && IDENTIFIER.test(shown)
    const required = REQUIRED.test(name) || /\[required\]/.test(field.flags ?? '') || keyField || identifier
    const named = mentions(goal, shown)
    // A dropdown left on a value the goal does not name while the goal names another of its options:
    // the site's default kept (25 Nov: From stayed "Lisbon (LIS)", the first option, for a London flight).
    // A dropdown of spans on another span than the task asks for: "6 months" paid for a renewal "for a
    // year" (27 Nov, ratchet r16).
    const span = field.role === 'combobox' ? taskSpan(goal) : null
    if (span && optionSpan(value) !== span) {
      const fit = comboOptions(field, lines).filter((o) => optionSpan(o) === span)
      if (fit.length === 1 && comboOptions(field, lines).filter((o) => optionSpan(o)).length >= 2) {
        gaps.push(`${shown} is "${value || 'not chosen'}", the task says "${fit[0]}"`)
        continue
      }
    }
    if (field.role === 'combobox' && value && !inGoal(goal, value)) {
      // Not an option another dropdown here already holds (From is not "Amsterdam" when To is).
      const taken = fields.filter((f) => f !== field && f.role === 'combobox').map((f) => shownValue(f, lines))
      // The task names the option, not a page the run read: the results page says both "Price" and
      // "Departure time", and the gate held Search for each in turn (25 Nov, r18 on v4).
      const better = comboOptions(field, lines).find((option) => option !== value && !taken.includes(option) && inGoal(task, option))
      if (better) {
        gaps.push(`${shown} is "${value}", the goal says "${better}"`)
        continue
      }
    }
    // A dropdown on a value no source names, with no named option to pick instead, is not a gap: its
    // label only shares a word with the task (25 Nov: Send held for "From is still alex@...", the
    // mail's own sender, because the email said "from London").
    if (!value && (required || named)) gaps.push(field.role === 'checkbox' ? `${shown} is not checked` : `${shown} is empty`)
  }
  return gaps.slice(0, 5)
}

// ---------- history ----------

/** Newest PAST entries always shown, before the ranked older ones. */
const NEWEST = 3

/**
 * The PAST block from the whole run: the newest entries, and the older entries the ranker scores
 * highest for the goal and the current step, up to size in all, in run order with their numbers.
 * units: each entry as the ranker reads it (refs named: `click button "Save" -> ok`).
 */
export async function rankedHistory(
  past: readonly string[],
  units: readonly string[],
  query: string,
  score: PageLineScorer,
  size = 10
): Promise<string> {
  if (!past.length) return '(none)'
  const newest = past.length - Math.min(NEWEST, past.length)
  const picked = Array.from({ length: past.length - newest }, (_, i) => newest + i)
  const older = units.slice(0, newest)
  if (older.length) {
    const scores = await score(query, older)
    const ranked = older.map((_, i) => i).sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0))
    picked.push(...ranked.slice(0, Math.max(0, size - picked.length)))
  }
  return pickedPastLines(past, picked)
}

// ---------- memory ----------

/** Lines that are only structure: a role with no name or text, a link target, a wrapper. */
const BARE = /^(generic|group|list|listitem|region|main|navigation|banner|contentinfo|complementary|article|section|separator|img|row|rowgroup|table|cell|paragraph|document|form|menu|toolbar)$/
/** Memory kept for a run: the newest items when it grows past this. */
const MEMORY_ITEMS = 4_000

/** A page line as a fact: no ref, cursor or active marks, no leading dash; empty when it says nothing. */
export function factText(line: string): string {
  let text = line
    .replace(/\[(ref|cursor|active)[^\]\r\n[]*\]/g, '')
    .trim()
    .replace(/^-\s*/, '')
    .trim()
  if (text.endsWith(':')) text = text.slice(0, -1).trim()
  if (text.length >= 2 && text.startsWith("'") && text.endsWith("'")) {
    text = text.slice(1, -1).trim()
  }
  if (text.length < 4 || /^\/url:/.test(text) || BARE.test(text)) return ''
  return text.length > 240 ? `${text.slice(0, 237)}...` : text
}

/** The facts on after that were not on before: what an action showed (all of it for the first page). */
export function pageFacts(before: string, after: string): string[] {
  const had = new Set(before.split('\n').map(factText))
  const out: string[] = []
  for (const line of after.split('\n')) {
    const fact = factText(line)
    if (fact && !had.has(fact)) {
      had.add(fact)
      out.push(fact)
    }
  }
  return out
}

/** What a run has seen and been told, for the ranker to recall: page facts, user words, step results. */
export class RunMemory {
  private readonly items: string[] = []
  private readonly known = new Set<string>()

  add(facts: readonly string[]): void {
    for (const fact of facts) {
      if (!fact || this.known.has(fact)) continue
      this.known.add(fact)
      this.items.push(fact)
    }
    if (this.items.length > MEMORY_ITEMS) {
      for (const gone of this.items.splice(0, this.items.length - MEMORY_ITEMS)) this.known.delete(gone)
    }
  }

  /** Everything remembered, as one text: the pages the run read, for values the task points at. */
  get text(): string {
    return this.items.join('\n')
  }

  get size(): number {
    return this.items.length
  }

  /** The k items the scorer ranks highest for query, leaving out what the current page shows. */
  async recall(query: string, score: PageLineScorer, k: number, visible = ''): Promise<string[]> {
    const onPage = new Set(visible.split('\n').map(factText))
    const pool = this.items.filter((item) => !onPage.has(item))
    if (!pool.length || k <= 0) return []
    const scores = await score(query, pool)
    return pool
      .map((item, i) => ({ item, i, s: scores[i] ?? 0 }))
      .sort((a, b) => b.s - a.s)
      .slice(0, k)
      .sort((a, b) => a.i - b.i)
      .map((x) => x.item)
  }
}

const STEP_FILLER = new Set(['the', 'and', 'for', 'one', 'two', 'with', 'from', 'into', 'that', 'this', 'your', 'click', 'open', 'select', 'choose', 'set', 'add', 'confirm', 'find', 'pick', 'make', 'first', 'then', 'before', 'after', 'option', 'button', 'page'])

function stepWords(title: string): Set<string> {
  return new Set(
    (title.toLowerCase().match(/[a-z0-9:]{3,}/g) ?? []).map((w) => w.replace(/s$/, '')).filter((w) => !STEP_FILLER.has(w))
  )
}

/**
 * A sub-goal's own steps: those no later step of the plans above it covers. A step is covered when
 * all its words, or two of them, are in a later step. The "Filter results" sub-goal planned "Add one
 * checked bag" and "Select aisle seat 10C", picked a flight before the 13:00 filter held and booked
 * one landing 15:25 (26 Nov, run 18).
 */
export function ownSteps<T extends { readonly title: string }>(plan: readonly T[], later: readonly string[]): T[] {
  const laters = later.map(stepWords)
  const kept = plan.filter((step) => {
    const words = [...stepWords(step.title)]
    if (!words.length) return true
    return !laters.some((l) => {
      const shared = words.filter((w) => l.has(w)).length
      return shared === words.length || shared >= 2
    })
  })
  return kept.length ? kept : plan.slice(0, 1)
}

const CLOCK = /\b([01]?\d|2[0-3]):([0-5]\d)\b/g
const minutes = (t: string): number => {
  const [h, m] = t.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

/**
 * What a result row breaks of the task's own time and stop limits: "landing/arriving before 13:00"
 * against the row's last time, "departing/leaving after 08:00" against its first, "nonstop/direct"
 * against "1 stop". Rows list departure before arrival. The 2B actor booked a flight landing 22:45
 * for "landing before 13:00" (26 Nov, run 19).
 */
export function rowBreaks(task: string, row: string): string[] {
  const times = [...row.matchAll(CLOCK)].map((m) => m[0])
  const out: string[] = []
  const limits = [...task.matchAll(/\b(land(?:s|ing)?|arriv(?:e|es|ing)|depart(?:s|ing)?|leav(?:e|es|ing)|take off)\s+(?:\w+\s+){0,3}?(before|by|after)\s+([01]?\d|2[0-3]):([0-5]\d)/gi)]
  for (const m of limits) {
    if (times.length < 2) break
    const arriving = /^(land|arriv)/i.test(m[1] ?? '')
    const at = arriving ? times.at(-1)! : times[0]!
    const limit = `${m[3]}:${m[4]}`
    const before = !/after/i.test(m[2] ?? '')
    const ok = before ? (m[2]?.toLowerCase() === 'by' ? minutes(at) <= minutes(limit) : minutes(at) < minutes(limit)) : minutes(at) > minutes(limit)
    if (!ok) out.push(`this one ${arriving ? 'lands' : 'leaves'} ${at}; the task says ${m[0].toLowerCase()}`)
  }
  if (/\b(non-?stop|direct)\b/i.test(task) && /\b[1-9]\d*\s+stops?\b/i.test(row)) out.push('this one has a stop; the task says nonstop')
  return out
}

/** The text of the row, list item or card holding the clicked control, or '' when none. */
export function rowOf(snapshot: string, ref: string): string {
  const lines = snapshot.split('\n')
  const at = lines.findIndex((l) => l.includes(`[ref=${ref}]`))
  if (at < 0) return ''
  const indent = (l: string): number => (l.match(/^\s*/) ?? [''])[0].length
  for (let i = at - 1, need = indent(lines[at]!); i >= 0; i -= 1) {
    const l = lines[i]!
    if (indent(l) >= need) continue
    need = indent(l)
    if (/^\s*- (row|listitem|article)\b/.test(l)) {
      const end = lines.findIndex((x, j) => j > i && indent(x) <= need)
      return lines.slice(i, end < 0 ? undefined : end).join(' ')
    }
    if (/^\s*- (table|list|main|region|dialog)\b/.test(l)) return ''
  }
  return ''
}

const COUNT_WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5 }

/**
 * "Add one checked bag" against the page's "Checked bags: 0": false while the page counts fewer,
 * true when it counts enough, null when the page shows no such count. The evaluator said "one
 * checked bag added" over a trip page reading "Checked bags: 0" (26 Nov, run 20).
 */
export function countMet(title: string, snapshot: string): boolean | null {
  const m = /^add\s+(a|an|one|two|three|four|five|\d+)\s+(\S[\s\S]*)$/i.exec(title.trim())
  if (!m) return null
  const want = COUNT_WORDS[m[1]!.toLowerCase()] ?? Number(m[1])
  const restTokens = m[2]!.trim().split(/\s+/)
  const stopIdx = restTokens.findIndex((tok) => /^(?:to|for|on|in)$/i.test(tok))
  const rest = (stopIdx === -1 ? restTokens : restTokens.slice(0, stopIdx)).join(' ')
  const noun = rest.trim().replace(/s$/i, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
  const seen = new RegExp(`\\b${noun}s?\\s*:\\s*(\\d+)`, 'i').exec(snapshot)
  if (!seen) return null
  return Number(seen[1]) >= want
}

const UNSET = /(?:^|[\s·|(,;:"])([A-Za-z][A-Za-z ]{1,30}?)\s*:\s*(not chosen|not selected|not set|not added|none|0)(?=$|[\s·|),;."])/gim

/**
 * The page says the step's thing is still empty: "Add one checked bag" over "Checked bags: 0",
 * "Pick an aisle seat" over "Seat: not chosen". The evaluator called the seat sub-goal done over a
 * trip page reading "Seat: not chosen" (26 Nov, run 24).
 */
export function stepUnset(title: string, snapshot: string): boolean {
  if (countMet(title, snapshot) === false) return true
  const words = stepWords(title)
  for (const m of snapshot.matchAll(UNSET)) {
    const label = (m[1] ?? '').trim().toLowerCase().split(/\s+/).at(-1)?.replace(/s$/, '') ?? ''
    if (label.length >= 3 && words.has(label)) return true
  }
  return false
}

/** The rows (row, listitem, article) of a page as [start, end) line spans. */
function rowSpans(lines: readonly string[]): [number, number][] {
  const indent = (l: string): number => (l.match(/^\s*/) ?? [''])[0].length
  const spans: [number, number][] = []
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^\s*- (row|listitem|article)\b/.test(lines[i]!)) continue
    const need = indent(lines[i]!)
    let end = i + 1
    while (end < lines.length && indent(lines[end]!) > need) end += 1
    spans.push([i, end])
    i = end - 1
  }
  return spans
}

/**
 * Seat codes the page's own legend rules in for the task's word: "A and F are window seats, C and
 * D are aisle" with "pick an aisle seat" -> C, D. Null when the page has no such legend for a word
 * of the task.
 */
export function legendLetters(task: string, snapshot: string): Set<string> | null {
  const t = task.toLowerCase()
  for (const m of snapshot.matchAll(/\b([A-Z](?:\s*(?:,|\band\b|\bor\b)\s*[A-Z])*)\s+are\s+(?:the\s+)?([a-z]{3,})/g)) {
    if (!new RegExp(`\\b${m[2]}\\b`).test(t)) continue
    return new Set(m[1]!.match(/[A-Z]/g) ?? [])
  }
  return null
}

/** Why picking this control breaks the task's conditions: its row's limits or the page's legend. */
export function optionBreaks(task: string, snapshot: string, ref: string): string[] {
  const row = rowOf(snapshot, ref)
  const out = row ? rowBreaks(task, row) : []
  const line = snapshot.split('\n').find((l) => l.includes(`[ref=${ref}]`)) ?? ''
  const code = /- radio "(\d{1,3})([A-Z])"/.exec(line)
  const allowed = code ? legendLetters(task, snapshot) : null
  if (code && allowed && !allowed.has(code[2]!)) {
    out.push(`${code[1]}${code[2]} is not one the page names for the task (${[...allowed].join(', ')})`)
  }
  return out
}

/**
 * The page as the actor sees it: rows that break the task's limits and seats the page's legend
 * rules out are left out, so a wrong one cannot be picked. Nothing is left out when no option
 * would remain. The actor booked a flight landing 22:45 and a middle seat (26 Nov, runs 19, 27).
 */
export function fitView(snapshot: string, task: string): string {
  const lines = snapshot.split('\n')
  const drop = new Set<number>()
  const spans = rowSpans(lines).filter(([a, b]) => [...lines.slice(a, b).join(' ').matchAll(CLOCK)].length >= 2)
  const bad = spans.filter(([a, b]) => rowBreaks(task, lines.slice(a, b).join(' ')).length > 0)
  if (bad.length && bad.length < spans.length) for (const [a, b] of bad) for (let i = a; i < b; i += 1) drop.add(i)
  const allowed = legendLetters(task, snapshot)
  if (allowed) {
    const seats = lines.map((l, i) => [i, /- radio "\d{1,3}([A-Z])"/.exec(l)?.[1]] as const).filter(([, c]) => c)
    const out = seats.filter(([, c]) => !allowed.has(c!))
    if (out.length < seats.length) for (const [i] of out) drop.add(i)
  }
  return drop.size ? lines.filter((_, i) => !drop.has(i)).join('\n') : snapshot
}

/**
 * A step that only narrows results by the task's own conditions ("Filter results to nonstop flights
 * landing before 13:00") is met once a result row that fits them is on the page: picking it is the
 * next step's work. Such a step had no control on the airline and took 23 loops over runs 14-27.
 */
export function conditionStepMet(title: string, task: string, snapshot: string): boolean {
  if (!/^(filter|sort|narrow|identify|find|look for|check|review|compare)\b/i.test(title.trim())) return false
  if (!/\b(before|after|by|nonstop|non-stop|direct|cheapest|earliest|latest)\b/i.test(title)) return false
  const lines = snapshot.split('\n')
  return rowSpans(lines).some(([a, b]) => {
    const row = lines.slice(a, b).join(' ')
    return [...row.matchAll(CLOCK)].length >= 2 && rowBreaks(task, row).length === 0
  })
}

/**
 * A seat group with none checked, where the page's legend names the task's kind: the first seat of
 * that kind. Any aisle seat is an aisle seat. The actor pressed "Confirm seat" 486 times, never a
 * seat (26 Nov, run 30).
 */
export function legendPick(task: string, snapshot: string): string | null {
  const allowed = legendLetters(task, snapshot)
  if (!allowed) return null
  const seats = snapshot.split('\n').map((l) => /- radio "\d{1,3}([A-Z])"([^\n]*)\[ref=(\w+)\]([^\n]*)/.exec(l)).filter((m) => m)
  if (!seats.length || seats.some((m) => /\[checked\]/.test(`${m![2]}${m![4]}`))) return null
  const pick = seats.find((m) => allowed.has(m![1]!) && !/\[disabled\]/.test(`${m![2]}${m![4]}`))
  return pick ? `click(${pick[3]})` : null
}

/** The option of each timed dropdown that the task's own rule picks, where the dropdown shows another. */
function timedPicks(task: string, snapshot: string): { ref: string; at: number; selected: string; best: string }[] {
  const lines = snapshot.split('\n')
  const indent = (l: string): number => (l.match(/^\s*/) ?? [''])[0].length
  const earliest = /\b(earliest|soonest|first available)\b/i.test(task)
  const latest = /\blatest\b/i.test(task)
  const cheapest = /\b(cheapest|lowest[- ]price[d]?|least expensive)\b/i.test(task)
  const price = (o: string): number => Number(/\$\s?(\d+(?:\.\d+)?)/.exec(o)?.[1] ?? Number.NaN)
  const out: { ref: string; at: number; selected: string; best: string }[] = []
  for (let i = 0; i < lines.length; i += 1) {
    const ref = /^\s*- combobox\b[^\n]*\[ref=([\w-]+)\]/.exec(lines[i]!)?.[1]
    if (!ref) continue
    const options: { name: string; selected: boolean }[] = []
    for (let j = i + 1; j < lines.length && indent(lines[j]!) > indent(lines[i]!); j += 1) {
      const name = /^\s*- option "([^"]+)"/.exec(lines[j]!)?.[1]
      if (name) options.push({ name, selected: /\[selected\]/.test(lines[j]!) })
    }
    if (options.length < 2 || !options.every((o) => [...o.name.matchAll(CLOCK)].length >= 2)) continue
    const fitting = options.filter((o) => rowBreaks(task, o.name).length === 0)
    if (!fitting.length) continue
    const first = (o: { name: string }): number => minutes([...o.name.matchAll(CLOCK)][0]![0])
    const best = earliest
      ? fitting.reduce((a, b) => (first(b) < first(a) ? b : a))
      : latest
        ? fitting.reduce((a, b) => (first(b) > first(a) ? b : a))
        : cheapest && fitting.every((o) => !Number.isNaN(price(o.name)))
          ? fitting.reduce((a, b) => (price(b.name) < price(a.name) ? b : a))
          : (fitting.find((o) => o.selected) ?? fitting[0]!)
    const selected = options.find((o) => o.selected) ?? options[0]!
    // Only a selection that breaks the task's conditions is changed. One that fits is left alone, as
    // it may be what was already done: a rebooked flight's "Change flight" list offered an earlier
    // nonstop and the booking was moved off the right one (26 Nov, flight_cancelled run 4).
    if (rowBreaks(task, selected.name).length === 0) continue
    if (best.name !== selected.name) out.push({ ref, at: i, selected: selected.name, best: best.name })
  }
  return out
}

/**
 * A dropdown of timed options ("AA471 · 09:15–14:30 · 1 stop") showing one the task's own rule does
 * not pick: the option it does, as a select. A rebook form opened on the 1-stop flight, the task said
 * "the earliest nonstop" (26 Nov, flight_cancelled run 1).
 */
export function timedPick(task: string, snapshot: string): string | null {
  const pick = timedPicks(task, snapshot)[0]
  return pick ? `select(${pick.ref},"${pick.best.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}")` : null
}

/** Why pressing this button sends a timed dropdown above it that the task's rule does not pick. */
export function timedBreaks(task: string, snapshot: string, ref: string): string[] {
  const lines = snapshot.split('\n')
  const at = lines.findIndex((l) => l.includes(`[ref=${ref}]`))
  if (at < 0 || !/^\s*- button\b/.test(lines[at]!)) return []
  const above = timedPicks(task, snapshot).filter((p) => p.at < at && at - p.at <= 20)
  const near = above.at(-1)
  return near ? [`the list shows ${near.selected}; the task's pick is ${near.best}`] : []
}

/**
 * The click that brings the user's own thing ("My Paris flight", which "was cancelled") into view:
 * the one row that names it best (its words, its state), else the site's own list of such things
 * ("My trips", "Orders"). Null when the page has neither. The look-first step searched for flights
 * instead and never opened My trips (26 Nov, flight_cancelled run 2).
 */
/**
 * The button that commits a choice just made: after a dropdown pick, the one submit button of that
 * dropdown's own form, when the form has no gaps. A pick changes nothing until its form is sent
 * (26 Nov, flight_cancelled run 8: AA472 chosen, "Rebook free of charge" never pressed, the run went
 * on to "Make a claim"). Not a search, filter or sort: those are the model's to run. Null otherwise.
 */
/**
 * The site's own word that a change went through: a line new on the page after a submit that
 * reports it done ("Claim CL-49367 received", "Booking QRT456 rebooked on AA472") and shares a word
 * with the goal. Sub-goals whose check only named a form or a selection ran on after the change
 * (26 Nov, flight_cancelled run 10: the claim filed, then "Priya" typed into the blank form again
 * and again). Not an error line. Null when there is none.
 */
export function doneNotice(before: string, after: string, goal: string): string | null {
  const text = (snapshot: string): string[] =>
    snapshot
      .split('\n')
      .filter((l) => !/^\s*- '?(button|link|option|combobox|textbox|heading|radio|checkbox|menuitem|tab|img)\b/.test(l))
      // A row's state ("row [selected]") is the page's selection, not a notice (26 Nov, inbox_newsletters run a).
      .filter((l) => !/^\s*- '?(?:row|gridcell|cell|treeitem|listitem|columnheader)\b[^:"]*$/.test(l.replace(/:\s*$/, '')))
      .map((l) => factText(l).replace(/^(paragraph|text|generic|alert|status|listitem|cell|note)\s*:?\s*/, '').replace(/^"|"$/g, '').trim())
      .filter((t) => t.length >= 12 && t.length <= 240)
      // A cart is a waypoint, not an order: "Added Clarion 27-inch IPS Monitor to your cart" passed
      // "Order the monitor" and the run never checked out (27 Nov, monitor_for_lena run a).
      .filter((t) => !/\bto (?:your |the )?(?:cart|basket|bag|trolley)\b/i.test(t))
  const old = new Set(text(before))
  const stems = new Set((goal.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((w) => w.slice(0, 5)))
  // The task's own verb, done: "Pause the campaign" is done when the site says "… is now paused" (26 Nov,
  // ads_weekly_report: the notice was not a done word, the actor went on and resumed another campaign).
  const verb = /^\s*(?:please\s+)?([a-z]{3,})\b/i.exec(goal)?.[1]?.toLowerCase()
  // Irregular pasts too: "Pay my fine" is done when the site says "Paid £40.00" (26 Nov, ratchet r7b).
  const IRREGULAR: Record<string, string> = { pay: 'paid', buy: 'bought', send: 'sent', make: 'made', get: 'got', take: 'taken', give: 'given', find: 'found', hold: 'held', sell: 'sold', tell: 'told', write: 'written', choose: 'chosen' }
  const own = verb ? new RegExp(`\\b(?:${verb.replace(/e$/, '')}e?d${IRREGULAR[verb] ? `|${IRREGULAR[verb]}` : ''})\\b`, 'i') : null
  // A notice in the words of another part of the task is that part's, not this step's: "moved to
  // Qualified" passed "Record Dana's chair quote" (26 Nov, crm_from_email run q).
  const partIdx = goal.indexOf('. Part of: ')
  const afterPart = partIdx >= 0 ? goal.slice(partIdx + 11) : ''
  const knownIdx = afterPart.indexOf('. Known: ')
  const task = knownIdx >= 0 ? afterPart.slice(0, knownIdx) : afterPart
  const others = [...task.matchAll(/(?:^|,\s*(?:and\s+)?|\band\s+)([a-z]{3,})\b/gi)]
    .map((m) => m[1]!.toLowerCase())
    .filter((v) => v !== verb && !['the', 'then', 'also'].includes(v))
  const otherDone = others.length ? new RegExp(`\\b(?:${others.map((v) => `${v.replace(/e$/, '')}e?d`).join('|')})\\b`, 'i') : null
  return (
    text(after).find(
      (t) =>
        !old.has(t) &&
        (DONE_WORD.test(t) || Boolean(own?.test(t))) &&
        !(otherDone?.test(t) && !own?.test(t)) &&
        !/\b(not|could ?n.t|cannot|unable|error|failed|invalid|required)\b/i.test(t) &&
        ((t.toLowerCase().match(/[a-z]{4,}/g) ?? []).some((w) => stems.has(w.slice(0, 5))) ||
          // A done word with a new reference number is the site's receipt ("Submitted. Your reference is SPR-123456.").
          (DONE_WORD.test(t) && /\b(?:reference|ref|confirmation|order|booking|receipt)\b[^.]{0,20}\b[A-Z]{2,5}-?\d{4,}\b/i.test(t)) ||
          // A notice that names the record the step works on ("T-881 updated."), by its id in the goal.
          (goal.match(/\b[A-Z]{1,5}-?\d{2,}\b/g) ?? []).some((id) => new RegExp(`\\b${id}\\b`).test(t)))
    ) ?? null
  )
}
const DONE_WORD = /\b(received|confirmed|rebooked|moved to|booked|placed|submitted|scheduled|opened|added|saved|sent|cancelled|canceled|updated|accepted|started|filed|emailed|reminded|posted|published|approved|marked as)\b/i

/**
 * A record's own key, from its page: the last part of the address when it mixes letters and digits
 * (/trips/QRT456), else such a word in the page's first heading ("Booking QRT456"). Null when none.
 */
export function recordKeyOf(snapshot: string, url: string | undefined): string | null {
  const isKey = (w: string): boolean => /^[A-Z0-9][A-Z0-9-]{3,15}$/i.test(w) && /\d/.test(w) && /[a-z]/i.test(w)
  let tail = ''
  try {
    tail = decodeURIComponent(new URL(url ?? '').pathname.split('/').filter(Boolean).at(-1) ?? '')
  } catch {
    tail = ''
  }
  if (isKey(tail)) return tail.toUpperCase()
  const heading = /- heading "([^"]+)"/.exec(snapshot)?.[1] ?? ''
  return heading.split(/[\s·:#,]+/).find(isKey)?.toUpperCase() ?? null
}

export function formCommit(chosenRef: string, snapshot: string, task: string, facts: readonly string[]): string | null {
  const lines = parsedLines(snapshot)
  const at = lines.findIndex((l) => l.ref === chosenRef)
  if (at < 0) return null
  let indent = lines[at]!.indent
  for (let i = at - 1; i >= 0; i--) {
    const line = lines[i]
    if (!line || line.indent >= indent) continue
    indent = line.indent
    const buttons = subtree(lines, i).filter((l) => l.role === 'button' && l.ref && COMMIT_OR_CHANGE.test(l.name ?? ''))
    if (!buttons.length) continue
    if (buttons.length > 1) return null
    const button = buttons[0]!
    if (/\b(search|find|filter|sort)\b/i.test(button.name ?? '')) return null
    return gapsAt(lines, lines.indexOf(button), task, facts, '').length ? null : `click(${button.ref})`
  }
  return null
}

/**
 * The button a typed field is sent with: the first button after it, at its own level, before the next
 * field. In a table cell holding three small forms (a note box and "Add", a company box and "Save", a
 * list and "Merge into") the actor typed the note and pressed "Merge into" (26 Nov, crm_from_email run n).
 * Null when that button does not commit (or loses data), or the field is a search box.
 */
export function fieldCommit(typedRef: string, snapshot: string): string | null {
  const lines = parsedLines(unquoteLines(snapshot))
  const at = lines.findIndex((l) => l.ref === typedRef)
  if (at < 0 || /search|find|filter/i.test(lines[at]!.name ?? '') || lines[at]!.role === 'searchbox') return null
  const indent = lines[at]!.indent
  for (let i = at + 1; i < lines.length; i++) {
    const line = lines[i]!
    if (!line.role) continue
    if (line.indent < indent) return null
    if (line.indent > indent) continue
    if (FIELD.test(line.role)) return null
    if (line.role === 'button' && line.ref) {
      const name = line.name ?? ''
      return COMMIT.test(name) && !/\b(merge|delete|remove|search|find|filter|sort)\b/i.test(name) ? `click(${line.ref})` : null
    }
  }
  return null
}

export function recordLink(record: string, task: string, snapshot: string): string | null {
  const lines = snapshot.split('\n')
  const words = (record.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((w) => w !== 'my').slice(0, -1)
  const esc = record.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const state = new RegExp(`${esc}\\s+(?:was|is|has been|got|were|are)\\s+([a-z]{4,})`, 'i').exec(task)?.[1]?.toLowerCase().slice(0, 6)
  const scored = rowSpans(lines)
    .map(([a, b]) => {
      const text = lines.slice(a, b).join(' ')
      const ref = /- link "[^"]*" \[ref=([\w-]+)\]/.exec(text)?.[1]
      const low = text.toLowerCase()
      const score = words.filter((w) => low.includes(w)).length + (state && low.includes(state) ? 1 : 0)
      return { ref, score }
    })
    .filter((r) => r.ref && r.score > 0)
  const top = Math.max(0, ...scored.map((r) => r.score))
  const best = scored.filter((r) => r.score === top)
  if (best.length === 1) return `click(${best[0]!.ref})`
  const list = lines.map((l) => /- link "(?:my\s+)?(?:trips|bookings|orders|reservations|appointments|subscriptions|deliveries|tickets|policies|claims)" \[ref=([\w-]+)\]/i.exec(l)?.[1]).find(Boolean)
  return list ? `click(${list})` : null
}

const LOW = /^(worst|lowest|least|smallest|cheapest|fewest|poorest|weakest)$/
const HIGH = /^(best|highest|most|largest|biggest|greatest|top|strongest)$/

/** A table in a page snapshot: its header names and, per row, its cells and its buttons. */
export function snapshotTables(snapshot: string): { headers: string[]; rows: { cells: string[]; buttons: { name: string; ref: string }[] }[] }[] {
  const lines = snapshot.split('\n')
  const indent = (l: string): number => (l.match(/^\s*/) ?? [''])[0].length
  const tables: { headers: string[]; rows: { cells: string[]; buttons: { name: string; ref: string }[] }[] }[] = []
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^\s*- table\b/.test(lines[i]!)) continue
    const end = lines.findIndex((l, j) => j > i && indent(l) <= indent(lines[i]!))
    const block = lines.slice(i + 1, end < 0 ? lines.length : end)
    const table = { headers: [] as string[], rows: [] as { cells: string[]; buttons: { name: string; ref: string }[] }[] }
    for (let r = 0; r < block.length; r += 1) {
      if (!/^\s*- row\b/.test(block[r]!)) continue
      const rowEnd = block.findIndex((l, j) => j > r && indent(l) <= indent(block[r]!))
      const inner = block.slice(r + 1, rowEnd < 0 ? block.length : rowEnd)
      const cellIndent = Math.min(...inner.map(indent))
      const heads = inner.filter((l) => indent(l) === cellIndent && /^\s*- columnheader\b/.test(l)).map((l) => /"([^"]*)"/.exec(l)?.[1] ?? '')
      if (heads.length) {
        table.headers = heads
        continue
      }
      const cells = inner.filter((l) => indent(l) === cellIndent && /^\s*- cell\b/.test(l)).map((l) => /^\s*- cell "([^"]*)"/.exec(l)?.[1] ?? '')
      const buttons = inner
        .map((l) => /^\s*- button "([^"]+)"[^\n]*\[ref=([\w-]+)\]/.exec(l))
        .filter((m): m is RegExpExecArray => Boolean(m) && !/\[disabled\]/.test(m![0]))
        .map((m) => ({ name: m[1]!, ref: m[2]! }))
      if (cells.length) table.rows.push({ cells, buttons })
    }
    if (table.headers.length && table.rows.length) tables.push(table)
  }
  return tables
}

const cellNumber = (cell: string): number => {
  const m = /-?\d[\d,]*(?:\.\d+)?/.exec(cell.replace(/[$€£]/g, ''))
  return m ? Number(m[0].replace(/,/g, '')) : Number.NaN
}

/**
 * "Pause the campaign with the worst ROAS": the row a table's column picks, among the rows that offer the
 * task's own verb as a button (a paused campaign offers "Resume", not "Pause"), as a click on that button.
 * The actor typed into the budget boxes instead and never compared the column (26 Nov, ads_weekly_report).
 */
export function columnPick(task: string, snapshot: string): { action: string; row: string } | null {
  const text = (task.split(/ (?:Part of|Known): /)[0] ?? task).replace(/^\s*please\s+/i, '')
  const verb = /^[A-Za-z]+/.exec(text.trim())?.[0]?.toLowerCase()
  if (!verb) return null
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? []
  for (const table of snapshotTables(snapshot)) {
    for (let c = 0; c < table.headers.length; c += 1) {
      const head = (table.headers[c]!.toLowerCase().match(/[a-z0-9]+/g) ?? [])[0]
      if (!head) continue
      // The superlative within three words before the column's name: "the worst ROAS", "lowest 7-day spend".
      const at = words.findIndex((w, k) => w === head && words.slice(Math.max(0, k - 4), k).some((p) => LOW.test(p) || HIGH.test(p)))
      if (at < 0) continue
      const low = words.slice(Math.max(0, at - 4), at).some((p) => LOW.test(p))
      const rows = table.rows
        .map((row) => ({ row, value: cellNumber(row.cells[c] ?? ''), button: row.buttons.find((b) => b.name.toLowerCase().split(/\s+/)[0] === verb) }))
        .filter((r) => r.button && !Number.isNaN(r.value))
      if (rows.length < 2) continue
      const pick = rows.reduce((a, b) => ((low ? b.value < a.value : b.value > a.value) ? b : a))
      return { action: `click(${pick.button!.ref})`, row: pick.row.cells[0] ?? '' }
    }
  }
  return null
}

/**
 * "Email Marco spend, revenue and ROAS for each campaign": the lines a seen table gives for it, one per
 * row, its first column and the columns the ask names (at least two). Null when no table fits. The mail
 * went out as "New audiences is now paused." with no figures (26 Nov, ads_weekly_report run m).
 */
export function tableReport(ask: string, tables: readonly ReturnType<typeof snapshotTables>[number][]): string | null {
  const words = new Set((ask.toLowerCase().match(/[a-z0-9]+/g) ?? []).map((w) => (w.length > 2 && w.endsWith('s') ? w.slice(0, -1) : w)))
  for (const table of [...tables].reverse()) {
    const cols = table.headers
      .map((h, i) => ({ h, i, key: (h.toLowerCase().match(/[a-z0-9]+/g) ?? [])[0] ?? '' }))
      .filter((c) => c.i > 0 && c.key && words.has(c.key.length > 2 && c.key.endsWith('s') ? c.key.slice(0, -1) : c.key))
    if (cols.length < 2) continue
    return table.rows
      .filter((r) => r.cells[0])
      .map((r) => `${r.cells[0]}: ${cols.map((c) => `${c.h} ${r.cells[c.i] ?? ''}`.trim()).join(', ')}`)
      .join('\n')
  }
  return null
}

/**
 * "Book a nonstop flight landing before 13:00": on a results list, the one row that keeps every time
 * and stop limit the task sets, as a click on that row's own control (its "Select" link or button).
 * Only when the task sets such a limit, at least two timed rows show, and exactly one fits. SAM
 * searched the same flights again and again and never opened the one that fits (27 Nov, offsite_flight
 * run c).
 */
export function rowFitPick(task: string, snapshot: string): string | null {
  const text = task.split(/ Known: /)[0] ?? task
  const limited = /\b(?:land(?:s|ing)?|arriv(?:e|es|ing)|depart(?:s|ing)?|leav(?:e|es|ing)|take off)\s+(?:\w+\s+){0,3}?(?:before|by|after)\s+(?:[01]?\d|2[0-3]):[0-5]\d/i.test(text)
  if (!limited) return null
  const lines = snapshot.split('\n')
  const indent = (l: string): number => (l.match(/^\s*/) ?? [''])[0].length
  const rows: { text: string; ref: string | null }[] = []
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^\s*- (?:row|listitem|article)\b/.test(lines[i]!)) continue
    const end = lines.findIndex((l, j) => j > i && indent(l) <= indent(lines[i]!))
    const block = lines.slice(i, end < 0 ? lines.length : end)
    const body = block.join(' ')
    if ([...body.matchAll(CLOCK)].length < 2) continue
    const control = block.map((l) => /^\s*- (?:link|button) "[^"]*"[^\n]*\[ref=([\w-]+)\]/.exec(l)).find((m) => m && !/\[disabled\]/.test(m[0]))
    rows.push({ text: body, ref: control?.[1] ?? null })
    i = end < 0 ? lines.length : end - 1
  }
  if (rows.length < 2) return null
  const fit = rows.filter((r) => rowBreaks(text, r.text).length === 0)
  return fit.length === 1 && fit[0]!.ref ? `click(${fit[0]!.ref})` : null
}

/**
 * An item-quantity form filled from the page's own table: the rows the task picks by an empty stock
 * column ("every out-of-stock product"), each ordered by the column the task names ("a month of sales"
 * -> "Sold this month"), the supplier the task names, then the form's save. SAM typed product names into
 * the number boxes and saved a draft with the wrong lines (27 Nov, restock_out_of_stock run b). One move
 * per call; null unless the table, the column, at least two of the form's quantity boxes and its commit
 * button are all on the page.
 */
export function quantityFill(task: string, snapshot: string): string | null {
  const t = /\bPart of: (.+?)(?= Known: |$)/.exec(task)?.[1] ?? task.split(/ Known: /)[0] ?? task
  if (!/\b(?:out[- ]of[- ]stock|sold[- ]out|(?:zero|no|0)\s+(?:stock|inventory))\b/i.test(t)) return null
  const per = /\b(day|week|month|quarter|year)(?:'s|s)?\b[^.;]{0,24}?\b(sales|sold|orders)\b/i.exec(t)
  if (!per) return null
  const period = per[1]!.toLowerCase()
  const need = new Map<string, number>()
  const listed = new Set<string>()
  for (const table of snapshotTables(snapshot)) {
    const h = table.headers.map((x) => x.toLowerCase())
    const qty = h.findIndex((x) => x.includes(period) && /\b(?:sales|sold|orders)\b/.test(x))
    const stock = h.findIndex((x, i) => i !== qty && /\b(?:stock|inventory|on hand)\b/.test(x))
    if (qty < 0 || stock < 0) continue
    for (const row of table.rows) {
      const name = (row.cells[0] ?? '').trim()
      if (!name) continue
      listed.add(name.toLowerCase())
      const n = Number((row.cells[qty] ?? '').replace(/,/g, ''))
      if ((row.cells[stock] ?? '').trim() === '0' && Number.isFinite(n) && n > 0) need.set(name.toLowerCase(), n)
    }
  }
  if (!need.size) return null
  // The supplier: the one proper name in the task after its first word ("a Larder & Co. restock order").
  const names = [...t.matchAll(/(?<=[^.!?:]\s)([A-Z][\w'’]*(?:\s+(?:&\s+)?[A-Z][\w'’]*)*(?:\.(?<=\b(?:Co|Inc|Ltd)\.))?)/g)].map((m) => m[1]!)
  const supplier = names.length === 1 ? names[0]! : null
  const lines = parsedLines(snapshot)
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at]
    if (line?.role !== 'button' || !COMMIT.test(line.name ?? '')) continue
    const fields = formFields(lines, at)
    const boxes = fields.filter((f) => f.role === 'spinbutton' && listed.has(label(fieldName(f, lines)).toLowerCase()))
    if (boxes.length < 2 || ![...need.keys()].every((n) => boxes.some((b) => label(fieldName(b, lines)).toLowerCase() === n))) continue
    const who = fields.find((f) => /^(?:textbox|combobox)$/.test(f.role ?? '') && /\b(?:supplier|vendor|from)\b/i.test(label(fieldName(f, lines))))
    if (who) {
      if (!supplier) return null
      if (who.role === 'textbox' && shownValue(who, lines).toLowerCase() !== supplier.toLowerCase()) return `type(${who.ref},${JSON.stringify(supplier)})`
      if (who.role === 'combobox') {
        const option = comboOptions(who, lines).find((o) => o.toLowerCase().includes(supplier.toLowerCase().replace(/\.$/, '')))
        if (!option) return null
        if (shownValue(who, lines) !== option) return `select(${who.ref},${JSON.stringify(option)})`
      }
    }
    for (const box of boxes) {
      const want = need.get(label(fieldName(box, lines)).toLowerCase())
      const shown = shownValue(box, lines).trim()
      if (want !== undefined && Number(shown) !== want) return `type(${box.ref},${JSON.stringify(String(want))})`
      if (want === undefined && shown !== '' && Number(shown) !== 0) return `type(${box.ref},"")`
    }
    return `click(${line.ref})`
  }
  return null
}

/**
 * A bill-pay form filled from the bill the run read: the payee option the bill names, its one amount and
 * its own reference code ("Please find invoice NW-2291 for $1,284.50 … Northwind Supplies"). SAM typed
 * 1000 into Amount over and over, the invoice read three pages earlier (27 Nov, pay_supplier_invoice run
 * b). One field at a time, the first one not yet right; null unless the form has a payee list and an
 * amount box and the bill gives one amount and one code.
 */
export function billFill(snapshot: string, read: string): string | null {
  // Only the lines that state a bill: its code and an amount together. What else the run read (account
  // balances, other payees on a transactions list) is not the bill.
  const CODE = /\b(?:invoice|bill|statement)(?:\s*(?:no\.?|number|#|:)\s*|\s+)([A-Z]{1,5}-?\d{3,})\b/i
  const MONEY = /[$€£]\s?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?|\d+(?:\.\d{2})?)\b/g
  const bills = read.split('\n').filter((l) => CODE.test(l) && new RegExp(MONEY.source).test(l))
  const codes = [...new Set(bills.map((l) => CODE.exec(l)![1]!.toUpperCase()))]
  const money = [...new Set(bills.flatMap((l) => [...l.matchAll(MONEY)].map((m) => m[1]!.replace(/,/g, ''))))]
  if (money.length !== 1 || codes.length !== 1) return null
  read = bills.join('\n')
  const lines = parsedLines(snapshot)
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at]
    if (line?.role !== 'button' || !COMMIT.test(line.name ?? '') || !/\bpay\b/i.test(line.name ?? '')) continue
    const fields = formFields(lines, at)
    const named = (re: RegExp, roles: RegExp): SnapshotLine | undefined => fields.find((f) => roles.test(f.role ?? '') && re.test(label(fieldName(f, lines))))
    const payee = named(/\b(?:payee|pay to|recipient|biller|supplier|company)\b/i, /^combobox$/)
    const amount = named(/\bamount\b/i, /^(?:textbox|spinbutton)$/)
    const ref = named(/\b(?:reference|ref|memo|invoice)\b/i, /^textbox$/)
    if (!payee || !amount) return null
    const text = read.toLowerCase()
    const options = comboOptions(payee, lines).filter((o) => o.length >= 4 && text.includes(o.toLowerCase()))
    if (options.length !== 1) return null
    if (shownValue(payee, lines) !== options[0]) return `select(${payee.ref},${JSON.stringify(options[0])})`
    if (Number(shownValue(amount, lines).replace(/,/g, '')) !== Number(money[0])) return `type(${amount.ref},${JSON.stringify(money[0])})`
    if (ref && shownValue(ref, lines).toUpperCase() !== codes[0]) return `type(${ref.ref},${JSON.stringify(codes[0])})`
    return `click(${line.ref})`
  }
  return null
}
