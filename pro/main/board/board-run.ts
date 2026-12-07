/**
 * The board's run loop: who speaks next, and when the run stops. It has no approval path on
 * purpose, so nothing an agent writes can approve an action.
 */
import {
  boardOutputTokens,
  type BoardAgent,
  type BoardAuthorKind,
  type BoardMessage,
  type NewBoardMessage,
  type PendingApproval,
  type RunLimits,
  type RunOutcome
} from '../../shared/board'
import { FailedTurns } from './board-failed-turns'

export type RecordKind = Extract<BoardAuthorKind, 'tool' | 'skill'>
export type RecordUsage = Pick<NewBoardMessage, 'tokens' | 'estimatedTokens'>
export type RecordBoardEvent = (text: string, kind?: RecordKind, usage?: RecordUsage) => void

export interface AgentReply {
  text: string
  tokens: number | null
  model?: string
  estimatedTokens?: boolean
  /** A rejected response still counts toward output usage. */
  rejection?: string
  /** The turn stopped at a call that waits for the user. */
  pending?: PendingApproval
}

export interface BoardPorts {
  /** The id of the agent best placed to speak next, or null to keep turn order. */
  chooseSpeaker?(request: {
    candidates: readonly BoardAgent[]
    history: readonly BoardMessage[]
    signal: AbortSignal
  }): Promise<string | null>
  append(message: NewBoardMessage): BoardMessage
  generate(request: {
    agent: BoardAgent
    history: readonly BoardMessage[]
    signal: AbortSignal
    maxOutputTokens?: number
    retry?: boolean
    /** Puts a tool call, or the skill picked, on the board as it happens. */
    record: RecordBoardEvent
  }): Promise<AgentReply>
  /** Read before every turn, so the user can pause an agent mid-run. */
  isAgentPaused(agentId: string): boolean
  /** The board as saved now, so posts made while the loop runs are seen. */
  listMessages?(): readonly BoardMessage[]
  /** Holds an attempt until the model is free. The reply timeout starts once it is. */
  admit?<T>(attempt: () => Promise<T>, signal: AbortSignal): Promise<T>
}

export interface BoardRunRequest {
  runId: string
  agents: readonly BoardAgent[]
  /** Everything already on the board for this run, oldest first. */
  history: readonly BoardMessage[]
  limits: RunLimits
  ports: BoardPorts
  /** Aborted when the user presses stop. */
  signal: AbortSignal
  replyTimeoutMs: number
}

const AGENT_NAME = /^[\w-]+$/
const MENTION = /@([\w-]+)/g
const ATTEMPTS_PER_TURN = 2
const MAX_TURN_OUTPUT_TOKENS = 1_024
const MODERATOR_COMPLETION = /(?:^|\n)BOARD_COMPLETE\s*$/

/** The local backend rejected this load before generation started. */
export class BoardModelUnavailableError extends Error {}

export function assertValidAgents(agents: readonly BoardAgent[], limits: RunLimits): void {
  if (agents.length === 0) throw new Error('A board run needs at least one agent.')
  if (agents.length > limits.maxAgents) {
    throw new Error(`A board run takes at most ${limits.maxAgents} agents.`)
  }
  if (agents.some((agent) => !AGENT_NAME.test(agent.name))) {
    throw new Error('Agent names may use only letters, digits, "-" and "_".')
  }
  if (new Set(agents.map((agent) => agent.name.toLowerCase())).size !== agents.length) {
    throw new Error('Agent names must be unique.')
  }
  if (agents.filter((agent) => agent.moderator).length > 1) {
    throw new Error('A board run can have only one moderator.')
  }
}

/** Ids of the agents @mentioned in `text`, in the order they are first mentioned. */
export function mentionedAgentIds(text: string, agents: readonly BoardAgent[]): string[] {
  const byName = new Map(agents.map((agent) => [agent.name.toLowerCase(), agent.id]))
  const names = [...text.matchAll(MENTION)].flatMap((match) => match[1] ?? [])
  const ids = names.flatMap((name) => byName.get(name.toLowerCase()) ?? [])
  return [...new Set(ids)]
}

