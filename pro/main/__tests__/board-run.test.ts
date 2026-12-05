/** The board's run loop, with an in-memory board and scripted agent replies. */
import { describe, expect, it, vi } from 'vitest'
import {
  assertValidAgents,
  BoardModelUnavailableError,
  runBoard,
  type BoardPorts
} from '../board/board-run'
import { startInput } from '../board/board-input'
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
  tools: [],
  skills: []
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
    /** Lets the loop see posts a test adds to the board during a reply. */
    listSaved?: boolean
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
          ...(options.listSaved ? { listMessages: () => [...messages] } : {}),
          append: (message) => {
            const saved = {
              ...message,
              id: `m${messages.length}`,
              createdAt: messages.length,
              pinned: false
            }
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
  it('gives the selected moderator the first turn, honors handoffs, then lets that moderator finish', async () => {
    const moderator = { ...guard, moderator: true }
    const harness = board(async ({ agent, history }) => ({
      text:
        agent.id === moderator.id
          ? history.length
            ? 'Comparison finished.\nBOARD_COMPLETE'
            : '@worker, please compare the designs.'
          : agent.id === worker.id
            ? '@guard, both designs meet the requirements.\nBOARD_COMPLETE'
            : 'Cross-check complete. Over to @guard.',
      tokens: 3
    }))

    await expect(harness.run({ agents: [scout, worker, moderator] })).resolves.toEqual({
      state: 'stopped'
    })
    expect(harness.speakers()).toEqual([moderator.id, worker.id, scout.id, moderator.id])
    expect(harness.messages.at(-1)?.text).toBe('Comparison finished.')
  })

  it('offers only the remaining output budget after a saved reply and does not start another turn', async () => {
    const budgets: Array<number | undefined> = []
    const harness = board(async ({ maxOutputTokens }) => {
      budgets.push(maxOutputTokens)
      return { text: `reply ${budgets.length}`, tokens: Math.min(maxOutputTokens ?? 0, 3) }
    })

    await expect(harness.run({ limits: { maxOutputTokens: 5 } })).resolves.toEqual({
      state: 'paused',
      reason: 'token-limit'
    })
    expect(budgets).toEqual([5, 2])
    expect(harness.messages.map((message) => message.tokens)).toEqual([3, 2])
  })

  it('saves a skill record without counting it as a turn', async () => {
    const harness = board(async ({ record }) => {
      record('Used proofread.', 'skill')
      return { text: `reply ${(replyNumber += 1)}`, tokens: null }
    })

    await harness.run({ limits: { maxTurns: 2 } })

    expect(harness.messages.map((message) => message.authorKind)).toEqual([
      'skill',
      'agent',
      'skill',
      'agent'
    ])
  })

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

  it('gives nine agents a first turn before asking the user', async () => {
    const agents = Array.from({ length: 9 }, (_, index) => agent(`member-${index}`))
    const setup = startInput({ agents, goal: 'Compare choices', projectId: null })
    const harness = board(distinctReply)
    await expect(harness.run(setup)).resolves.toEqual({ state: 'paused', reason: 'needs-user' })
    expect(harness.speakers()).toEqual(setup.agents.map((member) => member.id))
    expect(() =>
      startInput({
        agents: [...agents, agent('tenth')],
        goal: 'Compare choices',
        projectId: null
      })
    ).toThrow('at most 9 agents')
  })

  it('starts with the Coordinator even when it was added after the other agents', async () => {
    const agents = [scout, worker, agent('Coordinator')]
    const setup = startInput({ agents, goal: 'Agree on the next step', projectId: null })
    const harness = board(distinctReply)
    await harness.run({ ...setup, limits: { ...setup.limits, maxTurns: 1 } })
    expect(harness.speakers()).toEqual([setup.agents[2]?.id])
  })

  it('lets waiting agents speak even when the first four keep mentioning one another', async () => {
    const agents = Array.from({ length: 8 }, (_, index) => agent(`member-${index}`))
    const setup = startInput({ agents, goal: 'Compare choices', projectId: null })
    const harness = board(async ({ agent, history }) => ({
      text: `New contribution from ${agent.name}, turn ${history.length}. Ask @member-${(history.length + 1) % 4} to review.`,
      tokens: 2
    }))

    await expect(harness.run(setup)).resolves.toEqual({ state: 'paused', reason: 'needs-user' })
    expect(new Set(harness.speakers())).toEqual(new Set(setup.agents.map((member) => member.id)))
  })

  it('continues past round and turn limits until stopped, even after a coordinator completion marker', async () => {
    const stop = new AbortController()
    const setup = startInput({
      agents: [scout, { ...worker, moderator: true }],
      goal: 'Keep exploring',
      projectId: null,
      continuous: true,
      maxOutputTokens: null
    })
    const harness = board(async ({ agent, history }) => {
      if (history.length === 15) stop.abort()
      return {
        text: `Idea ${history.length}${agent.moderator ? '\nBOARD_COMPLETE' : ''}`,
        tokens: 2
      }
    })

    await expect(harness.run({ ...setup, signal: stop.signal })).resolves.toEqual({
      state: 'stopped'
    })
    expect(harness.messages).toHaveLength(15)
    expect(harness.messages.every((message) => !message.text.includes('BOARD_COMPLETE'))).toBe(true)
  })

  it('still pauses continuous runs at their configured output budget', async () => {
    const harness = board(distinctReply)
    await expect(
      harness.run({
        limits: { continuous: true, maxTurns: 1, maxAgentRepliesBeforeUser: 1, maxOutputTokens: 5 }
      })
    ).resolves.toEqual({ state: 'paused', reason: 'token-limit' })
    expect(harness.messages).toHaveLength(3)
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

  it('keeps both recipients of one post pending until each has had a turn', async () => {
    const reviewer = { ...worker, id: 'reviewer', name: 'Reviewer' }
    const harness = board(async ({ history }) => ({
      text:
        history.length === 0
          ? 'Can @Guard confirm timing and @Reviewer check the draft?'
          : `reply ${history.length}`,
      tokens: null
    }))
    await harness.run({ agents: [scout, reviewer, guard, worker], limits: { maxTurns: 4 } })
    expect(harness.messages[0]?.mentions).toEqual([guard.id, reviewer.id])
    expect(harness.speakers()).toEqual([scout.id, guard.id, reviewer.id, worker.id])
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

  it('pauses a continuous run after all available agents fail to reply', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const generate = vi.fn<BoardPorts['generate']>().mockRejectedValue(new Error('Server offline'))
    const harness = board(generate)
    await expect(
      harness.run({ limits: { continuous: true, maxOutputTokens: null } })
    ).resolves.toEqual({
      state: 'paused',
      reason: 'model-unavailable'
    })
    expect(generate).toHaveBeenCalledTimes(4)
    expect(harness.messages).toHaveLength(2)
  })

  const continuous = { continuous: true, maxOutputTokens: null }

  /** Scout is always rejected, the others always post; stops after `calls` accepted posts. */
  const oneAgentAlwaysRejected = (calls: number): { harness: Harness; signal: AbortSignal } => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const stop = new AbortController()
    let posts = 0
    const harness = board(async ({ agent: speaker }) => {
      if (speaker.id === scout.id) {
        return {
          text: '',
          tokens: null,
          rejection: 'The model repeated a post already on the board.'
        }
      }
      posts += 1
      if (posts === calls) stop.abort()
      return { text: `idea ${posts}`, tokens: null }
    })
    return { harness, signal: stop.signal }
  }

  it('stops asking an agent whose turns keep failing while others still post', async () => {
    const { harness, signal } = oneAgentAlwaysRejected(8)
    await harness.run({ limits: continuous, signal })

    const failed = harness.messages.filter((message) => message.authorKind === 'system')
    expect(failed.map((message) => message.agentId)).toEqual([scout.id, scout.id])
    expect(failed[0]?.text).not.toContain('sits out')
    expect(failed[1]?.text).toContain('scout sits out until you post or resume.')
  })

  it('pauses once the agents still being asked fail too', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    let workerPosts = 0
    const harness = board(async ({ agent: speaker }) => {
      if (speaker.id === worker.id && workerPosts < 3) {
        workerPosts += 1
        return { text: `idea ${workerPosts}`, tokens: null }
      }
      throw new Error('Nothing new.')
    })

    await expect(harness.run({ limits: continuous })).resolves.toEqual({
      state: 'paused',
      reason: 'model-unavailable'
    })
    expect(harness.speakers()).toEqual([
      scout.id,
      worker.id,
      scout.id,
      worker.id,
      worker.id,
      worker.id
    ])
  })

  it('asks a sitting-out agent again after the user posts', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const stop = new AbortController()
    const asked: string[] = []
    const harness: Harness = board(async ({ agent: speaker }) => {
      asked.push(speaker.name)
      if (asked.length === 12) stop.abort()
      if (speaker.id === scout.id) throw new Error('Nothing new.')
      if (asked.filter((name) => name === 'worker').length === 3) {
        harness.messages.push({
          id: 'user-post',
          createdAt: 0,
          pinned: false,
          runId: 'run',
          authorKind: 'user',
          agentId: null,
          model: null,
          replyTo: null,
          mentions: [scout.id],
          text: '@scout try again',
          tokens: null
        })
      }
      return { text: `idea ${asked.length}`, tokens: null }
    })
    await harness.run({ limits: continuous, signal: stop.signal, listSaved: true })

    const afterPost = harness.messages.slice(
      harness.messages.findIndex((message) => message.id === 'user-post') + 1
    )
    expect(afterPost.some((message) => message.agentId === scout.id)).toBe(true)
  })

  it('forgets a failed turn once the same agent posts again', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const stop = new AbortController()
    let scoutCalls = 0
    let posts = 0
    const harness = board(async ({ agent: speaker }) => {
      // Each odd scout turn fails both attempts; each even one posts.
      if (speaker.id === scout.id) {
        scoutCalls += 1
        if (scoutCalls % 3 !== 0) throw new Error('Nothing new.')
      }
      posts += 1
      if (posts === 12) stop.abort()
      return { text: `idea ${posts}`, tokens: null }
    })
    await harness.run({ limits: continuous, signal: stop.signal })

    expect(harness.messages.some((message) => message.text.includes('sits out'))).toBe(false)
  })

  it('asks an unloadable model once and carries on with the others', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const sharing = { ...agent('twin'), model: scout.model }
    const asked: string[] = []
    const harness = board(async ({ agent: speaker }) => {
      asked.push(speaker.name)
      if (speaker.model === scout.model) throw new BoardModelUnavailableError('Not enough memory')
      return distinctReply({} as Parameters<BoardPorts['generate']>[0])
    })
    await harness.run({ agents: [scout, sharing, worker], limits: { maxTurns: 3 } })
    expect(asked.filter((name) => name !== 'worker')).toEqual(['scout'])
    expect(asked).toContain('worker')
  })

  it('pauses when no remaining model can be loaded', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const generate = vi
      .fn<BoardPorts['generate']>()
      .mockRejectedValue(new BoardModelUnavailableError('Not enough memory'))
    await expect(board(generate).run({ agents: [scout] })).resolves.toEqual({
      state: 'paused',
      reason: 'model-unavailable'
    })
    expect(generate).toHaveBeenCalledTimes(1)
  })

  it('retries a rejected reply and counts what both attempts generated', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const generate = vi.fn<BoardPorts['generate']>().mockResolvedValue({
      text: '',
      tokens: 40,
      rejection: 'The model repeated the Board prompt.'
    })
    const harness = board(generate)
    await harness.run({ limits: { maxTurns: 1 } })
    expect(generate.mock.calls.map(([request]) => request.retry ?? false)).toEqual([false, true])
    expect(harness.messages).toMatchObject([{ authorKind: 'system', tokens: 80 }])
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
    const many = Array.from({ length: DEFAULT_RUN_LIMITS.maxAgents + 1 }, (_, index) =>
      agent(`agent-${index}`)
    )
    expect(() => assertValidAgents(many, DEFAULT_RUN_LIMITS)).toThrow(
      `at most ${DEFAULT_RUN_LIMITS.maxAgents}`
    )
    expect(() => assertValidAgents([scout, agent('Scout')], DEFAULT_RUN_LIMITS)).toThrow('unique')
    expect(() => assertValidAgents([agent('lead bee')], DEFAULT_RUN_LIMITS)).toThrow('only letters')
  })
})
