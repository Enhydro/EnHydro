/**
 * Web search, the same on every device: which providers answer a search, in what order, and how each
 * answer becomes results. The apps bring `fetch` and the stored key; this owns everything else.
 *
 * Built in (free, no key): DuckDuckGo Lite, then Bing's RSS feed, then Brave's results page. Bing's feed
 * often answers with pages unrelated to the query (Nov 2026: "best local llm for iphone" gave WhatsApp Web),
 * so its answer counts only when a result mentions a word of the query. Scripted requests to Brave's page
 * get HTTP 429 and a captcha, so it is asked last.
 * A person can also point search at their own SearXNG server or use their own Brave Search API or Tavily
 * key. A chosen provider is asked first; when it does not answer, the built-in search steps in, so a
 * wrong address or a spent key never leaves the model without the web.
 */

export type WebSearchProviderId =
  | 'builtin'
  | 'searxng'
  | 'brave'
  | 'tavily'
  | 'exa'
  | 'serper'
  | 'jina'
  | 'kagi'
  | 'perplexity'
  | 'serpapi'
  | 'searchapi'
  | 'youcom'
  | 'linkup'
  | 'mojeek'
  | 'serpstack'
  | 'ollama'
  | 'bocha'

export interface WebSearchSettings {
  provider: WebSearchProviderId
  /** The SearXNG server's address, for provider `searxng`. */
  searxngUrl?: string
}

export interface WebSearchResult {
  title: string
  url: string
  snippet: string
}

export type WebSearchFetch = (
  url: string,
  init?: RequestInit
) => Promise<Pick<Response, 'status' | 'text'>>

export interface WebSearchEnv {
  fetch: WebSearchFetch
  settings?: WebSearchSettings
  /** The key for provider `brave` or `tavily`. */
  apiKey?: string | null
  timeoutMs?: number
  /** Told about each provider that did not answer, for the app's log. */
  onRefused?: (provider: string, reason: string) => void
}

export const DEFAULT_WEB_SEARCH_SETTINGS: WebSearchSettings = { provider: 'builtin' }

/** What each choice is called and says, in the settings of every app. */
export const WEB_SEARCH_PROVIDERS: readonly {
  id: WebSearchProviderId
  label: string
  detail: string
  needs: 'nothing' | 'address' | 'key'
}[] = [
  { id: 'builtin', label: 'Built in', detail: 'Free. No account or key.', needs: 'nothing' },
  {
    id: 'searxng',
    label: 'Your SearXNG server',
    detail: 'Private search on a server you run.',
    needs: 'address'
  },
  {
    id: 'brave',
    label: 'Brave Search API',
    detail: 'Your key from api-dashboard.search.brave.com.',
    needs: 'key'
  },
  { id: 'tavily', label: 'Tavily', detail: 'Your key from app.tavily.com.', needs: 'key' },
  { id: 'exa', label: 'Exa', detail: 'Your key from dashboard.exa.ai.', needs: 'key' },
  {
    id: 'serper',
    label: 'Serper',
    detail: 'Google results. Your key from serper.dev.',
    needs: 'key'
  },
  { id: 'jina', label: 'Jina', detail: 'Your key from jina.ai.', needs: 'key' },
  { id: 'kagi', label: 'Kagi', detail: 'Your key from kagi.com/settings/api.', needs: 'key' },
  {
    id: 'perplexity',
    label: 'Perplexity',
    detail: 'Your key from perplexity.ai/settings/api.',
    needs: 'key'
  },
  {
    id: 'serpapi',
    label: 'SerpApi',
    detail: 'Google results. Your key from serpapi.com.',
    needs: 'key'
  },
  {
    id: 'searchapi',
    label: 'SearchApi',
    detail: 'Google results. Your key from searchapi.io.',
    needs: 'key'
  },
  { id: 'youcom', label: 'You.com', detail: 'Your key from api.you.com.', needs: 'key' },
  { id: 'linkup', label: 'Linkup', detail: 'Your key from app.linkup.so.', needs: 'key' },
  {
    id: 'mojeek',
    label: 'Mojeek',
    detail: 'Its own index, no tracking. Your key from mojeek.com.',
    needs: 'key'
  },
  {
    id: 'serpstack',
    label: 'Serpstack',
    detail: 'Google results. Your key from serpstack.com.',
    needs: 'key'
  },
  {
    id: 'ollama',
    label: 'Ollama web search',
    detail: 'Your key from ollama.com/settings/keys.',
    needs: 'key'
  },
  { id: 'bocha', label: 'Bocha', detail: 'Your key from open.bochaai.com.', needs: 'key' }
]

