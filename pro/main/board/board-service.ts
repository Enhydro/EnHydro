/**
 * The message board's main-process service: its IPC channels and run lifecycle. It registers no
 * hook and has no approval path, so nothing posted on a board can approve an action.
 */
import { BrowserWindow } from 'electron'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import {
  BOARD_CHANNELS,
  DEFAULT_RUN_LIMITS,
  type BoardRun,
  type BoardSnapshot
} from '../../shared/board'
import { flag, requiredText, startInput } from './board-input'
import { createBoardLoops } from './board-loops'
import { mentionedAgentIds, reachedLimit } from './board-run'
import { createBoardStore } from './board-store'

function broadcastChanged(runId: string): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send(BOARD_CHANNELS.changed, runId)
  }
}

export function registerBoardService(api: ProMainApi): void {
  const store = createBoardStore(api)
  store.pauseInterruptedRuns()
  const loops = createBoardLoops({
    store,
    llm: api.llm,
    tools: api.agentTools,
    runtimeSignal: api.runtimeSignal,
    changed: broadcastChanged
  })
  api.registerShutdownOwner('board', () => loops.shutdown())

  const snapshot = (runId: string): BoardSnapshot | null => {
    const run = store.getRun(runId)
    if (!run) return null
    return {
      run,
      messages: store.listMessages(runId),
      pausedAgentIds: store.listPausedAgentIds(runId),
      generatingAgentId: loops.generatingAgentId(runId)
    }
  }

  const existingRun = (runId: unknown): BoardRun => {
    const run = store.getRun(requiredText(runId, 'The board id'))
    if (!run) throw new Error('That board no longer exists.')
    return run
  }

  /** A run that can still change: the user has not stopped it. */
  const openRun = (runId: unknown): BoardRun => {
    const run = existingRun(runId)
    if (run.state === 'stopped') {
      throw new Error('This board was stopped. Start a new board to continue.')
    }
    return run
  }

  // The turn limit covers the whole run and is never reset: a run that used it is finished.
  const assertTurnsLeft = (run: BoardRun): void => {
    if (reachedLimit(store.listMessages(run.id), run.limits) === 'turn-limit') {
      throw new Error(
        `This run reached its turn limit of ${run.limits.maxTurns} agent turns. Start a new board to continue.`
      )
    }
  }

  const notice = (runId: string, text: string): void => {
    loops.append({
      runId,
      authorKind: 'system',
      agentId: null,
      model: null,
      replyTo: null,
      mentions: [],
      text,
      tokens: null
    })
  }

  const proceed = (run: BoardRun): void => {
    store.markRunning(run.id)
    loops.start({ ...run, state: 'running', pauseReason: null })
    broadcastChanged(run.id)
  }

  api.registerIpcHandler(BOARD_CHANNELS.start, (_event, input: unknown) => {
    const run = store.createRun({
      ...startInput(input),
      conversationId: null,
      limits: DEFAULT_RUN_LIMITS
    })
    loops.start(run)
    broadcastChanged(run.id)
    return snapshot(run.id)
  })

  api.registerIpcHandler(BOARD_CHANNELS.list, () => store.listRuns())

  api.registerIpcHandler(BOARD_CHANNELS.tools, async () =>
    (await api.agentTools.list()).map(({ name, title, needsApproval, leavesDevice }) => ({
      name,
      title,
      needsApproval,
      leavesDevice
    }))
  )

  api.registerIpcHandler(BOARD_CHANNELS.get, (_event, runId: unknown) =>
    snapshot(requiredText(runId, 'The board id'))
  )

  api.registerIpcHandler(BOARD_CHANNELS.post, (_event, runId: unknown, value: unknown) => {
    const text = requiredText(value, 'The message')
    const run = openRun(runId)
    assertTurnsLeft(run)
    loops.append({
      runId: run.id,
      authorKind: 'user',
      agentId: null,
      model: null,
      replyTo: null,
      mentions: mentionedAgentIds(text, run.agents),
      text,
      tokens: null
    })
    // A post waits with the run while a call is waiting for approval.
    if (run.state === 'paused' && !loops.awaitingApproval(run.id)) proceed(run)
    return snapshot(run.id)
  })

  api.registerIpcHandler(BOARD_CHANNELS.resume, (_event, runId: unknown) => {
    const run = openRun(runId)
    if (run.state === 'paused') {
      if (loops.awaitingApproval(run.id)) {
        throw new Error('Approve or decline the waiting action in Actions > Approvals first.')
      }
      assertTurnsLeft(run)
      // Resuming is the user's go-ahead, and the only one a board without a post box has.
      if (reachedLimit(store.listMessages(run.id), run.limits) === 'needs-user') {
        notice(run.id, 'You let the agents continue.')
      }
      proceed(run)
    }
    return snapshot(run.id)
  })

  api.registerIpcHandler(BOARD_CHANNELS.stop, (_event, runId: unknown) => {
    const run = existingRun(runId)
    if (run.state !== 'stopped') {
      loops.abort(run.id)
      store.setOutcome(run.id, { state: 'stopped' })
      broadcastChanged(run.id)
    }
    return snapshot(run.id)
  })

  // Pausing takes effect from the next turn; a reply already being written is kept.
  api.registerIpcHandler(
    BOARD_CHANNELS.setAgentPaused,
    (_event, runId: unknown, agentId: unknown, paused: unknown) => {
      const run = openRun(runId)
      const agent = run.agents.find((candidate) => candidate.id === agentId)
      if (!agent) throw new Error('That agent is not on this board.')
      store.setAgentPaused(run.id, agent.id, flag(paused, 'Paused'))
      broadcastChanged(run.id)
      return snapshot(run.id)
    }
  )
}
