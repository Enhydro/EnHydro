import { useState } from 'react'
import { Plus } from '@phosphor-icons/react'
import { Button } from '@renderer/components/ui/button'
import type { BoardSnapshot } from '../../shared/board'
import {
  agentDraftsProblem,
  DEFAULT_AGENT_DRAFTS,
  emptyAgentDraft,
  MAX_AGENTS,
  MIN_AGENTS,
  toAgentSetups,
  withJob,
  type AgentDraft,
  type AgentSetup
} from './agentDrafts'
import { AgentFields } from './AgentFields'
import { boardApi, boardErrorMessage } from './boardApi'
import { BoardError } from './BoardError'
import { FIELD_CLASS } from './styles'
import type { ProjectOption } from './useProjects'
import { useBoardTools } from './useBoardTools'

export function NewRunForm({
  projects,
  projectsError,
  onStarted,
  onCancel
}: {
  projects: readonly ProjectOption[]
  projectsError: string | null
  onStarted: (snapshot: BoardSnapshot) => void
  onCancel?: () => void
}): React.JSX.Element {
  const [goal, setGoal] = useState('')
  const [projectId, setProjectId] = useState('')
  const [drafts, setDrafts] = useState<readonly AgentDraft[]>(DEFAULT_AGENT_DRAFTS)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { tools, error: toolsError } = useBoardTools()

  const changeDraft = (key: number, change: Partial<AgentSetup>): void =>
    setDrafts((current) =>
      current.map((draft) => (draft.key === key ? { ...draft, ...change } : draft))
    )

  const start = async (): Promise<void> => {
    const problem = goal.trim() ? agentDraftsProblem(drafts) : 'Describe the goal of the run.'
    setError(problem)
    if (problem) return
    setStarting(true)
    try {
      onStarted(
        await boardApi.start({
          goal: goal.trim(),
          projectId: projectId || null,
          agents: toAgentSetups(drafts)
        })
      )
    } catch (failure) {
      console.error('[board] could not start a run', failure)
      setError(boardErrorMessage(failure))
    } finally {
      setStarting(false)
    }
  }

  return (
    <form
      aria-label="New run"
      noValidate
      className="max-w-2xl space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        void start()
      }}
    >
      <label htmlFor="board-goal" className="block space-y-1 text-xs text-neutral-300">
        <span className="block">Goal</span>
        <textarea
          id="board-goal"
          required
          rows={3}
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
          placeholder="What should the agents work out?"
          className={`resize-y ${FIELD_CLASS}`}
        />
      </label>

      <div className="space-y-1">
        <label htmlFor="board-project" className="block text-xs text-neutral-300">
          Project (optional)
        </label>
        <select
          id="board-project"
          value={projectId}
          onChange={(event) => setProjectId(event.target.value)}
          aria-describedby="board-project-help"
          className={FIELD_CLASS}
        >
          <option value="">No project</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
        <p id="board-project-help" className="text-[11px] text-neutral-500">
          You can post on a project board. Without a project you watch the agents, and can still
          stop or resume them.
        </p>
        {projectsError ? (
          <BoardError message={`Could not list projects. ${projectsError}`} />
        ) : null}
      </div>

      {drafts.map((draft, index) => (
        <AgentFields
          key={draft.key}
          position={index + 1}
          draft={draft}
          tools={tools}
          onChange={(change) => changeDraft(draft.key, change)}
          onPickJob={(jobId) =>
            setDrafts((current) =>
              current.map((other) =>
                other.key === draft.key ? withJob(other, jobId, current) : other
              )
            )
          }
          onRemove={
            drafts.length > MIN_AGENTS
              ? () => setDrafts(drafts.filter((other) => other.key !== draft.key))
              : undefined
          }
        />
      ))}

      {toolsError ? <BoardError message={`Could not list tools. ${toolsError}`} /> : null}
      {error ? <BoardError message={error} /> : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={starting}>
          {starting ? 'Starting…' : 'Start run'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={drafts.length >= MAX_AGENTS}
          onClick={() => setDrafts([...drafts, emptyAgentDraft(drafts)])}
        >
          <Plus className="h-3.5 w-3.5" />
          Add agent
        </Button>
        {onCancel ? (
          <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  )
}