/** What a provider needs before it can search: nothing, a server address, or a key. */
export function webSearchNeeds(provider: WebSearchProviderId): 'nothing' | 'address' | 'key' {
  return WEB_SEARCH_PROVIDERS.find((p) => p.id === provider)?.needs ?? 'nothing'
}

export const WEB_SEARCH_COPY = {
  title: 'Web search',
  intro: 'Where searches go when a model looks something up.',
  fallback: 'If it does not answer, the built-in search steps in.',
  addressLabel: 'Server address',
  addressPlaceholder: 'https://search.example.com',
  keyLabel: 'API key',
  keyPlaceholder: 'Paste your key',
  keySaved: 'Key saved on this device',
  replaceKey: 'Replace key',
  removeKey: 'Remove key',
  test: 'Test',
  testing: 'Testing…',
  works: 'Works',
  failed: 'Did not answer',
  needsAddress: 'Add the server address first.',
  needsKey: 'Add your key first.'
} as const

/** Why a provider did not answer, as the Test result shows it. */
export const WEB_SEARCH_REASONS = {
  refused: 'the key or server refused the request',
  tooMany: 'too many searches, try again soon',
  late: 'no answer in time',
  botCheck: 'a bot check',
  unrelated: 'results unrelated to the search',
  unreachable: 'could not reach it'
} as const

const DEFAULT_TIMEOUT_MS = 8000
const PLAIN_AGENT = 'Mozilla/5.0'
const BROWSER_AGENT =
  'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'

interface Provider {
  name: string
  request(query: string): { url: string; init: RequestInit }
  parse(body: string): WebSearchResult[]
  /** Its results are trusted only when one of them mentions a word of the query. */
  checkRelevance?: boolean
}

/** Raised when no provider answered: the search failed, which is not the same as the web having nothing. */
export class WebSearchUnavailableError extends Error {
  constructor(readonly reasons: string[]) {
    super(`Web search is unavailable right now (${reasons[reasons.length - 1] ?? 'no answer'}).`)
    this.name = 'WebSearchUnavailableError'
  }
}

// ---- text helpers -------------------------------------------------------------------------------

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' '
}

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (entity, body: string) => {
    if (body.startsWith('#x')) return String.fromCodePoint(Number.parseInt(body.slice(2), 16))
    if (body.startsWith('#')) return String.fromCodePoint(Number(body.slice(1)))
    return NAMED_ENTITIES[body] ?? entity
  })
}

function stripTags(html: string): string {
  let out = ''
  let inTag = false
  for (const ch of html) {
    if (ch === '<') inTag = true
    else if (ch === '>') inTag = false
    else if (!inTag) out += ch
  }
  return out
}

/** Plain text from a fragment. RSS escapes the markup inside it (&lt;b&gt;), so decode before stripping. */
function textOf(fragment: string): string {
  return decodeEntities(stripTags(decodeEntities(fragment)))
    .replace(/\s+/g, ' ')
    .trim()
}

// ---- parsers ------------------------------------------------------------------------------------

export function parseBingRss(xml: string): WebSearchResult[] {
  const results: WebSearchResult[] = []
  for (const item of xml.split('<item>').slice(1)) {
    const title = /<title>([\s\S]*?)<\/title>/i.exec(item)?.[1]
    const url = /<link>([\s\S]*?)<\/link>/i.exec(item)?.[1]
    if (!title || !url) continue
    const description = /<description>([\s\S]*?)<\/description>/i.exec(item)?.[1] ?? ''
    results.push({ title: textOf(title), url: textOf(url), snippet: textOf(description) })
  }
  return results
}

export function parseDuckDuckGoLite(html: string): WebSearchResult[] {
  const links = [
    ...html.matchAll(
      /<a[^>]*href="(https?:\/\/[^"]+)"[^>]*class='result-link'[^>]*>([\s\S]*?)<\/a>/g
    )
  ]
  const snippets = [...html.matchAll(/class='result-snippet'[^>]*>([\s\S]*?)<\/td>/g)]
  return links.map((m, i) => ({
    title: textOf(m[2] ?? ''),
    url: decodeEntities(m[1] ?? ''),
    snippet: snippets[i] ? textOf(snippets[i]![1] ?? '') : ''
  }))
}

