import {
  AUTOMATION_TASK_KINDS,
  AUTOMATION_TASK_STATUSES,
  INPUT_OWNERS,
  type AutomationTaskCommand,
  type AutomationTaskKind,
  type AutomationTaskStatus,
  type InputOwner
} from './contracts'

/**
 * Stable task states that a persistence or sync adapter can project.
 * Execution details such as preparing and verifying remain internal to the task owner.
 */
export const AUTOMATION_TASK_READ_STATUSES = [
  'running',
  'paused',
  'waiting',
  'reconnecting',
  'done',
  'failed',
  'stopped'
] as const
export type AutomationTaskReadStatus = (typeof AUTOMATION_TASK_READ_STATUSES)[number]

export const AUTOMATION_TASK_CONTROL_INTENTS = [
  'pause',
  'resume',
  'stop',
  'takeover'
] as const
export type AutomationTaskControlIntent = (typeof AUTOMATION_TASK_CONTROL_INTENTS)[number]

export interface AutomationTaskControlContext {
  status: AutomationTaskReadStatus
  inputOwner?: InputOwner
  allowTakeover?: boolean
}

export function parseAutomationTaskKind(value: unknown): AutomationTaskKind | undefined {
  return typeof value === 'string' && AUTOMATION_TASK_KINDS.includes(value as AutomationTaskKind)
    ? (value as AutomationTaskKind)
    : undefined
}

export function parseAutomationTaskStatus(value: unknown): AutomationTaskStatus | undefined {
  return typeof value === 'string' && AUTOMATION_TASK_STATUSES.includes(value as AutomationTaskStatus)
    ? (value as AutomationTaskStatus)
    : undefined
}

export function parseAutomationTaskReadStatus(
  value: unknown
): AutomationTaskReadStatus | undefined {
  return typeof value === 'string' &&
    AUTOMATION_TASK_READ_STATUSES.includes(value as AutomationTaskReadStatus)
    ? (value as AutomationTaskReadStatus)
    : undefined
}

export function parseInputOwner(value: unknown): InputOwner | undefined {
  return typeof value === 'string' && INPUT_OWNERS.includes(value as InputOwner)
    ? (value as InputOwner)
    : undefined
}

/** One-way projection from the execution state machine to its portable read model. */
export function automationTaskReadStatus(status: AutomationTaskStatus): AutomationTaskReadStatus {
  switch (status) {
    case 'preparing':
    case 'running':
    case 'verifying':
      return 'running'
    case 'waiting_for_user':
      return 'waiting'
    case 'paused':
      return 'paused'
    case 'completed':
      return 'done'
    case 'failed':
      return 'failed'
    case 'stopped':
      return 'stopped'
  }
}

export function isAutomationTaskTerminal(status: AutomationTaskReadStatus): boolean {
  return status === 'done' || status === 'failed' || status === 'stopped'
}

export function allowedAutomationTaskControls(
  context: AutomationTaskControlContext
): readonly AutomationTaskControlIntent[] {
  if (isAutomationTaskTerminal(context.status)) return []
  if (context.status === 'waiting' || context.status === 'paused') return ['resume', 'stop']
  if (context.status === 'running' || context.status === 'reconnecting') {
    return context.allowTakeover ? ['pause', 'stop', 'takeover'] : ['pause', 'stop']
  }
  return []
}

export function automationTaskControlLabel(
  intent: AutomationTaskControlIntent,
  context?: Pick<AutomationTaskControlContext, 'status' | 'inputOwner'>
): string {
  if (
    intent === 'resume' &&
    (context?.status === 'waiting' || context?.inputOwner === 'user')
  ) {
    return 'Continue'
  }
  switch (intent) {
    case 'pause': return 'Pause'
    case 'resume': return 'Resume'
    case 'stop': return 'Stop'
    case 'takeover': return 'Take Over'
  }
}

export function automationTaskStatusLabel(status: AutomationTaskReadStatus): string {
  switch (status) {
    case 'running': return 'Running'
    case 'paused': return 'Paused'
    case 'waiting': return 'Waiting for you'
    case 'reconnecting': return 'Reconnecting'
    case 'done': return 'Done'
    case 'failed': return 'Failed'
    case 'stopped': return 'Stopped'
  }
}

export function automationTaskKindLabel(kind: AutomationTaskKind): string {
  return kind === 'web_use' ? 'Web Use' : 'Computer Use'
}

export function automationTaskKindBadgeLabel(kind: AutomationTaskKind): string {
  return automationTaskKindLabel(kind).toUpperCase()
}

/** Convert a user intent into the only state-machine command that may own that change. */
export function automationCommandForControl(
  intent: AutomationTaskControlIntent,
  context: Pick<AutomationTaskControlContext, 'status' | 'inputOwner'>
): AutomationTaskCommand {
  switch (intent) {
    case 'pause': return { type: 'PAUSE' }
    case 'stop': return { type: 'STOP' }
    case 'takeover': return { type: 'TAKE_OVER' }
    case 'resume':
      return context.status === 'waiting' || context.inputOwner === 'user'
        ? { type: 'CONTINUE' }
        : { type: 'RESUME' }
  }
}
