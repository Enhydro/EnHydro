/** Cross-platform policy for one tool-using model response. Pure functions, zero IO. */

export const MIN_MAX_TOOL_CALLS = 1
export const MAX_MAX_TOOL_CALLS = 100
export const DEFAULT_MAX_TOOL_CALLS = 25

export const MAX_TOOL_RESULT_CHARS = 24_000
export const MIN_TOOL_RESULT_CHARS = 1_000
export const TOOL_RESULT_CHARS_PER_TOKEN = 4
export const DEFAULT_TOOL_REPLY_RESERVE_TOKENS = 1_024

/** Normalize persisted or caller-supplied limits before a tool loop uses them. */
export function normalizeMaxToolCalls(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_MAX_TOOL_CALLS
  return Math.max(MIN_MAX_TOOL_CALLS, Math.min(MAX_MAX_TOOL_CALLS, Math.round(value)))
}

/** The total allowance left across all rounds in one response. */
export function remainingToolCalls(executed: number, maximum: unknown): number {
  // Infinity is the explicit unbounded allowance (the self-goal loop); normalizeMaxToolCalls
  // would clamp it back to the default and silently re-impose the cap mid-goal.
  if (maximum === Number.POSITIVE_INFINITY) return Number.POSITIVE_INFINITY
  const safeExecuted = Number.isFinite(executed) ? Math.max(0, Math.floor(executed)) : 0
  return Math.max(0, normalizeMaxToolCalls(maximum) - safeExecuted)
}

/** Admit calls in model order without letting a parallel batch exceed the total allowance. */
export function callsWithinToolBudget<T>(
  calls: readonly T[],
  executed: number,
  maximum: unknown
): T[] {
  return calls.slice(0, remainingToolCalls(executed, maximum))
}

const ANSWER_FROM_COMPLETED_RESULTS =
  "Do not call, request, or describe another tool call. Answer the user's request now using only the completed tool results in the conversation. State clearly what was completed and what remains unfinished. Do not present unexecuted commands as a plan for the user to run. Do not output tool-call syntax."

/** Replace tool-use guidance after the call budget is spent so the model must synthesize an answer. */
export function toolLimitFinalAnswerInstruction(maximum: unknown): string {
  const limit = normalizeMaxToolCalls(maximum)
  return `The maximum of ${limit} tool calls has been reached for this response. ${ANSWER_FROM_COMPLETED_RESULTS}`
}

/** A conservative character estimate for the messages and tool schemas sent to a model. */
export function toolPromptChars(messages: readonly unknown[], tools?: readonly unknown[]): number {
  const messageChars = JSON.stringify(messages).length
  const toolChars = tools?.length ? JSON.stringify(tools).length : 0
  return messageChars + toolChars
}

/**
 * The room one tool result has beside the prompt and the reply reserve. An unknown context window
 * keeps the flat cap. The floor leaves enough room for a useful head and a truncation notice.
 */
export function toolResultCharBudget(input: {
  contextLength?: number | null
  promptChars: number
  replyReserveTokens?: number | null
}): number {
  const { contextLength } = input
  if (!contextLength || !Number.isFinite(contextLength) || contextLength <= 0) {
    return MAX_TOOL_RESULT_CHARS
  }
  const promptTokens = Math.ceil(
    Math.max(0, input.promptChars) / TOOL_RESULT_CHARS_PER_TOKEN
  )
  const requestedReserve = input.replyReserveTokens
  const replyReserve =
    requestedReserve && Number.isFinite(requestedReserve) && requestedReserve > 0
      ? requestedReserve
      : DEFAULT_TOOL_REPLY_RESERVE_TOKENS
  const roomChars =
    (contextLength - promptTokens - replyReserve) * TOOL_RESULT_CHARS_PER_TOKEN
  return Math.max(MIN_TOOL_RESULT_CHARS, Math.min(roomChars, MAX_TOOL_RESULT_CHARS))
}

/** Keep the useful head of a result and tell the model exactly what it did not receive. */
export function boundToolResult(
  name: string,
  content: string,
  maxChars = MAX_TOOL_RESULT_CHARS
): string {
  const safeMaximum = Math.max(0, Math.floor(maxChars))
  if (content.length <= safeMaximum) return content
  return `${content.slice(0, safeMaximum)}\n\n[Tool "${name}" result truncated: showing the first ${safeMaximum} of ${content.length} characters.]`
}

