// Projects and their knowledge-base files, one shape for desktop and mobile. A file's text is
// indexed by the document engine (`@offgrid/rag/documents`) under its content hash.

/** What a knowledge-base file is, which decides how its text is extracted. */
export type MediaKind = 'text' | 'pdf' | 'docx' | 'audio' | 'video' | 'image';

/** A workspace: a named container scoping chat threads + a knowledge base. */
export interface Project {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  icon?: string;
  createdAt: string;
  updatedAt: string;
}

/** A file added to a project's knowledge base. */
export interface RagDocument {
  id: number;
  /** Stable RFC 4122 identity used across devices. The integer id remains local-only. */
  syncId: string;
  projectId: string;
  name: string;
  path: string;
  size: number;
  kind: MediaKind;
  createdAt: string;
  enabled: boolean;
  /** SHA-256 of the file: its identity in the document index. Unset until the file is hashed. */
  documentId?: string;
}
