/**
 * The planner / actor / evaluator loop from OGAD docs/MODEL_CONTRACT.md, platform-free. The
 * host gives the ports: how to observe the screen, call each model, run an action, and hand
 * control to the user. The loop owns the order of calls, the plan marks, PAST and LAST.
 *
 *   planner → plan
 *   evaluator(task started)
 *   repeat: continue(n) → actor → run → evaluator(after)
 *           success / fail → end;  replan → planner, then actor;  takeover → user, then evaluator
 *   the user can take over at any time → evaluator runs on the new screen
 *   a step with exactly one target control (obviousAction) → the harness acts, not the actor;
 *     when that step's check is then met (and it is not the last step) → next step, no evaluator
 *
 * Nested planning (input.nested, off by default), done by the harness alone: the models see only
 * v0 requests. When a step of a plan with more than one step becomes current, it runs as its own
 * level of this loop: the planner plans it as a GOAL, and its own actor and evaluator work it. That
 * GOAL is plain text: the step, its check, the task it is part of, and the facts earlier steps
 * found ("Known: ..."). A sub-level's success text becomes such a fact and the parent's evaluator
 * judges next; a failure re-plans the parent. Each step is expanded once; every level shares one
 * action budget. levels counts the task as 1 (default 2: the task and its steps).
 *
 * Guards (the harness, not the models):
 *   success → the answer model (when the host has one) writes the answer from the final page; an
 *     answer to a question must be backed by the page, else the loop goes on ("not done yet");
 *     after 3 such rejections the task stops as not done, never as a false success
 *   an action that already failed is not run again: the actor is asked once more, then re-plan
 *   the same action on the same page state twice, or 3 actions with no change → re-plan
 *   at most 4 re-plans from the evaluator and loops, then the task stops
 *   the ledger (agent-ledger.ts): continue(n) moves one step at a time; a jump needs the skipped
 *     steps' checks met, a move back needs the step's check unmet; done steps stay ✓ in CHECKS
 *   the gate: a submit-like action waits while a field of its form is empty or not as planned; the
 *     actor reads which in PAST (twice for the same gaps, then it runs)
 *   historyView: PAST is the run's entries the ranker picks for the current step, not the last 10
 */
import {
  actorRequest,
  answerNotBacked,
  answerRequest,
  evaluateCheck,
  evaluatorRequest,
  mailSiteLink,
  mailPerson,
  addressFor,
  personMessageLink,
  partThing,
  mixedSelectAll,
  selectionMissing,
  narrowList,
  bulkMove,
  cannedPick,
  subjectThing,
  dueRows,
  partButton,
  moneyTotal,
  checkoutMove,
  requirements,
  requirementPick,
  siteBarLink,
  siteStepLink,
  siteStepTitle,
  hubLinks,
  partSiteLink,
  listBuyAsk,
  listAfter,
  listMinus,
  searchField,
  itemLink,
  fileOpen,
  bodyEmpty,
  rowStates,
  askedValuesUnset,
  askedValueMoves,
  saveAfter,
  thingScore,
  recordRows,
  messageFrom,
  mailBarLink,
  subjectMessageLink,
  obviousAction,
  pageChanged,
  parseCheck,
  parsedLines,
  pageStateKey,
  plannerRequest,
  typedCheck,
  type AgentPlanStep
} from './agent-contract'
import { fullPageAx, rankedPageView, type PageLineScorer } from './agent-page-view'
import {
  agentReplyText,
  parseAgentAction,
  parseAgentPlan,
  parseAgentVerdict,
  type AgentAction,
  type AgentVerdict
} from './agent-grammar'
import {
  columnPick,
  snapshotTables,
  tableReport,
  ledgerMove,
  openGaps,
  ownSteps,
  stepUnset,
  conditionStepMet,
  fitView,
  legendPick,
  optionBreaks,
  formCommit,
  fieldCommit,
  IDENTIFIER,
  doneNotice,
  recordKeyOf,
  recordLink,
  timedBreaks,
  timedPick,
  taskDates,
  taskFacts,
  type TaskFacts,
  pageDefinition,
  factChanges,
  pageFacts,
  rankedHistory,
  RunMemory,
  selectOption,
  SEND_STEP,
  stateChanges,
  submitGaps,
  comboFix,
  rowFitPick,
  billFill,
  quantityFill
} from './agent-ledger'

/** Hidden from the models: no step count or limit is in any request. */
export const AGENT_MAX_ACTIONS = 500
/** Actor replies in a row that could not run before the loop stops. */
const MAX_INVALID_ACTIONS = 3
/** Re-plans before the task stops: one budget for the whole task, every level counting into it
 *  (was 4 per level, so one stuck sub-step spent the budget of two levels). */
const MAX_REPLANS = 8
/** Re-plans forced by a blocked repeat of a failed action (their own cap). */
const MAX_REPEAT_REPLANS = 8
/** Success verdicts whose answer the page does not back before the task stops as not done. */
const MAX_REJECTED_SUCCESS = 3
/** Plan levels with nested planning on: the task and its steps. */
const DEFAULT_PLAN_LEVELS = 2
/** Facts ("Known: ...") kept for the sub-goals (newest), and the length of each. */
const MAX_NOTES = 12
/** A sub-goal is one step of its parent: its plan keeps this many steps at most. */
const MAX_SUB_STEPS = 4
/** Re-plans a sub-goal may make before it hands the step back to its parent. */
const MAX_SUB_REPLANS = 2
/** Turns in a row a step's unmet page check stands in for the evaluator. */
const MAX_QUIET_TURNS = 2
/** Checks whose "no" the page states for sure: a field's value, a box ticked or not. */
const FORM_CHECK = new Set(['field', 'checked'])
const MAX_NOTE_CHARS = 200

/**
 * Thrown by a model port when the user takes control during the call: the reply would be about
 * a screen that is gone. The loop goes back to the user check and the evaluator.
 */
export class AgentInterrupted extends Error {
  constructor() {
    super('The user took control during the model call.')
    this.name = 'AgentInterrupted'
  }
}

/** The model's reply, or null when the user took control during the call. */
async function reply(call: Promise<string>): Promise<string | null> {
  try {
    return await call
  } catch (error) {
    if (error instanceof AgentInterrupted) return null
    throw error
  }
}

export interface AgentObservation<Image> {
  readonly snapshot: string
  readonly image: Image
  /** The page address and scroll position, for the page-state guards. */
  readonly url?: string
  readonly scrollY?: number
}

export interface AgentActionOutcome {
  readonly isError: boolean
  /** The action waited and gave up: `timeout <what>` instead of `error <reason>`. */
  readonly timeout?: boolean
  readonly text: string
  /** The host saw the page react (navigation, new or removed elements, a dialog, a scroll...).
   *  Without it the loop compares the snapshots before and after. */
  readonly changed?: boolean
  /** What the host saw change, for the logs: "dialog 'Sign up' opened". */
  readonly reaction?: string
}

export type AgentLoopEvent =
  /** depth is set inside a sub-goal (1 = a sub-goal of the task). */
  | {
      readonly type: 'plan'
      readonly plan: readonly AgentPlanStep[]
      readonly current: number
      readonly depth?: number
    }
  /** A sub-goal starts (no result) or ends (with its result). */
  | {
      readonly type: 'subgoal'
      readonly depth: number
      readonly goal: string
      readonly result?: AgentLoopResult
    }
  | { readonly type: 'verdict'; readonly verdict: AgentVerdict }
  | {
      readonly type: 'acting'
      readonly action: AgentAction
      readonly byHarness: boolean
    }
  | { readonly type: 'acted'; readonly entry: string }
  | { readonly type: 'user'; readonly entry: string }
  /** A harness guard acted: a re-plan, a blocked repeat, a rejected success. */
  | { readonly type: 'guard'; readonly text: string }
  /**
   * What the run is doing while no plan or action shows yet: reading the page, finding the user's
   * thing, planning (Mac 26 Nov: the first plan can take a while and the task "looks and feels stuck").
   */
  | { readonly type: 'progress'; readonly text: string; readonly depth?: number }

export interface AgentLoopPorts<Image> {
  observe(): Promise<AgentObservation<Image>>
  /** sample: answer with some randomness (a re-plan that keeps coming back the same). */
  planner(request: string, options?: { readonly sample?: boolean }): Promise<string>
  actor(request: string, image: Image): Promise<string>
  evaluator(request: string, image: Image): Promise<string>
  /** Writes the answer from the final page after a success verdict (contract answerRequest).
   *  Without it the evaluator's success text is the answer. */
  answerer?(request: string): Promise<string>
  /** The ranked page view (agent-page-view.ts) for these models: their AX is the full page cut to
   *  the lines that matter for the current step, scored by the host's ranker. */
  /** Top level only: a success claimed before the plan's last step is sent back once to be checked
   *  (25 Nov: "Message sent to Lena" claimed with the shop, bank and email steps not done). */
  readonly confirmEarlySuccess?: boolean
  pageView?: {
    readonly roles: readonly ('actor' | 'evaluator')[]
    readonly score: PageLineScorer
    readonly budget?: number
  }
  /** The ranked history (agent-ledger.ts rankedHistory) for these models: PAST is the entries of the
   *  whole run the scorer ranks highest for the goal and the current step, plus the newest. */
  historyView?: {
    readonly roles: readonly ('actor' | 'evaluator')[]
    readonly score: PageLineScorer
  }
  /** Run one parsed action on the page the snapshot came from. */
  execute(action: AgentAction, snapshot: string): Promise<AgentActionOutcome>
  /** Pause and give the user control; resolves with what the user said when they hand back. */
  handOff(why: string): Promise<string>
  /**
   * Whether the user took control since the last call. Waits while the user holds control;
   * resolves with what the user said, or null when the user did not take over.
   */
  userTookOver(): Promise<string | null>
  onEvent?(event: AgentLoopEvent): void
}

export interface AgentLoopInput {
  readonly goal: string
  readonly maxActions?: number
  /** Nested planning by the harness: each step gets its own plan. levels counts the task as 1 (default 2). */
  readonly nested?: { readonly levels?: number }
}

/** Where one run of the loop sits in a nested plan. */
interface PlanLevel {
  readonly depth: number
  readonly levels: number
  readonly within: readonly string[]
  /** Shared by every level: what finished sub-goals found. */
  readonly notes: string[]
  /** Shared by every level: what the run has seen and been told, for the ranker to recall. */
  readonly memory: RunMemory
  /** Shared by every level: re-plans left for the whole task, so a stuck sub-step is counted once. */
  readonly budget: { replans: number }
  /** A sub-level's: tells the parent that something was sent, so the parent step it expands counts
   *  the send (a nested "Send email" step sent inside its own level, and the parent still read it as
   *  "sent nothing", rejecting the success and retrying the send). */
  readonly onSent?: () => void
  /** A sub-goal's step check: met, the sub-goal is done. */
  readonly doneWhen?: string
  /** Shared by every level: the whole task, and what it requires (written once, from the first plan). */
  readonly task: string
  readonly facts: { value: TaskFacts; sent: boolean; key?: string }
  /** The other steps of every plan above this sub-goal: its own plan leaves them alone. */
  readonly later?: readonly string[]
  /** A look-first sub-goal: it runs even when planned as one step (no parent actor to hand it to). */
  readonly look?: boolean
}

/** An action line without the actor's trailing "# why" note, which changes every time (26 Nov, run 31). */
function bare(line: string): string {
  for (let i = 1; i < line.length; i++) {
    if (line[i] === '#' && /\s/.test(line[i - 1]!)) return line.slice(0, i).trim()
  }
  return line.trim()
}

/** An action line without the frame part of its refs: f26e24 and f27e24 are e24 after a reload. */
function sansFrame(line: string): string {
  return line.replace(/\bf\d+(e\d+)\b/g, '$1')
}

/** First `[ref=...]` value on a snapshot line, in linear time. */
function extractRef(line: string): string | undefined {
  let pos = 0
  while (true) {
    const start = line.indexOf('[ref=', pos)
    if (start === -1) return undefined
    const valStart = start + 5
    const end = line.indexOf(']', valStart)
    if (end === -1) return undefined
    if (end > valStart) return line.slice(valStart, end)
    pos = end + 1
  }
}

/** All `[ref=...]` values in a snapshot, in linear time. */
function extractAllRefs(snapshot: string): string[] {
  const refs: string[] = []
  let pos = 0
  while (true) {
    const start = snapshot.indexOf('[ref=', pos)
    if (start === -1) break
    const valStart = start + 5
    const end = snapshot.indexOf(']', valStart)
    if (end === -1) break
    if (end > valStart) refs.push(snapshot.slice(valStart, end))
    pos = end + 1
  }
  return refs
}

/** A level's result; direct: the sub-level's planner saw one step, so the parent's actor does it. */
/** `sent`: a send ran in this level and the page closed the form it came from. */
type LevelResult = AgentLoopResult & { readonly direct?: boolean; readonly sent?: boolean }

/**
 * A step as the GOAL of its own level, in plain text the models already read (no new request lines):
 * `<step> (done when: <check>). Part of: <task>. Known: <fact>; <fact>.`
 */
function subgoalText(
  step: AgentPlanStep,
  within: readonly string[],
  notes: readonly string[]
): string {
  const check = step.check ? ` (done when: ${step.check})` : ''
  const part = within.length ? ` Part of: ${within.join(' > ')}.` : ''
  const known = notes.length ? ` Known: ${notes.join('; ')}.` : ''
  return `${step.title}${check}.${part}${known}`
}

export interface AgentLoopResult {
  /** success and fail come from the evaluator; stopped is the harness ending the task. */
  readonly outcome: 'success' | 'fail' | 'stopped'
  readonly summary: string
  readonly actions: number
  readonly handoffs: number
}

/** One line for PAST: tool errors can span lines. Same as the training data's compact(). */
function compact(text: string, max = 120): string {
  return String(text).replace(/\s+/g, ' ').trim().slice(0, max)
}

/** `user took over -> <what>`, with `nothing` when the user said nothing. */
function userEntry(said: string): string {
  return `user took over -> ${compact(said) || 'nothing'}`
}

export async function runAgentLoop<Image>(
  input: AgentLoopInput,
  ports: AgentLoopPorts<Image>
): Promise<AgentLoopResult> {
  const levels = input.nested ? Math.max(1, input.nested.levels ?? DEFAULT_PLAN_LEVELS) : 1
  const { direct: _direct, ...result } = await runLevel(input, ports, {
    depth: 0,
    levels,
    within: [],
    notes: [],
    memory: new RunMemory(),
    budget: { replans: 0 },
    task: input.goal,
    facts: { value: { checks: [], send: false }, sent: false }
  })
  return result
}

/** An action that sends: a click on a button named for it. */
const SENDS = /\bbutton "[^"]*\b(send|reply|post|share|forward)\b/i
/** A button that sends what is written (Reply and Forward open a form; Send sends it). */
const SEND_BUTTON = /\bbutton "([^"]*\bsend\b[^"]*)"/i

/** Words too common to tell one task part from another. */
const PART_STOP = new Set(
  'the and that this with from your their about what then also into onto have will them they there'.split(
    ' '
  )
)

/** Verbs that start a new part after a comma or "and": "…, pick an aisle seat and add one checked bag". */
const PART_VERB =
  'pick|choose|select|add|book|rebook|reserve|buy|order|set|include|request|attach|upload|pay|cancel|change|update|remove|invite|claim|move|push|shift|reschedule|postpone|tell|email|notify|send|reply|ask|let|file|submit|report|sign|register|archive|create|make|turn|pause|close|answer|chase|remind|follow|renew|fill|delete|forward|share|unsubscribe|put|limit|block|fix|assign|note|log|record|enter|edit|copy|rename'
/** A sentence that asks for something starts with a verb ("Please book…", "Send…"); one that only says how things are does not. */
const ASKS = new RegExp(
  `^(?:${PART_VERB}|go|check|find|look|get|help|handle|take|process|review|clean|sort|give|do|put|use|keep|stop|follow|buy|order|mark|apply|accept|decline|approve|draft|write|reply|respond|confirm|arrange|plan|schedule|block|moderate|tighten|fix|save|open|read|print|download|compare|call|join|leave|transfer|return|refund|track|resolve|assign|collect|prepare|organise|organize|tidy|subscribe|volunteer|reorder|restock|log|triage|deal|note|clear)\\b`,
  'i'
)
const PART_SPLIT = new RegExp(
  `,?\\s*\\b(?:including|and then|then|and also|also)\\b\\s*|(?:,|\\band)\\s+(?=(?:${PART_VERB})\\b)`,
  'i'
)

/**
 * The parts the task asks for, in its own order: each sentence that asks for something, split where a
 * new action starts. Sentences that only give context ("The offsite is on Saturday 12 December.") and
 * a trailing source note ("(Sam's email; …)") are not parts. Empty when no sentence asks for anything.
 */
export function taskParts(goal: string): string[] {
  let rawText = (goal.split(/ Known: /)[0] ?? goal).trimEnd()
  const withoutDot = rawText.endsWith('.') ? rawText.slice(0, -1).trimEnd() : rawText
  if (withoutDot.endsWith(')')) {
    const open = withoutDot.lastIndexOf('(')
    if (open !== -1 && !withoutDot.slice(open + 1, -1).includes(')')) {
      rawText = withoutDot.slice(0, open)
    }
  }
  const text = rawText.trim()
  const parts: string[] = []
  for (const sentence of text.split(/(?<=[.!?])\s+(?=[A-Z])/)) {
    const please = /^please\b/i.test(sentence.trim())
    // "In the store admin, create…", "On Chirp, deal with…": the place phrase stays on the part's
    // words but does not hide the ask.
    const s = sentence.replace(/^(?:please|also|then|and|now)\s+/i, '').trim()
    const bare = s.replace(/^(?:in|on|at|from|for|via|using)\s+[^,]{1,40},\s*/i, '')
    if (!please && !ASKS.test(bare)) continue
    const place = s.slice(0, s.length - bare.length)
    const pieces: string[] = []
    const cut = bare.split(new RegExp(`(${PART_SPLIT.source})`, 'i'))
    for (let i = 0; i < cut.length; i += 2) {
      const raw = cut[i] ?? ''
      const clause = i === 0 ? place + raw : raw
      let end = clause.length
      while (end > 0 && /\s/.test(clause[end - 1]!)) end--
      while (end > 0 && /[.,;:!?)\]]/.test(clause[end - 1]!)) end--
      const part = clause
        .slice(0, end)
        .replace(/^(?:please|also|then|and)\s+/i, '')
        .trim()
      if (!part) continue
      // Two words after a bare "and", naming no one, end the part before: "tell Priya the new flight and
      // claim number" split at the noun "claim" (26 Nov, flight_cancelled Flash run). ", claim
      // compensation" and "and tell Priya" stay parts.
      const sep = cut[i - 1] ?? ''
      if (
        pieces.length &&
        !sep.includes(',') &&
        /\band\b/i.test(sep) &&
        part.split(/\s+/).length <= 2 &&
        !/\s[A-Z]/.test(part)
      )
        pieces[pieces.length - 1] += ` and ${part}`
      else pieces.push(part)
    }
    for (const part of pieces) if (!parts.includes(part)) parts.push(part)
  }
  // "Order the monitor Lena asked for … and tell her the model": a mail part to "her/him/them" is to the
  // one person the task names; "tell her" had no one to address, and the run never wrote (27 Nov,
  // monitor_for_lena run f). Only with exactly one name in the task.
  const names = [
    ...new Set(
      [...text.matchAll(/(?<![.!?]\s|^)\b([A-Z][a-z]{2,})(?:\s+[A-Z][a-z]+)*\b/g)]
        .map((m) => m[1]!)
        .filter(
          (n) =>
            !/^(?:I|The|This|That|Sandbox|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December)$/.test(
              n
            )
        )
    )
  ]
  if (names.length !== 1) return parts
  return parts.map((part) =>
    part.replace(
      /^(tell|email|e-mail|mail|notify|let|remind|reply to|write to|message)\s+(?:her|him|them)\b/i,
      (_m, verb: string) => `${verb} ${names[0]}`
    )
  )
}

/** A part is covered when a plan step shares one of its words (4+ letters, not filler). */
function covers(titles: string, part: string): boolean {
  const words = (part.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !PART_STOP.has(w))
  return words.length === 0 || words.some((w) => titles.includes(w))
}

/** The user's sites from the goal's facts (`your accounts: Sandbox work (offgrid-work.test); ...`). */
export function accountSites(goal: string): { title: string; host: string }[] {
  const list =
    /your accounts: ([^]*?)(?:\.\s*$|\.\s+[A-Z]|$)/.exec(goal.split(/ Known: /)[1] ?? '')?.[1] ?? ''
  return [...list.matchAll(/(?<![^;()])([^;()]+)\(([a-z0-9-]+(?:\.[a-z0-9-]+)+)\)/gi)].map(
    (m) => ({
    title: m[1]!.trim(),
    host: m[2]!.toLowerCase()
  }))
}

/** A word as the site finder compares it: lower case, a plural "s" dropped ("Ads" meets "ad"). */
const siteWord = (w: string): string =>
  w.length > 2 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w

/** The task's own words (not filler), as the site finder compares them. Short words count: the work
 *  app's menu says "Ads" (26 Nov, ads_weekly_report: 4+ letter stems missed it, every site scored 0). */
export function taskStems(goal: string): string[] {
  const text = (goal.split(/ Known: /)[0] ?? goal).toLowerCase()
  return [
    ...new Set(
      (text.match(/[a-z]{2,}/g) ?? [])
        .filter((w) => !PART_STOP.has(w) && !SITE_STOP.has(w))
        .map(siteWord)
    )
  ]
}

/** How many of the task's words a page shows, as whole words. */
export function siteScore(stems: readonly string[], snapshot: string): number {
  // Not the "Your sites" bar every page carries: it names every site, so every site scored the same
  // (26 Nov, change_of_address: "shop" and "bank" matched the bar on all eight).
  const own = snapshot.replace(/^(\s*)- navigation "Your sites":[^\n]*\n(?:\1\s+[^\n]*\n?)*/m, '')
  const words = new Set((own.toLowerCase().match(/[a-z]{2,}/g) ?? []).map(siteWord))
  return stems.filter((stem) => words.has(stem)).length
}

/**
 * A table's repeated controls named by their row: every contact row had the same "Add note", "Add",
 * "Save" and "Merge into", and the actor clicked another row's "Merge into" (26 Nov, crm_from_email run
 * j). A control whose name shows in two or more rows reads `textbox "Add note — Dana Fox"`; refs stay.
 */