/** Mentions are pending until the recipient has had a turn that saw the post. */
function pendingMentions(history: readonly BoardMessage[]): { user: string[]; agent: string[] } {
  const position = new Map(history.map((message, index) => [message.id, index]))
  const lastSeen = new Map<string, number>()
  for (const turn of history) {
    if (!turn.agentId || turn.replyTo === null) continue
    const seen = position.get(turn.replyTo) ?? -1
    lastSeen.set(turn.agentId, Math.max(seen, lastSeen.get(turn.agentId) ?? -1))
  }
  const user = new Set<string>()
  const agent = new Set<string>()
  const latestUser = lastUserIndex(history)
  for (const [index, message] of history.entries()) {
    const pending =
      message.authorKind === 'user'
        ? user
        : message.authorKind === 'agent' && index > latestUser
          ? agent
          : null
    if (!pending) continue
    for (const id of message.mentions) {
      if (id !== message.agentId && (lastSeen.get(id) ?? -1) < index) pending.add(id)
    }
  }
  return { user: [...user], agent: [...agent] }
}

function speakerWithMention(
  candidates: readonly BoardAgent[],
  mentions: readonly string[]
): BoardAgent | undefined {
  for (const id of mentions) {
    const agent = candidates.find((candidate) => candidate.id === id)
    if (agent) return agent
  }
  return undefined
}

/**
 * Who may take the next turn, with the one plain turn order would give it first. Human requests go
 * first. The turn is open to those yet to speak, and once all have, to everyone close behind except
 * the last speaker; an agent handoff to one of them settles it.
 */
function speakerOptions(
  agents: readonly BoardAgent[],
  history: readonly BoardMessage[],
  isPaused: (agentId: string) => boolean
): BoardAgent[] {
  const ready = agents.filter((agent) => !isPaused(agent.id))
  if (!ready.length) return []
  const pending = pendingMentions(history)
  const askedFor = speakerWithMention(ready, pending.user)
  if (askedFor) return [askedFor]

  const lastAgentId = history.findLast((message) => message.agentId !== null)?.agentId
  const moderator = ready.find((agent) => agent.moderator)
  if (lastAgentId === undefined && moderator) return [moderator]

  const turns = new Map<string, number>()
  for (const message of history.slice(lastUserIndex(history) + 1)) {
    if (message.agentId && (message.authorKind === 'agent' || message.authorKind === 'system')) {
      turns.set(message.agentId, (turns.get(message.agentId) ?? 0) + 1)
    }
  }
  const heard = (agent: BoardAgent): number => turns.get(agent.id) ?? 0
  const leastHeard = Math.min(...ready.map(heard))
  const waiting = ready.filter((agent) => heard(agent) === leastHeard)
  const open =
    leastHeard === 0
      ? waiting
      : ready.filter((agent) => agent.id !== lastAgentId && heard(agent) <= leastHeard + 1)
  const nominated = speakerWithMention(open, pending.agent)
  if (nominated) return [nominated]
  const start = agents.findIndex((agent) => agent.id === lastAgentId) + 1
  const rotation = [...agents.slice(start), ...agents.slice(0, start)]
  const inTurn = rotation.find((agent) => waiting.includes(agent))!
  return [inTurn, ...open.filter((agent) => agent !== inTurn)]
}

/** The agent picked to speak, or the one in turn when the pick names none of them. */
async function pickedSpeaker(
  request: BoardRunRequest,
  options: readonly BoardAgent[],
  history: readonly BoardMessage[]
): Promise<BoardAgent> {
  const inTurn = options[0]!
  const choose = request.ports.chooseSpeaker
  if (!choose || options.length === 1) return inTurn
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(request.replyTimeoutMs)])
  try {
    const id = await unlessAborted(choose({ candidates: options, history, signal }), signal)
    return options.find((agent) => agent.id === id) ?? inTurn
  } catch (error) {
    if (!request.signal.aborted) console.warn('[board] could not pick the next speaker', error)
    return inTurn
  }
}

const lastUserIndex = (history: readonly BoardMessage[]): number =>
  history.findLastIndex((message) => message.authorKind === 'user')

/** Whether the agent already said this since the user last posted. */
function isRepeat(history: readonly BoardMessage[], agentId: string, text: string): boolean {
  const normalize = (value: string): string => value.trim().toLowerCase().replace(/\s+/g, ' ')
  const normalized = normalize(text)
  if (!normalized) return false
  return history
    .slice(lastUserIndex(history) + 1)
    .some(
      (message) =>
        message.authorKind === 'agent' &&
        (message.agentId === agentId || normalized.length >= 40) &&
        normalize(message.text) === normalized
    )
}

