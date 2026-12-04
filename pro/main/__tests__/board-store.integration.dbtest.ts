/** Board storage against a real SQLite database. */
import Database from 'better-sqlite3-multiple-ciphers'
import { describe, expect, it } from 'vitest'
import { createBoardStore } from '../board/board-store'
import { DEFAULT_RUN_LIMITS } from '../../shared/board'

function openStore(): ReturnType<typeof createBoardStore> {
  const db = new Database(':memory:')
  return createBoardStore({ getDB: () => db, runMigration: (sql) => void db.exec(sql) })
}

const newRun = {
  projectId: 'project',
  conversationId: null,
  goal: 'Compare two designs',
  agents: [
    {
      id: 'a',
      name: 'scout',
      model: null,
      role: 'scout',
      instructions: 'Look.',
      tools: [],
      skills: []
    }
  ],
  limits: DEFAULT_RUN_LIMITS
}

describe('board store', () => {
  it('keeps a run and its messages in posting order', () => {
    const store = openStore()
    const run = store.createRun(newRun)
    const base = { runId: run.id, model: null, replyTo: null, tokens: null }
    const first = store.appendMessage({
      ...base,
      authorKind: 'user',
      agentId: null,
      mentions: ['a'],
      text: '@scout start'
    })
    const second = store.appendMessage({
      ...base,
      authorKind: 'agent',
      agentId: 'a',
      mentions: [],
      text: 'Started.'
    })

    expect(store.getRun(run.id)).toEqual(run)
    expect(store.listMessages(run.id)).toEqual([first, second])
  })

  it('pins and unpins a message, leaving the others as they were', () => {
    const store = openStore()
    const run = store.createRun(newRun)
    const base = { runId: run.id, model: null, replyTo: null, tokens: null, mentions: [] }
    const first = store.appendMessage({ ...base, authorKind: 'user', agentId: null, text: 'One' })
    const second = store.appendMessage({ ...base, authorKind: 'agent', agentId: 'a', text: 'Two' })
    expect([first.pinned, second.pinned]).toEqual([false, false])

    store.setPinned(second.id, true)
    store.setPinned(second.id, true)
    expect(store.listMessages(run.id)).toEqual([first, { ...second, pinned: true }])

    store.setPinned(second.id, false)
    expect(store.listMessages(run.id)).toEqual([first, second])
  })

  it('reads messages saved before pins existed as unpinned and keeps pins on reopen', () => {
    const db = new Database(':memory:')
    const api = { getDB: () => db, runMigration: (sql: string) => void db.exec(sql) }
    const store = createBoardStore(api)
    const run = store.createRun(newRun)
    const message = store.appendMessage({
      runId: run.id,
      authorKind: 'user',
      agentId: null,
      model: null,
      replyTo: null,
      mentions: [],
      text: 'Keep it local.',
      tokens: null
    })
    db.exec('DROP TABLE pro_board_pins')

    const upgraded = createBoardStore(api)
    expect(upgraded.listMessages(run.id)).toEqual([message])
    upgraded.setPinned(message.id, true)
    expect(createBoardStore(api).listMessages(run.id)).toEqual([{ ...message, pinned: true }])
  })

  it('reads a run saved before skills existed with an empty skill list', () => {
    const store = openStore()
    const older = { id: 'a', name: 'scout', model: null, role: '', instructions: '' }
    const run = store.createRun({ ...newRun, agents: [older as (typeof newRun.agents)[number]] })

    expect(store.getRun(run.id)?.agents).toEqual([{ ...older, tools: [], skills: [] }])
  })

  it('reopens an interrupted run paused and leaves a stopped one stopped', () => {
    const store = openStore()
    const interrupted = store.createRun(newRun)
    const stopped = store.createRun(newRun)
    store.setOutcome(stopped.id, { state: 'stopped' })

    expect(store.pauseInterruptedRuns()).toBe(1)
    expect(store.getRun(interrupted.id)).toMatchObject({
      state: 'paused',
      pauseReason: 'app-closed'
    })
    expect(store.getRun(stopped.id)).toMatchObject({ state: 'stopped', pauseReason: null })
    expect(store.getRun(stopped.id)?.endedAt).toEqual(expect.any(Number))
  })

  it('returns null for an unknown run', () => {
    expect(openStore().getRun('missing')).toBeNull()
  })
})