export function rowNamedControls(snapshot: string): string {
  const lines = snapshot.split('\n')
  const indent = (l: string): number => l.match(/^\s*/)?.[0].length ?? 0
  const CONTROL = /^(\s*- '?)(button|textbox|combobox|link|checkbox|spinbutton|searchbox) "([^"]*)"/
  const rows: { at: number[]; label: string }[] = []
  for (let i = 0; i < lines.length; i += 1) {
    const row = /^(\s*)- '?row\b(?: "([^"]*)")?/.exec(lines[i]!)
    if (!row) continue
    const at: number[] = []
    let first = ''
    for (let j = i + 1; j < lines.length && indent(lines[j]!) > row[1]!.length; j += 1) {
      if (!first)
        first =
          /- '?cell "([^"]*)"/.exec(lines[j]!)?.[1] ??
          (/- '?cell:([^\n]*)$/.exec(lines[j]!)?.[1]?.trimStart() || '')
      if (CONTROL.test(lines[j]!)) at.push(j)
    }
    const label = (first || row[2] || '')
      .replace(/["']/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 40)
    if (at.length && label) rows.push({ at, label })
  }
  const seen = new Map<string, number>()
  for (const r of rows)
    for (const n of new Set(r.at.map((j) => CONTROL.exec(lines[j]!)![3]!)))
      seen.set(n, (seen.get(n) ?? 0) + 1)
  for (const r of rows)
    for (const j of r.at) {
      const m = CONTROL.exec(lines[j]!)!
      if ((seen.get(m[3]!) ?? 0) >= 2)
        lines[j] = lines[j]!.replace(m[0], `${m[1]}${m[2]} "${m[3]} — ${r.label}"`)
    }
  return lines.join('\n')
}

/** Steps whose change a site confirms (a booking, a payment, an order, a claim): done only on its word. */
const TRANSACTION =
  /^\s*(?:please\s+)?(?:book|rebook|reserve|buy|order|pay|purchase|check out|checkout|claim|file|register|cancel|submit)\b/i

/** Words of a form heading that say nothing about its thing. */
const SEEK_STOP = new Set(
  'form online your this that with from number details renew renewal apply application request'.split(
    ' '
  )
)

/** Verbs of a change that loses or merges data: never done unless the task asks for that verb. */
// junk, spam, trash: "Select all" then "Junk" moved a whole inbox of 28 to Junk for "archive the newsletters" (26 Nov, inbox_newsletters run b).
const LOSS_VERBS =
  'merge|delete|remove|erase|discard|destroy|deactivate|close account|unsubscribe|cancel|archive|clear|junk|spam|trash|block'

/**
 * The page as the actor is offered it: without the controls it may not use. A button that loses or
 * merges data the task does not ask for, and a control whose action was refused on this page, are left
 * out with their sub-lines: refused and asked again on the same view, the actor named the same "Merge
 * into" thirty times (26 Nov, crm_from_email run o).
 */
export function withoutControls(
  snapshot: string,
  refused: ReadonlySet<string>,
  asked: string
): string {
  const lines = snapshot.split('\n')
  const out: string[] = []
  const indent = (l: string): number => l.match(/^\s*/)?.[0].length ?? 0
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    const ref = extractRef(line)
    const name = /^\s*- '?button "([^"]+)"/.exec(line)?.[1] ?? ''
    const verb = name
      ? new RegExp(`^\\W*(${LOSS_VERBS})\\b`, 'i').exec(name)?.[1]?.toLowerCase()
      : undefined
    const loss = verb && !new RegExp(`\\b${verb.replace(/e$/, '')}`, 'i').test(asked)
    if ((ref && refused.has(ref)) || loss) {
      const at = indent(line)
      while (i + 1 < lines.length && indent(lines[i + 1]!) > at) i++
      continue
    }
    out.push(line)
  }
  return out.join('\n')
}

/** The user's site a step opens ("Open Sandbox work"), from the task's account list; null otherwise. */
export function siteOfStep(title: string, goal: string): { title: string; host: string } | null {
  const trimmed = title.trim()
  const prefix = /^(?:open|go to|navigate to|visit|switch to)\s+(?:the\s+)?/i.exec(trimmed)
  const name = prefix ? trimmed.slice(prefix[0].length).trimStart().toLowerCase() : ''
  if (!name) return null
  return accountSites(goal).find((x) => x.title.toLowerCase() === name || x.host === name) ?? null
}

/** The user's site a step is done on ("Record the quote in the CRM (on Sandbox work)"); null otherwise. */
export function siteStepIsOn(title: string, goal: string): { title: string; host: string } | null {
  const name = /\(on ([^()]+)\)\s*$/i.exec(title.trim())?.[1]?.toLowerCase()
  if (!name) return null
  return accountSites(goal).find((x) => x.title.toLowerCase() === name) ?? null
}

/** The identifier look-up in progress, per run. */
const SEEKING = new WeakMap<
  object,
  {
    now: { words: string[]; back: string; field: string; stage: 'mail' | 'open' | 'read' } | null
    sought: Set<string>
  }
>()

/** Hosts the run's pages were on, per run (shared by every level). */
const HOSTS_SEEN = new WeakMap<object, Set<string>>()
// A bulk move the harness finished, per task: the list no longer shows the things it moved.
const BULK_DONE = new WeakMap<object, readonly string[]>()
const BULK_STEP = /\b(?:select|archive|move)\b/i
// Parts the harness already swept row by row, per task.
const SWEPT = new WeakMap<object, Set<string>>()
// How often the harness has tried each record without the site confirming it: a record that failed is
// tried once more, then left to the model, and never counted as done (Codex review on shared#92).
const SWEEP_TRIES = new WeakMap<object, Map<string, number>>()
const MAX_SWEEP_TRIES = 2
/** Runs whose list buy was tried (keyed by the run's memory): it runs once. */
const LIST_BUY = new WeakSet<object>()
// Tasks whose order part has put something in the cart.
const CARTED = new WeakSet<object>()
/** Runs whose item-quantity form the harness filled and the site saved: it is not filled again. */
const QTY_SAVED = new WeakSet<object>()
// The item the request's requirements picked, per task.
const PICKED = new WeakMap<object, string>()
const ORDERED = new WeakSet<object>()
/** A placed order ends the checkout and is remembered for the mail that reports it. */
function noteOrder(memory: object, snapshot: string): void {
  if (
    /\b(?:order\b[^\n]{0,40}\b(?:is placed|placed|confirmed|received)|payment of [^\n]{0,20} accepted)\b/i.test(
      snapshot
    )
  ) {
    CARTED.delete(memory)
    ORDERED.add(memory)
  }
}
// The site a task's buying is done on: the best-scored site that is not the mail site.
const ACT_SITE = new WeakMap<object, string>()
/** The site finder's pick and every site's score, per run. */
const SWEEP = new WeakMap<object, { start: string; host: string; scores: Map<string, number> }>()
const ORDER_PART = /\b(?:order|buy|purchase|get me|pick up)\b/i

/** The kind of app that holds a thing: a meeting lives in a calendar, which no page calls "meeting". */
const THING_HOME: readonly [RegExp, string][] = [
  [/\b(?:meeting|appointment|event|call|calendar)s?\b/i, 'calendar'],
  [/\b(?:file|document|doc|folder|photo|spreadsheet)s?\b/i, 'files'],
  [/\b(?:contact|address book)s?\b/i, 'contacts'],
  [/\b(?:note)s?\b/i, 'notes']
]

/** The apps a part's things live in, as words a site's own links show ("calendar"). */
export function thingHomes(part: string): string[] {
  return THING_HOME.filter(([re]) => re.test(part)).map(([, home]) => home)
}

/** Whether a page has a link or button named for an app ("Calendar"), whole word. */
export function linksTo(home: string, snapshot: string): boolean {
  return new RegExp(`^\\s*- '?(?:link|button|menuitem|tab) "[^"]*\\b${home}\\b[^"]*"`, 'im').test(
    snapshot
  )
}

/** A task part without its trailing condition ("… that fits my calendar", "… which is cheapest"). */
export function jobWords(part: string): string {
  return (
    part
      .replace(
        /(?<=\s)(?:that|which|who|whose|so that|so it|when|where|if|unless|as long as)\b.*$/i,
        ''
      )
      .trim() || part
  )
}

/** The places a task names for its things: "in the CRM", "on my calendar" -> CRM, calendar. */
export function taskPlaces(goal: string): string[] {
  const text = goal.split(/ Known: /)[0] ?? goal
  return [
    ...new Set(
      [
        ...text.matchAll(
          /\b(?:in|on|at|into|onto|to|from)\s+(?:the|my|our|your)\s+([A-Za-z][A-Za-z-]{1,})\b/g
        )
      ].map((m) => m[1]!)
    )
  ].filter((w) => !SITE_STOP.has(w.toLowerCase()))
}

/** Whether a site's own page (not the "Your sites" bar) shows a word, whole. */
export function siteShows(word: string, snapshot: string): boolean {
  const own = snapshot.replace(/^(\s*)- navigation "Your sites":[^\n]*\n(?:\1\s+[^\n]*\n?)*/m, '')
  return new RegExp(`\\b${word.replace(/[^A-Za-z-]/g, '')}\\b`, 'i').test(own)
}

/** Words every site shows or every task says: they tell no site apart. */
const SITE_STOP = new Set(
  (
    'an to of in on at by or it is be me my we us so if up as do no for are was its all any one out off new can our per via ' +
    'email send each please today when done after before some more most very just make sure find open check'
  ).split(' ')
)

/**
 * The page's one short menu link that names the step's own thing ("Ads" for "pause the live ad campaign"),
 * as a click; null when none, when two tie, or when the page is that link already. The actor went to
 * made-up addresses on other sites instead of the work app's own "Ads" link (26 Nov, ads_weekly_report).
 */
export function menuPick(
  step: string,
  snapshot: string,
  url: string | undefined,
  siteWords: readonly string[] = []
): string | null {
  // Not the words that name the user's sites: "Update the shop" matched the shop's own "Shop" link on
  // every page and took even Flash off the account page it was saving (26 Nov, change_of_address).
  // Not the step's own action: "Archive the newsletters" (or "Click Archive to archive them") opened the
  // Archive folder, a link named for the verb, not the thing it acts on (26 Nov, inbox_newsletters run a).
  const own = step.split(/ \(done when:|\. Part of: /)[0] ?? step
  const verbs = new Set(
    [
      /^\s*(?:please\s+)?([a-z]+)/i.exec(own)?.[1],
      /^\s*(?:click|press|tap|hit)\s+(?:the\s+)?"?([a-z]+)/i.exec(own)?.[1],
      ...[...own.matchAll(/\bto\s+([a-z]+)\b/gi)].map((m) => m[1])
    ]
      .filter((v): v is string => Boolean(v))
      // Only a verb that takes something away: "Claim compensation" needs the site's "Claims" link
      // (27 Nov, flight_cancelled ratchet r9c).
      .filter((v) => new RegExp(`^(?:${LOSS_VERBS})`, 'i').test(v))
      .map((v) => siteWord(v.toLowerCase()))
  )
  const stems = taskStems(step).filter((w) => !siteWords.includes(w) && !verbs.has(w))
  if (!stems.length) return null
  // A page that offers to finish the deal is where the part is done: "Book a flight" in the site's
  // menu took the run off the "Passenger and payment" page with "Confirm and pay" on it (27 Nov,
  // offsite_flight run d).
  if (
    /^\s*- button "(?:confirm(?: and pay| booking| order| purchase| payment)?|pay(?: now)?|book(?: now)?|place (?:my |your )?order|complete (?:order|purchase|booking)|buy now|purchase|reserve(?: now)?|submit(?: order| payment)?)"(?![^\n]*\[disabled\])/im.test(
      snapshot
    )
  )
    return null
  const lines = snapshot.split('\n')
  const links: { ref: string; href: string; score: number }[] = []
  for (let i = 0; i < lines.length; i += 1) {
    const m = /^\s*- link "([^"]{2,40})"[^\n]*\[ref=([\w-]+)\]/.exec(lines[i]!)
    if (!m || /^e99\d{3}$/.test(m[2]!) || m[1]!.trim().split(/\s+/).length > 3) continue
    const href = /^\s*- \/url: (\S+)/.exec(lines[i + 1] ?? '')?.[1] ?? ''
    const score = siteScore(stems, m[1]!)
    if (score > 0) links.push({ ref: m[2]!, href, score })
  }
  if (!links.length) return null
  const top = Math.max(...links.map((l) => l.score))
  const best = links.filter((l) => l.score === top)
  const hrefs = new Set(best.map((l) => l.href))
  if (hrefs.size !== 1) return null
  const href = best[0]!.href
  const path = url
    ? (() => {
        try {
          return new URL(url).pathname
        } catch {
          return ''
        }
      })()
    : ''
  if (href && path && (href === path || url === href)) return null
  return `click(${best[0]!.ref})`
}

/** Runs whose send was held once for having nothing to send (keyed by the run's memory). */
const HELD_SEND = new WeakSet<object>()

/** Tables each run has seen, newest last, one per header set (keyed by the run's memory). */
const TABLES_SEEN = new WeakMap<object, ReturnType<typeof snapshotTables>>()
function seeTables(memory: object, snapshot: string): void {
  const now = snapshotTables(snapshot)
  if (!now.length) return
  const keep = (TABLES_SEEN.get(memory) ?? []).filter(
    (t) => !now.some((n) => n.headers.join('|') === t.headers.join('|'))
  )
  TABLES_SEEN.set(memory, [...keep, ...now].slice(-6))
}

/** The verbs of changes the site reported done, per run (keyed by the run's memory). */
const DONE_VERBS = new WeakMap<object, Set<string>>()

/** Runs that already acted on a row a table's column picked (keyed by the run's memory). */
const COLUMN_PICKED = new WeakSet<object>()

/**
 * A part whose objects are two or more of the user's sites, one part per site with the same verb: "Update
 * the shop and the bank" was one step, and its sub-goal bounced between the two sites' links until a loop
 * rule passed it as done (26 Nov, change_of_address run a).
 */
export function perSiteParts(
  part: string,
  sites: readonly { title: string; host: string }[]
): string[] {
  const trimmed = part.trim()
  const ws = trimmed.search(/\s/)
  if (ws === -1 || sites.length < 2) return [part]
  const verb = trimmed.slice(0, ws)
  const rest = trimmed.slice(ws).trimStart()
  if (!rest) return [part]
  const titleWords = sites.map(({ title }) =>
    (title.toLowerCase().match(/[a-z]{2,}/g) ?? []).map(siteWord)
  )
  const shared = new Set(titleWords[0]!.filter((w) => titleWords.every((t) => t.includes(w))))
  const objects = rest.split(/,\s*(?:and\s+)?|(?<=\s)and(?=\s)/).map((o) => o.trim())
  const named = objects.map((o) => {
    const words = (o.toLowerCase().match(/[a-z]{2,}/g) ?? []).map(siteWord)
    return titleWords.findIndex((t) => t.some((w) => !shared.has(w) && words.includes(w)))
  })
  if (objects.length < 2 || named.some((i) => i < 0) || new Set(named).size !== named.length)
    return [part]
  return objects.map((o) => `${verb} ${o}`)
}

/** The task's own statements: its sentences that ask for nothing ("I moved to 18 Canal Street, …"). */
export function taskStatements(goal: string): string[] {
  const text = (goal.split(/ Known: /)[0] ?? goal).trim()
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map((x) => x.trim())
    .filter(
      (x) =>
        x.length > 8 &&
        !/^(?:hi|hello|hey|dear|thanks|thank you|cheers)\b[^,]*,?$/i.test(x) &&
        taskParts(x).length === 0
    )
}

const OWN_DETAILS =
  /\b(moved|move house|new address|my address|address|phone number|contact details|my details|email address|surname|name change)\b/i
const ACCOUNT_LINK =
  /^(my account|account|your account|profile|your profile|your details|my details|personal details|settings|account settings)$/i

/**
 * A step about the user's own details (an address, a phone number) on a site's page: the page's one
 * account link ("Account", "Your details", "Profile"), where sites keep them. The actor clicked the
 * bank's site link again and again on its own home page (26 Nov, change_of_address run b).
 */
export function accountLink(
  task: string,
  snapshot: string,
  url: string | undefined
): string | null {
  if (!OWN_DETAILS.test(task.split(/ Known: /)[0] ?? task)) return null
  const hits = snapshot
    .split('\n')
    .map((l, i, all) => ({
      m: /^\s*- link "([^"]+)"[^\n]*\[ref=([\w-]+)\]/.exec(l),
      href: /^\s*- \/url: (\S+)/.exec(all[i + 1] ?? '')?.[1] ?? ''
    }))
    .filter((x) => x.m && !/^e99\d{3}$/.test(x.m[2]!) && ACCOUNT_LINK.test(x.m[1]!.trim()))
  const hrefs = new Set(hits.map((h) => h.href))
  if (!hits.length || hrefs.size !== 1) return null
  const path = (() => {
    try {
      return url ? new URL(url).pathname : ''
    } catch {
      return ''
    }
  })()
  if (hits[0]!.href && (hits[0]!.href === path || hits[0]!.href === url)) return null
  return `click(${hits[0]!.m![2]})`
}

/** A text field whose name shares a word with the task ("Delivery address" for "the new address"). */
export function fieldNamed(task: string, snapshot: string): boolean {
  const stems = taskStems(task)
  const lines = snapshot.split('\n')
  return lines.some((l, i) => {
    if (!/^\s*- (?:textbox|combobox|spinbutton)\b/.test(l)) return false
    // An unnamed box takes the text just above it as its label (a <label> not tied to its input).
    const name =
      /^\s*- (?:textbox|combobox|spinbutton) "([^"]+)"/.exec(l)?.[1] ??
      /^\s*- (?:text|generic|paragraph)\b[^:]*:\s*(.+)$/.exec(lines[i - 1] ?? '')?.[1] ??
      ''
    return Boolean(name) && !/search/i.test(name) && siteScore(stems, name) > 0
  })
}

/** The words that name the user's sites ("shop", "bank"), from the goal's accounts. */
export function siteTitleWords(goal: string): string[] {
  return [
    ...new Set(
      accountSites(goal).flatMap(({ title }) =>
        (title.toLowerCase().match(/[a-z]{2,}/g) ?? []).map(siteWord)
      )
    )
  ]
}

/** A click on a link, once per link address in this set; null the second time. */
function onceEach(done: Set<string>, action: string | null, snapshot: string): string | null {
  if (!action) return null
  const ref = /^click\(([\w-]+)\)$/.exec(action)?.[1]
  const lines = snapshot.split('\n')
  const at = lines.findIndex((l) => ref && l.includes(`[ref=${ref}]`))
  const href = /^\s*- \/url: (\S+)/.exec(lines[at + 1] ?? '')?.[1] ?? action
  if (done.has(href)) return null
  done.add(href)
  return action
}

/** A page that asks to sign in: a password box. */
const SIGN_IN = /textbox "[^"]*password[^"]*"/i

/** Does the task name one of the sites itself ("on the airline", "offgrid-air.test")? Then it says where. */
export function namesSite(
  goal: string,
  sites: readonly { title: string; host: string }[]
): boolean {
  const text = (goal.split(/ Known: /)[0] ?? goal).toLowerCase()
  const words = new Set((text.match(/[a-z]{2,}/g) ?? []).map(siteWord))
  // A title's own words, not the ones every title shares ("Sandbox"): "update the shop" names the shop.
  const titleWords = sites.map(({ title }) =>
    (title.toLowerCase().match(/[a-z]{2,}/g) ?? []).map(siteWord)
  )
  const shared = new Set(titleWords[0]?.filter((w) => titleWords.every((t) => t.includes(w))) ?? [])
  return sites.some(
    ({ host }, i) =>
      text.includes(host) || titleWords[i]!.some((w) => !shared.has(w) && words.has(w))
  )
}

const asStep = (part: string): AgentPlanStep => ({
  title: part.charAt(0).toUpperCase() + part.slice(1),
  check: ''
})

/** The task's parts that no plan step mentions, as steps. */
export function missingParts(goal: string, plan: readonly AgentPlanStep[]): AgentPlanStep[] {
  const titles = plan.map((step) => step.title.toLowerCase()).join(' ')
  return taskParts(goal)
    .filter((part) => !covers(titles, part))
    .map(asStep)
}

/**
 * The top level's checklist: the planner's plan when it covers the task, with any part it left out
 * added before the send. A plan that leaves out the task's main (first) part, is a single step, or
 * misses half the parts is not the task's plan; the task's own parts are, each then planned as a
 * sub-goal (26 Nov, r20p on Sam's flight: "Open Sandbox airline" alone, padded with sentence pieces,
 * no booking step, 2 of 3 runs).
 */
export function topChecklist(goal: string, plan: readonly AgentPlanStep[]): AgentPlanStep[] {
  const parts = taskParts(goal)
  const titles = plan.map((step) => step.title.toLowerCase()).join(' ')
  const missing = parts.filter((part) => !covers(titles, part))
  const main = parts[0]
  if (
    parts.length > 1 &&
    (plan.length <= 1 ||
      (main !== undefined && !covers(titles, main)) ||
      missing.length * 2 >= parts.length)
  ) {
    return parts.map(asStep)
  }
  const at = plan.findIndex((step) => SEND_STEP.test(step.title))
  const add = missing.map(asStep)
  return at < 0 ? [...plan, ...add] : [...plan.slice(0, at), ...add, ...plan.slice(at)]
}

/** A page line naming a record's reference: "Booking reference YKFH3E confirmed", "Order #A1234". */
const REF_LINE =
  /\b(?:[Rr]eference|[Rr]ef|[Cc]onfirmation|[Bb]ooking|[Oo]rder|[Cc]laim|[Tt]icket|[Cc]ase|[Ii]nvoice)\b.{0,60}?\b(?=[A-Z0-9-]*\d)(?=[A-Z0-9-]*[A-Z])[A-Z0-9][A-Z0-9-]{4,}\b/

/** The lines of what the run read that name a record's reference, oldest first. */
export function refLines(text: string): string[] {
  return text.split('\n').filter((line) => REF_LINE.test(line))
}

/** The person whose thing the task acts on: "Record Dana's chair quote" -> Dana. Not "my", not a site. */
export function personThing(goal: string): string | null {
  const text = goal.split(/ Known: /)[0] ?? goal
  return /(?:^|[\s,])([A-Z][a-z]+)'s\s+[a-z]/.exec(text)?.[1] ?? null
}

const RECORD =
  '(?:flight|booking|order|reservation|trip|ticket|subscription|appointment|parcel|package|delivery|policy|claim|invoice)'
/**
 * The user's own thing the task acts on, as it already exists: "My Paris flight was cancelled",
 * "cancel my gym subscription". Null for one still to make ("book my flight to Paris"). The planner
 * saw only the inbox, searched for a new flight and booked it, the cancelled one never opened
 * (26 Nov, flight_cancelled run 1).
 */
export function ownRecord(goal: string): string | null {
  const thing = `my\\s+(?:[\\w-]+\\s+){0,2}?${RECORD}s?`
  const was = new RegExp(`\\b(${thing})\\s+(?:was|is|has been|got|were|are)\\b`, 'i').exec(goal)
  const acted = new RegExp(
    `\\b(?:rebook|change|cancel|return|refund|reschedule|upgrade|track|amend|modify)\\s+(${thing})\\b`,
    'i'
  ).exec(goal)
  return (was ?? acted)?.[1] ?? null
}

/** The page is on the user's mail site: a "Your sites" link named for mail points at this page's host. */
export function onMailSite(snapshot: string, url: string | undefined): boolean {
  const host = hostOf(url)
  if (!host) return false
  const lines = snapshot.split('\n')
  return lines.some(
    (l, i) =>
      /- link "[^"]*\bmail\b[^"]*"/i.test(l) &&
      hostOf(/\/url:\s*(\S+)/.exec(lines[i + 1] ?? '')?.[1]) === host
  )
}

/**
 * An action that changes the record rather than finds it: a choice made or a button pressed (not a
 * link, not a search). A look-first level that reaches one has found the record's own page; the
 * change itself is the parent plan's step (26 Nov, flight_cancelled run 6: the look level rebooked
 * the flight, was judged not done on "My trips", and the parent plan never knew the rebook had run).
 */
export function changesRecord(
  action: { name: string; args: readonly { kind: string; ref?: string }[] },
  snapshot: string
): boolean {
  if (/^(select|check|uncheck)$/.test(action.name)) return true
  const target = action.args[0]
  if (!/^(click|dblclick)$/.test(action.name) || target?.kind !== 'ref') return false
  const line = parsedLines(snapshot).find((l) => l.ref === target.ref)
  return (
    line?.role === 'button' &&
    !/\b(search|find|filter|sort|go|menu|more|close|back|next|previous)\b/i.test(line.name ?? '')
  )
}

/**
 * On the mail site, the user's site that sent the mail: the "Your sites" link whose host is the
 * domain of an address on the page (no-reply@offgrid-air.test -> the airline). The site that writes
 * about a record is the one that manages it (26 Nov, flight_cancelled run 7: the look level clicked
 * inside the email, which has no link, until it gave up). One such site only; null otherwise.
 */
export function senderSite(snapshot: string, url: string | undefined): string | null {
  if (!onMailSite(snapshot, url)) return null
  const here = hostOf(url)
  const domains = new Set(
    [...snapshot.matchAll(/(?<![\w.+-])[\w.+-]+@([\w-]+(?:\.[\w-]+)+)/g)].map((m) =>
      m[1]!.toLowerCase()
    )
  )
  const lines = snapshot.split('\n')
  const sites = new Set<string>()
  for (let i = 0; i < lines.length; i++) {
    const link = /- link "[^"]*" \[ref=([\w-]+)\]/.exec(lines[i] ?? '')
    const host = hostOf(/\/url:\s*(\S+)/.exec(lines[i + 1] ?? '')?.[1])
    if (link && host && host !== here && domains.has(host)) sites.add(`click(${link[1]})`)
  }
  return sites.size === 1 ? [...sites][0]! : null
}

