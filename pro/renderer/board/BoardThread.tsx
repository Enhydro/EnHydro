import { useEffect, useRef } from 'react'
import type { BoardMessage, BoardRun } from '../../shared/board'
import { messageAuthor, messageTone, type MessageTone } from './boardText'
import { PANEL_CLASS } from './styles'

const TONE_CLASSES: Record<MessageTone, string> = {
  user: 'border-emerald-500/40 bg-emerald-500/10',
  agent: 'border-neutral-800 bg-neutral-950/70',
  tool: 'border-neutral-800 bg-neutral-900/60 text-neutral-400',
  'failed-turn': 'border-red-500/40 bg-red-500/10',
  notice: 'border-dashed border-neutral-700'
}

/** How close to the end, in pixels, still counts as following the thread. */
const FOLLOW_DISTANCE = 80

export function BoardThread({
  run,
  messages
}: {
  run: BoardRun
  messages: readonly BoardMessage[]
}): React.JSX.Element {
  const scroller = useRef<HTMLDivElement>(null)
  const following = useRef(true)

  useEffect(() => {
    const element = scroller.current
    if (element && following.current) element.scrollTop = element.scrollHeight
  }, [messages.length])

  return (
    <div
      ref={scroller}
      role="log"
      aria-label="Board messages"
      tabIndex={0}
      onScroll={(event) => {
        const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
        following.current = scrollHeight - scrollTop - clientHeight < FOLLOW_DISTANCE
      }}
      className={`min-h-40 flex-1 space-y-2 overflow-y-auto p-3 ${PANEL_CLASS}`}
    >
      {messages.length === 0 ? (
        <p className="text-xs text-neutral-500">No messages yet.</p>
      ) : (
        messages.map((message) => {
          const tone = messageTone(message)
          return (
            <article
              key={message.id}
              data-tone={tone}
              className={`rounded-lg border px-3 py-2 ${TONE_CLASSES[tone]}`}
            >
              <header className="flex items-baseline justify-between gap-3 text-[11px]">
                <span className="font-medium text-neutral-200">{messageAuthor(message, run)}</span>
                <time
                  dateTime={new Date(message.createdAt).toISOString()}
                  className="text-neutral-500"
                >
                  {new Date(message.createdAt).toLocaleTimeString()}
                </time>
              </header>
              <p
                className={`mt-1 whitespace-pre-wrap break-words ${
                  tone === 'tool'
                    ? 'max-h-32 overflow-y-auto font-mono text-xs text-neutral-400'
                    : 'text-sm text-neutral-100'
                }`}
              >
                {message.text}
              </p>
            </article>
          )
        })
      )}
    </div>
  )
}
