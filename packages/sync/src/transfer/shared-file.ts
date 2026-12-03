import type { FileRequestMessage } from "../types";
import {
  asRecord,
  isPortableTimestamp,
  isSafeFileName,
  isUuid,
  toPortableTimestamp,
} from "./validation";

export const SHARED_FILE_ENTITY = "shared_file";
export const SHARED_FILE_MIME = "application/vnd.offgrid.shared-file";
export const SHARED_FILE_METADATA_VERSION = 1;
export const SHARED_FILE_MAX_METADATA_JSON_BYTES = 16 * 1024;
export const MAX_SHARED_FILE_BYTES = 256 * 1024 * 1024;
export const SHARED_FILE_TEXT_PREVIEW_BYTES = 64 * 1024;
export const SHARED_FILE_PREVIEW_WIDTH = 720;
export const SHARED_FILE_PREVIEW_HEIGHT = 480;

export const SHARED_FILE_KINDS = [
  "screenshot",
  "download",
  "file",
  "generated_media",
  "message_attachment",
] as const;

export type SharedFileKind = (typeof SHARED_FILE_KINDS)[number];
export type SharedFilePreviewKind = "image" | "pdf" | "text" | "unsupported";
export type SharedFilePreviewOrientation =
  "landscape" | "portrait" | "square" | "unknown";

export interface SharedFilePreviewProjection {
  kind: SharedFilePreviewKind;
  status: "ready" | "unavailable" | "unsupported";
  maxTextBytes: number;
  thumbnail: {
    width: number;
    height: number;
    fit: "cover" | "contain";
    orientation: SharedFilePreviewOrientation;
  };
}

export interface SharedFileDescriptor {
  syncId: string;
  kind: SharedFileKind;
  name: string;
  mimeType: string;
  fileSize: number;
  /**
   * sha256 of the file's bytes, hex, stamped ONCE where the file enters the library and carried on
   * the wire ever after. This is the file's identity for de-duplication: syncIds are re-minted by
   * identity churn and names collide, but the same bytes hash the same everywhere. Optional because
   * records that predate it (and peers not yet upgraded) cannot claim one - and a record with no
   * hash makes no duplicate claims either way.
   */
  contentHash?: string;
  createdAt: string;
  conversationId?: string;
  messageId?: string;
  width?: number;
  height?: number;
  durationSeconds?: number;
  metadataJson?: string;
}

export interface SharedFileTransferMetadata extends SharedFileDescriptor {
  type: "offgrid-shared-file";
  version: 1;
}

export interface SharedFileStateFields extends Record<string, unknown> {
  kind: SharedFileKind;
  name: string;
  mime_type: string;
  file_size: number;
  created_at: string;
  content_hash?: string;
  conversation_id?: string;
  message_id?: string;
  width?: number;
  height?: number;
  duration_seconds?: number;
  metadata_json?: string;
}

export type SharedFileControl = SharedFileDescriptor;

const sharedFileKinds = new Set<string>(SHARED_FILE_KINDS);
const previewImageMimeTypes = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/heic",
  "image/avif",
]);
const previewTextMimeTypes = new Set([
  "application/json",
  "application/ld+json",
  "application/xml",
  "application/yaml",
  "application/x-yaml",
]);
const previewTextExtensions = new Set([
  ".txt",
  ".md",
  ".markdown",
  ".json",
  ".jsonl",
  ".csv",
  ".tsv",
  ".xml",
  ".yaml",
  ".yml",
  ".html",
  ".css",
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".py",
  ".sh",
  ".log",
]);

const portableExtension = (name: string): string => {
  const leaf = name.split(/[\\/]/).pop() ?? name;
  const dot = leaf.lastIndexOf(".");
  return dot > 0 ? leaf.slice(dot).toLowerCase() : "";
};

