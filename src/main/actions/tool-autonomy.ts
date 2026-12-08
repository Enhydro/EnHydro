/**
 * "Let tools run without asking" (Settings > Tools). With it on, what God and Boards propose runs
 * without waiting for approval. Everything else keeps asking.
 *
 * A paired browser's actions also arrive as `source: 'routine'`, so the rule names who may run
 * unasked (a `board:` run, or a God conversation) rather than excluding anyone.
 *
 * The setting stores the moment it was switched on, not a boolean: an action parked before that
 * moment is offered to the gate again after a restart, and it must stay waiting.
 */
import { getRagConversation, getSetting } from '../database'
import { TOOLS_AUTONOMOUS_SINCE_KEY, isSwitchedOnTime } from '../../shared/tool-autonomy-setting'

export { TOOLS_AUTONOMOUS_SINCE_KEY }

const BOARD_SOURCE_PREFIX = 'board:'

export interface AutonomyCandidate {
  source: string
  sourceRef?: string
  createdAt: number
}

export interface ToolAutonomyDeps {
  /** When the switch was turned on, in ms; 0 when it is off. */
  autonomousSince(): number
  isGodConversation(id: string): boolean
}

function isBoardRun(sourceRef: string): boolean {
  return sourceRef.startsWith(BOARD_SOURCE_PREFIX) && sourceRef.length > BOARD_SOURCE_PREFIX.length
}

/** True only when the action may run without asking. Any doubt, including a failed read, is false. */
export function runsWithoutAsking(action: AutonomyCandidate, deps: ToolAutonomyDeps): boolean {
  if (action.source !== 'routine') return false
  const sourceRef = action.sourceRef?.trim()
  if (!sourceRef) return false
  try {
    const since = deps.autonomousSince()
    if (!isSwitchedOnTime(since)) return false
    if (!Number.isFinite(action.createdAt) || action.createdAt < since) return false
    return isBoardRun(sourceRef) || deps.isGodConversation(sourceRef)
  } catch (error) {
    console.warn('[tool-autonomy] could not read the setting; asking instead', error)
    return false
  }
}

export const productionToolAutonomy: ToolAutonomyDeps = {
  autonomousSince: () => {
    const since = getSetting<unknown>(TOOLS_AUTONOMOUS_SINCE_KEY, 0)
    return isSwitchedOnTime(since) ? since : 0
  },
  isGodConversation: (id) => getRagConversation(id)?.surface === 'god'
}

/** The rule against the stored setting and conversations. */
export function runsWithoutAskingNow(action: AutonomyCandidate): boolean {
  return runsWithoutAsking(action, productionToolAutonomy)
}
