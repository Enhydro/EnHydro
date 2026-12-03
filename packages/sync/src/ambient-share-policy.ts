import type { SharedFileDescriptor, SharedFileKind } from "./transfer";
import { syncSharedFileSendMode } from "./sync-sharing-catalog";

export const AMBIENT_SHARE_MODES = ["off", "ask", "auto"] as const;
export type AmbientShareMode = (typeof AMBIENT_SHARE_MODES)[number];

export const AMBIENT_SHARE_OFFLINE_BEHAVIORS = ["skip", "queue"] as const;
export type AmbientShareOfflineBehavior =
  (typeof AMBIENT_SHARE_OFFLINE_BEHAVIORS)[number];

export const AMBIENT_DOCUMENT_KINDS = [
  "pdf",
  "text",
  "word_processing",
  "spreadsheet",
  "presentation",
  "archive",
  "image",
  "audio",
  "video",
  "other",
] as const;
export type AmbientDocumentKind = (typeof AMBIENT_DOCUMENT_KINDS)[number];

export const AMBIENT_AUTO_DOCUMENT_KINDS = [
  "pdf",
  "text",
  "word_processing",
  "spreadsheet",
  "presentation",
  "image",
  "audio",
  "video",
] as const satisfies readonly AmbientDocumentKind[];

export const DEFAULT_AMBIENT_DOCUMENT_KINDS = [
  "pdf",
  "text",
  "word_processing",
  "spreadsheet",
  "presentation",
  "image",
  "audio",
  "video",
] as const satisfies readonly AmbientDocumentKind[];

const LEGACY_DEFAULT_AMBIENT_DOCUMENT_KINDS = [
  "pdf",
  "text",
  "word_processing",
  "spreadsheet",
  "presentation",
  "image",
] as const satisfies readonly AmbientDocumentKind[];

export const AMBIENT_DOCUMENT_KIND_DEFINITIONS = [
  { id: "pdf", label: "PDF" },
  { id: "text", label: "Text" },
  { id: "word_processing", label: "Documents" },
  { id: "spreadsheet", label: "Spreadsheets" },
  { id: "presentation", label: "Presentations" },
  { id: "image", label: "Images" },
  { id: "audio", label: "Audio" },
  { id: "video", label: "Video" },
] as const satisfies readonly {
  id: (typeof AMBIENT_AUTO_DOCUMENT_KINDS)[number];
  label: string;
}[];

export const AMBIENT_SHARE_ANY_DESTINATION = "*";

export interface AmbientShareRule {
  source: SharedFileKind;
  /** A paired device id, or `*` for the default applied to every device. */
  destinationId: string;
  mode: AmbientShareMode;
  /**
   * Optional content admission for downloads and message attachments.
   * An omitted or empty list admits every user-selectable type.
   */
  documentKinds?: AmbientDocumentKind[];
}

export interface AmbientSharePolicy {
  rules: AmbientShareRule[];
  offlineBehavior: AmbientShareOfflineBehavior;
}

export interface AmbientShareDestination {
  deviceId: string;
  connected: boolean;
}

export type AmbientShareAction = "send" | "prompt" | "queue" | "skip";

export interface AmbientShareDecision {
  destinationId: string;
  action: AmbientShareAction;
  reason:
    | "source_disabled"
    | "document_kind_filtered"
    | "destination_offline"
    | "destination_offline_queued"
    | "ask_when_reachable"
    | "auto_share"
    | "explicit_share"
    /** It is where the file came from. Sending it back is the one destination that gains nothing. */
    | "destination_is_origin";
}

