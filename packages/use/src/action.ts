/**
 * The Action contract - the one durable record everything normalizes into.
 *
 * Closed vocabularies on purpose: fewer types means far better accuracy from
 * a small local model (see OGAD ASSISTANT_ARCHITECTURE.md Section 4.2), and a
 * strict schema means a malformed proposal never becomes an Action (fail
 * closed). The model emits an ActionProposal; only the engine mints the full
 * ActionRecord (id, idempotency key, state, audit fields).
 */
import { z } from 'zod'

export const ACTION_TYPES = [
  'message',
  'email',
  'calendar',
  'reminder',
  'open',
  'lookup',
  'file_share',
  'connector',
  'web_use',
  'computer_use'
] as const
export type ActionType = (typeof ACTION_TYPES)[number]

export const WEB_USE_ACTION_TYPE = 'web_use' as const
export const COMPUTER_USE_ACTION_TYPE = 'computer_use' as const

export const ACTION_SOURCES = ['reasoning', 'chat', 'routine', 'schedule'] as const
export type ActionSource = (typeof ACTION_SOURCES)[number]

export const RISK_CLASSES = ['read', 'navigate', 'mutate', 'irreversible'] as const
export type RiskClass = (typeof RISK_CLASSES)[number]

export const RAILS = ['semantic', 'connector', 'browser', 'accessibility', 'vision'] as const
export type Rail = (typeof RAILS)[number]

export const VERIFICATION_METHODS = ['read_back', 'status', 'none_fuzzy'] as const
export type VerificationMethod = (typeof VERIFICATION_METHODS)[number]

export const ACTION_STATES = [
  'proposed',
  'rejected',
  'scheduled',
  'resolving',
  'awaiting_approval',
  'ready',
  'executing',
  'verifying',
  'done',
  'needs_help'
] as const
export type ActionState = (typeof ACTION_STATES)[number]

/**
 * What a generator (the model, the reasoning engine, a routine, a schedule)
 * is allowed to emit. Strict: an unknown key is a rejection, not a shrug.
 */
const proposalShape = {
  type: z.enum(ACTION_TYPES),
  intent: z.string().min(1, 'intent must be a non-empty natural-language ask'),
  args: z.record(z.string(), z.unknown()).default({}),
  risk: z.enum(RISK_CLASSES),
  /** Epoch milliseconds. Present = the action is scheduled, not immediate. */
  triggerAt: z.number().int().positive().optional()
}

export const actionProposalSchema = z.strictObject(proposalShape)
export type ActionProposal = z.infer<typeof actionProposalSchema>

/**
 * One entry in the Action's effect journal: which rail an execution attempt
 * ran on and how it ended. Reliability rule 7 (architecture doc): a cross-
 * rail escalation is a re-fire, and this journal is what makes every fire
 * auditable and verification rail-agnostic.
 */
export const attemptLogEntrySchema = z.strictObject({
  rail: z.enum(RAILS),
  at: z.number().int().positive(),
  /**
   * 'started' is the write-ahead entry: journaled BEFORE the rail fires, so
   * a crash mid-execute leaves an orphaned 'started' and the engine knows
   * never to blind re-fire (it verifies first, or asks).
   */
  outcome: z.enum(['started', 'ok', 'error', 'timeout']),
  detail: z.string().optional()
})
export type AttemptLogEntry = z.infer<typeof attemptLogEntrySchema>

/**
 * The durable record the engine persists. The engine, never the model,
 * assigns identity, idempotency, state, and the audit trail.
 */
export const actionRecordSchema = z.strictObject({
  ...proposalShape,
  id: z.string().min(1),
  source: z.enum(ACTION_SOURCES),
  /** sha-256 hex of the exact payload the gate approved (bound at propose time). */
  payloadHash: z
    .string()
    .regex(/^[0-9a-f]{64}$/, 'payloadHash must be sha-256 lowercase hex'),
  /** Assigned by the router; absent until routed. */
  rail: z.enum(RAILS).optional(),
  idempotencyKey: z.string().min(1),
  attempts: z.number().int().min(0),
  /** The effect journal: every execution attempt, with the rail it ran on. */
  attemptLog: z.array(attemptLogEntrySchema).default([]),
  /** Declared by the action handler at registration; drives the retry policy. */
  verification: z.enum(VERIFICATION_METHODS).optional(),
  /** What the rail created (the target's own id) - what undo acts on. */
  effectId: z.string().optional(),
  state: z.enum(ACTION_STATES),
  createdAt: z.number().int().positive(),
  updatedAt: z.number().int().positive(),
  /** Audit: what birthed this action (an observation id, a chat turn id, a routine id). */
  sourceRef: z.string().optional()
})
export type ActionRecord = z.infer<typeof actionRecordSchema>

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string }

/** Fail-closed parse of a generator emission. No exceptions across the seam. */
export function parseActionProposal(input: unknown): ParseResult<ActionProposal> {
  const result = actionProposalSchema.safeParse(input)
  if (result.success) {
    return { ok: true, value: result.data }
  }
  return { ok: false, error: result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') }
}

/** Fail-closed parse of a persisted record (rehydration guard). */
export function parseActionRecord(input: unknown): ParseResult<ActionRecord> {
  const result = actionRecordSchema.safeParse(input)
  if (result.success) {
    return { ok: true, value: result.data }
  }
  return { ok: false, error: result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') }
}