export function parseBravePage(html: string): WebSearchResult[] {
  const results: WebSearchResult[] = []
  for (const block of html.split(/class="result-wrapper/).slice(1)) {
    const url = /<a[^>]*href="(https?:\/\/[^"]+)"/.exec(block)?.[1]
    const title =
      /class="[^"]*title[^"]*"[^>]*>([^<]+)</.exec(block)?.[1] ??
      /<a[^>]*href="https?:\/\/[^"]*"[^>]*>\s*<span[^>]*>([^<]+)/.exec(block)?.[1]
    const snippet = braveSnippet(block)
    if (!title && !snippet) continue
    results.push({
      title: title ? textOf(title) : '(no title)',
      url: url ? decodeEntities(url) : '',
      snippet: snippet ? textOf(snippet) : ''
    })
  }
  return results.length ? results : parseBraveLinks(html)
}

/** The description by name first: a snippet-title span comes before it in the block. */
function braveSnippet(block: string): string | undefined {
  return (
    /class="snippet-description[^"]*"[^>]*>([\s\S]*?)<\/p>/.exec(block)?.[1] ??
    /class="snippet[^"]*"[^>]*>([\s\S]*?)<\/p>/.exec(block)?.[1] ??
    /class="snippet[^"]*"[^>]*>([\s\S]*?)<\/span>/.exec(block)?.[1]
  )
}

/** Brave's older markup: any outbound link with a real title. */
function parseBraveLinks(html: string): WebSearchResult[] {
  const results: WebSearchResult[] = []
  for (const m of html.matchAll(
    /<a[^>]*href="(https?:\/\/(?!search\.brave)[^"]*)"[^>]*>([^<]{10,})<\/a>/g
  )) {
    const title = textOf(m[2] ?? '')
    if (!title.includes('Brave'))
      results.push({ title, url: decodeEntities(m[1] ?? ''), snippet: '' })
  }
  return results
}

function parseJson<T>(body: string): T | null {
  try {
    return JSON.parse(body) as T
  } catch {
    return null
  }
}

export function parseSearxng(body: string): WebSearchResult[] {
  const data = parseJson<{ results?: { title?: string; url?: string; content?: string }[] }>(body)
  return (data?.results ?? [])
    .filter((r) => r.url && r.title)
    .map((r) => ({ title: textOf(r.title!), url: r.url!, snippet: textOf(r.content ?? '') }))
}

export function parseBraveApi(body: string): WebSearchResult[] {
  const data = parseJson<{
    web?: { results?: { title?: string; url?: string; description?: string }[] }
  }>(body)
  return (data?.web?.results ?? [])
    .filter((r) => r.url && r.title)
    .map((r) => ({ title: textOf(r.title!), url: r.url!, snippet: textOf(r.description ?? '') }))
}

export function parseTavily(body: string): WebSearchResult[] {
  const data = parseJson<{ results?: { title?: string; url?: string; content?: string }[] }>(body)
  return (data?.results ?? [])
    .filter((r) => r.url && r.title)
    .map((r) => ({ title: textOf(r.title!), url: r.url!, snippet: textOf(r.content ?? '') }))
}

// ---- providers ----------------------------------------------------------------------------------

