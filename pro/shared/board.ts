/** The agent message board's shapes and its IPC contract, shared by main and renderer. */

export interface BoardAgent {
  id: string
  /** Used for @mentions: letters, digits, "-" and "_". */
  name: string
  /** The model that answers for this agent; null uses the active chat model. */
  model: string | null
  role: string
  instructions: string
  /** Names of the tools this agent may call. Empty unless the user ticked some. */
  tools: string[]
}

/** 'tool' is the record of a call an agent made. */
export type BoardAuthorKind = 'user' | 'agent' | 'system' | 'tool'

export interface BoardToolInfo {
  name: string
  title: string
  needsApproval: boolean
  leavesDevice: boolean
}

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
  | 'turn-limit'
  | 'needs-user'
  | 'needs-approval'
  | 'repetition'
  | 'no-agent-available'
  | 'app-closed'

/** A tool call waiting for the user's decision. */
export interface PendingApproval {
  actionId: string
  agentId: string
  /** The tool and what it was given, as the board shows it. */
  call: string
}

/** How a pass of the run loop ended. */
export type RunOutcome =
  { state: 'paused'; reason: PauseReason; pending?: PendingApproval } | { state: 'stopped' }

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

/** IPC channels, all invoked through the preload's proInvoke / proOn passthrough. */
export const BOARD_CHANNELS = {
  /** (StartBoardInput) => BoardSnapshot */
  start: 'pro:board:start',
  /** () => BoardRun[], newest first */
  list: 'pro:board:list',
  /** (runId) => BoardSnapshot | null */
  get: 'pro:board:get',
  /** (runId, text) => BoardSnapshot. The user's post; it resumes a paused run. */
  post: 'pro:board:post',
  /** (runId) => BoardSnapshot */
  resume: 'pro:board:resume',
  /** (runId) => BoardSnapshot. Halts generation and keeps the history. */
  stop: 'pro:board:stop',
  /** (runId, agentId, paused) => BoardSnapshot */
  setAgentPaused: 'pro:board:set-agent-paused',
  /** () => BoardToolInfo[], the tools an agent can be given. */
  tools: 'pro:board:tools',
  /** Event (runId): the run's messages or state changed. */
  changed: 'pro:board:changed'
} as const

export interface StartBoardInput {
  goal: string
  /** Set for a Project board; null for a board that belongs to no project. */
  projectId: string | null
  agents: Array<Pick<BoardAgent, 'name' | 'role' | 'instructions' | 'tools'>>
}

export interface BoardSnapshot {
  run: BoardRun
  messages: BoardMessage[]
  pausedAgentIds: string[]
  /** The agent whose reply is being generated now, if any. */
  generatingAgentId: string | null
}
