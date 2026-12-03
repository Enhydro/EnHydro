/**
 * What to do when a chat request fails. A request that does not fit the window is retried once with
 * attached documents cut to a smaller share (token estimates can run short of the real tokenizer);
 * a refused request fails the same way on every model, so it fails once. A server that could not answer at
 * all is retried once on the same model (a restart clears most outages), then on at most one other
 * local model. Never a remote server the user did not pick, and never a walk through every model.
 * GPU faults restart the same model once, then restart it on the CPU once, then fail.
 * A GPU fault never selects another model. Pure.
 */

export type ChatFailureKind = 'unavailable' | 'overflow' | 'rejected' | 'aborted' | 'unknown' | 'device_fault';

export type ChatFallbackStep =
  | { action: 'fail' }
  | { action: 'retry-same' }
  | { action: 'restart-same' }
  | { action: 'restart-cpu' }
  /** Same model, attached documents cut to `scale` of their budget. */
  | { action: 'retry-smaller'; scale: number }
  | { action: 'switch'; to: string };

export interface ChatFallbackInput {
  kind: ChatFailureKind;
  /** Failures so far on this turn, including this one (1 for the first failure). */
  failures: number;
  /** Other installed local models, best first. Remote servers are never listed here. */
  localAlternatives: readonly string[];
}

export function nextChatFallbackStep(input: ChatFallbackInput): ChatFallbackStep {
  if (input.kind === 'device_fault') {
    if (input.failures === 1) return { action: 'restart-same' };
    if (input.failures === 2) return { action: 'restart-cpu' };
    return { action: 'fail' };
  }
  if (input.kind === 'overflow') return input.failures === 1 ? { action: 'retry-smaller', scale: 0.75 } : { action: 'fail' };
  if (input.kind === 'rejected' || input.kind === 'aborted') return { action: 'fail' };
  if (input.failures === 1) return { action: 'retry-same' };
  if (input.failures === 2 && input.localAlternatives.length) return { action: 'switch', to: input.localAlternatives[0]! };
  return { action: 'fail' };
}
