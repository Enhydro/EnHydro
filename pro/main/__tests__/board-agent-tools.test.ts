import { describe, expect, it } from 'vitest'
import { DEFAULT_AGENT_DRAFTS } from '../../renderer/board/agentDrafts'

describe('board default agent tools', () => {
  it('equips default Board agents with file, search, and command tools out of the box', () => {
    const byJob = new Map(DEFAULT_AGENT_DRAFTS.map((draft) => [draft.jobId, draft]))
    expect(byJob.get('developer')?.tools).toEqual(
      expect.arrayContaining([
        'read_file',
        'write_file',
        'edit_file',
        'list_dir',
        'search_files',
        'run_command'
      ])
    )
    expect(byJob.get('planner')?.tools).toEqual(
      expect.arrayContaining(['read_file', 'list_dir', 'search_files', 'web_search'])
    )
    expect(byJob.get('reviewer')?.tools).toEqual(
      expect.arrayContaining(['read_file', 'list_dir', 'search_files', 'run_command'])
    )
    expect(byJob.get('coordinator')?.tools).toEqual(
      expect.arrayContaining(['read_file', 'list_dir', 'search_files'])
    )
  })
})
