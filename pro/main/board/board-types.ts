/** Shapes shared by the agent message board's run engine and its storage. */

export interface BoardAgent {
  id: string
  /** Used for @mentions: letters, digits, "-" and "_". */
  name: string
  /** The model that answers for this agent; null uses the active chat model. */
  model: string | null
  role: string
  instructions: string
}

export type BoardAuthorKind = 'user' | 'agent' | 'system'

export interface NewBoardMessage {
  runId: string
  authorKind: BoardAuthorKind
  /** The agent that spoke, or whose turn failed; null for the user and for run notices. */
  agentId: string | null
  model: string | null
  replyTo: string | null
  mentions: string[]
  text: string
  tokens: number | null
}

export interface BoardMessage extends NewBoardMessage {
  id: string
  createdAt: number
}

export interface RunLimits {
  maxAgents: number
  maxTurns: number
  /** Agent turns in a row before the run waits for the user. */
  maxAgentRepliesBeforeUser: number
}

export const DEFAULT_RUN_LIMITS: RunLimits = {
  maxAgents: 4,
  maxTurns: 12,
  maxAgentRepliesBeforeUser: 6
}

export type PauseReason =
  'turn-limit' | 'needs-user' | 'repetition' | 'no-agent-available' | 'app-closed'

/** How a pass of the run loop ended. */
export type RunOutcome = { state: 'paused'; reason: PauseReason } | { state: 'stopped' }

export type RunState = 'running' | RunOutcome['state']

export interface BoardRun {
  id: string
  projectId: string | null
  conversationId: string | null
  goal: string
  agents: BoardAgent[]
  limits: RunLimits
  state: RunState
  pauseReason: PauseReason | null
  startedAt: number
  endedAt: number | null
}
