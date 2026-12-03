// @offgrid/rag — project types, the knowledge-base tool schema and prompt sanitising. Every
// document (chat attachment or knowledge-base file) is read, indexed and searched by the document
// engine in `@offgrid/rag/documents`.

export type { MediaKind, Project, RagDocument } from './types';
export { sanitizePromptExcerpt } from './sanitize';
export { SEARCH_KB_TOOL } from './tools';
export {
  REMOTE_SEARCH_DEFAULT_LIMIT,
  REMOTE_SEARCH_MAX_LIMIT,
  REMOTE_SEARCH_PATH,
  parseRemoteSearchRequest,
  searchRemoteComputer,
  toRemoteSearchResult,
  withoutChatsOnDevice,
} from './remote-search';
export type {
  RemoteSearchClientInput,
  RemoteSearchOutcome,
  RemoteSearchRequest,
  RemoteSearchResponse,
  RemoteSearchResult,
  UniversalSearchHit,
} from './remote-search';
