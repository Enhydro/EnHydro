/**
 * Parsers for the three models' replies (OGAD docs/ACTION_VOCABULARY.md and
 * docs/MODEL_CONTRACT.md): the actor's one-line action, the evaluator's verdict, and the
 * planner's plan lines. Every parser returns a result instead of throwing, so the loop can tell
 * the model what was wrong.
 */
import type { AgentPlanStep } from './agent-contract'

/**
 * A model's reply as the parsers read it. The models are trained with a `<think>` prefix, so the
 * tags are removed. The actor and the evaluator answer in one line: their first non-empty line.
 * The planner's lines are all kept.
 */
export function agentReplyText(reply: string, role: 'planner' | 'actor' | 'evaluator'): string {
  const text = reply.replace(/<\/?think>/g, '')
  if (role === 'planner') return text.trim()
  return (
    text
      .split('\n')
      .map((line) => line.trim())
      .find(Boolean) ?? ''
  )
}

export type AgentTarget =
  | { readonly kind: 'ref'; readonly ref: string }
  /** A 0–1000 grid point on each axis. */
  | { readonly kind: 'point'; readonly x: number; readonly y: number }
  /** Visible text the harness resolves to an element. */
  | { readonly kind: 'text'; readonly text: string }

export type AgentValue =
  | AgentTarget
  | { readonly kind: 'string'; readonly value: string }
  | { readonly kind: 'int'; readonly value: number }
  | { readonly kind: 'key'; readonly value: string }

export interface AgentAction {
  readonly name: string
  readonly args: readonly AgentValue[]
  /** The model's line, trimmed: what PAST shows. */
  readonly line: string
}

export type Parsed<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: string }

/** t = target (ref, point, or text), str = string, int = integer, key = key name or string. */
type ArgKind = 't' | 'str' | 'int' | 'key'

const T: ArgKind[] = ['t']
const NONE: ArgKind[] = []
const STR: ArgKind[] = ['str']
const WAIT_T: ArgKind[][] = [['t'], ['t', 'int']]
const WAIT_STR: ArgKind[][] = [['str'], ['str', 'int']]

/** Every call in the vocabulary, with its argument forms (first match wins). */
const SIGNATURES: Readonly<Record<string, readonly ArgKind[][]>> = {
  move: [T],
  click: [T],
  dblclick: [T],
  tripleclick: [T],
  rightclick: [T],
  middleclick: [T],
  mousedown: [T],
  mouseup: [T],
  drag: [['t', 't']],
  scroll: [['t', 'int', 'int']],
  scroll_down: [NONE],
  scroll_up: [NONE],
  type: [STR, ['t', 'str']],
  press: [['key']],
  keydown: [['key']],
  keyup: [['key']],
  focus: [T],
  clear: [T],
  select: [['t', 'str']],
  check: [T],
  uncheck: [T],
  set: [['t', 'str']],
  scroll_to: [T],
  upload: [['t', 'str']],
  goto: [STR],
  back: [NONE],
  forward: [NONE],
  reload: [NONE],
  new_tab: [NONE, STR],
  switch_tab: [['int']],
  close_tab: [NONE],
  frame: [T],
  frame_top: [NONE],
  dialog: [STR, ['str', 'str']],
  open_app: [STR],
  focus_app: [STR],
  close_app: [STR],
  minimize: [NONE],
  maximize: [NONE],
  restore: [NONE],
  switch_window: [STR],
  move_window: [['int', 'int']],
  resize_window: [['int', 'int']],
  copy: [NONE],
  cut: [NONE],
  paste: [NONE],
  set_clipboard: [STR],
  wait: [['int']],
  wait_appears: WAIT_T,
  wait_gone: WAIT_T,
  wait_text: WAIT_STR,
  wait_url: WAIT_STR,
  wait_enabled: WAIT_T,
  wait_idle: [NONE, ['int']],
  wait_window: WAIT_STR,
  wait_file: WAIT_STR,
  wait_sound: WAIT_STR,
  read: [T],
  read_table: [T],
  exists: [T]
}

const REF = /^(?:f\d+)?e\d+$/
const KEY = /^[a-z][a-z0-9]*(?:\+[a-z0-9]+)*$/i

type Token =
  | { kind: 'string'; value: string }
  | { kind: 'point'; x: number; y: number }
  | { kind: 'bare'; value: string }