/** The limit that keeps another agent turn from starting, if one is reached. */
export function reachedLimit(
  history: readonly BoardMessage[],
  limits: RunLimits
): 'turn-limit' | 'token-limit' | 'needs-user' | null {
  // Tool calls and skill records are part of their agent's turn, not turns of their own.
  const agentTurns = (messages: readonly BoardMessage[]): number =>
    messages.filter(
      (message) =>
        message.agentId !== null && message.authorKind !== 'tool' && message.authorKind !== 'skill'
    ).length
  if (!limits.continuous && agentTurns(history) >= limits.maxTurns) return 'turn-limit'
  if (limits.maxOutputTokens !== null && boardOutputTokens(history) >= limits.maxOutputTokens) {
    return 'token-limit'
  }
  if (limits.continuous) return null
  // A user post, or a board notice such as the user's resume, starts the count again.
  const sinceUser = history.slice(history.findLastIndex((message) => message.agentId === null) + 1)
  return agentTurns(sinceUser) >= limits.maxAgentRepliesBeforeUser ? 'needs-user' : null
}

/** `work`, rejected as soon as `signal` aborts, even if `work` ignores the signal. */
function unlessAborted<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = (): void => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
    work
      .then((value) => (signal.aborted ? abort() : resolve(value)), reject)
      .finally(() => signal.removeEventListener('abort', abort))
    if (signal.aborted) abort()
  })
}

async function replyWithRetry(
  request: BoardRunRequest,
  agent: BoardAgent,
  history: readonly BoardMessage[],
  record: RecordBoardEvent
): Promise<
  | AgentReply
  | { reselect: true }
  | { failure: string; blockedModel?: true; tokens: number | null; estimatedTokens?: boolean }
> {
  const limit = request.limits.maxOutputTokens
  let remaining =
    limit === null
      ? MAX_TURN_OUTPUT_TOKENS
      : Math.min(MAX_TURN_OUTPUT_TOKENS, limit - boardOutputTokens(history))
  let tokens: number | null = null
  let estimatedTokens = false
  const usage = (): Pick<AgentReply, 'tokens' | 'estimatedTokens'> => ({
    tokens,
    ...(estimatedTokens ? { estimatedTokens: true } : {})
  })
  let isRetry = false
  const generate = async (): Promise<AgentReply | { reselect: true }> => {
    const currentHistory = request.ports.listMessages?.() ?? history
    if (request.ports.isAgentPaused(agent.id) || currentHistory.length > history.length) {
      return { reselect: true }
    }
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(request.replyTimeoutMs)])
    // Nothing from an abandoned attempt reaches the board.
    const recordWhileLive: RecordBoardEvent = (text, kind, recordedUsage): void => {
      if (!signal.aborted) record(text, kind, recordedUsage)
    }
    const reply = await unlessAborted(
      request.ports.generate({
        agent,
        history,
        signal,
        record: recordWhileLive,
        maxOutputTokens: remaining,
        retry: isRetry
      }),
      signal
    )
    if (reply.tokens !== null) {
      tokens = (tokens ?? 0) + reply.tokens
      remaining -= reply.tokens
      estimatedTokens ||= reply.estimatedTokens === true
    }
    if (!reply.pending && (reply.rejection || !reply.text.trim())) {
      throw new Error(reply.rejection ?? 'The model returned an empty reply.')
    }
    return { ...reply, ...usage() }
  }
  let failure = ''
  for (let attempt = 0; attempt < ATTEMPTS_PER_TURN && remaining > 0; attempt += 1) {
    try {
      return await (request.ports.admit?.(generate, request.signal) ?? generate())
    } catch (error) {
      if (request.signal.aborted) break
      if (
        error &&
        typeof error === 'object' &&
        'usage' in error &&
        error.usage &&
        typeof (error.usage as { tokens?: unknown }).tokens === 'number'
      ) {
        const roundUsage = error.usage as { tokens: number; estimatedTokens?: boolean }
        tokens = (tokens ?? 0) + roundUsage.tokens
        remaining -= roundUsage.tokens
        estimatedTokens ||= roundUsage.estimatedTokens === true
      }
      failure = error instanceof Error ? error.message : String(error)
      console.warn(`[board] ${agent.name} turn attempt ${attempt + 1} failed`, error)
      if (error instanceof BoardModelUnavailableError) {
        return { failure, blockedModel: true, ...usage() }
      }
      isRetry = true
    }
  }
  return { failure, ...usage() }
}

