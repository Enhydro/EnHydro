import crypto from 'node:crypto'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { HOOKS } from '@offgrid/core/main/bootstrap/hookRegistry'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'
import { isGodPersonalityId } from '../../shared/god-personalities'
import { startGodRoutineScheduler } from './god-routine-scheduler'
import {
  DEFAULT_GOD_SETTINGS,
  resolveGodSettings,
  type GodRoutine,
  type GodSettings
} from '../../shared/god-settings'

const GOD_SETTINGS_KEY = 'god:settings'
const GOD_ROUTINES_KEY = 'god:routines'

export function registerGodService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  const getSettings = (): GodSettings =>
    resolveGodSettings(getProKv<Partial<GodSettings> | null>(api, GOD_SETTINGS_KEY, {}) ?? {})
  const getRoutines = (): GodRoutine[] => getProKv<GodRoutine[]>(api, GOD_ROUTINES_KEY, [])
  const storeRoutines = (routines: GodRoutine[]): void => setProKv(api, GOD_ROUTINES_KEY, routines)

  api.registerIpcHandler('god:settings:get', () => getSettings())

  api.registerIpcHandler('god:settings:set', (_e, patch: Partial<GodSettings>) => {
    const next = getSettings()
    if (typeof patch?.name === 'string') next.name = patch.name.trim() || DEFAULT_GOD_SETTINGS.name
    if (isGodPersonalityId(patch?.personality)) next.personality = patch.personality
    if (typeof patch?.useMemory === 'boolean') next.useMemory = patch.useMemory
    if (Array.isArray(patch?.rules)) {
      next.rules = patch.rules.filter((rule) => typeof rule === 'string' && rule.trim())
    }
    if (typeof patch?.wakeWord === 'string') next.wakeWord = patch.wakeWord
    if (typeof patch?.proactiveEnabled === 'boolean') next.proactiveEnabled = patch.proactiveEnabled
    if (typeof patch?.morningBriefTime === 'string') next.morningBriefTime = patch.morningBriefTime
    if (Number.isFinite(patch?.meetingPrepMinutes) && patch.meetingPrepMinutes !== undefined) {
      next.meetingPrepMinutes = patch.meetingPrepMinutes
    }
    setProKv(api, GOD_SETTINGS_KEY, next)
    return next
  })

  api.registerIpcHandler(
    'god:settings:customize',
    (_e, id: unknown, input: { name?: unknown; notes?: unknown }) => {
      if (
        !isGodPersonalityId(id) ||
        typeof input?.notes !== 'string' ||
        typeof input.name !== 'string'
      ) {
        throw new Error('Invalid personality notes.')
      }
      const next = getSettings()
      next.name = input.name.trim().slice(0, 60) || DEFAULT_GOD_SETTINGS.name
      next.personalityNotes = { ...next.personalityNotes, [id]: input.notes.trim().slice(0, 1600) }
      setProKv(api, GOD_SETTINGS_KEY, next)
      return next
    }
  )

  api.registerIpcHandler('god:routines:list', () => getRoutines())

  api.registerIpcHandler(
    'god:routines:add',
    (_e, input: { name?: string; prompt?: string; schedule?: string; daily?: boolean }) => {
      const name = String(input?.name ?? '').trim()
      const prompt = String(input?.prompt ?? '').trim()
      if (!name || name.length > 100 || !prompt || prompt.length > 8000) return null
      const schedule = String(input?.schedule ?? '08:30').trim()
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(schedule)) return null
      const routine: GodRoutine = {
        id: crypto.randomUUID(),
        name,
        prompt,
        schedule,
        enabled: true,
        daily: input.daily === true,
        lastRunAt: null
      }
      const next = [...getRoutines(), routine]
      storeRoutines(next)
      return routine
    }
  )

  api.registerIpcHandler(
    'god:routines:set-schedule',
    (_e, input: { id?: string; daily?: boolean; schedule?: string }) => {
      const current = getRoutines()
      const routine = current.find(({ id }) => id === input?.id)
      if (
        !routine ||
        typeof input.daily !== 'boolean' ||
        typeof input.schedule !== 'string' ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.schedule)
      )
        return null
      const next = { ...routine, daily: input.daily, schedule: input.schedule }
      storeRoutines(current.map((item) => (item.id === next.id ? next : item)))
      return next
    }
  )

  api.registerIpcHandler('god:routines:remove', (_e, id: unknown) => {
    const target = String(id ?? '')
    const next = getRoutines().filter((r) => r.id !== target)
    storeRoutines(next)
    return true
  })

  api.registerIpcHandler('god:routines:run', (_e, id: unknown) => {
    const target = String(id ?? '')
    const routines = getRoutines()
    const found = routines.find((r) => r.id === target)
    if (!found) return { ok: false, error: 'Routine not found.' }
    const now = Date.now()
    const next = routines.map((r) => (r.id === target ? { ...r, lastRunAt: now } : r))
    storeRoutines(next)
    return { ok: true, routine: { ...found, lastRunAt: now } }
  })

  api.registerHook(HOOKS.extensionChatRequest, async (request: unknown) => {
    if (!request || typeof request !== 'object') return { ok: false, error: 'Invalid chat request' }
    return { ok: true, handled: true }
  })

  startGodRoutineScheduler(api, getSettings, getRoutines, storeRoutines)
}
