import { useState } from 'react'
import { Gear, Plus } from '@phosphor-icons/react'
import { PageShell } from '@renderer/components/PageShell'
import { useLabels } from '@renderer/lib/labels'
import { Button } from '@renderer/components/ui/button'
import { boardApi, boardErrorMessage } from '../board/boardApi'
import { BoardError } from '../board/BoardError'
import { BoardSettingsDialog } from '../board/BoardSettingsPanel'
import { NewRunForm } from '../board/NewRunForm'
import { RunList } from '../board/RunList'
import { RunView } from '../board/RunView'
import { useBoardQuery } from '../board/useBoardQuery'
import { useProjects } from '../board/useProjects'

export function BoardScreen({
  onOpenChat
}: {
  onOpenChat?: (conversationId: string) => void
}): React.JSX.Element {
  const { data: runs, error, reload } = useBoardQuery(boardApi.list, null)
  const { projects, error: projectsError } = useProjects()
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const selectedId = pickedId ?? runs?.[0]?.id ?? null
  const labels = useLabels()
  const showForm = creating || (runs !== undefined && selectedId === null)

  const deleteRun = async (runId: string): Promise<void> => {
    setDeleteError(null)
    try {
      await boardApi.delete(runId)
      await reload()
      setPickedId((current) => (current === runId ? null : current))
    } catch (failure) {
      console.error('[board] could not delete a run', failure)
      setDeleteError(boardErrorMessage(failure))
    }
  }

  return (
    <PageShell
      title={labels.board}
      fill
      actions={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            aria-label="Board settings"
            onClick={() => setSettingsOpen(true)}
          >
            <Gear className="h-4 w-4" />
            Settings
          </Button>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" />
            New run
          </Button>
        </div>
      }
    >
      {error ? (
        <div className="mb-3">
          <BoardError message={`Could not load runs. ${error}`} onRetry={() => void reload()} />
        </div>
      ) : null}
      {deleteError ? (
        <div className="mb-3">
          <BoardError message={`Could not delete the board. ${deleteError}`} />
        </div>
      ) : null}
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-4 lg:grid-cols-[13rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] 2xl:grid-cols-[15rem_minmax(0,1fr)]">
        <aside
          aria-label="Run history"
          className="max-h-40 overflow-y-auto lg:max-h-none lg:border-r lg:border-neutral-800 lg:pr-3"
        >
          <h2 className="mb-2 px-2 text-xs font-semibold text-neutral-300">Runs</h2>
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
              onDelete={deleteRun}
            />
          )}
        </aside>
        <div className="min-h-0 min-w-0 overflow-y-auto">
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
            <RunView
              key={selectedId}
              runId={selectedId}
              projects={projects}
              onOpenChat={onOpenChat}
            />
          ) : null}
        </div>
      </div>
      <BoardSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </PageShell>
  )
}