const BUILT_IN: readonly Provider[] = [
  {
    name: 'duckduckgo',
    request: (q) => ({
      url: 'https://lite.duckduckgo.com/lite/',
      init: {
        method: 'POST',
        headers: { 'User-Agent': PLAIN_AGENT, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `q=${encodeURIComponent(q)}`
      }
    }),
    parse: parseDuckDuckGoLite
  },
  {
    name: 'bing',
    request: (q) => ({
      url: `https://www.bing.com/search?format=rss&q=${encodeURIComponent(q)}`,
      init: { headers: { 'User-Agent': PLAIN_AGENT, Accept: 'application/rss+xml' } }
    }),
    parse: parseBingRss,
    checkRelevance: true
  },
  {
    name: 'brave',
    request: (q) => ({
      url: `https://search.brave.com/search?q=${encodeURIComponent(q)}&source=web`,
      init: { headers: { 'User-Agent': BROWSER_AGENT, Accept: 'text/html' } }
    }),
    parse: parseBravePage
  }
]

/** A server address as typed: scheme added when missing, trailing slashes and a pasted /search dropped. */
export function normalizeSearxngUrl(raw: string): string {
  let url = raw.trim()
  if (!url) return ''
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`
  return url.replace(/\/+$/, '').replace(/\/search$/i, '')
}

/** The parts of the providers' JSON answers that lead to their result lists. */
interface ApiAnswer {
  results?: { web?: unknown }
  sources?: unknown
  organic?: unknown
  organic_results?: unknown
  data?: { search?: unknown; webPages?: { value?: unknown } }
  response?: { results?: unknown }
}

/** A keyed search API that answers JSON: where to ask, where its result list sits, and its field names. */
interface KeyedApi {
  request(query: string, key: string): { url: string; init: RequestInit }
  list(data: ApiAnswer | null): unknown
  title: string[]
  url: string[]
  snippet: string[]
}

const q = encodeURIComponent
const bearer = (key: string): Record<string, string> => ({
  'Content-Type': 'application/json',
  Accept: 'application/json',
  Authorization: `Bearer ${key}`
})
const postJson = (
  url: string,
  headers: Record<string, string>,
  body: unknown
): { url: string; init: RequestInit } => ({
  url,
  init: { method: 'POST', headers, body: JSON.stringify(body) }
})

// The request and field names follow each provider's public API (as Open WebUI calls them).
const KEYED_APIS: Partial<Record<WebSearchProviderId, KeyedApi>> = {
  exa: {
    request: (s, k) =>
      postJson('https://api.exa.ai/search', bearer(k), {
        query: s,
        numResults: 10,
        type: 'auto',
        contents: { text: { maxCharacters: 400 } }
      }),
    list: (d) => d?.results,
    title: ['title'],
    url: ['url'],
    snippet: ['text']
  },
  serper: {
    request: (s, k) =>
      postJson(
        'https://google.serper.dev/search',
        { 'Content-Type': 'application/json', 'X-API-KEY': k },
        { q: s }
      ),
    list: (d) => d?.organic,
    title: ['title'],
    url: ['link'],
    snippet: ['snippet']
  },
  jina: {
    request: (s, k) =>
      postJson(
        'https://s.jina.ai/',
        {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: k,
          'X-Retain-Images': 'none'
        },
        { q: s, count: 10 }
      ),
    list: (d) => d?.data,
    title: ['title'],
    url: ['url'],
    snippet: ['description', 'content']
  },
  kagi: {
    request: (s, k) =>
      postJson('https://kagi.com/api/v1/search', bearer(k), { query: s, limit: 10 }),
    list: (d) => d?.data?.search,
    title: ['title'],
    url: ['url'],
    snippet: ['snippet']
  },
  perplexity: {
    request: (s, k) =>
      postJson('https://api.perplexity.ai/search', bearer(k), { query: s, max_results: 10 }),
    list: (d) => d?.results,
    title: ['title'],
    url: ['url'],
    snippet: ['snippet']
  },
  serpapi: {
    request: (s, k) => ({
      url: `https://serpapi.com/search?engine=google&q=${q(s)}&api_key=${q(k)}`,
      init: { headers: { Accept: 'application/json' } }
    }),
    list: (d) => d?.organic_results,
    title: ['title'],
    url: ['link'],
    snippet: ['snippet']
  },
  searchapi: {
    request: (s, k) => ({
      url: `https://www.searchapi.io/api/v1/search?engine=google&q=${q(s)}&api_key=${q(k)}`,
      init: { headers: { Accept: 'application/json' } }
    }),
    list: (d) => d?.organic_results,
    title: ['title'],
    url: ['link'],
    snippet: ['snippet']
  },
  youcom: {
    request: (s, k) => ({
      url: `https://ydc-index.io/v1/search?query=${q(s)}&count=10`,
      init: { headers: { Accept: 'application/json', 'X-API-KEY': k } }
    }),
    list: (d) => d?.results?.web,
    title: ['title'],
    url: ['url'],
    snippet: ['description', 'snippets']
  },
  linkup: {
    request: (s, k) =>
      postJson('https://api.linkup.so/v1/search', bearer(k), {
        q: s,
        depth: 'standard',
        outputType: 'searchResults',
        maxResults: 10
      }),
    list: (d) => d?.results ?? d?.sources,
    title: ['name', 'title'],
    url: ['url'],
    snippet: ['content', 'snippet']
  },
  mojeek: {
    request: (s, k) => ({
      url: `https://api.mojeek.com/search?q=${q(s)}&api_key=${q(k)}&fmt=json&t=10`,
      init: { headers: { Accept: 'application/json' } }
    }),
    list: (d) => d?.response?.results,
    title: ['title'],
    url: ['url'],
    snippet: ['desc']
  },
  serpstack: {
    request: (s, k) => ({
      url: `https://api.serpstack.com/search?access_key=${q(k)}&query=${q(s)}`,
      init: { headers: { Accept: 'application/json' } }
    }),
    list: (d) => d?.organic_results,
    title: ['title'],
    url: ['url'],
    snippet: ['snippet']
  },
  ollama: {
    request: (s, k) =>
      postJson('https://ollama.com/api/web_search', bearer(k), { query: s, max_results: 10 }),
    list: (d) => d?.results,
    title: ['title'],
    url: ['url'],
    snippet: ['content']
  },
  bocha: {
    request: (s, k) =>
      postJson('https://api.bochaai.com/v1/web-search', bearer(k), {
        query: s,
        summary: true,
        freshness: 'noLimit',
        count: 10
      }),
    list: (d) => d?.data?.webPages?.value,
    title: ['name'],
    url: ['url'],
    snippet: ['summary', 'snippet']
  }
}