export function projectSharedFilePreview(input: {
  name: string;
  mimeType: string;
  available: boolean;
  width?: number;
  height?: number;
}): SharedFilePreviewProjection {
  const mimeType = input.mimeType.toLowerCase();
  const extension = portableExtension(input.name);
  const kind: SharedFilePreviewKind = previewImageMimeTypes.has(mimeType)
    ? "image"
    : mimeType === "application/pdf" || extension === ".pdf"
      ? "pdf"
      : mimeType.startsWith("text/") ||
          previewTextMimeTypes.has(mimeType) ||
          previewTextExtensions.has(extension)
        ? "text"
        : "unsupported";
  const hasDimensions =
    Number.isFinite(input.width) &&
    Number.isFinite(input.height) &&
    (input.width ?? 0) > 0 &&
    (input.height ?? 0) > 0;
  const orientation: SharedFilePreviewOrientation = !hasDimensions
    ? "unknown"
    : input.width! > input.height!
      ? "landscape"
      : input.height! > input.width!
        ? "portrait"
        : "square";
  return {
    kind,
    status: !input.available
      ? "unavailable"
      : kind === "unsupported"
        ? "unsupported"
        : "ready",
    maxTextBytes: SHARED_FILE_TEXT_PREVIEW_BYTES,
    thumbnail: {
      width: SHARED_FILE_PREVIEW_WIDTH,
      height: SHARED_FILE_PREVIEW_HEIGHT,
      fit: orientation === "landscape" ? "cover" : "contain",
      orientation,
    },
  };
}

const canonicalValue = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonicalValue);
  const record = asRecord(value);
  if (!record) return value;
  return Object.fromEntries(
    Object.keys(record)
      .sort()
      .map((key) => [key, canonicalValue(record[key])]),
  );
};

export function canonicalSharedFileMetadataJson(value: unknown): string {
  const record = asRecord(value);
  if (!record) throw new Error("shared file metadata must be a JSON object");
  const result = JSON.stringify(canonicalValue(record));
  if (
    new TextEncoder().encode(result).byteLength >
    SHARED_FILE_MAX_METADATA_JSON_BYTES
  ) {
    throw new Error("shared file metadata exceeds 16 KB");
  }
  return result;
}

const parseCanonicalMetadataJson = (
  value: unknown,
): string | undefined | null => {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.length === 0) return null;
  if (
    new TextEncoder().encode(value).byteLength >
    SHARED_FILE_MAX_METADATA_JSON_BYTES
  ) {
    return null;
  }
  try {
    const parsed = JSON.parse(value) as unknown;
    return canonicalSharedFileMetadataJson(parsed) === value ? value : null;
  } catch {
    return null;
  }
};

const isMimeType = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length > 0 &&
  value.length <= 127 &&
  /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/i.test(value);

const isFileSize = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

const optionalUuid = (value: unknown): value is string | undefined =>
  value === undefined || isUuid(value);

const optionalDimension = (value: unknown): value is number | undefined =>
  value === undefined ||
  (typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= 100_000);

const optionalDuration = (value: unknown): value is number | undefined =>
  value === undefined ||
  (typeof value === "number" && Number.isFinite(value) && value >= 0);

const stateKeys = new Set([
  "kind",
  "name",
  "mime_type",
  "file_size",
  "created_at",
  "conversation_id",
  "message_id",
  "width",
  "height",
  "duration_seconds",
  "metadata_json",
  "content_hash",
]);

const transferKeys = new Set([
  "type",
  "version",
  "syncId",
  "kind",
  "name",
  "mimeType",
  "fileSize",
  "createdAt",
  "conversationId",
  "messageId",
  "width",
  "height",
  "durationSeconds",
  "metadataJson",
  "contentHash",
]);

/** sha256 hex, or absent. Anything else is not a hash and fails the record rather than sneaking in. */
const optionalSha256 = (value: unknown): value is string | undefined =>
  value === undefined ||
  (typeof value === "string" && /^[0-9a-f]{64}$/.test(value));

