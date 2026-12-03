/**
 * Notice that this device's own address changed, and say so once.
 *
 * Both hosts need it and only one had it. Mobile polls its own address and re-advertises when it moves,
 * for a reason worth restating: a phone carried from one network to another kept advertising the address
 * it used to have, and peers dialled a house it had moved out of. Desktop read its address once at start
 * and never again - so the same move left it advertising a dead address, and a socket bound to that
 * address cannot even reach the mDNS group.
 *
 * A poll rather than a platform event, exactly as mobile argued: reading one's own address is one cheap
 * call every platform already answers, so there is nothing to add per platform and nothing to keep in
 * step. Only the CHANGE does any work.
 *
 * The timer is injected, so the whole of this is testable without waiting: `start` returns the stop
 * function, and nothing here touches a socket.
 */
/**
 * Whatever the host's timer returns. Node hands back a Timeout, a browser a number, and a test its own
 * token - so this is deliberately opaque and only ever passed back to the matching clear.
 */
export type LocalAddressWatchHandle = unknown;

export interface LocalAddressWatchOptions {
  /** This device's current address, or undefined when it has none worth using. */
  read: () => string | undefined;
  /** Called only when the answer differs from the last one, including on the way to undefined. */
  onChanged: (address: string | undefined) => void;
  intervalMs?: number;
  setInterval?: (handler: () => void, ms: number) => LocalAddressWatchHandle;
  clearInterval?: (handle: LocalAddressWatchHandle) => void;
}

/**
 * How often to look.
 *
 * A network move is noticed within this window, and the cost is one interface read. Fast enough that a
 * peer's dial fails at most once before the advertisement is corrected.
 */
export const DEFAULT_LOCAL_ADDRESS_POLL_MS = 5_000;

export function watchLocalAddress(options: LocalAddressWatchOptions): () => void {
  const intervalMs = options.intervalMs ?? DEFAULT_LOCAL_ADDRESS_POLL_MS;
  const start: (handler: () => void, ms: number) => LocalAddressWatchHandle =
    options.setInterval ?? ((handler, ms) => setInterval(handler, ms));
  const stop: (handle: LocalAddressWatchHandle) => void =
    options.clearInterval ??
    ((handle) => clearInterval(handle as ReturnType<typeof setInterval>));
  // Seeded with what is true NOW, so starting the watch is never itself reported as a change.
  let previous = options.read();
  const handle = start(() => {
    const next = options.read();
    if (next === previous) return;
    previous = next;
    options.onChanged(next);
  }, intervalMs);
  return () => stop(handle);
}
