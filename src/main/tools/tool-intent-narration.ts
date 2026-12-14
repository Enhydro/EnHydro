/**
 * A reply that narrates the plan instead of calling a tool ("I'll just call the tools.
 * Step 1: overwrite hook.cpp. Step 2: compile it. I'll start with Step 1."). With no
 * tool call, the loop would return that narration as the final answer with nothing
 * done, and the next turn tends to repeat it verbatim — found live. Detection is
 * deliberately narrow: first-person future action, or a numbered plan of at least
 * two steps. The loop bounds retries, so a false positive costs one extra round
 * rather than the answer. Pure + unit-tested, like task-launch-history.
 */
const FUTURE_ACTION =
  /\bI(?:'ll| will)\s+(?:just\s+)?(?:start|begin|call|run|create|write|overwrite|edit|compile|execute|open|search|fetch|generate|read|check|find|look)\b/i
const LET_ME_ACTION =
  /\blet me\s+(?:start|begin|call|run|create|write|overwrite|edit|compile|execute|open|search|fetch|generate|read|check|first)\b/i
const STEP_ONE = /\bstep\s*1\s*[:.)-]/i
const STEP_TWO = /\bstep\s*2\s*[:.)-]/i

/** True when the reply announces tool work it is about to do, in the future tense. */
export function claimsToolIntent(answer: string): boolean {
  return (
    FUTURE_ACTION.test(answer) ||
    LET_ME_ACTION.test(answer) ||
    (STEP_ONE.test(answer) && STEP_TWO.test(answer))
  )
}

/**
 * Collapse a block repeated verbatim at least three times in a row down to one copy:
 * a small model degenerating mid-generation (the same three lines to the token cap)
 * otherwise fills the reply — and the retry history — with copies. Text without such
 * a run is returned untouched.
 */
function collapseRuns(items: string[], windowSize: number): string[] | null {
  for (let i = 0; i + windowSize <= items.length; i += 1) {
    const window = items.slice(i, i + windowSize).join('\n')
    let runs = 1
    while (
      i + (runs + 1) * windowSize <= items.length &&
      items.slice(i + runs * windowSize, i + (runs + 1) * windowSize).join('\n') === window
    ) {
      runs += 1
    }
    if (runs >= 3) {
      return [...items.slice(0, i + windowSize), ...items.slice(i + runs * windowSize)]
    }
  }
  return null
}

export function collapseRepeatedBlocks(text: string): string {
  if (!text) return text
  const paragraphs = collapseRuns(text.split(/\n{2,}/), 1)
  const afterParagraphs = paragraphs ? paragraphs.join('\n\n') : text
  const lines = collapseRuns(afterParagraphs.split('\n'), 3)
  return lines ? lines.join('\n') : afterParagraphs
}

/** Said to the model when it narrated a plan instead of calling the tool. */
export const TOOL_INTENT_RETRY_INSTRUCTION =
  'You described what you would do but called no tool, so nothing happened. Reply with the actual tool call for the first step now, with no plan narration. If no tool is needed, answer the request directly.'
