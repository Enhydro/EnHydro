/**
 * The gate host bridging the engine's awaitable gate to the app's
 * fire-and-queue approval seam. Guards: the free build keeps its unchanged
 * run-now behaviour, a queued action parks until the approval surface
 * resolves it, and the request the surface receives carries everything the
 * card needs (id, type, payload hash, mapped kind).
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ActionRecord } from '@offgrid/use'
import { HOOKS, registerHook, unregisterHook } from '../../bootstrap/hookRegistry'
import {
  abandonActionGate,
  approvalConversation,
  approvalBypassed,
  gateHost,
  isActionGateParked,
  needsApproval,
  type GateHostDeps,
  onActionParked,
  onGateParked,
  parseGateDecision,
  pendingActionGateCount,
  railToKind,
  rejectActionGatesFrom,
  resolveActionGate,
  whenActionParked
} from '../gate-host'
import {
  approvalDecisionsReady,
  holdApprovalDecisions,
  releaseApprovalDecisions
} from '../approval-surface'
import { runsWithoutAsking } from '../tool-autonomy'

// The rule's own production binding reads the database; these tests hand it its inputs.
vi.mock('../../database', () => ({ getSetting: vi.fn(), getRagConversation: vi.fn() }))

const record = (overrides: Partial<ActionRecord> = {}): ActionRecord =>
  ({
    type: 'reminder',
    intent: 'remind me to send the deck',
    args: { title: 'Send the deck' },
    risk: 'mutate',
    id: 'act_1',
    source: 'chat',
    sourceRef: 'chat-1',
    payloadHash: 'a'.repeat(64),
    // Default to a Computer Use rail. Connector and visual rails use the source
    // policy; semantic actions use their own risk-specific path.
    rail: 'accessibility',
    idempotencyKey: 'k',
    attempts: 0,
    attemptLog: [],
    state: 'awaiting_approval',
    createdAt: 1,
    updatedAt: 1,
    ...overrides
  }) as ActionRecord

afterEach(() => {
  unregisterHook(HOOKS.actionsProposeApproval)
  unregisterHook(HOOKS.legacyMcpProposeApproval)
  unregisterHook(HOOKS.actionsWithdrawApproval)
  releaseApprovalDecisions()
  abandonActionGate('act_1')
  abandonActionGate('act_2')
  abandonActionGate('act_3')
})

describe('railToKind', () => {
  it('maps the engine rails onto the approval kinds', () => {
    expect(railToKind('semantic')).toBe('native')
    expect(railToKind('browser')).toBe('browser')
    expect(railToKind('connector')).toBe('mcp')
    expect(railToKind('accessibility')).toBe('computer')
    expect(railToKind('vision')).toBe('computer')
    expect(railToKind(undefined)).toBe('native')
  })
})

describe('gateHost', () => {
  it('free build (nothing listening): approves immediately - unchanged behaviour', async () => {
    const decision = await gateHost({ action: record() })
    expect(decision).toEqual({ kind: 'approve' })
    expect(pendingActionGateCount()).toBe(0)
  })

  it('a handler that declines to queue also lets the action run', async () => {
    registerHook(HOOKS.actionsProposeApproval, () => false)
    const decision = await gateHost({
      action: record({ source: 'reasoning', sourceRef: undefined })
    })
    expect(decision).toEqual({ kind: 'approve' })
  })

  it('a routine never runs a change that nothing could ask approval for', async () => {
    // Review finding: with no approval queued, a routine's write ran unattended.
    registerHook(HOOKS.actionsProposeApproval, () => false)
    const routine = record({ source: 'routine', sourceRef: undefined })
    expect(await gateHost({ action: routine })).toMatchObject({ kind: 'reject' })
    unregisterHook(HOOKS.actionsProposeApproval)
    expect(await gateHost({ action: routine })).toMatchObject({ kind: 'reject' })
    // Reading is fine on its own.
    expect(
      await gateHost({ action: record({ source: 'routine', risk: 'read', rail: 'semantic' }) })
    ).toEqual({ kind: 'approve' })
  })

  it('a non-chat queued action parks until Action Approval resolves it', async () => {
    const seen = vi.fn(() => true)
    registerHook(HOOKS.actionsProposeApproval, seen)

    const parked = gateHost({ action: record({ source: 'routine', sourceRef: undefined }) })
    expect(pendingActionGateCount()).toBe(1)

    expect(resolveActionGate('act_1', { kind: 'approve' })).toBe(true)
    await expect(parked).resolves.toEqual({ kind: 'approve' })
    expect(pendingActionGateCount()).toBe(0)
  })

  it('a routine waits for approval even for a native action Chat runs straight away', async () => {
    const queued = vi.fn(() => true)
    registerHook(HOOKS.actionsProposeApproval, queued)
    const sendMail: Partial<ActionRecord> = {
      type: 'mail_send' as ActionRecord['type'],
      rail: 'semantic',
      risk: 'mutate'
    }

    // Asked in Chat: runs.
    await expect(gateHost({ action: record(sendMail) })).resolves.toEqual({ kind: 'approve' })
    expect(queued).not.toHaveBeenCalled()

    // From a routine, with nobody watching: waits for the approval card.
    const parked = gateHost({
      action: record({ ...sendMail, source: 'routine', sourceRef: 'god-1' })
    })
    expect(queued).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'native', source: 'routine' })
    )
    expect(pendingActionGateCount()).toBe(1)
    resolveActionGate('act_1', { kind: 'approve' })
    await expect(parked).resolves.toEqual({ kind: 'approve' })

    // Reading needs no approval, from anywhere.
    await expect(
      gateHost({ action: record({ ...sendMail, risk: 'read', source: 'routine' }) })
    ).resolves.toEqual({ kind: 'approve' })
  })

  it('the request carries what the card needs: id, type, hash, mapped kind, args', async () => {
    let request: Record<string, unknown> = {}
    registerHook(HOOKS.actionsProposeApproval, (req: Record<string, unknown>) => {
      request = req
      return true
    })
    const parked = gateHost({
      action: record({
        rail: 'vision',
        risk: 'irreversible',
        source: 'routine',
        sourceRef: undefined
      })
    })
    expect(request).toMatchObject({
      kind: 'computer',
      risk: 'irreversible',
      actionId: 'act_1',
      actionType: 'reminder',
      payloadHash: 'a'.repeat(64),
      title: 'remind me to send the deck',
      args: { title: 'Send the deck' },
      source: 'routine'
    })
    resolveActionGate('act_1', { kind: 'reject', reason: 'no' })
    await expect(parked).resolves.toEqual({ kind: 'reject', reason: 'no' })
  })

  it('reject and edit decisions pass through untouched', async () => {
    registerHook(HOOKS.actionsProposeApproval, () => true)
    const first = gateHost({ action: record({ source: 'routine', sourceRef: undefined }) })
    resolveActionGate('act_1', { kind: 'edit', args: { title: 'Send the v2 deck' } })
    await expect(first).resolves.toEqual({ kind: 'edit', args: { title: 'Send the v2 deck' } })
  })

  it('rejects every parked action from one source, and only those', async () => {
    registerHook(HOOKS.actionsProposeApproval, () => true)
    const routine = { source: 'routine' as const }
    const first = gateHost({ action: record({ ...routine, id: 'act_1', sourceRef: 'board:a' }) })
    const second = gateHost({ action: record({ ...routine, id: 'act_2', sourceRef: 'board:a' }) })
    const other = gateHost({ action: record({ ...routine, id: 'act_3', sourceRef: 'board:ab' }) })

    expect(rejectActionGatesFrom('board:a', 'The board was deleted.')).toEqual(['act_1', 'act_2'])

    const rejected = { kind: 'reject', reason: 'The board was deleted.' }
    await expect(first).resolves.toEqual(rejected)
    await expect(second).resolves.toEqual(rejected)
    expect(pendingActionGateCount()).toBe(1)
    expect(rejectActionGatesFrom('board:a', 'Again.')).toEqual([])
    resolveActionGate('act_3', { kind: 'approve' })
    await expect(other).resolves.toEqual({ kind: 'approve' })
  })

  describe('with "Let tools run without asking"', () => {
    const switchedOnAt = 100
    const autonomy = (since: number): GateHostDeps => ({
      runsWithoutAsking: (action) =>
        runsWithoutAsking(action, {
          autonomousSince: () => since,
          isGodConversation: (id) => id === 'god-1'
        })
    })

    it('approves a Board action without queueing it when the setting is on', async () => {
      const queued = vi.fn(() => true)
      registerHook(HOOKS.actionsProposeApproval, queued)
      const board = record({ source: 'routine', sourceRef: 'board:run-1', createdAt: 150 })

      await expect(gateHost({ action: board }, autonomy(switchedOnAt))).resolves.toEqual({
        kind: 'approve'
      })
      expect(queued).not.toHaveBeenCalled()
      expect(pendingActionGateCount()).toBe(0)
      expect(isActionGateParked('act_1')).toBe(false)
    })

    it.each(['calendar', 'reminder', 'open'] as const)(
      'holds an irreversible God %s action only while the setting is off',
      async (type) => {
        registerHook(HOOKS.actionsProposeApproval, () => true)
        const action = record({
          type,
          rail: 'semantic',
          risk: 'irreversible',
          source: 'routine',
          sourceRef: 'god-1',
          createdAt: 150
        })

        await expect(gateHost({ action }, autonomy(switchedOnAt))).resolves.toEqual({
          kind: 'approve'
        })
        const parked = gateHost({ action }, autonomy(0))
        expect(isActionGateParked('act_1')).toBe(true)
        resolveActionGate('act_1', { kind: 'reject' })
        await expect(parked).resolves.toEqual({ kind: 'reject' })
      }
    )

    it('queues the same action when the setting is off', async () => {
      const queued = vi.fn(() => true)
      registerHook(HOOKS.actionsProposeApproval, queued)
      const board = record({ source: 'routine', sourceRef: 'board:run-1', createdAt: 150 })

      const parked = gateHost({ action: board }, autonomy(0))
      expect(queued).toHaveBeenCalledOnce()
      expect(isActionGateParked('act_1')).toBe(true)
      resolveActionGate('act_1', { kind: 'approve' })
      await expect(parked).resolves.toEqual({ kind: 'approve' })
      expect(isActionGateParked('act_1')).toBe(false)
    })

    it('still queues an action that was created before the setting went on', async () => {
      const queued = vi.fn(() => true)
      registerHook(HOOKS.actionsProposeApproval, queued)
      const earlier = record({ source: 'routine', sourceRef: 'god-1', createdAt: 50 })

      const parked = gateHost({ action: earlier }, autonomy(switchedOnAt))
      expect(queued).toHaveBeenCalledOnce()
      expect(pendingActionGateCount()).toBe(1)
      resolveActionGate('act_1', { kind: 'reject', reason: 'no' })
      await expect(parked).resolves.toEqual({ kind: 'reject', reason: 'no' })
    })

    it('still queues a paired browser action when the setting is on', async () => {
      const queued = vi.fn(() => true)
      registerHook(HOOKS.actionsProposeApproval, queued)
      const bridge = record({ source: 'routine', sourceRef: 'browser:chrome-1', createdAt: 150 })

      const parked = gateHost({ action: bridge }, autonomy(switchedOnAt))
      expect(queued).toHaveBeenCalledOnce()
      resolveActionGate('act_1', { kind: 'approve' })
      await parked
    })
  })

  it('resolving an unknown action reports false instead of throwing', () => {
    expect(resolveActionGate('act_ghost', { kind: 'approve' })).toBe(false)
  })

  it('falls back to the legacy mcp hook when the new one is unregistered', async () => {
    const legacy = vi.fn(() => true)
    registerHook(HOOKS.legacyMcpProposeApproval, legacy)
    const parked = gateHost({ action: record({ source: 'routine', sourceRef: undefined }) })
    expect(legacy).toHaveBeenCalled()
    resolveActionGate('act_1', { kind: 'approve' })
    await parked
  })
})

describe('the park signals', () => {
  it('whenActionParked resolves immediately for an already-parked action', async () => {
    registerHook(HOOKS.actionsProposeApproval, () => true)
    const parked = gateHost({ action: record({ source: 'routine', sourceRef: undefined }) })
    await whenActionParked('act_1') // already pending: resolves now
    resolveActionGate('act_1', { kind: 'approve' })
    await parked
  })

  it('whenActionParked resolves when the park happens later', async () => {
    registerHook(HOOKS.actionsProposeApproval, () => true)
    const waiting = whenActionParked('act_1')
    const parked = gateHost({ action: record({ source: 'routine', sourceRef: undefined }) })
    await waiting
    resolveActionGate('act_1', { kind: 'approve' })
    await parked
  })

  it('onGateParked notifies global listeners and unsubscribe stops them', async () => {
    registerHook(HOOKS.actionsProposeApproval, () => true)
    let fired = 0
    const unsubscribe = onGateParked(() => {
      fired += 1
    })
    const first = gateHost({ action: record({ source: 'routine', sourceRef: undefined }) })
    expect(fired).toBe(1)
    resolveActionGate('act_1', { kind: 'approve' })
    await first

    unsubscribe()
    const second = gateHost({
      action: record({ id: 'act_2', source: 'routine', sourceRef: undefined })
    })
    expect(fired).toBe(1)
    resolveActionGate('act_2', { kind: 'approve' })
    await second
  })

  it('a cancelled action-specific parked observer does not fire', async () => {
    registerHook(HOOKS.actionsProposeApproval, () => true)
    const listener = vi.fn()
    const unsubscribe = onActionParked('act_1', listener)
    unsubscribe()
    const parked = gateHost({ action: record({ source: 'routine', sourceRef: undefined }) })
    expect(listener).not.toHaveBeenCalled()
    resolveActionGate('act_1', { kind: 'approve' })
    await parked
  })

  it('pendingActionGateCount tracks parks and abandonActionGate drops one', () => {
    registerHook(HOOKS.actionsProposeApproval, () => true)
    void gateHost({ action: record({ source: 'routine', sourceRef: undefined }) })
    expect(pendingActionGateCount()).toBe(1)
    expect(abandonActionGate('act_1')).toBe(true)
    expect(abandonActionGate('act_1')).toBe(false)
    expect(pendingActionGateCount()).toBe(0)
  })
})

/** Lets every already-resolved promise continuation run. */
const flush = (): Promise<void> => new Promise((resolve) => setImmediate(resolve))

