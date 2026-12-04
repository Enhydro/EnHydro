import type {
  AutomationTaskCommand,
  AutomationTaskEvent,
  AutomationTaskSnapshot,
  AutomationTransitionResult,
  ComputerUseTaskSnapshot,
  ComputerUseTransitionResult,
  CreateAutomationTaskInput,
  CreateComputerUseTaskInput,
  CreateWebUseTaskInput,
  InputOwner,
  WebUseTaskSnapshot,
  WebUseTransitionResult
} from './contracts'

const TERMINAL_STATUSES = new Set<AutomationTaskSnapshot['status']>([
  'completed',
  'failed',
  'stopped'
])

export function createAutomationTask(input: CreateAutomationTaskInput): AutomationTaskSnapshot {
  const taskId = input.taskId.trim()
  if (!taskId) {
    throw new Error('taskId must not be empty')
  }
  return {
    taskId,
    kind: input.kind,
    status: 'preparing',
    revision: 0,
    inputLease: { owner: 'none', epoch: 0 },
    checkpointId: input.checkpointId,
    observationRequired: false,
    updatedAt: input.now
  }
}

export function createComputerUseTask(input: CreateComputerUseTaskInput): ComputerUseTaskSnapshot {
  return createAutomationTask({ ...input, kind: 'computer_use' }) as ComputerUseTaskSnapshot
}

export function createWebUseTask(input: CreateWebUseTaskInput): WebUseTaskSnapshot {
  return createAutomationTask({ ...input, kind: 'web_use' }) as WebUseTaskSnapshot
}

/** True only when the caller still owns the current agent input lease. */
export function canAgentAct(snapshot: AutomationTaskSnapshot, leaseEpoch: number): boolean {
  return (
    (snapshot.status === 'running' || snapshot.status === 'verifying') &&
    snapshot.inputLease.owner === 'agent' &&
    snapshot.inputLease.epoch === leaseEpoch &&
    !snapshot.observationRequired
  )
}

export function transitionComputerUseTask(
  snapshot: ComputerUseTaskSnapshot,
  command: AutomationTaskCommand,
  now: number
): ComputerUseTransitionResult {
  return transitionAutomationTask(snapshot, command, now) as ComputerUseTransitionResult
}

export function transitionWebUseTask(
  snapshot: WebUseTaskSnapshot,
  command: AutomationTaskCommand,
  now: number
): WebUseTransitionResult {
  return transitionAutomationTask(snapshot, command, now) as WebUseTransitionResult
}

export function transitionAutomationTask(
  snapshot: AutomationTaskSnapshot,
  command: AutomationTaskCommand,
  now: number
): AutomationTransitionResult {
  if (TERMINAL_STATUSES.has(snapshot.status)) {
    return reject(snapshot, `task is already ${snapshot.status}`)
  }

  const next = reduce(snapshot, command, now)
  if (typeof next === 'string') {
    return reject(snapshot, next)
  }

  const committed: AutomationTaskSnapshot = {
    ...next,
    revision: snapshot.revision + 1,
    updatedAt: now
  }
  return {
    accepted: true,
    snapshot: committed,
    event: createEvent(snapshot, committed, command, now)
  }
}

function reduce(
  snapshot: AutomationTaskSnapshot,
  command: AutomationTaskCommand,
  now: number
): AutomationTaskSnapshot | string {
  switch (command.type) {
    case 'START':
      return start(snapshot)
    case 'OBSERVATION_READY':
      return acceptObservation(snapshot, command.leaseEpoch)
    case 'SET_CHECKPOINT':
      return setCheckpoint(snapshot, command.checkpointId)
    case 'PAUSE':
      return pause(snapshot)
    case 'RESUME':
      return resume(snapshot)
    case 'REQUIRE_USER':
      return requireUser(snapshot, command, now)
    case 'TAKE_OVER':
      return takeOver(snapshot)
    case 'CONTINUE':
      return continueAgent(snapshot)
    case 'BEGIN_VERIFICATION':
      return beginVerification(snapshot)
    case 'COMPLETE':
      return complete(snapshot)
    case 'FAIL':
      return fail(snapshot, command.message)
    case 'STOP':
      return finish(snapshot, 'stopped')
  }
}

function start(snapshot: AutomationTaskSnapshot): AutomationTaskSnapshot | string {
  if (snapshot.status !== 'preparing') return 'only a preparing task can start'
  return withAgentLease(snapshot, 'running', true)
}

function acceptObservation(
  snapshot: AutomationTaskSnapshot,
  leaseEpoch: number
): AutomationTaskSnapshot | string {
  if (snapshot.status !== 'running' && snapshot.status !== 'verifying') {
    return 'an observation is not expected in the current state'
  }
  if (snapshot.inputLease.owner !== 'agent') return 'the agent does not own input'
  if (snapshot.inputLease.epoch !== leaseEpoch) return 'the input lease is stale'
  if (!snapshot.observationRequired) return 'a fresh observation is not required'
  return { ...snapshot, observationRequired: false }
}

