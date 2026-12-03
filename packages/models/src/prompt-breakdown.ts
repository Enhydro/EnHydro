/**
 * Where one turn's prompt goes, in estimated tokens. Logged with every model request so a slow
 * prompt read can be traced to the part that grew (prompt reading is the slowest local step).
 * Counts only: never the text itself.
 */
export interface PromptBreakdown {
  /** The fixed system instructions, without the hints below. */
  systemBase: number
  /** Each system-prompt addition, by where it came from (memory, project, an extension id…). */
  hints: Record<string, number>
  /** Tool schemas sent with the request. */
  tools: number
  toolCount: number
  /** Earlier turns of the conversation (or their summary). */
  history: number
  /** Attached documents and their passages. */
  documents: number
  /** The person's message, with any page or time note it carries. */
  question: number
  /** Tool calls and results added during this response. */
  toolResults: number
  /** The sum of every part above. */
  total: number
}

const count = (value: number | undefined): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : 0

/** Build a breakdown from each part's token estimate; empty hints are left out. */
export function promptBreakdown(parts: {
  systemBase: number
  hints?: Readonly<Record<string, number>>
  tools?: number
  toolCount?: number
  history?: number
  documents?: number
  question?: number
  toolResults?: number
}): PromptBreakdown {
  const hints: Record<string, number> = {}
  for (const [source, tokens] of Object.entries(parts.hints ?? {})) {
    if (count(tokens)) hints[source] = (hints[source] ?? 0) + count(tokens)
  }
  const breakdown = {
    systemBase: count(parts.systemBase),
    hints,
    tools: count(parts.tools),
    toolCount: count(parts.toolCount),
    history: count(parts.history),
    documents: count(parts.documents),
    question: count(parts.question),
    toolResults: count(parts.toolResults),
  }
  const total =
    breakdown.systemBase +
    Object.values(hints).reduce((sum, tokens) => sum + tokens, 0) +
    breakdown.tools +
    breakdown.history +
    breakdown.documents +
    breakdown.question +
    breakdown.toolResults
  return { ...breakdown, total }
}