describe('before the approval queue exists', () => {
  const deps: GateHostDeps = { ready: approvalDecisionsReady }
  const routineConnector = record({
    rail: 'connector',
    type: 'connector',
    source: 'routine',
    sourceRef: 'board:run-1'
  })

  it('is released unless startup holds it', async () => {
    await expect(approvalDecisionsReady()).resolves.toBe(true)
    await expect(gateHost({ action: routineConnector }, deps)).resolves.toMatchObject({
      kind: 'reject'
    })
  })

  it('waits for the queue instead of deciding an action offered again at startup', async () => {
    holdApprovalDecisions()
    const settled = vi.fn()
    const parked = gateHost({ action: routineConnector }, deps)
    void parked.then(settled)
    await flush()
    expect(settled).not.toHaveBeenCalled()

    const queued = vi.fn(() => true)
    registerHook(HOOKS.actionsProposeApproval, queued)
    releaseApprovalDecisions()
    await whenActionParked('act_1')
    expect(queued).toHaveBeenCalledOnce()
    expect(settled).not.toHaveBeenCalled()

    resolveActionGate('act_1', { kind: 'approve' })
    await expect(parked).resolves.toEqual({ kind: 'approve' })
  })

  it('rejects a held action, without running it, when approvals could not be set up', async () => {
    holdApprovalDecisions()
    // Without a queue, an action that is not a routine would otherwise be approved.
    const parked = gateHost(
      { action: record({ source: 'reasoning', sourceRef: undefined }) },
      deps
    )
    releaseApprovalDecisions(false)

    await expect(parked).resolves.toMatchObject({ kind: 'reject' })
    expect(pendingActionGateCount()).toBe(0)
  })

  it('takes decisions again once approvals are set up after a failed start', async () => {
    releaseApprovalDecisions(false)
    releaseApprovalDecisions()

    await expect(approvalDecisionsReady()).resolves.toBe(true)
  })

  it('does not approve a gated action that is not a routine while held', async () => {
    holdApprovalDecisions()
    const settled = vi.fn()
    void gateHost({ action: record({ source: 'reasoning', sourceRef: undefined }) }, deps).then(
      settled
    )
    await flush()
    expect(settled).not.toHaveBeenCalled()
  })

  it('never holds back what needs no approval', async () => {
    holdApprovalDecisions()
    await expect(gateHost({ action: record() }, deps)).resolves.toEqual({ kind: 'approve' })
    await expect(
      gateHost({ action: record({ rail: 'semantic', source: 'reasoning' }) }, deps)
    ).resolves.toEqual({ kind: 'approve' })
  })
})

