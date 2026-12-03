/**
 * Messages written while a reply runs wait in a queue. Pure rules, shared by every chat surface.
 *
 * - A message marked send now goes first and on its own; the reply it interrupted stops.
 * - Otherwise everything queued for one conversation goes together as one turn, in the order written.
 * - After a Stop the queue holds, except a send-now message. After an error or a lost connection it
 *   holds completely until the user acts. A finished reply releases it.
 */

export type ChatQueueHold = 'failure' | 'stop' | undefined;
export type ChatQueueSignal = 'done' | 'error' | 'stop' | 'resume';

/** What the queue needs to know about one waiting message. */
export interface ChatQueueEntry {
  readonly conversationId: string;
  /** The user asked for it to go at once. */
  readonly now?: boolean;
}

/** How the queue stands after a reply ends, or after the user releases it. */
export function chatQueueHoldAfter(signal: ChatQueueSignal): ChatQueueHold {
  switch (signal) {
    case 'done':
    case 'resume':
      return undefined;
    case 'stop':
      return 'stop';
    case 'error':
      return 'failure';
  }
}

/** A Stop holds the rest, never a send-now message. A failure holds everything. */
export function chatQueueHeld(
  hold: ChatQueueHold,
  queue: readonly ChatQueueEntry[],
): boolean {
  return hold === 'failure' || (hold === 'stop' && !queue.some((entry) => entry.now));
}

/**
 * The next turn to send: a send-now message alone, or every message of the first waiting
 * conversation together. `rest` stays queued, in order.
 */
export function takeNextQueued<T extends ChatQueueEntry>(
  queue: readonly T[],
): { batch: T[]; rest: T[] } {
  const urgent = queue.findIndex((entry) => entry.now);
  if (urgent !== -1) {
    return { batch: [queue[urgent]!], rest: queue.filter((_, i) => i !== urgent) };
  }
  const first = queue[0];
  if (!first) return { batch: [], rest: [] };
  return {
    batch: queue.filter((entry) => entry.conversationId === first.conversationId),
    rest: queue.filter((entry) => entry.conversationId !== first.conversationId),
  };
}

/** Mark one message send now and move it to the front. Only one message is urgent at a time. */
export function markQueuedSendNow<T extends ChatQueueEntry & { readonly id: string }>(
  queue: readonly T[],
  id: string,
): T[] {
  const target = queue.find((entry) => entry.id === id);
  if (!target) return [...queue];
  const others = queue
    .filter((entry) => entry.id !== id)
    .map((entry) => (entry.now ? { ...entry, now: false } : entry));
  return [{ ...target, now: true }, ...others];
}
