import type { BoardRun } from '../../shared/board'
import { RUN_STATE_LABELS } from './boardText'

export function RunList({
  runs,
  selectedId,
  onSelect
}: {
  runs: readonly BoardRun[]
  selectedId: string | null
  onSelect: (runId: string) => void
}): React.JSX.Element {
  return (
    <ul aria-label="Board runs" className="space-y-1.5">
      {runs.map((run) => (
        <li key={run.id}>
          <button
            type="button"
            aria-current={run.id === selectedId ? 'true' : undefined}
            onClick={() => onSelect(run.id)}
            className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
              run.id === selectedId
                ? 'border-emerald-500/40 bg-emerald-500/10 text-neutral-100'
                : 'border-neutral-800 bg-neutral-900/40 text-neutral-300 hover:border-neutral-700'
            }`}
          >
            <span className="block truncate text-xs font-medium">{run.goal}</span>
            <span className="block text-[11px] text-neutral-500">
              {RUN_STATE_LABELS[run.state]} · {new Date(run.startedAt).toLocaleString()}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
