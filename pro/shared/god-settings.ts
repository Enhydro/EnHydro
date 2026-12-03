import { isGodPersonalityId, type GodPersonalityId } from './god-personalities'

export interface GodRoutine {
  id: string
  name: string
  prompt: string
  schedule: string
  enabled: boolean
  lastRunAt: number | null
  daily?: boolean
  lastScheduledDay?: string
  lastScheduledResult?: 'running' | 'completed' | 'no-local-model' | 'failed' | 'interrupted'
}

export interface GodSettings {
  name: string
  personality: GodPersonalityId
  personalityNotes: Partial<Record<GodPersonalityId, string>>
  useMemory: boolean
  wakeWord: string
  rules: string[]
  proactiveEnabled: boolean
  morningBriefTime: string
  meetingPrepMinutes: number
}

export const DEFAULT_GOD_SETTINGS: GodSettings = {
  name: 'Ares',
  personality: 'general',
  personalityNotes: {},
  useMemory: true,
  wakeWord: 'Ares',
  rules: [],
  proactiveEnabled: true,
  morningBriefTime: '08:30',
  meetingPrepMinutes: 10
}

export function resolveGodSettings(saved: Partial<GodSettings> = {}): GodSettings {
  return {
    ...DEFAULT_GOD_SETTINGS,
    ...saved,
    name:
      typeof saved.name === 'string' && saved.name.trim()
        ? saved.name.trim()
        : DEFAULT_GOD_SETTINGS.name,
    personality: isGodPersonalityId(saved.personality) ? saved.personality : 'general',
    personalityNotes: saved.personalityNotes ?? {},
    rules: Array.isArray(saved.rules) ? saved.rules.filter((rule) => typeof rule === 'string') : [],
    useMemory:
      typeof saved.useMemory === 'boolean' ? saved.useMemory : DEFAULT_GOD_SETTINGS.useMemory
  }
}
