/** The agents being set up for a new run, and what makes them valid. */
import { DEFAULT_RUN_LIMITS, type StartBoardInput } from '../../shared/board'
import { CUSTOM_JOB_ID, findJob, JOBS } from './jobs'

export type AgentSetup = StartBoardInput['agents'][number]

export interface AgentDraft extends AgentSetup {
  /** Identifies the row while it is edited. */
  key: number
  /** The ready-made job picked, or CUSTOM_JOB_ID. */
  jobId: string
}

export const MIN_AGENTS = 2
export const MAX_AGENTS = DEFAULT_RUN_LIMITS.maxAgents

const AGENT_NAME = /^[\w-]+$/
const DEFAULT_JOBS = new Set(['planner', 'reviewer', 'developer', 'coordinator'])

const DEFAULT_TOOLS_BY_JOB: Readonly<Record<string, string[]>> = {
  planner: ['read_file', 'list_dir', 'search_files', 'search_memory', 'web_search', 'read_url', 'calculator'],
  developer: [
    'read_file',
    'write_file',
    'edit_file',
    'list_dir',
    'search_files',
    'run_command',
    'get_workspace'
  ],
  reviewer: ['read_file', 'list_dir', 'search_files', 'run_command'],
  coordinator: ['read_file', 'list_dir', 'search_files', 'search_memory', 'web_search']
}

export const DEFAULT_AGENT_DRAFTS: readonly AgentDraft[] = JOBS.filter(({ id }) =>
  DEFAULT_JOBS.has(id)
).map((job, index) => ({
  key: index + 1,
  jobId: job.id,
  name: job.title,
  role: job.description,
  instructions: job.instructions,
  tools: DEFAULT_TOOLS_BY_JOB[job.id] ?? ['read_file', 'list_dir', 'search_files'],
  skills: []
}))

/** The job's title, numbered if another agent already has that name. */
function freeName(title: string, others: readonly AgentDraft[]): string {
  const taken = new Set(others.map((draft) => draft.name.trim().toLowerCase()))
  let name = title
  for (let number = 2; taken.has(name.toLowerCase()); number += 1) name = `${title}-${number}`
  return name
}

/** A name the user did not type: empty, or one a job filled in. */
const isFilledName = (name: string): boolean =>
  name.trim() === '' || JOBS.some((job) => name === job.title || name.startsWith(`${job.title}-`))

/**
 * The draft after picking a job. A ready-made job fills in its description and instructions;
 * "custom" clears them for the user to write. A name the user typed is kept.
 */
export function withJob(
  draft: AgentDraft,
  jobId: string,
  drafts: readonly AgentDraft[]
): AgentDraft {
  const job = findJob(jobId)
  const others = drafts.filter((other) => other.key !== draft.key)
  const filled = isFilledName(draft.name)
  if (!job) {
    const name = filled ? '' : draft.name
    return { ...draft, jobId: CUSTOM_JOB_ID, name, role: '', instructions: '' }
  }
  return {
    ...draft,
    jobId: job.id,
    name: filled ? freeName(job.title, others) : draft.name,
    role: job.description,
    instructions: job.instructions
  }
}

export function emptyAgentDraft(drafts: readonly AgentDraft[]): AgentDraft {
  const key = Math.max(0, ...drafts.map((draft) => draft.key)) + 1
  return { key, jobId: CUSTOM_JOB_ID, name: '', role: '', instructions: '', tools: [], skills: [] }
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

export function toAgentSetups(drafts: readonly AgentDraft[], defaultModel?: string): AgentSetup[] {
  return drafts.map(({ name, role, instructions, tools, skills, model = defaultModel }) => ({
    name: name.trim(),
    role: role.trim(),
    instructions: instructions.trim(),
    tools,
    skills,
    ...(model === undefined ? {} : { model })
  }))
}
