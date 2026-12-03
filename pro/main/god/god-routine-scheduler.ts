import { randomUUID } from 'node:crypto'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { addRagMessage, createRagConversation } from '@offgrid/core/main/database'
import { CHAT_JOB, modalityQueue } from '@offgrid/core/main/modality-queue/queue'
import { notifyRagConversationChanged } from '@offgrid/core/main/rag-conversation-events'
import { GOD_PERSONALITIES } from '../../shared/god-personalities'
import type { GodRoutine, GodSettings } from '../../shared/god-settings'

export function scheduledRoutineDay(routine: GodRoutine, now: Date): string | null {
  if (!routine.daily || !routine.enabled || routine.lastScheduledResult === 'running') return null
  const pad = (value: number): string => String(value).padStart(2, '0')
  const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const minute = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  return minute === routine.schedule && day !== routine.lastScheduledDay ? day : null
}

export function startGodRoutineScheduler(
  api: ProMainApi,
  getSettings: () => GodSettings,
  getRoutines: () => GodRoutine[],
  storeRoutines: (routines: GodRoutine[]) => void
): void {
  const pending = new Set<Promise<void>>()
  function updateRoutine(id: string, patch: Partial<GodRoutine>): void {
    const current = getRoutines()
    if (current.some((routine) => routine.id === id)) {
      storeRoutines(
        current.map((routine) => (routine.id === id ? { ...routine, ...patch } : routine))
      )
    }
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
                  'Answer the scheduled prompt in text. Do not claim to have accessed other data or taken actions.'
                ]
                  .filter(Boolean)
                  .join('\n')
              },
              { role: 'user', content: routine.prompt }
            ],
            90000,
            1200,
            { disableThinking: true, signal: api.runtimeSignal }
          )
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
