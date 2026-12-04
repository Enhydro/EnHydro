/** The run loop's behaviour when the board changes or a model misbehaves mid-turn. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { runBoard, type BoardPorts } from '../board/board-run'
import {
  DEFAULT_RUN_LIMITS,
  type BoardAgent,
  type BoardMessage,
  type NewBoardMessage,
  type RunLimits,
  type RunOutcome
} from '../../shared/board'

const agent = (name: string): BoardAgent => ({
  id: name,
  name,
  model: null,
  role: 'worker',
  instructions: '',
  tools: [],
  skills: []
})
const agents = ['scout', 'worker', 'guard'].map(agent)

const post = (text: string, mentions: string[] = []): NewBoardMessage => ({
  runId: 'run',
  authorKind: 'user',
  agentId: null,
  model: null,
  replyTo: null,
  mentions,
  text,
  tokens: null
})

function board(): {
  messages: BoardMessage[]
  append: BoardPorts['append']
  run: (
    generate: BoardPorts['generate'],
    options?: { limits?: Partial<RunLimits>; replyTimeoutMs?: number }
  ) => Promise<RunOutcome>
} {
  const messages: BoardMessage[] = []
  const append: BoardPorts['append'] = (message) => {
    const saved = {
      ...message,
      id: `m${messages.length}`,
      createdAt: messages.length,
      pinned: false
    }
    messages.push(saved)
    return saved
  }
  return {
    messages,
    append,
    run: (generate, options = {}) =>
      runBoard({
        runId: 'run',
        agents,
        history: [...messages],
        limits: { ...DEFAULT_RUN_LIMITS, ...options.limits },
        signal: new AbortController().signal,
        replyTimeoutMs: options.replyTimeoutMs ?? 1_000,
        ports: {
          append,
          generate,
          listMessages: () => [...messages],
          isAgentPaused: () => false
        }
      })
  }
}

let replyNumber = 0
const distinct = async (): Promise<{ text: string; tokens: null }> => ({
  text: `reply ${(replyNumber += 1)}`,
  tokens: null
})

afterEach(() => vi.restoreAllMocks())

describe('runBoard with a changing board', () => {
  it('gives every agent the user mentioned a turn', async () => {
    const harness = board()
    harness.append(post('@guard and @worker, check this', ['guard', 'worker']))
    await harness.run(distinct, { limits: { maxTurns: 2 } })
    expect(harness.messages.slice(1).map((message) => message.agentId)).toEqual(['guard', 'worker'])
  })

  it('answers mentions posted during a reply that could not have seen them', async () => {
    const harness = board()
    const seen: number[] = []
    await harness.run(
      async ({ history }) => {
        seen.push(history.length)
        if (seen.length === 1) harness.append(post('@guard then @scout', ['guard', 'scout']))
        return distinct()
      },
      { limits: { maxTurns: 3 } }
    )
    expect(harness.messages.map((message) => message.agentId)).toEqual([
      null,
      'scout',
      'guard',
      'scout'
    ])
    expect(seen).toEqual([0, 2, 3])
  })

  it('compares repeats only with what was said since the user last posted', async () => {
    const harness = board()
    const same = async (): Promise<{ text: string; tokens: null }> => ({
      text: 'Done.',
      tokens: null
    })
    harness.append(post('@scout go', ['scout']))
    await harness.run(same, { limits: { maxTurns: 1 } })
    harness.append(post('@scout again', ['scout']))
    await expect(harness.run(same, { limits: { maxTurns: 2 } })).resolves.toEqual({
      state: 'paused',
      reason: 'turn-limit'
    })
  })

  it('does not pause for repetition over a post made during the reply', async () => {
    const harness = board()
    let calls = 0
    const outcome = await harness.run(
      async () => {
        calls += 1
        if (calls === 4) harness.append(post('Try another way'))
        return { text: 'Same.', tokens: null }
      },
      { limits: { maxTurns: 5 } }
    )
    expect(outcome).toEqual({ state: 'paused', reason: 'turn-limit' })
  })
})

describe('runBoard with a misbehaving model', () => {
  it('records a blank reply as a failed turn after one retry', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const harness = board()
    const generate = vi.fn<BoardPorts['generate']>().mockResolvedValue({ text: ' \n', tokens: 1 })
    await harness.run(generate, { limits: { maxTurns: 1 } })
    expect(generate).toHaveBeenCalledTimes(2)
    expect(harness.messages).toMatchObject([
      { authorKind: 'system', text: "scout's turn failed: The model returned an empty reply." }
    ])
  })

  it('times out a model that ignores its signal', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const harness = board()
    const generate = vi.fn<BoardPorts['generate']>(() => new Promise(() => {}))
    await harness.run(generate, { limits: { maxTurns: 1 }, replyTimeoutMs: 20 })
    expect(generate).toHaveBeenCalledTimes(2)
    expect(harness.messages).toMatchObject([{ authorKind: 'system', agentId: 'scout' }])
  })

  it('drops a reply that arrives after its timeout', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const harness = board()
    await harness.run(
      ({ signal }) =>
        new Promise((resolve) => {
          signal.addEventListener('abort', () => resolve({ text: 'too late', tokens: null }))
        }),
      { limits: { maxTurns: 1 }, replyTimeoutMs: 20 }
    )
    expect(harness.messages).toMatchObject([{ authorKind: 'system' }])
  })
})
