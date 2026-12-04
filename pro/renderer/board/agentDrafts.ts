/** The agents being set up for a new run, and what makes them valid. */
import { DEFAULT_RUN_LIMITS, type StartBoardInput } from '../../shared/board'

export type AgentSetup = StartBoardInput['agents'][number]

export interface AgentDraft extends AgentSetup {
  /** Identifies the row while it is edited. */
  key: number
}

export const MIN_AGENTS = 2
export const MAX_AGENTS = DEFAULT_RUN_LIMITS.maxAgents

const AGENT_NAME = /^[\w-]+$/

export const DEFAULT_AGENT_DRAFTS: readonly AgentDraft[] = [
  {
    key: 1,
    name: 'Planner',
    role: 'Proposes an approach',
    instructions: 'Break the goal into steps and propose the next one. Keep replies short.'
  },
  {
    key: 2,
    name: 'Reviewer',
    role: 'Checks the proposal',
    instructions: 'Point out gaps, risks and mistakes, and suggest a fix for each.'
  }
]

export function emptyAgentDraft(drafts: readonly AgentDraft[]): AgentDraft {
  const key = Math.max(0, ...drafts.map((draft) => draft.key)) + 1
  return { key, name: '', role: '', instructions: '' }
}

/** Why these agents cannot start a run, or null when they can. */
export function agentDraftsProblem(drafts: readonly AgentDraft[]): string | null {
  const names = drafts.map((draft) => draft.name.trim())
  if (names.some((name) => !AGENT_NAME.test(name))) {
    return 'Give every agent a name using only letters, digits, "-" and "_".'
  }
  if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) {
    return 'Agent names must be different from each other.'
  }
  return null
}

export function toAgentSetups(drafts: readonly AgentDraft[]): AgentSetup[] {
  return drafts.map(({ name, role, instructions }) => ({
    name: name.trim(),
    role: role.trim(),
    instructions: instructions.trim()
  }))
}