/** Use completed tool data when the model returns no final text. */
export function finalResponseFromToolResults(
  modelResponse: string,
  successfulResults: readonly string[]
): string {
  const response = modelResponse.trim()
  if (response) return response
  return successfulResults.map(result => result.trim()).filter(Boolean).join('\n\n')
}

/**
 * Names small models reach for from training when the offered name differs. Keys are normalized
 * (lowercase, letters and digits only). An alias resolves only to a tool offered right now.
 */
const TOOL_NAME_ALIASES: Readonly<Record<string, string>> = {
  search: 'web_search',
  google: 'web_search',
  googlesearch: 'web_search',
  bingsearch: 'web_search',
  duckduckgo: 'web_search',
  internetsearch: 'web_search',
  searchweb: 'web_search',
  searchinternet: 'web_search',
  fetch: 'read_url',
  fetchurl: 'read_url',
  webfetch: 'read_url',
  browse: 'read_url',
  readpage: 'read_url',
  readwebpage: 'read_url',
  fetchpage: 'read_url',
  getpage: 'read_url',
  visit: 'read_url',
  datetime: 'get_datetime',
  currenttime: 'get_datetime',
  currentdatetime: 'get_datetime',
  getcurrenttime: 'get_datetime',
  getdate: 'get_datetime',
  gettime: 'get_datetime',
  calc: 'calculator',
  calculate: 'calculator',
  math: 'calculator',
}

function normalizedToolName(name: string): string {
  const unqualified = name.split(/[.:/]/).pop() ?? name
  return unqualified.toLowerCase().replace(/[^a-z0-9]/g, '')
}

/**
 * Map a tool name the model emitted to the offered tool it meant: an exact name, the same name
 * with a namespace or different casing/punctuation (`functions.web_search`, `webSearch`), or a
 * common alias (`search`, `fetch`). Anything else is returned unchanged.
 */
export function resolveToolName(name: string, offered: readonly string[]): string {
  if (offered.includes(name)) return name
  const wanted = normalizedToolName(name)
  const sameName = offered.find((tool) => normalizedToolName(tool) === wanted)
  if (sameName) return sameName
  const alias = TOOL_NAME_ALIASES[wanted]
  return alias && offered.includes(alias) ? alias : name
}

/** A recoverable result for a call to a tool that does not exist: name the real ones. */
export function unknownToolMessage(name: string, available: readonly string[]): string {
  const choices = available.length
    ? `Available tools: ${available.join(', ')}. Call one of these by its exact name, or answer the user with what you already have.`
    : 'Answer the user with what you already have.'
  return `Error: there is no tool named "${name}". ${choices}`
}

