// Search a paired Off Grid AI Desktop from another device (the phone). Desktop serves
// `POST /v1/search` over its universal search; this file owns the wire contract both sides use:
// the request rules, the result shape, and the client that turns every answer into one outcome a
// screen can show. The ranking is Desktop's own; a client keeps the order it receives.

export const REMOTE_SEARCH_PATH = '/v1/search';
export const REMOTE_SEARCH_DEFAULT_LIMIT = 20;
export const REMOTE_SEARCH_MAX_LIMIT = 50;

export interface RemoteSearchRequest {
  query: string;
  limit: number;
  /** Desktop sources to keep (e.g. "Chat", "Meeting", an app name); empty keeps everything. */
  sources: string[];
}

/** One ranked result, best first. */
export interface RemoteSearchResult {
  /** Stable across searches (Desktop's record key). */
  id: string;
  title: string;
  snippet: string;
  /** What the result is: 'chat', 'meeting', 'doc', 'screen', 'message', 'action', 'entity'... */
  kind: string;
  /** Where it came from, as Desktop names it ("Chat", "Meeting", an app name). */
  source: string;
  /** Epoch milliseconds; 0 when unknown. */
  timestamp: number;
  /** What opens it: a chat's conversation id (shared with synced devices), else the id. */
  deepLinkId: string;
}

export interface RemoteSearchResponse {
  object: 'list';
  data: RemoteSearchResult[];
}

/** Read a request body. Returns the request, or the reason it cannot run. */
export function parseRemoteSearchRequest(
  body: unknown,
): { ok: true; request: RemoteSearchRequest } | { ok: false; error: string } {
  const value = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  if (typeof value.query !== 'string') return { ok: false, error: '`query` must be a string.' };
  const limit = value.limit === undefined ? REMOTE_SEARCH_DEFAULT_LIMIT : value.limit;
  if (typeof limit !== 'number' || !Number.isFinite(limit))
    return { ok: false, error: '`limit` must be a number.' };
  if (
    value.sources !== undefined &&
    (!Array.isArray(value.sources) || value.sources.some((source) => typeof source !== 'string'))
  )
    return { ok: false, error: '`sources` must be a list of strings.' };
  return {
    ok: true,
    request: {
      query: value.query.trim(),
      limit: Math.min(REMOTE_SEARCH_MAX_LIMIT, Math.max(1, Math.floor(limit))),
      sources: ((value.sources as string[] | undefined) ?? []).filter((source) => source.trim()),
    },
  };
}

/** Desktop's universal-search result, as much of it as the wire carries. */
export interface UniversalSearchHit {
  key: string;
  kind: string;
  title: string;
  snippet: string;
  surface: string;
  url: string | null;
  ts: number;
}

export function toRemoteSearchResult(hit: UniversalSearchHit): RemoteSearchResult {
  return {
    id: hit.key,
    title: hit.title,
    snippet: hit.snippet,
    kind: hit.kind,
    source: hit.surface,
    timestamp: hit.ts || 0,
    // A chat hit's url is its conversation id, which a synced phone shares.
    deepLinkId: hit.kind === 'chat' && hit.url ? hit.url : hit.key,
  };
}

/** The computer's results minus the chats this device already lists: a synced chat shows once, in
 *  the device's own results. Order is kept. */
export function withoutChatsOnDevice(
  results: readonly RemoteSearchResult[],
  chatsOnDevice: ReadonlySet<string>,
): RemoteSearchResult[] {
  return results.filter((result) => !(result.kind === 'chat' && chatsOnDevice.has(result.deepLinkId)));
}

function parseResult(value: unknown): RemoteSearchResult | null {
  const item = value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
  if (!item || typeof item.id !== 'string' || !item.id) return null;
  const text = (field: unknown): string => (typeof field === 'string' ? field : '');
  return {
    id: item.id,
    title: text(item.title),
    snippet: text(item.snippet),
    kind: text(item.kind),
    source: text(item.source),
    timestamp: typeof item.timestamp === 'number' && Number.isFinite(item.timestamp) ? item.timestamp : 0,
    deepLinkId: text(item.deepLinkId) || item.id,
  };
}

/** What a search of the computer came to; each failure names what fixes it. */
export type RemoteSearchOutcome =
  | { status: 'ok'; results: RemoteSearchResult[] }
  /** The saved key was refused: pair again. */
  | { status: 'unauthorized' }
  /** Search on Desktop needs Off Grid AI Pro. */
  | { status: 'pro-required' }
  /** The Desktop is older than this route: update it. */
  | { status: 'unsupported' }
  /** No answer: the computer is off, asleep or on another network. */
  | { status: 'unreachable' }
  | { status: 'failed'; message: string };

export interface RemoteSearchClientInput {
  /** The paired gateway's base URL, with or without a trailing `/v1`. */
  endpoint: string;
  query: string;
  limit?: number;
  sources?: string[];
  /** Authorization and any other headers the host's transport policy adds. */
  headers?: Record<string, string>;
  /** Aborted when a newer search replaces this one; the abort is rethrown, not an outcome. */
  signal?: AbortSignal;
  fetch: (url: string, init: RequestInit) => Promise<Response>;
}

function isAbort(error: unknown, signal?: AbortSignal): boolean {
  return !!signal?.aborted || (error instanceof Error && error.name === 'AbortError');
}

/** Search the paired computer. Never times out on its own: Desktop answers when it is done. */
export async function searchRemoteComputer(input: RemoteSearchClientInput): Promise<RemoteSearchOutcome> {
  let base = input.endpoint;
  while (base.endsWith('/')) base = base.slice(0, -1);
  if (base.endsWith('/v1')) base = base.slice(0, -3);
  let response: Response;
  try {
    response = await input.fetch(`${base}${REMOTE_SEARCH_PATH}`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...input.headers },
      body: JSON.stringify({
        query: input.query,
        limit: input.limit ?? REMOTE_SEARCH_DEFAULT_LIMIT,
        ...(input.sources?.length ? { sources: input.sources } : {}),
      }),
      ...(input.signal ? { signal: input.signal } : {}),
    });
  } catch (error) {
    if (isAbort(error, input.signal)) throw error;
    return { status: 'unreachable' };
  }
  if (response.status === 401 || response.status === 403) return { status: 'unauthorized' };
  if (response.status === 402) return { status: 'pro-required' };
  if (response.status === 404) return { status: 'unsupported' };
  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    if (isAbort(error, input.signal)) throw error;
    body = null;
  }
  if (!response.ok) {
    const error = (body as { error?: { message?: unknown } } | null)?.error;
    return {
      status: 'failed',
      message: typeof error?.message === 'string' ? error.message : `HTTP ${response.status}`,
    };
  }
  const data = (body as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return { status: 'failed', message: 'Unexpected answer from the computer.' };
  return {
    status: 'ok',
    results: data.map(parseResult).filter((result): result is RemoteSearchResult => !!result),
  };
}
