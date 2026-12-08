/**
 * "Let tools run without asking": only God and Board actions created after the switch was turned
 * on run unasked. A paired browser also proposes as a routine, so the rule is an allow-list.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

const database = vi.hoisted(() => ({
  getSetting: vi.fn<(key: string, fallback: unknown) => unknown>(),
  getRagConversation: vi.fn<(id: string) => { surface?: string | null } | null>()
}))
vi.mock('../../database', () => database)

import {
  TOOLS_AUTONOMOUS_SINCE_KEY,
  productionToolAutonomy,
  runsWithoutAsking,
  type ToolAutonomyDeps
} from '../tool-autonomy'

const SINCE = 1_000

function deps(overrides: Partial<ToolAutonomyDeps> = {}): ToolAutonomyDeps {
  return {
    autonomousSince: () => SINCE,
    isGodConversation: (id) => id === 'god-1',
    ...overrides
  }
}

const routine = (
  sourceRef: string | undefined,
  createdAt = SINCE + 1
): Parameters<typeof runsWithoutAsking>[0] => ({
  source: 'routine',
  sourceRef,
  createdAt
})

describe('runsWithoutAsking', () => {
  it('stores the switch under its own key', () => {
    expect(TOOLS_AUTONOMOUS_SINCE_KEY).toBe('toolsAutonomousSince')
  })

  it('lets a Board run and a God conversation run without asking', () => {
    expect(runsWithoutAsking(routine('board:run-1'), deps())).toBe(true)
    expect(runsWithoutAsking(routine('god-1'), deps())).toBe(true)
  })

  it('counts an action created at the moment it was switched on', () => {
    expect(runsWithoutAsking(routine('board:run-1', SINCE), deps())).toBe(true)
  })

  it('keeps asking for a paired browser, a Chat conversation and a bare board prefix', () => {
    expect(runsWithoutAsking(routine('browser:chrome-1'), deps())).toBe(false)
    expect(runsWithoutAsking(routine('chat-7'), deps())).toBe(false)
    expect(runsWithoutAsking(routine('board:'), deps())).toBe(false)
  })

  it('keeps asking for every source other than a routine', () => {
    for (const source of ['chat', 'schedule', 'reasoning']) {
      expect(runsWithoutAsking({ source, sourceRef: 'god-1', createdAt: SINCE + 1 }, deps())).toBe(
        false
      )
      expect(
        runsWithoutAsking({ source, sourceRef: 'board:run-1', createdAt: SINCE + 1 }, deps())
      ).toBe(false)
    }
  })

  it('keeps asking when nothing says who proposed the action', () => {
    expect(runsWithoutAsking(routine(undefined), deps())).toBe(false)
    expect(runsWithoutAsking(routine('   '), deps())).toBe(false)
  })

  it('leaves what was already waiting before the switch went on', () => {
    expect(runsWithoutAsking(routine('board:run-1', SINCE - 1), deps())).toBe(false)
  })

  it('is off when the stored time is absent, zero, negative or not a number', () => {
    for (const since of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        runsWithoutAsking(routine('board:run-1'), deps({ autonomousSince: () => since }))
      ).toBe(false)
    }
  })

  it('keeps asking when a read fails', () => {
    const throwing = (): never => {
      throw new Error('database closed')
    }
    expect(runsWithoutAsking(routine('board:run-1'), deps({ autonomousSince: throwing }))).toBe(
      false
    )
    expect(runsWithoutAsking(routine('god-1'), deps({ isGodConversation: throwing }))).toBe(false)
  })
})

describe('productionToolAutonomy', () => {
  afterEach(() => {
    database.getSetting.mockReset()
    database.getRagConversation.mockReset()
  })

  it('reads the stored time, and treats anything but a number as off', () => {
    database.getSetting.mockReturnValueOnce(1234)
    expect(productionToolAutonomy.autonomousSince()).toBe(1234)
    expect(database.getSetting).toHaveBeenCalledWith('toolsAutonomousSince', 0)
    database.getSetting.mockReturnValueOnce(true)
    expect(productionToolAutonomy.autonomousSince()).toBe(0)
    database.getSetting.mockReturnValueOnce('1234')
    expect(productionToolAutonomy.autonomousSince()).toBe(0)
  })

  it('knows a God conversation by its surface', () => {
    database.getRagConversation.mockImplementation((id) =>
      id === 'god-1' ? { surface: 'god' } : id === 'chat-1' ? { surface: null } : null
    )
    expect(productionToolAutonomy.isGodConversation('god-1')).toBe(true)
    expect(productionToolAutonomy.isGodConversation('chat-1')).toBe(false)
    expect(productionToolAutonomy.isGodConversation('missing')).toBe(false)
  })
})
