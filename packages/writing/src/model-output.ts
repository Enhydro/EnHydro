// What a local model's answer is, before it is a version: a reasoning model may open with a
// <think> block that is never shown, and a version may be no change at all or one already shown.
// One rule for every host that runs a model (phones run it in-app; desktop through its server). Pure.
// The tag spellings match @offgrid/sync's chat-content: K2 Horizon (MBZUAI IFM) writes <ifm|think>.

const THINK_OPENS = ['<think>', '<ifm|think>'] as const
const THINK_CLOSE = /<\/(?:ifm\|)?think>/i

/**
 * Still inside a leading think block, so nothing is shown yet. The opening tag may arrive split
 * over tokens (`<`, `think`, `>`), so a stream that is still a prefix of it waits too.
 */
export function insideThinking(streamed: string): boolean {
  const head = streamed.trimStart().toLowerCase()
  if (THINK_OPENS.some((open) => head.startsWith(open))) return !THINK_CLOSE.test(streamed)
  return THINK_OPENS.some((open) => open.startsWith(head))
}

/**
 * The answer without a leading think block. One that ran out of tokens before `</think>` leaves
 * only reasoning, so nothing of it is kept.
 */
export function stripThinking(raw: string): string {
  return raw.replace(/^\s*<(?:ifm\|)?think>[\s\S]*?(?:<\/(?:ifm\|)?think>\s*|$)/i, '')
}

/** A small model's chatter before the answer: "Sure, here are the rewritten sentences:", "Here is
 *  the text:", "Certainly!", or the prompt's own "Text:" label echoed back. */
const PREAMBLE_ACK = /^(?:sure|certainly|of course|okay|ok|absolutely|got it)[,.!]?/i
const PREAMBLE_INTRO = /^(?:here(?:'s| is| are)|below (?:is|are))\b[^\n:]*:/i
const PREAMBLE_LABEL_MOD = /^(?:rewritten|revised|improved|laid[- ]out|new|updated)\b/i
const PREAMBLE_LABEL_NOUN = /^(?:text|version|sentences?|paragraphs?)[ \t]*:/i

function skipWsWithNewline(s: string, pos: number): number | null {
  let lastNl = -1
  let i = pos
  while (i < s.length && /\s/.test(s[i]!)) {
    if (s[i] === '\n') lastNl = i
    i++
  }
  return lastNl === -1 ? null : lastNl + 1
}

/**
 * The answer without the chatter a small model puts before it. Only a leading run that ends in a
 * colon and a line break is taken (or a bare "Sure!" line), so text that merely starts with
 * "Here is" stays.
 */
export function stripPreamble(raw: string): string {
  const s = raw.trimStart()
  let pos = 0

  const ack = PREAMBLE_ACK.exec(s)
  if (ack) {
    pos = ack[0].length
    while (pos < s.length && /\s/.test(s[pos]!)) pos++
  }

  const intro = PREAMBLE_INTRO.exec(s.slice(pos))
  if (intro) {
    const after = skipWsWithNewline(s, pos + intro[0].length)
    if (after !== null) pos = after
  }

  let labelPos = pos
  const mod = PREAMBLE_LABEL_MOD.exec(s.slice(labelPos))
  if (mod) {
    labelPos += mod[0].length
    while (labelPos < s.length && /\s/.test(s[labelPos]!)) labelPos++
  }
  const noun = PREAMBLE_LABEL_NOUN.exec(s.slice(labelPos))
  if (noun) {
    const after = skipWsWithNewline(s, labelPos + noun[0].length)
    if (after !== null) pos = after
  }

  if (pos === 0) return raw
  const matched = s.slice(0, pos)
  // A bare "Sure!" with no colon line after it: only drop it when a line break follows.
  if (!/[:\n]/.test(matched)) return raw
  const rest = s.slice(pos)
  return rest.trim() ? rest : raw
}

/** Wrap a token callback so only the text after a think block reaches it, as it streams. */
export function withoutThinking(onToken: (t: string) => void): (t: string) => void {
  let streamed = ''
  let shown = 0
  return (token) => {
    streamed += token
    if (insideThinking(streamed)) return
    const visible = stripThinking(streamed)
    if (visible.length > shown) onToken(visible.slice(shown))
    shown = visible.length
  }
}

/**
 * What a finished version is: `fresh` (show it), `unchanged` (the source as it was: say "Nothing
 * to change"), `repeat` (one already shown) or `empty`.
 */
export type VersionOutcome = 'fresh' | 'unchanged' | 'repeat' | 'empty'

export function classifyVersion(source: string, version: string, previous: readonly string[] = []): VersionOutcome {
  const v = version.trim()
  if (!v) return 'empty'
  if (v === source.trim()) return 'unchanged'
  if (previous.some((p) => p.trim() === v)) return 'repeat'
  return 'fresh'
}
