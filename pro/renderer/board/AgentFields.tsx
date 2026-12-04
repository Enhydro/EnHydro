import { Trash } from '@phosphor-icons/react'
import { Button } from '@renderer/components/ui/button'
import type { BoardToolInfo } from '../../shared/board'
import type { AgentDraft, AgentSetup } from './agentDrafts'
import { CUSTOM_JOB_ID, JOBS } from './jobs'
import { ToolPicker } from './ToolPicker'
import { FIELD_CLASS, PANEL_CLASS } from './styles'

export function AgentFields({
  position,
  draft,
  tools,
  onChange,
  onPickJob,
  onRemove
}: {
  position: number
  draft: AgentDraft
  tools: readonly BoardToolInfo[]
  onChange: (change: Partial<AgentSetup>) => void
  onPickJob: (jobId: string) => void
  /** Absent when the run cannot do with fewer agents. */
  onRemove?: () => void
}): React.JSX.Element {
  const id = `board-agent-${draft.key}`
  return (
    <fieldset className={`space-y-2 p-3 ${PANEL_CLASS}`}>
      <legend className="px-1 text-xs text-neutral-400">Agent {position}</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label htmlFor={`${id}-job`} className="space-y-1 text-xs text-neutral-300">
          <span className="block">Job</span>
          <select
            id={`${id}-job`}
            value={draft.jobId}
            onChange={(event) => onPickJob(event.target.value)}
            className={FIELD_CLASS}
          >
            {JOBS.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
            <option value={CUSTOM_JOB_ID}>Custom job…</option>
          </select>
        </label>
        <label htmlFor={`${id}-name`} className="space-y-1 text-xs text-neutral-300">
          <span className="block">Name</span>
          <input
            id={`${id}-name`}
            type="text"
            required
            value={draft.name}
            onChange={(event) => onChange({ name: event.target.value })}
            className={FIELD_CLASS}
          />
        </label>
      </div>
      <label htmlFor={`${id}-role`} className="block space-y-1 text-xs text-neutral-300">
        <span className="block">Job description</span>
        <input
          id={`${id}-role`}
          type="text"
          value={draft.role}
          onChange={(event) => onChange({ role: event.target.value })}
          placeholder="What does this agent do?"
          className={FIELD_CLASS}
        />
      </label>
      <label htmlFor={`${id}-instructions`} className="block space-y-1 text-xs text-neutral-300">
        <span className="block">Instructions</span>
        <textarea
          id={`${id}-instructions`}
          rows={2}
          value={draft.instructions}
          onChange={(event) => onChange({ instructions: event.target.value })}
          className={`resize-y ${FIELD_CLASS}`}
        />
      </label>
      <ToolPicker
        tools={tools}
        picked={draft.tools}
        onChange={(picked) => onChange({ tools: picked })}
      />
      {onRemove ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-label={`Remove agent ${position}`}
          onClick={onRemove}
        >
          <Trash className="h-3.5 w-3.5" />
          Remove
        </Button>
      ) : null}
    </fieldset>
  )
}
