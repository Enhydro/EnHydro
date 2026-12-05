import { availableDesktopApi } from '../../available-desktop-api'
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  closeTaskWorkspace,
  onOpenTaskSidePanel,
  registerDockedTaskSurface,
  showTaskWorkspace,
  useTaskWorkspaceOpen
} from '@offgrid/core/renderer/src/lib/task-side-panel'
import {
  getTaskSessionState,
  subscribeTaskSessions,
  taskSessionsForJourney,
  useTaskSessions,
  type TaskSession,
  type TaskSessionStatus
} from '@offgrid/core/renderer/src/lib/task-session-store'
import { TaskControls } from './tasks/TaskControls'
import { TaskGuideComposer } from './tasks/TaskGuideComposer'
import { TaskHistoryList } from './tasks/TaskHistoryList'

interface BrowserSessionItem {
  sessionId: string
  historyId?: string
  kind: 'manual' | 'task'
  journeyId?: string
  taskId?: string
  status: string
  url: string
  title: string
  canGoBack: boolean
  canGoForward: boolean
  isLoading: boolean
}

interface BrowserSessionsSnapshot {
  activeSessionId: string | null
  sessions: BrowserSessionItem[]
}

export interface WatchedBrowserPaneProps {
  standalone?: boolean
  /** The page's title line. When given, the panel's buttons go there and it has no header row. */
  headerActions?: HTMLElement | null
  mainWorkspaceCollapsed?: boolean
  onToggleMainWorkspace?: () => void
  onDetailModeChange?: (detailOpen: boolean) => void
  routeActive?: boolean
  conversationId?: string | null
  sessionId?: string
  className?: string
}

const TERMINAL_STATUSES = new Set<TaskSessionStatus>(['done', 'failed', 'stopped'])
const LIVE_STATUSES = new Set<TaskSessionStatus>(['running', 'paused', 'waiting', 'reconnecting'])

