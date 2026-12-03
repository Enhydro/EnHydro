import type { DeviceInfo, PairedDevice } from "../types";

export const DEFAULT_PAIRING_TIMEOUT_MS = 60_000;
export const PAIRING_PRIVACY_COPY =
  "The code is used only between these devices.";

export type PairingAttemptStage =
  | "connecting"
  | "waiting_for_confirmation"
  | "paired"
  | "failed"
  | "cancelled"
  | "timed_out";

export type PairingFailureCode =
  | "cancelled"
  | "code_mismatch"
  | "connection_lost"
  | "device_cap_reached"
  | "entitlement_unavailable"
  | "license_conflict"
  | "mapping_required"
  | "neither_licensed"
  | "network_unavailable"
  | "pairing_in_progress"
  | "pairing_refused"
  | "persistence_failed"
  | "protocol_error"
  | "registration_failed"
  | "replacement_failed"
  | "rollback_incomplete"
  | "secure_storage_unavailable"
  | "timed_out"
  | "transport_unavailable"
  | "unknown_device";

export interface PairingFailure {
  code: PairingFailureCode;
  detail?: string;
}

export interface PairingAttemptAction {
  visible: boolean;
  enabled: boolean;
}

export interface PairingAttemptActions {
  cancel: PairingAttemptAction;
  retry: PairingAttemptAction;
  dismiss: PairingAttemptAction;
}

export interface PairingAttemptSnapshot {
  id: string;
  device: DeviceInfo;
  direction: "incoming" | "outgoing";
  stage: PairingAttemptStage;
  startedAt: number;
  updatedAt: number;
  failure?: PairingFailure;
  copy: PairingAttemptCopy;
  actions: PairingAttemptActions;
}

export interface PairingConfirmationContext {
  attemptId: string;
  signal: AbortSignal;
}

/**
 * Host secure-store boundary for one durable pairing transaction.
 *
 * `begin` stages the new credential without replacing the active membership or its revocation
 * records. `commit` atomically promotes that credential and supersedes every older membership
 * generation for the device, including pending revocations and tombstones. `rollback` removes the
 * staged credential and restores the exact state that existed before `begin`.
 */
export interface PairingPersistence {
  begin(device: PairedDevice): Promise<void> | void;
  commit(device: PairedDevice): Promise<void> | void;
  rollback(deviceId: string): Promise<void> | void;
}

export interface PairingAttemptCopy {
  title: string;
  description: string;
}

const RETRYABLE_FAILURES: ReadonlySet<PairingFailureCode> = new Set([
  "code_mismatch",
  "connection_lost",
  "entitlement_unavailable",
  "license_conflict",
  "mapping_required",
  "neither_licensed",
  "network_unavailable",
  "pairing_refused",
  "persistence_failed",
  "protocol_error",
  "registration_failed",
  "replacement_failed",
  "rollback_incomplete",
  "secure_storage_unavailable",
  "timed_out",
  "transport_unavailable",
  "unknown_device",
]);

export function projectPairingAttemptActions(
  stage: PairingAttemptStage,
  failure?: PairingFailure,
): PairingAttemptActions {
  const active = stage === "connecting" || stage === "waiting_for_confirmation";
  const terminalFailure =
    stage === "failed" || stage === "cancelled" || stage === "timed_out";
  const retryable =
    terminalFailure &&
    (stage === "cancelled" ||
      stage === "timed_out" ||
      (failure !== undefined && RETRYABLE_FAILURES.has(failure.code)));
  return {
    cancel: { visible: active, enabled: active },
    retry: { visible: retryable, enabled: retryable },
    dismiss: { visible: terminalFailure, enabled: terminalFailure },
  };
}

export function projectPairingAttemptCopy(
  stage: PairingAttemptStage,
  deviceName: string,
  failure?: PairingFailure,
): PairingAttemptCopy {
  switch (stage) {
    case "connecting":
      return {
        title: `Connecting to ${deviceName}`,
        description: "Opening an encrypted connection.",
      };
    case "waiting_for_confirmation":
      return {
        title: "Waiting for confirmation",
        description: "The receiving device is verifying its pairing code.",
      };
    case "paired":
      return {
        title: `Paired with ${deviceName}`,
        description: "This device is now in your personal mesh.",
      };
    case "failed":
      return {
        title: "Pairing failed",
        description: pairingFailureMessage(failure?.code ?? "protocol_error"),
      };
    case "cancelled":
      return {
        title: "Pairing cancelled",
        description: pairingFailureMessage("cancelled"),
      };
    case "timed_out":
      return {
        title: "Pairing timed out",
        description: pairingFailureMessage("timed_out"),
      };
  }
}

export class PairingAttemptError extends Error {
  readonly name = "PairingAttemptError";

  constructor(
    readonly code: PairingFailureCode,
    message = pairingFailureMessage(code),
  ) {
    super(message);
  }
}

