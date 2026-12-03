/**
 * The gate seam - approve / edit / reject, bound to the exact payload.
 *
 * Decision 7 (architecture doc): the approval card shows resolved values,
 * and the payload the human approved is byte-for-byte the payload that runs.
 * The binding is a sha-256 over the canonical JSON of (type, args, intent,
 * triggerAt), computed at propose time and re-checked before execution - no
 * re-resolution between confirm and act, and a tampered record refuses to
 * run (fail closed).
 *
 * The host implements the callback (the desktop approval card, mobile later);
 * the engine enforces the contract. An edit produces a NEW payload hash and
 * must be gated again - approval never transfers to different content.
 */
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'
import type { ActionRecord } from './action'

/** JSON with recursively sorted object keys, so hashing is order-invariant. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((v) => canonicalJson(v)).join(',')}]`
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`)
    return `{${entries.join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

/** The payload the gate binds: what runs, not the bookkeeping around it. */
export interface Payload {
  type: string
  intent: string
  args: Record<string, unknown>
  triggerAt?: number
}

export function computePayloadHash(payload: Payload): string {
  return bytesToHex(
    sha256(
      utf8ToBytes(
        canonicalJson({
          type: payload.type,
          intent: payload.intent,
          args: payload.args,
          triggerAt: payload.triggerAt ?? null
        })
      )
    )
  )
}

/** True when the record's stored hash matches its own current content. */
export function verifyPayloadBinding(record: ActionRecord): boolean {
  return (
    computePayloadHash({
      type: record.type,
      intent: record.intent,
      args: record.args,
      triggerAt: record.triggerAt
    }) === record.payloadHash
  )
}

export type GateDecision =
  | { kind: 'approve' }
  | { kind: 'edit'; args: Record<string, unknown> }
  | { kind: 'reject'; reason?: string }

export interface GateRequest {
  action: ActionRecord
}

/** The host renders the approval card and returns the human's decision. */
export type GateCallback = (request: GateRequest) => Promise<GateDecision>

export type GateOutcome =
  | { outcome: 'approved'; record: ActionRecord }
  | { outcome: 'edited'; record: ActionRecord }
  | { outcome: 'rejected'; reason?: string }

/**
 * Run one gate round, enforcing the binding on both sides:
 * - a record whose content no longer matches its hash is rejected unshown
 *   (something tampered between propose and gate);
 * - an approval is checked again against the same hash;
 * - an edit re-binds (new args, new hash) and reports 'edited' so the engine
 *   gates the edited record again.
 */
export async function gateAction(record: ActionRecord, gate: GateCallback): Promise<GateOutcome> {
  if (!verifyPayloadBinding(record)) {
    return { outcome: 'rejected', reason: 'payload binding failed before the gate' }
  }
  const decision = await gate({ action: record })
  if (decision.kind === 'reject') {
    return { outcome: 'rejected', reason: decision.reason }
  }
  if (decision.kind === 'edit') {
    const edited: ActionRecord = {
      ...record,
      args: decision.args,
      payloadHash: computePayloadHash({
        type: record.type,
        intent: record.intent,
        args: decision.args,
        triggerAt: record.triggerAt
      })
    }
    return { outcome: 'edited', record: edited }
  }
  if (!verifyPayloadBinding(record)) {
    return { outcome: 'rejected', reason: 'payload binding failed at approval' }
  }
  return { outcome: 'approved', record }
}
