import { Trash } from '@phosphor-icons/react'
import { Button } from '@renderer/components/ui/button'
import type { AgentDraft, AgentSetup } from './agentDrafts'
import { FIELD_CLASS, PANEL_CLASS } from './styles'

export function AgentFields({
  position,
  draft,
  onChange,
  onRemove
}: {
  position: number
  draft: AgentDraft
  onChange: (change: Partial<AgentSetup>) => void
  /** Absent when the run cannot do with fewer agents. */
  onRemove?: () => void
}): React.JSX.Element {
  const id = `board-agent-${draft.key}`
  return (
    <fieldset className={`space-y-2 p-3 ${PANEL_CLASS}`}>
      <legend className="px-1 text-xs text-neutral-400">Agent {position}</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
        <label htmlFor={`${id}-role`} className="space-y-1 text-xs text-neutral-300">
          <span className="block">Role</span>
          <input
            id={`${id}-role`}
            type="text"
            value={draft.role}
            onChange={(event) => onChange({ role: event.target.value })}
            className={FIELD_CLASS}
          />
        </label>
      </div>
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
