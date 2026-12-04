import { useCallback, useState } from 'react'
import { boardApi, boardErrorMessage } from './boardApi'
import { BoardError } from './BoardError'
import { reachedTurnLimit } from './boardText'
import { BoardThread } from './BoardThread'
import { PostBox } from './PostBox'
import { RunControls } from './RunControls'
import { useBoardQuery } from './useBoardQuery'
import type { ProjectOption } from './useProjects'

/** One run: its controls, its thread and, on a project board, the user's post box. */
export function RunView({
  runId,
  projects
}: {
  runId: string
  projects: readonly ProjectOption[]
}): React.JSX.Element {
  const query = useCallback(() => boardApi.get(runId), [runId])
  const { data: snapshot, error, reload } = useBoardQuery(query, runId)
  const [actionError, setActionError] = useState<string | null>(null)

  const act = async (action: () => Promise<unknown>): Promise<boolean> => {
    setActionError(null)
    try {
      await action()
    } catch (failure) {
      console.error('[board] action failed', failure)
      setActionError(boardErrorMessage(failure))
      return false
    }
    await reload()
    return true
  }

  const loadError = error ? (
    <BoardError message={`Could not load this run. ${error}`} onRetry={() => void reload()} />
  ) : null

  if (!snapshot) {
    if (loadError) return loadError
    return (
      <p className="text-sm text-neutral-500">
        {snapshot === null ? 'This run no longer exists.' : 'Loading run…'}
      </p>
    )
  }

  const { run, messages } = snapshot
  const project = projects.find((option) => option.id === run.projectId)
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <RunControls
        snapshot={snapshot}
        projectName={run.projectId === null ? null : (project?.name ?? 'Unknown project')}
        onStop={() => void act(() => boardApi.stop(runId))}
        onResume={() => void act(() => boardApi.resume(runId))}
        onSetAgentPaused={(agentId, paused) =>
          void act(() => boardApi.setAgentPaused(runId, agentId, paused))
        }
      />
      {loadError}
      {actionError ? <BoardError message={actionError} /> : null}
      <BoardThread run={run} messages={messages} />
      {run.state === 'stopped' ? (
        <p className="text-xs text-neutral-500">This run is stopped and takes no more posts.</p>
      ) : run.projectId === null ? (
        <p className="text-xs text-neutral-500">
          View only: this board has no project, so only the agents post.
        </p>
      ) : (
        <PostBox
          agents={run.agents}
          disabled={reachedTurnLimit(run)}
          onPost={(text) => act(() => boardApi.post(runId, text))}
        />
      )}
    </div>
  )
}
