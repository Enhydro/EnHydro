import { describe, expect, it } from 'vitest'
import {
  goalChecklistText,
  goalContinuationInstruction,
  markCriterionDone,
  parseGoalState,
  remainingCriteria
} from '../goal-loop'

describe('a self-created goal', () => {
  it('parses a goal with criteria and rejects malformed ones', () => {
    expect(parseGoalState({ goal: 'Carve the payload', criteria: ['Find offsets', 'Extract files'] })).toEqual({
      goal: 'Carve the payload',
      criteria: [
        { text: 'Find offsets', done: false },
        { text: 'Extract files', done: false }
      ],
      achieved: false
    })
    expect(parseGoalState({ goal: '  ', criteria: ['x'] })).toBeNull()
    expect(parseGoalState({ goal: 'x', criteria: [] })).toBeNull()
    expect(parseGoalState({ goal: 'x', criteria: 'nope' })).toBeNull()
    expect(parseGoalState(null)).toBeNull()
  })

  it('ticks criteria off and reports what remains', () => {
    const state = parseGoalState({ goal: 'Carve', criteria: ['Find offsets', 'Extract'] })!
    const next = markCriterionDone(state, 0)!
    expect(next.criteria[0]?.done).toBe(true)
    expect(next.criteria[1]?.done).toBe(false)
    expect(remainingCriteria(next)).toEqual(['2. Extract'])
    expect(markCriterionDone(state, 5)).toBeNull()
    expect(markCriterionDone(state, -1)).toBeNull()
    expect(goalChecklistText(next)).toContain('✓ 1. Find offsets')
    expect(goalContinuationInstruction(next)).toContain('2. Extract')
  })
})