const descriptorFrom = (
  syncId: string,
  value: Record<string, unknown>,
  names: "state" | "transfer",
): SharedFileDescriptor | null => {
  const allowedKeys = names === "state" ? stateKeys : transferKeys;
  if (Object.keys(value).some((key) => !allowedKeys.has(key))) return null;
  const kind = value.kind;
  const name = value.name;
  const mimeType = value[names === "state" ? "mime_type" : "mimeType"];
  const fileSize = value[names === "state" ? "file_size" : "fileSize"];
  const createdAt = value[names === "state" ? "created_at" : "createdAt"];
  const conversationId =
    value[names === "state" ? "conversation_id" : "conversationId"];
  const messageId = value[names === "state" ? "message_id" : "messageId"];
  const width = value.width;
  const height = value.height;
  const durationSeconds =
    value[names === "state" ? "duration_seconds" : "durationSeconds"];
  const metadataJson =
    value[names === "state" ? "metadata_json" : "metadataJson"];
  const contentHash =
    value[names === "state" ? "content_hash" : "contentHash"];
  const canonicalMetadata = parseCanonicalMetadataJson(metadataJson);

  if (
    !isUuid(syncId) ||
    typeof kind !== "string" ||
    !sharedFileKinds.has(kind) ||
    !isSafeFileName(name) ||
    !isMimeType(mimeType) ||
    !isFileSize(fileSize) ||
    !isPortableTimestamp(createdAt) ||
    !optionalUuid(conversationId) ||
    !optionalUuid(messageId) ||
    !optionalDimension(width) ||
    !optionalDimension(height) ||
    !optionalDuration(durationSeconds) ||
    !optionalSha256(contentHash) ||
    canonicalMetadata === null ||
    (kind === "message_attachment" && (!conversationId || !messageId))
  ) {
    return null;
  }

  return {
    syncId,
    kind: kind as SharedFileKind,
    name,
    mimeType,
    fileSize,
    createdAt,
    ...(contentHash === undefined ? {} : { contentHash }),
    ...(conversationId ? { conversationId } : {}),
    ...(messageId ? { messageId } : {}),
    ...(width === undefined ? {} : { width }),
    ...(height === undefined ? {} : { height }),
    ...(durationSeconds === undefined ? {} : { durationSeconds }),
    ...(canonicalMetadata === undefined
      ? {}
      : { metadataJson: canonicalMetadata }),
  };
};

/**
 * What a host knows about a file, before the wire's rules are applied to it.
 *
 * The time is loose on purpose: a host holds whatever its own layer handed it, and normalising that
 * is this module's job, not the caller's.
 */
export interface SharedFileDescriptorDraft
  extends Omit<SharedFileDescriptor, "createdAt"> {
  createdAt: string | number;
}

/**
 * The one way to build a descriptor.
 *
 * A descriptor that the receiver will refuse must not be constructible here. Before this, a host
 * assembled the object literal itself and the only thing that ever checked it was the far side: an
 * Android generated image was admitted, stored, published and offered, and the first device to
 * notice the record was malformed was the peer, which answered "invalid shared file transfer
 * metadata" and dropped the transfer. The sender had no idea why, because it had never asked.
 *
 * Validated by the SAME rules that read a descriptor off the wire, so building and parsing cannot
 * drift apart. Returns null when the draft cannot be made portable, which the caller must handle -
 * a file it cannot describe is a file it cannot share.
 */
export function createSharedFileDescriptor(
  draft: SharedFileDescriptorDraft,
): SharedFileDescriptor | null {
  const createdAt = toPortableTimestamp(draft.createdAt);
  return createdAt === undefined
    ? null
    : descriptorFrom(
        draft.syncId,
        transferFieldsOf({ ...draft, createdAt }),
        "transfer",
      );
}

/**
 * Whether a record this device already holds is one a peer can still read.
 *
 * Judged EXACTLY as it stands, with no normalising first. That distinction is the whole point and is
 * easy to lose: a check written as "can this be made portable" answers yes for every record the
 * builder would have fixed, including the ones already stored in the broken form, so nothing is ever
 * re-admitted and the repair reaches new files only.
 *
 * Pure and cheap enough to ask on every scan.
 */
export function isPortableSharedFile(file: SharedFileDescriptor): boolean {
  return descriptorFrom(file.syncId, transferFieldsOf(file), "transfer") !== null;
}

