/**
 * Small local models copy the thread back with small changes: added quotes, a note the prompt
 * made, a few extra words, or one sentence over and over. An exact match misses all of these.
 */

/** Runs of words this long are compared, so shared single words do not count as copying. */
const RUN_WORDS = 3
/** Shorter posts share too many ordinary phrases to judge. */
const MIN_JUDGED_WORDS = 8
/** A post is a copy when this much of it is already in one earlier post. */
const COPIED_SHARE = 0.6
const LEFT_OUT_NOTE = /^\s*\(\d+ [\w ]*posts left out\)\s*$/
const SENTENCE_BREAK = /(?<=[.!?])\s+/
/** Shorter sentences ("Yes.", "Done.") may rightly come twice. */
const MIN_LOOP_WORDS = 4

/** A post that hands over to someone without saying anything. */
const BARE_MENTIONS = /^(?:@[\w-]+[\s,.:;!]*)+$/

export const onlyMentions = (text: string): boolean => BARE_MENTIONS.test(text)

/** The label the thread puts on a tool result, which only a copy of the thread would hold. */
const TOOL_RESULT_LABEL = /^\s*[\w-]+'s tool result:/im

/**
 * Whether the text types out a call to one of these tools, or hands back a tool result from the
 * thread. Nothing runs from text, so such a post only looks like work.
 */
export function writesOutToolCall(text: string, toolNames: readonly string[]): boolean {
  if (toolNames.length === 0) return false
  if (TOOL_RESULT_LABEL.test(text)) return true
  const lower = text.toLowerCase()
  const compact = lower.replace(/\s+/g, '')
  const hasArguments = /"(?:arguments|parameters)":/.test(compact)
  return toolNames.some((toolName) => {
    const name = toolName.toLowerCase()
    // Small models misspell a connector tool's prefix, so its own name is what is looked for.
    const ownName = name.split('__').at(-1)!
    return (
      compact.includes(`${ownName}{`) ||
      lower.includes(`${ownName}({`) ||
      (hasArguments && compact.includes(`"name":"${name}"`))
    )
  })
}

const words = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

function wordRuns(list: readonly string[]): Set<string> {
  const runs = new Set<string>()
  for (let start = 0; start + RUN_WORDS <= list.length; start += 1) {
    runs.add(list.slice(start, start + RUN_WORDS).join(' '))
  }
  return runs
}

/** Whether most of the text is already in one of the earlier posts. */
export function echoesPost(text: string, earlier: readonly string[]): boolean {
  const own = words(text)
  if (own.length < MIN_JUDGED_WORDS) return false
  const runs = [...wordRuns(own)]
  return earlier.some((post) => {
    const theirs = wordRuns(words(post))
    return runs.filter((run) => theirs.has(run)).length >= runs.length * COPIED_SHARE
  })
}

/** A quote mark opening the whole post, as if it were being quoted rather than said. */
function unquoted(text: string): string {
  if (!text.startsWith('"')) return text
  const quotes = text.split('"').length - 1
  if (quotes === 1) return text.slice(1).trim()
  return quotes === 2 && text.endsWith('"') ? text.slice(1, -1).trim() : text
}

/** Drops sentences the same post already said, keeping its lines. */
function withoutLoops(text: string): string {
  if (text.includes('```')) return text
  const said = new Set<string>()
  const lines = text.split('\n').map((line) => {
    const kept = line.split(SENTENCE_BREAK).filter((sentence) => {
      const key = words(sentence)
      if (key.length < MIN_LOOP_WORDS) return true
      const joined = key.join(' ')
      if (said.has(joined)) return false
      said.add(joined)
      return true
    })
    return kept.join(' ')
  })
  return lines.join('\n')
}

/** The speaker's name as the thread labels it. Agent names hold no pattern characters. */
function unlabelled(text: string, speaker: string): string {
  return text.replace(new RegExp(`^${speaker}(?:\\s+wrote)?\\s*:\\s*`, 'i'), '')
}

/** The post without what was copied from the prompt or looped. */
export function tidyPost(text: string, speaker?: string): string {
  const own = text
    .split('\n')
    .filter((line) => !LEFT_OUT_NOTE.test(line))
    .join('\n')
    .trim()
  const said = unquoted(own)
  return withoutLoops(speaker ? unlabelled(said, speaker) : said).trim()
}
