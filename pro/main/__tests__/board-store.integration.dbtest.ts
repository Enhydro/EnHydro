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
    { id: 'a', name: 'scout', model: null, role: 'scout', instructions: 'Look.', tools: [] }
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