/** The wire's field names and nothing else, so a host's extra keys cannot reach the validator. */
function transferFieldsOf(
  file: SharedFileDescriptor,
): Record<string, unknown> {
  return {
    kind: file.kind,
    name: file.name,
    mimeType: file.mimeType,
    fileSize: file.fileSize,
    createdAt: file.createdAt,
    ...(file.contentHash ? { contentHash: file.contentHash } : {}),
    ...(file.conversationId ? { conversationId: file.conversationId } : {}),
    ...(file.messageId ? { messageId: file.messageId } : {}),
    ...(file.width === undefined ? {} : { width: file.width }),
    ...(file.height === undefined ? {} : { height: file.height }),
    ...(file.durationSeconds === undefined
      ? {}
      : { durationSeconds: file.durationSeconds }),
    ...(file.metadataJson === undefined
      ? {}
      : { metadataJson: file.metadataJson }),
  };
}

export function createSharedFileStateFields(
  file: SharedFileDescriptor,
): SharedFileStateFields {
  return {
    kind: file.kind,
    name: file.name,
    mime_type: file.mimeType,
    file_size: file.fileSize,
    created_at: file.createdAt,
    ...(file.contentHash ? { content_hash: file.contentHash } : {}),
    ...(file.conversationId ? { conversation_id: file.conversationId } : {}),
    ...(file.messageId ? { message_id: file.messageId } : {}),
    ...(file.width === undefined ? {} : { width: file.width }),
    ...(file.height === undefined ? {} : { height: file.height }),
    ...(file.durationSeconds === undefined
      ? {}
      : { duration_seconds: file.durationSeconds }),
    ...(file.metadataJson === undefined
      ? {}
      : { metadata_json: file.metadataJson }),
  };
}

/**
 * Whether a durable file row already contains the winning state control.
 *
 * A host can add a content hash after it receives or indexes legacy bytes. That hash is safe local
 * enrichment when the older winning control did not have one; it must not make startup replay the
 * same file forever. Every field owned by the winner must still match exactly, and a winner that
 * does carry a hash must match that hash.
 */
export function sharedFileStateIsMaterialized(
  file: SharedFileDescriptor,
  winningFields: Record<string, unknown>,
): boolean {
  const materialized = createSharedFileStateFields(file);
  const allowedLocalEnrichment = new Set(["content_hash"]);
  for (const key of Object.keys(materialized)) {
    if (!(key in winningFields) && !allowedLocalEnrichment.has(key)) return false;
  }
  return Object.keys(winningFields).every(
    (key) =>
      key in materialized &&
      JSON.stringify(materialized[key]) === JSON.stringify(winningFields[key]),
  );
}

export function createSharedFileTransferMetadata(
  file: SharedFileDescriptor,
): SharedFileTransferMetadata {
  return {
    type: "offgrid-shared-file",
    version: SHARED_FILE_METADATA_VERSION,
    syncId: file.syncId,
    kind: file.kind,
    name: file.name,
    mimeType: file.mimeType,
    fileSize: file.fileSize,
    createdAt: file.createdAt,
    ...(file.contentHash ? { contentHash: file.contentHash } : {}),
    ...(file.conversationId ? { conversationId: file.conversationId } : {}),
    ...(file.messageId ? { messageId: file.messageId } : {}),
    ...(file.width === undefined ? {} : { width: file.width }),
    ...(file.height === undefined ? {} : { height: file.height }),
    ...(file.durationSeconds === undefined
      ? {}
      : { durationSeconds: file.durationSeconds }),
    ...(file.metadataJson === undefined
      ? {}
      : { metadataJson: file.metadataJson }),
  };
}

export function parseSharedFileControl(
  syncId: string,
  fields: Record<string, unknown>,
): SharedFileControl | null {
  return descriptorFrom(syncId, fields, "state");
}

export function parseSharedFileTransferMetadata(
  request: FileRequestMessage,
): SharedFileTransferMetadata {
  const metadata = asRecord(request.payload.metadata);
  const parsed =
    metadata?.type === "offgrid-shared-file" &&
    metadata.version === SHARED_FILE_METADATA_VERSION &&
    typeof metadata.syncId === "string"
      ? descriptorFrom(metadata.syncId, metadata, "transfer")
      : null;
  if (
    request.payload.mimeType !== SHARED_FILE_MIME ||
    !parsed ||
    parsed.name !== request.payload.fileName ||
    parsed.fileSize !== request.payload.fileSize
  ) {
    throw new Error("invalid shared file transfer metadata");
  }
  return request.payload.metadata as SharedFileTransferMetadata;
}

