/** The live run loops: at most one per run, and one model reply at a time across all runs. */
import { Mutex } from 'async-mutex'
import { runExclusiveAbortable } from '@offgrid/core/main/llm/abortable-exclusive'
import { CHAT_JOB, modalityQueue } from '@offgrid/core/main/modality-queue/queue'
import type { BoardMessage, BoardRun, NewBoardMessage } from '../../shared/board'
import { createBoardGenerate, type BoardLlm } from './board-model'
import { runBoard, type BoardPorts } from './board-run'
import type { BoardStore } from './board-store'

const BOARD_JOB = Object.freeze({ ...CHAT_JOB, label: 'agent board' })
/** Generous, because a local model on a modest machine can take minutes for one reply. */
const REPLY_TIMEOUT_MS = 5 * 60_000

interface ActiveLoop {
  stop: AbortController
  generatingAgentId: string | null
  done: Promise<void>
}

export interface BoardLoopDependencies {
  store: BoardStore
  llm: BoardLlm
  runtimeSignal: AbortSignal
  /** The run's messages or state changed. */
  changed(runId: string): void
}

export interface BoardLoops {
  append(message: NewBoardMessage): BoardMessage
  /** Runs agent turns for a run marked running; does nothing if its loop is already going. */
  start(run: BoardRun): void
  /** Halts generation. The caller records why. */
  abort(runId: string): void
  generatingAgentId(runId: string): string | null
  /** Halts every loop and leaves its run paused, as the app closing does. */
  shutdown(): Promise<void>
}

export function createBoardLoops(dependencies: BoardLoopDependencies): BoardLoops {
  const { store, llm, runtimeSignal, changed } = dependencies
  const active = new Map<string, ActiveLoop>()
  const modelLock = new Mutex()

  const append = (message: NewBoardMessage): BoardMessage => {
    const saved = store.appendMessage(message)
    changed(message.runId)
    return saved
  }

  const ports = (run: BoardRun, loop: ActiveLoop): BoardPorts => {
    const generate = createBoardGenerate(llm, run)
    const setGenerating = (agentId: string | null): void => {
      loop.generatingAgentId = agentId
      changed(run.id)
    }
    return {
      append,
      listMessages: () => store.listMessages(run.id),
      isAgentPaused: (agentId) => store.listPausedAgentIds(run.id).includes(agentId),
      admit: (attempt, signal) =>
        runExclusiveAbortable(
          modelLock,
          () => modalityQueue.run(BOARD_JOB, attempt, signal),
          signal
        ),
      async generate(request) {
        setGenerating(request.agent.id)
        try {
          return await generate(request)
        } finally {
          setGenerating(null)
        }
      }
    }
  }

  const recordFailure = (runId: string, error: unknown): void => {
    console.error(`[board] run ${runId} failed`, error)
    const reason = error instanceof Error ? error.message : String(error)
    append({
      runId,
      authorKind: 'system',
      agentId: null,
      model: null,
      replyTo: null,
      mentions: [],
      text: `The run paused after an error: ${reason}`,
      tokens: null
    })
    store.setOutcome(runId, { state: 'paused', reason: 'needs-user' })
  }

  const drive = async (run: BoardRun, loop: ActiveLoop): Promise<void> => {
    const signal = AbortSignal.any([loop.stop.signal, runtimeSignal])
    try {
      const outcome = await runBoard({
        runId: run.id,
        agents: run.agents,
        history: store.listMessages(run.id),
        limits: run.limits,
        ports: ports(run, loop),
        signal,
        replyTimeoutMs: REPLY_TIMEOUT_MS
      })
      // Whoever aborted the loop has already recorded the run's state.
      if (!signal.aborted) store.setOutcome(run.id, outcome)
    } catch (error) {
      if (!signal.aborted) recordFailure(run.id, error)
    } finally {
      active.delete(run.id)
      changed(run.id)
    }
  }

  return {
    append,
    start(run) {
      if (active.has(run.id) || runtimeSignal.aborted) return
      const loop: ActiveLoop = {
        stop: new AbortController(),
        generatingAgentId: null,
        done: Promise.resolve()
      }
      active.set(run.id, loop)
      loop.done = drive(run, loop).catch((error) => {
        console.error(`[board] run ${run.id} could not record its state`, error)
      })
    },
    abort(runId) {
      active.get(runId)?.stop.abort()
    },
    generatingAgentId(runId) {
      const loop = active.get(runId)
      return loop && !loop.stop.signal.aborted ? loop.generatingAgentId : null
    },
    async shutdown() {
      const closing = [...active].map(([runId, loop]) => {
        if (!loop.stop.signal.aborted) {
          store.setOutcome(runId, { state: 'paused', reason: 'app-closed' })
          loop.stop.abort()
        }
        return loop.done
      })
      await Promise.all(closing)
    }
  }
}
