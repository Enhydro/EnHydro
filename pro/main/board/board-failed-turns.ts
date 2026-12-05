/**
 * Failed turns since the user last posted. One agent's success must not hide that another keeps
 * failing, or a continuous run fills the board with that agent's failures.
 */
const FAILURES_IN_A_ROW_TO_SIT_OUT = 2

export class FailedTurns {
  private readonly inARow = new Map<string, number>()
  private readonly sinceAnyPost = new Set<string>()

  failed(agentId: string): void {
    this.inARow.set(agentId, (this.inARow.get(agentId) ?? 0) + 1)
    this.sinceAnyPost.add(agentId)
  }

  posted(agentId: string): void {
    this.inARow.delete(agentId)
    this.sinceAnyPost.clear()
  }

  /** The user's post gives every agent something new to answer. */
  reset(): void {
    this.inARow.clear()
    this.sinceAnyPost.clear()
  }

  sitsOut(agentId: string): boolean {
    return (this.inARow.get(agentId) ?? 0) >= FAILURES_IN_A_ROW_TO_SIT_OUT
  }

  /** Whether the agent has failed since any agent last posted. */
  failedSinceLastPost(agentId: string): boolean {
    return this.sinceAnyPost.has(agentId)
  }
}
