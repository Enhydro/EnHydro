import React, { useState } from 'react'
import type { TaskSession } from '@offgrid/core/renderer/src/lib/task-session-store'

type ControlCommand = 'pause' | 'resume' | 'takeover' | 'stop'

const LIVE = new Set<TaskSession['status']>(['running', 'paused', 'waiting', 'reconnecting'])

function isLiveTask(task: TaskSession): boolean {
  return LIVE.has(task.status)
}

const LABELS: Record<ControlCommand, string> = {
  pause: 'Pause',
  resume: 'Resume',
  takeover: 'Take over',
  stop: 'Stop'
}

/** Controls for a live task. They send intents to the task's owner in the main process; the
 *  status shown here only changes when that owner publishes it. */
export function TaskControls({ task }: { task: TaskSession }): React.JSX.Element | null {
  const [error, setError] = useState<string | null>(null)
  if (!isLiveTask(task) || !window.api.vision?.control) return null

  const send = async (command: ControlCommand): Promise<void> => {
    setError(null)
    try {
      const accepted = await window.api.vision?.control(command, task.taskId)
      if (!accepted) setError('The task could not apply this control.')
    } catch {
      setError('The task could not be reached.')
    }
  }

  const commands: ControlCommand[] =
    task.status === 'paused' || task.status === 'waiting'
      ? ['resume', 'stop']
      : ['pause', 'takeover', 'stop']

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {commands.map((command) => (
        <button
          key={command}
          type="button"
          onClick={() => void send(command)}
          className="rounded border border-neutral-800 px-2 py-0.5 text-[11px] text-neutral-300 hover:border-neutral-700 hover:text-white"
        >
          {LABELS[command]}
        </button>
      ))}
      {error ? (
        <p role="alert" className="text-[11px] text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  )
}