/** A recoverable result for a tool that threw: the model may correct itself but never claim success. */
export function toolFailureMessage(name: string, error: string): string {
  return `Error: ${name} failed: ${error}. Check the arguments and make a different call, or tell the user it failed. Do not claim it succeeded and do not repeat the same call.`
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`).join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

/** Identity of a call for repeat detection: same tool, same arguments in any key order. */
export function toolCallKey(name: string, args: unknown): string {
  return `${name}\u0000${stableJson(args ?? {})}`
}

/** What happened to one call in the current response. `repeated` means it was not run. */
export type ToolCallOutcome = 'completed' | 'failed' | 'pending' | 'repeated'

export interface ToolCallRecord {
  key: string
  outcome: ToolCallOutcome
}

export type RepeatedToolCallDecision =
  | { action: 'run' }
  | { action: 'skip'; note: string }
  | { action: 'stop' }

/**
 * Decide whether to run a call identical to the one just before it. A call that already returned
 * a result is not run again; a failed call may be retried once (a transient error can clear); a
 * model that keeps repeating after two warnings is stopped and must answer.
 */
export function repeatedToolCallDecision(
  previous: readonly ToolCallRecord[],
  name: string,
  key: string
): RepeatedToolCallDecision {
  const streak: ToolCallRecord[] = []
  for (let index = previous.length - 1; index >= 0 && previous[index]!.key === key; index--) {
    streak.push(previous[index]!)
  }
  if (!streak.length) {
    // Also catch A -> B -> A -> B alternating loops across the last 4 calls.
    if (
      previous.length >= 3 &&
      previous[previous.length - 2]!.key === key &&
      previous[previous.length - 3]!.key === previous[previous.length - 1]!.key &&
      previous[previous.length - 2]!.key !== previous[previous.length - 1]!.key
    ) {
      const priorMatch = previous[previous.length - 2]!
      if (priorMatch.outcome === 'repeated') {
        const repeatedRecent = previous.slice(-6).filter((r) => r.outcome === 'repeated').length
        if (repeatedRecent >= 2) return { action: 'stop' }
        return {
          action: 'skip',
          note: `You are alternating between ${name} and another tool with the same arguments again, after already being told. Change the arguments or the approach now, or answer the user with what you have.`
        }
      }
      return {
        action: 'skip',
        note: `You are alternating between ${name} and another tool with the exact same arguments. Break the loop: change arguments, use a different approach, or answer the user with what you have.`
      }
    }
    return { action: 'run' }
  }
  const repeatedCount = streak.filter((record) => record.outcome === 'repeated').length
  if (repeatedCount >= 2) return { action: 'stop' }
  if (repeatedCount === 1) {
    return {
      action: 'skip',
      note: `You already repeated ${name} with these exact arguments, and it was not run again. This exact call is exhausted: change the arguments or use a different tool, or answer the user with what you have.`
    }
  }
  if (streak.every((record) => record.outcome === 'failed')) {
    if (streak.length < 2) return { action: 'run' }
    return {
      action: 'skip',
      note: `You called ${name} with these exact arguments ${streak.length} times and it failed the same way each time. Repeating it will not work. Read the error above, then change the arguments, use a different tool, or answer the user with what you have.`,
    }
  }
  return {
    action: 'skip',
    note: `You already called ${name} with these exact arguments and its result is above. Do not call it again. Use that result, change the arguments or tool, or answer the user now.`,
  }
}

/** The forced final answer after a model kept repeating one call. */
export function repeatedToolCallFinalAnswerInstruction(name: string): string {
  return `You kept repeating the same ${name} call, so tool use has ended for this response. ${ANSWER_FROM_COMPLETED_RESULTS}`
}

/** Once the prompt reaches this share of its budget, older tool results are elided. */
export const TOOL_RESULT_ELISION_RATIO = 0.6
/** The most recent tool results always stay verbatim. */
export const TOOL_RESULTS_KEPT_VERBATIM = 2
/** Results shorter than this cost little and are kept verbatim. */
export const MIN_ELIDED_TOOL_RESULT_CHARS = 1_000

export interface ToolLoopMessage {
  role: string
  content?: unknown
  tool_call_id?: string
  tool_calls?: readonly { id?: string; function?: { name?: string } }[]
}

const ELIDED_TOOL_RESULT = /^\[[^\]]* result elided to save context:/

/**
 * Cheap, rule-based context management inside one response: once the prompt passes the soft
 * threshold, replace every bulky tool result except the most recent ones with a short stub that
 * says how to get it again. All eligible results are elided in one pass, so the prompt prefix
 * changes once per threshold crossing rather than every round (engines reuse a cached prefix).
 */
export function elideStaleToolResults<T extends ToolLoopMessage>(
  messages: readonly T[],
  maxPromptChars: number
): { messages: T[]; elided: number } {
  const unchanged = { messages: [...messages], elided: 0 }
  if (toolPromptChars(messages) < maxPromptChars * TOOL_RESULT_ELISION_RATIO) return unchanged
  const toolIndexes = messages.flatMap((message, index) => (message.role === 'tool' ? [index] : []))
  const stale = new Set(toolIndexes.slice(0, -TOOL_RESULTS_KEPT_VERBATIM))
  if (!stale.size) return unchanged
  const callNames = new Map<string, string>()
  for (const message of messages) {
    for (const call of message.tool_calls ?? []) {
      if (call.id && call.function?.name) callNames.set(call.id, call.function.name)
    }
  }
  let elided = 0
  const next = messages.map((message, index) => {
    const content = message.content
    if (
      !stale.has(index) ||
      typeof content !== 'string' ||
      content.length < MIN_ELIDED_TOOL_RESULT_CHARS ||
      ELIDED_TOOL_RESULT.test(content)
    ) {
      return message
    }
    const name = (message.tool_call_id && callNames.get(message.tool_call_id)) || 'tool'
    elided += 1
    return {
      ...message,
      content: `[${name} result elided to save context: ${content.length} characters. Call ${name} again if you still need it.]`,
    }
  })
  return { messages: next, elided }
}

// --- Tool arguments: parse, check against the tool's schema, one repair, then stop ---------

/** The part of JSON Schema that tool parameters use. Anything else in a schema is accepted as is. */
interface ArgumentSchema {
  type?: string | readonly string[]
  properties?: Readonly<Record<string, ArgumentSchema>>
  required?: readonly string[]
  items?: ArgumentSchema
  enum?: readonly unknown[]
  minLength?: number
  maxLength?: number
  minimum?: number
  maximum?: number
}

/** One thing wrong with a call's arguments, named by its field path (`query`, `items[0].id`). */
export interface ToolArgumentProblem {
  field: string
  problem: 'missing' | 'wrong_type'
  expected?: string
  received?: string
}

/** How deep nested objects and arrays are checked. Deeper values pass unchecked. */
const MAX_ARGUMENT_DEPTH = 6

function unquotedKeysQuoted(json: string): string {
  return json.replace(/([{,]\s*)([a-zA-Z_]\w*)(\s*):/g, '$1"$2"$3:')
}

function repairLenientJson(raw: string): string {
  // Normalize smart quotes and strip trailing commas before closing brackets/braces.
  const normalized = raw
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/,(?=\s*[}\]])/g, '')
  let repaired = unquotedKeysQuoted(normalized).trim()
  // Close unclosed braces/brackets when small models truncate at EOS.
  const stack: string[] = []
  let inString = false
  let escaped = false
  for (let i = 0; i < repaired.length; i++) {
    const ch = repaired[i]!
    if (inString) {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === '"') {
        inString = false
      }
      continue
    }
    if (ch === '"') inString = true
    else if (ch === '{') stack.push('}')
    else if (ch === '[') stack.push(']')
    else if ((ch === '}' || ch === ']') && stack[stack.length - 1] === ch) stack.pop()
  }
  if (inString) repaired += '"'
  while (stack.length > 0) repaired += stack.pop()
  return repaired
}

/**
 * Parse JSON the way small models write it: strict first, then lenient repair (unquoted keys,
 * trailing commas, curly quotes, truncated closing braces).
 */
export function parseLenientJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return JSON.parse(repairLenientJson(text))
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

/**
 * A call's arguments as an object. Empty input is no arguments. Text that is not a JSON object is
 * reported in `error` (never silently turned into `{}`), so the loop can ask the model to repair it.
 */
export function parseToolArguments(raw: unknown): {
  args: Record<string, unknown>
  error?: string
} {
  if (raw === undefined || raw === null) return { args: {} }
  if (isPlainObject(raw)) return { args: raw }
  if (typeof raw !== 'string') return { args: {}, error: 'the arguments are not a JSON object' }
  const text = raw.trim()
  if (!text) return { args: {} }
  let parsed: unknown
  try {
    parsed = parseLenientJson(text)
  } catch {
    return { args: {}, error: 'the arguments are not valid JSON' }
  }
  return isPlainObject(parsed)
    ? { args: parsed }
    : { args: {}, error: 'the arguments are not a JSON object' }
}

function typeName(value: unknown): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'number' && Number.isInteger(value)) return 'integer'
  return typeof value
}

/** The value as `type`, converting only where the meaning is unambiguous ("5" → 5, 5 → "5"). */
function asType(value: unknown, type: string): { ok: true; value: unknown } | { ok: false } {
  switch (type) {
    case 'string':
      if (typeof value === 'string') return { ok: true, value }
      if (typeof value === 'number' || typeof value === 'boolean')
        return { ok: true, value: String(value) }
      return { ok: false }
    case 'number':
    case 'integer': {
      const number =
        typeof value === 'number'
          ? value
          : typeof value === 'string' && value.trim() !== ''
            ? Number(value.trim())
            : Number.NaN
      if (!Number.isFinite(number)) return { ok: false }
      if (type === 'integer' && !Number.isInteger(number)) return { ok: false }
      return { ok: true, value: number }
    }
    case 'boolean':
      if (typeof value === 'boolean') return { ok: true, value }
      if (typeof value === 'string' && /^(true|false)$/i.test(value.trim()))
        return { ok: true, value: value.trim().toLowerCase() === 'true' }
      return { ok: false }
    case 'array':
    case 'object': {
      if (type === 'array' ? Array.isArray(value) : isPlainObject(value)) return { ok: true, value }
      if (typeof value === 'string' && /^\s*[[{]/.test(value)) {
        try {
          const parsed = parseLenientJson(value)
          if (type === 'array' ? Array.isArray(parsed) : isPlainObject(parsed))
            return { ok: true, value: parsed }
        } catch {
          /* not JSON: falls through to a wrong type, or a one-item array below */
        }
      }
      // A lone value where a list is expected is a list of one ("tags": "work"). Its items are
      // still checked against the list's item schema.
      if (type === 'array' && value !== null && value !== undefined)
        return { ok: true, value: [value] }
      return { ok: false }
    }
    case 'null':
      return value === null ? { ok: true, value } : { ok: false }
    default:
      return { ok: true, value }
  }
}

function checkValue(
  value: unknown,
  schema: ArgumentSchema | undefined,
  field: string,
  problems: ToolArgumentProblem[],
  depth: number
): unknown {
  if (!schema || typeof schema !== 'object' || depth > MAX_ARGUMENT_DEPTH) return value
  const types = schema.type === undefined ? [] : [schema.type].flat()
  let current = value
  if (types.length) {
    const match = types
      .map((type) => asType(value, type))
      .find((result): result is { ok: true; value: unknown } => result.ok)
    if (!match) {
      problems.push({
        field,
        problem: 'wrong_type',
        expected: types.join(' or '),
        received: typeName(value),
      })
      return value
    }
    current = match.value
  }
  if (Array.isArray(schema.enum) && !schema.enum.includes(current)) {
    problems.push({
      field,
      problem: 'wrong_type',
      expected: `one of: ${schema.enum.map((v) => JSON.stringify(v)).join(', ')}`,
      received: JSON.stringify(current),
    })
    return current
  }
  if (typeof current === 'string') {
    if (typeof schema.minLength === 'number' && current.length < schema.minLength) {
      problems.push({
        field,
        problem: 'wrong_type',
        expected: `string of length >= ${schema.minLength}`,
        received: `length ${current.length}`,
      })
      return current
    }
    if (typeof schema.maxLength === 'number' && current.length > schema.maxLength) {
      problems.push({
        field,
        problem: 'wrong_type',
        expected: `string of length <= ${schema.maxLength}`,
        received: `length ${current.length}`,
      })
      return current
    }
  }
  if (typeof current === 'number') {
    if (typeof schema.minimum === 'number' && current < schema.minimum) {
      problems.push({
        field,
        problem: 'wrong_type',
        expected: `number >= ${schema.minimum}`,
        received: String(current),
      })
      return current
    }
    if (typeof schema.maximum === 'number' && current > schema.maximum) {
      problems.push({
        field,
        problem: 'wrong_type',
        expected: `number <= ${schema.maximum}`,
        received: String(current),
      })
      return current
    }
  }
  if (Array.isArray(current) && schema.items) {
    return current.map((item, index) =>
      checkValue(item, schema.items, `${field}[${index}]`, problems, depth + 1)
    )
  }
  if (isPlainObject(current) && (schema.properties || schema.required)) {
    return checkObject(current, schema, field, problems, depth + 1)
  }
  return current
}

function checkObject(
  args: Record<string, unknown>,
  schema: ArgumentSchema,
  prefix: string,
  problems: ToolArgumentProblem[],
  depth: number
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...args }
  const path = (key: string): string => (prefix ? `${prefix}.${key}` : key)
  for (const key of schema.required ?? []) {
    if (args[key] === undefined || args[key] === null)
      problems.push({ field: path(key), problem: 'missing' })
  }
  for (const [key, property] of Object.entries(schema.properties ?? {})) {
    // An optional field left empty is not a problem; the tool applies its default.
    if (args[key] === undefined || args[key] === null) continue
    out[key] = checkValue(args[key], property, path(key), problems, depth)
  }
  return out
}

/** The parameters schema of the offered tool with this name (OpenAI `function` shape or bare). */
export function toolParametersSchema(tools: readonly unknown[], name: string): unknown {
  for (const tool of tools) {
    if (!isPlainObject(tool)) continue
    const fn = isPlainObject(tool.function) ? tool.function : tool
    if (fn.name === name) return fn.parameters ?? fn.inputSchema ?? fn.input_schema
  }
  return undefined
}

/**
 * Check arguments against a tool's parameters schema: required fields present, values of the
 * declared type. Unambiguous conversions are applied in `args` ("5" for a number, a lone value for
 * a list). Fields the schema does not describe pass through untouched.
 */
export function checkToolArguments(
  schema: unknown,
  args: Record<string, unknown>
): { args: Record<string, unknown>; problems: ToolArgumentProblem[] } {
  const problems: ToolArgumentProblem[] = []
  if (!isPlainObject(schema)) return { args, problems }
  const checked = checkObject(args, schema as ArgumentSchema, '', problems, 0)
  return { args: checked, problems }
}

function describeProblem(problem: ToolArgumentProblem): string {
  return problem.problem === 'missing'
    ? `"${problem.field}" is required but missing`
    : `"${problem.field}" must be ${problem.expected}, not ${problem.received}`
}

function describeParameters(schema: unknown): string {
  if (!isPlainObject(schema) || !isPlainObject(schema.properties)) return ''
  const required = new Set(Array.isArray(schema.required) ? (schema.required as string[]) : [])
  const fields = Object.entries(schema.properties as Record<string, ArgumentSchema>).map(
    ([key, property]) => {
      const type =
        property && property.type !== undefined ? [property.type].flat().join(' or ') : 'any'
      return `${key} (${type}${required.has(key) ? ', required' : ''})`
    }
  )
  return fields.length ? ` Its arguments: ${fields.join(', ')}.` : ''
}

/** Repair turns allowed per tool in one response before tool use ends. */
export const TOOL_ARGUMENT_REPAIRS = 1

export type ToolArgumentsDecision =
  | { action: 'run'; args: Record<string, unknown> }
  | { action: 'repair'; message: string; problems: ToolArgumentProblem[] }
  | {
      action: 'stop'
      message: string
      instruction: string
      problems: ToolArgumentProblem[]
    }

/**
 * Decide what to do with one call's arguments before it runs. Valid (or safely converted) arguments
 * run. The first invalid call to a tool in a response is not run: the model gets one repair turn
 * naming the bad field. A further invalid call to that tool ends tool use with a forced answer that
 * says the step could not be done. `invalidSoFar` is how many invalid calls to this tool the
 * response already had. A tool with no schema offered runs unchecked.
 */
export function toolArgumentsDecision(input: {
  name: string
  args: Record<string, unknown>
  parseError?: string
  tools: readonly unknown[]
  invalidSoFar: number
}): ToolArgumentsDecision {
  const schema = toolParametersSchema(input.tools, input.name)
  const checked = checkToolArguments(schema, input.args)
  const problems: ToolArgumentProblem[] = input.parseError
    ? [
        {
          field: '(arguments)',
          problem: 'wrong_type',
          expected: 'a JSON object',
          received: input.parseError,
        },
      ]
    : checked.problems
  if (!problems.length) return { action: 'run', args: checked.args }
  const what = input.parseError ? input.parseError : problems.map(describeProblem).join('; ')
  if (input.invalidSoFar < TOOL_ARGUMENT_REPAIRS) {
    return {
      action: 'repair',
      problems,
      message: `Error: ${input.name} was not run because its arguments are invalid: ${what}.${describeParameters(schema)} Call ${input.name} once more with corrected arguments as a JSON object, or answer the user with what you have.`,
    }
  }
  return {
    action: 'stop',
    problems,
    message: `Not run: ${input.name} arguments were invalid again (${what}).`,
    instruction: `The ${input.name} tool was called with invalid arguments twice (${what}), so tool use has ended for this response. Tell the user plainly that this step could not be completed. ${ANSWER_FROM_COMPLETED_RESULTS}`,
  }
}
