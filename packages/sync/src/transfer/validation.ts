const RFC_4122_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function isSafeFileName(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 255 &&
    value === value.split(/[\\/]/).at(-1) &&
    value !== "." &&
    value !== ".."
  );
}

export function isPortableTimestamp(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 64 &&
    Number.isFinite(Date.parse(value))
  );
}

/**
 * A host's idea of "when", turned into the one the wire accepts.
 *
 * Every platform holds time in whatever its own layer handed it: a Swift `Date`, a Kotlin
 * `File.lastModified()`, a JavaScript `Date.now()`. The wire takes exactly one form, and a record
 * that misses it is refused by the peer, not by the device that made it. So the conversion has to be
 * owned in one place and used by every builder, or each call site writes its own and one of them
 * forgets - which is precisely what kept every Android generated image from ever leaving the phone:
 * epoch milliseconds as text, which `Date.parse` reads as `NaN`.
 *
 * Accepts what a host plausibly holds - a portable timestamp already, epoch milliseconds as a number,
 * or epoch milliseconds as text - and nothing else. A value already portable is returned untouched,
 * so no record that crosses today changes shape tomorrow.
 */
export function toPortableTimestamp(value: unknown): string | undefined {
  if (isPortableTimestamp(value)) return value;
  const epochMs =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^-?\d{1,15}$/.test(value.trim())
        ? Number(value.trim())
        : undefined;
  if (epochMs === undefined || !Number.isFinite(epochMs)) return undefined;
  const stamped = new Date(epochMs);
  return Number.isFinite(stamped.getTime()) ? stamped.toISOString() : undefined;
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && RFC_4122_V4.test(value);
}

/**
 * Project records originally shipped on Desktop as `proj_<uuid>`. Keep that
 * persisted identity portable while new records converge on bare UUIDs.
 */
/**
 * The starter projects every desktop and phone ships with, under the same ids. They are the same
 * project on every device, so their documents travel like those of a project the person made.
 */
export const STARTER_PROJECT_IDS: readonly string[] = [
  "default-assistant",
  "spanish-learning",
  "code-review",
  "writing-helper",
];

export function isPortableProjectId(value: unknown): value is string {
  return (
    isUuid(value) ||
    (typeof value === "string" && STARTER_PROJECT_IDS.includes(value)) ||
    (typeof value === "string" &&
      value.startsWith("proj_") &&
      isUuid(value.slice("proj_".length)))
  );
}
