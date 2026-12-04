/**
 * The engine facade - propose() and the worker that drains the queue.
 *
 * The whole tenet in one file: the model (or any generator) only ever
 * proposes; this loop guarantees. A proposal is validated fail-closed,
 * minted into a durable ActionRecord, and enqueued exactly once. The worker
 * walks each record through the machine - resolve, gate, execute, verify -
 * checkpointing (record + machine snapshot) into the queue body at every
 * step, so a crash resumes exactly where it stopped.
 *
 * The no-double-fire discipline, concretely:
 * - every execution is journaled 'started' BEFORE the rail fires (write-
 *   ahead), so a crash mid-execute is detectable on resume;
 * - on resume over an orphaned 'started', the engine never blind re-fires:
 *   a verifiable handler verifies first (effect present -> done, absent ->
 *   the retry policy decides); a fuzzy handler goes to needs_help;
 * - a cross-rail escalation would be a re-fire and is governed by the same
 *   policy (reliability rule 7) - in R1 the router is the handler's declared
 *   rail, so there is exactly one rail per type.
 */
import {
  parseActionProposal,
  parseActionRecord,
  RISK_CLASSES,
  type ActionRecord,
  type ActionSource,
  type AttemptLogEntry,
  type RiskClass
} from './action'
import { createActionActor, type ActionMachineEvent } from './machine'
import { DurableQueue, type SqlDriver } from './queue'
import { retryDecision, runAttempt } from './retry'
import { computePayloadHash, gateAction, type GateCallback } from './gate'
import type { DeviceController } from './device'
import type { HandlerRegistry } from './registry'

export interface EngineHost {
  driver: SqlDriver
  gate: GateCallback
  device: DeviceController
  registry: HandlerRegistry
  now?: () => number
  newId?: () => string
  /** One execution attempt's time budget (a hung rail must not hold the lease). */
  attemptTimeoutMs?: number
  visibilityMs?: number
}

export type ProposeOutcome =
  { accepted: true; id: string; deduped: boolean } | { accepted: false; reason: string }

export type TickOutcome =
  | { id: string; outcome: 'done' | 'rejected' | 'needs_help'; record: ActionRecord }
  | { id: string; outcome: 'edited'; record: ActionRecord }
  | { id: string; outcome: 'poisoned'; error: string }

interface QueueBody {
  record: ActionRecord
  snapshot: unknown
}

/** The stricter of two risk classes wins (a proposal cannot understate risk). */
export function stricterRisk(a: RiskClass, b: RiskClass): RiskClass {
  return RISK_CLASSES.indexOf(a) >= RISK_CLASSES.indexOf(b) ? a : b
}

const fallbackId = (now: number): string =>
  `act_${now.toString(36)}_${Math.random().toString(36).slice(2, 10)}`

export class UseEngine {
  readonly queue: DurableQueue
  private readonly now: () => number
  private readonly newId: () => string
  private readonly attemptTimeoutMs: number

  constructor(private readonly host: EngineHost) {
    this.now = host.now ?? Date.now
    this.newId = host.newId ?? (() => globalThis.crypto?.randomUUID?.() ?? fallbackId(this.now()))
    this.attemptTimeoutMs = host.attemptTimeoutMs ?? 60_000
    this.queue = new DurableQueue(host.driver, {
      visibilityMs: host.visibilityMs,
      now: this.now
    })
  }

  async init(): Promise<void> {
    await this.queue.migrate()
  }

