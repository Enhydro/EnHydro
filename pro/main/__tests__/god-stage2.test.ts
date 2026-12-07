import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let tempVaultDir = ''
vi.mock('electron', () => ({
  app: { getPath: () => tempVaultDir }
}))

import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { HOOKS, registerHook, unregisterHook } from '@offgrid/core/main/bootstrap/hookRegistry'
import {
  abandonActionGate,
  isActionGateParked,
  resolveActionGate
} from '@offgrid/core/main/actions/gate-host'
import { parseIcsEvents, validateIcsUrl } from '../crm/ics-calendar'
import { formatTodayPromptNote, getTodaySummary } from '../crm/today-context'
import { createGodStage2ToolExtension } from '../god/god-tools'

interface TodoRow {
  id: number
  text: string
  due: string | null
  due_at: number | null
  status: string
  created_at: number
}

interface EventRow {
  id: number
  title: string
  start_ts: number
  end_ts: number | null
  location: string | null
  source: string
}

function makeFakeApi(seed: {
  icsUrl?: string
  events?: EventRow[]
  todos?: TodoRow[]
} = {}): { api: ProMainApi; kv: Map<string, string>; todos: TodoRow[]; events: EventRow[] } {
  const kv = new Map<string, string>()
  if (seed.icsUrl) kv.set('crm:ics_calendar_url', JSON.stringify(seed.icsUrl))
  const events: EventRow[] = [...(seed.events ?? [])]
  const todos: TodoRow[] = [...(seed.todos ?? [])]
  let nextTodoId = todos.reduce((max, item) => Math.max(max, item.id), 0) + 1

  const db = {
    prepare: (sql: string) => ({
      get: (...params: unknown[]) => {
        if (sql.includes('FROM pro_kv')) {
          const val = kv.get(String(params[0]))
          return val === undefined ? undefined : { value: val }
        }
        if (sql.includes('FROM action_items') && sql.includes('LIKE')) {
          const needle = String(params[0]).replace(/^%|%$/g, '').toLowerCase()
          return todos.find(
            (item) =>
              (item.status === 'open' || item.status === 'suggested') &&
              item.text.toLowerCase().includes(needle)
          )
        }
        return undefined
      },
      all: (...params: unknown[]) => {
        if (sql.includes('FROM calendar_events')) {
          const nowSec = Number(params[0])
          const horizonSec = Number(params[1])
          return events
            .filter((ev) => (ev.end_ts ?? ev.start_ts) >= nowSec && ev.start_ts <= horizonSec)
            .sort((a, b) => a.start_ts - b.start_ts)
            .map((ev) => ({
              id: ev.id,
              title: ev.title,
              startTs: ev.start_ts,
              endTs: ev.end_ts ?? ev.start_ts,
              location: ev.location,
              source: ev.source
            }))
        }
        if (sql.includes('FROM action_items')) {
          return todos
            .filter((item) => item.status === 'open' || item.status === 'suggested')
            .map((item) => ({
              id: item.id,
              text: item.text,
              due: item.due,
              dueAt: item.due_at,
              status: item.status
            }))
        }
        return []
      },
      run: (...params: unknown[]) => {
        if (sql.includes('INSERT INTO action_items')) {
          const id = nextTodoId++
          todos.push({
            id,
            text: String(params[0]),
            due: params[2] ? String(params[2]) : null,
            due_at: typeof params[3] === 'number' ? params[3] : null,
            status: 'open',
            created_at: Number(params[4])
          })
          return { changes: 1, lastInsertRowid: id }
        }
        if (sql.includes("UPDATE action_items SET status = 'done'")) {
          const id = Number(params[0])
          const target = todos.find((item) => item.id === id && item.status !== 'done')
          if (!target) return { changes: 0 }
          target.status = 'done'
          return { changes: 1 }
        }
        return { changes: 0 }
      }
    })
  }

  return {
    api: { getDB: () => db } as unknown as ProMainApi,
    kv,
    todos,
    events
  }
}

beforeEach(() => {
  tempVaultDir = fs.mkdtempSync(path.join(os.tmpdir(), 'enhydro-god-stage2-'))
})

afterEach(() => {
  fs.rmSync(tempVaultDir, { recursive: true, force: true })
})

describe('ICS calendar parsing & URL validation', () => {
  it('validates https and normalizes webcal links while rejecting unsafe schemes', () => {
    expect(validateIcsUrl('webcal://calendar.google.com/cal.ics')).toBe(
      'https://calendar.google.com/cal.ics'
    )
    expect(validateIcsUrl('https://outlook.live.com/owa/calendar/basic.ics')).toBe(
      'https://outlook.live.com/owa/calendar/basic.ics'
    )
    expect(() => validateIcsUrl('file:///etc/passwd')).toThrow()
    expect(() => validateIcsUrl('javascript:alert(1)')).toThrow()
  })

  it('parses folded VEVENTs, skips cancelled events, and unescapes text', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'SUMMARY:Design Review\\, Team',
      'DTSTART:20261205T150000Z',
      'DTEND:20261205T160000Z',
      'LOCATION:Room ',
      ' 4B',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'SUMMARY:Cancelled Sync',
      'STATUS:CANCELLED',
      'DTSTART:20261205T170000Z',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n')

    const parsed = parseIcsEvents(ics)
    expect(parsed).toHaveLength(1)
    expect(parsed[0]).toMatchObject({
      title: 'Design Review, Team',
      startTs: Math.floor(Date.UTC(2026, 11, 5, 15, 0, 0) / 1000),
      endTs: Math.floor(Date.UTC(2026, 11, 5, 16, 0, 0) / 1000),
      location: 'Room 4B'
    })
  })
})

