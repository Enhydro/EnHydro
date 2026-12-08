/** The live run loops: at most one per run, and one model reply at a time across all runs. */
import { Mutex } from 'async-mutex'
import { explainFailure } from '@offgrid/failures'
import { runExclusiveAbortable } from '@offgrid/core/main/llm/abortable-exclusive'
import { CHAT_JOB, modalityQueue } from '@offgrid/core/main/modality-queue/queue'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import type { BoardMessage, BoardRun, NewBoardMessage, PendingApproval } from '../../shared/board'
import { createBoardGenerate, type BoardLlm } from './board-model'
import { BoardModelRelay } from './board-model-relay'
import { BoardModelUnavailableError, runBoard, type BoardPorts } from './board-run'
import type { BoardSkills } from './board-skills'
import { askForSpeaker } from './board-speaker'
import type { BoardTools } from './board-tools'
import type { BoardStore } from './board-store'
import { runBoardVerification } from './board-verifier'
import { resolveWorkspaceRoot } from '@offgrid/core/main/tools/workspace-tools'

const BOARD_JOB = Object.freeze({ ...CHAT_JOB, label: 'agent board' })
/** Generous, because a local model on a modest machine can take minutes for one reply. */
const REPLY_TIMEOUT_MS = 5 * 60_000

/** A missing chat model will not appear by retrying, so say what to do and skip those agents. */
function activeChatError(error: unknown): unknown {
  const message = error instanceof Error ? error.message : String(error)
  return explainFailure(message).code === 'no-text-model'
    ? new BoardModelUnavailableError(
        'No chat model yet. Load a chat model, or choose a local model for this agent.'
      )
    : error
}

interface ActiveLoop {
  stop: AbortController
  generatingAgentId: string | null
  loadingModel: boolean
  done: Promise<void>
}

export interface BoardLoopDependencies {
  store: BoardStore
  llm: BoardLlm & Partial<Pick<ProMainApi['llm'], 'textModelKey'>>
  tools: BoardTools
  skills: BoardSkills
  runtimeSignal: AbortSignal
  /** The run's messages or state changed. */
  changed(runId: string): void
  /** Main-process confirmation for custom verification shell commands bound to command + cwd. */
  confirmCustomVerify: (command: string, cwd: string) => Promise<boolean>
}

export interface BoardLoops {
  append(message: NewBoardMessage): BoardMessage
  /** Runs agent turns for a run marked running; does nothing if its loop is already going. */
  start(run: BoardRun): void
  /**
   * Halts generation and refuses a waiting call. The caller records why. Settles once the
   * run's loop has finished, so nothing it writes can follow.
   */
  abort(runId: string): Promise<void>
  /** Whether a call of this run is still waiting for the user's decision. */
  awaitingApproval(runId: string): boolean
  generatingAgentId(runId: string): string | null
  loadingModel(runId: string): boolean
  /** Halts every loop and leaves its run paused, as the app closing does. */
  shutdown(): Promise<void>
}

