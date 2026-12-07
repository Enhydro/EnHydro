import { useEffect, useRef } from 'react'
import { ChatMarkdown } from '@renderer/components/ChatMarkdown'
import { useLabels } from '@renderer/lib/labels'
import type { BoardMessage, BoardRun, BoardSummary } from '../../shared/board'
import { messageAuthor, messageTone, type MessageTone } from './boardText'
import { PinnedPosts } from './PinnedPosts'
import { RunSummary } from './RunSummary'
import { PANEL_CLASS } from './styles'
import { boardModelName, type BoardModelOption } from './useBoardModels'

const RECORD_CLASSES = 'border-neutral-800 bg-neutral-900/60 text-neutral-400'

const TONE_CLASSES: Record<MessageTone, string> = {
  user: 'border-emerald-500/40 bg-emerald-500/10',
  agent: 'border-neutral-800 bg-neutral-950/70',
  tool: RECORD_CLASSES,
  skill: RECORD_CLASSES,
  'failed-turn': 'border-red-500/40 bg-red-500/10',
  notice: 'border-dashed border-neutral-700'
}

/** How close to the end, in pixels, still counts as following the thread. */
const FOLLOW_DISTANCE = 80

/** Posts by people and agents are Markdown; tool, skill and notice records stay as written. */
function MessageBody({
  text,
  tone
}: Readonly<{ text: string; tone: MessageTone }>): React.JSX.Element {
  if (tone === 'user' || tone === 'agent') {
    return (
      <div className="mt-1 break-words text-sm text-neutral-100">
        <ChatMarkdown content={text} />
      </div>
    )
  }
  const isRecord = tone === 'tool' || tone === 'skill'
  return (
    <p
      className={`mt-1 whitespace-pre-wrap break-words ${
        isRecord
          ? 'max-h-32 overflow-y-auto font-mono text-xs text-neutral-400'
          : 'text-sm text-neutral-100'
      }`}
    >
      {text}
    </p>
  )
}

export function BoardThread({
  run,
  messages,
  models = [],
  highlightedMessageId,
  summary,
  onSetPinned
}: {
  run: BoardRun
  messages: readonly BoardMessage[]
  models?: readonly BoardModelOption[]
  highlightedMessageId: string | null
  summary?: BoardSummary
  /** Absent on a board whose posts cannot be pinned. */
  onSetPinned?: (messageId: string, pinned: boolean) => void
}): React.JSX.Element {
  const { you } = useLabels()
  const scroller = useRef<HTMLDivElement>(null)
  const following = useRef(true)
  const hasSummary = summary !== undefined

  useEffect(() => {
    const element = scroller.current
    if (element && following.current) element.scrollTop = element.scrollHeight
  }, [messages.length, hasSummary])

  return (
    <>
      <PinnedPosts run={run} messages={messages} />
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
                id={`board-message-${message.id}`}
                tabIndex={-1}
                data-tone={tone}
                data-highlighted={message.id === highlightedMessageId}
                className={`rounded-lg border px-3 py-2 data-[highlighted=true]:border-amber-400/75 data-[highlighted=true]:bg-amber-400/10 data-[highlighted=true]:ring-1 data-[highlighted=true]:ring-amber-400/40 ${TONE_CLASSES[tone]}`}
              >
                <header className="flex items-baseline justify-between gap-3 text-[11px]">
                  <span className="font-medium text-neutral-200">
                    {messageAuthor(message, run, you)}
                  </span>
                  <span className="flex items-baseline gap-2 text-neutral-500">
                    {message.model ? <span>{boardModelName(models, message.model)}</span> : null}
                    {message.tokens !== null ? (
                      <span>{`${message.estimatedTokens ? '≈' : ''}${message.tokens.toLocaleString()} tokens`}</span>
                    ) : null}
                    {onSetPinned && message.authorKind !== 'system' && tone !== 'skill' ? (
                      <button
                        type="button"
                        className="underline hover:text-neutral-200"
                        onClick={() => onSetPinned(message.id, !message.pinned)}
                      >
                        {message.pinned ? 'Unpin' : 'Pin'}
                      </button>
                    ) : null}
                    <time dateTime={new Date(message.createdAt).toISOString()}>
                      {new Date(message.createdAt).toLocaleTimeString()}
                    </time>
                  </span>
                </header>
                <MessageBody text={message.text} tone={tone} />
              </article>
            )
          })
        )}
        {summary ? <RunSummary summary={summary} /> : null}
      </div>
    </>
  )
}
