import { Pause, Play, Stop } from '@phosphor-icons/react'
import { Button } from '@renderer/components/ui/button'
import type { BoardSnapshot } from '../../shared/board'
import { reachedTurnLimit, RUN_STATE_LABELS, runStatusDetail } from './boardText'
import { PANEL_CLASS } from './styles'

export function RunControls({
  snapshot,
  projectName,
  onStop,
  onResume,
  onSetAgentPaused
}: {
  snapshot: BoardSnapshot
  projectName: string | null
  onStop: () => void
  onResume: () => void
  onSetAgentPaused: (agentId: string, paused: boolean) => void
}): React.JSX.Element {
  const { run, pausedAgentIds, generatingAgentId } = snapshot
  const stopped = run.state === 'stopped'
  const generating = run.agents.find((agent) => agent.id === generatingAgentId)

  return (
    <section aria-label="Run controls" className={`space-y-3 p-3 ${PANEL_CLASS}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-sm font-medium text-neutral-100">{run.goal}</h2>
          {projectName ? <p className="text-xs text-neutral-500">Project: {projectName}</p> : null}
          <p role="status" className="mt-1 text-xs text-neutral-300">
            <span className="font-medium">{RUN_STATE_LABELS[run.state]}.</span>{' '}
            <span>{runStatusDetail(run)}</span>
            {generating ? <span> {generating.name} is writing…</span> : null}
          </p>
        </div>
        {stopped ? null : (
          <div className="flex gap-2">
            {run.state === 'paused' ? (
              <Button size="sm" disabled={reachedTurnLimit(run)} onClick={onResume}>
                <Play className="h-3.5 w-3.5" />
                Resume
              </Button>
            ) : null}
            <Button size="sm" variant="secondary" onClick={onStop}>
              <Stop weight="fill" className="h-3.5 w-3.5 text-red-400" />
              Stop
            </Button>
          </div>
        )}
      </div>

      <ul aria-label="Agents" className="flex flex-wrap gap-2">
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
              {agent.id === generatingAgentId ? (
                <span className="text-emerald-400">Writing</span>
              ) : null}
              {paused ? <span className="text-neutral-400">Paused</span> : null}
              {stopped ? null : (
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`${action} ${agent.name}`}
                  disabled={reachedTurnLimit(run)}
                  onClick={() => onSetAgentPaused(agent.id, !paused)}
                >
                  {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                  {action}
                </Button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
