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

  it('deletes a run with its messages, pins, token estimates and paused agents', () => {
    const db = new Database(':memory:')
    const store = createBoardStore({ getDB: () => db, runMigration: (sql) => void db.exec(sql) })
    const fill = (runId: string): string => {
      const message = store.appendMessage({
        runId,
        authorKind: 'agent',
        agentId: 'a',
        model: null,
        replyTo: null,
        mentions: [],
        text: 'Estimated.',
        tokens: 4,
        estimatedTokens: true
      })
      store.setPinned(message.id, true)
      store.setAgentPaused(runId, 'a', true)
      return message.id
    }
    const doomed = store.createRun(newRun)
    const kept = store.createRun(newRun)
    const doomedMessage = fill(doomed.id)
    fill(kept.id)
    const keptMessages = store.listMessages(kept.id)

    store.deleteRun(doomed.id)

    expect(store.getRun(doomed.id)).toBeNull()
    expect(store.listMessages(doomed.id)).toEqual([])
    expect(store.listPausedAgentIds(doomed.id)).toEqual([])
    const count = (table: string): number =>
      (
        db
          .prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE message_id = ?`)
          .get(doomedMessage) as { n: number }
      ).n
    expect(count('pro_board_pins')).toBe(0)
    expect(count('pro_board_estimated_tokens')).toBe(0)

    expect(store.listRuns()).toEqual([kept])
    expect(store.listMessages(kept.id)).toEqual(keptMessages)
    expect(keptMessages[0]).toMatchObject({ pinned: true, estimatedTokens: true })
    expect(store.listPausedAgentIds(kept.id)).toEqual(['a'])
  })

  it('returns null for an unknown run', () => {
    expect(openStore().getRun('missing')).toBeNull()
  })
})
