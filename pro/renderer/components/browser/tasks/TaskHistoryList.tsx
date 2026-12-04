import React, { useState } from 'react'
import type { TaskSession } from '@offgrid/core/renderer/src/lib/task-session-store'
import { TaskControls } from './TaskControls'

export interface TaskHistoryListProps {
  tasks: TaskSession[]
  /** The task highlighted as current. */
  active?: TaskSession | null
  expandedTaskId: string | null
  onOpenDetails: (task: TaskSession) => void
  onCloseDetails: () => void
  onRetryStarted: (taskId: string) => void
}

function TaskDetails({
  task,
  onClose,
  onRetryStarted
}: {
  task: TaskSession
  onClose: () => void
  onRetryStarted: (taskId: string) => void
}): React.JSX.Element {
  const [error, setError] = useState<string | null>(null)
  const canRetry =
    (task.status === 'failed' || task.status === 'stopped') && Boolean(window.api.tasks)

  const retry = async (): Promise<void> => {
    setError(null)
    try {
      const result = await window.api.tasks?.retry(task.taskId)
      if (result?.available) onRetryStarted(result.taskId ?? task.taskId)
      else setError(result?.reason ?? 'This task cannot be retried.')
    } catch {
      setError('The retry could not be started.')
    }
  }

  return (
    <div className="space-y-2 border-t border-neutral-800 px-3 py-2 text-xs text-neutral-300">
      {task.summary ? <p>{task.summary}</p> : null}
      {task.steps.length > 0 ? (
        <ol className="list-decimal space-y-1 pl-4">
          {task.steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      ) : null}
      <div className="flex gap-1.5">
        {canRetry ? (
          <button
            type="button"
            onClick={() => void retry()}
            className="rounded border border-neutral-800 px-2 py-0.5 text-[11px]"
          >
            Retry
          </button>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-neutral-800 px-2 py-0.5 text-[11px]"
        >
          Close details
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-[11px] text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** One row per task, newest first as supplied, with live controls and expandable details. */
export function TaskHistoryList({
  tasks,
  active,
  expandedTaskId,
  onOpenDetails,
  onCloseDetails,
  onRetryStarted
}: TaskHistoryListProps): React.JSX.Element {
  return (
    <ul className="space-y-2">
      {tasks.map((task) => (
        <li
          key={task.taskId}
          aria-current={active?.taskId === task.taskId ? 'true' : undefined}
          className="rounded-lg border border-neutral-800 bg-neutral-900/40"
        >
          <button
            type="button"
            data-testid={`task-tab-${task.taskId}`}
            aria-expanded={expandedTaskId === task.taskId}
            onClick={() => onOpenDetails(task)}
            className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-neutral-900"
          >
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium text-neutral-100">
                {task.title}
              </span>
              <span className="mt-0.5 block text-[11px] text-neutral-500">
                {task.kind === 'web_use' ? 'Web Use' : 'Computer Use'}
              </span>
            </span>
            <span className="shrink-0 rounded-full border border-neutral-700 px-2 py-0.5 text-[10px] uppercase tracking-wide text-neutral-300">
              {task.status}
            </span>
          </button>
          <div className="px-3 empty:hidden [&:has(*)]:pb-2">
            <TaskControls task={task} />
          </div>
          {expandedTaskId === task.taskId ? (
            <TaskDetails task={task} onClose={onCloseDetails} onRetryStarted={onRetryStarted} />
          ) : null}
        </li>
      ))}
    </ul>
  )
}
