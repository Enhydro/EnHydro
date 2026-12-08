import os from 'node:os'

/**
 * Crash scrubbing (docs/ANALYTICS.md, Crashes): replace paths with the file name only, drop any
 * quoted text, keep type, file name, line and function. URLs, hosts, IP addresses and e-mail
 * addresses are on the never-send list too, so they go as well.
 *
 * File and document names are on the never-send list, so a path in a message keeps its name only
 * when it is the app's own code (`index.js`); a person's file becomes `<file>`. The home folder
 * and the account name go first, because they can hold spaces a path pattern cannot see.
 */

export interface ScrubbedFrame {
  filename: string
  function: string
  lineno?: number
  colno?: number
  in_app: boolean
}

export interface ScrubbedException {
  type: string
  value: string
  frames: ScrubbedFrame[]
}

const MAX_MESSAGE_CHARS = 300
const MAX_FRAMES = 30
// The patterns below are not linear on hostile input, so no pattern ever sees more than this.
const MAX_INPUT_CHARS = 2_000
const MAX_FRAME_LINE_CHARS = 1_000

const QUOTE_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['"', '"'],
  ["'", "'"],
  ['`', '`'],
  ['“', '”'],
  ['‘', '’']
]

// A quote can span lines: a multi-line value is still the person's text.
function redactQuoted(text: string): string {
  let out = ''
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    const pair = QUOTE_PAIRS.find(([open]) => open === ch)
    if (pair) {
      const closeIdx = text.indexOf(pair[1], i + 1)
      if (closeIdx !== -1) {
        out += '<redacted>'
        i = closeIdx + 1
        continue
      }
    }
    out += ch
    i++
  }
  return out
}
const URL = /\b[a-z][a-z0-9+.-]*:\/\/[^\s)]+/gi
const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g
const IPV4 = /\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\b/g
const IPV6 = /\b(?:[0-9a-f]{1,4}:){2,7}[0-9a-f]{1,4}\b/gi
// A Windows path (C:\..., \\server\share\...) or a POSIX path with at least two segments.
const WINDOWS_PATH = /(?:[a-z]:\\|\\\\|~\\)[^\s:*?"<>|]*/gi
const POSIX_PATH = /(?:~|\.{1,2})?\/(?:[^\s/:]+\/)+[^\s/:]*/g
// A domain name that is not a file name: something.tld with a letters-only TLD.
const HOST =
  /\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|ai|co|dev|app|local|lan|internal|me|uk|de|fr|in|eu|us)\b/gi

// The app's own code: its file name helps find the bug and names nothing of the person's.
const CODE_FILE = /\.(?:[cm]?[jt]sx?|node|asar|dylib|so|dll|exe|wasm)$/i
// A bare file name a person owns: a document, media, an archive or a model file.
const USER_FILE_EXT =
  /\.(?:pdf|docx?|xlsx?|pptx?|txt|md|csv|tsv|json|rtf|pages|key|numbers|html?|png|jpe?g|gif|heic|webp|svg|mp3|m4a|wav|ogg|mp4|mov|mkv|zip|gguf|safetensors|onnx|bin)\b/gi
const FILE_NAME_DELIM = new Set([' ', '\t', '\n', '\r', '/', '\\', ':', '<', '>', '"', "'", '`'])

