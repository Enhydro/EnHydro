import { ChatMarkdown } from '@renderer/components/ChatMarkdown'
import { useLabels } from '@renderer/lib/labels'
import type { BoardMessage, BoardRun } from '../../shared/board'
import { messageAuthor, messageTone } from './boardText'
import { PANEL_CLASS } from './styles'

/** The posts the user pinned, kept in view above the thread. */
export function PinnedPosts({
  run,
  messages
}: {
  run: BoardRun
  messages: readonly BoardMessage[]
}): React.JSX.Element | null {
  const { you } = useLabels()
  const pinned = messages.filter((message) => message.pinned)
  if (pinned.length === 0) return null
  return (
    <section
      aria-label="Pinned decisions"
      className={`max-h-40 space-y-1 overflow-y-auto p-3 ${PANEL_CLASS}`}
    >
      <h3 className="text-[11px] font-medium text-neutral-400">Pinned decisions</h3>
      <ul className="space-y-1">
        {pinned.map((message) => {
          const tone = messageTone(message)
          return (
            <li key={message.id} className="text-xs text-neutral-200">
              <span className="text-neutral-500">{messageAuthor(message, run, you)}: </span>
              {tone === 'user' || tone === 'agent' ? (
                <div className="break-words">
                  <ChatMarkdown content={message.text} />
                </div>
              ) : (
                <span className="whitespace-pre-wrap break-words">{message.text}</span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
