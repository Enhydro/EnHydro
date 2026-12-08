/**
 * The message board's main-process service: IPC, Chat guidance, and run lifecycle.
 */
import { BrowserWindow, dialog } from 'electron'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { HOOKS } from '@offgrid/core/main/bootstrap/hookRegistry'
import { resolveWorkspaceRoot } from '@offgrid/core/main/tools/workspace-tools'
import {
  BOARD_CHANNELS,
  DEFAULT_BOARD_SETTINGS,
  MAX_BOARD_OUTPUT_TOKENS,
  type BoardMessage,
  type BoardRun,
  type BoardSettings,
  type BoardSnapshot
} from '../../shared/board'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'
import { flag, requiredText, startInput } from './board-input'
import { createBoardLoops } from './board-loops'
import { mentionedAgentIds, reachedLimit } from './board-run'
import { createBoardStore } from './board-store'
import { boardSummary } from './board-summary'

/** The source an action proposed by a board carries is `board:<runId>`. */
const BOARD_SOURCE_PREFIX = 'board:'

function broadcastChanged(runId: string): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send(BOARD_CHANNELS.changed, runId)
  }
}

const BOARD_SETTINGS_KEY = 'board:settings'

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.max(min, Math.min(max, Math.round(value)))
}

function resolveBoardSettings(saved: Partial<BoardSettings> | null | undefined): BoardSettings {
  const s = saved ?? {}
  const maxOutputTokens =
    s.maxOutputTokens === null
      ? null
      : clampInt(
          s.maxOutputTokens,
          DEFAULT_BOARD_SETTINGS.maxOutputTokens ?? 6_144,
          512,
          MAX_BOARD_OUTPUT_TOKENS
        )
  return {
    maxTurns: clampInt(s.maxTurns, DEFAULT_BOARD_SETTINGS.maxTurns, 1, 200),
    maxOutputTokens,
    maxAgentRepliesBeforeUser: clampInt(
      s.maxAgentRepliesBeforeUser,
      DEFAULT_BOARD_SETTINGS.maxAgentRepliesBeforeUser,
      1,
      50
    ),
    maxAgents: clampInt(s.maxAgents, DEFAULT_BOARD_SETTINGS.maxAgents, 1, 20),
    continuous: typeof s.continuous === 'boolean' ? s.continuous : DEFAULT_BOARD_SETTINGS.continuous,
    verifyMode:
      s.verifyMode === 'off' ||
      s.verifyMode === 'typecheck' ||
      s.verifyMode === 'tests' ||
      s.verifyMode === 'custom'
        ? s.verifyMode
        : DEFAULT_BOARD_SETTINGS.verifyMode,
    verifyCommand:
      typeof s.verifyCommand === 'string'
        ? s.verifyCommand.trim()
        : DEFAULT_BOARD_SETTINGS.verifyCommand,
    verifyMaxRetries: clampInt(s.verifyMaxRetries, DEFAULT_BOARD_SETTINGS.verifyMaxRetries, 0, 2)
  }
}