const MIME_DOCUMENT_KIND: Readonly<Record<string, AmbientDocumentKind>> = {
  "application/pdf": "pdf",
  "application/msword": "word_processing",
  "application/rtf": "word_processing",
  "application/vnd.apple.pages": "word_processing",
  "application/vnd.oasis.opendocument.text": "word_processing",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "word_processing",
  "application/vnd.ms-excel": "spreadsheet",
  "application/vnd.apple.numbers": "spreadsheet",
  "application/vnd.oasis.opendocument.spreadsheet": "spreadsheet",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
    "spreadsheet",
  "application/vnd.ms-powerpoint": "presentation",
  "application/vnd.apple.keynote": "presentation",
  "application/vnd.oasis.opendocument.presentation": "presentation",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "presentation",
  "application/zip": "archive",
  "application/x-7z-compressed": "archive",
  "application/x-rar-compressed": "archive",
  "application/gzip": "archive",
  "application/x-tar": "archive",
};

const EXTENSION_DOCUMENT_KIND: Readonly<Record<string, AmbientDocumentKind>> = {
  pdf: "pdf",
  txt: "text",
  text: "text",
  md: "text",
  markdown: "text",
  csv: "spreadsheet",
  tsv: "spreadsheet",
  doc: "word_processing",
  docx: "word_processing",
  odt: "word_processing",
  pages: "word_processing",
  rtf: "word_processing",
  xls: "spreadsheet",
  xlsx: "spreadsheet",
  ods: "spreadsheet",
  numbers: "spreadsheet",
  ppt: "presentation",
  pptx: "presentation",
  odp: "presentation",
  key: "presentation",
  zip: "archive",
  "7z": "archive",
  rar: "archive",
  gz: "archive",
  tgz: "archive",
  tar: "archive",
};

const isDocumentFilteredSource = (source: SharedFileKind): boolean =>
  source === "download" || source === "message_attachment";

const autoDocumentKinds = new Set<AmbientDocumentKind>(
  AMBIENT_AUTO_DOCUMENT_KINDS,
);

export function resolveAmbientDocumentKinds(
  values: readonly AmbientDocumentKind[] | undefined,
): AmbientDocumentKind[] {
  const admitted = [...new Set(values ?? [])].filter((kind) =>
    autoDocumentKinds.has(kind),
  );
  const usesLegacyDefault =
    admitted.length === LEGACY_DEFAULT_AMBIENT_DOCUMENT_KINDS.length &&
    LEGACY_DEFAULT_AMBIENT_DOCUMENT_KINDS.every((kind) =>
      admitted.includes(kind),
    );
  if (usesLegacyDefault) return [...DEFAULT_AMBIENT_DOCUMENT_KINDS];
  return admitted.length > 0 ? admitted : [...DEFAULT_AMBIENT_DOCUMENT_KINDS];
}

export function classifyAmbientDocument(
  file: Pick<SharedFileDescriptor, "name" | "mimeType">,
): AmbientDocumentKind {
  const mimeType = file.mimeType.toLowerCase().split(";", 1)[0] ?? "";
  const knownMimeKind = MIME_DOCUMENT_KIND[mimeType];
  if (knownMimeKind) return knownMimeKind;
  if (mimeType.startsWith("text/")) return "text";
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("audio/")) return "audio";
  if (mimeType.startsWith("video/")) return "video";

  const extension = file.name.includes(".")
    ? file.name.slice(file.name.lastIndexOf(".") + 1).toLowerCase()
    : "";
  return EXTENSION_DOCUMENT_KIND[extension] ?? "other";
}

/**
 * The default is QUEUE, and it lives here so both platforms share one answer. A device that is
 * offline is not a reason to drop a file: it arrives when the device comes back. Desktop defaulted
 * to skip while mobile defaulted to queue, so whether a capture survived depended on which device
 * happened to take it - which no user can predict or check.
 */
export function isAmbientShareOfflineBehavior(
  value: unknown,
): value is AmbientShareOfflineBehavior {
  return value === "queue" || value === "skip";
}

/**
 * What a stored offline behaviour means, including when it means nothing.
 *
 * Three cases, and they are NOT the same:
 * - absent: this install never chose. Take the shared default (queue) - an offline device is not a
 *   reason to drop a capture, it arrives when the device comes back.
 * - readable: the user's choice, kept exactly.
 * - present but unreadable: something wrote a value this build cannot honour. Fall back to the
 *   CONSERVATIVE one rather than queueing everything for a device that is away for a week - we cannot
 *   tell whether the unreadable value was consent to hold files.
 *
 * Here rather than per host because that split already cost us twice: desktop once defaulted to skip
 * while mobile defaulted to queue, so whether a capture survived depended on which device took it;
 * and desktop's own normaliser then read anything-not-skip as queue, which quietly turned the
 * unreadable case into consent.
 */
