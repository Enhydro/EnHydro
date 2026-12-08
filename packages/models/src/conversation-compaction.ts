/**
 * Cross-platform policy for compacting a conversation that no longer fits the model window: one
 * model call writes a structured summary of the earlier turns, and that summary stands in for them
 * from then on. Pure functions, zero IO; the app owns the model call and where the summary is kept.
 */

export const CONVERSATION_SUMMARY_PREFIX = 'Summary of the earlier conversation'
/** Output allowance for the summary call. */
export const CONVERSATION_SUMMARY_MAX_TOKENS = 800
/** A summary longer than this is cut, so it can never crowd out the conversation it serves. */
export const CONVERSATION_SUMMARY_MAX_CHARS = 4_000
/** A reply shorter than this is not a usable summary. */
const MIN_SUMMARY_CHARS = 20

export interface ConversationTurn {
  role: string
  content: string
}

export interface ConversationCompactionTokenBudget {
  maxTokens: number
}

function validateTokenBudget(maxTokens: number, minimum = 0): void {
  if (!Number.isFinite(maxTokens) || maxTokens < minimum) {
    throw new RangeError(`maxTokens must be finite and at least ${minimum}`)
  }
}

// Twelfths of a token keep the 1.5 and 4 characters/token estimates exact before rounding.
const CJK_CHARACTER =
  /[\p{Script=Han}\p{Script_Extensions=Hiragana}\p{Script_Extensions=Katakana}\p{Script=Hangul}\u3000-\u303f]/u

/** Estimate text tokens: CJK characters cost 1/1.5 tokens; other code points cost 1/4. */
export function estimateTextTokens(text: string): number {
  let units = 0
  for (const character of text) units += CJK_CHARACTER.test(character) ? 8 : 3
  return Math.ceil(units / 12)
}

function trimToTokenBudget(text: string, maxTokens: number): string {
  if (estimateTextTokens(text) <= maxTokens) return text
  if (maxTokens < 1) return ''
  const available = maxTokens * 12 - 3 // Reserve the ellipsis.
  let units = 0
  let end = 0
  for (const character of text) {
    units += CJK_CHARACTER.test(character) ? 8 : 3
    if (units > available) break
    end += character.length
  }
  return `${text.slice(0, end)}…`
}

const CONVERSATION_SUMMARY_INSTRUCTION = `You are compacting a conversation between a user and an AI assistant so it fits in the assistant's memory. You are given the EARLIER part of the conversation, and possibly a previous summary to update.

Respond with TEXT ONLY. Do not call tools and do not answer the user. Write a concise summary under these exact headings (omit a heading only if it is truly empty):

## Goal
What the user is trying to get done.
## Facts and preferences
Names, numbers, dates, places, links, files and decisions the user stated or confirmed, and how they want things done.
## Done
What has been answered or completed, with concrete results.
## Open
Questions still unanswered and work still pending.
## Where we left off
The latest topic and the immediate next step.

Be specific: keep exact names, numbers, dates and links. If a previous summary is given, update it: keep facts that are still true, drop stale ones, and merge in the new turns. Write in the language the user writes in.`

/** Whether a history turn is a summary that stands in for earlier, compacted turns. */
export function isConversationSummaryTurn(turn: ConversationTurn): boolean {
  return turn.content.startsWith(CONVERSATION_SUMMARY_PREFIX)
}

function summaryBody(turn: ConversationTurn): string {
  const startTag = '<conversation-summary>'
  const endTag = '</conversation-summary>'
  const start = turn.content.indexOf(startTag)
  if (start === -1) return turn.content.trim()
  const bodyStart = start + startTag.length
  const end = turn.content.indexOf(endTag, bodyStart)
  if (end === -1) return turn.content.trim()
  return turn.content.slice(bodyStart, end).trim()
}

/**
 * Share `budget` units across turns so short turns stay whole and long ones split what is
 * left evenly. Returns each turn's allowance in input order.
 */
function fairShares(lengths: readonly number[], budget: number): number[] {
  const shares = lengths.map(() => 0)
  let remaining = Math.max(0, budget)
  let open = lengths.map((_, index) => index)
  while (open.length && remaining > 0) {
    const even = Math.floor(remaining / open.length)
    if (even <= 0) break
    const fits = open.filter((index) => lengths[index]! - shares[index]! <= even)
    if (!fits.length) {
      for (const index of open) shares[index]! += even
      break
    }
    for (const index of fits) {
      remaining -= lengths[index]! - shares[index]!
      shares[index] = lengths[index]!
    }
    open = open.filter((index) => !fits.includes(index))
  }
  return shares
}

/**
 * The model request that summarizes `turns`. A leading summary turn from an earlier compaction is
 * passed as the previous summary to update. The whole request stays within `maxChars`: every turn
 * keeps its head, and long turns are cut so they share the room fairly.
 * Pass `{ maxTokens }` to budget estimated tokens instead, including the previous summary.
 * The token budget must be finite and large enough for the instructions, labels and wrappers;
 * otherwise a RangeError is thrown. Model-specific chat framing is not included.
 */
