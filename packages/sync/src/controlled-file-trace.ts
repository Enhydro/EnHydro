import {
  isDestructiveFileDecision,
  type ControlledFileSyncTrace,
} from "./controlled-file-sync";

/**
 * WHICH subsystem made a controlled-file decision, from the one list both hosts read.
 *
 * A free string let the same decision be written as `shared file` on the Mac and `shared_file` on the
 * phone, so no single grep could follow a file across the mesh - which is the whole point of tracing
 * these at all. Two members, compile-enforced, because there are exactly two subsystems.
 */
export const CONTROLLED_FILE_SUBJECTS = [
  "shared_file",
  "knowledge_document",
  "note_file",
] as const;

export type ControlledFileSubject = (typeof CONTROLLED_FILE_SUBJECTS)[number];

/**
 * One controlled-file decision, ready to be written down however a host writes things down.
 *
 * The host owns the SINK (a console on the Mac, the diagnostic log on a phone) and nothing else: the
 * name, the fields, the rendering, and whether this is loud are decided here, once. Written per host,
 * the two drifted in every one of those four ways, and the half that got forgotten was the transfer
 * nobody could explain.
 */
export interface ControlledFileTraceLine {
  subject: ControlledFileSubject;
  /** Stable event name, so a filter can be set once: `shared_file_decided` / `…_discarded`. */
  name: string;
  /** Whether this decision LOST something the user had. `isDestructiveFileDecision` owns the rule. */
  destructive: boolean;
  /** Loggable scalars only - what a structured sink can carry without further thought. */
  fields: Record<string, string | number | boolean>;
  /** The same facts as one line, for a host whose log is text. */
  message: string;
}

export function controlledFileTraceLine(
  subject: ControlledFileSubject,
  event: ControlledFileSyncTrace,
): ControlledFileTraceLine {
  const destructive = isDestructiveFileDecision(event);
  const detail = flattenTraceDetail(event.detail);
  const rendered = event.detail ? ` ${JSON.stringify(event.detail)}` : "";
  return {
    subject,
    name: `${subject}_${destructive ? "discarded" : "decided"}`,
    destructive,
    fields: {
      syncId: event.syncId,
      result: event.result,
      reason: event.reason,
      deletedStaged: event.deletedStaged,
      ...detail,
    },
    message: `[sync] ${subject} ${event.syncId} → ${event.result} (${event.reason}) staged_deleted=${event.deletedStaged}${rendered}`,
  };
}

/**
 * One way to write down a controlled-file decision, for every subsystem that makes them.
 *
 * Shared files and knowledge documents run the same owner and reach the same verdicts, so they must
 * read the same way in every log - one grep, one set of field names, one rule for what counts as
 * loud. The severity is NOT decided by the host: `isDestructiveFileDecision` owns it, beside the
 * decisions themselves, so no platform can quietly disagree about what data loss is.
 */
export function controlledFileTrace(
  subject: ControlledFileSubject,
  write: (line: ControlledFileTraceLine) => void,
): (event: ControlledFileSyncTrace) => void {
  return (event) => {
    try {
      write(controlledFileTraceLine(subject, event));
    } catch {
      // Describing a transfer must never break it. This is the log, not the work.
    }
  };
}

/**
 * A decision's detail, as values a log line can carry.
 *
 * The trace detail is deliberately open - a new reason should be able to explain itself without a
 * change here - so anything that is not already a loggable scalar or a list of names is rendered
 * rather than dropped. A reason that arrived unprintable would be the one worth reading.
 */
export function flattenTraceDetail(
  detail: Record<string, unknown> | undefined,
): Record<string, string | number | boolean> {
  if (!detail) return {};
  const flattened: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(detail)) {
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      flattened[key] = value;
    } else if (Array.isArray(value)) {
      flattened[key] = value.join(",");
    } else if (value !== undefined && value !== null) {
      flattened[key] = JSON.stringify(value);
    }
  }
  return flattened;
}