describe('when what proposed an action no longer exists', () => {
  const orphan = record({ source: 'routine', sourceRef: 'board:gone' })
  const gone = { kind: 'reject', reason: 'What asked for this no longer exists.' }

  it('rejects it unasked and unrun, and withdraws its approval', async () => {
    const queued = vi.fn(() => true)
    const withdrawn = vi.fn()
    const runsUnasked = vi.fn(() => true)
    registerHook(HOOKS.actionsProposeApproval, queued)
    registerHook(HOOKS.actionsWithdrawApproval, withdrawn)
    const sourceGone = vi.fn(() => true)

    await expect(
      gateHost({ action: orphan }, { sourceGone, runsWithoutAsking: runsUnasked })
    ).resolves.toEqual(gone)
    expect(sourceGone).toHaveBeenCalledWith('board:gone')
    expect(withdrawn).toHaveBeenCalledWith('act_1', gone.reason)
    expect(queued).not.toHaveBeenCalled()
    expect(runsUnasked).not.toHaveBeenCalled()
    expect(pendingActionGateCount()).toBe(0)
  })

  it('asks as before while the source still exists, or when the action has none', async () => {
    registerHook(HOOKS.actionsProposeApproval, () => true)
    const sourceGone = vi.fn(() => false)
    const first = gateHost({ action: orphan }, { sourceGone })
    expect(isActionGateParked('act_1')).toBe(true)
    resolveActionGate('act_1', { kind: 'approve' })
    await expect(first).resolves.toEqual({ kind: 'approve' })

    sourceGone.mockClear()
    const second = gateHost(
      { action: record({ source: 'routine', sourceRef: undefined }) },
      { sourceGone }
    )
    expect(sourceGone).not.toHaveBeenCalled()
    resolveActionGate('act_1', { kind: 'approve' })
    await second
  })

  it('asks only once the approval queue has loaded, so the source can be known', async () => {
    holdApprovalDecisions()
    const sourceGone = vi.fn(() => true)
    const decision = gateHost({ action: orphan }, { ready: approvalDecisionsReady, sourceGone })
    await flush()
    expect(sourceGone).not.toHaveBeenCalled()
    releaseApprovalDecisions()
    await expect(decision).resolves.toEqual(gone)
  })
})

