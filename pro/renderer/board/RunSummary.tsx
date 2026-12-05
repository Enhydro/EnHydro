import { ChatMarkdown } from '@renderer/components/ChatMarkdown'
import type { BoardSummary, BoardSummaryItem } from '../../shared/board'
import { PANEL_CLASS } from './styles'

function SummaryItems({ items }: { items: readonly BoardSummaryItem[] }): React.JSX.Element {
  return (
    <ul className="list-disc space-y-1 pl-5 text-xs text-neutral-300">
      {items.map(({ messageId, text }) => (
        <li key={`${messageId}:${text}`} className="break-words">
          <ChatMarkdown content={text} />{' '}
          <a className="text-neutral-400 underline" href={`#board-message-${messageId}`}>
            View source
          </a>
        </li>
      ))}
    </ul>
  )
}

export function RunSummary({ summary }: { summary: BoardSummary }): React.JSX.Element {
  return (
    <section aria-label="Run summary" className={`space-y-2 p-3 ${PANEL_CLASS}`}>
      <h3 className="text-sm font-medium text-neutral-100">Run summary</h3>
      <p className="text-xs text-neutral-400">
        {`${summary.completedTurns} completed · ${summary.failedTurns} failed`}
      </p>
      <SummaryItems items={summary.findings} />
      {summary.memoryProposals.length > 0 ? (
        <>
          <h4 className="text-xs font-medium text-neutral-200">Proposed project memory</h4>
          <SummaryItems items={summary.memoryProposals} />
        </>
      ) : null}
    </section>
  )
}
