/**
 * The ONE format a time takes on the wire, and the one place that reads any of the forms already
 * out there.
 *
 * State sync ships a row's timestamp columns straight across, and the two platforms wrote them
 * differently: SQLite's CURRENT_TIMESTAMP produces `2026-08-10 14:00:00`, which IS UTC but carries
 * no zone marker, while the phone wrote `toISOString()` with a trailing `Z`. A device then read the
 * other's value with a bare `new Date(...)`, and a space-separated string with no zone is parsed as
 * LOCAL time. In IST that put every desktop-written message five and a half hours in the past on the
 * phone, while phone-written ones were right - the same fact reading differently depending on which
 * device happened to write it.
 *
 * So: one emitter, one parser, no host reading these strings itself.
 *
 * - `toWireTimestamp` is STRICT. Everything leaving a device looks identical.
 * - `parseWireTimestamp` is TOLERANT, and deliberately so. Rows already exchanged carry the old
 *   ambiguous form, and refusing them would strand every message synced before this existed. It
 *   reads them as what they always were - UTC - which repairs them on the next read.
 *
 * Pure: no clock, no I/O, no platform. The same input gives the same answer on all four platforms,
 * which is the whole point.
 */

/** Already carries a zone: a trailing Z, or a +/-HH:MM (or +/-HHMM) offset. */
const HAS_ZONE = /[zZ]$|[+-]\d{2}:?\d{2}$/;
/** SQLite's DATETIME text: `YYYY-MM-DD HH:MM:SS`, optionally with fractional seconds. */
const SQLITE_DATETIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d+)?$/;
/** Seconds rather than milliseconds: anything before 2001 in ms is a second-precision epoch. */
const EPOCH_SECONDS_CEILING = 1e11;

export type WireTimestampInput = string | number | Date;

/**
 * Read a timestamp from any form this system has ever written, as a Date.
 *
 * Returns `undefined` for a value that cannot be a time at all. Callers decide what an unreadable
 * timestamp means; guessing `now` here would silently promote a corrupt row to the top of a list.
 */
export function parseWireTimestamp(
  value: WireTimestampInput | null | undefined,
): Date | undefined {
  if (value === null || value === undefined) return undefined;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) return undefined;
    // A second-precision epoch read as milliseconds lands in 1970, which sorts every real row above
    // it and reads as "56 years ago" in a relative label.
    const ms = value < EPOCH_SECONDS_CEILING ? value * 1000 : value;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? undefined : date;
  }
  const text = value.trim();
  if (!text) return undefined;
  // The ambiguous form. It has no zone and it is UTC, so say so before parsing rather than letting
  // the engine assume local - which is the bug this module exists for.
  const normalized =
    SQLITE_DATETIME.test(text) && !HAS_ZONE.test(text)
      ? `${text.replace(" ", "T")}Z`
      : text;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * The form a timestamp takes when it leaves this device: ISO-8601, UTC, with the `Z`.
 *
 * Returns `undefined` for an unreadable input, so a caller cannot accidentally send "now" in place
 * of a value it failed to read.
 */
export function toWireTimestamp(
  value: WireTimestampInput | null | undefined,
): string | undefined {
  return parseWireTimestamp(value)?.toISOString();
}

/** Epoch milliseconds, for sorting and for "how long ago". Undefined when unreadable. */
export function wireTimestampMs(
  value: WireTimestampInput | null | undefined,
): number | undefined {
  return parseWireTimestamp(value)?.getTime();
}

/**
 * The fields state sync treats as times.
 *
 * Declared here so a host cannot know about one and miss another. Both spellings, because the two
 * platforms name their columns differently and the wire carries whichever the writer used.
 */
export const WIRE_TIMESTAMP_FIELDS: ReadonlySet<string> = new Set([
  "created_at",
  "updated_at",
  "createdAt",
  "updatedAt",
]);

/**
 * Put every timestamp in a record into the wire form, and leave everything else exactly as it is.
 *
 * Applied at BOTH boundaries. On the way out it makes what this device sends unambiguous. On the way
 * in it rewrites the ambiguous form a peer may still be sending, so a row synced before this existed
 * is repaired by being read rather than left wrong for ever.
 *
 * STRINGS ONLY, deliberately. The fault this repairs is a string that states a time and omits its
 * zone, so the reader guesses. A number states an instant with no zone to guess at, so rewriting one
 * would be risk without benefit - and it is not this function's business to decide whether a small
 * integer means seconds, milliseconds, or something that was never a time at all.
 *
 * A string that cannot be read as a time is passed through untouched. Dropping it would lose data,
 * and substituting the current time would invent it.
 */
export function normalizeWireTimestamps(
  fields: Record<string, unknown>,
): Record<string, unknown> {
  let changed = false;
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value !== "string" || !WIRE_TIMESTAMP_FIELDS.has(key)) {
      next[key] = value;
      continue;
    }
    const wire = toWireTimestamp(value);
    next[key] = wire ?? value;
    if (wire !== undefined && wire !== value) changed = true;
  }
  return changed ? next : fields;
}
