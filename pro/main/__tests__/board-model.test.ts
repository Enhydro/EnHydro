/** What the board sends the model for one turn. */
import { describe, expect, it, vi } from 'vitest'
import { createBoardGenerate, type BoardLlm } from '../board/board-model'
import type { BoardTools } from '../board/board-tools'
import { DEFAULT_RUN_LIMITS, type BoardMessage, type BoardRun } from '../../shared/board'

const planner = {
  id: 'p',
  name: 'Planner',
  model: null,
  role: 'Plans',
  instructions: 'Propose the next step.',
  tools: []
}
const reviewer = {
  id: 'r',
  name: 'Reviewer',
  model: null,
  role: 'Reviews',
  instructions: 'Find gaps.',
  tools: []
}
const run: BoardRun = {
  id: 'run',
  projectId: null,
  conversationId: null,
  goal: 'Plan a backup',
  agents: [planner, reviewer],
  limits: DEFAULT_RUN_LIMITS,
  state: 'running',
  pauseReason: null,
  startedAt: 0,
  endedAt: null
}
const noTools: BoardTools = {
  list: async () => [],
  run: vi.fn(),
  whenSettled: vi.fn(),
  decline: vi.fn()
}
const streamChat = vi.fn<BoardLlm['streamChat']>()
const post = (agentId: string, text: string): BoardMessage => ({
  id: text,
  runId: 'run',
  authorKind: 'agent',
  agentId,
  model: null,
  replyTo: null,
  mentions: [],
  text,
  tokens: null,
  createdAt: 0
})

async function prompt(
  history: BoardMessage[],
  window = { tokens: 8_000, remote: false, reported: true }
): Promise<{ system: string; board: string }> {
  const chatMessages = vi.fn<BoardLlm['chatMessages']>().mockResolvedValue('ok')
  const generate = createBoardGenerate(
    { chatMessages, streamChat, contextWindowReport: async () => window },
    noTools,
    run
  )
  await generate({
    agent: reviewer,
    history,
    signal: new AbortController().signal,
    record: () => {}
  })
  const [system, board] = chatMessages.mock.calls[0]![0]
  return { system: String(system!.content), board: String(board!.content) }
}

describe('createBoardGenerate with tools', () => {
  it('tells an agent to call its tools before doing its job, in the last message', async () => {
    const asked = vi.fn<BoardLlm['streamChat']>(async () => ({
      content: 'Done.',
      toolCalls: [],
      finishReason: null
    }))
    const calculating = { ...planner, tools: ['calculator'] }
    const generate = createBoardGenerate(
      {
        chatMessages: vi.fn(),
        streamChat: asked,
        contextWindowReport: async () => ({ tokens: 8_000, remote: false, reported: true })
      },
      { ...noTools, list: async () => [] },
      { ...run, agents: [calculating] }
    )
    await generate({
      agent: calculating,
      history: [],
      signal: new AbortController().signal,
      record: () => {}
    })

    const [, turn] = asked.mock.calls[0]![0] as { content: string }[]
    expect(turn!.content).toContain('if the goal needs calculator, call it now. Then do your job')
  })
})

describe('board prompt', () => {
  it("marks the agent's own posts and ends by restating its job", async () => {
    const { board } = await prompt([post('p', 'Step 1'), post('r', 'Step 1 skips photos')])

    expect(board).toContain('{"author":"agent","name":"Planner","text":"Step 1"}')
    expect(board).toContain('{"author":"you","text":"Step 1 skips photos"}')
    expect(board.split('\n').slice(-2)).toEqual([
      'It is your turn. You are Reviewer, not any other agent. Do your job now: Find gaps.',
      "Respond to what is already on the board in your own words. Do not continue another agent's list or copy its format. Write only your new post."
    ])
  })

  it('names the role when an agent has no instructions', async () => {
    const chatMessages = vi.fn<BoardLlm['chatMessages']>().mockResolvedValue('ok')
    const bare = { ...reviewer, instructions: '' }
    const generate = createBoardGenerate(
      {
        chatMessages,
        streamChat,
        contextWindowReport: async () => ({ tokens: 8_000, remote: false, reported: true })
      },
      noTools,
      { ...run, agents: [planner, bare] }
    )
    await generate({
      agent: bare,
      history: [],
      signal: new AbortController().signal,
      record: () => {}
    })

    expect(String(chatMessages.mock.calls[0]![0][1]!.content)).toContain('Do your job now: Reviews')
  })

  it('assumes a small window when the model server does not say its size', async () => {
    const long = Array.from({ length: 6 }, (_, index) => post('p', `${index} ${'x'.repeat(3_000)}`))

    const { board } = await prompt(long, { tokens: 1_000_000, remote: true, reported: false })

    expect(board).toContain('earlier posts left out')
    expect(board.length).toBeLessThan(10_000)
  })
})
