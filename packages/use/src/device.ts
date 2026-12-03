/**
 * The DeviceController - the port between the brain and the rails.
 *
 * Ports-and-adapters (architecture doc, Section 6): the engine only ever
 * calls this interface; each platform implements it by dispatching to its
 * rails (semantic / connector / browser / accessibility / vision). The engine's router
 * picks the rail; the controller executes on it. Nothing above this line
 * may branch on a concrete platform or rail implementation.
 */
import type { ActionRecord, Rail } from './action'

export interface ExecuteResult {
  ok: boolean
  /** Human-readable outcome detail, surfaced in the audit trail. */
  detail?: string
  /** The created effect's id in the target (an event/reminder id) - stamped
   *  onto the record so undo and audit can point at the real thing. */
  effectId?: string
}

export interface DeviceController {
  /** Run the action on the given rail. One attempt; the machine owns retries. */
  execute(action: ActionRecord, rail: Rail): Promise<ExecuteResult>
}