export function WatchedBrowserPane({
  standalone = false,
  headerActions,
  mainWorkspaceCollapsed = false,
  onToggleMainWorkspace,
  onDetailModeChange,
  routeActive = true,
  conversationId = null,
  sessionId,
  className = ''
}: WatchedBrowserPaneProps): React.JSX.Element | null {
  const { tasks } = useTaskSessions()
  const workspaceOpen = useTaskWorkspaceOpen()
  const visible = (standalone || workspaceOpen) && routeActive

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [sessionsSnapshot, setSessionsSnapshot] = useState<BrowserSessionsSnapshot>({
    activeSessionId: null,
    sessions: []
  })
  const [manualHistory, setManualHistory] = useState<
    Array<{ historyId: string; title: string; url: string; updatedAt: number }>
  >([])

  // Latest values for effects that must not resubscribe when these change. Written before the
  // passive effects below run.
  const onDetailModeChangeRef = useRef(onDetailModeChange)
  const selectedTaskIdRef = useRef(selectedTaskId)
  useLayoutEffect(() => {
    onDetailModeChangeRef.current = onDetailModeChange
    selectedTaskIdRef.current = selectedTaskId
  })

  const prevStatusByTaskIdRef = useRef<Map<string, TaskSessionStatus>>(new Map())
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const claimedRegionRef = useRef(false)

  // Always subscribe to browser sessions while mounted so live Web Use attempts can reveal the pane.
  useEffect(() => {
    const browserApi = availableDesktopApi().browser
    let alive = true

    const applySnapshot = (snapshot: unknown): void => {
      if (!alive || !snapshot || typeof snapshot !== 'object') return
      const next = snapshot as Partial<BrowserSessionsSnapshot>
      setSessionsSnapshot({
        activeSessionId: typeof next.activeSessionId === 'string' ? next.activeSessionId : null,
        sessions: Array.isArray(next.sessions) ? next.sessions : []
      })
    }

    if (typeof browserApi?.getSessions === 'function') {
      void browserApi
        .getSessions()
        .then(applySnapshot)
        .catch(() => {})
    }
    if (typeof browserApi?.listManualHistory === 'function') {
      void browserApi
        .listManualHistory()
        .then((items) => {
          if (alive && Array.isArray(items)) setManualHistory(items)
        })
        .catch(() => {})
    }

    const offSessions =
      typeof browserApi?.onSessionsState === 'function'
        ? browserApi.onSessionsState((snapshot) => applySnapshot(snapshot))
        : undefined

    return () => {
      alive = false
      offSessions?.()
    }
  }, [])

  // Listen for imperative open requests (e.g. clicking a task row or floating task card).
  useEffect(() => {
    return onOpenTaskSidePanel((request) => {
      if (request.taskId) {
        setSelectedTaskId(request.taskId)
        if (request.detail !== false) {
          onDetailModeChangeRef.current?.(true)
        }
      }
    })
  }, [])

  // Report docked surface presence while visible on screen.
  useEffect(() => {
    if (!visible) return
    return registerDockedTaskSurface()
  }, [visible])

  // Track each local Web Use / live task attempt so every new running attempt gets one detail reveal.
  useEffect(() => {
    let active = true
    const syncSelection = (): void => {
      if (!active) return
      const { tasks } = getTaskSessionState()
      const prevMap = prevStatusByTaskIdRef.current
      const scopedTasks = standalone ? tasks : taskSessionsForJourney(tasks, conversationId)
      const candidateList = scopedTasks.length > 0 ? scopedTasks : tasks

      let newlyRunningTask: TaskSession | null = null
      let finishedSelectedTask = false

      for (const task of candidateList) {
        const prevStatus = prevMap.get(task.taskId)
        const isLocal = !task.executionDeviceId
        if (isLocal && task.status === 'running' && prevStatus !== 'running') {
          if (!newlyRunningTask || task.updatedAt > newlyRunningTask.updatedAt) {
            newlyRunningTask = task
          }
        }
        if (
          selectedTaskIdRef.current === task.taskId &&
          prevStatus &&
          LIVE_STATUSES.has(prevStatus) &&
          TERMINAL_STATUSES.has(task.status)
        ) {
          finishedSelectedTask = true
        }
      }

      for (const task of tasks) {
        prevMap.set(task.taskId, task.status)
      }

      if (newlyRunningTask) {
        if (!standalone) showTaskWorkspace()
        selectedTaskIdRef.current = newlyRunningTask.taskId
        setSelectedTaskId(newlyRunningTask.taskId)
        onDetailModeChangeRef.current?.(true)
      } else if (finishedSelectedTask) {
        onDetailModeChangeRef.current?.(false)
      }
    }

    const unsubscribe = subscribeTaskSessions(syncSelection)
    queueMicrotask(syncSelection)
    return () => {
      active = false
      unsubscribe()
    }
  }, [conversationId, standalone])

  const visibleTasks = useMemo(
    () => (standalone ? tasks : taskSessionsForJourney(tasks, conversationId)),
    [conversationId, standalone, tasks]
  )

  const selectedTask = useMemo(
    () => (selectedTaskId ? (tasks.find((item) => item.taskId === selectedTaskId) ?? null) : null),
    [selectedTaskId, tasks]
  )

  const activeSession = useMemo(() => {
    if (sessionId) {
      return sessionsSnapshot.sessions.find((s) => s.sessionId === sessionId) ?? null
    }
    if (selectedTask) {
      return (
        sessionsSnapshot.sessions.find((s) => s.taskId === selectedTask.taskId) ??
        sessionsSnapshot.sessions.find((s) => s.sessionId === sessionsSnapshot.activeSessionId) ??
        null
      )
    }
    if (sessionsSnapshot.activeSessionId) {
      return (
        sessionsSnapshot.sessions.find((s) => s.sessionId === sessionsSnapshot.activeSessionId) ??
        null
      )
    }
    return null
  }, [selectedTask, sessionId, sessionsSnapshot])

  const hasLiveBrowserSession = Boolean(
    visible &&
    activeSession &&
    (selectedTask ? selectedTask.kind === 'web_use' : true) &&
    activeSession.status !== 'stopped'
  )

  // Claim and release the native browser region only when a live browser session is painting.
  useEffect(() => {
    const browserApi = availableDesktopApi().browser
    const setRegion = browserApi?.setRegion
    if (typeof setRegion !== 'function') return

    const release = (): void => {
      if (!claimedRegionRef.current) return
      claimedRegionRef.current = false
      setRegion('docked', null)
    }

    const viewport = viewportRef.current
    if (!hasLiveBrowserSession || !viewport) {
      release()
      return
    }

    const syncRect = (): void => {
      const el = viewportRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      claimedRegionRef.current = true
      setRegion('docked', {
        x: Math.round(rect.left),
        y: Math.round(rect.top),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      })
    }

    syncRect()
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => syncRect()) : null
    observer?.observe(viewport)
    window.addEventListener('resize', syncRect)

    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', syncRect)
      release()
    }
  }, [hasLiveBrowserSession, activeSession?.sessionId])

  const handleBackToHistory = useCallback((): void => {
    setSelectedTaskId(null)
    onDetailModeChangeRef.current?.(false)
  }, [])

  const handleHidePane = useCallback((): void => {
    onDetailModeChangeRef.current?.(false)
    closeTaskWorkspace()
  }, [])

  const handleOpenTask = useCallback((task: TaskSession): void => {
    setSelectedTaskId(task.taskId)
    if (LIVE_STATUSES.has(task.status)) {
      onDetailModeChangeRef.current?.(true)
    }
  }, [])

  if (!visible) return null

  // The Tasks page already carries the title; its title line is null until it has mounted.
  const inPageTitle = headerActions !== undefined
  const backButton = selectedTask ? (
    <button
      type="button"
      onClick={handleBackToHistory}
      aria-label="Back to Task History"
      className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1 text-xs text-neutral-300 hover:border-neutral-700 hover:text-white"
    >
      Back to Task History
    </button>
  ) : null

  return (
    <div
      data-testid="task-side-panel"
      data-slot="watched-browser-pane"
      className={`flex h-full min-h-0 w-full flex-col bg-neutral-950 text-neutral-100 ${className}`.trim()}
    >
      {inPageTitle ? (
        headerActions && createPortal(backButton, headerActions)
      ) : (
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-800 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            {backButton ?? <h2 className="truncate text-sm font-medium text-neutral-100">Tasks</h2>}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {!standalone && onToggleMainWorkspace ? (
              <button
                type="button"
                onClick={onToggleMainWorkspace}
                aria-label={mainWorkspaceCollapsed ? 'Expand Chat' : 'Collapse Chat'}
                className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1 text-xs text-neutral-300 hover:border-neutral-700 hover:text-white"
              >
                {mainWorkspaceCollapsed ? 'Expand Chat' : 'Collapse Chat'}
              </button>
            ) : null}
            {!standalone ? (
              <button
                type="button"
                onClick={handleHidePane}
                aria-label="Hide task pane"
                className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1 text-xs text-neutral-300 hover:border-neutral-700 hover:text-white"
              >
                Hide task pane
              </button>
            ) : null}
          </div>
        </header>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3">
        {selectedTask ? (
          <div
            data-testid={`task-details-${selectedTask.taskId}`}
            className="flex min-h-0 flex-1 flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-900/50 p-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-neutral-100">
                  {selectedTask.title}
                </div>
                <div className="mt-0.5 text-xs text-neutral-400">
                  {selectedTask.kind === 'web_use' ? 'Web Use' : 'Computer Use'} ·{' '}
                  {selectedTask.status}
                </div>
              </div>
              {activeSession ? (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={!activeSession.canGoBack}
                    onClick={() =>
                      void availableDesktopApi().browser?.control?.('back', activeSession.sessionId)
                    }
                    className="rounded border border-neutral-800 px-1.5 py-0.5 text-[11px] text-neutral-300 disabled:opacity-40"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!activeSession.canGoForward}
                    onClick={() =>
                      void availableDesktopApi().browser?.control?.(
                        'forward',
                        activeSession.sessionId
                      )
                    }
                    className="rounded border border-neutral-800 px-1.5 py-0.5 text-[11px] text-neutral-300 disabled:opacity-40"
                  >
                    Forward
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void availableDesktopApi().browser?.control?.(
                        'reload',
                        activeSession.sessionId
                      )
                    }
                    className="rounded border border-neutral-800 px-1.5 py-0.5 text-[11px] text-neutral-300"
                  >
                    Reload
                  </button>
                </div>
              ) : null}
            </div>

            <TaskControls task={selectedTask} />
            {LIVE_STATUSES.has(selectedTask.status) ? (
              <TaskGuideComposer key={selectedTask.taskId} taskId={selectedTask.taskId} />
            ) : null}

            {activeSession ? (
              <div className="flex flex-col gap-2">
                <div className="truncate rounded-md border border-neutral-800 bg-neutral-900/70 px-2.5 py-1.5 font-mono text-xs text-neutral-300">
                  {activeSession.url || activeSession.title || 'Browser session'}
                </div>
                <div
                  ref={viewportRef}
                  data-testid="watched-browser-viewport"
                  className="min-h-[220px] flex-1 rounded-lg border border-neutral-800 bg-neutral-950/90"
                />
              </div>
            ) : null}

            {selectedTask.summary ? (
              <div className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3 text-xs text-neutral-300">
                {selectedTask.summary}
              </div>
            ) : null}

            {selectedTask.steps.length > 0 ? (
              <ol className="space-y-1.5 rounded-lg border border-neutral-800 bg-neutral-900/30 p-3 text-xs text-neutral-300">
                {selectedTask.steps.map((step, index) => (
                  <li key={`${selectedTask.taskId}-step-${index}`} className="flex gap-2">
                    <span className="shrink-0 text-neutral-500">{index + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {visibleTasks.length === 0 ? (
              <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-6 text-center text-xs text-neutral-500">
                No active or recent tasks yet.
              </div>
            ) : (
              <TaskHistoryList
                tasks={visibleTasks}
                expandedTaskId={null}
                onOpenDetails={handleOpenTask}
                onCloseDetails={handleBackToHistory}
                onRetryStarted={setSelectedTaskId}
              />
            )}

            {manualHistory.length > 0 ? (
              <div className="space-y-1.5 border-t border-neutral-800 pt-3">
                <div className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                  Recent browser sessions
                </div>
                <ul className="space-y-1">
                  {manualHistory.slice(0, 5).map((item) => (
                    <li key={item.historyId}>
                      <button
                        type="button"
                        onClick={() =>
                          void availableDesktopApi().browser?.reopenManual?.(item.historyId)
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-md border border-neutral-800/80 bg-neutral-900/30 px-2.5 py-1.5 text-left text-xs text-neutral-300 hover:border-neutral-700 hover:text-white"
                      >
                        <span className="truncate">{item.title || item.url}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}