describe('parseGateDecision', () => {
  it('accepts the three decision shapes and nothing else', () => {
    expect(parseGateDecision({ kind: 'approve' })).toEqual({ kind: 'approve' })
    expect(parseGateDecision({ kind: 'reject', reason: 'no' })).toEqual({
      kind: 'reject',
      reason: 'no'
    })
    expect(parseGateDecision({ kind: 'reject', reason: 42 })).toEqual({ kind: 'reject' })
    expect(parseGateDecision({ kind: 'edit', args: { title: 'x' } })).toEqual({
      kind: 'edit',
      args: { title: 'x' }
    })
    expect(parseGateDecision({ kind: 'edit', args: [] })).toBeNull()
    expect(parseGateDecision({ kind: 'edit' })).toBeNull()
    expect(parseGateDecision({ kind: 'sudo' })).toBeNull()
    expect(parseGateDecision('approve')).toBeNull()
    expect(parseGateDecision(null)).toBeNull()
  })
})

describe('needsApproval', () => {
  it('gates connector and task rails and leaves semantic actions to their own policy', () => {
    expect(needsApproval(record({ rail: 'connector' }))).toBe(true)
    expect(needsApproval(record({ rail: 'accessibility' }))).toBe(true)
    expect(needsApproval(record({ rail: 'vision' }))).toBe(true)
    expect(needsApproval(record({ rail: 'browser' }))).toBe(true)
    expect(needsApproval(record({ rail: 'semantic' }))).toBe(false)
    expect(needsApproval(record({ rail: undefined }))).toBe(false)
  })

  it('starts a Chat-owned browser task without proposing an approval', async () => {
    const proSaw = vi.fn(() => true)
    registerHook(HOOKS.actionsProposeApproval, proSaw)
    const decision = await gateHost({ action: record({ rail: 'browser', type: 'web_use' }) })
    expect(proSaw).not.toHaveBeenCalled()
    expect(decision).toEqual({ kind: 'approve' })
    expect(pendingActionGateCount()).toBe(0)
  })

  it('starts a Chat-owned connector action without proposing an approval', async () => {
    const proSaw = vi.fn(() => true)
    registerHook(HOOKS.actionsProposeApproval, proSaw)
    const decision = await gateHost({
      action: record({ rail: 'connector', type: 'connector' })
    })
    expect(proSaw).not.toHaveBeenCalled()
    expect(decision).toEqual({ kind: 'approve' })
    expect(pendingActionGateCount()).toBe(0)
  })
})

describe('approvalConversation', () => {
  it('uses only a valid Chat sourceRef as the inline approval owner', () => {
    expect(approvalConversation(record())).toBe('chat-1')
    expect(approvalConversation(record({ source: 'routine' }))).toBeNull()
    expect(approvalConversation(record({ sourceRef: '  ' }))).toBeNull()
  })
})

describe('approvalBypassed (OFFGRID_AUTO_APPROVE testing escape hatch)', () => {
  afterEach(() => {
    delete process.env.OFFGRID_AUTO_APPROVE
  })

  it('is off by default', () => {
    delete process.env.OFFGRID_AUTO_APPROVE
    expect(approvalBypassed()).toBe(false)
  })

  it('approves every gated action immediately, without parking, when set', async () => {
    process.env.OFFGRID_AUTO_APPROVE = '1'
    expect(approvalBypassed()).toBe(true)
    const before = pendingActionGateCount()
    const decision = await gateHost({ action: record({ risk: 'irreversible' }) })
    expect(decision).toEqual({ kind: 'approve' })
    expect(pendingActionGateCount()).toBe(before) // never parked for a human
  })
})
