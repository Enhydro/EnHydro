import type { FileRequestMessage } from "../types";
import {
  asRecord,
  isPortableTimestamp,
  isPortableProjectId,
  isSafeFileName,
  isUuid,
} from "./validation";

export const KNOWLEDGE_DOCUMENT_ENTITY = "knowledge_document";
export const KNOWLEDGE_DOCUMENT_MIME =
  "application/vnd.offgrid.knowledge-document";
/**
 * Knowledge-base files move in chunks written at offsets (never whole in memory) and are read page
 * by page on arrival, so they get the same ceiling as chat attachments (MAX_SHARED_FILE_BYTES).
 */
export const MAX_KNOWLEDGE_DOCUMENT_BYTES = 256 * 1024 * 1024;

export interface KnowledgeDocumentDescriptor {
  syncId: string;
  projectId: string;
  name: string;
  createdAt: string;
  enabled: boolean;
}

export interface KnowledgeDocumentTransferMetadata extends KnowledgeDocumentDescriptor {
  type: "offgrid-knowledge-document";
  version: 1;
}

export interface KnowledgeDocumentStateFields extends Record<string, unknown> {
  project_id: string;
  name: string;
  created_at: string;
  enabled: 0 | 1;
}

export type KnowledgeDocumentControl = KnowledgeDocumentDescriptor;

export function createKnowledgeDocumentTransferMetadata(
  document: KnowledgeDocumentDescriptor,
): KnowledgeDocumentTransferMetadata {
  return {
    type: "offgrid-knowledge-document",
    version: 1,
    syncId: document.syncId,
    projectId: document.projectId,
    name: document.name,
    createdAt: document.createdAt,
    enabled: document.enabled,
  };
}

export function createKnowledgeDocumentStateFields(
  document: KnowledgeDocumentDescriptor,
): KnowledgeDocumentStateFields {
  return {
    project_id: document.projectId,
    name: document.name,
    created_at: document.createdAt,
    enabled: document.enabled ? 1 : 0,
  };
}

/** Admit one LWW knowledge-document record before a host coordinator observes it. */
export function parseKnowledgeDocumentControl(
  syncId: string,
  fields: Record<string, unknown>,
): KnowledgeDocumentControl | null {
  if (
    !isUuid(syncId) ||
    !isPortableProjectId(fields.project_id) ||
    !isSafeFileName(fields.name) ||
    !isPortableTimestamp(fields.created_at) ||
    (fields.enabled !== 0 && fields.enabled !== 1)
  ) {
    return null;
  }
  return {
    syncId,
    projectId: fields.project_id,
    name: fields.name,
    createdAt: fields.created_at,
    enabled: fields.enabled === 1,
  };
}

/**
 * Whether verified bytes describe the same immutable source as the winning state record.
 * `enabled` is excluded because a later LWW control update owns that mutable lifecycle flag.
 */
/**
 * Do these bytes ARE the document this record names?
 *
 * The sync id, and nothing else. A document's bytes are bound to the envelope that carried them by
 * two checks that happen elsewhere and are not relaxed here: the transfer layer verifies length and
 * checksum against the request, and `parseKnowledgeDocumentTransferMetadata` refuses an envelope
 * whose `name` disagrees with its own `payload.fileName`. What remains is the id, which is what ties
 * a verified file to the record that expects it.
 */
export function knowledgeDocumentIdentityMismatches(
  metadata: KnowledgeDocumentTransferMetadata,
  control: KnowledgeDocumentControl,
): readonly string[] {
  return metadata.syncId === control.syncId ? [] : ["syncId"];
}

/**
 * What may legitimately differ, and did. Reported, never enforced.
 *
 * A document is DESCRIBED after it exists: it gets renamed, moved to another project, switched off.
 * Any of those can happen while its bytes are in flight, and comparing them as proof of identity
 * deleted a file the receiver had already verified - the same fault that lost generated images,
 * with a narrower trigger. Every field here is taken from the CONTROL at import (`indexSyncedDocument`
 * reads `control.projectId` and `control.name`), so the newer description already wins.
 */
export function knowledgeDocumentAssociationDrift(
  metadata: KnowledgeDocumentTransferMetadata,
  control: KnowledgeDocumentControl,
): readonly string[] {
  const comparisons: ReadonlyArray<readonly [string, boolean]> = [
    ["projectId", metadata.projectId === control.projectId],
    ["name", metadata.name === control.name],
    // Compared as instants, not strings: two hosts serialise a date differently and always have.
    [
      "createdAt",
      Date.parse(metadata.createdAt) === Date.parse(control.createdAt),
    ],
    ["enabled", metadata.enabled === control.enabled],
  ];
  return comparisons.filter(([, equal]) => !equal).map(([field]) => field);
}

/** Every field that differs, identity first. For explaining a decision, not for making one. */
export function knowledgeDocumentControlMismatches(
  metadata: KnowledgeDocumentTransferMetadata,
  control: KnowledgeDocumentControl,
): readonly string[] {
  return [
    ...knowledgeDocumentIdentityMismatches(metadata, control),
    ...knowledgeDocumentAssociationDrift(metadata, control),
  ];
}

/** Whether the staged bytes may be imported under this control. Identity only. */
export function knowledgeDocumentMetadataMatchesControl(
  metadata: KnowledgeDocumentTransferMetadata,
  control: KnowledgeDocumentControl,
): boolean {
  return knowledgeDocumentIdentityMismatches(metadata, control).length === 0;
}

/**
 * Admit knowledge-document transfer metadata at the shared wire boundary.
 *
 * Source bytes are portable; local paths, database row ids, chunks, and embeddings are not. Each
 * host indexes the verified source through its own RAG owner under the stable sync/project UUIDs.
 */
export function parseKnowledgeDocumentTransferMetadata(
  request: FileRequestMessage,
): KnowledgeDocumentTransferMetadata {
  const metadata = asRecord(request.payload.metadata);
  const checks: ReadonlyArray<readonly [string, boolean]> = [
    ["mimeType", request.payload.mimeType === KNOWLEDGE_DOCUMENT_MIME],
    ["type", metadata?.type === "offgrid-knowledge-document"],
    ["version", metadata?.version === 1],
    ["syncId", isUuid(metadata?.syncId)],
    ["projectId", isPortableProjectId(metadata?.projectId)],
    ["name", isSafeFileName(metadata?.name) && metadata?.name === request.payload.fileName],
    ["createdAt", isPortableTimestamp(metadata?.createdAt)],
    ["enabled", typeof metadata?.enabled === "boolean"],
  ];
  const failed = checks.filter(([, ok]) => !ok).map(([field]) => field);
  if (failed.length > 0) {
    // Name the fields, so a refused document says what to fix instead of only that it was refused.
    throw new Error(
      `invalid knowledge document transfer metadata (${failed.join(", ")})`,
    );
  }
  return request.payload.metadata as KnowledgeDocumentTransferMetadata;
}
