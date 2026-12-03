/** What a knowledge-base file is, which decides how its text is extracted. */
type MediaKind = 'text' | 'pdf' | 'docx' | 'audio' | 'video' | 'image';
/** A workspace: a named container scoping chat threads + a knowledge base. */
interface Project {
    id: string;
    name: string;
    description: string;
    systemPrompt: string;
    icon?: string;
    createdAt: string;
    updatedAt: string;
}
/** A file added to a project's knowledge base. */
interface RagDocument {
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

/**
 * Make retrieved text safe to place inside a prompt as data. Angle brackets and ampersands are
 * escaped (so excerpts cannot open or close prompt tags, but code and math stay readable), and
 * lines that look like conversation turns or source headers are quoted so an excerpt cannot
 * fake a new turn or a citation.
 */
declare function sanitizePromptExcerpt(text: string): string;

declare const SEARCH_KB_TOOL: {
    type: "function";
    function: {
        name: string;
        description: string;
        parameters: {
            type: string;
            properties: {
                query: {
                    type: string;
                    description: string;
                };
            };
            required: string[];
        };
    };
};

declare const REMOTE_SEARCH_PATH = "/v1/search";
declare const REMOTE_SEARCH_DEFAULT_LIMIT = 20;
declare const REMOTE_SEARCH_MAX_LIMIT = 50;
interface RemoteSearchRequest {
    query: string;
    limit: number;
    /** Desktop sources to keep (e.g. "Chat", "Meeting", an app name); empty keeps everything. */
    sources: string[];
}
/** One ranked result, best first. */
interface RemoteSearchResult {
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
interface RemoteSearchResponse {
    object: 'list';
    data: RemoteSearchResult[];
}
/** Read a request body. Returns the request, or the reason it cannot run. */
declare function parseRemoteSearchRequest(body: unknown): {
    ok: true;
    request: RemoteSearchRequest;
} | {
    ok: false;
    error: string;
};
/** Desktop's universal-search result, as much of it as the wire carries. */
interface UniversalSearchHit {
    key: string;
    kind: string;
    title: string;
    snippet: string;
    surface: string;
    url: string | null;
    ts: number;
}
declare function toRemoteSearchResult(hit: UniversalSearchHit): RemoteSearchResult;
/** The computer's results minus the chats this device already lists: a synced chat shows once, in
 *  the device's own results. Order is kept. */
declare function withoutChatsOnDevice(results: readonly RemoteSearchResult[], chatsOnDevice: ReadonlySet<string>): RemoteSearchResult[];
/** What a search of the computer came to; each failure names what fixes it. */
type RemoteSearchOutcome = {
    status: 'ok';
    results: RemoteSearchResult[];
}
/** The saved key was refused: pair again. */
 | {
    status: 'unauthorized';
}
/** Search on Desktop needs Off Grid AI Pro. */
 | {
    status: 'pro-required';
}
/** The Desktop is older than this route: update it. */
 | {
    status: 'unsupported';
}
/** No answer: the computer is off, asleep or on another network. */
 | {
    status: 'unreachable';
} | {
    status: 'failed';
    message: string;
};
interface RemoteSearchClientInput {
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
/** Search the paired computer. Never times out on its own: Desktop answers when it is done. */
declare function searchRemoteComputer(input: RemoteSearchClientInput): Promise<RemoteSearchOutcome>;

export { type MediaKind, type Project, REMOTE_SEARCH_DEFAULT_LIMIT, REMOTE_SEARCH_MAX_LIMIT, REMOTE_SEARCH_PATH, type RagDocument, type RemoteSearchClientInput, type RemoteSearchOutcome, type RemoteSearchRequest, type RemoteSearchResponse, type RemoteSearchResult, SEARCH_KB_TOOL, type UniversalSearchHit, parseRemoteSearchRequest, sanitizePromptExcerpt, searchRemoteComputer, toRemoteSearchResult, withoutChatsOnDevice };
