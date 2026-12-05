/**
 * A God (routine) turn trusts only a connector's declared read-only hint: a write whose name reads
 * like a lookup still waits for approval. The connector list is the database boundary faked here.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  shell: { openExternal: vi.fn() },
  app: { getPath: () => process.cwd(), isPackaged: false, getAppPath: () => process.cwd() },
  BrowserWindow: { getAllWindows: () => [] }
}))
vi.mock('../../mcp', async (original) => ({
  ...(await original<typeof import('../../mcp')>()),
  listConnectors: () => [{ id: 7, name: 'Test', enabled: true }]
}))

import type { ChatConnectorActionsPort } from '../../actions/chat-connector-action'
import type { ToolContext } from '../../tools'
import { McpConnectorToolExtension } from '../mcpConnectorToolExtension'

const NAME = 'mcp__7__get_or_create_x'

async function connector(readOnlyHint?: boolean): Promise<{
  extension: McpConnectorToolExtension
  callTool: ReturnType<typeof vi.fn>
  propose: ReturnType<typeof vi.fn>
}> {
  const callTool = vi.fn(async () => ({ ok: true, result: 'done' }))
  const propose = vi.fn(async () => ({ accepted: true, id: 'act_1', deduped: false }))
  const actions = {
    propose,
    kick: () => {},
    waitForOutcome: () => new Promise(() => {}),
    onParked: (_id: string, listener: () => void) => {
      queueMicrotask(listener)
      return () => {}
    }
  } as unknown as ChatConnectorActionsPort
  const extension = new McpConnectorToolExtension({
    fetchTools: async () => [
      {
        name: 'get_or_create_x',
        ...(readOnlyHint === undefined ? {} : { annotations: { readOnlyHint } })
      }
    ],
    callTool,
    actions
  })
  await extension.schemas()
  return { extension, callTool, propose }
}

const god: ToolContext = { actionSource: 'routine', conversationId: 'god-1' }

describe('connector tools on a routine turn', () => {
  it.each([undefined, false])(
    'proposes a read-named tool whose read-only hint is %s',
    async (hint) => {
      const { extension, callTool, propose } = await connector(hint)

      const reply = await extension.execute(NAME, {}, god)

      expect(callTool).not.toHaveBeenCalled()
      expect(propose).toHaveBeenCalledWith(expect.objectContaining({ type: 'connector' }), {
        source: 'routine',
        sourceRef: 'god-1'
      })
      expect(reply).toMatch(/Waiting for the user's approval/)
    }
  )

  it('runs a declared read at once', async () => {
    const { extension, callTool, propose } = await connector(true)

    expect(await extension.execute(NAME, {}, god)).toBe('done')

    expect(callTool).toHaveBeenCalledOnce()
    expect(propose).not.toHaveBeenCalled()
  })

  it('leaves Chat unchanged', async () => {
    const { extension, callTool, propose } = await connector()

    expect(await extension.execute(NAME, {}, { conversationId: 'chat-1' })).toBe('done')

    expect(callTool).toHaveBeenCalledOnce()
    expect(propose).not.toHaveBeenCalled()
  })
})