/** Split `a,"b, c",@1,2` into tokens. Strings use JSON escapes. */
function tokenize(body: string): Parsed<Token[]> {
  const tokens: Token[] = []
  let at = 0
  const fail = (error: string): Parsed<Token[]> => ({ ok: false, error })
  while (at < body.length) {
    if (body[at] === '"') {
      let end = at + 1
      while (end < body.length && body[end] !== '"') end += body[end] === '\\' ? 2 : 1
      if (end >= body.length) return fail('a string is not closed')
      try {
        tokens.push({ kind: 'string', value: JSON.parse(body.slice(at, end + 1)) as string })
      } catch {
        return fail('a string has a bad escape')
      }
      at = end + 1
    } else {
      const point = /^@(\d+),(\d+)/.exec(body.slice(at))
      if (point) {
        tokens.push({ kind: 'point', x: Number(point[1]), y: Number(point[2]) })
        at += point[0].length
      } else {
        const end = body.indexOf(',', at)
        const value = body.slice(at, end < 0 ? body.length : end).trim()
        if (!value) return fail('an argument is empty')
        tokens.push({ kind: 'bare', value })
        at = end < 0 ? body.length : end
      }
    }
    while (at < body.length && body[at] === ' ') at += 1
    if (at < body.length) {
      if (body[at] !== ',') return fail('arguments must be separated by commas')
      at += 1
      while (at < body.length && body[at] === ' ') at += 1
      if (at >= body.length) return fail('an argument is empty')
    }
  }
  return { ok: true, value: tokens }
}

function asKind(token: Token, kind: ArgKind): AgentValue | null {
  switch (kind) {
    case 't':
      if (token.kind === 'string') return { kind: 'text', text: token.value }
      if (token.kind === 'point') return token
      return REF.test(token.value) ? { kind: 'ref', ref: token.value } : null
    case 'str':
      return token.kind === 'string' ? { kind: 'string', value: token.value } : null
    case 'int':
      return token.kind === 'bare' && /^-?\d+$/.test(token.value)
        ? { kind: 'int', value: Number(token.value) }
        : null
    case 'key':
      if (token.kind === 'string') return { kind: 'key', value: token.value }
      return token.kind === 'bare' && KEY.test(token.value) ? { kind: 'key', value: token.value } : null
  }
}

/** The `[ref=…]` names in a snapshot. YAML-quoted lines (`- 'checkbox "a: b" [ref=e1]'`) too. */
export function snapshotRefs(snapshot: string): Set<string> {
  const refs = new Set<string>()
  let pos = 0
  while (true) {
    const start = snapshot.indexOf('[ref=', pos)
    if (start < 0) break
    const valStart = start + 5
    const end = snapshot.indexOf(']', valStart)
    if (end < 0) break
    if (end > valStart) {
      refs.add(snapshot.slice(valStart, end))
      pos = end + 1
    } else {
      pos = valStart
    }
  }
  return refs
}

/**
 * The actor's reply as one action. With a snapshot, a ref that is not in it is rejected
 * (`stale_ref e42`), as ACTION_VOCABULARY.md requires.
 */
