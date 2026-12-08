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
  /** Names of the skills this agent may load. Empty unless the user ticked some. */
  skills: string[]
  /** This agent can coordinate and finish the discussion. */
  moderator?: boolean
}

/** Keep an explicit moderator first, then prefer an agent with a coordination role. */
export function boardCoordinator(agents: readonly BoardAgent[]): BoardAgent | undefined {
  return (
    agents.find((agent) => agent.moderator) ??
    agents.find((agent) => /^(?:coordinator|coordinat\w*)\b/i.test(agent.name)) ??
    agents.find((agent) => /\b(?:coordinat\w*|facilitat\w*)\b/i.test(agent.role)) ??
    agents[0]
  )
}

/** 'tool' records a call an agent made; 'skill' records a skill picked for its turn. */
export type BoardAuthorKind = 'user' | 'agent' | 'system' | 'tool' | 'skill'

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
  /** Some model servers omit usage. Those counts are explicitly marked as estimates. */
  estimatedTokens?: boolean
}

export interface BoardMessage extends NewBoardMessage {
  id: string
  createdAt: number
  /** The user marked this as a decision. Agents are always given pinned posts. */
  pinned: boolean
}

export type BoardVerifyMode = 'off' | 'typecheck' | 'tests' | 'custom'

export interface RunLimits {
  maxAgents: number
  maxTurns: number
  /** Total generated tokens across agent replies and tools, or null for no run-wide token cap. */
  maxOutputTokens: number | null
  /** Agent turns in a row before the run waits for the user. */
  maxAgentRepliesBeforeUser: number
  /** Skip the turn limit and round checkpoint. */
  continuous?: boolean
  /** Deterministic verification run before completing. */
  verifyMode?: BoardVerifyMode
  /** Custom shell command when verifyMode === 'custom'. */
  verifyCommand?: string
  /** Max deterministic fix-retry cycles when verification fails (0-2). */
  verifyMaxRetries?: number
}

export const DEFAULT_RUN_LIMITS: RunLimits = {
  maxAgents: 9,
  maxTurns: 12,
  maxOutputTokens: 6_144,
  maxAgentRepliesBeforeUser: 6
}

export type PauseReason =
  | 'turn-limit'
  | 'token-limit'
  | 'needs-user'
  | 'needs-approval'
  | 'repetition'
  | 'no-agent-available'
  | 'model-unavailable'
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
  /** (runId, continuous?) => BoardSnapshot */
  resume: 'pro:board:resume',
  /** (runId) => BoardSnapshot. Halts generation and keeps the history. */
  stop: 'pro:board:stop',
  /** (runId) => void. Stops the run, refuses its waiting calls, then removes it and its posts. */
  delete: 'pro:board:delete',
  /** (runId, agentId, paused) => BoardSnapshot */
  setAgentPaused: 'pro:board:set-agent-paused',
  /** (runId, agentId, localModelId | null) => BoardSnapshot. Paused or stopped runs only. */
  setAgentModel: 'pro:board:set-agent-model',
  /** (runId, messageId, pinned) => BoardSnapshot. Project boards only; it resumes nothing. */
  setPinned: 'pro:board:set-pinned',
  /** () => BoardToolInfo[], the tools an agent can be given. */
  tools: 'pro:board:tools',
  /** () => BoardSettings */
  getSettings: 'pro:board:settings:get',
  /** (Partial<BoardSettings>) => BoardSettings */
  setSettings: 'pro:board:settings:set',
  /** Event (runId): the run's messages or state changed. */
  changed: 'pro:board:changed'
} as const

export interface BoardSettings {
  maxTurns: number
  maxOutputTokens: number | null
  maxAgentRepliesBeforeUser: number
  maxAgents: number
  continuous: boolean
  verifyMode: BoardVerifyMode
  verifyCommand: string
  verifyMaxRetries: number
}

export const DEFAULT_BOARD_SETTINGS: BoardSettings = {
  maxTurns: 12,
  maxOutputTokens: 6_144,
  maxAgentRepliesBeforeUser: 6,
  maxAgents: 9,
  continuous: false,
  verifyMode: 'off',
  verifyCommand: '',
  verifyMaxRetries: 1
}

export interface StartBoardInput {
  goal: string
  /** Set for a Project board; null for a board that belongs to no project. */
  projectId: string | null
  /** Set when the run receives guidance from an existing Chat. */
  conversationId?: string
  maxOutputTokens?: number | null
  continuous?: boolean
  verifyMode?: BoardVerifyMode
  verifyCommand?: string
  agents: Array<
    Pick<BoardAgent, 'name' | 'role' | 'instructions' | 'tools' | 'skills' | 'moderator'> &
      Partial<Pick<BoardAgent, 'model'>>
  >
}

export const MAX_BOARD_OUTPUT_TOKENS = 65_536

export function boardOutputTokens(messages: readonly NewBoardMessage[]): number {
  return messages.reduce((total, message) => total + (message.tokens ?? 0), 0)
}

export interface BoardSnapshot {
  run: BoardRun
  messages: BoardMessage[]
  pausedAgentIds: string[]
  /** The agent whose reply is being generated now, if any. */
  generatingAgentId: string | null
  loadingModel?: boolean
  summary?: BoardSummary
}

export interface BoardSummaryItem {
  messageId: string
  text: string
}

export interface BoardSummary {
  completedTurns: number
  failedTurns: number
  findings: BoardSummaryItem[]
  /** Proposals are only shown for review. They do not grant approval or change memory. */
  memoryProposals: BoardSummaryItem[]
}
