import { describe, expect, it } from 'vitest'
import {
  callsWithinToolBudget,
  remainingToolCalls,
  repeatedToolCallDecision,
  type ToolCallRecord
} from '@offgrid/models'
import { claimsToolIntent, collapseRepeatedBlocks } from '../tool-intent-narration'

describe('a reply that narrates tool work instead of calling a tool', () => {
  it('is caught in its future-tense and numbered-plan forms', () => {
    expect(
      claimsToolIntent(
        "Wait, I'll just call the tools. Step 1: Overwrite hook.cpp Step 2: Compile I'll start with Step 1."
      )
    ).toBe(true)
    expect(claimsToolIntent("I'll write the file now.")).toBe(true)
    expect(claimsToolIntent('Let me start by creating the project.')).toBe(true)
    expect(claimsToolIntent('Step 1: create the file. Step 2: compile it.')).toBe(true)
  })

  it('collapses a block degenerated into verbatim repeats', () => {
    const block = [
      "Wait, I'll just call the tools.",
      'Step 1: Search pcs/ for data files',
      "I'll start with Step 1."
    ].join('\n')
    expect(collapseRepeatedBlocks(Array(10).fill(block).join('\n\n'))).toBe(block)
    expect(collapseRepeatedBlocks(Array(4).fill(block).join('\n'))).toBe(block)
    expect(collapseRepeatedBlocks('Intro.\n\n' + Array(3).fill(block).join('\n\n'))).toBe(
      'Intro.\n\n' + block
    )
  })

  it('leaves text without a threefold repeat untouched', () => {
    const plain = 'Done — I created hook.cpp and compiled it.'
    expect(collapseRepeatedBlocks(plain)).toBe(plain)
    const twice = 'Same line.\nSame line.'
    expect(collapseRepeatedBlocks(twice)).toBe(twice)
    expect(collapseRepeatedBlocks('')).toBe('')
  })

  it('leaves completed work and plain answers alone', () => {
    expect(claimsToolIntent('Done — I created hook.cpp and compiled it successfully.')).toBe(false)
    expect(claimsToolIntent('The capital of France is Paris.')).toBe(false)
    expect(claimsToolIntent('I created the file yesterday and it compiled cleanly.')).toBe(false)
    expect(claimsToolIntent('')).toBe(false)
  })
})

describe('a repeated call carries on with a warning before tool use ends', () => {
  const rec = (key: string, outcome: ToolCallRecord['outcome']): ToolCallRecord => ({
    key,
    outcome
  })
  const a = 'search_files {"query":"pcs"}'
  const b = 'search_files {"query":"other"}'

  it('skips the first repeat, warns once more on the second, then stops', () => {
    expect(repeatedToolCallDecision([rec(a, 'completed')], 'search_files', a).action).toBe('skip')
    expect(
      repeatedToolCallDecision([rec(a, 'completed'), rec(a, 'repeated')], 'search_files', a)
        .action
    ).toBe('skip')
    expect(
      repeatedToolCallDecision(
        [rec(a, 'completed'), rec(a, 'repeated'), rec(a, 'repeated')],
        'search_files',
        a
      ).action
    ).toBe('stop')
    expect(repeatedToolCallDecision([rec(a, 'completed')], 'search_files', b).action).toBe('run')
  })

  it('warns once more on an alternating repeat before stopping', () => {
    const once = [rec(a, 'completed'), rec(b, 'completed'), rec(a, 'repeated'), rec(b, 'completed')]
    expect(repeatedToolCallDecision(once, 'search_files', a).action).toBe('skip')
    const twice = [...once, rec(a, 'repeated'), rec(b, 'completed')]
    expect(repeatedToolCallDecision(twice, 'search_files', a).action).toBe('stop')
  })
})

describe('the unbounded allowance behind a self-goal', () => {
  it('stays unbounded instead of clamping back to the default cap', () => {
    expect(remainingToolCalls(30, Number.POSITIVE_INFINITY)).toBe(Number.POSITIVE_INFINITY)
    expect(callsWithinToolBudget(['a', 'b', 'c'], 30, Number.POSITIVE_INFINITY)).toEqual([
      'a',
      'b',
      'c'
    ])
    expect(remainingToolCalls(30, 25)).toBe(0)
  })
})
