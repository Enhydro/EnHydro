/** Checks what the renderer sends over IPC before the board uses it. */
import { randomUUID } from 'node:crypto'
import { DEFAULT_RUN_LIMITS, type BoardAgent, type StartBoardInput } from '../../shared/board'
import { assertValidAgents } from './board-run'

export type ValidStartInput = Omit<StartBoardInput, 'agents'> & { agents: BoardAgent[] }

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

/** An agent given no list has no tools. */
function toolNames(value: unknown): string[] {
  if (value === undefined) return []
  if (!Array.isArray(value)) throw new Error('Agent tools must be a list.')
  return [...new Set(value.map((name) => requiredText(name, 'A tool name')))]
}

function agent(value: unknown): BoardAgent {
  const fields = record(value, 'Each agent')
  return {
    id: randomUUID(),
    name: string(fields.name, 'Agent name'),
    model: null,
    role: string(fields.role, 'Agent role'),
    instructions: string(fields.instructions, 'Agent instructions'),
    tools: toolNames(fields.tools)
  }
}

export function startInput(value: unknown): ValidStartInput {
  const fields = record(value, 'The new board')
  const goal = requiredText(fields.goal, 'The board goal')
  const projectId =
    fields.projectId === null ? null : requiredText(fields.projectId, 'The project id')
  if (!Array.isArray(fields.agents)) throw new Error('Agents must be a list.')
  const agents = fields.agents.map(agent)
  assertValidAgents(agents, DEFAULT_RUN_LIMITS)
  return { goal, projectId, agents }
}
