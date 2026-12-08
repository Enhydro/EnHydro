/** An agent's turn with tools: what it is offered, what is refused and what waits. */
import { describe, expect, it, vi } from 'vitest'
import { runToolTurn, type BoardTools, type ToolLlm } from '../board/board-tools'
import type { BoardMessage } from '../../shared/board'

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
  input: {
    userCalculation?: string
    agentTools?: string[]
    changes?: boolean
    history?: BoardMessage[]
  } = {}
): { reply: ReturnType<typeof runToolTurn>; records: string[]; run: BoardTools['run'] } {
  const records: string[] = []
  const tools: BoardTools = {
    list: async () =>
      [tool('calculator'), tool('web_search')].map((one) => ({
        ...one,
        needsApproval: input.changes === true
      })),
    run,
    whenSettled: vi.fn(),
    decline: vi.fn(),
    declineAllFrom: vi.fn()
  }
  const reply = runToolTurn({
    agent: { ...agent, tools: input.agentTools ?? agent.tools },
    messages: [],
    llm: { streamChat },
    tools,
    context: { projectId: null, sourceRef: 'board:run' },
    record: (text) => records.push(text),
    signal: new AbortController().signal,
    userCalculation: input.userCalculation,
    history: input.history ?? [],
    changesMade: new Set()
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

describe('a change an agent has already made', () => {
  const posted = (authorKind: BoardMessage['authorKind'], text: string): BoardMessage => ({
    id: text,
    runId: 'run',
    authorKind,
    agentId: authorKind === 'user' ? null : 'a',
    model: null,
    replyTo: null,
    mentions: [],
    text,
    tokens: null,
    createdAt: 0,
    pinned: false
  })
  const saved = posted('tool', 'CALCULATOR {"x":1}\nSaved.')

  it('is not made again, and the agent is told so', async () => {
    const llm = model(['calculator'])
    const { reply, records, run } = turn(llm, undefined, { changes: true, history: [saved] })

    await expect(reply).resolves.toMatchObject({ text: 'Answer.' })
    expect(run).not.toHaveBeenCalled()
    expect(records).toEqual([])
    expect(JSON.stringify(llm.mock.calls[1]![0])).toContain('Not run: this exact call')
  })

  it('can be made again once the user has posted since', async () => {
    const { reply, run } = turn(model(['calculator']), undefined, {
      changes: true,
      history: [saved, posted('user', 'Once more, please.')]
    })
    await reply
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('runs once when one turn asks for it twice', async () => {
    const { reply, run } = turn(model(['calculator'], ['calculator']), undefined, {
      changes: true
    })
    await reply
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('does not stop a call that only reads', async () => {
    const { reply, run } = turn(model(['calculator']), undefined, { history: [saved] })
    await reply
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('tells long arguments apart where the shown call is cut short', async () => {
    const long = (ending: string): ReturnType<typeof model> =>
      vi
        .fn<ToolLlm['streamChat']>()
        .mockResolvedValueOnce({
          content: '',
          toolCalls: [
            {
              id: 'c',
              name: 'calculator',
              arguments: JSON.stringify({ text: 'x'.repeat(400) + ending })
            }
          ],
          finishReason: null
        })
        .mockResolvedValue({ content: 'Answer.', toolCalls: [], finishReason: null })
    const first = turn(long('one'), undefined, { changes: true })
    await first.reply
    const history = [posted('tool', first.records[0]!)]

    const same = turn(long('one'), undefined, { changes: true, history })
    await same.reply
    const other = turn(long('two'), undefined, { changes: true, history })
    await other.reply

    expect(same.run).not.toHaveBeenCalled()
    expect(other.run).toHaveBeenCalledTimes(1)
  })

  it('deduplicates equivalent JSON arguments with different property order', async () => {
    const llm = vi
      .fn<ToolLlm['streamChat']>()
      .mockResolvedValueOnce({
        content: '',
        toolCalls: [
          { id: 'c1', name: 'calculator', arguments: '{"b":2,"a":1,"nested":{"z":9,"y":8}}' }
        ],
        finishReason: null
      })
      .mockResolvedValueOnce({
        content: '',
        toolCalls: [
          { id: 'c2', name: 'calculator', arguments: '{"nested":{"y":8,"z":9},"a":1,"b":2}' }
        ],
        finishReason: null
      })
      .mockResolvedValue({ content: 'Answer.', toolCalls: [], finishReason: null })

    const { reply, run } = turn(llm, undefined, { changes: true })
    await reply
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('keys in-memory write deduplication by tool name rather than display title', async () => {
    const sharedChanges = new Set<string>()
    const callCalculator = (): ReturnType<typeof model> => model(['calculator'])
    const callOther = (): ReturnType<typeof model> => model(['web_search'])
    const makeTools = (title: string, run: BoardTools['run']): BoardTools => ({
      list: async () => [
        { ...tool('calculator'), title, needsApproval: true },
        { ...tool('web_search'), title, needsApproval: true }
      ],
      run,
      whenSettled: vi.fn(),
      decline: vi.fn(),
      declineAllFrom: vi.fn()
    })
    const run = vi.fn<BoardTools['run']>(async () => ({ status: 'completed', text: 'ok' }))

    await runToolTurn({
      agent: { ...agent, tools: ['calculator', 'web_search'] },
      messages: [],
      llm: { streamChat: callCalculator() },
      tools: makeTools('Shared Display Title', run),
      context: { projectId: null, sourceRef: 'board:run' },
      record: vi.fn(),
      signal: new AbortController().signal,
      history: [],
      changesMade: sharedChanges
    })
    await runToolTurn({
      agent: { ...agent, tools: ['calculator', 'web_search'] },
      messages: [],
      llm: { streamChat: callOther() },
      tools: makeTools('Shared Display Title', run),
      context: { projectId: null, sourceRef: 'board:run' },
      record: vi.fn(),
      signal: new AbortController().signal,
      history: [],
      changesMade: sharedChanges
    })
    await runToolTurn({
      agent: { ...agent, tools: ['calculator', 'web_search'] },
      messages: [],
      llm: { streamChat: callCalculator() },
      tools: makeTools('Renamed Display Title', run),
      context: { projectId: null, sourceRef: 'board:run' },
      record: vi.fn(),
      signal: new AbortController().signal,
      history: [],
      changesMade: sharedChanges
    })

    expect(run).toHaveBeenCalledTimes(2)
  })
})
