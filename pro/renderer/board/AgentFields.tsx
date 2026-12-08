import { useEffect, useState } from 'react'
import { Trash } from '@phosphor-icons/react'
import { Button } from '@renderer/components/ui/button'
import { useLabels } from '@renderer/lib/labels'
import type { BoardToolInfo } from '../../shared/board'
import type { AgentDraft, AgentSetup } from './agentDrafts'
import { CUSTOM_JOB_ID, findJob, JOBS } from './jobs'
import { SkillPicker } from './SkillPicker'
import { ToolPicker } from './ToolPicker'
import { FIELD_CLASS, PANEL_CLASS } from './styles'
import type { InstalledSkill } from './useInstalledSkills'
import type { BoardModelOption } from './useBoardModels'

const AUTOMATIC_MODEL = 'automatic'

export function AgentFields({
  position,
  draft,
  models,
  defaultModel,
  tools,
  skills,
  onChange,
  onPickJob,
  onRemove
}: {
  position: number
  draft: AgentDraft
  models: readonly BoardModelOption[]
  defaultModel: BoardModelOption | undefined
  tools: readonly BoardToolInfo[]
  skills: readonly InstalledSkill[]
  onChange: (change: Partial<AgentSetup>) => void
  onPickJob: (jobId: string) => void
  /** Absent when the run cannot do with fewer agents. */
  onRemove?: () => void
}): React.JSX.Element {
  const labels = useLabels()
  const id = `board-agent-${draft.key}`
  const [computeTag, setComputeTag] = useState<'local' | 'local GPU' | 'local CPU'>('local')

  useEffect(() => {
    let active = true
    const refresh = (): void => {
      const desktopApi = window.api as Partial<typeof window.api>
      void (desktopApi.getLlmSettings?.().catch(() => null) ?? Promise.resolve(null)).then(
        (llm) => {
          if (!active || !llm) return
          if (llm.gpuPlacement === 'manual') {
            setComputeTag((llm.gpuLayers ?? 99) === 0 ? 'local CPU' : 'local GPU')
          } else {
            setComputeTag('local')
          }
        }
      )
    }
    refresh()
    window.addEventListener('board:compute-changed', refresh)
    return () => {
      active = false
      window.removeEventListener('board:compute-changed', refresh)
    }
  }, [])
  const suited = findJob(draft.jobId)?.suggestedTools ?? []
  const suggested = tools.filter((tool) => suited.includes(tool.name)).map((tool) => tool.title)
  return (
    <fieldset className={`space-y-2 p-3 ${PANEL_CLASS}`}>
      <legend className="px-1 text-xs text-neutral-400">{`${labels.agent} ${position}`}</legend>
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
      <label htmlFor={`${id}-model`} className="block space-y-1 text-xs text-neutral-300">
        <span className="block">Model</span>
        <select
          id={`${id}-model`}
          value={draft.model === undefined ? AUTOMATIC_MODEL : (draft.model ?? '')}
          onChange={(event) =>
            onChange({
              model: event.target.value === AUTOMATIC_MODEL ? undefined : event.target.value || null
            })
          }
          className={FIELD_CLASS}
        >
          <option value={AUTOMATIC_MODEL}>
            {defaultModel ? `Automatic (${defaultModel.name})` : 'Automatic (Active Chat model)'}
          </option>
          <option value="">Active Chat model</option>
          {models.map(({ id, name }) => (
            <option key={id} value={id}>{`${name} (${computeTag})`}</option>
          ))}
        </select>
      </label>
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
      {suggested.length > 0 ? (
        <p className="text-[11px] text-neutral-500">
          {`Suggested for this job: ${suggested.join(', ')}`}
        </p>
      ) : null}
      <ToolPicker
        tools={tools}
        picked={draft.tools}
        onChange={(picked) => onChange({ tools: picked })}
      />
      <SkillPicker
        skills={skills}
        picked={draft.skills}
        onChange={(picked) => onChange({ skills: picked })}
      />
      {onRemove ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-label={`Remove ${labels.agent.toLowerCase()} ${position}`}
          onClick={onRemove}
        >
          <Trash className="h-3.5 w-3.5" />
          Remove
        </Button>
      ) : null}
    </fieldset>
  )
}