describe('Today summary & prompt note', () => {
  it('reports calendar not connected when no ICS link is configured', () => {
    const { api } = makeFakeApi()
    const summary = getTodaySummary(api, new Date(2026, 11, 5, 9, 0, 0))
    expect(summary.calendarConnected).toBe(false)
    expect(formatTodayPromptNote(summary)).toContain('Calendar: not connected')
  })

  it('includes upcoming events and open to-dos with due dates', () => {
    const now = new Date(2026, 11, 5, 9, 0, 0)
    const nowSec = Math.floor(now.getTime() / 1000)
    const { api } = makeFakeApi({
      icsUrl: 'https://example.com/cal.ics',
      events: [
        {
          id: 1,
          title: 'Standup',
          start_ts: nowSec + 1800,
          end_ts: nowSec + 3600,
          location: 'Zoom',
          source: 'ics'
        }
      ],
      todos: [
        {
          id: 7,
          text: 'Send release notes',
          due: '2026-12-06',
          due_at: now.getTime() + 86_400_000,
          status: 'open',
          created_at: now.getTime()
        }
      ]
    })

    const note = formatTodayPromptNote(getTodaySummary(api, now))
    expect(note).toContain('Standup (Zoom)')
    expect(note).toContain('[#7] Send release notes [due 2026-12-06]')
  })
})

describe('God Stage 2 tools', () => {
  it('marks read tools as read-only and runs them immediately in routine turns', async () => {
    const { api } = makeFakeApi()
    const notesDir = path.join(tempVaultDir, 'notes')
    fs.mkdirSync(notesDir, { recursive: true })
    fs.writeFileSync(path.join(notesDir, 'project.md'), '# Project Alpha\nLaunch checklist.\n')

    const ext = createGodStage2ToolExtension(api)
    expect(ext.isReadOnlyTool?.('read_today')).toBe(true)
    expect(ext.isReadOnlyTool?.('search_notes')).toBe(true)
    expect(ext.isReadOnlyTool?.('read_note')).toBe(true)
    expect(ext.isReadOnlyTool?.('add_todo')).toBe(false)
    expect(ext.isReadOnlyTool?.('complete_todo')).toBe(false)
    expect(ext.isReadOnlyTool?.('append_note')).toBe(false)

    const searchRes = await ext.execute(
      'search_notes',
      { query: 'Alpha' },
      { actionSource: 'routine', conversationId: 'god-1' }
    )
    expect(searchRes).toMatchObject({ status: 'completed' })
    expect(JSON.stringify(searchRes)).toContain('project.md')

    const readRes = await ext.execute(
      'read_note',
      { path: 'project.md' },
      { actionSource: 'routine', conversationId: 'god-1' }
    )
    expect(readRes).toMatchObject({ status: 'completed' })
    expect(JSON.stringify(readRes)).toContain('Launch checklist.')
  })

  it('parks mutating tools for approval in routine turns and executes only on approval', async () => {
    const { api, todos } = makeFakeApi()
    const ext = createGodStage2ToolExtension(api)
    let parkedActionId: string | null = null
    registerHook(HOOKS.actionsProposeApproval, (req: unknown) => {
      parkedActionId = (req as { actionId: string }).actionId
      return true
    })

    try {
      const result = await ext.execute(
        'add_todo',
        { text: 'Review Q4 metrics', due: '2026-12-07' },
        { actionSource: 'routine', conversationId: 'god-1' }
      )
      expect(typeof result).toBe('object')
      const parked = result as { status: string }
      expect(parked.status).toBe('pending')
      expect(parkedActionId).toBeTruthy()
      expect(todos).toHaveLength(0)
      expect(isActionGateParked(parkedActionId!)).toBe(true)

      resolveActionGate(parkedActionId!, { kind: 'approve' })
      await Promise.resolve()
      // Give the microtask continuation in gateHost a tick to run executeMutation.
      await new Promise((r) => setTimeout(r, 10))
      expect(todos).toHaveLength(1)
      expect(todos[0]).toMatchObject({ text: 'Review Q4 metrics', due: '2026-12-07', status: 'open' })
      abandonActionGate(parkedActionId!)
    } finally {
      unregisterHook(HOOKS.actionsProposeApproval)
    }
  })

  it('appends to notes and completes todos directly in normal chat', async () => {
    const { api, todos } = makeFakeApi({
      todos: [
        {
          id: 3,
          text: 'Water plants',
          due: null,
          due_at: null,
          status: 'open',
          created_at: 1
        }
      ]
    })
    const ext = createGodStage2ToolExtension(api)

    const doneRes = await ext.execute('complete_todo', { text: 'plants' }, { actionSource: 'chat' })
    expect(doneRes).toMatchObject({ status: 'completed' })
    expect(todos[0]?.status).toBe('done')

    const appendRes = await ext.execute(
      'append_note',
      { path: 'daily/log.md', content: '- Checked metrics' },
      { actionSource: 'chat' }
    )
    expect(appendRes).toMatchObject({ status: 'completed' })
    const saved = fs.readFileSync(path.join(tempVaultDir, 'notes', 'daily', 'log.md'), 'utf8')
    expect(saved).toContain('- Checked metrics')
  })
})
