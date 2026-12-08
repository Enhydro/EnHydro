import { useState } from 'react'
import { Trash } from '@phosphor-icons/react'
import type { BoardRun } from '../../shared/board'
import { RUN_STATE_LABELS } from './boardText'

/** The confirmation that replaces a run's row while the user decides whether to delete it. */
function DeleteConfirm({
  goal,
  deleting,
  onConfirm,
  onCancel
}: {
  goal: string
  deleting: boolean
  onConfirm: () => void
  onCancel: () => void
}): React.JSX.Element {
  return (
    <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-neutral-100">
      <p className="mb-1 truncate font-medium">{goal}</p>
      <p className="mb-2">Delete this board and its messages?</p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={deleting}
          onClick={onConfirm}
          className="rounded-md bg-red-600 px-2 py-1 font-medium text-white hover:bg-red-500 disabled:opacity-60"
        >
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={onCancel}
          className="rounded-md border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-600 disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

export function RunList({
  runs,
  selectedId,
  onSelect,
  onDelete
}: {
  runs: readonly BoardRun[]
  selectedId: string | null
  onSelect: (runId: string) => void
  /** Deletes the run and reports its own failures; it settles once the attempt is over. */
  onDelete: (runId: string) => Promise<void>
}): React.JSX.Element {
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const confirmDelete = async (runId: string): Promise<void> => {
    setDeleting(true)
    try {
      await onDelete(runId)
    } finally {
      setDeleting(false)
      setConfirmingId(null)
    }
  }

  return (
    <ul aria-label="Board runs" className="space-y-1.5">
      {runs.map((run) => (
        <li key={run.id}>
          {run.id === confirmingId ? (
            <DeleteConfirm
              goal={run.goal}
              deleting={deleting}
              onConfirm={() => void confirmDelete(run.id)}
              onCancel={() => setConfirmingId(null)}
            />
          ) : (
            <div className="flex items-stretch gap-1">
              <button
                type="button"
                aria-current={run.id === selectedId ? 'true' : undefined}
                onClick={() => onSelect(run.id)}
                className={`min-w-0 flex-1 rounded-lg border px-3 py-2 text-left transition-colors ${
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
              <button
                type="button"
                aria-label="Delete board"
                title={run.goal}
                disabled={deleting}
                onClick={() => setConfirmingId(run.id)}
                className="shrink-0 rounded-lg border border-neutral-800 px-2 text-neutral-500 transition-colors hover:border-red-500/40 hover:text-red-400 disabled:opacity-60"
              >
                <Trash className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