  /**
   * Validate fail-closed, mint the durable record, enqueue exactly once.
   * A duplicate of the same payload dedups (idempotency key defaults to
   * type + payload hash); an invalid or unknown proposal never becomes an
   * Action.
   */
  async propose(
    input: unknown,
    meta: { source: ActionSource; sourceRef?: string; idempotencyKey?: string }
  ): Promise<ProposeOutcome> {
    const parsed = parseActionProposal(input)
    if (!parsed.ok) {
      return { accepted: false, reason: parsed.error }
    }
    const proposal = parsed.value
    const handler = this.host.registry.get(proposal.type)
    if (!handler) {
      return { accepted: false, reason: `no handler registered for '${proposal.type}'` }
    }

    const now = this.now()
    const risk = stricterRisk(proposal.risk, handler.defaultRisk)
    const payloadHash = computePayloadHash({
      type: proposal.type,
      intent: proposal.intent,
      args: proposal.args,
      triggerAt: proposal.triggerAt
    })
    const record: ActionRecord = {
      ...proposal,
      risk,
      id: this.newId(),
      source: meta.source,
      sourceRef: meta.sourceRef,
      payloadHash,
      rail: handler.rail,
      idempotencyKey: meta.idempotencyKey ?? `${proposal.type}:${payloadHash}`,
      attempts: 0,
      attemptLog: [],
      verification: handler.verification,
      state: proposal.triggerAt ? 'scheduled' : 'resolving',
      createdAt: now,
      updatedAt: now
    }

    const decision = retryDecision({ risk, verification: handler.verification })
    // Approval UX v2: a reversible mutation - one whose handler can undo its
    // effect - runs without a pre-approval gate; the verified confirmation
    // plus Undo is the consent surface. Irreversible never auto-runs.
    const autoRunnable = risk === 'mutate' && typeof handler.undo === 'function'
    const actor = createActionActor({ risk, retryable: decision.retryable, autoRunnable })
    actor.send({ type: proposal.triggerAt ? 'SCHEDULE' : 'RESOLVE' })
    const body: QueueBody = { record, snapshot: actor.getPersistedSnapshot() }
    actor.stop()

    const enqueued = await this.queue.enqueue({
      id: record.id,
      idempotencyKey: record.idempotencyKey,
      body: JSON.stringify(body),
      triggerAt: proposal.triggerAt
    })
    return { accepted: true, id: record.id, deduped: !enqueued.enqueued }
  }

