/**
 * The board's run loop: who speaks next, and when the run stops. It has no approval path on
 * purpose, so nothing an agent writes can approve an action.
 */
import type {
  BoardAgent,
  BoardMessage,
  NewBoardMessage,
  RunLimits,
  RunOutcome
} from '../../shared/board'

export interface AgentReply {
  text: string
  tokens: number | null
}

export interface BoardPorts {
  append(message: NewBoardMessage): BoardMessage
  generate(request: {
    agent: BoardAgent
    history: readonly BoardMessage[]
    signal: AbortSignal
  }): Promise<AgentReply>
  /** Read before every turn, so the user can pause an agent mid-run. */
  isAgentPaused(agentId: string): boolean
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

/** A mention in the latest message wins; otherwise the next agent in order takes the turn. */
function nextSpeaker(
  agents: readonly BoardAgent[],
  history: readonly BoardMessage[],
  isPaused: (agentId: string) => boolean
): BoardAgent | null {
  const latest = history.at(-1)
  const available = (agent: BoardAgent): boolean => !isPaused(agent.id)
  for (const id of latest?.mentions ?? []) {
    const mentioned = agents.find((agent) => agent.id === id)
    if (mentioned && mentioned.id !== latest?.agentId && available(mentioned)) return mentioned
  }
  const lastAgentId = history.findLast((message) => message.agentId !== null)?.agentId
  const start = agents.findIndex((agent) => agent.id === lastAgentId) + 1
  const rotation = [...agents.slice(start), ...agents.slice(0, start)]
  return rotation.find(available) ?? null
}

function isRepeat(history: readonly BoardMessage[], agentId: string, text: string): boolean {
  const normalize = (value: string): string => value.trim().toLowerCase().replace(/\s+/g, ' ')
  return history.some(
    (message) =>
      message.authorKind === 'agent' &&
      message.agentId === agentId &&
      normalize(message.text) === normalize(text)
  )
}

function consecutiveAgentTurns(history: readonly BoardMessage[]): number {
  const lastUser = history.findLastIndex((message) => message.authorKind === 'user')
  return history.slice(lastUser + 1).filter((message) => message.agentId !== null).length
}

async function replyWithRetry(
  request: BoardRunRequest,
  agent: BoardAgent,
  history: readonly BoardMessage[]
): Promise<AgentReply | { failure: string }> {
  let failure = ''
  for (let attempt = 0; attempt < ATTEMPTS_PER_TURN; attempt += 1) {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(request.replyTimeoutMs)])
    try {
      return await request.ports.generate({ agent, history, signal })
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
  const history = [...request.history]

  while (!stopRequested(signal)) {
    if (history.filter((message) => message.agentId !== null).length >= limits.maxTurns) {
      return { state: 'paused', reason: 'turn-limit' }
    }
    if (consecutiveAgentTurns(history) >= limits.maxAgentRepliesBeforeUser) {
      return { state: 'paused', reason: 'needs-user' }
    }
    const agent = nextSpeaker(agents, history, (id) => ports.isAgentPaused(id))
    if (!agent) return { state: 'paused', reason: 'no-agent-available' }

    const reply = await replyWithRetry(request, agent, history)
    // A reply that lands after stop is dropped; the messages already saved stay.
    if (stopRequested(signal)) break

    const failed = 'failure' in reply
    const repeated = !failed && isRepeat(history, agent.id, reply.text)
    history.push(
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
    if (repeated) return { state: 'paused', reason: 'repetition' }
  }
  return { state: 'stopped' }
}
