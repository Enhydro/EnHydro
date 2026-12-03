export const AUTOMATION_TASK_KINDS = ['web_use', 'computer_use'] as const
export type AutomationTaskKind = (typeof AUTOMATION_TASK_KINDS)[number]

export const AUTOMATION_TASK_STATUSES = [
  'preparing',
  'running',
  'waiting_for_user',
  'paused',
  'verifying',
  'completed',
  'failed',
  'stopped'
] as const

export type AutomationTaskStatus = (typeof AUTOMATION_TASK_STATUSES)[number]

export const INPUT_OWNERS = ['none', 'agent', 'user'] as const
export type InputOwner = (typeof INPUT_OWNERS)[number]

export const HUMAN_REQUIRED_REASONS = [
  'authentication',
  'sensitive_input',
  'payment',
  'ambiguous_target',
  'recovery_exhausted',
  'other'
] as const

export type HumanRequiredReason = (typeof HUMAN_REQUIRED_REASONS)[number]

export interface HumanRequiredState {
  reason: HumanRequiredReason
  message: string
  requestedAt: number
}

/**
 * A platform adapter must include both values when it starts an input action.
 * Any ownership change increments `epoch`, which invalidates in-flight work.
 */
export interface InputLease {
  owner: InputOwner
  epoch: number
}

export interface AutomationTaskSnapshot {
  taskId: string
  kind: AutomationTaskKind
  status: AutomationTaskStatus
  revision: number
  inputLease: InputLease
  /** The current durable plan checkpoint. It survives pause and human handoff. */
  checkpointId?: string
  humanRequired?: HumanRequiredState
  /** The agent cannot act until the host supplies a new observation. */
  observationRequired: boolean
  failure?: string
  updatedAt: number
}

export type ComputerUseTaskSnapshot = AutomationTaskSnapshot & { kind: 'computer_use' }
export type WebUseTaskSnapshot = AutomationTaskSnapshot & { kind: 'web_use' }

export type AutomationTaskCommand =
  | { type: 'START' }
  | { type: 'OBSERVATION_READY'; leaseEpoch: number }
  | { type: 'SET_CHECKPOINT'; checkpointId: string }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | {
      type: 'REQUIRE_USER'
      reason: HumanRequiredReason
      message: string
    }
  | { type: 'TAKE_OVER' }
  | { type: 'CONTINUE' }
  | { type: 'BEGIN_VERIFICATION' }
  | { type: 'COMPLETE' }
  | { type: 'FAIL'; message: string }
  | { type: 'STOP' }

export type WebUseTaskCommand = AutomationTaskCommand

export interface AutomationTaskEvent {
  type: 'web_use_task_changed' | 'computer_use_task_changed'
  kind: AutomationTaskKind
  taskId: string
  revision: number
  command: AutomationTaskCommand['type']
  previousStatus: AutomationTaskStatus
  snapshot: AutomationTaskSnapshot
  at: number
}

export type ComputerUseTaskEvent = AutomationTaskEvent & {
  type: 'computer_use_task_changed'
  kind: 'computer_use'
  snapshot: ComputerUseTaskSnapshot
}

export type WebUseTaskEvent = AutomationTaskEvent & {
  type: 'web_use_task_changed'
  kind: 'web_use'
  snapshot: WebUseTaskSnapshot
}

export type AutomationTransitionResult =
  | {
      accepted: true
      snapshot: AutomationTaskSnapshot
      event: AutomationTaskEvent
    }
  | {
      accepted: false
      snapshot: AutomationTaskSnapshot
      reason: string
    }

export type ComputerUseTransitionResult =
  | {
      accepted: true
      snapshot: ComputerUseTaskSnapshot
      event: ComputerUseTaskEvent
    }
  | {
      accepted: false
      snapshot: ComputerUseTaskSnapshot
      reason: string
    }

export type WebUseTransitionResult =
  | {
      accepted: true
      snapshot: WebUseTaskSnapshot
      event: WebUseTaskEvent
    }
  | {
      accepted: false
      snapshot: WebUseTaskSnapshot
      reason: string
    }

export interface CreateAutomationTaskInput {
  taskId: string
  kind: AutomationTaskKind
  now: number
  checkpointId?: string
}

export type CreateComputerUseTaskInput = Omit<CreateAutomationTaskInput, 'kind'>
export type CreateWebUseTaskInput = Omit<CreateAutomationTaskInput, 'kind'>