/** Read through a call: stop can arrive during any await. */
const stopRequested = (signal: AbortSignal): boolean => signal.aborted

/** Run agent turns until a limit, a pause condition or the user's stop. */
export async function runBoard(request: BoardRunRequest): Promise<RunOutcome> {
  const { runId, agents, limits, ports, signal } = request
  assertValidAgents(agents, limits)
  const appended = [...request.history]
  const board = (): readonly BoardMessage[] => ports.listMessages?.() ?? appended
  const failures = new FailedTurns()
  const blockedModels = new Set<string | null>()

  while (!stopRequested(signal)) {
    const history = [...board()]
    const limit = reachedLimit(history, limits)
    if (limit) return { state: 'paused', reason: limit }
    const available = agents.filter((member) => !ports.isAgentPaused(member.id))
    const options = speakerOptions(
      agents,
      history,
      (id) =>
        failures.sitsOut(id) ||
        !available.some((member) => member.id === id && !blockedModels.has(member.model))
    )
    if (options.length === 0) {
      return {
        state: 'paused',
        reason: available.length > 0 ? 'model-unavailable' : 'no-agent-available'
      }
    }

    const agent = await pickedSpeaker(request, options, history)
    // The pick takes a moment, in which the user may stop, post or pause that agent.
    if (stopRequested(signal)) break
    if (board().length > history.length || ports.isAgentPaused(agent.id)) continue

    const record: RecordBoardEvent = (text, kind = 'tool', usage): void => {
      appended.push(
        ports.append({
          runId,
          authorKind: kind,
          agentId: agent.id,
          model: agent.model,
          replyTo: null,
          mentions: [],
          text,
          tokens: null,
          ...usage
        })
      )
    }
    const reply = await replyWithRetry(request, agent, history, record)
    // A reply that lands after stop is dropped; the messages already saved stay.
    if (stopRequested(signal)) break
    if ('reselect' in reply) continue

    const failed = 'failure' in reply
    const completionMarker = !failed && agent.moderator && MODERATOR_COMPLETION.test(reply.text)
    const completed = completionMarker && !limits.continuous
    const text = failed
      ? ''
      : completionMarker
        ? reply.text.replace(MODERATOR_COMPLETION, '').trim()
        : reply.text
    const repeated = !failed && isRepeat(history, agent.id, text)
    // A post made during this reply still gets answered, so it outranks the repetition pause.
    const userPosted = board()
      .slice(history.length)
      .some((message) => message.authorKind === 'user')
    if (userPosted) failures.reset()
    else if (failed) failures.failed(agent.id)
    else failures.posted(agent.id)
    const sitOutNote = failures.sitsOut(agent.id)
      ? `\n${agent.name} sits out until you post or resume.`
      : ''
    // A turn that stopped for approval may have said nothing yet.
    if (failed || text.trim() || reply.tokens) {
      appended.push(
        ports.append({
          runId,
          authorKind: failed || !text.trim() ? 'system' : 'agent',
          agentId: agent.id,
          model: failed ? agent.model : (reply.model ?? agent.model),
          replyTo: history.at(-1)?.id ?? null,
          mentions: failed ? [] : mentionedAgentIds(text, agents),
          text: failed
            ? `${agent.name}'s turn failed: ${reply.failure}${sitOutNote}`
            : text || 'No text was returned.',
          tokens: reply.tokens,
          ...(reply.estimatedTokens ? { estimatedTokens: true } : {})
        })
      )
    }
    if (!failed && reply.pending) {
      return { state: 'paused', reason: 'needs-approval', pending: reply.pending }
    }
    if (completed && !userPosted) return { state: 'stopped' }
    if (repeated && !userPosted) return { state: 'paused', reason: 'repetition' }
    if (failed && !userPosted) {
      if (reply.blockedModel) blockedModels.add(agent.model)
      if (
        agents.every(
          (member) =>
            ports.isAgentPaused(member.id) ||
            blockedModels.has(member.model) ||
            failures.sitsOut(member.id) ||
            failures.failedSinceLastPost(member.id)
        )
      ) {
        return { state: 'paused', reason: 'model-unavailable' }
      }
    }
  }
  return { state: 'stopped' }
}
