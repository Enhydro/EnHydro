/**
 * Whether the app can take approval decisions yet. Startup holds them while Pro, which owns the
 * approval queue, is still loading: an action left from the previous launch can reach the gate
 * before then, and deciding it without the queue would run or reject it unasked.
 *
 * Released unless held, so headless use and tests are unaffected. When Pro fails to load, the
 * hold is released as unavailable: gated actions are rejected rather than holding up the queue.
 */
let ready: Promise<boolean> = Promise.resolve(true)
let release: ((available: boolean) => void) | null = null

export function holdApprovalDecisions(): void {
  if (release) return
  ready = new Promise<boolean>((resolve) => {
    release = resolve
  })
}

export function releaseApprovalDecisions(available = true): void {
  if (release) release(available)
  else ready = Promise.resolve(available)
  release = null
}

/** Resolves once startup is over: whether approval decisions can be made. */
export function approvalDecisionsReady(): Promise<boolean> {
  return ready
}
