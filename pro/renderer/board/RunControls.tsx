import { Pause, Play, Stop } from '@phosphor-icons/react'
import { Button } from '@renderer/components/ui/button'
import { useLabels } from '@renderer/lib/labels'
import { boardOutputTokens, type BoardSnapshot } from '../../shared/board'
import { reachedRunLimit, RUN_STATE_LABELS, runStatusDetail } from './boardText'
import { FIELD_CLASS, PANEL_CLASS } from './styles'
import { boardModelName, useBoardModels, type BoardModelOption } from './useBoardModels'

export function RunControls({
  snapshot,
  models: providedModels,
  compactRoster,
  projectName,
  onStop,
  onResume,
  onSetAgentPaused,
  onSetAgentModel
}: {
  snapshot: BoardSnapshot
  models?: readonly BoardModelOption[]
  compactRoster: boolean
  projectName: string | null
  onStop: () => void
  onResume: (continuous?: true) => void
  onSetAgentPaused: (agentId: string, paused: boolean) => void
  onSetAgentModel: (agentId: string, model: string | null) => void
}): React.JSX.Element {
  const labels = useLabels()
  const { run, messages, pausedAgentIds, generatingAgentId, loadingModel } = snapshot
  const stopped = run.state === 'stopped'
  const canChangeModel = run.state !== 'running' && run.pauseReason !== 'needs-approval'
  const { models: fetchedModels } = useBoardModels(
    !providedModels && (canChangeModel || run.agents.some((agent) => agent.model !== null))
  )
  const models = providedModels ?? fetchedModels
  const generating = run.agents.find((agent) => agent.id === generatingAgentId)
  const usage = boardOutputTokens(messages)
  const estimate = messages.some((message) => message.estimatedTokens)
  const limit = run.limits.maxOutputTokens
  const usageLabel = `${estimate ? 'About ' : ''}${usage.toLocaleString()}${
    limit === null ? '' : ` / ${limit.toLocaleString()}`
  } output tokens`

  const roster = (
    <ul aria-label={labels.agents} className="flex flex-wrap gap-2">
      {run.agents.map((agent) => {
        const paused = pausedAgentIds.includes(agent.id)
        const action = paused ? 'Unpause' : 'Pause'
        return (
          <li
            key={agent.id}
            className="flex items-center gap-2 rounded-lg border border-neutral-800 px-2.5 py-1 text-xs"
          >
            <span className="font-medium text-neutral-200">{agent.name}</span>
            {agent.role ? <span className="text-neutral-500">{agent.role}</span> : null}
            {agent.moderator ? <span className="text-neutral-400">{labels.moderator}</span> : null}
            {canChangeModel ? (
              <select
                aria-label={`Model for ${agent.name}`}
                value={agent.model ?? ''}
                className={`max-w-56 ${FIELD_CLASS}`}
                onChange={(event) => onSetAgentModel(agent.id, event.target.value || null)}
              >
                <option value="">Active Chat model</option>
                {agent.model && !models.some(({ id }) => id === agent.model) ? (
                  <option value={agent.model}>{agent.model}</option>
                ) : null}
                {models.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            ) : agent.model ? (
              <span className="text-neutral-500">{boardModelName(models, agent.model)}</span>
            ) : null}
            {agent.id === generatingAgentId ? (
              <span className="text-emerald-400">{loadingModel ? 'Loading' : 'Writing'}</span>
            ) : null}
            {paused ? <span className="text-neutral-400">Paused</span> : null}
            <Button
              size="sm"
              variant="ghost"
              aria-label={`${action} ${agent.name}`}
              disabled={reachedRunLimit(run)}
              onClick={() => onSetAgentPaused(agent.id, !paused)}
            >
              {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              {action}
            </Button>
          </li>
        )
      })}
    </ul>
  )

  return (
    <section aria-label="Run controls" className={`space-y-3 p-3 ${PANEL_CLASS}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-sm font-medium text-neutral-100">{run.goal}</h2>
          {projectName ? (
            <p className="text-xs text-neutral-500">{`${labels.project}: ${projectName}`}</p>
          ) : null}
          <p role="status" className="mt-1 text-xs text-neutral-300">
            <span className="font-medium">{RUN_STATE_LABELS[run.state]}.</span>{' '}
            <span>{runStatusDetail(run)}</span>
            {generating ? (
              <span>
                {' '}
                {loadingModel
                  ? `Loading ${generating.model ? boardModelName(models, generating.model) : 'model'} for ${generating.name}…`
                  : `${generating.name} is writing…`}
              </span>
            ) : null}
          </p>
          <p className="text-xs text-neutral-400">
            {usageLabel}
            {run.limits.continuous ? ' · Continuous run' : ''}
          </p>
        </div>
        {stopped ? (
          <Button
            size="sm"
            disabled={limit !== null && usage >= limit}
            onClick={() => onResume(true)}
          >
            <Play className="h-3.5 w-3.5" />
            Continue run
          </Button>
        ) : (
          <div className="flex gap-2">
            {run.state === 'paused' ? (
              <Button size="sm" disabled={reachedRunLimit(run)} onClick={() => onResume()}>
                <Play className="h-3.5 w-3.5" />
                Resume
              </Button>
            ) : null}
            {run.state === 'paused' &&
            (run.pauseReason === 'needs-user' || run.pauseReason === 'turn-limit') ? (
              <Button size="sm" variant="secondary" onClick={() => onResume(true)}>
                Continue until stopped
              </Button>
            ) : null}
            <Button size="sm" variant="secondary" onClick={onStop}>
              <Stop weight="fill" className="h-3.5 w-3.5 text-red-400" />
              Stop
            </Button>
          </div>
        )}
      </div>

      {compactRoster ? (
        <details>
          <summary className="w-fit cursor-pointer rounded-sm text-xs text-neutral-300">
            Manage {run.agents.length} participants
          </summary>
          <div className="mt-2">{roster}</div>
        </details>
      ) : (
        roster
      )}
    </section>
  )
}
