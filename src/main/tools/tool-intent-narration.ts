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

/** Said to the model when it narrated a plan instead of calling the tool. */
export const TOOL_INTENT_RETRY_INSTRUCTION =
  'You described what you would do but called no tool, so nothing happened. Reply with the actual tool call for the first step now, with no plan narration. If no tool is needed, answer the request directly.'