function redactUserFiles(text: string): string {
  let out = ''
  let i = 0
  while (i < text.length) {
    if (FILE_NAME_DELIM.has(text.charAt(i))) {
      out += text.charAt(i)
      i++
      continue
    }
    let end = i + 1
    while (end < text.length && !FILE_NAME_DELIM.has(text.charAt(end))) end++
    const token = text.slice(i, end)
    USER_FILE_EXT.lastIndex = 0
    let lastEnd = -1
    let match: RegExpExecArray | null
    while ((match = USER_FILE_EXT.exec(token)) !== null) {
      if (match.index > 0) lastEnd = match.index + match[0].length
    }
    out += lastEnd !== -1 ? `<file>${token.slice(lastEnd)}` : token
    i = end
  }
  return out
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

let account: { home: RegExp | null; user: RegExp | null } | undefined

/** The home folder and the account name of this computer, read once. */
function accountPatterns(): { home: RegExp | null; user: RegExp | null } {
  if (account) return account
  let home = ''
  let user = ''
  try {
    home = os.homedir()
    user = os.userInfo().username
  } catch {
    /* no account information: the path patterns still apply */
  }
  account = {
    home: home.length > 1 ? new RegExp(escapeRegExp(home), 'gi') : null,
    // A very short account name would match inside ordinary words.
    user: user.length >= 3 ? new RegExp(`\\b${escapeRegExp(user)}\\b`, 'gi') : null
  }
  return account
}

/** A path in free text: the app's own code file keeps its name; anything else is `<file>`. */
function fileOnly(path: string): string {
  const name = baseName(path)
  return CODE_FILE.test(name) ? name : '<file>'
}

function baseName(path: string): string {
  let end = path.length
  while (end > 0 && (path[end - 1] === '/' || path[end - 1] === '\\')) end--
  const trimmed = path.slice(0, end)
  return trimmed.split(/[\\/]/).at(-1) ?? ''
}

/** Scrub one free-text value (an error message or a function name). */
/**
 * Cut over-long text before any pattern runs. A quote the cut leaves open would escape the quote
 * rule, so the text is also cut at that quote.
 */
function bounded(text: string): string {
  if (text.length <= MAX_INPUT_CHARS) return text
  let value = text.slice(0, MAX_INPUT_CHARS)
  // One cut can open a quote of another kind, so cut until every kind is closed.
  for (let cut = openQuoteAt(value); cut >= 0; cut = openQuoteAt(value)) value = value.slice(0, cut)
  return value
}

/** Where the last unclosed quote starts, or -1 when every quote is closed. */
function openQuoteAt(value: string): number {
  for (const mark of ['"', "'", '`']) {
    if (value.split(mark).length % 2 === 0) return value.lastIndexOf(mark)
  }
  for (const [open, close] of [
    ['“', '”'],
    ['‘', '’']
  ] as const) {
    if (value.lastIndexOf(open) > value.lastIndexOf(close)) return value.lastIndexOf(open)
  }
  return -1
}

export function scrubText(text: string): string {
  const { home, user } = accountPatterns()
  let value = redactQuoted(bounded(text))
    .replace(URL, '<url>')
    .replace(EMAIL, '<email>')
  // Under the home folder a path is the person's own, and it can hold spaces: drop it to the
  // next separator.
  if (home) value = value.replace(home, '~').replace(/~[\\/][^,;()\n]*/g, '<file>')
  if (user) value = value.replace(user, '<user>')
  value = value.replace(WINDOWS_PATH, fileOnly).replace(POSIX_PATH, fileOnly)
  return redactUserFiles(value)
    .replace(IPV6, '<ip>')
    .replace(IPV4, '<ip>')
    .replace(HOST, '<host>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_MESSAGE_CHARS)
}

/** One V8 stack line: `at fn (file:line:col)` or `at file:line:col`. */
function parseStackFrameLine(
  line: string
): { fn: string | undefined; location: string; lineno: string; colno: string } | null {
  const trimmed = line.trim()
  if (!trimmed.startsWith('at')) return null
  const afterAt = trimmed.slice(2)
  if (!afterAt || !/\s/.test(afterAt.charAt(0))) return null
  let body = afterAt.trimStart()
  if (!body) return null

  let fn: string | undefined
  if (body.endsWith(')')) {
    const parenIdx = body.indexOf(' (')
    if (parenIdx !== -1) {
      fn = body.slice(0, parenIdx).trimEnd()
      body = body.slice(parenIdx + 2, -1)
    }
  }

  const lastColon = body.lastIndexOf(':')
  if (lastColon <= 0) return null
  const colno = body.slice(lastColon + 1)
  if (!/^\d+$/.test(colno)) return null

  const prevColon = body.lastIndexOf(':', lastColon - 1)
  if (prevColon <= 0) return null
  const lineno = body.slice(prevColon + 1, lastColon)
  if (!/^\d+$/.test(lineno)) return null

  const location = body.slice(0, prevColon)
  if (!location) return null
  return { fn, location, lineno, colno }
}

function frameOf(line: string): ScrubbedFrame | null {
  if (line.length > MAX_FRAME_LINE_CHARS) return null
  const parsed = parseStackFrameLine(line)
  if (!parsed) return null
  const { fn, location, lineno, colno } = parsed
  const file = baseName(location.replace(/^file:\/\/+/, '/'))
  const inApp = !/node_modules|node:internal|^node:|electron\/js2c/.test(location)
  return {
    filename: file || '<unknown>',
    function: fn ? scrubText(fn).slice(0, 120) : '<anonymous>',
    lineno: Number(lineno),
    colno: Number(colno),
    in_app: inApp
  }
}

function typeOf(name: unknown): string {
  return typeof name === 'string' && /^[A-Za-z_$][\w$.]{0,60}$/.test(name) ? name : 'Error'
}

/** Scrub an error (or anything thrown) into the only shape a crash report may carry. */
export function scrubException(error: unknown): ScrubbedException {
  const source =
    error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : typeof error === 'object' && error !== null
        ? (error as { name?: unknown; message?: unknown; stack?: unknown })
        : { name: 'Error', message: String(error), stack: undefined }
  const stack = typeof source.stack === 'string' ? source.stack : ''
  const frames = stack
    .split('\n')
    .map(frameOf)
    .filter((frame): frame is ScrubbedFrame => frame !== null)
    .slice(0, MAX_FRAMES)
  return {
    type: typeOf(source.name),
    value: scrubText(typeof source.message === 'string' ? source.message : ''),
    frames
  }
}
