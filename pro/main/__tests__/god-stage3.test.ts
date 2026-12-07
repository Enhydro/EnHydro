import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  BrowserWindow: { getAllWindows: () => [] },
  Notification: { isSupported: () => false }
}))

import {
  findDueMeetingPrep,
  scheduledRoutineDay,
  shouldRunMorningBrief
} from '../god/god-routine-scheduler'
import type { GodRoutine } from '../../shared/god-settings'

const baseRoutine = (overrides: Partial<GodRoutine> = {}): GodRoutine => ({
  id: 'r1',
  name: 'Daily Check',
  prompt: 'Summarize my day',
  schedule: '08:30',
  enabled: true,
  daily: true,
  lastRunAt: null,
  ...overrides
})

describe('God Stage 3: Clock scheduling', () => {
  it('fires daily routines at scheduled time and catches missed runs once per day', () => {
    const routine = baseRoutine()
    expect(scheduledRoutineDay(routine, new Date(2026, 11, 5, 8, 29, 0))).toBeNull()
    expect(scheduledRoutineDay(routine, new Date(2026, 11, 5, 8, 30, 0))).toBe('2026-12-05')
    // Missed run later the same day still fires if not yet run today.
    expect(scheduledRoutineDay(routine, new Date(2026, 11, 5, 11, 45, 0))).toBe('2026-12-05')
    // Once recorded for today, it does not fire again today.
    expect(
      scheduledRoutineDay(
        baseRoutine({ lastScheduledDay: '2026-12-05' }),
        new Date(2026, 11, 5, 11, 45, 0)
      )
    ).toBeNull()
    // Next day fires again.
    expect(
      scheduledRoutineDay(
        baseRoutine({ lastScheduledDay: '2026-12-05' }),
        new Date(2026, 11, 6, 8, 30, 0)
      )
    ).toBe('2026-12-06')
  })

  it('triggers morning brief once per day when proactiveEnabled is true', () => {
    const settings = { proactiveEnabled: true, morningBriefTime: '08:30' }
    expect(shouldRunMorningBrief(settings, undefined, new Date(2026, 11, 5, 8, 15, 0))).toBeNull()
    expect(shouldRunMorningBrief(settings, undefined, new Date(2026, 11, 5, 9, 10, 0))).toBe(
      '2026-12-05'
    )
    expect(shouldRunMorningBrief(settings, '2026-12-05', new Date(2026, 11, 5, 9, 10, 0))).toBeNull()
    expect(
      shouldRunMorningBrief(
        { proactiveEnabled: false, morningBriefTime: '08:30' },
        undefined,
        new Date(2026, 11, 5, 9, 10, 0)
      )
    ).toBeNull()
  })

  it('finds due meeting prep events within window and skips already-prepped or past events', () => {
    const nowMs = Date.UTC(2026, 11, 5, 14, 0, 0)
    const nowSec = Math.floor(nowMs / 1000)
    const events = [
      { id: 'past', title: 'Past', start_ts: nowSec - 60, end_ts: nowSec + 1800, location: null, notes: null },
      { id: 'soon', title: 'Standup', start_ts: nowSec + 300, end_ts: nowSec + 2100, location: 'Room 1', notes: null },
      { id: 'later', title: 'Later', start_ts: nowSec + 3600, end_ts: nowSec + 5400, location: null, notes: null }
    ]

    const first = findDueMeetingPrep(events, [], 10, nowMs)
    expect(first?.id).toBe('soon')

    const afterPrep = findDueMeetingPrep(events, [`soon:${nowSec + 300}`], 10, nowMs)
    expect(afterPrep).toBeNull()
  })
})
