import { useCallback, useEffect, useRef, useState } from 'react'
import { Tabs } from '@base-ui/react/tabs'
import { Button } from '@renderer/components/ui/button'
import { useBeeTheme } from '@renderer/lib/labels'
import { boardApi, boardErrorMessage } from './boardApi'
import { BoardError } from './BoardError'
import { reachedRunLimit } from './boardText'
import { BoardThread } from './BoardThread'
import { BoardConversationMap } from './BoardConversationMap'
import { PostBox } from './PostBox'
import { RunControls } from './RunControls'
import { useBoardModels } from './useBoardModels'
import { useBoardQuery } from './useBoardQuery'
import type { ProjectOption } from './useProjects'

/** One run: its controls, its thread and, on a project board, the user's post box. */
export function RunView({
  runId,
  projects,
  onOpenChat
}: {
  runId: string
  projects: readonly ProjectOption[]
  onOpenChat?: (conversationId: string) => void
}): React.JSX.Element {
  const query = useCallback(() => boardApi.get(runId), [runId])
  const { data: snapshot, error, reload } = useBoardQuery(query, runId)
  const [actionError, setActionError] = useState<string | null>(null)
  const [tab, setTab] = useState<'thread' | 'activity'>('thread')
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null)
  const { models } = useBoardModels(Boolean(snapshot))
  const jumpTarget = useRef<string | null>(null)
  const bee = useBeeTheme()

  useEffect(() => {
    if (tab !== 'thread' || !jumpTarget.current) return
    const message = document.getElementById(`board-message-${jumpTarget.current}`)
    jumpTarget.current = null
    message?.scrollIntoView({ block: 'nearest' })
    message?.focus({ preventScroll: true })
  }, [tab])

  const openPost = (id: string): void => {
    jumpTarget.current = id
    setHighlightedMessageId(id)
    setTab('thread')
  }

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
  const { conversationId } = run
  const project = projects.find((option) => option.id === run.projectId)
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <RunControls
        snapshot={snapshot}
        models={models}
        compactRoster={tab === 'activity'}
        projectName={run.projectId === null ? null : (project?.name ?? 'Unknown project')}
        onStop={() => void act(() => boardApi.stop(runId))}
        onResume={(continuous) => void act(() => boardApi.resume(runId, continuous))}
        onSetAgentPaused={(agentId, paused) =>
          void act(() => boardApi.setAgentPaused(runId, agentId, paused))
        }
        onSetAgentModel={(agentId, model) =>
          void act(() => boardApi.setAgentModel(runId, agentId, model))
        }
      />
      {loadError}
      {actionError ? <BoardError message={actionError} /> : null}
      {conversationId && onOpenChat ? (
        <Button
          size="sm"
          variant="secondary"
          className="self-start"
          onClick={() => onOpenChat(conversationId)}
        >
          Open linked chat
        </Button>
      ) : null}
      <Tabs.Root
        value={tab}
        onValueChange={(value) => {
          if (value === 'activity') setHighlightedMessageId(null)
          if (value === 'thread' || value === 'activity') setTab(value)
        }}
        className="board-run-tabs flex min-h-0 flex-1 flex-col gap-3"
      >
        <Tabs.List aria-label="Board views" className="board-run-tab-list">
          <Tabs.Tab value="thread">Thread</Tabs.Tab>
          <Tabs.Tab value="activity">{bee ? 'Hive' : 'Meeting Room'}</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel
          value="thread"
          keepMounted
          className="board-run-tab-panel flex min-h-0 flex-1 flex-col gap-3"
        >
          {tab === 'thread' ? (
            <BoardThread
              run={run}
              messages={messages}
              models={models}
              highlightedMessageId={highlightedMessageId}
              summary={snapshot.summary}
              onSetPinned={
                run.projectId === null
                  ? undefined
                  : (messageId, pinned) =>
                      void act(() => boardApi.setPinned(runId, messageId, pinned))
              }
            />
          ) : null}
          {run.state === 'stopped' ? (
            <p className="text-xs text-neutral-500">Continue the run to add more posts.</p>
          ) : conversationId ? (
            <p className="text-xs text-neutral-500">Send guidance from the linked chat.</p>
          ) : run.projectId === null ? (
            <p className="text-xs text-neutral-500">
              View only: this board has no project, so only the agents post.
            </p>
          ) : (
            <PostBox
              agents={run.agents}
              disabled={reachedRunLimit(run)}
              onPost={(text) => act(() => boardApi.post(runId, text))}
            />
          )}
        </Tabs.Panel>
        <Tabs.Panel value="activity" className="board-run-tab-panel min-h-0 flex-1 overflow-y-auto">
          <BoardConversationMap snapshot={snapshot} onOpenPost={openPost} />
        </Tabs.Panel>
      </Tabs.Root>
    </div>
  )
}
