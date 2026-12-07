/** The approval queue's decisions over a stand-in for its one table, so what it writes can be
 *  checked without the native database: nothing is recorded as approved unless something runs. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
import {
  abandonActionGate,
  gateHost,
  isActionGateParked
} from '@offgrid/core/main/actions/gate-host'
import { registerApprovalsService } from '../approvals/approvals-service'

type Handler = (event: unknown, ...args: unknown[]) => unknown

interface Row {
  id: number
  action_id: string
  source: string
  status: string
}

interface Statement {
  sql: string
  params: unknown[]
}

/** The one approval a test cares about, and every statement that writes. */
function startService(seed: Partial<Row> | null = {}): {
  invoke: (channel: string, ...args: unknown[]) => unknown
  row: () => Row | null
  writes: Statement[]
  audited: () => unknown[]
} {
  let row: Row | null = seed && {
    id: 1,
    action_id: 'act_row',
    source: 'routine',
    status: 'pending',
    ...seed
  }
  const writes: Statement[] = []
  const prepare = (sql: string): unknown => ({
    get: () => {
      if (!row) return undefined
      return sql.includes("status = 'pending'") && row.status !== 'pending' ? undefined : { ...row }
    },
    all: () => [],
    run: (...params: unknown[]) => {
      writes.push({ sql, params })
      if (sql.includes('INSERT OR IGNORE INTO pro_approvals')) {
        if (row) return { changes: 0, lastInsertRowid: 0 }
        row = { id: 1, action_id: String(params[0]), source: String(params[4]), status: 'pending' }
      } else if (sql.includes('UPDATE pro_approvals') && row) {
        const literal = /SET status = '(\w+)'/.exec(sql)?.[1]
        row.status = literal ?? String(params[0])
      }
      return { changes: 1, lastInsertRowid: 1 }
    }
  })
  const handlers = new Map<string, Handler>()
  registerApprovalsService({
    getDB: () => ({ prepare }),
    runMigration: () => undefined,
    registerHook,
    registerIpcHandler: (channel: string, handler: Handler) => void handlers.set(channel, handler),
    registerShutdownOwner: () => () => undefined
  } as unknown as ProMainApi)
  return {
    invoke: (channel, ...args) => handlers.get(channel)!({}, ...args),
    row: () => row,
    writes,
    audited: () =>
      writes.filter(({ sql }) => sql.includes('pro_approval_audit')).map(({ params }) => params[1])
  }
}

const action = (overrides: Partial<ActionRecord> = {}): ActionRecord =>
  ({
    id: 'act_row',
    type: 'reminder',
    intent: 'Remind me to send the deck',
    args: { title: 'Send the deck' },
    risk: 'mutate',
    source: 'routine',
    sourceRef: 'board:run-1',
    payloadHash: 'a'.repeat(64),
    rail: 'accessibility',
    idempotencyKey: 'k',
    attempts: 0,
    attemptLog: [],
    state: 'awaiting_approval',
    createdAt: 1,
    updatedAt: 1,
    ...overrides
  }) as ActionRecord

beforeEach(() => {
  sent.length = 0
})

afterEach(() => {
  for (const hook of [
    HOOKS.actionsProposeApproval,
    HOOKS.legacyMcpProposeApproval,
    HOOKS.actionsWithdrawApproval,
    HOOKS.actionsResolveChatDecision,
    HOOKS.actionsObserveTaskResult,
    HOOKS.actionsObserveChatToolResult
  ]) {
    unregisterHook(hook)
  }
  abandonActionGate('act_row')
})

describe('approving a row with nothing waiting behind it', () => {
  it.each(['routine', 'intent-bridge'])('records nothing for a %s row', (source) => {
    const service = startService({ source })
    expect(service.invoke('approvals:approve', 1)).toBe(false)
    expect(service.row()?.status).toBe('pending')
    expect(service.writes).toEqual([])
    expect(sent).toEqual([])
  })

  it('is refused by approve-for-chat when the action engine owns it, even with a parked gate', async () => {
    const service = startService(null)
    let resolved = false
    const decision = gateHost({ action: action() }).then((value) => {
      resolved = true
      return value
    })
    expect(service.invoke('approvals:approve-for-chat', 1)).toBe(false)
    await Promise.resolve()
    expect(resolved).toBe(false)
    expect(isActionGateParked('act_row')).toBe(true)
    expect(service.row()?.status).toBe('pending')
    expect(service.audited()).toEqual(['proposed'])

    expect(service.invoke('approvals:approve', 1)).toBe(true)
    await expect(decision).resolves.toEqual({ kind: 'approve' })
  })

  it('is still handed to Chat by approve-for-chat for an intent-bridge row', () => {
    const service = startService({ source: 'intent-bridge' })
    expect(service.invoke('approvals:approve-for-chat', 1)).toBe(true)
    expect(service.row()?.status).toBe('approved')
    expect(service.audited()).toEqual(['approved_for_chat'])
  })
})

describe('approving a parked action', () => {
  it('approvals:approve runs it once and records it', async () => {
    const service = startService(null)
    const decision = gateHost({ action: action() })
    expect(service.invoke('approvals:approve', 1)).toBe(true)
    await expect(decision).resolves.toEqual({ kind: 'approve' })
    expect(service.row()?.status).toBe('approved')
    expect(service.audited()).toEqual(['proposed', 'approved'])
    expect(service.invoke('approvals:approve', 1)).toBe(false)
  })
})

describe('an action offered again', () => {
  it('is rejected at once when its row was already rejected', async () => {
    const service = startService({ status: 'rejected' })
    await expect(gateHost({ action: action() })).resolves.toEqual({
      kind: 'reject',
      reason: 'You rejected this action, so it did not run.'
    })
    expect(isActionGateParked('act_row')).toBe(false)
    expect(service.row()?.status).toBe('rejected')
  })

  it.each(['approved', 'executed', 'failed'])(
    'waits to be decided again when its row says %s',
    async (status) => {
      const service = startService({ status })
      const decision = gateHost({ action: action() })
      expect(service.row()?.status).toBe('pending')
      expect(service.audited()).toEqual(['asked_again'])
      expect(sent).toContain('approvals:changed')
      expect(isActionGateParked('act_row')).toBe(true)
      expect(service.invoke('approvals:approve', 1)).toBe(true)
      await expect(decision).resolves.toEqual({ kind: 'approve' })
    }
  )

  it('is left as it is while still pending', () => {
    const service = startService()
    void gateHost({ action: action() })
    expect(service.audited()).toEqual([])
    expect(service.row()?.status).toBe('pending')
  })

  it('ends rejected when what proposed it no longer exists', async () => {
    const service = startService()
    await expect(
      gateHost({ action: action({ sourceRef: 'board:gone' }) }, { sourceGone: () => true })
    ).resolves.toMatchObject({ kind: 'reject' })
    expect(service.row()?.status).toBe('rejected')
    expect(service.audited()).toEqual(['withdrawn'])
  })
})