export function createBoardLoops(dependencies: BoardLoopDependencies): BoardLoops {
  const { store, llm, tools, skills, runtimeSignal, changed } = dependencies
  /** The call each run is waiting on, by run id. */
  const waiting = new Map<string, string>()
  const active = new Map<string, ActiveLoop>()
  const modelLock = new Mutex()
  const relay = new BoardModelRelay()

  const append = (message: NewBoardMessage): BoardMessage => {
    const saved = store.appendMessage(message)
    changed(message.runId)
    return saved
  }

  const ports = (run: BoardRun, loop: ActiveLoop): BoardPorts => {
    const generate = createBoardGenerate(llm, tools, skills, run)
    const setGenerating = (agentId: string | null, loadingModel = false): void => {
      loop.generatingAgentId = agentId
      loop.loadingModel = loadingModel
      changed(run.id)
    }
    const admit: NonNullable<BoardPorts['admit']> = (attempt, signal) =>
      runExclusiveAbortable(modelLock, () => modalityQueue.run(BOARD_JOB, attempt, signal), signal)
    /** The moderator's model judges who speaks; without one, whichever spoke last, still loaded. */
    const chooseSpeaker: NonNullable<BoardPorts['chooseSpeaker']> = ({
      candidates,
      history,
      signal
    }) => {
      const lastId = history.findLast((message) => message.agentId !== null)?.agentId
      const judge =
        run.agents.find((agent) => agent.moderator) ??
        run.agents.find((agent) => agent.id === lastId) ??
        candidates[0]!
      const ask = (judgeLlm: BoardLlm): Promise<string | null> =>
        askForSpeaker({
          goal: run.goal,
          candidates,
          agents: run.agents,
          history,
          llm: judgeLlm,
          signal
        })
      return admit(
        () =>
          judge.model === null ? ask(llm) : relay.withModel(judge.model, signal, () => {}, ask),
        signal
      )
    }
    return {
      append,
      chooseSpeaker,
      listMessages: () => store.listMessages(run.id),
      isAgentPaused: (agentId) => store.listPausedAgentIds(run.id).includes(agentId),
      admit,
      async generate(request) {
        const { agent, signal } = request
        setGenerating(agent.id, agent.model !== null)
        try {
          if (agent.model === null) {
            const modelKey = llm.textModelKey?.()
            const model = modelKey?.startsWith('remote:')
              ? modelKey.slice('remote:'.length)
              : modelKey?.slice('local:'.length).split(/[\\/]/).at(-1)
            const reply = await generate(request).catch((error: unknown) => {
              throw activeChatError(error)
            })
            return { ...reply, ...(model ? { model } : {}) }
          }
          return await relay.withModel(
            agent.model,
            signal,
            () => setGenerating(agent.id),
            (relayLlm) => createBoardGenerate(relayLlm, tools, skills, run)(request)
          )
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

  /** Puts the decision's result on the board and carries on. */
  const awaitApproval = (run: BoardRun, pending: PendingApproval): void => {
    waiting.set(run.id, pending.actionId)
    const settle = async (): Promise<void> => {
      const result = await tools.whenSettled(pending.actionId)
      if (waiting.get(run.id) !== pending.actionId || runtimeSignal.aborted) return
      waiting.delete(run.id)
      if (!result) return
      append({
        runId: run.id,
        authorKind: 'tool',
        agentId: pending.agentId,
        model: null,
        replyTo: null,
        mentions: [],
        text: `${pending.call}\n${result.text}`,
        tokens: null
      })
      const current = store.getRun(run.id)
      if (current?.pauseReason !== 'needs-approval') return
      store.markRunning(run.id, run.limits)
      start({ ...current, state: 'running', pauseReason: null })
      changed(run.id)
    }
    settle().catch((error) => console.error(`[board] run ${run.id} lost an approval`, error))
  }

  const drive = async (run: BoardRun, loop: ActiveLoop): Promise<void> => {
    const signal = AbortSignal.any([loop.stop.signal, runtimeSignal])
    try {
      const maxRetries = Math.max(0, Math.min(2, run.limits.verifyMaxRetries ?? 1))
      let verifyAttempt = 0
      const isAborted = (): boolean => signal.aborted
      while (!isAborted()) {
        const outcome = await runBoard({
          runId: run.id,
          agents: run.agents,
          history: store.listMessages(run.id),
          limits: run.limits,
          ports: ports(run, loop),
          signal,
          replyTimeoutMs: REPLY_TIMEOUT_MS
        })
        if (isAborted()) {
          if (outcome.state === 'paused' && outcome.pending) {
            tools.decline(outcome.pending.actionId, 'The board run was stopped.')
          }
          break
        }

        if (
          outcome.state === 'stopped' &&
          run.limits.verifyMode &&
          run.limits.verifyMode !== 'off'
        ) {
          const verifyCwd = resolveWorkspaceRoot({ projectId: run.projectId ?? undefined })
          if (run.limits.verifyMode === 'custom') {
            const allowed = await dependencies.confirmCustomVerify(
              run.limits.verifyCommand ?? '',
              verifyCwd
            )
            if (isAborted()) break
            if (!allowed) {
              append({
                runId: run.id,
                authorKind: 'system',
                agentId: null,
                model: null,
                replyTo: null,
                mentions: [],
                text: 'Custom verification skipped: command was not confirmed.',
                tokens: null
              })
              store.setOutcome(run.id, { state: 'paused', reason: 'needs-user' })
              break
            }
          }
          append({
            runId: run.id,
            authorKind: 'system',
            agentId: null,
            model: null,
            replyTo: null,
            mentions: [],
            text: `Running deterministic verification (${run.limits.verifyMode})…`,
            tokens: null
          })
          const check = await runBoardVerification({
            mode: run.limits.verifyMode,
            customCommand: run.limits.verifyCommand,
            cwd: verifyCwd,
            signal
          })
          if (isAborted()) break
          if (check && !check.passed) {
            if (verifyAttempt < maxRetries) {
              verifyAttempt += 1
              append({
                runId: run.id,
                authorKind: 'system',
                agentId: null,
                model: null,
                replyTo: null,
                mentions: [],
                text: `Verification failed (${check.command}, exit ${check.exitCode ?? 'error'}). Fix the reported errors before completing:\n\`\`\`\n${check.outputTail}\n\`\`\``,
                tokens: null
              })
              continue
            }
            append({
              runId: run.id,
              authorKind: 'system',
              agentId: null,
              model: null,
              replyTo: null,
              mentions: [],
              text: `Verification failed after ${verifyAttempt} retry attempt(s) (${check.command}). Run paused for review:\n\`\`\`\n${check.outputTail}\n\`\`\``,
              tokens: null
            })
            store.setOutcome(run.id, { state: 'paused', reason: 'needs-user' })
            break
          }
          if (check?.passed) {
            append({
              runId: run.id,
              authorKind: 'system',
              agentId: null,
              model: null,
              replyTo: null,
              mentions: [],
              text: `Verification passed (${check.command}).`,
              tokens: null
            })
          }
        }

        // Whoever aborted the loop has already recorded the run's state.
        store.setOutcome(run.id, outcome)
        if (outcome.state === 'paused' && outcome.pending) awaitApproval(run, outcome.pending)
        break
      }
    } catch (error) {
      if (!signal.aborted) recordFailure(run.id, error)
    } finally {
      if (signal.aborted) {
        ;(tools as BoardTools | undefined)?.declineAllFrom(
          `board:${run.id}`,
          'The board run was stopped.'
        )
      }
      active.delete(run.id)
      changed(run.id)
    }
  }

  function start(run: BoardRun): void {
    if (runtimeSignal.aborted) return
    const previous = active.get(run.id)
    if (previous) {
      if (previous.stop.signal.aborted) {
        void previous.done.then(() => {
          const current = store.getRun(run.id)
          if (current?.state === 'running') start(current)
        })
      }
      return
    }
    const loop: ActiveLoop = {
      stop: new AbortController(),
      generatingAgentId: null,
      loadingModel: false,
      done: Promise.resolve()
    }
    active.set(run.id, loop)
    loop.done = drive(run, loop).catch((error) => {
      console.error(`[board] run ${run.id} could not record its state`, error)
    })
  }

  return {
    append,
    start,
    awaitingApproval: (runId) => waiting.has(runId),
    abort(runId) {
      const loop = active.get(runId)
      const finished = loop?.done ?? Promise.resolve()
      loop?.stop.abort()
      const actionId = waiting.get(runId)
      if (actionId) {
        waiting.delete(runId)
        tools.decline(actionId, 'The board run was stopped.')
      }
      return finished
    },
    generatingAgentId(runId) {
      const loop = active.get(runId)
      return loop && !loop.stop.signal.aborted ? loop.generatingAgentId : null
    },
    loadingModel(runId) {
      const loop = active.get(runId)
      return Boolean(loop?.loadingModel && !loop.stop.signal.aborted)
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
      await relay.shutdown()
    }
  }
}
