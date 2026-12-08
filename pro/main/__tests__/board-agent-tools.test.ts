import { describe, expect, it } from 'vitest'
import { DEFAULT_AGENT_DRAFTS } from '../../renderer/board/agentDrafts'

describe('board default agent tools', () => {
  it('keeps default Board agent tool lists empty until the user opts in', () => {
    const byJob = new Map(DEFAULT_AGENT_DRAFTS.map((draft) => [draft.jobId, draft]))
    expect(byJob.get('developer')?.tools).toEqual([])
    expect(byJob.get('planner')?.tools).toEqual([])
    expect(byJob.get('reviewer')?.tools).toEqual([])
    expect(byJob.get('coordinator')?.tools).toEqual([])
  })
})