export function registerBoardService(api: ProMainApi): void {
  ensureProCrmSchema(api)
  const getBoardSettings = (): BoardSettings =>
    resolveBoardSettings(getProKv<Partial<BoardSettings> | null>(api, BOARD_SETTINGS_KEY, {}))
  const store = createBoardStore(api)
  store.pauseInterruptedRuns()
  const confirmedCustomVerify = new Set<string>()
  const confirmCustomVerify = async (command: string, cwd: string): Promise<boolean> => {
    const trimmed = command.trim()
    if (!trimmed) return false
    const key = `${trimmed}\0${cwd}`
    if (confirmedCustomVerify.has(key)) return true
    const electronDialog = dialog as Partial<typeof dialog> | undefined
    if (typeof electronDialog?.showMessageBox !== 'function') return false
    const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
    const options = {
      type: 'warning' as const,
      buttons: ['Cancel', 'Allow Command'],
      defaultId: 0,
      cancelId: 0,
      title: 'Confirm Custom Verification Command',
      message: 'Allow Waggle Board to run this custom shell command?',
      detail: `Command: ${trimmed}\nWorking directory: ${cwd}`
    }
    const result = win
      ? await electronDialog.showMessageBox(win, options)
      : await electronDialog.showMessageBox(options)
    if (result.response === 1) {
      confirmedCustomVerify.add(key)
      return true
    }
    return false
  }

  const loops = createBoardLoops({
    store,
    llm: api.llm,
    tools: api.agentTools,
    skills: api.skills,
    runtimeSignal: api.runtimeSignal,
    changed: broadcastChanged,
    confirmCustomVerify
  })
  api.registerShutdownOwner('board', () => loops.shutdown())
  // An action can reach the gate after its board was deleted. A stopped board still exists.
  api.registerHook(
    HOOKS.actionsSourceGone,
    (sourceRef: string) =>
      sourceRef.startsWith(BOARD_SOURCE_PREFIX) &&
      store.getRun(sourceRef.slice(BOARD_SOURCE_PREFIX.length)) === null
  )

  const snapshot = (runId: string): BoardSnapshot | null => {
    const run = store.getRun(runId)
    if (!run) return null
    const messages = store.listMessages(runId)
    const summary = boardSummary(run, messages)
    return {
      run,
      messages,
      pausedAgentIds: store.listPausedAgentIds(runId),
      generatingAgentId: loops.generatingAgentId(runId),
      loadingModel: loops.loadingModel(runId),
      ...(summary ? { summary } : {})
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

  /** A post the user may pin: something said or done, on this run's thread. */
  const pinnableMessage = (run: BoardRun, messageId: unknown): BoardMessage => {
    const id = requiredText(messageId, 'The message id')
    const message = store.listMessages(run.id).find((candidate) => candidate.id === id)
    if (!message) throw new Error('That message is not on this board.')
    if (message.authorKind === 'system' || message.authorKind === 'skill') {
      throw new Error('Board notices and skill records cannot be pinned.')
    }
    return message
  }

  const assertBudgetLeft = (run: BoardRun): void => {
    const limit = reachedLimit(store.listMessages(run.id), run.limits)
    if (limit === 'turn-limit') {
      throw new Error(
        `This run reached its turn limit of ${run.limits.maxTurns} agent turns. Start a new board to continue.`
      )
    }
    if (limit === 'token-limit') {
      throw new Error(
        `This run reached its token limit of ${run.limits.maxOutputTokens}. Start a new board to continue.`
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
    store.markRunning(run.id, run.limits)
    loops.start({ ...run, state: 'running', pauseReason: null })
    broadcastChanged(run.id)
  }

  api.registerIpcHandler(BOARD_CHANNELS.start, (_event, input: unknown) => {
    const setup = startInput(input)
    if (setup.conversationId) {
      const chat = api
        .getDB()
        .prepare(
          "SELECT id FROM rag_conversations WHERE id = ? AND COALESCE(surface, 'chat') = 'chat'"
        )
        .get(setup.conversationId)
      if (!chat) throw new Error('That chat no longer exists.')
      if (store.openChatRun(setup.conversationId)) {
        throw new Error('This chat already has an open board run. Stop it before starting another.')
      }
    }
    const rawInput =
      input && typeof input === 'object' ? (input as Record<string, unknown>) : undefined
    const settings = getBoardSettings()
    setup.limits = {
      ...setup.limits,
      maxTurns: settings.maxTurns,
      maxAgents: settings.maxAgents,
      maxAgentRepliesBeforeUser: settings.maxAgentRepliesBeforeUser,
      maxOutputTokens:
        rawInput && 'maxOutputTokens' in rawInput
          ? setup.limits.maxOutputTokens
          : settings.maxOutputTokens,
      continuous:
        rawInput && 'continuous' in rawInput ? setup.limits.continuous : settings.continuous,
      verifyMode:
        rawInput && 'verifyMode' in rawInput ? setup.limits.verifyMode : settings.verifyMode,
      verifyCommand:
        rawInput && 'verifyCommand' in rawInput
          ? setup.limits.verifyCommand
          : settings.verifyCommand,
      verifyMaxRetries: settings.verifyMaxRetries
    }
    if (
      !setup.limits.continuous &&
      (setup.limits.maxOutputTokens === null ||
        !Number.isInteger(setup.limits.maxOutputTokens) ||
        setup.limits.maxOutputTokens < 1)
    ) {
      throw new Error('Set a finite output token limit when continuous mode is off.')
    }
    if (setup.agents.length > setup.limits.maxAgents) {
      throw new Error(`Up to ${setup.limits.maxAgents} agents can join a board.`)
    }
    const createAndStart = (): BoardSnapshot | null => {
      const run = store.createRun(setup)
      loops.start(run)
      broadcastChanged(run.id)
      return snapshot(run.id)
    }
    if (setup.limits.verifyMode === 'custom') {
      const verifyCwd = resolveWorkspaceRoot({ projectId: setup.projectId ?? undefined })
      return confirmCustomVerify(setup.limits.verifyCommand ?? '', verifyCwd).then((ok) => {
        if (!ok) throw new Error('Custom verification command was not confirmed.')
        return createAndStart()
      })
    }
    return createAndStart()
  })

  api.registerIpcHandler(BOARD_CHANNELS.list, () => store.listRuns())

  api.registerIpcHandler(BOARD_CHANNELS.getSettings, () => getBoardSettings())

  api.registerIpcHandler(
    BOARD_CHANNELS.setSettings,
    (_event, patch?: Partial<BoardSettings> | null) => {
      const current = getBoardSettings()
      const next = resolveBoardSettings({ ...current, ...(patch ?? {}) })
      if (next.verifyMode === 'custom' && next.verifyCommand) {
        const verifyCwd = resolveWorkspaceRoot({})
        return confirmCustomVerify(next.verifyCommand, verifyCwd).then((ok) => {
          if (!ok) throw new Error('Custom verification command was not confirmed.')
          setProKv(api, BOARD_SETTINGS_KEY, next)
          return next
        })
      }
      setProKv(api, BOARD_SETTINGS_KEY, next)
      return next
    }
  )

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

  const appendGuidance = (run: BoardRun, text: string): void => {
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
  }

  api.registerHook(HOOKS.boardObserveChatPost, (conversationId: string, content: string) => {
    const text = content.trim()
    if (!text) return
    const run = store.openChatRun(conversationId)
    if (run) appendGuidance(run, text)
  })

  api.registerIpcHandler(BOARD_CHANNELS.post, (_event, runId: unknown, value: unknown) => {
    const text = requiredText(value, 'The message')
    const run = openRun(runId)
    if (run.conversationId) throw new Error('Send guidance from the linked chat.')
    assertBudgetLeft(run)
    appendGuidance(run, text)
    return snapshot(run.id)
  })

  api.registerIpcHandler(BOARD_CHANNELS.resume, (_event, runId: unknown, keepRunning?: unknown) => {
    const current = existingRun(runId)
    const continuous = keepRunning === undefined ? false : flag(keepRunning, 'Continuous')
    if (current.state === 'stopped' && !continuous) {
      throw new Error('This board was stopped. Choose Continue run to reopen it.')
    }
    const run = continuous ? { ...current, limits: { ...current.limits, continuous } } : current
    if (run.state !== 'running') {
      if (loops.awaitingApproval(run.id)) {
        throw new Error('Approve or decline the waiting action in Actions > Approvals first.')
      }
      const linked = run.conversationId ? store.openChatRun(run.conversationId) : null
      if (linked && linked.id !== run.id) {
        throw new Error('Stop the other run linked to this chat before continuing this one.')
      }
      assertBudgetLeft(run)
      const settings = getBoardSettings()
      if (run.agents.length > settings.maxAgents) {
        throw new Error(`Up to ${settings.maxAgents} agents can join a board.`)
      }
      const finishResume = (): BoardSnapshot | null => {
        // Resuming is the user's go-ahead, and the only one a board without a post box has.
        if (current.state === 'stopped') {
          notice(run.id, 'You reopened this run and kept its message history.')
        } else if (continuous && !current.limits.continuous) {
          notice(run.id, 'You enabled continuous discussion.')
        } else if (reachedLimit(store.listMessages(run.id), run.limits) === 'needs-user') {
          notice(run.id, 'You let the agents continue.')
        }
        proceed(run)
        return snapshot(run.id)
      }
      if (run.limits.verifyMode === 'custom') {
        const verifyCwd = resolveWorkspaceRoot({ projectId: run.projectId ?? undefined })
        return confirmCustomVerify(run.limits.verifyCommand ?? '', verifyCwd).then((ok) => {
          if (!ok) throw new Error('Custom verification command was not confirmed.')
          return finishResume()
        })
      }
      return finishResume()
    }
    return snapshot(run.id)
  })

  api.registerIpcHandler(
    BOARD_CHANNELS.setAgentModel,
    (_event, runId: unknown, agentId: unknown, selection: unknown) => {
      const run = existingRun(runId)
      if (run.state === 'running' || loops.awaitingApproval(run.id)) {
        throw new Error(
          'Wait until this run is stopped or paused without an approval before changing models.'
        )
      }
      const agent = run.agents.find((member) => member.id === agentId)
      if (!agent) throw new Error('That agent is not on this board.')
      const model = selection === null ? null : requiredText(selection, 'The model')
      store.setAgents(
        run.id,
        run.agents.map((member) => (member.id === agent.id ? { ...member, model } : member))
      )
      broadcastChanged(run.id)
      return snapshot(run.id)
    }
  )

  api.registerIpcHandler(BOARD_CHANNELS.stop, (_event, runId: unknown) => {
    const run = existingRun(runId)
    if (run.state !== 'stopped') {
      void loops.abort(run.id)
      store.setOutcome(run.id, { state: 'stopped' })
      broadcastChanged(run.id)
    }
    return snapshot(run.id)
  })

  // Stopped first, so posts and linked-chat guidance no longer reach it while its loop unwinds.
  api.registerIpcHandler(BOARD_CHANNELS.delete, async (_event, runId: unknown) => {
    const run = existingRun(runId)
    store.setOutcome(run.id, { state: 'stopped' })
    await loops.abort(run.id)
    api.agentTools.declineAllFrom(`${BOARD_SOURCE_PREFIX}${run.id}`, 'The board was deleted.')
    store.deleteRun(run.id)
    broadcastChanged(run.id)
  })

  // A pin takes effect from the next turn. It starts and resumes nothing, so a stopped run takes it.
  api.registerIpcHandler(
    BOARD_CHANNELS.setPinned,
    (_event, runId: unknown, messageId: unknown, pinned: unknown) => {
      const run = existingRun(runId)
      if (run.projectId === null) throw new Error('Only a Project board can pin messages.')
      const wanted = flag(pinned, 'Pinned')
      store.setPinned(pinnableMessage(run, messageId).id, wanted)
      broadcastChanged(run.id)
      return snapshot(run.id)
    }
  )

  // Pausing takes effect from the next turn; a reply already being written is kept.
  api.registerIpcHandler(
    BOARD_CHANNELS.setAgentPaused,
    (_event, runId: unknown, agentId: unknown, paused: unknown) => {
      const run = existingRun(runId)
      const agent = run.agents.find((candidate) => candidate.id === agentId)
      if (!agent) throw new Error('That agent is not on this board.')
      store.setAgentPaused(run.id, agent.id, flag(paused, 'Paused'))
      broadcastChanged(run.id)
      return snapshot(run.id)
    }
  )
}