export function normalizeAmbientOfflineBehavior(
  value: unknown,
): AmbientShareOfflineBehavior {
  if (value === undefined || value === null) return "queue";
  return isAmbientShareOfflineBehavior(value) ? value : "skip";
}

export function emptyAmbientSharePolicy(
  offlineBehavior: AmbientShareOfflineBehavior = "queue",
): AmbientSharePolicy {
  return { rules: [], offlineBehavior };
}

export function resolveAmbientShareRule(
  policy: AmbientSharePolicy,
  source: SharedFileKind,
  destinationId: string,
): AmbientShareRule | undefined {
  const sourceRules = policy.rules.filter((rule) => rule.source === source);
  return (
    sourceRules.find((rule) => rule.destinationId === destinationId) ??
    sourceRules.find(
      (rule) => rule.destinationId === AMBIENT_SHARE_ANY_DESTINATION,
    )
  );
}

export function setAmbientShareRule(
  policy: AmbientSharePolicy,
  rule: AmbientShareRule,
): AmbientSharePolicy {
  const otherRules = policy.rules.filter(
    (candidate) =>
      candidate.source !== rule.source ||
      candidate.destinationId !== rule.destinationId,
  );
  return { ...policy, rules: [...otherRules, rule] };
}

const isAdmittedByRule = (
  file: SharedFileDescriptor,
  rule: AmbientShareRule,
): boolean => {
  if (!isDocumentFilteredSource(file.kind)) return true;
  return resolveAmbientDocumentKinds(rule.documentKinds).includes(
    classifyAmbientDocument(file),
  );
};

export function decideAmbientShares(
  file: SharedFileDescriptor,
  policy: AmbientSharePolicy,
  destinations: AmbientShareDestination[],
  /**
   * The device this file came from, when it came from one.
   *
   * Passing it back to its origin is the only destination that can gain nothing, and doing it has a
   * cost: the origin takes its own file as an arrival, restores it under a received name, and offers it
   * on again. A Mac's own generated image came back around carrying its syncId twice, because every hop
   * added one. Onward propagation to a THIRD device is still wanted - it is how a phone reaches another
   * phone the long way - so only the origin is excluded, not every device that already holds it.
   */
  originDeviceId?: string,
): AmbientShareDecision[] {
  return destinations.map((destination) => {
    if (originDeviceId && destination.deviceId === originDeviceId) {
      return {
        destinationId: destination.deviceId,
        action: "skip",
        reason: "destination_is_origin",
      };
    }
    const alwaysSend = syncSharedFileSendMode(file.kind) === "always";
    const rule =
      alwaysSend
        ? {
            source: file.kind,
            destinationId: destination.deviceId,
            mode: "auto" as const,
          }
        : resolveAmbientShareRule(policy, file.kind, destination.deviceId);
    if (!rule || rule.mode === "off") {
      return {
        destinationId: destination.deviceId,
        action: "skip",
        reason: "source_disabled",
      };
    }
    if (!isAdmittedByRule(file, rule)) {
      return {
        destinationId: destination.deviceId,
        action: "skip",
        reason: "document_kind_filtered",
      };
    }
    if (!destination.connected) {
      return alwaysSend || policy.offlineBehavior === "queue"
        ? {
            destinationId: destination.deviceId,
            action: "queue",
            reason: "destination_offline_queued",
          }
        : {
            destinationId: destination.deviceId,
            action: "skip",
            reason: "destination_offline",
          };
    }
    return rule.mode === "ask"
      ? {
          destinationId: destination.deviceId,
          action: "prompt",
          reason: "ask_when_reachable",
        }
      : {
          destinationId: destination.deviceId,
          action: "send",
          reason: "auto_share",
        };
  });
}

