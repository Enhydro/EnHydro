/**
 * The Action lifecycle as a persisted state machine (XState v5).
 *
 * Exactly the statechart in OGAD ASSISTANT_ARCHITECTURE.md Section 3:
 *
 *   proposed -> rejected | scheduled | resolving
 *   scheduled -> resolving (trigger fires)
 *   resolving -> awaiting_approval (mutate / irreversible) | ready (read / low-risk)
 *   awaiting_approval -> ready (approved) | rejected
 *   ready -> executing -> verifying -> done | executing (retry once) | needs_help
 *
 * The machine holds the fork logic (gate-or-not by risk, retry-or-ask by
 * policy); the engine drives it with events and persists snapshots so a
 * crash resumes exactly where it stopped. `needs_help` is deliberately not
 * final - a human can un-stick it later.
 */
import { assign, createActor, setup, type SnapshotFrom } from 'xstate'
import type { RiskClass } from './action'

export interface ActionMachineInput {
  risk: RiskClass
  /**
   * Whether a failed verify may re-execute. The retry policy (box 5) sets
   * this: reversible actions retry once; irreversible or fuzzy-verified
   * actions never re-fire.
   */
  retryable: boolean
  /**
   * Approval UX v2: a reversible mutation whose handler can UNDO its effect
   * may run without a human gate - the confirmation plus Undo IS the
   * consent surface. Irreversible actions never auto-run regardless.
   * Defaults to false (absent on old snapshots restores to gating - safe).
   */
  autoRunnable?: boolean
}

export interface ActionMachineContext {
  risk: RiskClass
  retryable: boolean
  autoRunnable: boolean
  /** Verify-failure retries consumed. The policy allows at most maxRetries. */
  attempts: number
  maxRetries: number
}

export type ActionMachineEvent =
  | { type: 'REJECT' }
  | { type: 'SCHEDULE' }
  | { type: 'RESOLVE' }
  | { type: 'RESOLVED' }
  | { type: 'APPROVE' }
  | { type: 'EXECUTE' }
  | { type: 'EXECUTED' }
  | { type: 'VERIFY_OK' }
  | { type: 'VERIFY_FAIL' }

export const actionMachine = setup({
  types: {
    context: {} as ActionMachineContext,
    events: {} as ActionMachineEvent,
    input: {} as ActionMachineInput
  },
  guards: {
    /** Irreversible actions always gate. Mutations gate unless their handler
     *  can undo them (auto-run + Undo replaces the pre-approval). Reads and
     *  navigation run free. */
    needsGate: ({ context }) =>
      context.risk === 'irreversible' || (context.risk === 'mutate' && !context.autoRunnable),
    canRetry: ({ context }) => context.retryable && context.attempts < context.maxRetries
  },
  actions: {
    countAttempt: assign({ attempts: ({ context }) => context.attempts + 1 })
  }
}).createMachine({
  id: 'action',
  initial: 'proposed',
  context: ({ input }) => ({
    risk: input.risk,
    retryable: input.retryable,
    autoRunnable: input.autoRunnable ?? false,
    attempts: 0,
    maxRetries: 1
  }),
  states: {
    proposed: {
      on: {
        REJECT: { target: 'rejected' },
        SCHEDULE: { target: 'scheduled' },
        RESOLVE: { target: 'resolving' }
      }
    },
    scheduled: {
      on: { RESOLVE: { target: 'resolving' } }
    },
    resolving: {
      on: {
        RESOLVED: [
          { guard: 'needsGate', target: 'awaiting_approval' },
          { target: 'ready' }
        ]
      }
    },
    awaiting_approval: {
      on: {
        APPROVE: { target: 'ready' },
        REJECT: { target: 'rejected' }
      }
    },
    ready: {
      on: { EXECUTE: { target: 'executing' } }
    },
    executing: {
      on: { EXECUTED: { target: 'verifying' } }
    },
    verifying: {
      on: {
        VERIFY_OK: { target: 'done' },
        VERIFY_FAIL: [
          { guard: 'canRetry', target: 'executing', actions: 'countAttempt' },
          { target: 'needs_help' }
        ]
      }
    },
    done: { type: 'final' },
    rejected: { type: 'final' },
    /** Not final: surfaced to the user, resolvable by a human later. */
    needs_help: {}
  }
})

export type ActionMachineSnapshot = SnapshotFrom<typeof actionMachine>

/**
 * Start (or resume) an action actor. Pass the persisted snapshot to resume
 * after a crash - the actor continues from exactly the persisted state.
 */
export function createActionActor(
  input: ActionMachineInput,
  persistedSnapshot?: unknown
): ReturnType<typeof createActor<typeof actionMachine>> {
  const actor = persistedSnapshot
    ? createActor(actionMachine, { input, snapshot: persistedSnapshot as ActionMachineSnapshot })
    : createActor(actionMachine, { input })
  actor.start()
  return actor
}
