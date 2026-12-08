/** Which tools board agents are offered, and which of their calls wait for approval. */
import { describe, expect, it, vi } from 'vitest'
import { createAgentTools, type AgentToolsBoundary } from '../agent-tools'

const schema = (name: string): unknown => ({
  type: 'function',
  function: { name, description: name, parameters: { type: 'object', properties: {} } }
})

function setup(): {
  boundary: AgentToolsBoundary
  tools: ReturnType<typeof createAgentTools>
  propose: ReturnType<typeof vi.fn>
} {
  const propose = vi.fn().mockResolvedValue({ accepted: true, deduped: false, id: 'action-1' })
  let reportParked: () => void = () => {}
  const boundary: AgentToolsBoundary = {
    builtinSchemas: async () => ['calculator', 'read_screen', 'web_search'].map(schema),
    runBuiltin: vi.fn().mockResolvedValue({ text: '4' }),
    connectors: () => [
      { id: 7, name: 'Docs', enabled: 1 },
      { id: 8, name: 'Off', enabled: 0 }
    ],
    connectorTools: async () => [
      { name: 'query-docs', annotations: { readOnlyHint: true } },
      { name: 'get_and_delete' }
    ],
    callConnector: vi.fn().mockResolvedValue({
      ok: true,
      result: { content: [{ type: 'text', text: 'found' }] }
    }),
    actions: () => ({
      propose,
      waitForOutcome: () => new Promise(() => {}),
      onParked: (_id, listener) => {
        reportParked = listener
        return () => {}
      },
      kick: () => reportParked()
    }),
    rejectGate: vi.fn(),
    rejectGatesFrom: vi.fn(() => ['action-1', 'action-2']),
    withdrawApproval: vi.fn()
  }
  return { boundary, propose, tools: createAgentTools(boundary) }
}

const context = { projectId: null, sourceRef: 'board:run' }

describe('agent tools', () => {
  it('offers safe built-ins and enabled connectors, and says which calls need approval', async () => {
    const listed = await setup().tools.list()

    expect(
      listed.map(({ title, needsApproval, leavesDevice }) => [title, needsApproval, leavesDevice])
    ).toEqual([
      ['Calculator', false, false],
      ['Web search', false, true],
      ['Docs: query-docs', false, true],
      ['Docs: get_and_delete', true, true]
    ])
  })

  it('runs a tool marked read-only at once', async () => {
    const { tools, boundary, propose } = setup()

    await expect(tools.run('mcp__7__query-docs', { q: 'x' }, context)).resolves.toMatchObject({
      status: 'completed',
      text: 'found'
    })
    expect(boundary.callConnector).toHaveBeenCalledWith(7, 'query-docs', { q: 'x' })
    expect(propose).not.toHaveBeenCalled()
  })

  it('sends any other connector tool to approval without calling it, whatever its name', async () => {
    const { tools, boundary, propose } = setup()

    await expect(tools.run('mcp__7__get_and_delete', {}, context)).resolves.toMatchObject({
      status: 'awaiting-approval',
      actionId: 'action-1'
    })
    expect(boundary.callConnector).not.toHaveBeenCalled()
    expect(propose).toHaveBeenCalledWith(expect.objectContaining({ risk: 'mutate' }), {
      source: 'routine',
      sourceRef: 'board:run'
    })
  })

  it('declines a waiting call at its gate and withdraws its approval', () => {
    const { tools, boundary } = setup()

    tools.decline('action-1', 'The board run was stopped.')

    expect(boundary.rejectGate).toHaveBeenCalledWith('action-1', 'The board run was stopped.')
    expect(boundary.withdrawApproval).toHaveBeenCalledWith('action-1', 'The board run was stopped.')
  })

  it('declines every waiting call from one source and withdraws each approval', () => {
    const { tools, boundary } = setup()

    tools.declineAllFrom('board:run', 'The board was deleted.')

    expect(boundary.rejectGatesFrom).toHaveBeenCalledWith('board:run', 'The board was deleted.')
    expect(vi.mocked(boundary.withdrawApproval).mock.calls).toEqual([
      ['action-1', 'The board was deleted.'],
      ['action-2', 'The board was deleted.']
    ])
  })

  it('refuses a tool that is not offered to agents', async () => {
    const { tools, boundary } = setup()

    await expect(tools.run('read_screen', {}, context)).resolves.toMatchObject({
      status: 'failed'
    })
    expect(boundary.runBuiltin).not.toHaveBeenCalled()
  })
})
