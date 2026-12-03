/**
 * The retry policy - who may re-fire, and how an attempt is classified.
 *
 * Decision 8.1 (architecture doc): reversible actions retry once WITH a real
 * verify; anything that cannot be safely re-fired is single-attempt behind
 * the gate, so a wrong verify can never double-fire. Two things forbid a
 * retry: the action is irreversible (a send, a payment), or its handler
 * cannot actually verify absence (none_fuzzy) - retrying on a guess is how
 * double-sends happen.
 *
 * Deliberately not cockatiel/p-retry: those hide re-fires inside a promise
 * wrapper, but the state machine owns the retry loop so every re-fire is a
 * recorded transition (executing -> verifying -> executing) in the audit
 * trail. The policy here only decides; the machine acts.
 */
import type { RiskClass, VerificationMethod } from './action'

export interface RetryPolicyInput {
  risk: RiskClass
  verification: VerificationMethod
}

export interface RetryDecision {
  /** Feeds the machine's `retryable` input. */
  retryable: boolean
  /** Total executions allowed: 2 for retry-once, 1 for never-refire. */
  maxAttempts: 1 | 2
  /** Why - surfaced in the audit trail and in needs_help. */
  reason: string
}

export function retryDecision(input: RetryPolicyInput): RetryDecision {
  if (input.risk === 'irreversible') {
    return {
      retryable: false,
      maxAttempts: 1,
      reason: 'irreversible actions are single-attempt behind the gate'
    }
  }
  if (input.verification === 'none_fuzzy') {
    return {
      retryable: false,
      maxAttempts: 1,
      reason: 'no reliable verify, so a retry could double-fire'
    }
  }
  return {
    retryable: true,
    maxAttempts: 2,
    reason: 'reversible and verifiable: retry once with verify'
  }
}

export type AttemptOutcome<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'error'; error: unknown }
  | { kind: 'timeout' }

/**
 * Run ONE attempt, bounded in time. A hung rail must not hold the queue
 * lease forever - a timeout is a classified outcome, never an unhandled
 * rejection. This runs a single attempt by design; the machine decides
 * whether another one is allowed.
 */
export async function runAttempt<T>(
  attempt: () => Promise<T>,
  options: { timeoutMs?: number } = {}
): Promise<AttemptOutcome<T>> {
  const timeoutMs = options.timeoutMs ?? 60_000
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<AttemptOutcome<T>>((resolve) => {
    timer = setTimeout(() => resolve({ kind: 'timeout' }), timeoutMs)
  })
  try {
    const result = await Promise.race([
      attempt().then((value): AttemptOutcome<T> => ({ kind: 'ok', value })),
      timeout
    ])
    return result
  } catch (error) {
    return { kind: 'error', error }
  } finally {
    clearTimeout(timer)
  }
}