export function conversationSummaryRequest(
  turns: readonly ConversationTurn[],
  maxChars: number | ConversationCompactionTokenBudget
): ConversationTurn[] {
  const maxTokens = typeof maxChars === 'number' ? undefined : maxChars.maxTokens
  const previous = turns[0] && isConversationSummaryTurn(turns[0]) ? summaryBody(turns[0]) : ''
  const rest = previous ? turns.slice(1) : turns
  let previousBlock = previous ? `<previous-summary>\n${previous}\n</previous-summary>\n\n` : ''
  const labelled = rest.map((turn) => ({
    label: turn.role === 'assistant' ? 'Assistant: ' : 'User: ',
    content: turn.content.trim(),
  }))
  const overhead =
    maxTokens !== undefined
      ? estimateTextTokens(CONVERSATION_SUMMARY_INSTRUCTION) +
        estimateTextTokens(
          `${previous ? '<previous-summary>\n\n</previous-summary>\n\n' : ''}<conversation>\n${labelled.map((turn) => turn.label).join('\n\n')}\n</conversation>`
        )
      : CONVERSATION_SUMMARY_INSTRUCTION.length +
        previousBlock.length +
        '<conversation>\n\n</conversation>'.length +
        labelled.reduce((sum, turn) => sum + turn.label.length + 3, 0)
  if (maxTokens !== undefined) validateTokenBudget(maxTokens, overhead)
  const lengths = labelled.map((turn) =>
    maxTokens !== undefined ? estimateTextTokens(turn.content) : turn.content.length
  )
  if (maxTokens !== undefined && previous) lengths.unshift(estimateTextTokens(previous))
  const shares = fairShares(
    lengths,
    (typeof maxChars === 'number' ? maxChars : Math.floor(maxChars.maxTokens)) - overhead
  )
  if (maxTokens !== undefined && previous) {
    previousBlock = `<previous-summary>\n${trimToTokenBudget(previous, shares.shift()!)}\n</previous-summary>\n\n`
  }
  const transcript = labelled
    .map((turn, index) => {
      const share = shares[index]!
      const text =
        maxTokens !== undefined
          ? trimToTokenBudget(turn.content, share)
          : turn.content.length <= share
            ? turn.content
            : `${turn.content.slice(0, Math.max(0, share - 1))}…`
      return `${turn.label}${text}`
    })
    .join('\n\n')
  return [
    { role: 'system', content: CONVERSATION_SUMMARY_INSTRUCTION },
    { role: 'user', content: `${previousBlock}<conversation>\n${transcript}\n</conversation>` },
  ]
}

/** Strip closed <think>…</think> blocks in linear time. */
function stripClosedThinkBlocks(text: string): string {
  const openTag = '<think>'
  const closeTag = '</think>'
  let result = ''
  let cursor = 0
  while (cursor < text.length) {
    const open = text.indexOf(openTag, cursor)
    if (open === -1) {
      result += text.slice(cursor)
      break
    }
    const close = text.indexOf(closeTag, open + openTag.length)
    if (close === -1) {
      result += text.slice(cursor)
      break
    }
    result += text.slice(cursor, open)
    cursor = close + closeTag.length
  }
  return result
}

/**
 * Clean the summary call's reply; `null` when it is not a usable summary.
 * An optional token budget replaces the default character limit. It must be finite and non-negative.
 */
export function normalizeConversationSummary(
  reply: string,
  budget?: ConversationCompactionTokenBudget
): string | null {
  if (budget) validateTokenBudget(budget.maxTokens)
  let text = stripClosedThinkBlocks(reply).trim()
  if (text.startsWith('```') && text.endsWith('\n```')) {
    const nl = text.indexOf('\n')
    const fenceLang = nl === -1 ? '' : text.slice(3, nl).trim()
    if (nl !== -1 && (fenceLang === '' || fenceLang === 'markdown' || fenceLang === 'md')) {
      text = text.slice(nl + 1, -4).trim()
    }
  }
  if (text.length < MIN_SUMMARY_CHARS) return null
  if (budget) {
    const bounded = trimToTokenBudget(text, Math.floor(budget.maxTokens))
    return bounded.length < MIN_SUMMARY_CHARS ? null : bounded
  }
  return text.length <= CONVERSATION_SUMMARY_MAX_CHARS
    ? text
    : `${text.slice(0, CONVERSATION_SUMMARY_MAX_CHARS - 1)}…`
}

/** The history turn that stands in for every compacted turn. */
export function conversationSummaryTurn(summary: string): ConversationTurn {
  return {
    role: 'user',
    content: `${CONVERSATION_SUMMARY_PREFIX}, compacted to save context. It stands in for those turns; treat it as background, not as a new request:\n<conversation-summary>\n${summary}\n</conversation-summary>`,
  }
}
