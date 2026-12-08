/** Settings > Tools > "Let tools run without asking": the moment it was switched on, in ms. */
export const TOOLS_AUTONOMOUS_SINCE_KEY = 'toolsAutonomousSince'

/** A stored value means "on" only when it is a real moment in time; anything else is off. */
export function isSwitchedOnTime(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}