/** Words too common to tie a goal to a page. */
const PLAIN = new Set([
  'after',
  'before',
  'about',
  'their',
  'there',
  'which',
  'where',
  'while',
  'would',
  'should',
  'could',
  'other',
  'these',
  'those',
  'first',
  'every',
  'thing',
  'things',
  'there',
  'until',
  'since',
  'within'
])

/**
 * The page a sub-goal is planned on, as the planner sees it: the user's sites bar and the page's
 * heading only, when no word of the sub-goal is on the page. A plan made from an unrelated form went
 * back into that form (26 Nov, flight_cancelled run 12: "Move the client meeting" planned on the
 * claims page as "Dismiss the type spinbutton", "Make a new claim"). The whole page otherwise.
 */
export function planningView(goal: string, snapshot: string): string {
  const own = (goal.split(/ \(done when:|\. Part of: /)[0] ?? goal).toLowerCase()
  const stems = [
    ...new Set(
      (own.match(/[a-z]{5,}/g) ?? []).filter((w) => !PLAIN.has(w)).map((w) => w.slice(0, 5))
    )
  ]
  const lines = snapshot.split('\n')
  const bar = lines.findIndex((l) => /- navigation "Your sites"/.test(l))
  if (!stems.length || bar < 0) return snapshot
  let end = bar + 1
  while (end < lines.length && /^\s{2,}- /.test(lines[end] ?? '')) end += 1
  const page = [...lines.slice(0, bar), ...lines.slice(end)].join('\n').toLowerCase()
  if (stems.some((st) => page.includes(st))) return snapshot
  const heading = lines.find((l) => /- heading "/.test(l))
  return [...lines.slice(bar, end), ...(heading ? [heading.trim()] : [])].join('\n')
}

/** Two step titles that say the same thing, case and punctuation aside. */
function sameTitle(a: string, b: string): boolean {
  const key = (t: string): string =>
    t
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
  return key(a) === key(b)
}

/** One level of the loop: the task itself, or a sub-goal of it. */
async function runLevel<Image>(
  input: AgentLoopInput,
  given: AgentLoopPorts<Image>,
  level: PlanLevel
): Promise<LevelResult> {
  const { goal } = input
  // Every page the run reads records its host (HOSTS_SEEN): a step done on a site needs the run to have
  // been there.
  if (!HOSTS_SEEN.has(level.memory)) HOSTS_SEEN.set(level.memory, new Set())
  const hostsSeen = HOSTS_SEEN.get(level.memory)!
  const ports: AgentLoopPorts<Image> = {
    ...given,
    observe: async () => {
      const o = await given.observe()
      const host = hostOf(o.url)
      if (host) hostsSeen.add(host)
      return o
    }
  }
  const nestable = level.depth + 1 < level.levels
  /** Steps already run as their own level: never expanded twice. */
  const expanded = new Set<number>()
  /** Steps a sub-level finished (its own success checks ran there). */
  const subDone = new Set<number>()
  /** The thing this part names by description, and the record found for it. */
  const levelThing = level.depth > 0 && !level.look ? partThing(goal) : null
  /** The record found for each part, by step (a sub-level is one part: key 0). */
  const boundFor = new Map<number, string | null>()
  /** A bound part whose record page shows an asked value not chosen ("Closed" with Status "Open"). */
  const valuesLeft = (key: number, title: string): string[] => {
    const at = boundFor.get(key)
    return at && (obs.url ?? '').replace(/[?#].*$/, '') === at.replace(/[?#].*$/, '')
      ? askedValuesUnset(title, obs.snapshot)
      : []
  }
  /** A bound record's id, from its address ("/helpdesk/T-881" -> "T-881"). */
  const recordId = (href: string | null | undefined): string =>
    href
      ? decodeURIComponent(
          href
            .replace(/[?#].*$/, '')
            .replace(/\/+$/, '')
            .split('/')
            .pop() ?? ''
        )
      : ''
  /** A changed field on a part's record not saved yet, by part: its ref. */
  const unsaved = new Map<number, string>()
  /** Parts whose record showed values they ask for ("Closed", "Urgent"): done once those are saved. */
  const askedOn = new Set<number>()
  /** Answer parts that wrote their reply on the record (typed, or a canned answer picked). */
  const wrote = new Set<number>()
  const ANSWERS = /\b(?:answer|reply|respond|write back)\b/i
  /** Parts that already looked for their list one page up. */
  const climbed = new Set<number>()
  // The step the plan last showed and the action count when it started: a step nothing was done for
  // cannot end the run.
  let shownStep = 0
  let stepFrom = 0
  // The step the harness moved to on its own (a sub-goal the site confirmed), not the evaluator.
  let advancedTo = 0
  const showPlan = (): void => {
    if (current !== shownStep) {
      shownStep = current
      stepFrom = actions
    }
    ports.onEvent?.({
      type: 'plan',
      plan,
      current,
      ...(level.depth ? { depth: level.depth } : {})
    })
  }
  const maxActions = input.maxActions ?? AGENT_MAX_ACTIONS
  const progress = (text: string): void =>
    ports.onEvent?.({ type: 'progress', text, ...(level.depth ? { depth: level.depth } : {}) })
  if (level.depth === 0) progress('Reading the page')
  let obs = await ports.observe()
  level.memory.add(pageFacts('', obs.snapshot))
  // A step done on a named site starts there: "Move the client meeting … (on Sandbox cloud)" began on the
  // airline, its actor clicked another site in the bar, then booked flights again (26 Nov,
  // flight_cancelled run e). The harness opens the site's home once; the step's own plan goes on from it.
  if (level.depth > 0) {
    const on = siteStepIsOn(
      (goal.split(/ \(done when:|\. Part of: /)[0] ?? goal).trim(),
      level.task ?? goal
    )
    const go =
      on && hostOf(obs.url) !== on.host ? parseAgentAction(`goto("https://${on.host}/")`) : null
    if (on && go?.ok) {
      progress(`Opening ${on.title}`)
      await ports.execute(go.value, obs.snapshot)
      obs = await ports.observe()
      level.memory.add(pageFacts('', obs.snapshot))
    }
  }
  /** Remember what the user said and what the page shows now. */
  const heard = (said: string, prev: string): void => {
    if (said.trim()) level.memory.add([`user said: ${compact(said, 240)}`])
    level.memory.add(pageFacts(prev, obs.snapshot))
  }
  const past: string[] = []
  let last = 'task started'
  let actions = 0
  let handoffs = 0
  let invalid = 0
  // The site the task is about first: a task names what to do, not where. The models picked the mail and
  // the cloud for "pause the ad campaign" and never opened the work app that holds the campaigns (26 Nov,
  // ads_weekly_report: 0/2). Each site's home page is read once; the run starts on the one that shows the
  // most of the task's own words, and stays put unless a site beats the page it is on.
  const sites = level.depth === 0 && nestable && !level.look ? accountSites(goal) : []
  // Each later part's own site, when one home page alone shows the most of its words.
  const partSites = new Map<string, string>()
  if (sites.length >= 2 && !namesSite(goal, sites)) {
    progress('Finding the site for this task')
    // The first thing to do decides where to start: "email Marco" pulled the mail app level with the work
    // app that holds the campaigns (26 Nov, ads_weekly_report run f: mail 1, cloud 1, work 1).
    const firstJob = taskParts(goal).find((part) => !SEND_STEP.test(asStep(part).title))
    // The job's own words, not its condition: "Book a dentist appointment next week that fits my
    // calendar" tied the calendar site with the one that books, and the run booked in the calendar
    // (26 Nov, dentist_booking run a).
    const stems = taskStems(jobWords(firstJob ?? goal))
    const here = siteScore(stems, obs.snapshot)
    const startedAt = obs.url
    const scored: { title: string; host: string; score: number }[] = []
    const pages = new Map<string, string>()
    const startPage = new Map<string, string>()
    for (const site of sites) {
      const go = parseAgentAction(`goto("https://${site.host}/")`)
      if (!go.ok) continue
      const outcome = await ports.execute(go.value, obs.snapshot)
      if (outcome.isError) continue
      obs = await ports.observe()
      // A sign-in page is filled in from the Vault a moment later; its home page is behind it (26 Nov:
      // the work app scored 0 on its sign-in page, its campaigns one page on).
      const wait = parseAgentAction('wait(1)')
      for (let i = 0; i < 3 && wait.ok && SIGN_IN.test(obs.snapshot); i++) {
        await ports.execute(wait.value, obs.snapshot)
        obs = await ports.observe()
      }
      // A tie goes to the site whose own menu names the job ("Ads"): the cloud dashboard's text matched
      // as much as the work app's menu (26 Nov, ads_weekly_report run q started on the cloud).
      let score =
        siteScore(stems, obs.snapshot) +
        (menuPick(firstJob ?? goal, obs.snapshot, obs.url) ? 0.5 : 0)
      const home = obs.snapshot
      // A home page that is only a menu is scored by the pages it links to: the work app's home listed
      // "Store admin", "CRM"… and none of the task's words (27 Nov, restock_out_of_stock: work 0, the run
      // drafted nothing in the shop). The run starts on the best of them.
      for (const path of hubLinks(home).slice(0, 8)) {
        const hop = parseAgentAction(`goto(${JSON.stringify(`https://${site.host}${path}`)})`)
        if (!hop.ok || (await ports.execute(hop.value, obs.snapshot)).isError) continue
        obs = await ports.observe()
        const deep = siteScore(stems, obs.snapshot)
        if (deep > score) {
          score = deep
          startPage.set(site.title, obs.url || `https://${site.host}${path}`)
        }
      }
      scored.push({ ...site, score })
      pages.set(site.title, home)
    }
    const best = scored.reduce<(typeof scored)[number] | null>(
      (a, b) => (!a || b.score > a.score ? b : a),
      null
    )
    const doer = scored
      .filter((x) => x.score > 0 && !onMailSite(pages.get(x.title) ?? '', `https://${x.host}/`))
      .sort((x, y) => y.score - x.score)[0]
    if (doer) ACT_SITE.set(level.memory, doer.title)
    if (best && best.score > here)
      SWEEP.set(level.memory, {
        start: best.title,
        host: best.host,
        scores: new Map(scored.map((x) => [x.title, x.score]))
      })
    const moveTo = best && best.score > here ? best : null
    ports.onEvent?.({
      type: 'guard',
      text: `sites read: ${scored.map((x) => `${x.title} ${x.score}`).join(', ')}; here ${here}; ${moveTo ? `start on ${moveTo.title}` : 'stay'}`
    })
    const target = moveTo
      ? (startPage.get(moveTo.title) ?? `https://${moveTo.host}/`)
      : startedAt && /^https?:/.test(startedAt)
        ? startedAt
        : null
    const go = target ? parseAgentAction(`goto(${JSON.stringify(target)})`) : null
    if (go?.ok) {
      await ports.execute(go.value, obs.snapshot)
      obs = await ports.observe()
    }
    level.memory.add(pageFacts('', obs.snapshot))
    // A place the task names ("in the CRM") that one site alone shows is where those steps go: the
    // planner opened the forms site for "Record … in the CRM" while the work app's menu said CRM (26 Nov,
    // crm_from_email run b). Every step is told, as a known fact.
    for (const place of taskPlaces(goal)) {
      const on = scored.filter((x) => siteShows(place, pages.get(x.title) ?? ''))
      if (on.length === 1) {
        level.notes.push(`site for the ${place}: ${on[0]!.title} (${on[0]!.host})`)
        ports.onEvent?.({ type: 'guard', text: `the ${place} is on ${on[0]!.title}` })
      }
    }
    // A later part done somewhere else is told where: "move the client meeting" was tried on the
    // airline's claim form the run was still on, and the run never opened the calendar (26 Nov,
    // flight_cancelled run a). A part whose words one site alone shows most is done on that site.
    for (const part of taskParts(goal).flatMap((x) => perSiteParts(x, sites))) {
      if (
        part === firstJob ||
        SEND_STEP.test(asStep(part).title) ||
        /\(on [^()]+\)\s*$/.test(part) ||
        namesSite(part, sites)
      )
        continue
      const partStems = taskStems(jobWords(part))
      // The app the part's thing lives in outweighs a page that mentions the thing: a social post said
      // "meeting" and won the meeting over the cloud, whose menu says Calendar (26 Nov, run b).
      const homes = thingHomes(jobWords(part))
      const each = [...pages].map(([title, page]) => ({
        title,
        score: siteScore(partStems, page) + 2 * homes.filter((h) => linksTo(h, page)).length
      }))
      const top = Math.max(0, ...each.map((x) => x.score))
      const winners = each.filter((x) => x.score === top)
      if (top >= 1 && winners.length === 1) partSites.set(part, winners[0]!.title)
    }
    if (partSites.size)
      ports.onEvent?.({
        type: 'guard',
        text: `parts placed: ${[...partSites].map(([p, t]) => `${compact(p, 40)} on ${t}`).join('; ')}`
      })
    // The finder's own visits are not the task's: only where the run works from here on counts.
    hostsSeen.clear()
    if (hostOf(obs.url)) hostsSeen.add(hostOf(obs.url))
    if (moveTo) {
      past.push(`Open ${moveTo.title} -> done`)
      progress(`Working on ${moveTo.title}`)
    }
  }
  // A person's thing the task acts on ("Record Dana's chair quote in the CRM") is in their own message:
  // it is read first, and what it says goes to every step as a known fact. The run recorded nothing,
  // having never opened the quote (26 Nov, crm_from_email run c; Flash opened it first).
  const sender = level.depth === 0 && nestable && !level.look ? personThing(goal) : null
  if (sender) {
    const wait = parseAgentAction('wait(1)')
    for (let i = 0; i < 3 && wait.ok && !/- row\b/.test(obs.snapshot); i++) {
      await ports.execute(wait.value, obs.snapshot)
      obs = await ports.observe()
    }
    const open = personMessageLink(sender, obs.snapshot)
    const act = open ? parseAgentAction(open) : null
    if (act?.ok) {
      progress(`Reading ${sender}'s message first`)
      const before = obs.snapshot
      await ports.execute(act.value, obs.snapshot)
      obs = await ports.observe()
      // The mail app fills the message body a moment after the click: read it once it stops growing
      // (26 Nov, crm_from_email run h: "Message Body" was still empty, the quote figure never read).
      const textOf = (snap: string): string[] =>
        pageFacts(before, snap)
          .filter((f) => !/^Page Title\b/i.test(f))
          .filter(
            (f) =>
              !/^(?:button|menuitem|link|generic|row|cell|img|checkbox|region)\b[^:]*:?\s*$/i.test(
                f
              )
          )
          .filter((f) => /[A-Za-z0-9]{2}/.test(f.replace(/^[^:]*:/, '')) || !/:/.test(f))
      let said = textOf(obs.snapshot)
      for (let i = 0; i < 3 && wait.ok; i++) {
        await ports.execute(wait.value, obs.snapshot)
        obs = await ports.observe()
        const more = textOf(obs.snapshot)
        if (more.join(' ').length <= said.join(' ').length) break
        said = more
      }
      level.memory.add(said)
      if (said.length)
        level.notes.push(
          `${sender}'s message: ${compact(said.join(' '), 300)}`.slice(0, MAX_NOTE_CHARS * 2)
        )
      ports.onEvent?.({ type: 'guard', text: `harness: ${open} (${sender}'s message, read first)` })
    } else {
      ports.onEvent?.({
        type: 'guard',
        text: `no message from ${sender} on this page (${(obs.snapshot.match(/- row\b/g) ?? []).length} rows)`
      })
    }
  }
  // The user's own thing first: the plan is made from its page, where the site offers what can be
  // done to it ("Rebook free of charge", "Make a claim"), not from wherever the task started.
  const record = level.depth === 0 && nestable ? ownRecord(goal) : null
  if (record) {
    progress(`Finding ${record.replace(/^my\s+/i, 'your ')} first`)
    const lookGoal = `Open ${record} on the site that manages it, not an email about it (done when: the site's own page for it is shown, with what can be done to it). Part of: ${goal}`
    ports.onEvent?.({ type: 'subgoal', depth: 1, goal: lookGoal })
    const result = await runLevel(
      { goal: lookGoal, maxActions: input.maxActions ?? AGENT_MAX_ACTIONS },
      ports,
      {
        ...level,
        depth: 1,
        within: [goal],
        look: true
      }
    )
    ports.onEvent?.({ type: 'subgoal', depth: 1, goal: lookGoal, result })
    actions += result.actions
    handoffs += result.handoffs
    obs = await ports.observe()
    level.memory.add(pageFacts('', obs.snapshot))
    if (result.outcome === 'success') {
      const key = recordKeyOf(obs.snapshot, obs.url)
      if (key) level.facts.key = key
      level.notes.push(
        `opened ${record}${key ? ` (${key})` : ''}: ${compact(result.summary, MAX_NOTE_CHARS)}`.slice(
          0,
          MAX_NOTE_CHARS
        )
      )
      past.push(`Open ${record} -> done`)
    }
  }
  // A task that names two or more parts is planned as those parts, in its own order; the planner then
  // plans inside each one as a sub-goal. The planner's own top plan added steps the task never asked
  // for and left out the one it did (26 Nov, r20p on Sam's flight: "Open Sandbox forms", "Enter
  // booking reference and submit"; earlier "Open Sandbox airline" alone, no booking).
  // A part that names a place the site finder found on one site says which site: the planner read the
  // fact in "Known:" and still planned "Navigate to the CRM or contact management site" (26 Nov,
  // crm_from_email run f).
  const placeSites = new Map(
    level.notes
      .map((n) => /^site for the (\S+): (.+?) \(/.exec(n))
      .filter((m): m is RegExpExecArray => Boolean(m))
      .map((m) => [m[1]!, m[2]!])
  )
  const placed = (part: string): string =>
    partSites.has(part) && !taskPlaces(part).some((w) => placeSites.has(w))
      ? `${part} (on ${partSites.get(part)})`
      : part.replace(
          /\b((?:in|on|at|into|onto|to|from)\s+(?:the|my|our|your)\s+([A-Za-z][A-Za-z-]+))\b/,
          (all, _p, word: string) =>
            placeSites.has(word) ? `${all} (on ${placeSites.get(word)})` : all
        )
  const fixed =
    level.depth === 0 && !level.look
      ? taskParts(goal)
          .flatMap((part) => perSiteParts(part, accountSites(goal)))
          .map(placed)
      : []
  let planned: string | null =
    fixed.length >= 2 ? fixed.map((part, i) => `${i + 1} ${asStep(part).title}`).join('\n') : null
  // A sub-goal is planned with the task's finished parts as DONE, the re-plan form the planner knows:
  // given only "Part of: <the whole task>", it planned the whole task again, rebook and claim already
  // done (26 Nov, flight_cancelled run 13: "Move the client meeting" planned as "Claim compensation").
  const sub = level.depth > 0 && !level.look
  const finished: AgentPlanStep[] = sub
    ? level.notes
        .filter((n) => !/: last try: /.test(n))
        .filter((n) => !/^site for the |^[A-Z][a-z]+'s message: /.test(n))
        .map((n) => ({
          title: compact(
            (n.split(/ \(done when:|\. Part of: |: /)[0] ?? n).replace(/^opened /, 'Open '),
            80
          ),
          check: ''
        }))
    : []
  const own = (goal.split(/ \(done when:|\. Part of: /)[0] ?? goal).trim()
  progress(
    level.depth === 0
      ? planned
        ? `The task has ${fixed.length} parts`
        : 'Planning the task'
      : `Planning: ${compact(own, 80)}`
  )
  while (planned === null) {
    const view = sub ? planningView(goal, obs.snapshot) : obs.snapshot
    planned = await reply(
      ports.planner(
        plannerRequest(
          finished.length
            ? {
                goal,
                snapshot: view,
                done: finished,
                reason: `only this part is left now: ${compact(own, 120)}`
              }
            : { goal, snapshot: view }
        )
      )
    )
    if (planned === null) {
      const said = await ports.userTookOver()
      if (said !== null) {
        handoffs += 1
        last = userEntry(said)
      }
      obs = await ports.observe()
    }
  }
  // Every numbered line is read (the planner may number on from DONE or from 1); a step that repeats
  // a finished part is dropped.
  const read = parseAgentPlan(agentReplyText(planned, 'planner'))
  const kept = read.ok
    ? read.value.filter((step) => !finished.some((f) => sameTitle(f.title, step.title)))
    : []
  const first = read.ok && kept.length ? { ok: true as const, value: kept } : read
  if (!first.ok) return stop(`The plan could not be read: ${first.error}.`, 0, handoffs)
  // The plan is the task's checklist: steps written twice in a row are one step (25 Nov: "Confirm
  // the seat" seven times over).
  let plan: AgentPlanStep[] = first.value.filter(
    (step, i, all) => i === 0 || !sameTitle(step.title, all[i - 1]?.title ?? '')
  )
  // Every part the task names is on the checklist: a part no step covers is added last (25 Nov:
  // "..., including telling the travel desk" planned without it, the checklist then fixed without it).
  if (level.depth === 0) plan = topChecklist(goal, plan)
  // Dates in the plan are the task's dates; sub-goals carry the whole task, so it holds there too.
  plan = taskDates(plan, level.task)
  // The task's requirements, fixed now: no later plan adds or changes one.
  if (level.depth === 0) {
    level.facts.value = taskFacts(goal, plan, level.memory.text)
    const { checks, send, sendAsk: ask } = level.facts.value
    // A send the task asks for and the plan left out is its last step.
    if (ask && !plan.some((step) => SEND_STEP.test(step.title)))
      plan = [...plan, { title: ask, check: '' }]
    if (checks.length || send)
      ports.onEvent?.({
        type: 'guard',
        text: `requires: ${[...checks, ...(send ? ['a real send'] : [])].join('; ')}`
      })
  }
  // The task's send is the top level's step: a sub-plan's own send step is dropped (25 Nov, run 11:
  // "Confirm the booking" planned a send, opened mail, then searched flights again from there).
  if (level.depth > 0 && level.facts.value.send)
    plan = plan.filter((step) => !SEND_STEP.test(step.title))
  if (level.later?.length) plan = ownSteps(plan, level.later)
  // Nested: the planner decides. A sub-goal it plans as a single step needs no plan of its own;
  // the parent's actor does it, judged by the parent's evaluator.
  if (level.depth > 0 && plan.length <= 1 && !level.look) {
    return {
      outcome: 'stopped',
      summary: 'one step: done directly',
      actions: 0,
      handoffs,
      direct: true
    }
  }
  // A sub-goal planned as the whole task (25 Nov: "Filter results" planned as 12 steps through seat
  // and bag, then re-planned 11 times) keeps only its first steps: the parent's plan has the rest.
  if (level.depth > 0 && plan.length > MAX_SUB_STEPS) plan = plan.slice(0, MAX_SUB_STEPS)
  // A first step that leaves the site the finder picked for one that showed fewer of the task's words is
  // dropped while the run is still there: SAM planned "Open Sandbox shop" from the store admin that holds
  // the restock form, and the harness took it there (27 Nov, restock_out_of_stock run a).
  const sweep = SWEEP.get(level.memory)
  if (sweep && !level.look && hostOf(obs.url) === sweep.host) {
    while (plan.length > 1) {
      const to = siteStepTitle(plan[0]!.title, [...sweep.scores.keys()])
      if (
        !to ||
        to === sweep.start ||
        (sweep.scores.get(to) ?? 0) >= (sweep.scores.get(sweep.start) ?? 0)
      )
        break
      ports.onEvent?.({
        type: 'guard',
        text: `dropped "${plan[0]!.title}": ${sweep.start} shows more of the task`
      })
      plan = plan.slice(1)
    }
  }
  /** The user's own thing this look-first level opens. */
  const looking = level.look ? ownRecord(level.task) : null
  let current = 1
  showPlan()
  /** Re-plans made at this level; a sub-goal hands its step back after MAX_SUB_REPLANS. */
  let localReplans = 0
  /** Times each step of this level was planned again on its own. */
  const stepTries = new Map<number, number>()
  /** Steps left undone after every way of doing them failed: the run goes on, and never ends "success". */
  const setAside = new Set<number>()

  /** A user take over since the last check: the evaluator judges the new screen next. */
  const tookOver = async (): Promise<boolean> => {
    const said = await ports.userTookOver()
    if (said === null) return false
    handoffs += 1
    last = userEntry(said)
    ports.onEvent?.({ type: 'user', entry: last })
    const prev = obs.snapshot
    obs = await ports.observe()
    heard(said, prev)
    return true
  }

  let repeatReplans = 0
  let rejected = 0
  let unreadable = 0
  /** Action lines that came back with an error on this task: not run again. */
  const failed = new Set<string>()
  /**
   * Clicks that did nothing, until the page next changes: not run again (25 Nov, r18: the email
   * row clicked 6 times and "Travel Desk" 10 times, no reaction, each re-plan the same click).
   */
  const dead = new Set<string>()
  const clickKey = (l: string): string => {
    const hash = l.indexOf('#')
    return sansFrame((hash === -1 ? l : l.slice(0, hash)).trim())
  }
  /** Refs whose action was refused on this level: the actor is no longer offered them. */
  const refused = new Set<string>()
  /** A value the harness is looking up in the mail for a form's identifier box, and where to come back. */
  // Run-wide: a sub-level that set it may end before the look-up runs (26 Nov, fine_and_registration run c).
  if (!SEEKING.has(level.memory)) SEEKING.set(level.memory, { now: null, sought: new Set() })
  const seeking = SEEKING.get(level.memory)!
  const sought = seeking.sought
  const blocked = (l: string): string | null =>
    failed.has(bare(l))
      ? 'it already failed'
      : dead.has(clickKey(l))
        ? 'it did nothing last time'
        : (doneVerbAgain(l) ??
          unaskedLoss(l) ??
          unseenValue(l) ??
          otherPartsValue(l) ??
          echoedReply(l) ??
          selectAllMixed(l) ??
          emptySend(l))
  /** A select-all over rows that are not all the task's thing. */
  const emptySend = (l: string): string | null => {
    if (!/^(click|dblclick)\(/.test(l)) return null
    const name = /button "([^"]+)"/.exec(actionKind(l, obs.snapshot))?.[1] ?? ''
    return /^\W*send\b/i.test(name) && bodyEmpty(obs.snapshot)
      ? 'the message says nothing of its own yet: write what the task asks it to tell, then send'
      : null
  }
  const selectAllMixed = (l: string): string | null => {
    const ref = /^(?:click|check)\(\s*((?:f\d+)?e\d+)/.exec(l)?.[1]
    if (!ref) return null
    const row = obs.snapshot.split('\n').find((x) => x.includes(`[ref=${ref}]`)) ?? ''
    const name = /"([^"]+)"/.exec(row)?.[1] ?? ''
    const own =
      (level.depth > 0
        ? goal.split(/ \(done when:|\. Part of: /)[0]
        : (level.task ?? goal).split(/ Known: /)[0]) ?? ''
    return mixedSelectAll(
      name,
      partThing(own) ??
        partThing(
          `the ${/\b(?:all|every|each)\s+(?:the\s+|my\s+)?([a-z]+)/i.exec(own)?.[1] ?? ''}`
        ),
      obs.snapshot
    )
  }
  /** An answer that repeats the message it answers: the reply to "I was charged twice …" was that same
   *  sentence, the site saved it, and the run called the ticket answered (26 Nov, helpdesk_triage run o). */
  const echoedReply = (l: string): string | null => {
    const m = /^(?:type|fill)\(\s*(?:f\d+)?e\d+\s*,\s*"([^"]{12,})"/.exec(l)
    if (!m) return null
    const own =
      (level.depth > 0 ? goal.split(/ \(done when:|\. Part of: /)[0] : plan[current - 1]?.title) ??
      ''
    if (!/\b(?:answer|reply|respond|write back)\b/i.test(own)) return null
    const norm = (t: string): string =>
      t
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
    const typed = norm(m[1]!)
    const said = obs.snapshot
      .split('\n')
      .filter((x) => !/- '?(?:textbox|combobox|option)\b/.test(x))
      .map((x) => norm(x.replace(/^\s*- [a-z]+(?: \[[^\]]*\])*:?\s*/, '')))
    return said.some((x) => x.length >= 12 && (x.includes(typed) || typed.includes(x)))
      ? 'that repeats the message already on the page: write the answer to it (a canned answer fits), not the message'
      : null
  }
  /** A value another part asks for, put on this part's record: the actor set "Urgent" (asked for the
   *  breach ticket) on the double-charge and the sorted tickets, and typed "Double charge" as a tag on
   *  the sorted one (26 Nov, helpdesk_triage run e). While a part works on its own record, a value
   *  whose words belong to another part and not to this one is refused. */
  const otherPartsValue = (l: string): string | null => {
    const key = level.depth > 0 ? 0 : current
    if (!boundFor.get(key)) return null
    const m = /^(?:select|type|fill)\(\s*(?:f\d+)?e\d+\s*,\s*"([^"]*)"/.exec(l)
    if (!m) return null
    const words = (t: string): Set<string> =>
      new Set(
        (t.match(/[a-z]{3,}/gi) ?? []).map((w) => w.toLowerCase().replace(/(?:ing|ed|es|s|e)$/, ''))
      )
    const own = words(
      (level.depth > 0 ? goal.split(/ \(done when:|\. Part of: /)[0] : plan[current - 1]?.title) ??
        ''
    )
    const others = words(
      (level.depth > 0
        ? (level.later ?? [])
        : plan.filter((_, i) => i !== current - 1).map((p) => p.title)
      ).join(' ')
    )
    const value = [...words(m[1]!)]
    if (!value.length || value.some((w) => own.has(w))) return null
    if (value.some((w) => others.has(w)))
      return `"${m[1]}" belongs to another part of the task, not this one: on this record do only what this part asks`
    // A dropdown another part speaks to (Priority: "urgent") is left alone by a part that names none of
    // its options: the actor set Priority "High" on the double-charge and sorted tickets (run g).
    if (/^select\(/.test(l)) {
      const ref = /^select\(\s*((?:f\d+)?e\d+)/.exec(l)?.[1]
      const lines = obs.snapshot.split('\n')
      const at = lines.findIndex((x) => x.includes(`[ref=${ref}]`))
      if (at >= 0) {
        const indent = lines[at]!.match(/^\s*/)?.[0].length ?? 0
        const options: string[] = []
        for (
          let j = at + 1;
          j < lines.length && (lines[j]!.match(/^\s*/)?.[0].length ?? 0) > indent;
          j += 1
        ) {
          const o = /- option "([^"]*)"/.exec(lines[j]!)
          if (o) options.push(o[1]!)
        }
        const named = (set: Set<string>): boolean =>
          options.some((o) => [...words(o)].some((w) => set.has(w)))
        if (named(others) && !named(own))
          return `this part does not ask to change that field (another part does): on this record do only what this part asks`
      }
    }
    return null
  }
  /** An identifier typed that no page, mail or the task ever showed: the actor made up a plate number
   *  "ABC123" for the real "7ABC123" in a mail (26 Nov, fine_and_registration run a). It is read first. */
  const unseenValue = (l: string): string | null => {
    const m = /^(?:type|fill)\(\s*((?:f\d+)?e\d+)\s*,\s*"([^"]*)"/.exec(l)
    if (!m) return null
    const row = obs.snapshot.split('\n').find((r) => r.includes(`[ref=${m[1]}]`)) ?? ''
    const name = /"([^"]+)"/.exec(row)?.[1] ?? ''
    if (!/textbox/.test(row) || !IDENTIFIER.test(name) || !/\d/.test(m[2]!)) return null
    // Whole tokens only ("ABC123" is not "7ABC123"); spaces or dashes inside may differ ("7 ABC 123").
    const chars = m[2]!
      .replace(/[\s-]+/g, '')
      .split('')
      .map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    // Pages and the task only: the run's own action lines (and this very refusal) name the guess too.
    const read = level.memory.text
      .split('\n')
      .filter((x) => !/\b(?:type|fill|click|select)\(|not on any page|never guess/.test(x))
      .join('\n')
    const seen = new RegExp(`(?<![A-Za-z0-9])${chars.join('[\\s-]?')}(?![A-Za-z0-9])`, 'i').test(
      `${goal.split(/ Known: /)[0]} ${read} ${obs.snapshot}`
    )
    if (seen) return null
    // The harness looks it up: the mail about the form's own thing ("Renew vehicle registration").
    if (!seeking.now && !sought.has(name)) {
      const heading = /- heading "([^"]+)"/.exec(obs.snapshot)?.[1] ?? ''
      const words = [
        ...new Set(`${heading} ${name}`.toLowerCase().match(/[a-z]{4,}/g) ?? [])
      ].filter((w) => !SEEK_STOP.has(w))
      if (words.length >= 2 && obs.url) {
        seeking.now = { words, back: obs.url, field: name, stage: 'mail' }
        sought.add(name)
      }
    }
    return `"${m[2]}" is not on any page the run has read: find the real ${name} first (an email or the account page), never guess it`
  }
  /** A button that destroys or merges something ("Merge into", "Delete") the task never asks for: the
   *  actor merged two CRM contacts while recording a note (26 Nov, crm_from_email runs h-l). A wrong
   *  change is worse than an unfinished task. */
  const unaskedLoss = (l: string): string | null => {
    if (!/^(click|dblclick)\(/.test(l)) return null
    const name = /button "([^"]+)"/.exec(actionKind(l, obs.snapshot))?.[1] ?? ''
    const verb = new RegExp(`^\\W*(${LOSS_VERBS})\\b`, 'i').exec(name)?.[1]?.toLowerCase()
    if (!verb) return null
    // Only the verb asks; its past form is a state: "My Paris flight was cancelled" let "Cancel booking"
    // through on "Claim compensation" and the rebooked flight was cancelled (26 Nov, ratchet r8).
    const asked = new RegExp(`\\b${verb.replace(/e$/, '')}(?!l?ed\\b)`, 'i').test(
      `${goal.split(/ Known: /)[0]} ${plan[current - 1]?.title ?? ''}`
    )
    return asked
      ? null
      : `"${name}" ${verb === 'merge' ? 'merges' : 'removes'} something the task does not ask to change`
  }
  /** A button with the verb of a change the site already reported done ("Pause"), on a step that does
   *  not ask for it: after "New audiences is now paused" the actor paused two more campaigns while it
   *  was meant to write the email (26 Nov, ads_weekly_report run l). */
  /** The page where this level last filled a field (typed or picked), until it leaves that page. */
  let touchedAt: string | null = null
  const doneVerbAgain = (l: string): string | null => {
    const verbs = DONE_VERBS.get(level.memory)
    if (!verbs?.size || !/^(click|dblclick)\(/.test(l)) return null
    const name = /button "([A-Za-z]+)/.exec(actionKind(l, obs.snapshot))?.[1]?.toLowerCase()
    const title = plan[current - 1]?.title ?? ''
    // The button that sends a form this part filled is its own: "Pay now" renews the registration after
    // the fine was paid (26 Nov, ratchet r7c).
    if (touchedAt && obs.url === touchedAt) return null
    return name && verbs.has(name) && !new RegExp(`^\\s*${name}\\b`, 'i').test(title)
      ? `"${name}" was this task's change and the site already reported it done`
      : null
  }
  /** How often each action ran on each page state: the same pair twice is a loop. */
  const seen = new Map<string, number>()
  /** The last action and where it landed, for the same-action-same-address loop rule. */
  let lastLine = ''
  /** The same action in a row, wherever it lands. */
  let sameRow = 0
  let lastUrl: string | undefined
  let sameSpot = 0
  /** The same kind of action on the same kind of element (role and name, ref left out), for the
   *  loop rule that a fresh ref each time hides: a menu item that re-renders, a "load more". */
  /** The kinds of the last 8 actions at the current address. */
  let recentKinds: string[] = []
  /** The page addresses of the last 8 actions: a return to one of them is not a new page. */
  let recentUrls: (string | undefined)[] = []
  let sameKind = 0
  /** The plan step the last loop happened on (0: none). */
  let loopedAt = 0
  /** Plan steps during which a send-like button was pressed and the action ran, here or in the
   *  sub-level that step ran as. */
  const sentOn = new Set<number>()
  const sentDuring = (step: number): void => {
    sentOn.add(step)
    level.facts.sent = true
    level.onSent?.()
  }
  /** The field the last action that ran put the cursor in: where an untargeted type() goes when
   *  the snapshot marks no element [active]. */
  let focusRef: string | undefined
  /**
   * Something was really sent: the send step it belongs to is done, whatever the evaluator says
   * (25 Nov, Flash: the mail to travel@ went out, the evaluator kept saying continue, the run ended
   * "stuck in a loop"). A sub-goal ends there; the task ends when no step is left after it.
   */
  const afterSend = async (): Promise<LevelResult | null> => {
    const at = plan.findIndex((p, i) => i + 1 >= current && SEND_STEP.test(p.title)) + 1
    const step = at || current
    level.facts.sent = true
    sentDuring(step)
    const summary = `sent: ${compact(plan[step - 1]?.title ?? goal, 120)}`
    if (level.depth > 0) {
      for (let n = current; n <= step; n += 1) ledger.add(n)
      return { outcome: 'success', summary, actions, handoffs, sent: true }
    }
    // A send finishes its own step, not the parts before it: the reply went out with the CRM note and
    // the deal move never done, and the run ended "success" (26 Nov, crm_from_email Flash run flash3).
    ledger.add(step)
    const undone =
      plan.findIndex(
        (_, i) => i + 1 >= current && i + 1 < step && !ledger.has(i + 1) && !setAside.has(i + 1)
      ) + 1
    if (undone) {
      guard(`step ${step} sent; step ${undone} is not done yet: back to it`)
      past.push(`${compact(plan[step - 1]?.title ?? '', 80)} -> done: sent`)
      current = undone
      expanded.delete(undone)
      showPlan()
      return null
    }
    if (step < plan.length) {
      guard(`step ${step} sent: on to step ${step + 1}`)
      past.push(`${compact(plan[step - 1]?.title ?? '', 80)} -> done: sent`)
      current = step + 1
      showPlan()
      return null
    }
    let answer = notesAnswer()
    if (ports.answerer) {
      const written = await reply(ports.answerer(answerRequest({ goal, snapshot: obs.snapshot })))
      if (written)
        answer =
          agentReplyText(written, 'planner')
            .replace(/^answer\((.*)\)$/s, '$1')
            .replace(/^"|"$/g, '') || answer
    }
    if (setAside.size) return { ...stop(leftUndone(), actions, handoffs), sent: true }
    return { outcome: 'success', summary: answer, actions, handoffs, sent: true }
  }
  /** What a run that set steps aside says at the end. */
  const leftUndone = (): string =>
    `Not done: ${[...setAside].map((n) => compact(plan[n - 1]?.title ?? '', 80)).join('; ')} (every way of doing it failed); the rest is done.`
  /** The run's own account of what it did: the finished steps' notes. */
  const notesAnswer = (): string =>
    level.notes.map((n) => n.replace(/^[^:]*:\s*/, '')).join(' ') || `Done: ${compact(goal, 160)}`
  /** Harness actions already run, by step and action: each runs once. */
  const autoRan = new Set<string>()
  const heldTries = new Map<string, number>()
  let bulkMoved: readonly string[] | null = null
  /** The page the harness just typed a list's search term on: its next move there sends the search. */
  let narrowedOn: string | null = null
  /** Menu links this level already followed (by address): a menu pick is made once each. */
  const menuPicked = new Set<string>()
  /** Plan steps during which the site reported a change done (typing into a search box is no evidence:
   *  26 Nov, change_of_address run b passed "Update the shop" on a typed search). */
  const stateOn = new Set<number>()
  /** Waits for a mail list to load before looking up a person's message in it. */
  let waitedForList = 0
  /** Submit-like actions the gate held, by action and gaps. */
  const gated = new Map<string, number>()
  const guard = (text: string): void => ports.onEvent?.({ type: 'guard', text })
  /** The ledger: plan steps done (1-based). */
  const ledger = new Set<number>()
  /** PAST entries as the history ranker reads them, by index: the action's element named. */
  const named = new Map<number, string>()
  /** The ranked PAST block for a model, or undefined for the newest entries. */
  const historyFor = async (role: 'actor' | 'evaluator'): Promise<string | undefined> => {
    const view = ports.historyView
    if (!view?.roles.includes(role)) return undefined
    const entries = role === 'evaluator' && last === past.at(-1) ? past.slice(0, -1) : past
    const units = entries.map((entry, i) => named.get(i) ?? entry)
    const query = `${goal} ${plan[current - 1]?.title ?? ''}`.trim()
    const [facts, ranked] = await Promise.all([
      level.memory.recall(query, view.score, role === 'actor' ? 6 : 4, obs.snapshot),
      rankedHistory(entries, units, query, view.score, role === 'actor' ? 10 : 6)
    ])
    if (!facts.length) return ranked
    const seen = facts.map((fact) => `seen: ${fact}`).join('\n')
    return ranked === '(none)' ? seen : `${seen}\n${ranked}`
  }
  /** A request for one model, with the ranked page view and history when the host gives them to that model. */
  const viewed = async (
    role: 'actor' | 'evaluator',
    build: (ax?: string, history?: string) => string
  ): Promise<string> => {
    const history = await historyFor(role)
    const view = ports.pageView
    if (!view?.roles.includes(role)) return build(undefined, history)
    return rankedPageView(
      build(
        fullPageAx(
          role === 'actor'
            ? rowNamedControls(
                withoutControls(
                  fitView(obs.snapshot, level.task),
                  refused,
                  `${goal.split(/ Known: /)[0]} ${plan[current - 1]?.title ?? ''}`
                )
              )
            : obs.snapshot
        ),
        history
      ),
      view.score,
      {
        budget: view.budget ?? 4_000
      }
    )
  }

  /**
   * A new plan from the planner, keeping the steps already done. Null when the plan is in place,
   * 'interrupted' when the user took control during the call, or the stop result.
   */
  /** Steps this level re-planned away from: a new plan that starts with one again is asked once more. */
  const dropped = new Set<string>()
  const stepKey = (title: string): string =>
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
  /** A re-plan reason with what the run knows that matters for the goal ("Known: ..."). */
  const recalled = async (why: string): Promise<string> => {
    const view = ports.historyView
    if (!view) return why
    const facts = await level.memory.recall(goal, view.score, 5, obs.snapshot)
    return facts.length ? `${why}. Known: ${facts.map((f) => compact(f, 160)).join('; ')}` : why
  }
  const replanWith = async (reason: string): Promise<null | 'interrupted' | AgentLoopResult> => {
    // The checklist stays: a level that runs its steps as sub-goals never rewrites its plan, it plans
    // the stuck step again, as its own sub-goal, told why the last try failed. A whole new plan lost
    // or garbled the later parts of the task (25 Nov: the email step pushed out by seven "Confirm
    // the seat" steps, in every re-plan).
    if (nestable && plan.length > 1) {
      const stuck = plan[current - 1]?.title ?? ''
      const tries = (stepTries.get(current) ?? 0) + 1
      stepTries.set(current, tries)
      // Done directly, and stuck twice more: the step is set aside and the run does the parts after it.
      // The calendar step took the rest of the run, and the mail after it never went (26 Nov,
      // flight_cancelled run f). The run then says what is left; it never ends "success".
      if (tries >= 4 && level.depth === 0 && current < plan.length) {
        setAside.add(current)
        ports.onEvent?.({
          type: 'guard',
          text: `step ${current} set aside: every way of doing it failed; on to step ${current + 1}`
        })
        past.push(`${compact(stuck, 80)} -> not done, set aside`)
        // The stuck step spent the run's re-plans: the parts after it start with their own.
        level.budget.replans = 0
        current += 1
        showPlan()
        return null
      }
      if (tries >= 2) {
        // Its own plan failed twice: this level's actor does the step directly (it stays expanded).
        ports.onEvent?.({
          type: 'guard',
          text: `step ${current} done directly: its own plans did not work`
        })
        return null
      }
      expanded.delete(current)
      level.notes.push(
        `${compact(stuck, 60)}: last try: ${compact(reason, 120)}`.slice(0, MAX_NOTE_CHARS)
      )
      if (level.notes.length > MAX_NOTES) level.notes.splice(0, level.notes.length - MAX_NOTES)
      ports.onEvent?.({
        type: 'guard',
        text: `step ${current} planned again on its own: ${compact(reason, 120)}`
      })
      return null
    }
    if (level.depth > 0 && ++localReplans > MAX_SUB_REPLANS) {
      return {
        outcome: 'stopped',
        summary: `stuck after ${MAX_SUB_REPLANS} re-plans: ${compact(reason, 160)}`,
        actions,
        handoffs
      }
    }
    const done = plan.slice(0, current - 1)
    const leaving = plan[current - 1]?.title
    if (leaving) dropped.add(stepKey(leaving))
    const ask = async (
      why: string,
      sample = false
    ): Promise<ReturnType<typeof parseAgentPlan> | null> => {
      const request = plannerRequest({
        goal,
        snapshot: obs.snapshot,
        done,
        reason: await recalled(why)
      })
      const text = await reply(
        sample ? ports.planner(request, { sample: true }) : ports.planner(request)
      )
      return text === null ? null : parseAgentPlan(agentReplyText(text, 'planner'), done.length + 1)
    }
    let next = await ask(reason)
    if (next === null) return 'interrupted'
    // The models run at temperature 0: the same page and reason give the same plan, so a re-plan that
    // starts with a step already left behind is asked once more, naming it (25 Nov: "Open the Summary
    // page" planned five times over, until the task stopped).
    // Still the same at temperature 0 (25 Nov: "Open the flight details page" 13 times, the reason
    // line ignored): sample, up to 3 times, and keep the first plan that starts another way.
    const again = next.ok ? next.value[0]?.title : undefined
    if (again && dropped.has(stepKey(again))) {
      const why = `${reason}; "${compact(again, 80)}" did not work here, plan another way`
      for (let tries = 0; tries < 3; tries++) {
        const retry = await ask(why, tries > 0)
        if (retry === null) return 'interrupted'
        const first = retry.ok ? retry.value[0]?.title : undefined
        if (retry.ok && first && !dropped.has(stepKey(first))) {
          next = retry
          break
        }
      }
    }
    if (!next.ok) return stop(`The new plan could not be read: ${next.error}.`, actions, handoffs)
    // A re-plan never brings back a step that is done: one already behind it, or one the page shows
    // met (25 Nov: "Confirm the seat" and "Add one checked bag" planned again and again while the page
    // said "Seat: 11C · Checked bags: 1"; the email after them never reached).
    const fresh = next.value.filter(
      (step, i, all) =>
        !done.some((d) => sameTitle(d.title, step.title)) &&
        !all.slice(0, i).some((d) => sameTitle(d.title, step.title)) &&
        evaluateCheck(step.check, obs.snapshot) !== true
    )
    plan = taskDates([...done, ...(fresh.length ? fresh : next.value)], level.task)
    // A sub-goal's re-plan stays within its step too, and never sends: that is the top level's step
    // (26 Nov, run 17: a re-planned sub-goal got "Send booking reference to travel@", went to the mail
    // site from inside the seat step and lost the airline page).
    if (level.depth > 0 && level.facts.value.send)
      plan = plan.filter((step) => !SEND_STEP.test(step.title))
    if (level.later?.length)
      plan = [...plan.slice(0, done.length), ...ownSteps(plan.slice(done.length), level.later)]
    if (level.depth > 0) plan = plan.slice(0, Math.max(MAX_SUB_STEPS, done.length + 1))
    current = done.length + 1
    for (const n of [...ledger]) if (n >= current) ledger.delete(n)
    // The steps from here on are new: each may run as its own level again.
    for (const n of [...expanded]) if (n >= current) expanded.delete(n)
    showPlan()
    return null
  }

  /** Set when the page decided the step after an action: no evaluator call this turn. */
  let skipEvaluator = false
  /** Steps whose check the page has shown met: one unmet again later is open again. */
  const metOnce = new Set<number>()
  /** Turns in a row the page said "not yet" without the evaluator. */
  let quietTurns = 0
  for (;;) {
    const userActed = await tookOver()
    const judge = !skipEvaluator || userActed
    skipEvaluator = false
    if (judge) {
      const judgedText = await reply(
        ports.evaluator(
          await viewed('evaluator', (ax, history) =>
            evaluatorRequest({
              goal,
              plan,
              current,
              past,
              last,
              snapshot: obs.snapshot,
              ax,
              history,
              done: ledger
            })
          ),
          obs.image
        )
      )
      if (judgedText === null) continue
      // The verdict line; a general model may write a sentence first, so then its last verdict.
      const firstLine = parseAgentVerdict(agentReplyText(judgedText, 'evaluator'), plan.length)
      const verdict = firstLine.ok
        ? firstLine
        : parseAgentVerdict(judgedText.replace(/<\/?think>/g, '').trim(), plan.length)
      // An unreadable verdict (for example a general model thinking aloud) means "not done yet":
      // go on with the current step. Three in a row stop the task.
      if (!verdict.ok) {
        if (++unreadable >= MAX_INVALID_ACTIONS) {
          return stop(
            `The check of the page could not be read: ${verdict.error}.`,
            actions,
            handoffs
          )
        }
        guard(`unreadable verdict, going on with step ${current}`)
      } else unreadable = 0
      const judged: AgentVerdict = verdict.ok ? verdict.value : { kind: 'continue', step: current }
      ports.onEvent?.({ type: 'verdict', verdict: judged })
      if (judged.kind === 'fail')
        return { outcome: 'fail', summary: judged.text, actions, handoffs }
      if (judged.kind === 'success') {
        let answer = judged.text
        // A sub-goal's success text is a note for the levels above, not the answer to the user.
        // A sub-goal is not done while the page shows its thing empty ("Seat: not chosen").
        const own = goal.split(/ \(done when:|\. Part of: /)[0] ?? goal
        if (level.depth > 0) {
          // A look-first level is not done on the mail site: an email about the booking is not the
          // booking, and a plan made there wrote to the airline instead (26 Nov, flight_cancelled run 3).
          if (
            level.look &&
            onMailSite(obs.snapshot, obs.url) &&
            ++rejected < MAX_REJECTED_SUCCESS
          ) {
            guard('success rejected: an email about it is not its own page')
            past.push(
              `not done yet: ${compact(own, 80)}: this is an email about it; open it on the site that manages it`
            )
            continue
          }
          // A booking, payment, order or claim is done when the site says so: Flash's evaluator called
          // the dentist "booked" on a page that never confirmed it, and nothing was booked (26 Nov,
          // dentist_booking Flash run).
          // A part that works on one record is done when the site confirmed a change to it: "answer the
          // double charge" passed once the ticket was open (26 Nov, helpdesk_triage run d).
          const left = valuesLeft(0, own)
          if (left.length && ++rejected < MAX_REJECTED_SUCCESS) {
            guard(`success rejected: the record still does not show ${left.join(', ')}`)
            past.push(`not done yet: ${compact(own, 80)}: set ${left.join(', ')} and save`)
            continue
          }
          if (
            (TRANSACTION.test(own) || Boolean(boundFor.get(0))) &&
            !stateOn.size &&
            !sentOn.size &&
            !level.facts.sent
          ) {
            if (++rejected >= MAX_REJECTED_SUCCESS)
              return stop(
                `Not done: ${compact(own, 80)} (the site never confirmed it).`,
                actions,
                handoffs
              )
            guard('success rejected: the site has not confirmed it')
            past.push(
              `not done yet: ${compact(own, 80)}: the site has not confirmed it; finish it on the site (its own button), then check the confirmation`
            )
            continue
          }
          if (selectionMissing(own, obs.snapshot) && ++rejected < MAX_REJECTED_SUCCESS) {
            guard('success rejected: no row of the list is selected')
            past.push(
              `not done yet: ${compact(own, 80)}: no row is selected; select them with the list's own select-all or their checkboxes`
            )
            continue
          }
          if (!stepUnset(own, obs.snapshot))
            return { outcome: 'success', summary: answer, actions, handoffs }
          if (++rejected >= MAX_REJECTED_SUCCESS)
            return stop(
              `Not done: ${compact(own, 80)} (the page shows it empty).`,
              actions,
              handoffs
            )
          guard(`success rejected: the page shows "${compact(own, 60)}" not done`)
          past.push(`not done yet: ${compact(own, 80)}: the page still shows it empty`)
          // Success with plan steps left is the current step done, not the task: the later parts of a
          // task were dropped once the main part looked done (25 Nov: seat confirmed, "success", the
          // email to the travel desk never sent). The plan moves on; only its last step can end it.
        } else if (current < plan.length) {
          const moved = ledgerMove(plan, current, current + 1, obs.snapshot, ledger)
          if (moved.current > current) {
            const next = plan[moved.current - 1]
            guard(`success with steps left: on to step ${moved.current}`)
            past.push(
              `not done yet: step ${moved.current} ${compact(next?.title ?? '', 80)} is left`
            )
            current = moved.current
            showPlan()
            // Judged again at once: a task that is really done is confirmed step by step, no action.
            continue
          } else if (++rejected >= MAX_REJECTED_SUCCESS) {
            return stop(
              `Not done: step ${current} is not done (${moved.note ?? 'its check is not met'}).`,
              actions,
              handoffs
            )
          } else {
            guard(`success rejected: ${moved.note ?? `step ${current} is not done`}`)
            past.push(`not done yet: ${compact(plan[current - 1]?.title ?? '', 80)}`)
          }
        } else if (
          level.depth === 0 &&
          current === advancedTo &&
          actions === stepFrom &&
          !subDone.has(current) &&
          !stateOn.has(current) &&
          !ledger.has(current) &&
          evaluateCheck(plan[current - 1]?.check, obs.snapshot) !== true
        ) {
          // The last step, entered and not yet worked on: the harness moved the plan on after the site
          // confirmed the booking, and the evaluator's "success" closed the run with the calendar step
          // never begun (27 Nov, dentist_booking ratchet r13).
          if (++rejected >= MAX_REJECTED_SUCCESS)
            return stop(
              `Not done: step ${current} (${compact(plan[current - 1]?.title ?? '', 80)}) was never begun.`,
              actions,
              handoffs
            )
          guard(`success rejected: step ${current} was never begun`)
          past.push(`not done yet: ${compact(plan[current - 1]?.title ?? '', 80)}`)
        } else if (
          level.depth === 0 &&
          boundFor.get(current) &&
          (!stateOn.has(current) || valuesLeft(current, plan[current - 1]?.title ?? '').length)
        ) {
          // The last part works on one record: done on the site's confirmation, with the asked values set.
          const left = valuesLeft(current, plan[current - 1]?.title ?? '')
          if (++rejected >= MAX_REJECTED_SUCCESS)
            return stop(
              `Not done: ${compact(plan[current - 1]?.title ?? '', 80)} (${left.length ? `the record does not show ${left.join(', ')}` : 'the site never confirmed it'}).`,
              actions,
              handoffs
            )
          guard(
            `success rejected: ${left.length ? `the record does not show ${left.join(', ')}` : 'the site has not confirmed it'}`
          )
          past.push(
            `not done yet: ${compact(plan[current - 1]?.title ?? '', 80)}: ${left.length ? `set ${left.join(', ')} and save` : "finish it with the site's own button"}`
          )
        } else if (
          SEND_STEP.test(plan[current - 1]?.title ?? '') &&
          !sentOn.has(current) &&
          // The send step added for the task's own ask is done once that send went out in an earlier
          // step's sub-level; asking for it again would send the mail twice.
          !(level.facts.sent && plan[current - 1]?.title === level.facts.value.sendAsk)
        ) {
          // A step that sends is done when something was sent, not when the evaluator says so (25 Nov:
          // "confirmed to travel@" from the airline page, no mail ever opened).
          if (++rejected >= MAX_REJECTED_SUCCESS) {
            return stop(`Not done: step ${current} sent nothing.`, actions, handoffs)
          }
          guard(`success rejected: step ${current} sent nothing`)
          past.push(
            `not done yet: ${compact(plan[current - 1]?.title ?? '', 80)}: nothing was sent`
          )
        } else if (level.facts.value.send && !level.facts.sent) {
          // The task asks for a send, and none happened in the whole run: not done, whatever the
          // plan now says (25 Nov: a re-plan dropped the mail step, then "success" with no mail).
          if (++rejected >= MAX_REJECTED_SUCCESS) {
            return stop(
              'Not done: the task asks to send something and nothing was sent.',
              actions,
              handoffs
            )
          }
          guard('success rejected: the task asks for a send, nothing was sent')
          past.push('not done yet: the task asks to send something; nothing was sent')
        } else {
          if (ports.answerer) {
            const written = await reply(
              ports.answerer(answerRequest({ goal, snapshot: obs.snapshot }))
            )
            if (written === null) continue
            answer =
              agentReplyText(written, 'planner')
                .replace(/^answer\((.*)\)$/s, '$1')
                .replace(/^"|"$/g, '') || answer
          }
          const why = answerNotBacked(goal, answer, obs.snapshot)
          if (!why && setAside.size) return stop(leftUndone(), actions, handoffs)
          if (!why) return { outcome: 'success', summary: answer, actions, handoffs }
          rejected += 1
          guard(`success rejected: ${why}`)
          if (rejected >= MAX_REJECTED_SUCCESS) {
            return stop(
              `Not done: the answer is not backed by the page (${why}).`,
              actions,
              handoffs
            )
          }
          past.push(`not done yet: ${why}`)
        }
      } else if (judged.kind === 'takeover') {
        const said = await ports.handOff(judged.text)
        handoffs += 1
        last = userEntry(said)
        ports.onEvent?.({ type: 'user', entry: last })
        const prev = obs.snapshot
        obs = await ports.observe()
        heard(said, prev)
        continue
      } else if (judged.kind === 'replan') {
        if (++level.budget.replans > MAX_REPLANS)
          return stop('Stopped after too many re-plans.', actions, handoffs)
        const replanned = await replanWith(judged.text)
        if (replanned === 'interrupted') continue
        if (replanned) return replanned
      } else if (judged.kind === 'continue') {
        const moved = ledgerMove(plan, current, judged.step, obs.snapshot, ledger)
        if (moved.note) guard(moved.note)
        // A step that opens one of the user's sites is done when the page is on that site, never on the
        // evaluator's word: "Open Sandbox work" passed on the mail app, and the CRM note went into a
        // mail reply (26 Nov, crm_from_email run k).
        // A step done on a site ("… (on Sandbox work)") is not done by a run that never opened that site:
        // Flash's evaluator passed "Record the quote in the CRM" from the mail app (26 Nov, crm_from_email
        // Flash run flash2).
        const here = hostOf(obs.url)
        const seen = HOSTS_SEEN.get(level.memory) ?? new Set<string>()
        const notThere = plan
          .slice(current - 1, Math.max(current - 1, moved.current - 1))
          .findIndex((st) => {
            const site = siteOfStep(st.title, goal)
            const on = siteStepIsOn(st.title, goal)
            return Boolean(
              (site && here && site.host !== here) || (on && here && !seen.has(on.host))
            )
          })
        // A step whose own plans failed and that this level then did directly is done only on the site's
        // word too: "Remind every client…" sent no reminder, the evaluator went on, and the run ended
        // "success" with a junk mail (27 Nov, invoice_chasing run b).
        // A booking, payment or claim step done here, in this level's own actions, is done when the site
        // confirmed it: "Rebook the earliest nonstop" passed on the flight picked in a dropdown, never
        // confirmed, and the old booking stayed (26 Nov, flight_cancelled runs b, c).
        const unconfirmed = plan
          .slice(current - 1, Math.max(current - 1, moved.current - 1))
          .findIndex(
            (st, i) =>
              selectionMissing(st.title, obs.snapshot) ||
              ((TRANSACTION.test(st.title) ||
                (level.depth === 0 && (stepTries.get(current + i) ?? 0) >= 2) ||
                Boolean(boundFor.get(current + i)) ||
                (level.depth === 0 &&
                  plan.length > 1 &&
                  !SEND_STEP.test(st.title) &&
                  [...boundFor.values()].some(Boolean) &&
                  Boolean(partThing(st.title)))) &&
                !subDone.has(current + i) &&
                !stateOn.has(current + i) &&
                !sentOn.has(current + i)) ||
              valuesLeft(current + i, st.title).length > 0
          )
        if (notThere >= 0) {
          current = current + notThere
          for (let n = current; n <= plan.length; n += 1) if (!sentOn.has(n)) ledger.delete(n)
          const t = plan[current - 1]!.title
          guard(
            `step ${current} not done: the run has not been on ${(siteOfStep(t, goal) ?? siteStepIsOn(t, goal))!.title} for it`
          )
        } else if (unconfirmed >= 0) {
          current = current + unconfirmed
          for (let n = current; n <= plan.length; n += 1)
            if (!sentOn.has(n) && !stateOn.has(n)) ledger.delete(n)
          guard(`step ${current} not done: the site has not confirmed it`)
          past.push(
            `not done yet: ${compact(plan[current - 1]!.title, 80)}: the site has not confirmed it; finish it with the site's own button`
          )
        } else current = moved.current
        showPlan()
      }
    }

    if (actions >= maxActions) {
      return stop(`Stopped after ${actions} actions without finishing.`, actions, handoffs)
    }
    if (await tookOver()) continue
    // Nested: a step of a multi-step plan runs once as its own level, then this level's evaluator judges.
    const stepNow = plan[current - 1]
    // A step the harness does in one known click is not planned as a sub-goal (25 Nov: "Open Sandbox
    // airline" as a sub-goal ran the whole search inside it).
    // A send step is not planned as a sub-goal either: its planner sees only the page in front of it
    // (the airline's), and planned "Open Add one checked bag" for "Send the booking reference to
    // travel@", which the harness then clicked in a loop (25 Nov, r18 on v4). This level's actor does
    // it, with the whole task and the known sites in view.
    // "Order the ingredients for X that are not already in my Pantry file": the harness reads the file's
    // list on the user's files site, X's list on the shop, and adds each item the file does not have to
    // the cart through the shop's own search, each confirmed by the shop's notice. Checkout follows as
    // for any order. Flash and SAM never opened the file and never compared the lists (27 Nov,
    // recipe_to_cart). Once per run; any step it cannot take hands back to the plan.
    const listAsk =
      level.depth === 0 && !level.look && !LIST_BUY.has(level.memory)
        ? listBuyAsk(level.task ?? goal)
        : null
    if (listAsk) {
      LIST_BUY.add(level.memory)
      const bar = [
        ...obs.snapshot.matchAll(/^\s+- link "([^"]*)" \[ref=(e99\d{3})\]:\n\s+- \/url: (\S+)/gm)
      ].map((m) => ({ title: m[1]!, url: m[3]! }))
      const run = async (line: string | null, why: string): Promise<boolean> => {
        if (!line) return false
        const a = parseAgentAction(line, obs.snapshot)
        if (!a.ok) return false
        guard(`harness: ${line} (${why})`)
        const out = await ports.execute(a.value, obs.snapshot)
        obs = await ports.observe()
        actions += 1
        return !out.isError
      }
      // A files app fills its list well after the page loads: up to 12 seconds.
      const settle = async (ready: () => boolean): Promise<void> => {
        const wait = parseAgentAction('wait(1)')
        for (let i = 0; i < 12 && wait.ok && !ready(); i++) {
          await ports.execute(wait.value, obs.snapshot)
          obs = await ports.observe()
        }
      }
      const files = bar.find((b) => /\b(?:cloud|drive|files|docs|storage)$/i.test(b.title))
      const shop = bar.find((b) => /\b(?:shop|store|market|grocer\w*)$/i.test(b.title))
      let have: string[] = []
      let want: string[] = []
      let fileNote = ''
      if (files && shop) {
        await run(`goto(${JSON.stringify(files.url)})`, 'list buy: the file')
        await run(
          obs.snapshot.match(/^\s*- link "Files?" \[ref=([\w-]+)\]/m)
            ? `click(${/^\s*- link "Files?" \[ref=([\w-]+)\]/m.exec(obs.snapshot)![1]})`
            : null,
          'list buy: files'
        )
        await settle(() => Boolean(fileOpen(listAsk.exclude, obs.snapshot)))
        if (
          await run(fileOpen(listAsk.exclude, obs.snapshot), `list buy: open ${listAsk.exclude}`)
        ) {
          await settle(() => listAfter(obs.snapshot, listAsk.exclude).length > 0)
          have = listAfter(obs.snapshot, listAsk.exclude)
        }
        if (!have.length)
          fileNote = `on ${(obs.url ?? '').slice(0, 90)}, ${(obs.snapshot.match(/^\s*- row\b/gm) ?? []).length} rows, its name ${new RegExp(listAsk.exclude, 'i').test(obs.snapshot) ? 'on' : 'not on'} the page`
        await run(`goto(${JSON.stringify(shop.url)})`, 'list buy: the shop')
        const named = (re: RegExp): string | null => {
          const m = new RegExp(`^\\s*- link "(${re.source})" \\[ref=([\\w-]+)\\]`, 'im').exec(
            obs.snapshot
          )
          return m ? `click(${m[2]})` : null
        }
        const thingRe = new RegExp(listAsk.thing.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
        if (!named(thingRe))
          await run(named(/recipes?|lists?|collections?/), 'list buy: where lists are')
        if (await run(named(thingRe), `list buy: ${listAsk.thing}`))
          want = listAfter(obs.snapshot, listAsk.noun)
      }
      // Without both lists nothing is bought: SAM ordered the curry paste alone and the run ended
      // "success" (27 Nov, recipe_to_cart run c). Not finishing beats a wrong order.
      if (!want.length || !have.length) {
        return stop(
          `Stopped before ordering: ${!have.length ? `the ${listAsk.exclude} file could not be read (${fileNote})` : `the list for ${listAsk.thing} could not be read`}.`,
          actions,
          handoffs
        )
      }
      const missing = listMinus(want, have)
      guard(
        `list buy: ${listAsk.thing} needs ${want.length ? want.join(', ') : '(not read)'}; ${listAsk.exclude} has ${have.length ? have.join(', ') : '(not read)'}; to buy: ${missing.join(', ') || 'nothing'}`
      )
      const added: string[] = []
      if (want.length && have.length && shop) {
        for (const item of missing) {
          await run(`goto(${JSON.stringify(shop.url)})`, 'list buy: the shop')
          const box = searchField(obs.snapshot)
          if (
            !(await run(
              box ? `type(${box},${JSON.stringify(item)})` : null,
              `list buy: search ${item}`
            ))
          )
            break
          await run('press("Enter")', 'list buy: search')
          if (!(await run(itemLink(item, obs.snapshot), `list buy: open ${item}`))) break
          const add = parsedLines(obs.snapshot).find(
            (l) =>
              l.ref &&
              l.role === 'button' &&
              /^add to (?:cart|basket|bag|trolley)$/i.test((l.name ?? '').trim())
          )
          if (!(await run(add ? `click(${add.ref})` : null, `list buy: add ${item}`))) break
          if (
            !/\bAdded\b[^\n]{1,120}\bto (?:your |the )?(?:cart|basket|bag|trolley)\b/i.test(
              obs.snapshot
            )
          )
            break
          added.push(item)
        }
      }
      if (added.length) {
        CARTED.add(level.memory)
        level.notes.push(
          `added to the cart: ${added.join(', ')} (${listAsk.exclude} already has ${have.join(', ')})`
        )
        past.push(`added to the cart: ${added.join(', ')}; now check out`)
      }
      if (added.length && added.length === missing.length) {
        // Every item is in the cart: what is left is the checkout, not the plan's search-and-compare
        // steps, which would add the items again.
        plan = [
          { title: 'Check out the order in the cart', check: '' },
          ...plan.filter((st) => SEND_STEP.test(st.title))
        ]
        current = 1
        guard(`list buy: all ${added.length} in the cart; on to the checkout`)
        showPlan()
      } else guard(`list buy: ${added.length} of ${missing.length} in the cart; the plan goes on`)
      continue
    }
    if (
      nestable &&
      plan.length > 1 &&
      stepNow &&
      !expanded.has(current) &&
      !obviousAction(stepNow, obs.snapshot) &&
      !SEND_STEP.test(stepNow.title)
    ) {
      expanded.add(current)
      const depth = level.depth + 1
      const within = [...level.within, goal]
      const sub = stepNow.title
      const facts = ports.historyView
        ? await level.memory.recall(
            `${goal} ${stepNow.title}`,
            ports.historyView.score,
            3,
            obs.snapshot
          )
        : []
      const subGoal = subgoalText(stepNow, within, [
        ...level.notes,
        ...facts.map((f) => compact(f, MAX_NOTE_CHARS))
      ])
      ports.onEvent?.({ type: 'subgoal', depth, goal: subGoal })
      const expandedStep = current
      const result = await runLevel({ goal: subGoal, maxActions: maxActions - actions }, ports, {
        ...level,
        depth,
        within,
        onSent: () => sentDuring(expandedStep),
        // Every other step above, done or to come: the seat sub-goal re-planned "Open the booking
        // flow" and "Select a nonstop flight", went back to step 1 four times and spent the run's
        // re-plans (26 Nov, run 22).
        later: [
          ...plan.filter((_, i) => i !== current - 1).map((p) => p.title),
          ...(level.later ?? [])
        ],
        ...(stepNow.check ? { doneWhen: stepNow.check } : {})
      })
      ports.onEvent?.({ type: 'subgoal', depth, goal: subGoal, result })
      actions += result.actions
      handoffs += result.handoffs
      if (!result.direct) {
        obs = await ports.observe()
        if (result.sent) {
          const ended = await afterSend()
          if (ended) return ended
          continue
        }
        if (result.outcome === 'success') {
          subDone.add(current)
          level.notes.push(
            `${sub}: ${compact(result.summary, MAX_NOTE_CHARS)}`.slice(0, MAX_NOTE_CHARS)
          )
          level.memory.add([`done: ${sub}: ${compact(result.summary, 240)}`])
          if (level.notes.length > MAX_NOTES) level.notes.splice(0, level.notes.length - MAX_NOTES)
          last = `${compact(sub)} -> done: ${compact(result.summary)}`
          past.push(last)
          // A booking, purchase or claim the site itself confirmed is done: the step moves on. An
          // unreadable verdict kept "Book a flight" on step 1 after "Booking JE6Z4D is confirmed", and the
          // run went back to the search form (27 Nov, offsite_flight run e).
          if (
            level.depth === 0 &&
            current < plan.length &&
            TRANSACTION.test(sub) &&
            doneNotice('', obs.snapshot, `${sub} ${(level.task ?? goal).split(/ Known: /)[0]}`)
          ) {
            stateOn.add(current)
            ledger.add(current)
            guard(`step ${current} done, the site confirmed it; on to step ${current + 1}`)
            current += 1
            advancedTo = current
            showPlan()
          }
          continue
        }
        if (actions >= maxActions)
          return stop(`Stopped after ${actions} actions without finishing.`, actions, handoffs)
        if (++level.budget.replans > MAX_REPLANS)
          return stop('Stopped after too many re-plans.', actions, handoffs)
        const replanned = await replanWith(
          `${compact(sub)} ${result.outcome === 'fail' ? 'failed' : 'stopped'}: ${compact(result.summary)}`
        )
        if (replanned === 'interrupted') continue
        if (replanned) return replanned
        last = `${compact(sub)} -> ${result.outcome}; plan changed`
        past.push(last)
        continue
      }
    }
    // A step whose target is exactly one control: the harness acts without the actor.
    // A send step carries what the run found: the top level's actor writes the mail, and the booking
    // reference lived only in a sub-goal's note (25 Nov, run 12: a mail to travel@ with no reference,
    // its body "To: travel@offgrid-mail.test").
    // Read before the mail is written: the step moved on from the order's own confirmation page, and the
    // mail went out with the price but not the model (27 Nov, monitor_for_lena run i).
    noteOrder(level.memory, obs.snapshot)
    const sending = plan[current - 1]
    // A mail after a purchase, booking or claim that was set aside would report what never happened:
    // the run mailed Lena "ordered: Clarion …" with no order placed (27 Nov, monitor_for_lena run h).
    // Not finishing beats a false report.
    // Unconfirmed is the same as set aside: the step went on on the evaluator's word, and the harness sent
    // Northwind a reply with nothing paid (27 Nov, pay_supplier_invoice run c).
    const unmade =
      sending && SEND_STEP.test(sending.title)
        ? plan
            .slice(0, current - 1)
            .map((_, k) => k + 1)
            .filter(
              (i) =>
                TRANSACTION.test(plan[i - 1]?.title ?? '') && (setAside.has(i) || !stateOn.has(i))
            )
        : []
    if (unmade.length)
      return stop(
        `Stopped before sending: step ${unmade[0]} ("${compact(plan[unmade[0]! - 1]?.title ?? '', 80)}") was not done, and the mail would report it.`,
        actions,
        handoffs
      )
    // Also with no notes at all: a run that skipped its first step must not send an empty mail (run q).
    if (sending && SEND_STEP.test(sending.title) && !sending.title.includes(' — found: ')) {
      // Notes with something in them: a bare "done: <step>" says nothing (26 Nov, run 24: the mail's
      // subject was "done: Add one checked bag…", the booking reference left out).
      const found = level.notes
        .filter((n) => !/: last try: /.test(n))
        .filter((n) => !/^site for the |^[A-Z][a-z]+'s message: /.test(n))
        .map((n) => n.replace(/^.{0,120}?:\s+/, ''))
        .filter((t) => !/^done: /.test(t))
        .slice(-2)
        .join('; ')
      // Sub-goals that ended on the harness's own "done: <step>" leave no note with the value; the
      // record's reference is still on a page the run read (26 Nov, r20p run 2: YKFH3E booked, the
      // mail's body the task sentence, "found:" empty).
      const seen = found ? '' : refLines(level.memory.text).slice(-2).join('; ')
      // Figures the mail asks for "for each" row come from the table the run saw, row by row.
      const report = tableReport(sending.title, TABLES_SEEN.get(level.memory) ?? [])
      // A mail that asks for figures "for each" thing, with no table and nothing found: it would go out
      // empty and the run end "success" (26 Nov, ads_weekly_report run q; r20p run 6 on Sam's flight).
      // The step before goes again, once; then the run stops and says why.
      if (
        !report &&
        !found &&
        !seen &&
        /\bfor (?:each|every|all)\b|\breference\b|\bfigures\b|\btotals?\b/i.test(sending.title)
      ) {
        if (HELD_SEND.has(level.memory) || current < 2)
          return stop(
            `Stopped before sending: nothing found yet for "${compact(sending.title, 80)}".`,
            actions,
            handoffs
          )
        HELD_SEND.add(level.memory)
        expanded.delete(current - 1)
        metOnce.delete(current - 1)
        current -= 1
        guard(`send held: nothing found to send yet; back to step ${current}`)
        showPlan()
        continue
      }
      // Nothing found and nothing to look up: the task's own facts are what the mail is about ("email
      // Lena the new address"); an inbox line about an invoice went out instead (change_of_address run a).
      // The task's own facts always lead: site notices ("Address updated.") are not what the mail is
      // about, and they crowded out the new address (26 Nov, change_of_address Flash run flash2).
      const stated = taskStatements(level.task ?? goal).join(' ')
      // The item the harness picked to order is what "the model" is: the order notice gives only the
      // price and order number (27 Nov, monitor_for_lena run f).
      const picked = ORDERED.has(level.memory) ? PICKED.get(level.memory) : undefined
      const facts = [
        stated,
        picked && !(found || seen).includes(picked) ? `ordered: ${picked}` : '',
        found || seen
      ]
        .filter(Boolean)
        .map((x) => compact(x, 200))
        .join('; ')
      const body = [facts, report ? report.replace(/\n/g, '; ') : ''].filter(Boolean).join('; ')
      if (body) {
        plan[current - 1] = { ...sending, title: `${sending.title} — found: ${body}` }
        showPlan()
      }
    }
    // A step that only narrows results by the task's conditions is met once a fitting row shows:
    // conditions are how a row is picked, not steps the page can do.
    if (conditionStepMet(plan[current - 1]?.title ?? '', level.task, obs.snapshot)) {
      guard(`step ${current} met: a result that fits the task is on the page`)
      // A sub-goal that books, buys or pays is not done when a fitting result shows: its own action is
      // still to come. "Filter flights landing before 13:00" met ended "Book a nonstop flight" as done,
      // nothing booked, and the run went on to the seat (27 Nov, offsite_flight run b). The sub-goal
      // itself becomes the last step.
      const ownGoal = (goal.split(/ \(done when:|\. Part of: /)[0] ?? '').trim()
      if (
        current >= plan.length &&
        level.depth > 0 &&
        TRANSACTION.test(ownGoal) &&
        !plan.some((st) => st.title === ownGoal)
      ) {
        plan.push({ title: ownGoal, check: '' })
        guard(`a fitting result shows; "${compact(ownGoal, 80)}" is still to do`)
      } else if (current >= plan.length && level.depth > 0) {
        return {
          outcome: 'success',
          summary: `done: ${compact(plan[current - 1]?.title ?? '', 120)}`,
          actions,
          handoffs
        }
      }
      ledger.add(current)
      metOnce.add(current)
      current += 1
      showPlan()
      continue
    }
    // A mail step to a person by name gets their address from what the run has read, never a guess; until
    // then, on the mail list, their own message is opened to read it (26 Nov, ads_weekly_report: "Email
    // Marco …" had no address and the actor typed one it made up).
    // A bare reply, after the harness read a person's message, is a reply to that person: "Reply to
    // reserve the chairs" was written into a CRM note (26 Nov, crm_from_email run q).
    // The record a part names by description ("answer the double charge", "close the sorted one") is
    // found on the list, never guessed: the run made the double-charge ticket urgent for "make the
    // breach scare urgent", and Flash closed the breach ticket for "close the sorted one" (26 Nov,
    // helpdesk_triage). The row whose text alone fits best is opened; with no clear row, each record's
    // own page is read and the one that fits best is opened. The part's actions then stay on it.
    // A top-level part done directly binds per step, like a sub-level does for its one part.
    // "Remind every client whose invoice is more than a week overdue": the harness reads which rows are
    // past the threshold and does the part's action on each record with its own button, confirmed by the
    // site, then leaves a note naming them and their total for the parts after (27 Nov, invoice_chasing).
    {
      const sweepPart =
        (level.depth > 0
          ? goal.split(/ \(done when:|\. Part of: /)[0]
          : plan[current - 1]?.title) ?? ''
      // Keyed by the records acted on, never by the part's wording: the sub-level swept, then the top
      // level swept again under its own title and every client got two reminders (27 Nov, run e).
      const swept = SWEPT.get(level.memory) ?? new Set<string>()
      SWEPT.set(level.memory, swept)
      const tries = SWEEP_TRIES.get(level.memory) ?? new Map<string, number>()
      SWEEP_TRIES.set(level.memory, tries)
      const keyOf = (r: { href: string }): string => r.href.replace(/[?#].*$/, '')
      const found = dueRows(sweepPart, obs.snapshot, obs.url ?? '')
      // Only a record the site confirmed counts as done; one that failed is tried again, up to the limit.
      const due =
        found?.filter(
          (r) => !swept.has(keyOf(r)) && (tries.get(keyOf(r)) ?? 0) < MAX_SWEEP_TRIES
        ) ?? null
      if (found?.length && found.every((r) => swept.has(keyOf(r)))) {
        if (level.depth > 0)
          return {
            outcome: 'success',
            summary: `done: ${compact(sweepPart, 120)} (every row was done before)`,
            actions,
            handoffs
          }
        if (!stateOn.has(current)) {
          stateOn.add(current)
          ledger.add(current)
        }
      }
      if (due?.length) {
        for (const r of due) tries.set(keyOf(r), (tries.get(keyOf(r)) ?? 0) + 1)
        const list = obs.url ?? ''
        const listPage = obs.snapshot
        const done: typeof due = []
        const missed: string[] = []
        for (const r of due) {
          const go = parseAgentAction(`goto(${JSON.stringify(r.href)})`)
          if (!go.ok) {
            missed.push(recordId(r.href))
            continue
          }
          await ports.execute(go.value, `${listPage}\n- /url: ${r.href}`)
          obs = await ports.observe()
          const press = partButton(sweepPart, obs.snapshot)
          const act = press ? parseAgentAction(press, obs.snapshot) : null
          if (!act?.ok) {
            missed.push(recordId(r.href))
            continue
          }
          const before = obs.snapshot
          guard(`harness: ${press} on ${recordId(r.href)} (every row past the threshold)`)
          await ports.execute(act.value, before)
          actions += 1
          obs = await ports.observe()
          if (doneNotice(before, obs.snapshot, `${sweepPart} ${recordId(r.href)}`)) {
            done.push(r)
            swept.add(keyOf(r))
          } else missed.push(recordId(r.href))
          const back = parseAgentAction(`goto(${JSON.stringify(list)})`)
          if (back.ok) {
            await ports.execute(back.value, `${obs.snapshot}\n- /url: ${list}`)
            obs = await ports.observe()
          }
        }
        const total = moneyTotal(done.map((r) => r.text))
        // Each row up to its amount ("INV-1038 Brightline Furniture $2,400.00"), then the total: the mail
        // after it carries the list and total whole (27 Nov, invoice_chasing run f cut the total off).
        const label = (t: string): string =>
          (/^(.*?[$€£]\s?\d[\d,]*(?:\.\d{2})?)/.exec(t)?.[1] ?? compact(t, 60)).trim()
        const note = `${compact(sweepPart, 80)}: done for ${done.map((r) => label(r.text)).join(', ')}${total ? `; total ${total}` : ''}`
        guard(missed.length ? `${note}; not confirmed: ${missed.join(', ')}` : note)
        if (done.length) {
          level.notes.push(note.slice(0, MAX_NOTE_CHARS))
          level.memory.add([`done: ${note}`])
        }
        if (!missed.length) {
          if (level.depth > 0) return { outcome: 'success', summary: note, actions, handoffs }
          ledger.add(current)
          stateOn.add(current)
          past.push(`${compact(sweepPart, 80)} -> done`)
          if (current < plan.length) {
            current += 1
            showPlan()
            continue
          }
        }
      }
    }
    const partKey = level.depth > 0 ? 0 : current
    const thing =
      level.depth > 0
        ? levelThing
        : !level.look && plan.length > 1 && !SEND_STEP.test(plan[current - 1]?.title ?? '')
          ? partThing(plan[current - 1]?.title ?? '')
          : null
    if (thing && !boundFor.has(partKey)) {
      let rows = recordRows(obs.snapshot, obs.url)
      // On one record's own page, its list is the page above: a part that starts on another record
      // goes back to the list first (the breach part began on the double-charge ticket).
      const parentUrl = ((): string | null => {
        try {
          const x = new URL(obs.url ?? '')
          const up = x.pathname.replace(/\/+$/, '').replace(/\/[^/]+$/, '')
          return up && up !== x.pathname ? `${x.origin}${up}` : null
        } catch {
          return null
        }
      })()
      if (!rows.length && parentUrl && !climbed.has(partKey)) {
        climbed.add(partKey)
        const back = obs.url
        const up = parseAgentAction(`goto(${JSON.stringify(parentUrl)})`)
        if (up.ok) {
          await ports.execute(up.value, `${obs.snapshot}\n- /url: ${parentUrl}`)
          obs = await ports.observe()
          rows = recordRows(obs.snapshot, obs.url)
          if (!rows.length && back) {
            const ret = parseAgentAction(`goto(${JSON.stringify(back)})`)
            if (ret.ok) {
              await ports.execute(ret.value, `${obs.snapshot}\n- /url: ${back}`)
              obs = await ports.observe()
            }
          }
        }
      }
      if (rows.length) {
        boundFor.set(partKey, null)
        const best = (scored: { href: string; score: number }[]): string | null => {
          const top = Math.max(0, ...scored.map((x) => x.score))
          const at = scored.filter((x) => x.score === top)
          return top > 0 && at.length === 1 ? at[0]!.href : null
        }
        let pick = best(rows.map((r) => ({ href: r.href, score: thingScore(thing, r.text) })))
        const list = obs.url
        // The addresses come from the list: the browser opens an address only from the page that shows
        // it, and sent the other records' visits to the home page from one record's page.
        const listPage = obs.snapshot
        if (!pick) {
          progress(`Reading each record for "${thing.join(' ')}"`)
          const read: { href: string; score: number }[] = []
          for (const r of rows.slice(0, 12)) {
            const go = parseAgentAction(`goto(${JSON.stringify(r.href)})`)
            if (!go.ok) continue
            await ports.execute(go.value, listPage)
            obs = await ports.observe()
            // Read the record that is open, not the one before it: the page can still be loading.
            const settle = parseAgentAction('wait(1)')
            for (
              let k = 0;
              k < 3 &&
              settle.ok &&
              (obs.url ?? '').replace(/[?#].*$/, '') !== r.href.replace(/[?#].*$/, '');
              k++
            ) {
              await ports.execute(settle.value, obs.snapshot)
              obs = await ports.observe()
            }
            const own = obs.snapshot
              .replace(/^(\s*)- navigation "Your sites":[^\n]*\n(?:\1\s+[^\n]*\n?)*/m, '')
              .replace(/^\s*- option "[^"]*".*$/gm, '')
            read.push({ href: r.href, score: thingScore(thing, own) })
          }
          pick = best(read)
          guard(`record scores: ${read.map((x) => `${recordId(x.href)} ${x.score}`).join(', ')}`)
        }
        const subject = pick ? null : subjectThing(level.task ?? goal)
        if (subject) {
          pick = best(rows.map((r) => ({ href: r.href, score: thingScore(subject, r.text) })))
          if (pick) guard(`the task is about the ${subject.join(' ')}: ${recordId(pick)}`)
        }
        const go = parseAgentAction(`goto(${JSON.stringify(pick ?? list ?? '')})`)
        if (go.ok && (pick || list)) {
          await ports.execute(go.value, `${listPage}\n- /url: ${list ?? ''}`)
          obs = await ports.observe()
          level.memory.add(pageFacts('', obs.snapshot))
        }
        if (pick) {
          boundFor.set(partKey, pick)
          guard(`the ${thing.join(' ')} is ${pick}: this part works on it`)
          past.push(`Open the record for "${thing.join(' ')}" -> done (${pick})`)
          continue
        }
        guard(`no one record fits "${thing.join(' ')}"`)
      }
    }
    // A part bound to its record stays on it: another record's page is left for it.
    const bound = boundFor.get(partKey) ?? null
    if (bound && obs.url && obs.url !== bound) {
      const parent = (u: string): string => {
        try {
          const x = new URL(u)
          return `${x.host}${x.pathname.replace(/\/[^/]*\/?$/, '')}`
        } catch {
          return ''
        }
      }
      if (
        parent(obs.url) === parent(bound) &&
        obs.url.replace(/[?#].*$/, '') !== bound.replace(/[?#].*$/, '')
      ) {
        const go = parseAgentAction(`goto(${JSON.stringify(bound)})`)
        if (go.ok) {
          guard(`another record is open; back to ${bound} for this part`)
          await ports.execute(go.value, `${obs.snapshot}\n- /url: ${bound}`)
          obs = await ports.observe()
          continue
        }
      }
    }
    const readFrom = level.notes.map((n) => /^([A-Z][a-z]+)'s message: /.exec(n)?.[1]).find(Boolean)
    const bareReply = plan[current - 1]?.title.match(
      /^(?:reply|respond)\s+(?:to\s+)?(?![A-Z])(.*)$/i
    )
    if (readFrom && bareReply && !/@/.test(plan[current - 1]!.title)) {
      plan[current - 1] = { ...plan[current - 1]!, title: `Reply to ${readFrom}: ${bareReply[1]}` }
      guard(`step ${current} is a reply to ${readFrom}, whose message the run read`)
      showPlan()
    }
    const who = mailPerson(plan[current - 1]?.title ?? '')
    if (who) {
      const addr = addressFor(who, `${obs.snapshot}\n${level.memory.text}`)
      if (addr) {
        plan[current - 1] = {
          ...plan[current - 1]!,
          title: plan[current - 1]!.title.replace(who, `${who} (${addr})`)
        }
        guard(`${who}'s address, from the page: ${addr}`)
        showPlan()
      }
    }
    // The mail list loads after the page: wait for it (twice at most) before writing without the address
    // (26 Nov, ads_weekly_report run n: Compose was pressed on an inbox with no rows yet).
    const needsAddress = Boolean(who) && !/@/.test(plan[current - 1]?.title ?? '')
    const listLoading =
      needsAddress &&
      onMailSite(obs.snapshot, obs.url) &&
      !/- row "/.test(obs.snapshot) &&
      !/textbox "(?:To|Subject)\b/i.test(obs.snapshot)
    // A step that reads a person's message opens their own row on the mail list (26 Nov, crm_from_email
    // Flash: "Open Dana Fox's email …" got a menu link to another mail).
    const reader = messageFrom(plan[current - 1]?.title ?? '')
    // The identifier look-up: open the mail, read the message about the form's thing, go back to the form
    // (26 Nov, fine_and_registration run b: the plate was only in the registration reminder mail).
    let seekMove: string | null = null
    if (seeking.now) {
      const s = seeking.now
      if (s.stage === 'mail') {
        seekMove = mailBarLink(obs.snapshot, obs.url) ?? null
        s.stage = 'open'
        if (!seekMove) seekMove = null
      }
      if (!seekMove && s.stage === 'open') {
        seekMove =
          subjectMessageLink(s.words, obs.snapshot) ??
          (!/- row\b/.test(obs.snapshot) && waitedForList++ < 3 ? 'wait(1)' : null)
        if (seekMove && seekMove !== 'wait(1)') s.stage = 'read'
        else if (!seekMove) seeking.now = null
      } else if (!seekMove && s.stage === 'read') {
        const read = pageFacts('', obs.snapshot).filter(
          (f) => /\d/.test(f) && !/^(?:button|link|menuitem|row|cell|Page Title)\b/i.test(f)
        )
        level.memory.add(read)
        level.notes.push(
          `read for ${s.field}: ${compact(read.slice(-4).join(' '), MAX_NOTE_CHARS - 30)}`.slice(
            0,
            MAX_NOTE_CHARS
          )
        )
        guard(`looked up ${s.field} in the mail; back to the form`)
        seekMove = `goto(${JSON.stringify(s.back)})`
        seeking.now = null
      }
    }
    const lookUp =
      seekMove ??
      (needsAddress
        ? (personMessageLink(who!, obs.snapshot) ??
          (listLoading && waitedForList++ < 2 ? 'wait(1)' : null))
        : reader && onMailSite(obs.snapshot, obs.url)
          ? personMessageLink(reader, obs.snapshot)
          : null)
    const step = plan[current - 1]
    // The harness acts for a step once: a second time on the same step is the same click again
    // (25 Nov: "Open Sandbox airline" clicked 19 times, the page loading fine each time).
    // The first obvious action not yet run for this step: one that ran ("Confirm seat") must not hide
    // the next ("10C"), as in 26 Nov run 31.
    // The dropdown the last action set, for its form's own button.
    // A radio just checked counts as chosen too: the harness checked aisle seat 10C, then the actor
    // clicked other seats in turn and "Confirm seat" was never pressed (27 Nov, offsite_flight run f).
    const radio = /^click\(([\w-]+)\).*-> ok/.exec(last)?.[1]
    const chosen =
      /^select\(([\w-]+),.*-> ok/.exec(last)?.[1] ??
      (radio &&
      new RegExp(`- radio "[^"]*" \\[checked\\][^\\n]*\\[ref=${radio}\\]`).test(obs.snapshot)
        ? radio
        : null)
    // The field the last action typed into, for its own button (fieldCommit).
    const typed = /^type\(([\w-]+),.*-> ok/.exec(last)?.[1] ?? null
    const keyOf = (o: string): string => `${current}|${step?.title}|${sansFrame(o)}`
    // A row a column picks is acted on once per run (the run's memory is shared by every level): after "Pause" the next-worst row is live, and
    // picking again would pause it too.
    // Menu and account picks: in a sub-goal, or on a top step a sub-goal handed back ("done directly",
    // 26 Nov, change_of_address run c); never on a send step.
    const ownMove = !level.look && Boolean(step) && !SEND_STEP.test(step?.title ?? '')
    const picks = {
      // No menu move while the page shows a field the task's words name ("Delivery address"): the menu
      // pick took the shop's "Shop" link off its account page (26 Nov, change_of_address run e).
      menu:
        ownMove && !fieldNamed(level.task ?? goal, obs.snapshot)
          ? onceEach(
              menuPicked,
              menuPick(
                level.depth > 0
                  ? (goal.split(/ \(done when:|\. Part of: /)[0] ?? goal)
                  : (step?.title ?? ''),
                obs.snapshot,
                obs.url,
                siteTitleWords(level.task ?? goal)
              ),
              obs.snapshot
            )
          : null,
      account:
        ownMove && !onMailSite(obs.snapshot, obs.url)
          ? accountLink(level.task ?? goal, obs.snapshot, obs.url)
          : null
    }
    const byColumn = COLUMN_PICKED.has(level.memory) ? null : columnPick(level.task, obs.snapshot)
    // On a part's own record, the values the part asks for are set by the harness, then saved with the
    // form's own button: SAM chose "Closed" and never pressed "Update ticket", and never set "mine"
    // after being told (26 Nov, helpdesk_triage runs l, m).
    const partNow = level.depth > 0 ? 0 : current
    const boundAt = boundFor.get(partNow)
    const onBound =
      Boolean(boundAt) &&
      (obs.url ?? '').replace(/[?#].*$/, '') === (boundAt ?? '').replace(/[?#].*$/, '')
    const ownPart =
      (level.depth > 0 ? goal.split(/ \(done when:|\. Part of: /)[0] : plan[current - 1]?.title) ??
      ''
    if (onBound && askedValuesUnset(ownPart, obs.snapshot).length) askedOn.add(partNow)
    const boundMove = !onBound
      ? null
      : (askedValueMoves(ownPart, obs.snapshot)[0] ??
        (!wrote.has(partNow) ? cannedPick(ownPart, obs.snapshot) : null) ??
        (unsaved.has(partNow) && (!ANSWERS.test(ownPart) || wrote.has(partNow))
          ? saveAfter(unsaved.get(partNow)!, obs.snapshot)
          : null))
    // A bulk move is done when the list no longer shows the things moved; its select and move steps
    // are done with it (26 Nov, inbox_newsletters run f: moved, never called done, went on).
    if (
      bulkMoved &&
      !BULK_DONE.has(level.memory) &&
      !rowStates(obs.snapshot).some((r) => thingScore(bulkMoved!, r.text) > 0)
    ) {
      BULK_DONE.set(level.memory, bulkMoved)
      guard(`moved: the list no longer shows the ${bulkMoved.join(' ')}s`)
    }
    if (BULK_DONE.has(level.memory) && BULK_STEP.test(ownPart)) {
      if (level.depth > 0)
        return { outcome: 'success', summary: `done: ${compact(ownPart, 120)}`, actions, handoffs }
      ledger.add(current)
      stateOn.add(current)
      if (current < plan.length) {
        past.push(`${compact(ownPart, 80)} -> done`)
        current += 1
        showPlan()
        continue
      }
      if (setAside.size) return stop(leftUndone(), actions, handoffs)
      const open =
        plan.findIndex(
          (_, i) =>
            i + 1 < current && !ledger.has(i + 1) && !sentOn.has(i + 1) && !subDone.has(i + 1)
        ) + 1
      if (open)
        return stop(
          `Not done: ${compact(plan[open - 1]?.title ?? '', 80)} was never confirmed; the rest is done.`,
          actions,
          handoffs
        )
      if (!(level.facts.value.send && !level.facts.sent))
        return {
          outcome: 'success',
          summary: `Done: ${compact((level.task ?? goal).split(/ Known: /)[0] ?? goal, 160)}`,
          actions,
          handoffs
        }
    }
    if (
      /\bAdded\b[^\n]{1,120}\bto (?:your |the )?(?:cart|basket|bag|trolley)\b/i.test(obs.snapshot)
    )
      CARTED.add(level.memory)
    // A placed order ends the checkout: the run kept opening the cart while it wrote to Lena (27 Nov,
    // monitor_for_lena run c).
    noteOrder(level.memory, obs.snapshot)
    // An order part whose requirements were stated (in the task or a message the run read) picks the
    // one item that meets them, then adds that item to the cart on its own page.
    let picking: string | null = null
    if (
      ORDER_PART.test(ownPart) &&
      !SEND_STEP.test(ownPart) &&
      !CARTED.has(level.memory) &&
      !ORDERED.has(level.memory)
    ) {
      const asked = [level.task ?? '', ...level.memory.text.split('\n')].find((t) =>
        requirements(t)
      )
      const chosen = PICKED.get(level.memory)
      const heading = /- heading "([^"]+)"/.exec(obs.snapshot)?.[1] ?? ''
      if (chosen && heading && heading.toLowerCase().includes(chosen.toLowerCase().slice(0, 30))) {
        const add = parsedLines(obs.snapshot).find(
          (l) =>
            l.ref &&
            l.role === 'button' &&
            /^add to (?:cart|basket|bag|trolley)$/i.test((l.name ?? '').trim())
        )
        if (add) picking = `click(${add.ref})`
      } else if (asked && onMailSite(obs.snapshot, obs.url) && ACT_SITE.get(level.memory)) {
        // The request is read; the buying is on the site that sells, not in the mail (27 Nov,
        // monitor_for_lena run d stayed in the mail app and never opened the shop).
        picking = siteBarLink(ACT_SITE.get(level.memory)!, obs.snapshot)
      } else if (asked) {
        const pick = requirementPick(asked, obs.snapshot)
        if (pick) {
          if (pick.name !== chosen) guard(`requirements: "${compact(asked, 100)}" -> ${pick.name}`)
          PICKED.set(level.memory, pick.name)
          picking = pick.action
        }
      }
    }
    // A pay, book or claim part whose request is in the mail is done on the site it names, once the
    // request was read: SAM paged the invoice mail and its sender's menu, and never opened the bank
    // (27 Nov, pay_supplier_invoice runs a, c).
    if (
      !picking &&
      !level.look &&
      TRANSACTION.test(ownPart) &&
      !ORDER_PART.test(ownPart) &&
      !stateOn.has(current) &&
      onMailSite(obs.snapshot, obs.url)
    ) {
      const thing = partThing(ownPart)
      const read = thing?.length
        ? level.memory.text
            .split('\n')
            .some((l) => /[$€£]\s?\d/.test(l) && thingScore(thing, l) > 0)
        : false
      // Read means its amount was seen: the inbox row "Invoice NW-2291 for October supplies" sent the run to
      // the bank before the invoice was opened (run d).
      if (read) picking = partSiteLink(ownPart, obs.snapshot, obs.url)
    }
    const checkout =
      CARTED.has(level.memory) &&
      ORDER_PART.test(ownPart) &&
      !SEND_STEP.test(ownPart) &&
      !stateOn.has(current)
        ? checkoutMove(obs.snapshot)
        : null
    // A search box may not show what was typed in it: the harness typed the term, the box looked empty,
    // and the model opened a mail instead of sending the search (27 Nov, ratchet r16 inbox_newsletters).
    const listed = narrowList([ownPart, level.task ?? ''], obs.snapshot)
    const narrow =
      listed && narrowedOn === obs.url && /^type\(/.test(listed) ? 'press("Enter")' : listed
    if (narrow === 'press("Enter")') autoRan.delete(keyOf(narrow))
    narrowedOn = null
    const bulkPick = narrow ? null : bulkMove([ownPart, level.task ?? ''], obs.snapshot)
    const bulk = bulkPick?.action ?? null
    // The fitting result row is opened only while the part still books it: not after the run moved on.
    const fitRow =
      level.look || !TRANSACTION.test(ownPart) ? null : rowFitPick(level.task ?? goal, obs.snapshot)
    // A pay part fills the bill-pay form from the bill the run read.
    const bill =
      level.look || !/^\s*(?:please\s+)?(?:pay|settle)\b/i.test(ownPart)
        ? null
        : billFill(obs.snapshot, level.memory.text)
    // An item-quantity form is filled from the page's own table (the rows the task picks, the column it names).
    const quantities =
      level.look || QTY_SAVED.has(level.memory)
        ? null
        : quantityFill(level.task ?? goal, obs.snapshot)
    const siteStep = step ? siteStepLink(step.title, obs.snapshot, obs.url) : null
    const dropdown = level.look
      ? null
      : comboFix(obs.snapshot, (level.task ?? goal).split(/ Known: /)[0] ?? '')
    const auto =
      [
        boundMove,
        narrow,
        bulk,
        picking,
        checkout,
        dropdown,
        fitRow,
        siteStep,
        bill,
        quantities,
        byColumn?.action ?? null,
        lookUp,
        obviousAction(step, obs.snapshot),
        picks.account,
        picks.menu,
        mailSiteLink(step, obs.snapshot, obs.url),
        legendPick(level.task, obs.snapshot),
        timedPick(level.task, obs.snapshot),
        looking ? recordLink(looking, level.task, obs.snapshot) : null,
        looking ? senderSite(obs.snapshot, obs.url) : null,
        chosen ? formCommit(chosen, obs.snapshot, level.task, level.facts.value.checks) : null,
        typed && step && !SEND_STEP.test(step.title) ? fieldCommit(typed, obs.snapshot) : null
      ].find((o): o is string => Boolean(o) && !autoRan.has(keyOf(o!))) ?? null
    if (auto) {
      if (auto === bulk && bulkPick?.last) bulkMoved = bulkPick.thing
      if (auto === narrow && /^type\(/.test(auto)) narrowedOn = obs.url ?? null
      // Every harness move is named in the trace, with the rule that made it.
      const rule =
        auto === boundMove
          ? 'asked value'
          : auto === narrow
            ? 'narrow the list'
            : auto === bulk
              ? 'bulk move'
              : auto === checkout
                ? 'checkout'
                : auto === dropdown
                  ? 'form dropdown'
                  : auto === fitRow
                    ? 'fitting row'
                    : auto === siteStep
                      ? 'site the step names'
                      : auto === bill
                        ? 'bill read'
                        : auto === quantities
                          ? 'quantities from the table'
                          : auto === picking
                            ? 'requirements'
                            : auto === byColumn?.action
                              ? 'column'
                              : auto === lookUp
                                ? seekMove
                                  ? 'value look-up'
                                  : 'address look-up'
                                : auto === picks.menu
                                  ? 'menu link'
                                  : auto === picks.account
                                    ? 'account link'
                                    : 'obvious move'
      guard(`harness: ${auto} (${rule})`)
    }
    if (auto && byColumn && auto === byColumn.action) {
      COLUMN_PICKED.add(level.memory)
      ports.onEvent?.({ type: 'guard', text: `picked by the task's column: ${byColumn.row}` })
    }
    const ask = async (): Promise<string | null> =>
      reply(
        ports.actor(
          await viewed('actor', (ax, history) =>
            actorRequest({
              goal,
              plan,
              current,
              past,
              // The actor sees only the options that fit the task's conditions.
              snapshot: rowNamedControls(
                withoutControls(
                  fitView(obs.snapshot, level.task),
                  refused,
                  `${goal.split(/ Known: /)[0]} ${plan[current - 1]?.title ?? ''}`
                )
              ),
              ax,
              history
            })
          ),
          obs.image
        )
      )
    // A harness move counts as used when it runs, not when it is picked: a verdict in between restarted
    // the turn, and "Proceed to checkout" was never pressed (27 Nov, monitor_for_lena runs c, e).
    if (auto) autoRan.add(keyOf(auto))
    let raw = auto ?? (await ask())
    if (raw === null) continue
    let line = auto ?? agentReplyText(raw, 'actor')
    const why = auto ? null : blocked(line)
    if (why) {
      const ref = /^[a-z_]+\(\s*((?:f\d+)?e\d+)\b/.exec(line)?.[1]
      if (ref) refused.add(ref)
      // The same action already failed, or did nothing, here: say so and ask once more.
      past.push(`${compact(line)} -> not run: ${why}, choose a different control or action`)
      guard(`repeat blocked (${why}): ${line}`)
      raw = await ask()
      if (raw === null) continue
      line = agentReplyText(raw, 'actor')
      if (blocked(line)) {
        if (++repeatReplans > MAX_REPEAT_REPLANS)
          return stop('Stopped: the same failed action kept coming back.', actions, handoffs)
        const replanned = await replanWith(`${compact(line)} failed; find another way`)
        if (replanned === 'interrupted') continue
        if (replanned) return replanned
        last = `${compact(line)} failed; plan changed`
        continue
      }
    }
    let action = parseAgentAction(line, obs.snapshot)
    if (!action.ok && raw && !auto) {
      // A general model may write a sentence before the action: try its last line.
      const lastLine =
        raw
          .replace(/<\/?think>/g, '')
          .trim()
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .at(-1) ?? ''
      const retry =
        lastLine && lastLine !== line ? parseAgentAction(lastLine, obs.snapshot) : action
      if (retry.ok) {
        line = lastLine
        action = retry
      }
    }
    if (!action.ok && action.error.startsWith('stale_ref') && !auto) {
      // A misread ref: the same element under the page's current frame prefix, or the one control
      // whose name matches the actor's own note ("# opens the payment details").
      const fixed = staleRefFix(line, obs.snapshot)
      if (fixed) {
        const retry = parseAgentAction(fixed, obs.snapshot)
        if (retry.ok) {
          guard(`stale ref resolved: ${compact(line)} -> ${fixed}`)
          line = fixed
          action = retry
        }
      }
    }
    if (action.ok && action.value.name === 'select') {
      const fixed = selectOption(line, obs.snapshot)
      const retry = fixed ? parseAgentAction(fixed, obs.snapshot) : null
      if (fixed && retry?.ok) {
        guard(`option matched: ${compact(line)} -> ${fixed}`)
        line = fixed
        action = retry
      }
    }
    if (action.ok && !auto) {
      // The actor's note says what it means to hit; a ref whose element shares no word with the note,
      // while exactly one other control matches it well, is a misread ref (25 Nov: f5e568 clicked
      // seven times as "filter to nonstop flights" and "open the first flight", a search result).
      const fixed = noteTarget(line, obs.snapshot)
      if (fixed) {
        const retry = parseAgentAction(fixed, obs.snapshot)
        if (retry.ok) {
          guard(`ref matched to its note: ${compact(line)} -> ${fixed}`)
          line = fixed
          action = retry
        }
      }
    }
    actions += 1
    if (!action.ok) {
      invalid += 1
      if (invalid >= MAX_INVALID_ACTIONS) {
        // Unreadable actions on one part of a longer task set that part aside, as a stuck part is: the
        // calendar part ended the run, and the mail after it never went (27 Nov, flight_cancelled r9d).
        if (level.depth === 0 && current < plan.length) {
          setAside.add(current)
          guard(
            `step ${current} set aside: its actions could not be read; on to step ${current + 1}`
          )
          past.push(`${compact(plan[current - 1]?.title ?? '', 80)} -> not done, set aside`)
          level.budget.replans = 0
          invalid = 0
          current += 1
          showPlan()
          continue
        }
        return stop(`The next action could not be read: ${action.error}.`, actions, handoffs)
      }
      last = `${compact(line) || '(empty)'} -> error ${action.error}`
      past.push(last)
      ports.onEvent?.({ type: 'acted', entry: last })
      continue
    }
    invalid = 0
    if (typesPassword(action.value, obs.snapshot, focusRef)) {
      // Passwords come from the Vault or the person, never from the model: a guess locks accounts and
      // leaks intent. The typing never runs; the task goes on, so the evaluator can hand the sign-in to
      // the person (takeover) instead of the whole task stopping at the field.
      last = `${action.value.line} -> not run: a password is the Vault's or the person's to type`
      past.push(last)
      guard('password typing held')
      ports.onEvent?.({ type: 'acted', entry: last })
      continue
    }
    // A look-first level ends on the record's own page, before it changes anything there.
    if (
      level.look &&
      changesRecord(action.value, obs.snapshot) &&
      !onMailSite(obs.snapshot, obs.url)
    ) {
      guard('look done: the page offers changes to it')
      return {
        outcome: 'success',
        summary: `Opened ${looking ?? 'it'} on its own page (${obs.url ?? 'this page'}); nothing changed yet.`,
        actions,
        handoffs
      }
    }
    // The gate: a submit-like action waits for its form. The same gaps twice, then it runs (the
    // gate may misread a page; the evaluator still judges the result).
    const target = action.value.args[0]
    // A row that breaks the task's own limits, or a seat the page's legend rules out, is never
    // picked: its numbers and letters are on the page, not read.
    const breaks =
      /^(click|dblclick|check)$/.test(action.value.name) && target?.kind === 'ref'
        ? [
            ...optionBreaks(level.task, obs.snapshot, target.ref),
            ...timedBreaks(level.task, obs.snapshot, target.ref)
          ]
        : []
    // On a part's own record, the form is checked against that part, not the whole task: "the goal says
    // Urgent" held the double-charge reply, Urgent being the breach ticket's (26 Nov, helpdesk_triage run f).
    const partText = boundFor.get(level.depth > 0 ? 0 : current)
      ? ((level.depth > 0
          ? goal.split(/ \(done when:|\. Part of: /)[0]
          : plan[current - 1]?.title) ?? null)
      : null
    const gaps = breaks.length
      ? breaks
      : partText
        ? submitGaps(action.value, obs.snapshot, partText, [], level.memory.text, level.facts.key)
        : submitGaps(
            action.value,
            obs.snapshot,
            level.task,
            level.facts.value.checks,
            level.memory.text,
            level.facts.key
          )
    if (gaps.length) {
      const key = `${sansFrame(bare(action.value.line))}|${gaps.join('|')}`
      const times = (gated.get(key) ?? 0) + 1
      gated.set(key, times)
      // A radio group with nothing checked is plain on the page: that hold never gives way (26 Nov,
      // run 27: "Confirm seat" ran on the third try with no seat picked; the booking kept none).
      const unchosen = gaps.every((g) => /(is not chosen|no option is chosen)$/.test(g))
      // A hold that never gives way still ends: the same held action a third time is a failed one,
      // so it is blocked and then re-planned (26 Nov, run 30: "Confirm seat" held 486 times).
      if ((breaks.length || unchosen) && times >= 3) failed.add(bare(action.value.line))
      if (times <= 2 || breaks.length || unchosen) {
        last = `${action.value.line} -> not run: ${breaks.length ? 'pick another row' : 'fill first'}: ${gaps.join('; ')}`
        past.push(last)
        guard(`submit held: ${gaps.join('; ')}`)
        ports.onEvent?.({ type: 'acted', entry: last })
        continue
      }
    }
    ports.onEvent?.({
      type: 'acting',
      action: action.value,
      byHarness: auto !== null
    })
    const outcome = await ports.execute(action.value, obs.snapshot)
    const before = obs
    obs = await ports.observe()
    seeTables(level.memory, obs.snapshot)
    level.memory.add(pageFacts(before.snapshot, obs.snapshot))
    // A sub-goal is done when its step's check is met: it does not run on into the next steps.
    if (level.doneWhen && evaluateCheck(level.doneWhen, obs.snapshot) === true) {
      // The action that met the check may be the send itself: it still counts for the parent step.
      const sentNow = !outcome.isError && SENDS.test(actionKind(action.value.line, before.snapshot))
      if (sentNow) sentDuring(current)
      return {
        outcome: 'success',
        summary: `done: ${compact(goal, 120)}`,
        actions,
        handoffs,
        ...(sentNow ? { sent: true } : {})
      }
    }
    // A reload back to the same address and the same page is no change, whatever the browser says
    // (25 Nov, run 6: Search pressed 12 times on the same results, each a "new page").
    const samePage =
      pageStateKey(before.snapshot, before.url, before.scrollY) ===
      pageStateKey(obs.snapshot, obs.url, obs.scrollY)
    const changed =
      !samePage &&
      (outcome.changed ??
        (obs.url !== before.url ||
          Math.abs((obs.scrollY ?? 0) - (before.scrollY ?? 0)) > 50 ||
          pageChanged(before.snapshot, obs.snapshot)))
    const result = outcome.isError
      ? `${outcome.timeout ? 'timeout' : 'error'} ${compact(outcome.text)}`
      : changed
        ? 'ok, page changed'
        : 'ok, no visible change'
    // The result names what changed and what is still open, in the LAST line the models already read.
    const now = outcome.isError ? [] : stateChanges(before.snapshot, obs.snapshot)
    {
      const key = level.depth > 0 ? 0 : current
      const at = boundFor.get(key)
      const ref = /^(?:select|type|fill)\(\s*((?:f\d+)?e\d+)/.exec(action.value.line)?.[1]
      if (!outcome.isError && /^(?:select|type|fill)\(/.test(action.value.line))
        touchedAt = obs.url ?? null
      else if (obs.url !== touchedAt) touchedAt = null
      if (obs.url !== before.url || /^(?:click|press|dblclick)\(/.test(action.value.line))
        unsaved.delete(key)
      else if (
        !outcome.isError &&
        ref &&
        at &&
        (obs.url ?? '').replace(/[?#].*$/, '') === at.replace(/[?#].*$/, '')
      )
        unsaved.set(key, ref)
      if (!outcome.isError && ref && at && obs.url === before.url) {
        const lines = before.snapshot.split('\n')
        const i = lines.findIndex((x) => x.includes(`[ref=${ref}]`))
        const label = `${lines[i] ?? ''} ${lines[i - 1] ?? ''}`
        if (
          /^type|^fill/.test(action.value.line)
            ? /textbox/.test(lines[i] ?? '')
            : /\b(?:answer|reply|canned|template|response)\b/i.test(label)
        )
          wrote.add(key)
      }
    }
    // A link opens a page that shows what is already true; only a press can be confirmed. Opening the
    // cancelled trip ("We are sorry: this flight was cancelled") passed "Rebook" (26 Nov,
    // flight_cancelled ratchet r7).
    const viaLink = /^(?:click|dblclick)\(\s*((?:f\d+)?e\d+)/.exec(action.value.line)?.[1]
    const openedLink =
      Boolean(viaLink) && new RegExp(`- '?link\\b[^\\n]*\\[ref=${viaLink}\\]`).test(before.snapshot)
    if (
      !outcome.isError &&
      !openedLink &&
      doneNotice(
        before.snapshot,
        obs.snapshot,
        `${plan[current - 1]?.title ?? ''} ${recordId(boundFor.get(level.depth > 0 ? 0 : current))} ${(level.task ?? goal).split(/ Known: /)[0]}`
      )
    )
      stateOn.add(current)
    // A part on its own record that asked for values, with all of them set and the save confirmed, is
    // done: the evaluator went on, and the actor posted made-up replies on the closed ticket (26 Nov,
    // helpdesk_triage run n). A wrong change is worse than stopping.
    {
      const key = level.depth > 0 ? 0 : current
      const at = boundFor.get(key)
      const title =
        (level.depth > 0
          ? goal.split(/ \(done when:|\. Part of: /)[0]
          : plan[current - 1]?.title) ?? ''
      const here = at && (obs.url ?? '').replace(/[?#].*$/, '') === at.replace(/[?#].*$/, '')
      if (
        here &&
        askedOn.has(key) &&
        stateOn.has(current) &&
        !askedValuesUnset(title, obs.snapshot).length &&
        !unsaved.has(key) &&
        (!ANSWERS.test(title) || wrote.has(key))
      ) {
        guard(`${compact(title, 60)}: done, the record shows what it asks and the site saved it`)
        if (level.depth > 0)
          return { outcome: 'success', summary: `done: ${compact(title, 120)}`, actions, handoffs }
        ledger.add(current)
        if (current < plan.length) {
          past.push(`${compact(title, 80)} -> done`)
          current += 1
          showPlan()
          continue
        }
        if (setAside.size) return stop(leftUndone(), actions, handoffs)
        const open =
          plan.findIndex((_, i) => i + 1 < current && !ledger.has(i + 1) && !sentOn.has(i + 1)) + 1
        if (open)
          return stop(
            `Not done: ${compact(plan[open - 1]?.title ?? '', 80)} was never confirmed; the rest is done.`,
            actions,
            handoffs
          )
        if (!(level.facts.value.send && !level.facts.sent))
          return {
            outcome: 'success',
            summary:
              notesAnswer() === `Done: ${compact(goal, 160)}`
                ? `done: ${compact(title, 120)}`
                : notesAnswer(),
            actions,
            handoffs
          }
      }
    }
    // The harness's own quantity form, saved and confirmed by the site, is the job done: the form was
    // filled again on the fresh page (a second draft), and the run wandered on to the mail (27 Nov,
    // restock_out_of_stock run c). A task with one job besides its send is done up to the send.
    if (
      !outcome.isError &&
      auto &&
      auto === action.value.line &&
      /^click\(/.test(auto) &&
      quantityFill(level.task ?? goal, before.snapshot) === auto &&
      doneNotice(before.snapshot, obs.snapshot, (level.task ?? goal).split(/ Known: /)[0] ?? goal)
    ) {
      QTY_SAVED.add(level.memory)
      guard('the quantity form is saved, the site confirmed it')
      if (level.depth > 0)
        return {
          outcome: 'success',
          summary: `done: ${compact(doneNotice(before.snapshot, obs.snapshot, goal) ?? goal, 120)}`,
          actions,
          handoffs
        }
      const jobs = taskParts(goal).filter((part) => !SEND_STEP.test(asStep(part).title))
      const upTo =
        jobs.length <= 1
          ? plan.findIndex((st, i) => i + 1 >= current && SEND_STEP.test(st.title))
          : current
      const end = upTo < 0 ? plan.length : jobs.length <= 1 ? upTo : current
      for (let n = current; n <= end; n += 1) {
        stateOn.add(n)
        ledger.add(n)
      }
      if (end < plan.length) {
        past.push(`${compact(plan[current - 1]?.title ?? '', 80)} -> done`)
        current = end + 1
        advancedTo = current
        showPlan()
        continue
      }
      if (setAside.size) return stop(leftUndone(), actions, handoffs)
      if (!(level.facts.value.send && !level.facts.sent))
        return {
          outcome: 'success',
          summary: compact(doneNotice(before.snapshot, obs.snapshot, goal) ?? `done: ${goal}`, 200),
          actions,
          handoffs
        }
    }
    const open = outcome.isError
      ? []
      : openGaps(
          obs.snapshot,
          level.task,
          level.facts.value.checks,
          level.memory.text,
          level.facts.key
        )
    // Every step's check on every turn: a step met before and unmet now is open again and comes back
    // (25 Nov: "Change to this flight" cleared the booked seat, "Seat: not chosen", and the seat step
    // stayed behind the plan while the bag button was pressed in a loop).
    let undone = ''
    for (let n = 1; n <= current && n <= plan.length; n += 1) {
      const held = evaluateCheck(plan[n - 1]?.check, obs.snapshot)
      if (held === true) metOnce.add(n)
      // Only on the same site: another site cannot show the seat a step set (26 Nov, run 17: the mail
      // site "undid" the seat step and the run went back to the airline).
      else if (
        held === false &&
        metOnce.has(n) &&
        n < current &&
        hostOf(obs.url) === hostOf(before.url)
      ) {
        const lost = factChanges(before.snapshot, obs.snapshot).join('; ')
        undone = `; undone: step ${n} ${compact(plan[n - 1]?.title ?? '', 60)} was met and is not now${lost ? ` (${lost})` : ''}`
        guard(`step ${n} undone on the page: back to it`)
        for (const k of [...ledger]) if (k >= n) ledger.delete(k)
        for (const k of [...metOnce]) if (k >= n) metOnce.delete(k)
        current = n
        showPlan()
        break
      }
    }
    const meaning = outcome.isError
      ? null
      : pageDefinition(plan[current - 1]?.title ?? '', goal, obs.snapshot)
    last = `${action.value.line} -> ${result}${now.length ? `: ${now.join('; ')}` : ''}${undone}${open.length ? `; still open: ${open.join('; ')}` : ''}${meaning ? `; page: "${compact(meaning, 160)}"` : ''}`
    past.push(last)
    const acted = actionKind(action.value.line, before.snapshot)
    named.set(past.length - 1, `${acted} -> ${result}`)
    if (!outcome.isError && SENDS.test(acted)) sentDuring(current)
    if (!outcome.isError && FOCUSES.has(action.value.name)) {
      const target = action.value.args[0]
      if (target?.kind === 'ref') focusRef = target.ref
    }
    const sendLabel = outcome.isError || !changed ? null : SEND_BUTTON.exec(acted)?.[1]
    // Sent when the button is gone, or a new "Sending…"/"sent" alert shows while the form is still up
    // (25 Nov, run 14: Roundcube's "Sending message..." with Send still on the page; the run went on).
    const sendingNote = /- (?:alert|status)\b[^\n]*(?:\n[^\n]*){0,2}?\b(?:sending|sent)\b/i
    if (
      sendLabel &&
      (!obs.snapshot.includes(`button "${sendLabel}"`) ||
        (sendingNote.test(obs.snapshot) && !sendingNote.test(before.snapshot)))
    ) {
      ports.onEvent?.({ type: 'acted', entry: last })
      const ended = await afterSend()
      if (ended) return ended
      continue
    }
    // A sub-goal ends when the site reports its change done, whatever its own check named.
    if (
      level.depth > 0 &&
      !level.look &&
      changed &&
      !outcome.isError &&
      !openedLink &&
      /^(click|dblclick|press)$/.test(action.value.name)
    ) {
      const own = goal.split(/ \(done when:|\. Part of: /)[0] ?? goal
      // The task's words count too: "Delivery address saved." names the task's address, not "Update the shop".
      const notice = doneNotice(
        before.snapshot,
        obs.snapshot,
        `${own} ${(level.task ?? '').split(/ Known: /)[0]}`
      )
      if (notice) {
        ports.onEvent?.({ type: 'acted', entry: last })
        guard(`the site says it is done: ${compact(notice, 100)}`)
        const verb = /^\s*(?:please\s+)?([A-Za-z]+)/i.exec(own)?.[1]?.toLowerCase()
        if (verb)
          DONE_VERBS.set(level.memory, new Set([...(DONE_VERBS.get(level.memory) ?? []), verb]))
        return { outcome: 'success', summary: notice, actions, handoffs }
      }
    }
    // The top level's own step, done the same way: the step a sub-goal handed back ("done directly")
    // moves on when the site reports it done (26 Nov, ads_weekly_report: "New audiences is now paused."
    // and the plan stayed on step 1; the actor resumed another campaign and typed into budget boxes).
    if (
      level.depth === 0 &&
      current < plan.length &&
      changed &&
      !outcome.isError &&
      !openedLink &&
      /^(click|dblclick|press)$/.test(action.value.name)
    ) {
      const notice = doneNotice(before.snapshot, obs.snapshot, step?.title ?? '')
      if (notice) {
        ports.onEvent?.({ type: 'acted', entry: last })
        guard(`step ${current} done, the site says: ${compact(notice, 100)}`)
        const verb = /^\s*([A-Za-z]+)/.exec(step?.title ?? '')?.[1]?.toLowerCase()
        if (verb)
          DONE_VERBS.set(level.memory, new Set([...(DONE_VERBS.get(level.memory) ?? []), verb]))
        level.notes.push(
          `${compact(step?.title ?? '', 60)}: ${compact(notice, MAX_NOTE_CHARS)}`.slice(
            0,
            MAX_NOTE_CHARS
          )
        )
        metOnce.add(current)
        current += 1
        showPlan()
        continue
      }
    }
    ports.onEvent?.({ type: 'acted', entry: last })
    // Scrolling, waiting and key presses can repeat on purpose; any other action with an error
    // is not run again on this task.
    // A harness move the browser held because the step's own words are not on the page is tried again
    // (the browser lets it through on the third try): "Proceed to checkout" on the cart was held for the
    // planner's "Compose an order … on Sandbox shop", then never pressed again (27 Nov, monitor_for_lena
    // runs e, h). Three tries at most.
    const heldMove =
      Boolean(auto) &&
      outcome.isError &&
      /^blocked: (?:the|this) page does not show\b/.test(outcome.text) &&
      (heldTries.get(keyOf(auto!)) ?? 0) < 3
    if (heldMove) {
      heldTries.set(keyOf(auto!), (heldTries.get(keyOf(auto!)) ?? 0) + 1)
      autoRan.delete(keyOf(auto!))
      guard(`held by the browser, tried again next turn: ${action.value.line}`)
      continue
    } else if (outcome.isError && !/^(scroll_|wait|press)/.test(action.value.line))
      failed.add(bare(action.value.line))
    if (changed) dead.clear()
    else if (!outcome.isError && /^(click|dblclick)\(/.test(action.value.line))
      dead.add(clickKey(action.value.line))
    // Loop guard: the same action on the same page state twice, or 3 actions in a row without change.
    const pair = `${sansFrame(action.value.line)}@${pageStateKey(before.snapshot, before.url, before.scrollY)}`
    seen.set(pair, (seen.get(pair) ?? 0) + 1)
    const lastThree = past.slice(-3)
    // The same action 3 times in a row that lands on the same address is a loop even when the page
    // looks new each time (a link that reloads the page, a carousel that changes the content).
    // Frame numbers in refs move on every reload (f26e24, f27e24, ... the same button, 25 Nov), so
    // the comparison leaves them out.
    const sameAction = sansFrame(action.value.line)
    sameSpot = sameAction === lastLine && obs.url === lastUrl ? sameSpot + 1 : 1
    // Wherever it lands: a calendar's "next" arrow changes the address on every click and was clicked
    // 60 times in a row, each new address starting the counts again (26 Nov, flight_cancelled run d).
    sameRow =
      sameAction === lastLine && !/^(scroll_|wait|press)/.test(action.value.line) ? sameRow + 1 : 1
    lastLine = sameAction
    // The same kind of action on the same kind of element 4 times within the last 8 actions at the
    // same address is a loop even when each click hits a fresh ref and the page changes (25 Nov:
    // 389 clicks on f2e406, f2e407, ...; a Summary/Headers toggle clicked turn about). Scrolling,
    // waiting and key presses repeat on purpose.
    // A new page starts the count again, but a page seen in the last 8 actions does not: logging out
    // and back in changed the address every time, so 44 turns of it never counted (25 Nov).
    if (obs.url !== lastUrl && !recentUrls.includes(obs.url)) recentKinds = []
    recentUrls = [...recentUrls, obs.url].slice(-8)
    const kind = /^(scroll_|wait|press)/.test(action.value.line)
      ? ''
      : actionKind(action.value.line, before.snapshot)
    recentKinds = [...recentKinds, kind].slice(-8)
    sameKind = kind ? recentKinds.filter((k) => k === kind).length : 0
    lastUrl = obs.url
    const looping =
      (seen.get(pair) ?? 0) >= 2 ||
      sameSpot >= 3 ||
      sameRow >= 6 ||
      sameKind >= 4 ||
      (lastThree.length === 3 &&
        lastThree.every((entry) => !/-> ok, page changed(:|;|$)/.test(entry)))
    if (looping && !auto) {
      seen.clear()
      sameSpot = 0
      sameRow = 0
      sameKind = 0
      recentKinds = []
      recentUrls = []
      // A second loop on the same step: its action has done all it can, so the step is done. A new
      // plan only put the same step back (25 Nov: the bag button pressed again and again after the
      // bag was added, four re-plans, the run stopped one step before the email).
      // Only with evidence: the site reported a change done during this step. Without it the step
      // was never done: "Update the shop and the bank" looped on the site links and was passed as done,
      // and the run ended "success" with neither address changed (26 Nov, change_of_address run a).
      // Never while the page says the step's thing is still unset ("Seat: not chosen"): a seat step was
      // passed this way and the run ended "success" with no seat (27 Nov, offsite_flight run f).
      if (
        loopedAt === current &&
        current < plan.length &&
        stateOn.has(current) &&
        !stepUnset(plan[current - 1]?.title ?? '', obs.snapshot)
      ) {
        guard(`loop again on step ${current}: treated as done, on to step ${current + 1}`)
        ledger.add(current)
        current += 1
        loopedAt = 0
        last = `${last}; step done, moving on`
        showPlan()
        continue
      }
      loopedAt = current
      if (++level.budget.replans > MAX_REPLANS)
        return stop('Stopped: stuck in a loop.', actions, handoffs)
      guard(`loop: ${action.value.line}; re-planning`)
      const replanned = await replanWith(
        `stuck: repeating ${compact(action.value.line)} with no progress`
      )
      if (replanned === 'interrupted') continue
      if (replanned) return replanned
      last = `${last}; stuck, plan changed`
      continue
    }
    // After a harness step whose check is now met, move on without the evaluator (not after the
    // last step: only the evaluator ends the task).
    // An "Open X" step whose check code cannot test is done when the harness's click loaded a new page.
    const opened =
      /^(Open|Click) /.test(step?.title ?? '') &&
      evaluateCheck(step?.check, obs.snapshot) === null &&
      obs.url !== before.url &&
      !outcome.isError
    // The page decides where it can, for any action: a step whose check is now met moves on, and a
    // step whose check the page shows unmet goes on without asking whether it is done (twice in a
    // row at most: the evaluator still sees the run). The evaluator is asked when the page cannot say
    // (25 Nov: an evaluator call every turn, half the model calls, its catches page facts).
    const met = outcome.isError ? null : evaluateCheck(step?.check, obs.snapshot)
    // A "Click Search flights" step is done when that button was clicked and the page moved on
    // (25 Nov: the results page opened, the step stayed open, Search was clicked 9 times).
    const pressed =
      !outcome.isError &&
      obs.url !== before.url &&
      clickedNamed(step?.title ?? '', action.value.line, before.snapshot)
    if (pressed && current >= plan.length && level.depth > 0) {
      return {
        outcome: 'success',
        summary: `done: ${compact(step?.title ?? goal, 120)}`,
        actions,
        handoffs
      }
    }
    if (current < plan.length && (met === true || pressed || (auto && opened))) {
      ledger.add(current)
      current += 1
      skipEvaluator = true
      quietTurns = 0
      showPlan()
    } else if (
      auto &&
      !outcome.isError &&
      SEND_STEP.test(step?.title ?? '') &&
      obs.url !== before.url
    ) {
      // The harness opened the mail site for a send step: the actor writes the mail next. The
      // evaluator, asked here, sent the run back to the airline "to proceed with booking" (25 Nov, run 8).
      skipEvaluator = true
    } else if (
      met === false &&
      FORM_CHECK.has(parseCheck(typedCheck(step?.check, obs.snapshot))?.kind ?? '') &&
      quietTurns < MAX_QUIET_TURNS
    ) {
      quietTurns += 1
      skipEvaluator = true
    } else quietTurns = 0
  }
}

/** The action clicked the button or link a "Click X" / "Press X" step names. */
export function clickedNamed(title: string, line: string, snapshot: string): boolean {
  const trimmed = title.trim()
  const prefix = /^(?:click|press|tap|hit)\s+(?:the\s+)?/i.exec(trimmed)
  let rawName = prefix ? trimmed.slice(prefix[0].length).trimStart() : ''
  if (rawName.endsWith('.')) rawName = rawName.slice(0, -1)
  rawName = rawName.replace(/(?<=\s)(?:button|link)$/i, '').trimEnd()
  if (rawName.length > 1 && rawName.startsWith('"')) rawName = rawName.slice(1)
  if (rawName.length > 1 && rawName.endsWith('"')) rawName = rawName.slice(0, -1)
  const named = rawName.toLowerCase()
  const ref = /^(?:click|dblclick)\(\s*([a-z0-9]+)/i.exec(line)?.[1]
  if (!named || !ref) return false
  const at = parsedLines(snapshot).find((l) => l.ref === ref)
  const name = at?.name?.toLowerCase() ?? ''
  return Boolean(
    at &&
    /^(button|link)$/.test(at.role ?? '') &&
    name &&
    (name.includes(named) || named.includes(name))
  )
}

function stop(summary: string, actions: number, handoffs: number): AgentLoopResult {
  return { outcome: 'stopped', summary, actions, handoffs }
}

/** An action without its ref: `click` on `button "More"`, so a fresh ref for the same element
 *  reads as the same action. Unknown refs fall back to the action line. */
function actionKind(line: string, snapshot: string): string {
  const call = /^([a-z_]+)\(\s*([a-z0-9]+)\b/i.exec(line)
  if (!call) return line
  const ref = call[2] ?? ''
  const at = snapshot.split('\n').find((row) => row.includes(`[ref=${ref}]`))
  if (!at) return line
  // The element is its role and name (the text before its ref): a field's line also shows its
  // value, which changes with every type, so retyping into one box read as a new action (25 Nov:
  // the address typed into a mail's body and subject turn about, step after step).
  const element = at
    .slice(0, at.indexOf(`[ref=${ref}]`))
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/^\s*-\s*/, '')
    .trim()
  return `${call[1]} ${element}${line.slice(call[0].length).replace(/\)\s*$/, '')}`
}

/** Actions that leave the cursor in their target. */
const FOCUSES = new Set(['click', 'dblclick', 'tripleclick', 'focus', 'clear', 'type', 'set'])
const PASSWORD_WORD = /\b(password|passcode|passwort|mot de passe)\b/i
const PASSWORD_FIELD = new RegExp(`^\\s*- '?textbox\\b[^\\n]*${PASSWORD_WORD.source}`, 'i')

/**
 * True when the action types into a password field of the snapshot. Every target form counts: a ref
 * is its row; a visible-text target is a password field named by it; an untargeted type("...") goes
 * to the focused field (the snapshot's [active] element, else the field the last action focused); a
 * point, or an untargeted type with no known focus, is held whenever the page has a password field.
 */
function typesPassword(action: AgentAction, snapshot: string, focusRef?: string): boolean {
  if (action.name !== 'type' && action.name !== 'set') return false
  const rows = snapshot.split('\n')
  const isPassword = (row: string | undefined): boolean => PASSWORD_FIELD.test(row ?? '')
  const rowOf = (ref: string): string | undefined =>
    rows.find((line) => line.includes(`[ref=${ref}]`))
  const anyPassword = (): boolean => rows.some(isPassword)
  // type("text") has one argument, the text: no target.
  const target = action.args.length > 1 ? action.args[0] : undefined
  switch (target?.kind) {
    case 'ref':
      return isPassword(rowOf(target.ref))
    case 'text': {
      const name = target.text.trim().toLowerCase()
      return (
        PASSWORD_WORD.test(name) ||
        rows.some((row) => isPassword(row) && row.toLowerCase().includes(`"${name}"`))
      )
    }
    case 'point':
      return anyPassword()
    default: {
      const active = rows.find((line) => /\[active\]/.test(line) && /\[ref=/.test(line))
      if (active) return isPassword(active)
      const focused = focusRef ? rowOf(focusRef) : undefined
      if (focused) return isPassword(focused)
      return anyPassword()
    }
  }
}

/** The note's words that name a control, for matching it to the page. */
function noteWords(line: string): string[] {
  const note = /\)\s+#\s(.*)$/s.exec(line)?.[1] ?? ''
  return (note.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (w) => w.length > 2 && !NOTE_STOP.has(w)
  )
}

/** The control whose name shares the most note words (two at least, and more than any other). */
function bestByNote(
  words: readonly string[],
  snapshot: string
): { ref: string; score: number } | null {
  let best = ''
  let bestScore = 0
  let tie = false
  for (const row of snapshot.split('\n')) {
    const rowRef = extractRef(row)
    const name = /"([^"]+)"/.exec(row)?.[1]?.toLowerCase()
    if (!rowRef || !name) continue
    const score = words.filter((w) => name.includes(w)).length
    if (score > bestScore) {
      best = rowRef
      bestScore = score
      tie = false
    } else if (score === bestScore && score > 0) tie = true
  }
  return bestScore >= 2 && !tie ? { ref: best, score: bestScore } : null
}

/**
 * The action on the control its note names, when the ref the actor wrote is a named control that
 * shares no word with the note and one other control matches the note well. Null otherwise.
 */
export function noteTarget(line: string, snapshot: string): string | null {
  const call = /^([a-z_]+)\(\s*((?:f\d+)?e\d+)\b/.exec(line)
  if (!call) return null
  const ref = call[2] ?? ''
  const words = noteWords(line)
  if (words.length < 2) return null
  const row = snapshot.split('\n').find((r) => r.includes(`[ref=${ref}]`))
  const name = row ? /"([^"]+)"/.exec(row)?.[1]?.toLowerCase() : undefined
  // A note's word stem in the name agrees with it: "moves" for the "Move" button (26 Nov,
  // crm_from_email run m moved the click to a table cell).
  if (
    !name ||
    words.some((w) => name.includes(w) || (w.length > 3 && name.includes(w.slice(0, 4))))
  )
    return null
  // A name with no word in it (a seat "11C", a size "XL", a date "12") cannot disagree with a note:
  // the rule moved clicks on aisle seat 11C to another control, and a window seat was booked (25 Nov).
  if (!/[a-z]{3,}/.test(name)) return null
  const best = bestByNote(words, snapshot)
  if (!best || best.ref === ref) return null
  // Only to a control the action can use: a click never lands on a cell or text, a type only in a box.
  const target = snapshot.split('\n').find((r) => r.includes(`[ref=${best.ref}]`)) ?? ''
  const role = /^\s*- '?([a-z]+)/.exec(target)?.[1] ?? ''
  const fits =
    call[1] === 'type' || call[1] === 'fill'
      ? /^(textbox|searchbox|combobox|spinbutton)$/.test(role)
      : /^(button|link|checkbox|radio|tab|menuitem|option|combobox|switch|menuitemcheckbox|menuitemradio)$/.test(
          role
        )
  if (!fits) return null
  return line.replace(/\)\s+#\s.*$/s, ')').replace(ref, best.ref)
}

const NOTE_STOP = new Set(
  'the a an to of in on for and or is be by with this that it at as from opens open click clicking go page tab'.split(
    ' '
  )
)

/**
 * A stale ref's fix: the same element number under another frame prefix when exactly one exists
 * (f2e113 after the page reloaded as f3), else the one control whose name shares the most words
 * (two at least, and more than any other) with the actor's note after `#`. Null when unsure.
 */
export function staleRefFix(line: string, snapshot: string): string | null {
  const call = /^([a-z_]+)\(\s*((?:f\d+)?e(\d+))\b/.exec(line)
  if (!call) return null
  const [, , ref, num] = call
  const refs = extractAllRefs(snapshot)
  const bare = line.replace(/\)\s+#\s.*$/s, ')')
  const sameNumber = refs.filter((r) => r !== ref && new RegExp(`^(?:f\\d+)?e${num}$`).test(r))
  if (sameNumber.length === 1) return bare.replace(ref!, sameNumber[0]!)
  const note = /\)\s+#\s(.*)$/s.exec(line)?.[1] ?? ''
  const words = (note.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (w) => w.length > 2 && !NOTE_STOP.has(w)
  )
  if (!words.length) return null
  let best = ''
  let bestScore = 0
  let tie = false
  for (const row of snapshot.split('\n')) {
    const rowRef = extractRef(row)
    const name = /"([^"]+)"/.exec(row)?.[1]?.toLowerCase()
    if (!rowRef || !name) continue
    const score = words.filter((w) => name.includes(w)).length
    if (score > bestScore) {
      best = rowRef
      bestScore = score
      tie = false
    } else if (score === bestScore && score > 0) tie = true
  }
  return bestScore >= 2 && !tie ? bare.replace(ref!, best) : null
}

/** The host of a URL, or '' when it does not parse. */
function hostOf(url: string | undefined): string {
  try {
    return new URL(url ?? '').host
  } catch {
    return ''
  }
}
