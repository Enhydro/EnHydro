"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  REMOTE_SEARCH_DEFAULT_LIMIT: () => REMOTE_SEARCH_DEFAULT_LIMIT,
  REMOTE_SEARCH_MAX_LIMIT: () => REMOTE_SEARCH_MAX_LIMIT,
  REMOTE_SEARCH_PATH: () => REMOTE_SEARCH_PATH,
  SEARCH_KB_TOOL: () => SEARCH_KB_TOOL,
  parseRemoteSearchRequest: () => parseRemoteSearchRequest,
  sanitizePromptExcerpt: () => sanitizePromptExcerpt,
  searchRemoteComputer: () => searchRemoteComputer,
  toRemoteSearchResult: () => toRemoteSearchResult,
  withoutChatsOnDevice: () => withoutChatsOnDevice
});
module.exports = __toCommonJS(index_exports);

// src/sanitize.ts
function sanitizePromptExcerpt(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll(/^([ \t]*(?:user|assistant|system|tool|human|ai)[ \t]*:)/gim, "> $1").replaceAll(/^([ \t]*\[(?:source|S?\d+|C\d+)\b)/gim, "> $1");
}

// src/tools.ts
var SEARCH_KB_TOOL = {
  type: "function",
  function: {
    name: "search_knowledge_base",
    description: "Search the current project's knowledge-base documents for passages relevant to the user's question. Cite passages by their [S#] tag.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "What to look up in the knowledge base." }
      },
      required: ["query"]
    }
  }
};

// src/remote-search.ts
var REMOTE_SEARCH_PATH = "/v1/search";
var REMOTE_SEARCH_DEFAULT_LIMIT = 20;
var REMOTE_SEARCH_MAX_LIMIT = 50;
function parseRemoteSearchRequest(body) {
  const value = body && typeof body === "object" ? body : {};
  if (typeof value.query !== "string") return { ok: false, error: "`query` must be a string." };
  const limit = value.limit === void 0 ? REMOTE_SEARCH_DEFAULT_LIMIT : value.limit;
  if (typeof limit !== "number" || !Number.isFinite(limit))
    return { ok: false, error: "`limit` must be a number." };
  if (value.sources !== void 0 && (!Array.isArray(value.sources) || value.sources.some((source) => typeof source !== "string")))
    return { ok: false, error: "`sources` must be a list of strings." };
  return {
    ok: true,
    request: {
      query: value.query.trim(),
      limit: Math.min(REMOTE_SEARCH_MAX_LIMIT, Math.max(1, Math.floor(limit))),
      sources: (value.sources ?? []).filter((source) => source.trim())
    }
  };
}
function toRemoteSearchResult(hit) {
  return {
    id: hit.key,
    title: hit.title,
    snippet: hit.snippet,
    kind: hit.kind,
    source: hit.surface,
    timestamp: hit.ts || 0,
    // A chat hit's url is its conversation id, which a synced phone shares.
    deepLinkId: hit.kind === "chat" && hit.url ? hit.url : hit.key
  };
}
function withoutChatsOnDevice(results, chatsOnDevice) {
  return results.filter((result) => !(result.kind === "chat" && chatsOnDevice.has(result.deepLinkId)));
}
function parseResult(value) {
  const item = value && typeof value === "object" ? value : null;
  if (!item || typeof item.id !== "string" || !item.id) return null;
  const text = (field) => typeof field === "string" ? field : "";
  return {
    id: item.id,
    title: text(item.title),
    snippet: text(item.snippet),
    kind: text(item.kind),
    source: text(item.source),
    timestamp: typeof item.timestamp === "number" && Number.isFinite(item.timestamp) ? item.timestamp : 0,
    deepLinkId: text(item.deepLinkId) || item.id
  };
}
function isAbort(error, signal) {
  return !!signal?.aborted || error instanceof Error && error.name === "AbortError";
}
async function searchRemoteComputer(input) {
  let base = input.endpoint;
  while (base.endsWith("/")) base = base.slice(0, -1);
  if (base.endsWith("/v1")) base = base.slice(0, -3);
  let response;
  try {
    response = await input.fetch(`${base}${REMOTE_SEARCH_PATH}`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", ...input.headers },
      body: JSON.stringify({
        query: input.query,
        limit: input.limit ?? REMOTE_SEARCH_DEFAULT_LIMIT,
        ...input.sources?.length ? { sources: input.sources } : {}
      }),
      ...input.signal ? { signal: input.signal } : {}
    });
  } catch (error) {
    if (isAbort(error, input.signal)) throw error;
    return { status: "unreachable" };
  }
  if (response.status === 401 || response.status === 403) return { status: "unauthorized" };
  if (response.status === 402) return { status: "pro-required" };
  if (response.status === 404) return { status: "unsupported" };
  let body;
  try {
    body = await response.json();
  } catch (error) {
    if (isAbort(error, input.signal)) throw error;
    body = null;
  }
  if (!response.ok) {
    const error = body?.error;
    return {
      status: "failed",
      message: typeof error?.message === "string" ? error.message : `HTTP ${response.status}`
    };
  }
  const data = body?.data;
  if (!Array.isArray(data)) return { status: "failed", message: "Unexpected answer from the computer." };
  return {
    status: "ok",
    results: data.map(parseResult).filter((result) => !!result)
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  REMOTE_SEARCH_DEFAULT_LIMIT,
  REMOTE_SEARCH_MAX_LIMIT,
  REMOTE_SEARCH_PATH,
  SEARCH_KB_TOOL,
  parseRemoteSearchRequest,
  sanitizePromptExcerpt,
  searchRemoteComputer,
  toRemoteSearchResult,
  withoutChatsOnDevice
});
