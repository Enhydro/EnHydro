/** Checks what the renderer sends over IPC before the board uses it. */
import { randomUUID } from 'node:crypto'
import {
  DEFAULT_RUN_LIMITS,
  MAX_BOARD_OUTPUT_TOKENS,
  boardCoordinator,
  type BoardAgent,
  type BoardVerifyMode,
  type RunLimits,
  type StartBoardInput
} from '../../shared/board'
import { assertValidAgents } from './board-run'

export type ValidStartInput = Pick<StartBoardInput, 'goal' | 'projectId'> & {
  conversationId: string | null
  agents: BoardAgent[]
  limits: RunLimits
}

function record(value: unknown, name: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${name} must be an object.`)
  }
  return value as Record<string, unknown>
}

function string(value: unknown, name: string): string {
  if (typeof value !== 'string') throw new Error(`${name} must be text.`)
  return value.trim()
}

export function requiredText(value: unknown, name: string): string {
  const text = string(value, name)
  if (!text) throw new Error(`${name} cannot be empty.`)
  return text
}

export function flag(value: unknown, name: string): boolean {
  if (typeof value !== 'boolean') throw new Error(`${name} must be true or false.`)
  return value
}

/** An agent given no list is allowed none. */
function allowedNames(value: unknown, kind: 'tool' | 'skill'): string[] {
  if (value === undefined) return []
  if (!Array.isArray(value)) throw new Error(`Agent ${kind}s must be a list.`)
  return [...new Set(value.map((name) => requiredText(name, `A ${kind} name`)))]
}

function agent(value: unknown): BoardAgent {
  const fields = record(value, 'Each agent')
  return {
    id: randomUUID(),
    name: string(fields.name, 'Agent name'),
    model:
      fields.model === undefined || fields.model === null
        ? null
        : requiredText(fields.model, 'Agent model'),
    role: string(fields.role, 'Agent role'),
    instructions: string(fields.instructions, 'Agent instructions'),
    tools: allowedNames(fields.tools, 'tool'),
    skills: allowedNames(fields.skills, 'skill'),
    ...(fields.moderator === undefined ? {} : { moderator: flag(fields.moderator, 'Moderator') })
  }
}

export function startInput(value: unknown): ValidStartInput {
  const fields = record(value, 'The new board')
  const goal = requiredText(fields.goal, 'The board goal')
  const projectId =
    fields.projectId === null ? null : requiredText(fields.projectId, 'The project id')
  const conversationId =
    fields.conversationId === undefined ? null : requiredText(fields.conversationId, 'The chat id')
  if (projectId && conversationId)
    throw new Error('Choose either a project or a chat for this run.')
  if (!Array.isArray(fields.agents)) throw new Error('Agents must be a list.')
  const agents = fields.agents.map(agent)
  assertValidAgents(agents, DEFAULT_RUN_LIMITS)
  const coordinator = boardCoordinator(agents)
  const continuous = fields.continuous === undefined ? false : flag(fields.continuous, 'Continuous')
  const verifyMode: BoardVerifyMode | undefined =
    fields.verifyMode === 'off' ||
    fields.verifyMode === 'typecheck' ||
    fields.verifyMode === 'tests' ||
    fields.verifyMode === 'custom'
      ? fields.verifyMode
      : undefined
  const verifyCommand =
    typeof fields.verifyCommand === 'string' ? fields.verifyCommand.trim() : undefined
  const maxOutputTokens =
    fields.maxOutputTokens === undefined
      ? DEFAULT_RUN_LIMITS.maxOutputTokens
      : fields.maxOutputTokens
  if (maxOutputTokens === null && !continuous) {
    throw new Error('Choose Continue until stopped to start a run with no output token limit.')
  }
  if (
    maxOutputTokens !== null &&
    (typeof maxOutputTokens !== 'number' ||
      !Number.isInteger(maxOutputTokens) ||
      maxOutputTokens < 1 ||
      maxOutputTokens > MAX_BOARD_OUTPUT_TOKENS)
  ) {
    throw new Error(
      `The token limit must be a whole number between 1 and ${MAX_BOARD_OUTPUT_TOKENS}.`
    )
  }
  return {
    goal,
    projectId,
    conversationId,
    agents: agents.map((member) =>
      member.id === coordinator?.id ? { ...member, moderator: true } : member
    ),
    limits: {
      ...DEFAULT_RUN_LIMITS,
      ...(continuous ? { continuous } : {}),
      ...(verifyMode ? { verifyMode } : {}),
      ...(verifyCommand ? { verifyCommand } : {}),
      maxOutputTokens,
      maxAgentRepliesBeforeUser: Math.max(
        DEFAULT_RUN_LIMITS.maxAgentRepliesBeforeUser,
        agents.length
      )
    }
  }
}