function setCheckpoint(
  snapshot: AutomationTaskSnapshot,
  value: string
): AutomationTaskSnapshot | string {
  const checkpointId = value.trim()
  return checkpointId ? { ...snapshot, checkpointId } : 'checkpointId must not be empty'
}

function pause(snapshot: AutomationTaskSnapshot): AutomationTaskSnapshot | string {
  if (snapshot.status !== 'running' && snapshot.status !== 'verifying') {
    return 'only an active task can pause'
  }
  return withLease(snapshot, 'paused', 'none', false)
}

function resume(snapshot: AutomationTaskSnapshot): AutomationTaskSnapshot | string {
  if (snapshot.status !== 'paused' || snapshot.inputLease.owner === 'user') {
    return 'only a parked task can resume'
  }
  return withAgentLease(snapshot, 'running', true)
}

function requireUser(
  snapshot: AutomationTaskSnapshot,
  command: Extract<AutomationTaskCommand, { type: 'REQUIRE_USER' }>,
  now: number
): AutomationTaskSnapshot | string {
  if (snapshot.status !== 'running' && snapshot.status !== 'verifying') {
    return 'only an active task can request the user'
  }
  const message = command.message.trim()
  if (!message) return 'the user request must explain what is needed'
  return {
    ...withLease(snapshot, 'waiting_for_user', 'user', false),
    humanRequired: { reason: command.reason, message, requestedAt: now }
  }
}

function takeOver(snapshot: AutomationTaskSnapshot): AutomationTaskSnapshot | string {
  const allowed = ['running', 'verifying', 'paused'].includes(snapshot.status)
  if (!allowed || snapshot.inputLease.owner === 'user') {
    return 'the user cannot take over the current task'
  }
  return withLease(snapshot, 'paused', 'user', false)
}

function continueAgent(snapshot: AutomationTaskSnapshot): AutomationTaskSnapshot | string {
  const parked = snapshot.status === 'waiting_for_user' || snapshot.status === 'paused'
  if (!parked || snapshot.inputLease.owner !== 'user') {
    return 'the user must own input before continuing the agent'
  }
  return { ...withAgentLease(snapshot, 'running', true), humanRequired: undefined }
}

function beginVerification(snapshot: AutomationTaskSnapshot): AutomationTaskSnapshot | string {
  if (snapshot.status !== 'running' || snapshot.inputLease.owner !== 'agent') {
    return 'only a running agent task can begin verification'
  }
  if (snapshot.observationRequired) return 'a fresh observation is required first'
  return { ...snapshot, status: 'verifying', observationRequired: true }
}

function complete(snapshot: AutomationTaskSnapshot): AutomationTaskSnapshot | string {
  if (snapshot.status !== 'verifying') return 'a task must verify before it completes'
  if (snapshot.observationRequired) return 'verification needs a fresh observation'
  return finish(snapshot, 'completed')
}

function fail(snapshot: AutomationTaskSnapshot, value: string): AutomationTaskSnapshot | string {
  const message = value.trim()
  return message
    ? { ...finish(snapshot, 'failed'), failure: message }
    : 'a failure must explain what happened'
}

function withAgentLease(
  snapshot: AutomationTaskSnapshot,
  status: AutomationTaskSnapshot['status'],
  observationRequired: boolean
): AutomationTaskSnapshot {
  return withLease(snapshot, status, 'agent', observationRequired)
}

function withLease(
  snapshot: AutomationTaskSnapshot,
  status: AutomationTaskSnapshot['status'],
  owner: InputOwner,
  observationRequired: boolean
): AutomationTaskSnapshot {
  return {
    ...snapshot,
    status,
    inputLease: { owner, epoch: snapshot.inputLease.epoch + 1 },
    observationRequired
  }
}

function finish(
  snapshot: AutomationTaskSnapshot,
  status: 'completed' | 'failed' | 'stopped'
): AutomationTaskSnapshot {
  return {
    ...withLease(snapshot, status, 'none', false),
    humanRequired: undefined
  }
}

function createEvent(
  previous: AutomationTaskSnapshot,
  snapshot: AutomationTaskSnapshot,
  command: AutomationTaskCommand,
  at: number
): AutomationTaskEvent {
  return {
    type: `${snapshot.kind}_task_changed`,
    kind: snapshot.kind,
    taskId: snapshot.taskId,
    revision: snapshot.revision,
    command: command.type,
    previousStatus: previous.status,
    snapshot,
    at
  }
}

function reject(snapshot: AutomationTaskSnapshot, reason: string): AutomationTransitionResult {
  return { accepted: false, snapshot, reason }
}
