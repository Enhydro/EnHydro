/** Which skill an agent's turn loads, and what that changes in the turn. */
import { describe, expect, it, vi } from 'vitest'
import { createBoardGenerate, type BoardLlm } from '../board/board-model'
import type { BoardSkills } from '../board/board-skills'
import type { BoardTools } from '../board/board-tools'
import {
  DEFAULT_RUN_LIMITS,
  type BoardAgent,
  type BoardMessage,
  type BoardRun
} from '../../shared/board'

const editor: BoardAgent = {
  id: 'e',
  name: 'Editor',
  model: null,
  role: 'Edits',
  instructions: 'Polish the writing.',
  tools: [],
  skills: ['proofread']
}

const installed: Record<string, string> = {
  proofread: 'Fix spelling and grammar.',
  secret: 'Not on the list.'
}
const skills: BoardSkills = {
  list: () => Object.keys(installed).map((name) => ({ name, description: `About ${name}` })),
  get: (name) =>
    installed[name] ? { name, description: `About ${name}`, instructions: installed[name]! } : null
}

const entry = (authorKind: BoardMessage['authorKind'], text: string): BoardMessage => ({
  id: text,
  runId: 'run',
  authorKind,
  agentId: authorKind === 'user' ? null : 'e',
  model: null,
  replyTo: null,
  mentions: [],
  text,
  tokens: null,
  createdAt: 0,
  pinned: false
})

interface Turn {
  /** The system and board messages of the reply request. */
  system: string
  board: string
  pickerRequests: string[]
  records: [string, string | undefined][]
  offered: unknown
}

async function turn(options: {
  choice?: string
  agent?: BoardAgent
  available?: BoardSkills
  history?: BoardMessage[]
  contextTokens?: number
}): Promise<Turn> {
  const agent = options.agent ?? editor
  const pickerRequests: string[] = []
  let offered: unknown
  const messages: { content: string }[][] = []
  const chatMessages = vi.fn<BoardLlm['chatMessages']>(async (sent) => {
    const asked = sent as { content: string }[]
    pickerRequests.push(asked[1]!.content)
    return options.choice ?? 'none'
  })
  const streamChat = vi.fn<BoardLlm['streamChat']>(async (sent, _onDelta, request) => {
    messages.push(sent as { content: string }[])
    offered = request?.tools
    return { content: 'Done.', toolCalls: [], finishReason: null }
  })
  const run: BoardRun = {
    id: 'run',
    projectId: null,
    conversationId: null,
    goal: 'Tidy the welcome email',
    agents: [agent],
    limits: DEFAULT_RUN_LIMITS,
    state: 'running',
    pauseReason: null,
    startedAt: 0,
    endedAt: null
  }
  const calculator = {
    name: 'calculator',
    title: 'Calculator',
    description: '',
    needsApproval: false,
    leavesDevice: false,
    schema: { function: { name: 'calculator' } }
  }
  const tools: BoardTools = {
    list: async () => [calculator],
    run: vi.fn(),
    whenSettled: vi.fn(),
    decline: vi.fn(),
    declineAllFrom: vi.fn()
  }
  const records: Turn['records'] = []
  const generate = createBoardGenerate(
    {
      chatMessages,
      streamChat,
      contextWindowReport: async () => ({
        tokens: options.contextTokens ?? 8_000,
        remote: false,
        reported: true
      })
    },
    tools,
    options.available ?? skills,
    run
  )
  await generate({
    agent,
    history: options.history ?? [],
    signal: new AbortController().signal,
    maxOutputTokens: 1_024,
    record: (text, kind) => records.push([text, kind])
  })
  const [system, board] = messages[0]!
  return { system: system!.content, board: board!.content, pickerRequests, records, offered }
}

describe('board skills', () => {
  it('loads an allowed skill requested by the user without asking the picker', async () => {
    const result = await turn({ history: [entry('user', 'Use the proofread skill on this.')] })

    expect(result.system).toContain('Fix spelling and grammar.')
    expect(result.records).toEqual([['Used proofread.', 'skill']])
    expect(result.pickerRequests).toEqual([])
  })

  it("adds the chosen skill to that turn's instructions and records it", async () => {
    const result = await turn({ choice: ' "Proofread". ' })

    expect(result.system).toContain('Fix spelling and grammar.')
    expect(result.board).toContain('Follow the skill "proofread"')
    expect(result.records).toEqual([['Used proofread.', 'skill']])
  })

  it('offers the picker only the skills on the list', async () => {
    const result = await turn({})

    expect(result.pickerRequests[0]).toContain('- proofread: About proofread')
    expect(result.pickerRequests[0]).not.toContain('secret')
  })

  it.each(['secret', 'I think proofread would help here', 'none'])(
    'loads nothing when the picker answers %j',
    async (choice) => {
      const result = await turn({ choice })

      expect(result.system).not.toContain('Not on the list.')
      expect(result.system).not.toContain('Fix spelling and grammar.')
      expect(result.records).toEqual([])
    }
  )

  it('makes no extra request when no allowed skill is installed', async () => {
    const result = await turn({ agent: { ...editor, skills: ['deleted'] } })

    expect(result.pickerRequests).toHaveLength(0)
  })

  it('leaves out a skill too long for the model and says so', async () => {
    const long: BoardSkills = {
      ...skills,
      get: (name) => ({ name, description: '', instructions: 'x'.repeat(3_000) })
    }
    const result = await turn({ choice: 'proofread', available: long, contextTokens: 1_000 })

    expect(result.system).not.toContain('xxx')
    expect(result.records).toEqual([
      ['proofread was not loaded: it is too long for this model.', 'skill']
    ])
  })

  it('does not change which tools the agent is offered', async () => {
    const result = await turn({
      choice: 'proofread',
      agent: { ...editor, tools: ['calculator'] }
    })

    expect(result.offered).toEqual([{ function: { name: 'calculator' } }])
    expect(result.system).toContain('Fix spelling and grammar.')
  })

  it('keeps skill records out of the thread agents read', async () => {
    const result = await turn({
      history: [entry('skill', 'Used proofread.'), entry('user', 'Please start')]
    })

    expect(result.board).toContain('Please start')
    expect(result.board).not.toContain('Used proofread.')
    expect(result.pickerRequests[0]).not.toContain('Used proofread.')
  })
})