  /**
   * Process ONE due message to completion or parking. Returns undefined when
   * nothing is due. Deterministic single-worker drain - the Electron main
   * process calls this in a loop; tests call it step by step.
   */
  async tick(): Promise<TickOutcome | undefined> {
    const message = await this.queue.receive()
    if (!message) {
      return undefined
    }

    let record: ActionRecord
    let snapshot: unknown
    try {
      const body = JSON.parse(message.body) as QueueBody
      const parsed = parseActionRecord(body.record)
      if (!parsed.ok) {
        throw new Error(parsed.error)
      }
      record = parsed.value
      snapshot = body.snapshot
    } catch (error) {
      await this.queue.complete(message.id)
      return { id: message.id, outcome: 'poisoned', error: String(error) }
    }

    const handler = this.host.registry.get(record.type)
    if (!handler) {
      await this.queue.complete(message.id)
      return { id: message.id, outcome: 'poisoned', error: `no handler for '${record.type}'` }
    }

    const decision = retryDecision({
      risk: record.risk,
      verification: record.verification ?? 'none_fuzzy'
    })
    const autoRunnable = record.risk === 'mutate' && typeof handler.undo === 'function'
    const actor = createActionActor(
      { risk: record.risk, retryable: decision.retryable, autoRunnable },
      snapshot
    )
    const send = (type: ActionMachineEvent['type']): void => actor.send({ type })
    const rail = record.rail ?? handler.rail
    /** The last completed execution's executor verdict - fuzzy verify uses it. */
    let lastExecOk: boolean | undefined

    const checkpoint = async (): Promise<void> => {
      record = {
        ...record,
        state: actor.getSnapshot().value as ActionRecord['state'],
        updatedAt: this.now()
      }
      await this.queue.update(
        message.id,
        JSON.stringify({ record, snapshot: actor.getPersistedSnapshot() })
      )
    }
    const finish = async (outcome: 'done' | 'rejected' | 'needs_help'): Promise<TickOutcome> => {
      record = { ...record, state: outcome, updatedAt: this.now() }
      actor.stop()
      await this.queue.complete(message.id)
      return { id: record.id, outcome, record }
    }

    // Walk the machine until the record completes or parks.
    for (;;) {
      const state = actor.getSnapshot().value as string
      if (state === 'done' || state === 'rejected') {
        return finish(state)
      }
      if (state === 'needs_help') {
        return finish('needs_help')
      }

      if (state === 'proposed') {
        send(record.triggerAt ? 'SCHEDULE' : 'RESOLVE')
      } else if (state === 'scheduled') {
        // The queue only delivers a scheduled message once its trigger fired.
        send('RESOLVE')
      } else if (state === 'resolving') {
        // R1: slots pass through as proposed; the resolve layer lands in R2.
        send('RESOLVED')
      } else if (state === 'awaiting_approval') {
        const gated = await gateAction(record, this.host.gate)
        if (gated.outcome === 'rejected') {
          send('REJECT')
          continue
        }
        if (gated.outcome === 'edited') {
          // New args, new hash: park and re-gate on the next tick.
          record = gated.record
          await checkpoint()
          await this.queue.release(message.id)
          actor.stop()
          return { id: record.id, outcome: 'edited', record }
        }
        send('APPROVE')
        await checkpoint()
      } else if (state === 'ready') {
        send('EXECUTE')
      } else if (state === 'executing') {
        const orphan = record.attemptLog.at(-1)?.outcome === 'started'
        if (orphan) {
          // Crashed mid-fire. Close the orphan and never blind re-fire:
          // verifying decides (a verifiable handler checks the effect; a
          // fuzzy one cannot know, so VERIFY_FAIL routes it to needs_help).
          record = closeLastAttempt(record, 'error', 'interrupted - resumed after a crash')
          send('EXECUTED')
          await checkpoint()
          continue
        }
        // Write-ahead: journal the attempt BEFORE the rail fires.
        record = {
          ...record,
          attemptLog: [
            ...record.attemptLog,
            { rail, at: this.now(), outcome: 'started' } as AttemptLogEntry
          ]
        }
        await checkpoint()
        const attemptTimeoutMs = handler.attemptTimeoutMs ?? this.attemptTimeoutMs
        const attempt = await runAttempt(() => this.host.device.execute(record, rail), {
          timeoutMs: attemptTimeoutMs
        })
        if (attempt.kind === 'ok') {
          lastExecOk = attempt.value.ok
          record = closeLastAttempt(record, attempt.value.ok ? 'ok' : 'error', attempt.value.detail)
          if (attempt.value.ok && attempt.value.effectId) {
            // What the rail created - undo and audit point at this.
            record = { ...record, effectId: attempt.value.effectId }
          }
        } else {
          lastExecOk = false
          record = closeLastAttempt(
            record,
            attempt.kind,
            attempt.kind === 'error'
              ? String(attempt.error)
              : `no result within ${attemptTimeoutMs}ms`
          )
        }
        record = {
          ...record,
          attempts: record.attemptLog.filter((e) => e.outcome !== 'started').length
        }
        send('EXECUTED')
        await checkpoint()
      } else if (state === 'verifying') {
        let verified: boolean
        if (handler.verify) {
          try {
            verified = await handler.verify(record)
          } catch {
            verified = false
          }
        } else {
          // Fuzzy: the executor's own verdict is all there is.
          verified = lastExecOk === true
        }
        send(verified ? 'VERIFY_OK' : 'VERIFY_FAIL')
        await checkpoint()
      } else {
        await this.queue.complete(message.id)
        actor.stop()
        return { id: record.id, outcome: 'poisoned', error: `unknown machine state '${state}'` }
      }
    }
  }

  /** Reverse a done action through its handler's undo capability. */
  async undo(record: ActionRecord): Promise<UndoOutcome> {
    const handler = this.host.registry.get(record.type)
    if (!handler?.undo) {
      return { ok: false, detail: `'${record.type}' has no undo` }
    }
    if (!record.effectId) {
      return { ok: false, detail: 'nothing recorded to undo (no effect id)' }
    }
    try {
      return await handler.undo(record)
    } catch (error) {
      return { ok: false, detail: `undo failed: ${(error as Error).message}` }
    }
  }
}

/** Undo a completed action's effect through its handler's declared
 *  capability. Refuses when the handler has none or nothing was created -
 *  never guesses at how to reverse something. */
export type UndoOutcome = { ok: boolean; detail?: string }

function closeLastAttempt(
  record: ActionRecord,
  outcome: 'ok' | 'error' | 'timeout',
  detail?: string
): ActionRecord {
  const log = [...record.attemptLog]
  const last = log[log.length - 1]
  if (last && last.outcome === 'started') {
    log[log.length - 1] = { ...last, outcome, ...(detail ? { detail } : {}) }
  }
  return { ...record, attemptLog: log }
}
