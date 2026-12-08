/** The approval queue against a real SQLite database: which pending rows have an action waiting
 *  behind them, and that an action offered again after a restart is announced. */
import Database from 'better-sqlite3-multiple-ciphers'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ActionRecord } from '@offgrid/use'

const sent = vi.hoisted(() => [] as string[])
vi.mock('electron', () => ({
  BrowserWindow: {
    getAllWindows: () => [
      { isDestroyed: () => false, webContents: { send: (channel: string) => sent.push(channel) } }
    ]
  }
}))

import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { HOOKS, registerHook, unregisterHook } from '@offgrid/core/main/bootstrap/hookRegistry'
import { abandonActionGate, gateHost } from '@offgrid/core/main/actions/gate-host'
import {
  proposeActionApproval,
  type ActionApprovalRequest
} from '@offgrid/core/main/actions/approval'
import { registerApprovalsService, type ApprovalRecord } from '../approvals/approvals-service'

type Handler = (event: unknown, ...args: unknown[]) => unknown

function startService(): Map<string, Handler> {
  const db = new Database(':memory:')
  const handlers = new Map<string, Handler>()
  const api = {
    getDB: () => db,
    runMigration: (sql: string) => void db.exec(sql),
    registerHook,
    registerIpcHandler: (channel: string, handler: Handler) => void handlers.set(channel, handler),
    registerShutdownOwner: () => () => undefined
  } as unknown as ProMainApi
  registerApprovalsService(api)
  return handlers
}

const action = (id: string): ActionRecord =>
  ({
    id,
    type: 'reminder',
    intent: 'Remind me to send the deck',
    args: { title: 'Send the deck' },
    risk: 'mutate',
    source: 'routine',
    sourceRef: 'board:run-1',
    payloadHash: 'a'.repeat(64),
    rail: 'semantic',
    idempotencyKey: id,
    attempts: 0,
    attemptLog: [],
    state: 'awaiting_approval',
    createdAt: 1,
    updatedAt: 1
  }) as ActionRecord

afterEach(() => {
  unregisterHook(HOOKS.actionsProposeApproval)
  unregisterHook(HOOKS.legacyMcpProposeApproval)
  unregisterHook(HOOKS.actionsWithdrawApproval)
  unregisterHook(HOOKS.actionsResolveChatDecision)
  unregisterHook(HOOKS.actionsObserveTaskResult)
  unregisterHook(HOOKS.actionsObserveChatToolResult)
  abandonActionGate('act_parked')
  sent.length = 0
})

describe('approvals service', () => {
  it('marks a pending row as waiting only while its action is parked at the gate', async () => {
    const handlers = startService()
    const list = (): ApprovalRecord[] =>
      handlers.get('approvals:list')!({}, 'pending') as ApprovalRecord[]

    const parked = gateHost({ action: action('act_parked') })
    // A row with nothing behind it, as an intent bridge or a previous launch leaves.
    proposeActionApproval({
      kind: 'native',
      title: 'Left from before',
      detail: '',
      risk: 'mutate',
      args: {},
      source: 'routine',
      actionId: 'act_orphan',
      actionType: 'reminder',
      payloadHash: 'b'.repeat(64)
    })

    const waiting = Object.fromEntries(list().map((entry) => [entry.actionId, entry.waiting]))
    expect(waiting).toEqual({ act_parked: true, act_orphan: false })

    const parkedRow = list().find((entry) => entry.actionId === 'act_parked')!
    expect(handlers.get('approvals:approve')!({}, parkedRow.id)).toBe(true)
    await expect(parked).resolves.toEqual({ kind: 'approve' })
    const history = handlers.get('approvals:list')!({}, 'all') as ApprovalRecord[]
    expect(history.find((entry) => entry.actionId === 'act_parked')?.waiting).toBe(false)
  })

  const statuses = (handlers: Map<string, Handler>): Record<string, string> =>
    Object.fromEntries(
      (handlers.get('approvals:list')!({}, 'all') as ApprovalRecord[]).map((entry) => [
        entry.actionId,
        entry.status
      ])
    )
  const rowId = (handlers: Map<string, Handler>): number =>
    (handlers.get('approvals:list')!({}, 'all') as ApprovalRecord[])[0]!.id

  it('records no approval for a row with nothing waiting behind it', () => {
    const handlers = startService()
    proposeActionApproval({
      kind: 'native',
      title: 'Left from before',
      detail: '',
      risk: 'mutate',
      args: {},
      source: 'routine',
      actionId: 'act_parked',
      actionType: 'reminder',
      payloadHash: 'b'.repeat(64)
    })
    const id = rowId(handlers)
    expect(handlers.get('approvals:approve')!({}, id)).toBe(false)
    expect(handlers.get('approvals:approve-for-chat')!({}, id)).toBe(false)
    expect(statuses(handlers)).toEqual({ act_parked: 'pending' })
  })

  it('rejects at once an action offered again after its row was rejected', async () => {
    const handlers = startService()
    const first = gateHost({ action: action('act_parked') })
    expect(handlers.get('approvals:reject')!({}, rowId(handlers))).toBe(true)
    await first

    await expect(gateHost({ action: action('act_parked') })).resolves.toEqual({
      kind: 'reject',
      reason: 'You rejected this action, so it did not run.'
    })
  })

  it('asks again for an approved action that is offered again', async () => {
    const handlers = startService()
    const first = gateHost({ action: action('act_parked') })
    const id = rowId(handlers)
    expect(handlers.get('approvals:approve')!({}, id)).toBe(true)
    await first

    const again = gateHost({ action: action('act_parked') })
    expect(statuses(handlers)).toEqual({ act_parked: 'pending' })
    expect(handlers.get('approvals:approve')!({}, id)).toBe(true)
    await expect(again).resolves.toEqual({ kind: 'approve' })
  })

  it('ends a row left from an earlier launch rejected when its source is gone', async () => {
    const handlers = startService()
    proposeActionApproval({
      kind: 'native',
      title: 'Left from before',
      detail: '',
      risk: 'mutate',
      args: {},
      source: 'routine',
      actionId: 'act_parked',
      actionType: 'reminder',
      payloadHash: 'b'.repeat(64)
    })
    await expect(
      gateHost({ action: action('act_parked') }, { sourceGone: () => true })
    ).resolves.toMatchObject({ kind: 'reject' })
    expect(statuses(handlers)).toEqual({ act_parked: 'rejected' })
  })

  it('announces an action offered again, though its row already exists', () => {
    startService()
    const request: ActionApprovalRequest = {
      kind: 'native',
      title: 'Remind me',
      detail: '',
      risk: 'mutate',
      args: {},
      source: 'routine',
      actionId: 'act_again',
      actionType: 'reminder',
      payloadHash: 'c'.repeat(64)
    }
    expect(proposeActionApproval(request)).toBe(true)
    expect(sent.filter((channel) => channel === 'approvals:changed')).toHaveLength(1)

    expect(proposeActionApproval(request)).toBe(true)
    expect(sent.filter((channel) => channel === 'approvals:changed')).toHaveLength(2)
  })
})
