import { randomUUID } from 'node:crypto'
import { BrowserWindow, Notification } from 'electron'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { addRagMessage, createRagConversation } from '@offgrid/core/main/database'
import { CHAT_JOB, modalityQueue } from '@offgrid/core/main/modality-queue/queue'
import { notifyRagConversationChanged } from '@offgrid/core/main/rag-conversation-events'
import { getProKv, setProKv } from '../crm/schema'
import { formatTodayPromptNote, getTodaySummary } from '../crm/today-context'
import { GOD_PERSONALITIES } from '../../shared/god-personalities'
import type { GodRoutine, GodSettings } from '../../shared/god-settings'

const CLOCK_STATE_KEY = 'god:clock:state'
const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/

interface GodClockState {
  lastMorningBriefDay?: string
  preppedMeetingKeys?: string[]
}

export interface ClockCalendarEvent {
  id: string
  title: string
  start_ts: number
  end_ts: number
  location: string | null
  notes: string | null
}

function localDayString(now: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function localMinuteString(now: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`
}

export function scheduledRoutineDay(routine: GodRoutine, now: Date): string | null {
  if (!routine.daily || !routine.enabled || routine.lastScheduledResult === 'running') return null
  if (!HHMM_RE.test(routine.schedule)) return null
  const day = localDayString(now)
  const minute = localMinuteString(now)
  return minute >= routine.schedule && day !== routine.lastScheduledDay ? day : null
}

export function shouldRunMorningBrief(
  settings: Pick<GodSettings, 'proactiveEnabled' | 'morningBriefTime'>,
  lastBriefDay: string | undefined,
  now: Date
): string | null {
  if (!settings.proactiveEnabled || !HHMM_RE.test(settings.morningBriefTime)) return null
  const day = localDayString(now)
  const minute = localMinuteString(now)
  return minute >= settings.morningBriefTime && day !== lastBriefDay ? day : null
}

export function findDueMeetingPrep(
  events: ClockCalendarEvent[],
  preppedKeys: string[],
  prepMinutes: number,
  nowMs: number
): ClockCalendarEvent | null {
  if (!Number.isFinite(prepMinutes) || prepMinutes <= 0) return null
  const nowSec = Math.floor(nowMs / 1000)
  const windowEnd = nowSec + Math.round(prepMinutes) * 60
  const seen = new Set(preppedKeys)
  for (const event of events) {
    if (event.start_ts <= nowSec || event.start_ts > windowEnd) continue
    const key = `${event.id}:${event.start_ts}`
    if (!seen.has(key)) return event
  }
  return null
}

function notifyGodConversation(title: string, body: string, conversationId: string): void {
  try {
    if (typeof Notification.isSupported !== 'function' || !Notification.isSupported()) return
    const preview = body.replace(/\s+/g, ' ').trim().slice(0, 140)
    const notification = new Notification({
      title,
      body: preview || 'Open God Mode to read.'
    })
    notification.on('click', () => {
      const win = BrowserWindow.getAllWindows()[0]
      if (!win || win.isDestroyed()) return
      if (win.isMinimized()) win.restore()
      win.show()
      win.focus()
      win.webContents.send('god:open-conversation', conversationId)
    })
    notification.show()
  } catch {
    // Headless or test environments may not provide Electron Notification/BrowserWindow.
  }
}

export function startGodRoutineScheduler(
  api: ProMainApi,
  getSettings: () => GodSettings,
  getRoutines: () => GodRoutine[],
  storeRoutines: (routines: GodRoutine[]) => void
): void {
  const pending = new Set<Promise<void>>()
  let morningBriefRunning = false
  const preppedInFlight = new Set<string>()
  const retryAfter = new Map<string, number>()
  const RETRY_BACKOFF_MS = 15 * 60_000

  const getClockState = (): GodClockState =>
    getProKv<GodClockState>(api, CLOCK_STATE_KEY, {})
  const saveClockState = (state: GodClockState): void => {
    setProKv(api, CLOCK_STATE_KEY, {
      ...state,
      preppedMeetingKeys: (state.preppedMeetingKeys ?? []).slice(-50)
    })
  }

  function updateRoutine(id: string, patch: Partial<GodRoutine>): void {
    const current = getRoutines()
    if (current.some((routine) => routine.id === id)) {
      storeRoutines(
        current.map((routine) => (routine.id === id ? { ...routine, ...patch } : routine))
      )
    }
  }

  async function generateClockReply(prompt: string, extraContext?: string): Promise<string | null> {
    if (api.runtimeSignal.aborted) return null
    if (api.llm.usesRemoteTextModel() || !api.llm.hasTextModel()) return null
    const settings = getSettings()
    const personality = GOD_PERSONALITIES[settings.personality]
    return api.llm.chatMessages(
      [
        {
          role: 'system',
          content: [
            `You are ${settings.name}, using the ${personality.label} personality.`,
            personality.guidance,
            settings.personalityNotes[settings.personality],
            ...settings.rules,
            formatTodayPromptNote(getTodaySummary(api)),
            extraContext,
            'Answer the scheduled prompt in text. Do not claim to have accessed other data or taken actions.'
          ]
            .filter(Boolean)
            .join('\n')
        },
        { role: 'user', content: prompt }
      ],
      90000,
      1200,
      { disableThinking: true, signal: api.runtimeSignal }
    )
  }

  async function runRoutine(routine: GodRoutine): Promise<void> {
    try {
      const answer = await modalityQueue.run(
        { ...CHAT_JOB, label: 'God Mode routine' },
        async () => {
          const current = getRoutines().find(({ id }) => id === routine.id)
          if (!current?.daily || !current.enabled || api.runtimeSignal.aborted) return null
          if (api.llm.usesRemoteTextModel() || !api.llm.hasTextModel()) {
            updateRoutine(routine.id, { lastScheduledResult: 'no-local-model' })
            return null
          }
          return generateClockReply(routine.prompt)
        }
      )
      if (answer === null) return
      if (!answer.trim()) throw new Error('Empty routine reply')
      const current = getRoutines().find(({ id }) => id === routine.id)
      if (!current?.daily || !current.enabled || api.runtimeSignal.aborted) return
      const conversationId = randomUUID()
      api.getDB().transaction(() => {
        createRagConversation(conversationId, routine.name, null, 'god')
        addRagMessage(conversationId, 'user', routine.prompt)
        addRagMessage(conversationId, 'assistant', answer.trim())
        updateRoutine(routine.id, { lastRunAt: Date.now(), lastScheduledResult: 'completed' })
      })()
      notifyRagConversationChanged({ conversationId })
      notifyGodConversation(routine.name, answer, conversationId)
    } catch {
      updateRoutine(routine.id, {
        lastScheduledResult: api.runtimeSignal.aborted ? 'interrupted' : 'failed'
      })
    } finally {
      if (getRoutines().find(({ id }) => id === routine.id)?.lastScheduledResult === 'running') {
        updateRoutine(routine.id, { lastScheduledResult: 'interrupted' })
      }
    }
  }

  async function runMorningBrief(day: string): Promise<void> {
    if (api.llm.usesRemoteTextModel() || !api.llm.hasTextModel()) {
      retryAfter.set('brief', Date.now() + RETRY_BACKOFF_MS)
      return
    }
    morningBriefRunning = true
    const prompt =
      'Give a concise, grounded morning brief for today using my calendar events and open todos. Do not invent anything that is not in the data.'
    try {
      const answer = await modalityQueue.run(
        { ...CHAT_JOB, label: 'God Mode morning brief' },
        () => generateClockReply(prompt)
      )
      if (answer === null || !answer.trim() || api.runtimeSignal.aborted) {
        retryAfter.set('brief', Date.now() + RETRY_BACKOFF_MS)
        return
      }
      const conversationId = randomUUID()
      api.getDB().transaction(() => {
        createRagConversation(conversationId, 'Morning Brief', null, 'god')
        addRagMessage(conversationId, 'user', prompt)
        addRagMessage(conversationId, 'assistant', answer.trim())
      })()
      const state = getClockState()
      saveClockState({ ...state, lastMorningBriefDay: day })
      notifyRagConversationChanged({ conversationId })
      notifyGodConversation('Morning Brief', answer, conversationId)
    } catch {
      retryAfter.set('brief', Date.now() + RETRY_BACKOFF_MS)
      // Leave lastMorningBriefDay unset so a transient failure can retry or wait for manual run.
    } finally {
      morningBriefRunning = false
    }
  }

  async function runMeetingPrep(event: ClockCalendarEvent): Promise<void> {
    const key = `${event.id}:${event.start_ts}`
    if (api.llm.usesRemoteTextModel() || !api.llm.hasTextModel()) {
      retryAfter.set(key, Date.now() + RETRY_BACKOFF_MS)
      return
    }
    preppedInFlight.add(key)
    const startTime = new Date(event.start_ts * 1000).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    })
    const prompt = `Prepare me briefly for "${event.title}" starting at ${startTime}.`
    const details = [
      `Upcoming meeting: ${event.title} at ${startTime}`,
      event.location ? `Location: ${event.location}` : null,
      event.notes ? `Notes: ${event.notes}` : null
    ]
      .filter(Boolean)
      .join('\n')
    try {
      const answer = await modalityQueue.run(
        { ...CHAT_JOB, label: 'God Mode meeting prep' },
        () => generateClockReply(prompt, details)
      )
      if (answer === null || !answer.trim() || api.runtimeSignal.aborted) {
        retryAfter.set(key, Date.now() + RETRY_BACKOFF_MS)
        return
      }
      const conversationId = randomUUID()
      const title = `Prep: ${event.title}`.slice(0, 80)
      api.getDB().transaction(() => {
        createRagConversation(conversationId, title, null, 'god')
        addRagMessage(conversationId, 'user', prompt)
        addRagMessage(conversationId, 'assistant', answer.trim())
      })()
      const state = getClockState()
      const prevKeys = state.preppedMeetingKeys ?? []
      if (!prevKeys.includes(key)) {
        saveClockState({ ...state, preppedMeetingKeys: [...prevKeys, key] })
      }
      notifyRagConversationChanged({ conversationId })
      notifyGodConversation(title, answer, conversationId)
    } catch {
      retryAfter.set(key, Date.now() + RETRY_BACKOFF_MS)
      // Do not mark prepped on error.
    } finally {
      preppedInFlight.delete(key)
    }
  }

  const previous = getRoutines()
  if (previous.some((routine) => routine.lastScheduledResult === 'running')) {
    storeRoutines(
      previous.map((routine) =>
        routine.lastScheduledResult === 'running'
          ? { ...routine, lastScheduledResult: 'interrupted' }
          : routine
      )
    )
  }

  const tick = (): void => {
    if (api.runtimeSignal.aborted) return
    const now = new Date()
    const nowMs = now.getTime()
    for (const [key, expiry] of retryAfter) {
      if (expiry <= nowMs) retryAfter.delete(key)
    }
    const settings = getSettings()
    const clockState = getClockState()

    const briefDay =
      morningBriefRunning || (retryAfter.get('brief') ?? 0) > now.getTime()
        ? null
        : shouldRunMorningBrief(settings, clockState.lastMorningBriefDay, now)
    if (briefDay) {
      const run = runMorningBrief(briefDay)
      pending.add(run)
      void run.finally(() => pending.delete(run)).catch(() => {})
    }

    if (settings.proactiveEnabled && settings.meetingPrepMinutes > 0) {
      const nowSec = Math.floor(now.getTime() / 1000)
      const windowEnd = nowSec + Math.round(settings.meetingPrepMinutes) * 60
      try {
        const events = api
          .getDB()
          .prepare(
            'SELECT id, title, start_ts, end_ts, location, notes FROM calendar_events WHERE start_ts > ? AND start_ts <= ? ORDER BY start_ts ASC LIMIT 5'
          )
          .all(nowSec, windowEnd) as ClockCalendarEvent[]
        const nowMs = now.getTime()
        const backedOffKeys = [...retryAfter.entries()]
          .filter(([k, until]) => k !== 'brief' && until > nowMs)
          .map(([k]) => k)
        const dueEvent = findDueMeetingPrep(
          events,
          [...(clockState.preppedMeetingKeys ?? []), ...preppedInFlight, ...backedOffKeys],
          settings.meetingPrepMinutes,
          nowMs
        )
        if (dueEvent) {
          const run = runMeetingPrep(dueEvent)
          pending.add(run)
          void run.finally(() => pending.delete(run)).catch(() => {})
        }
      } catch {
        // calendar_events may not exist in minimal unit-test mocks.
      }
    }

    for (const routine of getRoutines()) {
      const day = scheduledRoutineDay(routine, now)
      if (!day) continue
      updateRoutine(routine.id, { lastScheduledDay: day, lastScheduledResult: 'running' })
      const run = runRoutine(routine)
      pending.add(run)
      void run.finally(() => pending.delete(run)).catch(() => {})
    }
  }

  const timer = setInterval(tick, 10000)
  timer.unref()
  api.registerShutdownOwner('god-routines', async () => {
    clearInterval(timer)
    await Promise.allSettled(pending)
  })
  tick()
}
