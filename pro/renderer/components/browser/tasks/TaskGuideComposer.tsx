import React, { useEffect, useState } from 'react'
import {
  TASK_GUIDE_ATTACHMENT_ACCEPT,
  TASK_GUIDE_MAX_TEXT_CHARS,
  type TaskGuideAttachmentInput
} from '@offgrid/core/shared/task-guidance'

/** Send guidance to a running task. The main process decides whether the task can take it. */
export function TaskGuideComposer({ taskId }: { taskId: string }): React.JSX.Element {
  const [text, setText] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [available, setAvailable] = useState(false)
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState<{ text: string; failed: boolean } | null>(null)

  useEffect(() => {
    let alive = true
    setAvailable(false)
    setNotice(null)
    void Promise.resolve(window.api.tasks?.guideAvailability(taskId))
      .then((result) => {
        if (!alive || !result) return
        setAvailable(result.available)
        if (!result.available && result.reason) setNotice({ text: result.reason, failed: false })
      })
      .catch(() => {
        if (alive) setNotice({ text: 'Guidance is not available right now.', failed: true })
      })
    return () => {
      alive = false
    }
  }, [taskId])

  const canSend = available && !sending && (text.trim().length > 0 || files.length > 0)

  const send = async (): Promise<void> => {
    if (!canSend) return
    setSending(true)
    setNotice(null)
    try {
      const attachments: TaskGuideAttachmentInput[] = await Promise.all(
        files.map(async (file) => ({
          name: file.name,
          mimeType: file.type,
          bytes: await file.arrayBuffer()
        }))
      )
      const result = await window.api.tasks?.guideTask(taskId, {
        text,
        ...(attachments.length ? { attachments } : {})
      })
      if (result?.accepted) {
        setText('')
        setFiles([])
        setNotice({ text: 'Guidance accepted. Applying it to the next decision.', failed: false })
      } else {
        setNotice({ text: result?.reason ?? 'The guidance was not accepted.', failed: true })
      }
    } catch {
      setNotice({ text: 'The guidance could not be sent.', failed: true })
    } finally {
      setSending(false)
    }
  }

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        void send()
      }}
    >
      <textarea
        aria-label="Task guidance"
        value={text}
        maxLength={TASK_GUIDE_MAX_TEXT_CHARS}
        disabled={!available || sending}
        onChange={(event) => setText(event.target.value)}
        placeholder="Guide the next step"
        rows={2}
        className="w-full rounded-md border border-neutral-800 bg-neutral-900/70 p-2 text-xs text-neutral-100"
      />
      <div className="flex items-center justify-between gap-2">
        <input
          type="file"
          multiple
          aria-label="Attach guidance files"
          accept={TASK_GUIDE_ATTACHMENT_ACCEPT}
          disabled={!available || sending}
          onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
          className="min-w-0 text-[11px] text-neutral-400"
        />
        <button
          type="submit"
          aria-label="Send task guidance"
          disabled={!canSend}
          className="shrink-0 rounded border border-neutral-800 px-2 py-0.5 text-[11px] text-neutral-200 disabled:opacity-40"
        >
          Send
        </button>
      </div>
      {notice ? (
        <p
          role={notice.failed ? 'alert' : 'status'}
          className={`text-[11px] ${notice.failed ? 'text-red-400' : 'text-neutral-400'}`}
        >
          {notice.text}
        </p>
      ) : null}
    </form>
  )
}
