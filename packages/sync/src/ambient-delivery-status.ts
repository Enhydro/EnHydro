/**
 * WHERE one file's delivery to one destination has got to.
 *
 * The one vocabulary, because both hosts persist this state and both hosts answer questions from it -
 * may this be cancelled, may it be retried, may this peer be served a repair. Written per host, those
 * answers drifted: the Mac spelled the states as ten free-form strings inside SQL and the phone kept
 * three of them plus a second field, so "already sent" and "may repair" meant different things on the
 * two ends of the same transfer. A status is not a display string; it is the state machine.
 *
 * Pure and free of storage: every value here is exactly what is already persisted on the Mac, so this
 * describes what is on disk rather than proposing a migration.
 */
export const AMBIENT_DELIVERY_STATUSES = [
  /** Waiting for the person to say yes. Nothing has been offered to the destination yet. */
  "pending_approval",
  /** Allowed, but the destination is not reachable. Owed, and kept across a restart. */
  "queued",
  /** Allowed and claimed by the delivery owner. The bytes may not have started moving. */
  "granted",
  /** Bytes moving now. */
  "sending",
  /** The destination has been given the file. */
  "sent",
  /** It stopped, and the reason is worth showing. Retryable. */
  "failed",
  /** The person stopped it. */
  "cancelled",
  /** Settled by policy: nothing was sent and nothing is owed. */
  "skipped",
  /** Settled activity the person has cleared away. Kept so it is not offered again. */
  "dismissed",
] as const;

export type AmbientDeliveryStatus = (typeof AMBIENT_DELIVERY_STATUSES)[number];

const STATUSES: ReadonlySet<string> = new Set(AMBIENT_DELIVERY_STATUSES);

/** A persisted status, or undefined when the row predates this vocabulary or is corrupt. */
export function parseAmbientDeliveryStatus(
  value: unknown,
): AmbientDeliveryStatus | undefined {
  return typeof value === "string" && STATUSES.has(value)
    ? (value as AmbientDeliveryStatus)
    : undefined;
}

/**
 * States from which this device may serve a REPAIR - re-publish the control, re-send the bytes.
 *
 * Anything this device has already agreed to give that destination, whether or not the bytes made it.
 * `sent` and `failed` are the two that matter and the two a host is most likely to forget: the file
 * whose transfer finished is exactly the one a peer asks to repair when its own copy went missing, and
 * refusing it there is a file the receiver can never heal. Excluded, deliberately: `pending_approval`
 * (nobody has said yes), `queued` (not claimed yet), `cancelled` / `skipped` / `dismissed` (settled
 * against sending).
 */
export function ambientDeliveryAllowsRepair(
  status: AmbientDeliveryStatus | undefined,
): boolean {
  return (
    status === "granted" ||
    status === "sending" ||
    status === "sent" ||
    status === "failed"
  );
}

/** Only work that has not gone anywhere yet can be called off. */
export function ambientDeliveryAllowsCancel(
  status: AmbientDeliveryStatus | undefined,
): boolean {
  return status === "queued" || status === "granted";
}

/** Only a failure can be retried; a cancellation is a decision, not a fault. */
export function ambientDeliveryAllowsRetry(
  status: AmbientDeliveryStatus | undefined,
): boolean {
  return status === "failed";
}

/** Only settled activity can be cleared away. */
export function ambientDeliveryAllowsDismiss(
  status: AmbientDeliveryStatus | undefined,
): boolean {
  return status === "failed" || status === "cancelled";
}

/**
 * A state a later decision must not overwrite.
 *
 * The person's own choices, and policy's "no": re-deciding one of these is how a cancelled file
 * quietly starts sending again on the next reconnect.
 */
export function ambientDeliverySettled(
  status: AmbientDeliveryStatus | undefined,
): boolean {
  return (
    status === "cancelled" || status === "skipped" || status === "dismissed"
  );
}
