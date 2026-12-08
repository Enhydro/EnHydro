/** The live loops: aborting one settles only once its loop has stopped writing. */
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_RUN_LIMITS, type BoardRun } from '../../shared/board'
import { createBoardLoops } from '../board/board-loops'
import type { BoardStore } from '../board/board-store'
import type { BoardTools } from '../board/board-tools'

const loopControl = vi.hoisted(() => ({ release: (): void => {} }))

vi.mock('../board/board-run', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../board/board-run')>()),
  /** Stops only after the test releases it, as a reply still unwinding does. */
  runBoard: ({ signal }: { signal: AbortSignal }) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => {
        loopControl.release = () => reject(new Error('aborted'))
      })
    })
}))

const run: BoardRun = {
  id: 'run-1',
  projectId: null,
  conversationId: null,
  goal: 'Compare two designs',
  agents: [],
  limits: DEFAULT_RUN_LIMITS,
  state: 'running',
  pauseReason: null,
  startedAt: 0,
  endedAt: null
}

function fakeStore(): BoardStore {
  return {
    createRun: vi.fn(),
    getRun: vi.fn(() => run),
    openChatRun: vi.fn(() => null),
    listRuns: vi.fn(() => [run]),
    setOutcome: vi.fn(),
    markRunning: vi.fn(),
    setAgents: vi.fn(),
    setAgentPaused: vi.fn(),
    listPausedAgentIds: vi.fn(() => []),
    pauseInterruptedRuns: vi.fn(() => 0),
    appendMessage: vi.fn(),
    setPinned: vi.fn(),
    listMessages: vi.fn(() => []),
    deleteRun: vi.fn()
  }
}

const tools: BoardTools = {
  list: async () => [],
  run: vi.fn(),
  whenSettled: vi.fn(),
  decline: vi.fn(),
  declineAllFrom: vi.fn()
}

function loops(store: BoardStore): ReturnType<typeof createBoardLoops> {
  return createBoardLoops({
    store,
    llm: {} as Parameters<typeof createBoardLoops>[0]['llm'],
    tools,
    skills: { list: () => [], get: () => null },
    runtimeSignal: new AbortController().signal,
    changed: vi.fn(),
    confirmCustomVerify: async () => false
  })
}

describe('board loops', () => {
  it('settles an abort only after the loop has finished', async () => {
    const store = fakeStore()
    const board = loops(store)
    board.start(run)

    let settled = false
    const aborting = board.abort(run.id).then(() => {
      settled = true
    })
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(settled).toBe(false)

    loopControl.release()
    await aborting
    expect(settled).toBe(true)
    expect(store.setOutcome).not.toHaveBeenCalled()
  })

  it('settles at once when the run has no loop', async () => {
    await expect(loops(fakeStore()).abort('idle')).resolves.toBeUndefined()
  })
})