/** The first field that has text; a list of snippets is joined. */
function fieldOf(item: unknown, names: readonly string[]): string {
  for (const n of names) {
    const v = (item as Record<string, unknown> | null | undefined)?.[n]
    if (Array.isArray(v) && v.length) return v.filter((x) => typeof x === 'string').join(' ')
    if (typeof v === 'string' && v.trim()) return v
  }
  return ''
}

/** Parse a keyed API's JSON answer into results. Exported for tests with recorded answers. */
export function parseKeyedApi(provider: WebSearchProviderId, body: string): WebSearchResult[] {
  const api = KEYED_APIS[provider]
  const list = api ? api.list(parseJson<ApiAnswer>(body)) : null
  if (!api || !Array.isArray(list)) return []
  return list
    .map((item) => ({
      title: fieldOf(item, api.title),
      url: fieldOf(item, api.url),
      snippet: fieldOf(item, api.snippet)
    }))
    .filter((r) => r.url && r.title)
    .map((r) => ({ title: textOf(r.title), url: r.url, snippet: textOf(r.snippet).slice(0, 400) }))
}

function chosenProvider(
  settings: WebSearchSettings | undefined,
  apiKey: string | null | undefined
): Provider | null {
  switch (settings?.provider) {
    case 'searxng': {
      const base = normalizeSearxngUrl(settings.searxngUrl ?? '')
      if (!base) return null
      return {
        name: 'searxng',
        request: (q) => ({
          url: `${base}/search?q=${encodeURIComponent(q)}&format=json`,
          init: { headers: { Accept: 'application/json' } }
        }),
        parse: parseSearxng
      }
    }
    case 'brave':
      if (!apiKey) return null
      return {
        name: 'brave-api',
        request: (q) => ({
          url: `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&count=10`,
          init: { headers: { Accept: 'application/json', 'X-Subscription-Token': apiKey } }
        }),
        parse: parseBraveApi
      }
    case 'tavily':
      if (!apiKey) return null
      return {
        name: 'tavily',
        request: (q) => ({
          url: 'https://api.tavily.com/search',
          init: {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({ query: q, max_results: 10 })
          }
        }),
        parse: parseTavily
      }
    default: {
      const id = settings?.provider
      const api = id ? KEYED_APIS[id] : undefined
      if (!id || !api || !apiKey) return null
      return {
        name: id,
        request: (s) => api.request(s, apiKey),
        parse: (body) => parseKeyedApi(id, body)
      }
    }
  }
}

/** A bot check served instead of results: the provider refused, whatever its status says. */
function isChallengePage(body: string): boolean {
  return /anomaly-modal|captcha|verifying your browser/i.test(body)
}

/** Whether any result mentions a word of the query (words of three letters or more, any script). */
export function mentionsQuery(query: string, results: readonly WebSearchResult[]): boolean {
  const words = query.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []
  if (!words.length) return true
  const text = results
    .map((r) => `${r.title} ${r.snippet} ${r.url}`)
    .join(' ')
    .toLowerCase()
  return words.some((w) => text.includes(w))
}

type Outcome = { results: WebSearchResult[] } | { refused: string }