/** What went wrong and the step that fixes it, in one line: every pairing screen shows this. */
export function pairingFailureMessage(code: PairingFailureCode): string {
  switch (code) {
    case "cancelled":
      return "Pairing was cancelled. Start it again when you are ready.";
    case "code_mismatch":
      return "The codes did not match. Scan or type the code again.";
    case "connection_lost":
      return "The connection dropped. Keep both devices awake and on the same Wi-Fi, then try again.";
    case "device_cap_reached":
      return "Your license has no free device. Remove one, then pair again.";
    case "entitlement_unavailable":
      return "Pro pairing is not ready on one of the devices. Restart the app there, then try again.";
    case "license_conflict":
      return "These devices use different Pro licenses. Enter the same license key on both.";
    case "mapping_required":
      return "A device on your license could not be matched. Open the licensed device, then try again.";
    case "neither_licensed":
      return "Neither device has Pro. Enter your license key on one, then pair again.";
    case "network_unavailable":
      return "The license service could not be reached. Check your connection and try again. Offline access is unchanged.";
    case "pairing_in_progress":
      return "Pairing with this device is already running. Finish it on the other device.";
    case "pairing_refused":
      return "The other device declined. Accept the request there to pair.";
    case "persistence_failed":
      return "The pairing could not be saved. Try again.";
    case "protocol_error":
      return "The devices could not finish pairing. Update both apps, then try again.";
    case "registration_failed":
      return "The new device could not be added to your license. Try again.";
    case "replacement_failed":
      return "The oldest device could not be replaced. Remove a device yourself, then pair again.";
    case "rollback_incomplete":
      return "Your device list needs a refresh first. Open the licensed device while online, then try again.";
    case "secure_storage_unavailable":
      return (
        "Pairing was not saved because protected storage is unavailable. " +
        "Restore your system credential store, then try again."
      );
    case "timed_out":
      return "Pairing timed out. Keep both devices open, then try again.";
    case "transport_unavailable":
      return "The device could not be reached. Join the same Wi-Fi on both, then try again.";
    case "unknown_device":
      return "This device no longer trusts the saved pairing. Remove it on both devices, then pair again.";
  }
}

export function normalizePairingFailure(reason: string): PairingFailure {
  const normalized = reason.trim().toLowerCase().replaceAll(" ", "_");
  if (
    normalized.includes("no_transport_route_could_connect") ||
    normalized.includes("connection_timed_out") ||
    normalized.includes("proximity_peer_is_not_available") ||
    normalized.includes("host_unreachable") ||
    normalized.includes("ehostunreach")
  ) {
    return { code: "transport_unavailable" };
  }
  if (
    normalized === "passphrase_mismatch" ||
    normalized === "code_mismatch" ||
    normalized === "wrong_passphrase"
  ) {
    return { code: "code_mismatch" };
  }
  const admitted = new Set<PairingFailureCode>([
    "cancelled",
    "connection_lost",
    "device_cap_reached",
    "entitlement_unavailable",
    "license_conflict",
    "mapping_required",
    "neither_licensed",
    "network_unavailable",
    "pairing_in_progress",
    "pairing_refused",
    "persistence_failed",
    "protocol_error",
    "registration_failed",
    "replacement_failed",
    "rollback_incomplete",
    "secure_storage_unavailable",
    "timed_out",
    "transport_unavailable",
    "unknown_device",
  ]);
  if (admitted.has(normalized as PairingFailureCode)) {
    return { code: normalized as PairingFailureCode };
  }
  return { code: "protocol_error", detail: reason.slice(0, 256) };
}

/**
 * The attempt a surface should be showing, or none.
 *
 * Asked here because both hosts asked it themselves and answered differently: mobile showed the newest
 * attempt at any stage but `paired`, desktop enumerated five stages by hand. Mobile's version is why a
 * cancelled attempt stayed on screen until the app restarted - the user pressed Cancel, the stage became
 * `cancelled`, and "not paired" was still true, so the sheet kept saying "pairing…" over the next try.
 *
 * The rule, stated once:
 *
 * - An ACTIVE attempt is shown. It is what is happening.
 * - A terminal attempt - `failed`, `cancelled`, `timed_out` - is shown, because each needs a word: a
 *   wrong code has to say so, and a cancel is confirmed rather than leaving the user guessing whether it
 *   took. `deviceManagement.integration.test.tsx` drives exactly that: cancel, read "Pairing cancelled",
 *   retry, and pair.
 * - `paired` is not shown. Success is the roster, not a dialog.
 *
 * An earlier cut of this withheld `cancelled`, on the theory that the stuck sheet was the app reporting
 * the user's own action back to them. The mobile integration journey disproved it: retry after cancel
 * already worked, and hiding the confirmation removed a message the design wants.
 *
 * Newest first, so a fresh attempt always supersedes whatever came before it.
 */
export function visiblePairingAttempt<
  T extends Pick<PairingAttemptSnapshot, "id" | "stage">,
>(attempts: readonly T[]): T | undefined {
  // Folded by id FIRST, because a list may carry an attempt's history rather than only its current
  // state. Skipping cancelled rows one by one then finds the `failed` row of the very attempt that was
  // cancelled - the same sheet, kept up by a different route. An attempt has one state: its last.
  const latest = new Map<string, T>();
  for (const attempt of attempts) latest.set(attempt.id, attempt);
  return [...latest.values()].reverse().find(({ stage }) => stage !== "paired");
}

/** Is this attempt still running? One answer, so no surface has to list the stages itself. */
export function isPairingAttemptActive(
  stage: PairingAttemptStage,
): boolean {
  return stage === "connecting" || stage === "waiting_for_confirmation";
}
