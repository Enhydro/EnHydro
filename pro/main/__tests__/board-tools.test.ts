/** An agent's turn with tools: what it is offered, what is refused and what waits. */
import { describe, expect, it, vi } from 'vitest'
import { runToolTurn, type BoardTools, type ToolLlm } from '../board/board-tools'

const tool = (name: string): Awaited<ReturnType<BoardTools['list']>>[number] => ({
  name,
  title: name.toUpperCase(),
  description: name,
  needsApproval: false,
  leavesDevice: false,
  schema: { type: 'function', function: { name } }
})

const agent = {
  id: 'a',
  name: 'scout',
  model: null,
  role: '',
  instructions: '',
  tools: ['calculator'],
  skills: []
}

/** A model that makes each given round of calls, then answers. */
function model(...rounds: string[][]): ReturnType<typeof vi.fn<ToolLlm['streamChat']>> {
  let round = 0
  return vi.fn<ToolLlm['streamChat']>(async () => {
    const names = rounds[round] ?? []
    round += 1
    return {
      content: names.length ? '' : 'Answer.',
      toolCalls: names.map((name, index) => ({ id: `c${index}`, name, arguments: '{"x":1}' })),
      finishReason: null
    }
  })
}

function turn(
  streamChat: ToolLlm['streamChat'],
  run: BoardTools['run'] = vi.fn<BoardTools['run']>(async () => ({
    status: 'completed',
    text: '4'
  })),
  input: { userCalculation?: string; agentTools?: string[] } = {}
): { reply: ReturnType<typeof runToolTurn>; records: string[]; run: BoardTools['run'] } {
  const records: string[] = []
  const tools: BoardTools = {
    list: async () => [tool('calculator'), tool('web_search')],
    run,
    whenSettled: vi.fn(),
    decline: vi.fn()
  }
  const reply = runToolTurn({
    agent: { ...agent, tools: input.agentTools ?? agent.tools },
    messages: [],
    llm: { streamChat },
    tools,
    context: { projectId: null, sourceRef: 'board:run' },
    record: (text) => records.push(text),
    signal: new AbortController().signal,
    userCalculation: input.userCalculation
  })
  return { reply, records, run }
}

const offered = (llm: ReturnType<typeof model>, round: number): unknown =>
  llm.mock.calls[round]![2]?.tools

describe('runToolTurn', () => {
  it('provides an explicitly requested calculation before the model answers', async () => {
    const llm = model()
    const { reply, records, run } = turn(llm, undefined, { userCalculation: '2+2' })
    await expect(reply).resolves.toMatchObject({ text: 'Answer.' })
    expect(run).toHaveBeenCalledWith(
      'calculator',
      { expression: '2+2' },
      { projectId: null, sourceRef: 'board:run' }
    )
    expect(records).toEqual(['CALCULATOR {"expression":"2+2"}\n4'])
    expect(llm.mock.calls[0]?.[0]).toContainEqual(
      expect.objectContaining({ role: 'tool', content: '4' })
    )
  })

  it('does not calculate before the model when calculator is absent from the agent list', async () => {
    const { reply, run } = turn(model(), undefined, {
      userCalculation: '2+2',
      agentTools: ['web_search']
    })
    await reply
    expect(run).not.toHaveBeenCalled()
  })

  it('cannot call a tool that is not on the agent list', async () => {
    const llm = model(['web_search'])
    const { reply, records, run } = turn(llm)

    await expect(reply).resolves.toMatchObject({ text: 'Answer.' })
    expect(offered(llm, 0)).toEqual([tool('calculator').schema])
    expect(run).not.toHaveBeenCalled()
    expect(records).toEqual(['Refused "web_search": it is not on scout\'s tool list.'])
  })

  it('runs a listed tool, records it and lets the agent answer', async () => {
    const llm = model(['calculator'])
    const { reply, records, run } = turn(llm)

    await expect(reply).resolves.toMatchObject({ text: 'Answer.' })
    expect(run).toHaveBeenCalledWith(
      'calculator',
      { x: 1 },
      { projectId: null, sourceRef: 'board:run' }
    )
    expect(records).toEqual(['CALCULATOR {"x":1}\n4'])
  })

  it('stops the turn at a call that waits for approval', async () => {
    const run = vi.fn<BoardTools['run']>(async () => ({
      status: 'awaiting-approval',
      actionId: 'action-1',
      text: 'Waiting.'
    }))
    const llm = model(['calculator', 'calculator'])

    await expect(turn(llm, run).reply).resolves.toMatchObject({
      pending: { actionId: 'action-1', agentId: 'a', call: 'CALCULATOR {"x":1}' }
    })
    expect(run).toHaveBeenCalledTimes(1)
    expect(llm).toHaveBeenCalledTimes(1)
  })

  it('makes the agent answer after three rounds of calls', async () => {
    const llm = model(...Array.from({ length: 9 }, () => ['calculator']))
    const { reply, run } = turn(llm)
    await reply

    expect(run).toHaveBeenCalledTimes(3)
    expect(llm).toHaveBeenCalledTimes(4)
    expect(offered(llm, 3)).toBeUndefined()
  })
})