function describeStatus(status: number): string {
  if (status === 401 || status === 403) return WEB_SEARCH_REASONS.refused
  // A SearXNG server answers 403 to format=json until JSON is turned on in its settings.yml.
  if (status === 429) return WEB_SEARCH_REASONS.tooMany
  return `HTTP ${status}`
}

async function ask(provider: Provider, query: string, env: WebSearchEnv): Promise<Outcome> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), env.timeoutMs ?? DEFAULT_TIMEOUT_MS)
  try {
    const { url, init } = provider.request(query)
    const response = await env.fetch(url, { ...init, signal: controller.signal })
    if (response.status >= 400) return { refused: describeStatus(response.status) }
    const body = await response.text()
    if (isChallengePage(body)) return { refused: WEB_SEARCH_REASONS.botCheck }
    const results = provider.parse(body)
    if (provider.checkRelevance && results.length && !mentionsQuery(query, results))
      return { refused: WEB_SEARCH_REASONS.unrelated }
    return { results }
  } catch (error) {
    if (controller.signal.aborted) return { refused: WEB_SEARCH_REASONS.late }
    // fetch throws a TypeError when the network fails (no server, no route, refused connection).
    if (error instanceof TypeError) return { refused: WEB_SEARCH_REASONS.unreachable }
    return { refused: error instanceof Error ? error.message : String(error) }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Search the web. The chosen provider first, then the built-in ones. Resolves with the first results; an
 * empty array when providers answered but found nothing; throws WebSearchUnavailableError when none answered.
 */
export async function searchWeb(
  query: string,
  env: WebSearchEnv
): Promise<{ results: WebSearchResult[]; source: string }> {
  const chosen = chosenProvider(env.settings, env.apiKey)
  const providers = chosen ? [chosen, ...BUILT_IN] : BUILT_IN
  const reasons: string[] = []
  let answeredBy: string | null = null
  for (const provider of providers) {
    const outcome = await ask(provider, query, env)
    if ('refused' in outcome) {
      env.onRefused?.(provider.name, outcome.refused)
      reasons.push(outcome.refused)
      continue
    }
    answeredBy ??= provider.name
    if (outcome.results.length) return { results: outcome.results, source: provider.name }
  }
  if (!answeredBy) throw new WebSearchUnavailableError(reasons)
  return { results: [], source: answeredBy }
}

/** Results as the model reads them: numbered, title linked, one snippet line. */
export function formatWebSearchResults(
  query: string,
  results: readonly WebSearchResult[],
  limit = 5
): string {
  if (!results.length) return `No results found for "${query}".`
  return results
    .slice(0, limit)
    .map((r, i) => {
      const heading = r.url ? `[${r.title}](${r.url})` : r.title
      return `${i + 1}. ${heading}\n   ${r.snippet || '(no snippet)'}`
    })
    .join('\n\n')
}

export type WebSearchTestResult = { ok: true; results: number } | { ok: false; reason: string }

/** The settings Test button: asks only the chosen provider, never the built-in ones behind it. */
export async function testWebSearchProvider(env: WebSearchEnv): Promise<WebSearchTestResult> {
  const settings = env.settings ?? DEFAULT_WEB_SEARCH_SETTINGS
  if (settings.provider === 'searxng' && !normalizeSearxngUrl(settings.searxngUrl ?? '')) {
    return { ok: false, reason: WEB_SEARCH_COPY.needsAddress }
  }
  if (webSearchNeeds(settings.provider) === 'key' && !env.apiKey) {
    return { ok: false, reason: WEB_SEARCH_COPY.needsKey }
  }
  const providers =
    settings.provider === 'builtin' ? BUILT_IN : [chosenProvider(settings, env.apiKey)!]
  let last = 'no answer'
  for (const provider of providers) {
    const outcome = await ask(provider, 'off grid ai', env)
    if ('results' in outcome) return { ok: true, results: outcome.results.length }
    last = outcome.refused
  }
  return { ok: false, reason: last }
}

/** Where a provider's key is kept, the same name on every device. */
export function webSearchKeyName(provider: WebSearchProviderId): string {
  return `web-search.${provider}.key`
}

/** Text the apps show from this module, for their i18n catalogs. */
export const WEB_SEARCH_I18N_KEYS: string[] = [
  ...WEB_SEARCH_PROVIDERS.flatMap((p) => [p.label, p.detail]),
  ...Object.values(WEB_SEARCH_COPY),
  ...Object.values(WEB_SEARCH_REASONS)
]
