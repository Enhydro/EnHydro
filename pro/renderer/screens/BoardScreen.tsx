import { useState } from 'react'
import { Plus } from '@phosphor-icons/react'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'
import { boardApi } from '../board/boardApi'
import { BoardError } from '../board/BoardError'
import { NewRunForm } from '../board/NewRunForm'
import { RunList } from '../board/RunList'
import { RunView } from '../board/RunView'
import { useBoardQuery } from '../board/useBoardQuery'
import { useProjects } from '../board/useProjects'

export function BoardScreen(): React.JSX.Element {
  const { data: runs, error, reload } = useBoardQuery(boardApi.list, null)
  const { projects, error: projectsError } = useProjects()
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const selectedId = pickedId ?? runs?.[0]?.id ?? null
  const showForm = creating || (runs !== undefined && selectedId === null)

  return (
    <PageShell
      title="Board"
      description="Local agents work on a goal together, in one thread you can watch."
      fill
      actions={
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" />
          New run
        </Button>
      }
    >
      {error ? (
        <div className="mb-3">
          <BoardError message={`Could not load runs. ${error}`} onRetry={() => void reload()} />
        </div>
      ) : null}
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-5 lg:grid-cols-[260px_1fr] lg:grid-rows-[minmax(0,1fr)]">
        <aside className="max-h-40 overflow-y-auto lg:max-h-none">
          {runs === undefined ? (
            error ? null : (
              <p className="text-xs text-neutral-500">Loading runs…</p>
            )
          ) : runs.length === 0 ? (
            <p className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-4 text-xs text-neutral-500">
              No runs yet. Set a goal and start one.
            </p>
          ) : (
            <RunList
              runs={runs}
              selectedId={creating ? null : selectedId}
              onSelect={(runId) => {
                setPickedId(runId)
                setCreating(false)
              }}
            />
          )}
        </aside>
        <div className="min-h-0 overflow-y-auto">
          {showForm ? (
            <NewRunForm
              projects={projects}
              projectsError={projectsError}
              onStarted={(snapshot) => {
                setPickedId(snapshot.run.id)
                setCreating(false)
                void reload()
              }}
              onCancel={selectedId === null ? undefined : () => setCreating(false)}
            />
          ) : selectedId ? (
            <RunView key={selectedId} runId={selectedId} projects={projects} />
          ) : null}
        </div>
      </div>
    </PageShell>
  )
}
