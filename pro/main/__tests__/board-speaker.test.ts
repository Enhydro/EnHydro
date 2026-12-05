/** Asking a model which agent is best placed to speak next. */
import { describe, expect, it, vi } from 'vitest'
import { askForSpeaker } from '../board/board-speaker'
import type { BoardAgent, BoardMessage } from '../../shared/board'

const agent = (name: string, role: string): BoardAgent => ({
  id: `id-${name}`,
  name,
  model: null,
  role,
  instructions: `${role} things.`,
  tools: [],
  skills: []
})
const builder = agent('Builder', 'Writes code')
const tester = agent('Tester', 'Checks that it works')
const post: BoardMessage = {
  id: 'm0',
  runId: 'run',
  authorKind: 'agent',
  agentId: builder.id,
  model: null,
  replyTo: null,
  mentions: [],
  text: 'The export button is written.',
  tokens: null,
  createdAt: 0,
  pinned: false
}

async function ask(
  reply: string
): Promise<{ picked: string | null; prompt: string; options: unknown }> {
  const chatMessages = vi.fn(async (..._args: unknown[]) => reply)
  const picked = await askForSpeaker({
    goal: 'Add an export button',
    candidates: [builder, tester],
    agents: [builder, tester],
    history: [post],
    llm: { chatMessages },
    signal: new AbortController().signal
  })
  const [messages, , , options] = chatMessages.mock.calls[0]!
  return { picked, prompt: JSON.stringify(messages), options }
}

describe('askForSpeaker', () => {
  it('shows the model the goal, the latest post and each job', async () => {
    const { prompt } = await ask('Tester')
    for (const part of [
      'Add an export button',
      'Builder wrote: The export button is written.',
      '- Builder: Writes code things.',
      '- Tester: Checks that it works things.'
    ]) {
      expect(prompt).toContain(part)
    }
  })

  it('asks for the likeliest name rather than a random one', async () => {
    const { options } = await ask('Tester')
    expect(options).toMatchObject({ temperature: 0 })
  })

  it.each([
    'Tester',
    'tester.',
    '**Tester**',
    '@Tester should check it next.',
    '<think>Builder just spoke.</think>Tester'
  ])('reads the pick from "%s"', async (reply) => {
    await expect(ask(reply)).resolves.toMatchObject({ picked: tester.id })
  })

  it.each(['', 'Nobody', 'Either Builder or Tester', 'Testers'])(
    'picks nobody from "%s"',
    async (reply) => {
      await expect(ask(reply)).resolves.toMatchObject({ picked: null })
    }
  )
})
