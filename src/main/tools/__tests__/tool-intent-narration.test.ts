import { describe, expect, it } from 'vitest'
import { claimsToolIntent } from '../tool-intent-narration'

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

  it('leaves completed work and plain answers alone', () => {
    expect(claimsToolIntent('Done — I created hook.cpp and compiled it successfully.')).toBe(false)
    expect(claimsToolIntent('The capital of France is Paris.')).toBe(false)
    expect(claimsToolIntent('I created the file yesterday and it compiled cleanly.')).toBe(false)
    expect(claimsToolIntent('')).toBe(false)
  })
})
