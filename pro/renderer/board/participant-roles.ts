import type { BoardAgent } from '../../shared/board'
import { JOBS } from './jobs'

export type TaskFamily = 'planning' | 'research' | 'building' | 'review' | 'writing' | 'custom'

const PRESET_FAMILIES: Partial<Record<string, TaskFamily>> = {
  planner: 'planning',
  architect: 'planning',
  coordinator: 'planning',
  estimator: 'planning',
  analyst: 'research',
  researcher: 'research',
  'fact-checker': 'research',
  developer: 'building',
  debugger: 'building',
  designer: 'building',
  reviewer: 'review',
  tester: 'review',
  security: 'review',
  critic: 'review',
  'risk-manager': 'review',
  writer: 'writing',
  summarizer: 'writing',
  simplifier: 'writing',
  editor: 'writing',
  teacher: 'writing'
}

const TASK_LABELS: Record<TaskFamily, string> = {
  planning: 'Planning',
  research: 'Research',
  building: 'Building',
  review: 'Review',
  writing: 'Writing',
  custom: 'Custom task'
}

const CUSTOM_ROLES: readonly [RegExp, TaskFamily][] = [
  [/\b(?:review\w*|test\w*|audit\w*|security|risk)\b/i, 'review'],
  [/\b(?:analy[sz]\w*|research\w*|investigat\w*)\b/i, 'research'],
  [/\b(?:build\w*|develop\w*|design\w*|engineer\w*)\b/i, 'building'],
  [/\b(?:writ\w*|editor|teaching|summari[sz]\w*)\b/i, 'writing'],
  [/\b(?:plan\w*|coordinat\w*|estimat\w*)\b/i, 'planning']
]

export function participantRole(agent: BoardAgent): { family: TaskFamily; label: string } {
  const role = agent.role.trim()
  const presetName = agent.name.replace(/-\d+$/, '').toLowerCase()
  const preset = JOBS.find((job) => job.description === role)
  const namedPreset = JOBS.find((job) => job.title.toLowerCase() === presetName)
  const family =
    (preset && PRESET_FAMILIES[preset.id]) ??
    CUSTOM_ROLES.find(([pattern]) => pattern.test(role))?.[1] ??
    (namedPreset && PRESET_FAMILIES[namedPreset.id]) ??
    'custom'
  return { family, label: TASK_LABELS[family] }
}
