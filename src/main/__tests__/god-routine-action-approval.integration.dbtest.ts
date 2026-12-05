import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import Database from 'better-sqlite3-multiple-ciphers'
import { describe, expect, it } from 'vitest'
import { UseEngine } from '@offgrid/use'
import { makeUseDriver } from '../actions/use-driver'
import { buildRegistry } from '../actions/use-runtime'
import { createActionWorker } from '../actions/use-worker'
import { gateHost, onGateParked, whenActionParked, resolveActionGate } from '../actions/gate-host'
import { HOOKS, registerHook, unregisterHook } from '../bootstrap/hookRegistry'
import { NativeActionToolExtension } from '../tools/nativeActionToolExtension'
import type { NativeActionResponse } from '../actions/native-helper-logic'

/**
 * A God turn's actions stay parked until approved with the real engine, including the ones the
 * engine runs unasked for Chat: a calendar create (it can be undone) and opening a link.
 */
describe('God routine action approval with the real engine', () => {
  it.each(['mail_send', 'calendar_create_event', 'reminders_create', 'open_url'] as const)(
    '%s runs only once approved',
    async (name) => {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), 'god-routine-approval-'))
      const db = new Database(path.join(root, 'actions.db'))
      const executed: string[] = []
      const requests: Array<{ actionId: string }> = []
      const run = async (): Promise<NativeActionResponse> => ({ ok: true, result: { id: 'e1' } })
      const engine = new UseEngine({
        driver: makeUseDriver(db),
        registry: buildRegistry(run),
        device: {
          execute: async (action) => {
            executed.push(action.type)
            return { ok: true }
          }
        },
        gate: gateHost
      })
      const worker = createActionWorker(engine, { onParked: onGateParked })
      registerHook(HOOKS.actionsProposeApproval, (request: { actionId: string }) => {
        requests.push(request)
        return true
      })
      try {
        await engine.init()
        const extension = new NativeActionToolExtension(
          {
            run,
            taskUseEnabled: () => true,
            actions: {
              propose: (input, meta) => engine.propose(input, meta),
              waitForOutcome: (id, timeout) => worker.waitForOutcome(id, timeout),
              whenParked: whenActionParked,
              kick: () => worker.kick()
            }
          },
          'darwin'
        )

        const result = await extension.execute(
          name,
          {
            to: 'test@example.test',
            subject: 'Synthetic subject',
            body: 'Synthetic message',
            title: 'Synthetic event',
            start: '2026-10-12T12:00:00Z',
            end: '2026-10-12T13:00:00Z',
            url: 'https://example.test'
          },
          { actionSource: 'routine', conversationId: 'god-conversation' }
        )

        const text = typeof result === 'string' ? result : result.text
        expect(text).toMatch(/waiting for the user's approval/i)
        await expect.poll(() => requests.length).toBe(1)
        expect(executed).toEqual([])

        const finished = worker.waitForOutcome(requests[0]!.actionId, 5_000)
        resolveActionGate(requests[0]!.actionId, { kind: 'approve' })
        await finished
        expect(executed.length).toBeGreaterThan(0)
      } finally {
        await expect.poll(() => worker.draining()).toBe(false)
        unregisterHook(HOOKS.actionsProposeApproval)
        db.close()
        fs.rmSync(root, { recursive: true, force: true })
      }
    }
  )
})