/**
 * Do these bytes ARE the file this record names? Only the fields that answer that question.
 *
 * The distinction this draws is the whole point. A shared file is described twice - once as a state
 * record, once as the envelope that carries its bytes - and the two are built at different MOMENTS.
 * Some of what they carry cannot change without the bytes changing: the id, the kind, the name, the
 * type, the length. The rest is association and description, and it is edited after the fact: a
 * generated image is written before the message that shows it exists, so its `messageId` is filled in
 * afterwards.
 *
 * Comparing all of it as one lump treated a late `messageId` as evidence of the wrong bytes, and the
 * receiver deleted a file it had already verified against the sender's checksum. The user saw a
 * generated image reach neither phone; the log said the transfer completed. A restart repaired it,
 * because by then both descriptions had settled - which is exactly what made it read as flaky.
 */
export function sharedFileIdentityMismatches(
  metadata: SharedFileTransferMetadata,
  control: SharedFileControl,
): readonly string[] {
  const legacyStoragePrefix = `${control.syncId}-`;
  const portableName = (name: string): string => {
    while (name.startsWith(legacyStoragePrefix)) {
      name = name.slice(legacyStoragePrefix.length);
    }
    return name;
  };
  const comparisons: ReadonlyArray<readonly [string, boolean]> = [
    ["syncId", metadata.syncId === control.syncId],
    ["kind", metadata.kind === control.kind],
    // Older Desktop builds published the private `<syncId>-` storage prefix as part of the wire
    // name. A peer can still retry the same verified bytes under the original portable name.
    ["name", portableName(metadata.name) === portableName(control.name)],
    ["mimeType", metadata.mimeType === control.mimeType],
    ["fileSize", metadata.fileSize === control.fileSize],
  ];
  return comparisons.filter(([, equal]) => !equal).map(([field]) => field);
}

/**
 * The fields that may legitimately differ, and did.
 *
 * Reported, never enforced. The CONTROL is authoritative for all of these - the record is built from
 * it, not from the envelope - so a difference here means the bytes arrived while the file was still
 * being described. Worth a line in the log, never a reason to destroy anything.
 */
export function sharedFileAssociationDrift(
  metadata: SharedFileTransferMetadata,
  control: SharedFileControl,
): readonly string[] {
  const comparisons: ReadonlyArray<readonly [string, boolean]> = [
    // Compared as instants, not strings: the two sides serialise a date differently and always have.
    [
      "createdAt",
      Date.parse(metadata.createdAt) === Date.parse(control.createdAt),
    ],
    ["conversationId", metadata.conversationId === control.conversationId],
    ["messageId", metadata.messageId === control.messageId],
    ["width", metadata.width === control.width],
    ["height", metadata.height === control.height],
    ["durationSeconds", metadata.durationSeconds === control.durationSeconds],
    ["metadataJson", metadata.metadataJson === control.metadataJson],
  ];
  return comparisons.filter(([, equal]) => !equal).map(([field]) => field);
}

/** Every field that differs, identity first. For explaining a decision, not for making one. */
export function sharedFileMetadataControlMismatches(
  metadata: SharedFileTransferMetadata,
  control: SharedFileControl,
): readonly string[] {
  return [
    ...sharedFileIdentityMismatches(metadata, control),
    ...sharedFileAssociationDrift(metadata, control),
  ];
}

/**
 * Whether the staged bytes may be imported under this control.
 *
 * Identity only. The bytes have already been verified against the sender's own checksum and length by
 * the transfer layer; this is the last check that they are the file the record claims, and nothing
 * about who refers to it belongs in that answer.
 */
export function sharedFileMetadataMatchesControl(
  metadata: SharedFileTransferMetadata,
  control: SharedFileControl,
): boolean {
  return sharedFileIdentityMismatches(metadata, control).length === 0;
}
