/** The board's run loop, with an in-memory board and scripted agent replies. */
import { describe, expect, it, vi } from 'vitest'
import { assertValidAgents, runBoard, type BoardPorts } from '../board/board-run'
import {
  DEFAULT_RUN_LIMITS,
  type BoardAgent,
  type BoardMessage,
  type RunLimits
} from '../../shared/board'

const agent = (name: string): BoardAgent => ({
  id: `id-${name}`,
  name,
  model: `${name}-model`,
  role: 'worker',
  instructions: '',
  tools: []
})
const scout = agent('scout')
const worker = agent('worker')
const guard = agent('guard')

interface Harness {
  messages: BoardMessage[]
  speakers: () => Array<string | null>
  run: (options?: {
    agents?: BoardAgent[]
    limits?: Partial<RunLimits>
    signal?: AbortSignal
    history?: BoardMessage[]
    paused?: string[]
  }) => ReturnType<typeof runBoard>
}

function board(generate: BoardPorts['generate']): Harness {
  const messages: BoardMessage[] = []
  return {
    messages,
    speakers: () => messages.map((message) => message.agentId),
    run: (options = {}) =>
      runBoard({
        runId: 'run',
        agents: options.agents ?? [scout, worker],
        history: options.history ?? [],
        limits: { ...DEFAULT_RUN_LIMITS, ...options.limits },
        signal: options.signal ?? new AbortController().signal,
        replyTimeoutMs: 1_000,
        ports: {
          generate,
          isAgentPaused: (id) => options.paused?.includes(id) ?? false,
          append: (message) => {
            const saved = { ...message, id: `m${messages.length}`, createdAt: messages.length }
            messages.push(saved)
            return saved
          }
        }
      })
  }
}

let replyNumber = 0
const distinctReply: BoardPorts['generate'] = async () => ({
  text: `reply ${(replyNumber += 1)}`,
  tokens: 2
})

describe('runBoard', () => {
  it('lets two agents take turns and stops at the turn limit', async () => {
    const harness = board(distinctReply)
    await expect(harness.run({ limits: { maxTurns: 4 } })).resolves.toEqual({
      state: 'paused',
      reason: 'turn-limit'
    })
    expect(harness.speakers()).toEqual([scout.id, worker.id, scout.id, worker.id])
    expect(harness.messages.map((message) => message.model)).toEqual([
      'scout-model',
      'worker-model',
      'scout-model',
      'worker-model'
    ])
  })

  it('asks for the user after the agent reply limit', async () => {
    const harness = board(distinctReply)
    await expect(harness.run()).resolves.toEqual({ state: 'paused', reason: 'needs-user' })
    expect(harness.messages).toHaveLength(DEFAULT_RUN_LIMITS.maxAgentRepliesBeforeUser)
  })

  it('gives the next turn to a mentioned agent', async () => {
    const harness = board(async ({ history }) => ({
      text: history.length === 0 ? 'Over to @Guard.' : `reply ${history.length}`,
      tokens: null
    }))
    await harness.run({ agents: [scout, worker, guard], limits: { maxTurns: 2 } })
    expect(harness.speakers()).toEqual([scout.id, guard.id])
    expect(harness.messages[1]?.replyTo).toBe(harness.messages[0]?.id)
  })

  it('skips a paused agent, and pauses the run when every agent is paused', async () => {
    const harness = board(distinctReply)
    await harness.run({ limits: { maxTurns: 2 }, paused: [scout.id] })
    expect(harness.speakers()).toEqual([worker.id, worker.id])

    await expect(harness.run({ paused: [scout.id, worker.id] })).resolves.toEqual({
      state: 'paused',
      reason: 'no-agent-available'
    })
  })

  it('stops mid-reply, keeping finished messages and dropping the unfinished one', async () => {
    const stop = new AbortController()
    const harness = board(async ({ history }) => {
      if (history.length === 1) stop.abort()
      return { text: `reply ${history.length}`, tokens: null }
    })
    await expect(harness.run({ signal: stop.signal })).resolves.toEqual({ state: 'stopped' })
    expect(harness.messages.map((message) => message.text)).toEqual(['reply 0'])
  })

  it('retries a failed turn once, then records it as failed', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const generate = vi.fn<BoardPorts['generate']>().mockRejectedValue(new Error('timed out'))
    const harness = board(generate)
    await harness.run({ limits: { maxTurns: 1 } })
    expect(generate).toHaveBeenCalledTimes(2)
    expect(harness.messages).toMatchObject([
      { authorKind: 'system', agentId: scout.id, text: "scout's turn failed: timed out" }
    ])
  })

  it('pauses when an agent repeats itself', async () => {
    const harness = board(async () => ({ text: 'Same answer.', tokens: null }))
    await expect(harness.run({ agents: [scout] })).resolves.toEqual({
      state: 'paused',
      reason: 'repetition'
    })
    expect(harness.messages).toHaveLength(2)
  })
})

describe('assertValidAgents', () => {
  it('rejects too many agents and clashing or unmentionable names', () => {
    const many = ['a', 'b', 'c', 'd', 'e'].map(agent)
    expect(() => assertValidAgents(many, DEFAULT_RUN_LIMITS)).toThrow('at most 4')
    expect(() => assertValidAgents([scout, agent('Scout')], DEFAULT_RUN_LIMITS)).toThrow('unique')
    expect(() => assertValidAgents([agent('lead bee')], DEFAULT_RUN_LIMITS)).toThrow('only letters')
  })
})