export function decideExplicitShare(
  destination: AmbientShareDestination,
): AmbientShareDecision {
  return destination.connected
    ? {
        destinationId: destination.deviceId,
        action: "send",
        reason: "explicit_share",
      }
    : {
        destinationId: destination.deviceId,
        action: "queue",
        reason: "destination_offline_queued",
      };
}

/**
 * Deliveries owed to a device the mesh no longer knows.
 *
 * The delivery ledger is durable and the roster is not: a peer that re-registers arrives as a NEW
 * identity and takes fresh deliveries there, while the departed identity's rows can never settle -
 * on device, a send that had ALREADY completed to the Mac's new identity sat behind a forever-Pending
 * row to its old one. A SAVED but offline device is still known, so store-and-forward is untouched:
 * this names only deliveries whose destination the roster cannot produce at all.
 *
 * ONE rule, per-platform storage: mobile filters its in-memory ledger through this; desktop's
 * `purgeUnpairedDeviceRows` is the same rule spoken in SQL (`device_id NOT IN (roster)`), kept
 * native because the set difference belongs in the query there.
 */
export function orphanedDeliveries<Delivery>(input: {
  deliveries: readonly Delivery[];
  destinationOf: (delivery: Delivery) => string;
  /** Every device the mesh still knows - connected or not. */
  knownDeviceIds: Iterable<string>;
}): Delivery[] {
  const known = new Set(input.knownDeviceIds);
  return input.deliveries.filter(
    (delivery) => !known.has(input.destinationOf(delivery)),
  );
}

/**
 * Sender-side twin of `duplicate_content`: the same logical file placement this device has ALREADY
 * delivered there.
 *
 * The choke every send passes, so the same file cannot be offered to the same device twice under a
 * fresh identity - seven records of one Ollama.dmg, of which the receiver refused six and the sender
 * paid to offer every one. One rule, because the two hosts had answered it from different evidence:
 * the Mac from its completed send history, the phone from an in-memory GRANT. A grant is not a
 * delivery - it is the intention to make one - so the phone suppressed files whose bytes had never
 * left, and re-offered files whose bytes had.
 *
 * The evidence is therefore named here and supplied by the host: what it has FINISHED sending, where
 * that content belonged, and to whom. No hash, no suppression: a file whose identity is unknown is
 * never assumed to be a duplicate.
 */
export interface SharedFileContentPlacement {
  contentHash?: string | null;
  conversationId?: string | null;
  messageId?: string | null;
}

/**
 * Whether two records describe both the same bytes and the same logical attachment placement.
 *
 * Content identity alone is enough for files with no message owner. Once either record belongs to
 * a message, its conversation + message UUIDs are part of the identity: the same PDF attached to a
 * later message reuses content, but it is not the same attachment and must still travel/materialise.
 */
export function sameSharedFileContentPlacement(
  left: SharedFileContentPlacement,
  right: SharedFileContentPlacement,
): boolean {
  if (!left.contentHash || left.contentHash !== right.contentHash) return false;
  const leftHasOwner = Boolean(left.conversationId || left.messageId);
  const rightHasOwner = Boolean(right.conversationId || right.messageId);
  if (!leftHasOwner && !rightHasOwner) return true;
  return (
    leftHasOwner === rightHasOwner &&
    left.conversationId === right.conversationId &&
    left.messageId === right.messageId
  );
}

export function contentAlreadyDelivered(input: {
  contentHash: string | null | undefined;
  conversationId?: string | null;
  messageId?: string | null;
  destinationId: string;
  /** Completed sends: the destination each one went to, and the content that went. */
  completedSends: Iterable<{
    destinationId: string;
    contentHash?: string | null;
    conversationId?: string | null;
    messageId?: string | null;
  }>;
}): boolean {
  if (!input.contentHash) return false;
  for (const send of input.completedSends) {
    if (
      send.destinationId === input.destinationId &&
      sameSharedFileContentPlacement(input, send)
    ) {
      return true;
    }
  }
  return false;
}
