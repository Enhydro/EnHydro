/**
 * Inbound `task_control` intents from paired devices. This device owns execution, so it checks the
 * intent, hands it to the task's existing local owner, and answers it exactly once.
 */
import {
  parseSyncedTaskControl,
  type RecordProvenance,
  type SyncedTaskControl,
  type SyncedTaskControlResult
} from '@offgrid/sync'
import { applyRemoteTaskControl } from '@offgrid/core/main/tasks/remote-task-control'
import { getTaskRun } from '@offgrid/core/main/tasks/task-history'

/** Names what blocks a device from controlling tasks here, or undefined when nothing does. */
export type TaskControlRefusal = (deviceId: string) => string | undefined

let owner: { deviceId: string; refusal: TaskControlRefusal } | null = null
const answered = new Set<string>()
/** Highest sequence answered per requesting device and task. */
const sequences = new Map<string, number>()
const MAX_CONTROL_AGE_MS = 60_000
const MAX_CONTROL_CLOCK_LEAD_MS = 30_000

export function configureTaskControlSync(localDeviceId: string, refusal: TaskControlRefusal): void {
  owner = { deviceId: localDeviceId, refusal }
}

export function disposeTaskControlSync(): void {
  owner = null
  answered.clear()
  sequences.clear()
}

/** Why the intent cannot be applied, or undefined after the task owner accepted it. */
function rejection(control: SyncedTaskControl, refusal: TaskControlRefusal): string | undefined {
  if (refusal(control.requestingDeviceId) !== undefined) {
    return 'This device is not allowed to control tasks here.'
  }
  const age = Date.now() - control.requestedAt
  if (age > MAX_CONTROL_AGE_MS || age < -MAX_CONTROL_CLOCK_LEAD_MS) {
    return 'This task control has expired. Try again.'
  }
  const task = getTaskRun(control.taskId)
  if (!task || task.journeyId !== control.conversationId) {
    return 'This task is not available on this device.'
  }
  const key = JSON.stringify([control.requestingDeviceId, control.taskId])
  if (control.sequence <= (sequences.get(key) ?? 0)) {
    return 'A newer control has already been answered.'
  }
  sequences.set(key, control.sequence)
  return applyRemoteTaskControl(control.taskId, task.kind, control.kind)
    ? undefined
    : 'The task cannot apply this control in its current state.'
}

/**
 * Handle one synced control record. Returns true when this device answered it now; false when the
 * record is invalid, forged, addressed elsewhere, or already answered.
 */
export function applySyncedTaskControl(
  entityId: string,
  fields: unknown,
  provenance: RecordProvenance | undefined,
  settle: (taskId: string, result: SyncedTaskControlResult) => void,
  consume: (controlId: string) => void
): boolean {
  const control = parseSyncedTaskControl(fields)
  if (
    !owner ||
    !control ||
    control.controlId !== entityId ||
    control.executionDeviceId !== owner.deviceId ||
    provenance?.originDeviceId !== control.requestingDeviceId ||
    answered.has(control.controlId)
  ) {
    return false
  }
  answered.add(control.controlId)
  const message = rejection(control, owner.refusal)
  settle(control.taskId, {
    controlId: control.controlId,
    kind: control.kind,
    outcome: message ? 'rejected' : 'applied',
    ...(message ? { message } : {}),
    respondedAt: Date.now()
  })
  consume(control.controlId)
  return true
}
