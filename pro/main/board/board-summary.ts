import type { BoardMessage, BoardRun, BoardSummary, BoardSummaryItem } from '../../shared/board'

const MEMORY_PROPOSAL = /^\s*MEMORY:\s*(.+)$/gim
const MAX_FINDINGS = 4
const MAX_PROPOSALS = 8
const MAX_ITEM_LENGTH = 480

function item(messageId: string, text: string): BoardSummaryItem {
  const clean = text.trim()
  return {
    messageId,
    text: clean.length > MAX_ITEM_LENGTH ? `${clean.slice(0, MAX_ITEM_LENGTH)}…` : clean
  }
}

/** Build a summary from saved posts. Stopping never needs another generation to show results. */
export function boardSummary(
  run: BoardRun,
  messages: readonly BoardMessage[]
): BoardSummary | undefined {
  if (
    run.state !== 'stopped' &&
    run.pauseReason !== 'turn-limit' &&
    run.pauseReason !== 'token-limit'
  ) {
    return undefined
  }
  const replies = messages.filter((message) => message.authorKind === 'agent')
  const decisions = messages.filter((message) => message.pinned)
  const sources = (decisions.length ? decisions : replies).slice(-MAX_FINDINGS)
  const seen = new Set<string>()
  const memoryProposals =
    run.projectId === null
      ? []
      : replies
          .flatMap((message) => {
            return Array.from(message.text.matchAll(MEMORY_PROPOSAL)).flatMap((match) => {
              const proposal = item(message.id, match[1] ?? '')
              const key = proposal.text.toLowerCase().replace(/\s+/g, ' ')
              if (!key || seen.has(key)) return []
              seen.add(key)
              return [proposal]
            })
          })
          .slice(-MAX_PROPOSALS)
  return {
    completedTurns: replies.length,
    failedTurns: messages.filter(
      (message) => message.authorKind === 'system' && message.agentId !== null
    ).length,
    findings: sources.flatMap((message) => {
      const finding = item(message.id, message.text.replaceAll(MEMORY_PROPOSAL, ''))
      return finding.text ? [finding] : []
    }),
    memoryProposals
  }
}