export function parseAgentAction(reply: string, snapshot?: string): Parsed<AgentAction> {
  const line = reply.trim()
  if (!line) return { ok: false, error: 'empty reply' }
  if (line.includes('\n')) return { ok: false, error: 'more than one line' }
  const parsed = parseActionLine(line, snapshot)
  if (parsed.ok) return parsed
  // A trained actor may add its reason on the same line: `click(e42) # opens the cart`. The reason is
  // dropped: the comment starts at the first `) # `, or the last one when a quoted argument holds one.
  // When the bare action is well formed but wrong (a stale ref), its error is the one the model must see.
  let reason = parsed
  for (const bare of [line.replace(/\)\s+#\s.*$/s, ')'), line.replace(/^(.*\))\s+#\s.*$/s, '$1')]) {
    if (bare === line) continue
    const stripped = parseActionLine(bare, snapshot)
    if (stripped.ok) return stripped
    if (reason === parsed) reason = stripped
  }
  return reason
}

function parseActionLine(line: string, snapshot?: string): Parsed<AgentAction> {
  const call = /^([a-z_]+)\((.*)\)$/s.exec(line)
  if (!call) return { ok: false, error: 'not an action' }
  const name = call[1] ?? ''
  const forms = SIGNATURES[name]
  if (!forms) return { ok: false, error: `unknown action ${name}` }
  const tokens = tokenize(call[2] ?? '')
  if (!tokens.ok) return tokens
  const args = forms
    .filter((form) => form.length === tokens.value.length)
    .map((form) => form.map((kind, index) => asKind(tokens.value[index] as Token, kind)))
    .find((values): values is AgentValue[] => values.every(Boolean))
  if (!args) return { ok: false, error: `wrong arguments for ${name}` }
  for (const arg of args) {
    if (arg.kind === 'point' && (arg.x > 1000 || arg.y > 1000)) {
      return { ok: false, error: 'a point is outside the 0-1000 grid' }
    }
  }
  if (snapshot !== undefined) {
    const refs = snapshotRefs(snapshot)
    const stale = args.find((arg) => arg.kind === 'ref' && !refs.has(arg.ref))
    if (stale?.kind === 'ref') return { ok: false, error: `stale_ref ${stale.ref}` }
  }
  return { ok: true, value: { name, args, line } }
}

export type AgentVerdict =
  /** On track; plan step `step` (1-based) is the current step. */
  | { readonly kind: 'continue'; readonly step: number }
  | { readonly kind: 'success' | 'fail' | 'replan' | 'takeover'; readonly text: string }

/** The evaluator's one-line verdict. `planLength` bounds `continue(n)`. */
export function parseAgentVerdict(reply: string, planLength: number): Parsed<AgentVerdict> {
  const strict = parseVerdictLine(reply.trim(), planLength)
  if (strict.ok) return strict
  // A general model can put a sentence before the verdict ("The show is X. success(\"X\")"): take
  // the verdict that ends the reply. The fine-tuned models reply with the verdict alone.
  const tail = /(continue\(\d+\)|(?:success|fail|replan|takeover)\("(?:[^"\\]|\\.)*"\))\s*$/s.exec(reply.trim())
  return tail?.[1] ? parseVerdictLine(tail[1], planLength) : strict
}

function parseVerdictLine(reply: string, planLength: number): Parsed<AgentVerdict> {
  const line = reply.trim()
  if (line.includes('\n')) return { ok: false, error: 'more than one line' }
  const step = /^continue\((\d+)\)$/.exec(line)
  if (step) {
    const n = Number(step[1])
    return n >= 1 && n <= planLength
      ? { ok: true, value: { kind: 'continue', step: n } }
      : { ok: false, error: `the plan has no step ${n}` }
  }
  const said = /^(success|fail|replan|takeover)\(("(?:[^"\\]|\\.)*")\)$/s.exec(line)
  if (!said) return { ok: false, error: 'not a verdict' }
  try {
    return {
      ok: true,
      value: {
        kind: said[1] as 'success' | 'fail' | 'replan' | 'takeover',
        text: JSON.parse(said[2] ?? '""') as string
      }
    }
  } catch {
    return { ok: false, error: 'a string has a bad escape' }
  }
}

const MAX_PLAN_STEPS = 40

/** The planner's `N title | check: condition` lines. Numbering starts at `firstNumber`. */
export function parseAgentPlan(reply: string, firstNumber = 1): Parsed<AgentPlanStep[]> {
  // Read like the harness the models were validated in (scripts/action-data/e2e/run-benchmark.mjs
  // parsePlan): numbered lines are steps, other lines are skipped, and a step may have an empty or no
  // check (the evaluator then judges it from the page alone).
  const steps: AgentPlanStep[] = []
  for (const raw of reply.split('\n')) {
    const trimmed = raw.trim()
    const head = /^(\d+)\s+/.exec(trimmed)
    if (!head || Number(head[1]) < firstNumber) continue
    const rest = trimmed.slice(head[0].length)
    const checkMatch = /\|\s*check:/.exec(rest)
    const title = (checkMatch ? rest.slice(0, checkMatch.index) : rest).trim()
    if (!title) continue
    const check = checkMatch
      ? rest
          .slice(checkMatch.index + checkMatch[0].length)
          .trim()
          .replace(/^\.$/, '')
      : ''
    steps.push({ title, check })
  }
  if (!steps.length) return { ok: false, error: 'the plan has no steps' }
  if (steps.length > MAX_PLAN_STEPS) return { ok: false, error: 'the plan has more than 40 steps' }
  return { ok: true, value: steps }
}
