/**
 * What a God (routine) turn is offered, may run and is told: nothing the user switched off, and a
 * prompt that says actions may wait. The settings table is the database boundary faked here; tool
 * selection and the chat loop are real, over a fake llama-server socket.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import {
  startFakeLlamaServer,
  type FakeLlamaServer
} from '../../__tests__/harness/fake-llama-server'

const state = vi.hoisted(() => ({ settings: new Map<string, unknown>(), dir: '' }))
state.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'offgrid-routine-turn-'))
process.env.OFFGRID_EMBEDDINGS_OFFLINE = '1'

vi.mock('electron', () => ({
  shell: { openExternal: vi.fn() },
  app: { getPath: () => state.dir, isPackaged: false, getAppPath: () => process.cwd() },
  safeStorage: { isEncryptionAvailable: () => false },
  BrowserWindow: { getAllWindows: () => [] }
}))
vi.mock('../../database', async (original) => ({
  ...(await original<typeof import('../../database')>()),
  getSetting: (key: string, fallback: unknown) =>
    state.settings.has(key) ? state.settings.get(key) : fallback,
  saveSetting: (key: string, value: unknown) => state.settings.set(key, value)
}))

import {
  registerToolExtension,
  runTool,
  selectChatTools,
  toolChat,
  unregisterToolExtension,
  type ToolExtension
} from '../../tools'
import { llm } from '../../llm'
import { ROUTINE_APPROVAL_PROMPT, rendererActionSource } from '../routine-turn'

const execute = vi.fn(() => 'ran')
const device: ToolExtension = {
  id: 'device',
  category: 'tool',
  schemas: () =>
    ['web_use', 'computer_use'].map((name) => ({
      type: 'function',
      function: { name, description: name, parameters: { type: 'object', properties: {} } }
    })),
  canHandle: (name) => name === 'web_use' || name === 'computer_use',
  execute
}

const offered = async (opts: Parameters<typeof selectChatTools>[1]): Promise<string[]> =>
  (await selectChatTools(undefined, opts)).tools.map(
    (schema) => (schema as { function: { name: string } }).function.name
  )

let fake: FakeLlamaServer
beforeAll(async () => {
  fake = await startFakeLlamaServer()
  Object.assign(llm as unknown as object, { port: fake.port, initialized: true, paused: false })
  registerToolExtension(device)
})
afterEach(() => {
  state.settings.clear()
  execute.mockClear()
  fake.reset()
})
afterAll(async () => {
  unregisterToolExtension('device')
  await fake.close()
  fs.rmSync(state.dir, { recursive: true, force: true })
})

describe('tools offered on a routine assistant turn', () => {
  const routine = { assistantOnly: true, actionSource: 'routine' as const }

  it('leaves out a switched-off computer_use that Chat would still offer', async () => {
    state.settings.set('disabledTools', ['computer_use'])

    const names = await offered(routine)

    expect(names).toContain('web_use')
    expect(names).not.toContain('computer_use')
    expect(await offered({ assistantOnly: true })).toContain('computer_use')
  })

  it('offers nothing and holds no extension while Tools is switched off', async () => {
    state.settings.set('toolsEnabled', false)

    const selected = await selectChatTools(undefined, { ...routine, connectors: true })

    expect(selected.tools).toEqual([])
    expect(selected.exts).toEqual([])
  })

  it('refuses a switched-off tool the model names anyway', async () => {
    state.settings.set('disabledTools', ['computer_use'])

    const result = await runTool('computer_use', {}, { actionSource: 'routine' }, [device])

    expect(result.status).toBe('failed')
    expect(result.text).toMatch(/switched off/)
    expect(execute).not.toHaveBeenCalled()
  })
})

describe('the system prompt', () => {
  const systemPrompt = async (opts: Parameters<typeof toolChat>[2]): Promise<string> => {
    fake.enqueue({ content: 'Hello' })
    await toolChat('hi', [], opts)
    const request = fake.requests[0] as { messages: { role: string; content: string }[] }
    return request.messages.find((message) => message.role === 'system')!.content
  }

  it('tells a routine turn that actions may wait for approval', async () => {
    expect(await systemPrompt({ actionSource: 'routine' })).toContain(ROUTINE_APPROVAL_PROMPT)
  })

  it('says nothing of it in Chat', async () => {
    expect(await systemPrompt({})).not.toContain(ROUTINE_APPROVAL_PROMPT)
  })
})

describe('the action source a renderer may ask for', () => {
  it('keeps routine', () => {
    expect(rendererActionSource({ actionSource: 'routine', connectors: true })).toEqual({
      actionSource: 'routine',
      connectors: true
    })
  })

  it.each(['chat', 'schedule', 1, null, undefined])('drops %s', (actionSource) => {
    expect(rendererActionSource({ actionSource, connectors: true })).toEqual({ connectors: true })
  })
})
