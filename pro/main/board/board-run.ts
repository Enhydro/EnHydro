/**
 * The board's run loop: who speaks next, and when the run stops. It has no approval path on
 * purpose, so nothing an agent writes can approve an action.
 */
import type {
  BoardAgent,
  BoardMessage,
  NewBoardMessage,
  PendingApproval,
  RunLimits,
  RunOutcome
} from '../../shared/board'

export interface AgentReply {
  text: string
  tokens: number | null
  /** The turn stopped at a call that waits for the user. */
  pending?: PendingApproval
}

export interface BoardPorts {
  append(message: NewBoardMessage): BoardMessage
  generate(request: {
    agent: BoardAgent
    history: readonly BoardMessage[]
    signal: AbortSignal
    /** Puts what a tool call did on the board, as it happens. */
    record(text: string): void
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
}

/** Ids of the agents @mentioned in `text`, in the order they are first mentioned. */
export function mentionedAgentIds(text: string, agents: readonly BoardAgent[]): string[] {
  const byName = new Map(agents.map((agent) => [agent.name.toLowerCase(), agent.id]))
  const names = [...text.matchAll(MENTION)].flatMap((match) => match[1] ?? [])
  const ids = names.flatMap((name) => byName.get(name.toLowerCase()) ?? [])
  return [...new Set(ids)]
}

/** Agents the user mentioned who have not yet had a turn that saw that post, oldest first. */
function awaitedByUser(history: readonly BoardMessage[]): string[] {
  const position = new Map(history.map((message, index) => [message.id, index]))
  const sawPost = (turn: BoardMessage, post: number): boolean =>
    turn.replyTo !== null && (position.get(turn.replyTo) ?? -1) >= post
  return history.flatMap((message, post) => {
    if (message.authorKind !== 'user') return []
    return message.mentions.filter(
      (id) => !history.slice(post + 1).some((turn) => turn.agentId === id && sawPost(turn, post))
    )
  })
}

/** The user's mentions come first, then the latest message's, then the next agent in order. */
function nextSpeaker(
  agents: readonly BoardAgent[],
  history: readonly BoardMessage[],
  isPaused: (agentId: string) => boolean
): BoardAgent | null {
  const latest = history.at(-1)
  const available = (agent: BoardAgent): boolean => !isPaused(agent.id)
  const handedOver = (latest?.mentions ?? []).filter((id) => id !== latest?.agentId)
  for (const id of [...awaitedByUser(history), ...handedOver]) {
    const mentioned = agents.find((agent) => agent.id === id)
    if (mentioned && available(mentioned)) return mentioned
  }
  const lastAgentId = history.findLast((message) => message.agentId !== null)?.agentId
  const start = agents.findIndex((agent) => agent.id === lastAgentId) + 1
  const rotation = [...agents.slice(start), ...agents.slice(0, start)]
  return rotation.find(available) ?? null
}

const lastUserIndex = (history: readonly BoardMessage[]): number =>
  history.findLastIndex((message) => message.authorKind === 'user')

/** Whether the agent already said this since the user last posted. */
function isRepeat(history: readonly BoardMessage[], agentId: string, text: string): boolean {
  const normalize = (value: string): string => value.trim().toLowerCase().replace(/\s+/g, ' ')
  return history
    .slice(lastUserIndex(history) + 1)
    .some(
      (message) =>
        message.authorKind === 'agent' &&
        message.agentId === agentId &&
        normalize(message.text) === normalize(text)
    )
}

/** The limit that keeps another agent turn from starting, if one is reached. */
export function reachedLimit(
  history: readonly BoardMessage[],
  limits: RunLimits
): 'turn-limit' | 'needs-user' | null {
  // A tool call is part of its agent's turn, not a turn of its own.
  const agentTurns = (messages: readonly BoardMessage[]): number =>
    messages.filter((message) => message.agentId !== null && message.authorKind !== 'tool').length
  if (agentTurns(history) >= limits.maxTurns) return 'turn-limit'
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
  record: (text: string) => void
): Promise<AgentReply | { failure: string }> {
  const generate = async (): Promise<AgentReply> => {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(request.replyTimeoutMs)])
    // Nothing from an abandoned attempt reaches the board.
    const recordWhileLive = (text: string): void => {
      if (!signal.aborted) record(text)
    }
    const reply = await unlessAborted(
      request.ports.generate({ agent, history, signal, record: recordWhileLive }),
      signal
    )
    if (!reply.pending && !reply.text.trim()) throw new Error('The model returned an empty reply.')
    return reply
  }
  let failure = ''
  for (let attempt = 0; attempt < ATTEMPTS_PER_TURN; attempt += 1) {
    try {
      return await (request.ports.admit?.(generate, request.signal) ?? generate())
    } catch (error) {
      if (request.signal.aborted) break
      failure = error instanceof Error ? error.message : String(error)
      console.warn(`[board] ${agent.name} turn attempt ${attempt + 1} failed`, error)
    }
  }
  return { failure }
}

/** Read through a call: stop can arrive during any await. */
const stopRequested = (signal: AbortSignal): boolean => signal.aborted

/** Run agent turns until a limit, a pause condition or the user's stop. */
export async function runBoard(request: BoardRunRequest): Promise<RunOutcome> {
  const { runId, agents, limits, ports, signal } = request
  assertValidAgents(agents, limits)
  const appended = [...request.history]
  const board = (): readonly BoardMessage[] => ports.listMessages?.() ?? appended

  while (!stopRequested(signal)) {
    const history = [...board()]
    const limit = reachedLimit(history, limits)
    if (limit) return { state: 'paused', reason: limit }
    const agent = nextSpeaker(agents, history, (id) => ports.isAgentPaused(id))
    if (!agent) return { state: 'paused', reason: 'no-agent-available' }

    const record = (text: string): void => {
      appended.push(
        ports.append({
          runId,
          authorKind: 'tool',
          agentId: agent.id,
          model: agent.model,
          replyTo: null,
          mentions: [],
          text,
          tokens: null
        })
      )
    }
    const reply = await replyWithRetry(request, agent, history, record)
    // A reply that lands after stop is dropped; the messages already saved stay.
    if (stopRequested(signal)) break

    const failed = 'failure' in reply
    const repeated = !failed && isRepeat(history, agent.id, reply.text)
    // A post made during this reply still gets answered, so it outranks the repetition pause.
    const userPosted = board()
      .slice(history.length)
      .some((message) => message.authorKind === 'user')
    // A turn that stopped for approval may have said nothing yet.
    if (failed || reply.text.trim()) {
      appended.push(
        ports.append({
          runId,
          authorKind: failed ? 'system' : 'agent',
          agentId: agent.id,
          model: agent.model,
          replyTo: history.at(-1)?.id ?? null,
          mentions: failed ? [] : mentionedAgentIds(reply.text, agents),
          text: failed ? `${agent.name}'s turn failed: ${reply.failure}` : reply.text,
          tokens: failed ? null : reply.tokens
        })
      )
    }
    if (!failed && reply.pending) {
      return { state: 'paused', reason: 'needs-approval', pending: reply.pending }
    }
    if (repeated && !userPosted) return { state: 'paused', reason: 'repetition' }
  }
  return { state: 'stopped' }
}
