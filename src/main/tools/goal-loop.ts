/**
 * Self-goal loop state, kept pure so the checklist rules are unit-testable without a
 * model. The model creates its own goal with set_goal (goal + success criteria),
 * ticks criteria off with mark_criterion_done, and finishes with goal_done only
 * when every criterion passes. The loop in tools.ts holds it to that: while a goal
 * is unmet it keeps asking for tool calls until the goal is achieved or the user
 * stops the turn. There is no round cap by design; the user's Stop is the brake.
 */

export interface GoalCriterion {
  text: string
  done: boolean
}

export interface GoalState {
  goal: string
  criteria: GoalCriterion[]
  achieved: boolean
}

export const GOAL_TOOL_SCHEMAS = [
  {
    type: 'function',
    function: {
      name: 'set_goal',
      description:
        'State the goal you will follow until it is achieved, with the specific success criteria that prove it. Call this before substantive tool work.',
      parameters: {
        type: 'object',
        properties: {
          goal: { type: 'string', description: 'The goal in one sentence' },
          criteria: {
            type: 'array',
            items: { type: 'string' },
            description: 'Success criteria, each checkable, at most 12'
          }
        },
        required: ['goal', 'criteria']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'mark_criterion_done',
      description: 'Mark one success criterion (by its 0-based index in criteria) as passed.',
      parameters: {
        type: 'object',
        properties: {
          index: { type: 'number', description: '0-based criterion index' }
        },
        required: ['index']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'goal_done',
      description:
        'Declare the goal achieved. Only call this when every criterion has been marked done.',
      parameters: {
        type: 'object',
        properties: {
          summary: { type: 'string', description: 'Optional one-line summary of the outcome' }
        }
      }
    }
  }
]

export const GOAL_INSTRUCTION =
  'Self-goal: when the request needs tool work, first call set_goal with the goal you will follow and the specific success criteria that prove it is achieved. Then work toward those criteria across rounds, calling mark_criterion_done as each one passes. Call goal_done only when every criterion passes. Keep iterating until the goal is achieved or the user stops you; a round that ends with the goal unmet will be sent back to continue. Short questions that need no tools: just answer.'

export const GOAL_ACHIEVED_INSTRUCTION =
  'The goal is achieved. Answer the user now using only the completed results. State plainly what was completed against each criterion. Do not output tool-call syntax.'

export function parseGoalState(args: unknown): GoalState | null {
  if (!args || typeof args !== 'object') return null
  const record = args as { goal?: unknown; criteria?: unknown }
  const goal = typeof record.goal === 'string' ? record.goal.trim() : ''
  if (!goal || !Array.isArray(record.criteria)) return null
  const criteria = record.criteria
    .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
    .map((c) => ({ text: c.trim(), done: false }))
    .slice(0, 12)
  if (!criteria.length) return null
  return { goal, criteria, achieved: false }
}

export function markCriterionDone(state: GoalState, index: number): GoalState | null {
  if (!Number.isInteger(index) || index < 0 || index >= state.criteria.length) return null
  return {
    ...state,
    criteria: state.criteria.map((c, i) => (i === index ? { ...c, done: true } : c))
  }
}

export function remainingCriteria(state: GoalState): string[] {
  return state.criteria
    .map((criterion, index) => ({ criterion, index }))
    .filter(({ criterion }) => !criterion.done)
    .map(({ criterion, index }) => `${index + 1}. ${criterion.text}`)
}

export function goalChecklistText(state: GoalState): string {
  const lines = state.criteria.map(
    (criterion, index) => `${criterion.done ? '✓' : '-'} ${index + 1}. ${criterion.text}`
  )
  return [`Goal: ${state.goal}`, ...lines].join('\n')
}

export function goalContinuationInstruction(state: GoalState): string {
  return `The goal is not achieved yet. Continue with tool calls toward the remaining criteria:\n${remainingCriteria(state).join('\n')}\nCall mark_criterion_done as each criterion passes, and goal_done only when every criterion passes.`
}
