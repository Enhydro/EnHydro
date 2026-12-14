import { exec } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { StringDecoder } from 'node:string_decoder'
import { promisify } from 'node:util'
import { Worker } from 'node:worker_threads'
import type { ActionRecord } from '@offgrid/use'
import { app } from 'electron'
import { callHook, HOOKS } from '../bootstrap/hookRegistry'
import { gateHost, whenActionParked } from '../actions/gate-host'
import { getDB, getSetting } from '../database'
import { llm } from '../llm'
import { listRagDocuments } from '../rag/store'

const execAsync = promisify(exec)

export type ToolPermissionMode = 'auto' | 'always-ask' | 'bypass'
export const TOOL_PERMISSION_MODE_KEY = 'toolPermissionMode'

const MAX_READ_LINES = 600
const MAX_READ_BYTES = 40_000
const MAX_SEARCH_RESULTS = 60
const MAX_DIR_ENTRIES = 200
const DEFAULT_CMD_TIMEOUT_MS = 30_000
const MAX_CMD_TIMEOUT_MS = 120_000
const MAX_CMD_OUTPUT_CHARS = 12_000

const IGNORE_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'out',
  'build',
  '.next',
  '.vite',
  'coverage'
])

const BLOCKED_SEGMENTS = new Set(['.ssh', '.gnupg', '.aws'])
const BLOCKED_FILENAMES = new Set(['.npmrc', '.netrc', 'id_rsa', 'id_ed25519'])

const DANGEROUS_COMMAND_RULES: Array<{ test: (cmd: string) => boolean; reason: string }> = [
  { test: (cmd) => /\b(?:format|diskpart|bcdedit|cipher\s+\/w)\b/i.test(cmd), reason: 'disk/boot modification' },
  { test: (cmd) => /\breg\s+(?:add|delete|import|save)\b/i.test(cmd), reason: 'Windows registry modification' },
  { test: (cmd) => /\b(?:schtasks|sc\s+create|sc\s+config|net\s+user|net\s+localgroup)\b/i.test(cmd), reason: 'system service/account modification' },
  { test: (cmd) => /\b(?:mshta|rundll32|regsvr32|certutil|bitsadmin|wmic)\b/i.test(cmd), reason: 'restricted Windows system binary' },
  { test: (cmd) => /(?:powershell|pwsh).*?(?:-enc\b|-encodedcommand\b|\biex\b|invoke-expression|downloadstring|downloadfile)/i.test(cmd), reason: 'obfuscated or remote PowerShell execution' },
  { test: (cmd) => /(?:curl|wget|iwr|invoke-webrequest|invoke-restmethod)[^|\n]*\|[^|\n]*(?:sh|bash|zsh|pwsh|powershell|cmd|node|python)/i.test(cmd), reason: 'remote script pipe execution' },
  { test: (cmd) => /\brm\s+-(?:[a-qs-z]*r[a-eg-z]*f|[a-eg-z]*f[a-qs-z]*r)[a-z]*\s+(?:\/|~|\$HOME|C:\\)/i.test(cmd), reason: 'catastrophic recursive delete' },
  {
    test: (cmd) =>
      cmd.split(/\r?\n/).some((line) => {
        const delMatch = /\b(?:del|erase)\s+/i.exec(line)
        if (!delMatch) return false
        const afterDel = line.slice(delMatch.index + delMatch[0].length)
        const flagMatch = /\/[sq]/i.exec(afterDel)
        if (!flagMatch) return false
        return /[a-z]:\\/i.test(afterDel.slice(flagMatch.index + 2))
      }),
    reason: 'destructive root delete'
  },
  { test: (cmd) => /\b(?:rmdir|rd)\s+\/s.*[a-z]:\\/i.test(cmd), reason: 'destructive root directory delete' },
  { test: (cmd) => /\b(?:ssh|scp|sftp|nc|ncat)\b/i.test(cmd), reason: 'remote shell/network transfer binary' },
  { test: (cmd) => /(?:^|\s)(?:~\/\.ssh|\/etc\/shadow|\/etc\/passwd|%APPDATA%|%LOCALAPPDATA%)/i.test(cmd), reason: 'sensitive system or credential path' }
]

const SAFE_SIMPLE_CMD_RE =
  /^(?:git\s+(?:status|diff|log|branch|show)|dir|ls|pwd|whoami|echo)\b/i

export interface WorkspaceToolContext {
  projectId?: string
  workspaceRoot?: string
  bypassApproval?: boolean
  actionSource?: 'chat' | 'routine'
}

export interface WorkspaceToolSpec {
  name: string
  description: string
  parameters: Record<string, unknown>
  run: (args: Record<string, unknown>, ctx: WorkspaceToolContext) => Promise<string> | string
}

export function getToolPermissionMode(): ToolPermissionMode {
  try {
    const raw = getSetting<string>(TOOL_PERMISSION_MODE_KEY, 'auto')
    if (raw === 'always-ask' || raw === 'bypass' || raw === 'auto') return raw
  } catch {
    // DB may not be initialized in unit tests
  }
  return 'auto'
}

export function checkCommandSecurity(command: string): { allowed: boolean; reason?: string } {
  const trimmed = command.trim()
  if (!trimmed) return { allowed: false, reason: 'Command cannot be empty.' }
  for (const rule of DANGEROUS_COMMAND_RULES) {
    if (rule.test(trimmed)) {
      return { allowed: false, reason: `Blocked dangerous command (${rule.reason}).` }
    }
  }
  return { allowed: true }
}

async function auditCommandWithLlm(
  command: string,
  cwd: string
): Promise<{ safe: boolean; reason?: string }> {
  const hasShellMeta = /[|;&><`$]|\r|\n/.test(command)
  if (!hasShellMeta && SAFE_SIMPLE_CMD_RE.test(command.trim())) {
    return { safe: true }
  }
  if (!llm.hasTextModel()) {
    return {
      safe: false,
      reason:
        'Load a local model so Auto mode can audit this command, or switch Tool Permission Mode to Bypass Permissions.'
    }
  }
  try {
    const verdict = await llm.chatMessages(
      [
        {
          role: 'system',
          content:
            'You are a strict local security auditor. Decide if a shell command is safe to run in a developer workspace without harming the OS, stealing credentials, or exfiltrating data. Reply ONLY with "SAFE" or "UNSAFE: <short reason>".'
        },
        {
          role: 'user',
          content: `Working directory: ${cwd}\nCommand: ${command}`
        }
      ],
      15_000,
      64,
      { temperature: 0 }
    )
    const normalized = verdict.trim()
    if (/^SAFE\b/i.test(normalized)) {
      return { safe: true }
    }
    const reason = normalized.replace(/^UNSAFE:?\s*/i, '').trim() || 'Flagged by Auto security audit.'
    return { safe: false, reason }
  } catch {
    return {
      safe: false,
      reason: 'Auto security audit could not verify this command.'
    }
  }
}

function getSafeAppPath(name: 'documents' | 'desktop' | 'downloads'): string {
  try {
    return app.getPath(name)
  } catch {
    const folder = name.charAt(0).toUpperCase() + name.slice(1)
    return path.join(os.homedir(), folder)
  }
}

export function defaultWorkspaceRoot(): string {
  return path.join(getSafeAppPath('documents'), 'EnHydro Workspace')
}

function sanitizeSegment(raw: string): string {
  const normalized = raw.replace(/[^A-Za-z0-9._-]+/g, '_')
  let start = 0
  while (start < normalized.length && normalized[start] === '_') start++
  let end = normalized.length
  while (end > start && normalized[end - 1] === '_') end--
  return normalized.slice(start, end) || 'project'
}

function readCodingWorkspaceFromDb(): string | null {
  try {
    const row = getDB()
      .prepare('SELECT value FROM pro_kv WHERE key = ?')
      .get('coding:workspace_root') as { value?: string } | undefined
    if (!row?.value) return null
    const parsed = JSON.parse(row.value) as unknown
    return typeof parsed === 'string' && parsed.trim() ? parsed.trim() : null
  } catch {
    return null
  }
}

function commonParentDir(paths: string[]): string | null {
  if (paths.length === 0) return null
  const dirs = paths.map((p) => path.resolve(path.dirname(p)))
  let prefix = dirs[0]!
  for (const dir of dirs.slice(1)) {
    while (prefix && dir !== prefix && !dir.startsWith(`${prefix}${path.sep}`)) {
      const next = path.dirname(prefix)
      if (next === prefix) return null
      prefix = next
    }
  }
  return prefix && fs.existsSync(prefix) ? prefix : null
}

export function resolveWorkspaceRoot(ctx?: WorkspaceToolContext): string {
  if (ctx?.workspaceRoot?.trim()) {
    return path.resolve(ctx.workspaceRoot.trim())
  }
  try {
    const settingRoot = getSetting<string | null>('workspaceRoot', null)
    if (typeof settingRoot === 'string' && settingRoot.trim()) {
      return path.resolve(settingRoot.trim())
    }
  } catch {
    // DB may not be initialized in unit tests
  }
  const codingRoot = readCodingWorkspaceFromDb()
  if (codingRoot && fs.existsSync(codingRoot)) {
    return path.resolve(codingRoot)
  }
  if (ctx?.projectId) {
    try {
      const docs = listRagDocuments(ctx.projectId)
        .map((d) => d.path)
        .filter((p) => path.isAbsolute(p) && fs.existsSync(p))
      const parent = commonParentDir(docs)
      if (parent) return parent
    } catch {
      // Ignore if DB not initialized
    }
    return path.join(defaultWorkspaceRoot(), 'projects', sanitizeSegment(ctx.projectId))
  }
  return defaultWorkspaceRoot()
}

function isWithinBase(target: string, base: string): boolean {
  const resolvedTarget = path.resolve(target)
  const resolvedBase = path.resolve(base)
  if (process.platform === 'win32') {
    const t = resolvedTarget.toLowerCase()
    const b = resolvedBase.toLowerCase()
    return t === b || t.startsWith(`${b}${path.sep}`)
  }
  return resolvedTarget === resolvedBase || resolvedTarget.startsWith(`${resolvedBase}${path.sep}`)
}

function hasBlockedSegment(resolved: string): boolean {
  const parts = resolved.split(path.sep).map((p) => p.toLowerCase())
  if (parts.some((p) => BLOCKED_SEGMENTS.has(p))) return true
  const baseName = path.basename(resolved).toLowerCase()
  if (BLOCKED_FILENAMES.has(baseName)) return true
  const normalizedSlash = resolved.replace(/\\/g, '/').toLowerCase()
  if (
    normalizedSlash.includes('/.git/hooks') ||
    normalizedSlash.endsWith('/.vscode/tasks.json')
  ) {
    return true
  }
  if (process.platform === 'win32') {
    const lower = resolved.toLowerCase()
    const appData = process.env.APPDATA?.toLowerCase()
    const localAppData = process.env.LOCALAPPDATA?.toLowerCase()
    if (
      lower.startsWith('c:\\windows') ||
      lower.startsWith('c:\\program files') ||
      (appData && lower.startsWith(appData)) ||
      (localAppData &&
        lower.startsWith(localAppData) &&
        !lower.startsWith(os.tmpdir().toLowerCase()))
    ) {
      return true
    }
  } else if (
    resolved.startsWith('/etc/') ||
    resolved.startsWith('/usr/') ||
    resolved.startsWith('/bin/') ||
    resolved.startsWith('/sbin/') ||
    resolved.startsWith('/System/')
  ) {
    return true
  }
  return false
}

export function safeWorkspacePath(root: string, targetPath: string): string {
  const trimmed = targetPath.trim()
  if (!trimmed) throw new Error('Path cannot be empty.')
  if (trimmed.startsWith('\\\\') || trimmed.startsWith('//')) {
    throw new Error('UNC and device paths are not allowed.')
  }
  if (process.platform === 'win32' && trimmed.indexOf(':', 2) !== -1) {
    throw new Error('Alternate data streams are not allowed.')
  }

  const resolvedRoot = path.resolve(root)
  const resolved = path.isAbsolute(trimmed)
    ? path.resolve(trimmed)
    : path.resolve(resolvedRoot, trimmed)

  if (hasBlockedSegment(resolved)) {
    throw new Error('Access to system, git hook, or credential directories is not allowed.')
  }

  const allowedBases = [
    resolvedRoot,
    defaultWorkspaceRoot(),
    getSafeAppPath('documents'),
    getSafeAppPath('desktop'),
    getSafeAppPath('downloads'),
    os.tmpdir()
  ]

  const matchedBase = allowedBases.find((base) => isWithinBase(resolved, base))
  if (!matchedBase) {
    throw new Error(`Path "${trimmed}" is outside the workspace and user document folders.`)
  }

  let probe = resolved
  while (probe !== path.dirname(probe)) {
    try {
      const lstat = fs.lstatSync(probe)
      if (lstat.isSymbolicLink() && !fs.existsSync(probe)) {
        throw new Error('Dangling symlinks are not allowed.')
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'Dangling symlinks are not allowed.') throw err
    }
    probe = path.dirname(probe)
  }

  let ancestor = resolved
  while (!fs.existsSync(ancestor)) {
    const parent = path.dirname(ancestor)
    if (parent === ancestor) break
    ancestor = parent
  }
  if (fs.existsSync(ancestor)) {
    const realAncestor = fs.realpathSync(ancestor)
    if (
      !allowedBases.some(
        (base) => fs.existsSync(base) && isWithinBase(realAncestor, fs.realpathSync(base))
      )
    ) {
      throw new Error('Path escapes allowed workspace via symlink.')
    }
    const relFromAncestor = path.relative(ancestor, resolved)
    const canonicalTarget = relFromAncestor ? path.join(realAncestor, relFromAncestor) : realAncestor
    if (hasBlockedSegment(canonicalTarget)) {
      throw new Error('Access to system, git hook, or credential directories is not allowed.')
    }
  }

  return resolved
}

function ensureWorkspaceDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true })
  }
}

function capReadBytes(out: string, start: number): string {
  if (out.length <= MAX_READ_BYTES) return out
  const capped = out.slice(0, MAX_READ_BYTES)
  const lastShown = start + capped.split('\n').length - 1
  return `${capped}\n... (truncated at ${MAX_READ_BYTES} chars, through line ${lastShown}; pass start_line=${lastShown + 1} for more)`
}

function formatLineRange(content: string, startLine?: number, endLine?: number): string {
  const lines = content.split(/\r?\n/)
  const start = Math.max(1, Math.floor(startLine ?? 1))
  const end = Math.min(lines.length, Math.floor(endLine ?? start + MAX_READ_LINES - 1))
  if (start > lines.length) {
    return `(File has ${lines.length} lines; requested start_line ${start} is past EOF.)`
  }
  const slice = lines.slice(start - 1, end)
  let out = slice.map((line, i) => `${start + i}: ${line}`).join('\n')
  if (out.length > MAX_READ_BYTES) {
    out = capReadBytes(out, start)
  } else if (end < lines.length) {
    out += `\n... (showing lines ${start}-${end} of ${lines.length}; pass start_line=${end + 1} for more)`
  }
  return out
}

/** Stream one line window out of a large file without loading it whole. Stops once the
 *  window is filled (totalLines stays null) or at EOF (totalLines is exact). */
function readLineWindow(
  fullPath: string,
  startLine: number,
  endLine: number
): { lines: string[]; totalLines: number | null; binary: boolean } {
  const fd = fs.openSync(fullPath, 'r')
  try {
    const start = Math.max(1, Math.floor(startLine))
    const end = Math.max(start, Math.floor(endLine))
    const wanted: string[] = []
    const decoder = new StringDecoder('utf8')
    const chunk = Buffer.alloc(64 * 1024)
    let buffer = ''
    let lineNo = 0
    let firstChunk = true
    const takeLine = (line: string): void => {
      lineNo += 1
      if (lineNo >= start && lineNo <= end) wanted.push(line)
    }
    for (;;) {
      const read = fs.readSync(fd, chunk, 0, chunk.length, null)
      if (read === 0) break
      if (firstChunk && chunk.subarray(0, read).includes(0)) {
        return { lines: [], totalLines: null, binary: true }
      }
      firstChunk = false
      buffer += decoder.write(chunk.subarray(0, read))
      let idx: number
      while ((idx = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, idx).replace(/\r$/, '')
        buffer = buffer.slice(idx + 1)
        takeLine(line)
        if (lineNo > end) return { lines: wanted, totalLines: null, binary: false }
      }
    }
    buffer += decoder.end()
    if (buffer.length > 0) takeLine(buffer.replace(/\r$/, ''))
    return { lines: wanted, totalLines: lineNo, binary: false }
  } finally {
    fs.closeSync(fd)
  }
}

function walkFiles(dir: string, recursive: boolean, maxEntries: number): string[] {
  const out: string[] = []
  const stack: Array<{ current: string; depth: number }> = [{ current: dir, depth: 0 }]
  while (stack.length > 0 && out.length < maxEntries) {
    const item = stack.pop()!
    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(item.current, { withFileTypes: true })
    } catch {
      continue
    }
    entries.sort((a, b) => a.name.localeCompare(b.name))
    for (const entry of entries) {
      if (out.length >= maxEntries) break
      if (entry.isDirectory() && IGNORE_DIRS.has(entry.name)) continue
      const full = path.join(item.current, entry.name)
      if (hasBlockedSegment(full)) continue
      try {
        if (hasBlockedSegment(fs.realpathSync(full))) continue
      } catch {
        continue
      }
      const rel = path.relative(dir, full).split(path.sep).join('/')
      if (entry.isDirectory()) {
        out.push(`${rel}/`)
        if (recursive && item.depth < 6) {
          stack.push({ current: full, depth: item.depth + 1 })
        }
      } else if (entry.isFile()) {
        try {
          const stat = fs.statSync(full)
          out.push(`${rel} (${stat.size} B)`)
        } catch {
          out.push(rel)
        }
      }
    }
  }
  return out
}

function globMatches(pattern: string, text: string): boolean {
  const p = pattern.toLowerCase()
  const t = text.toLowerCase()
  let pi = 0
  let ti = 0
  let star = -1
  let match = 0
  while (ti < t.length) {
    if (pi < p.length && (p[pi] === '?' || p[pi] === t[ti])) {
      pi += 1
      ti += 1
    } else if (pi < p.length && p[pi] === '*') {
      star = pi
      match = ti
      pi += 1
    } else if (star !== -1) {
      pi = star + 1
      match += 1
      ti = match
    } else {
      return false
    }
  }
  while (pi < p.length && p[pi] === '*') pi += 1
  return pi === p.length
}

const SEARCH_WORKER_TIMEOUT_MS = 5_000
const SEARCH_WORKER_SCRIPT = `
const fs = require('node:fs');
const { parentPort, workerData } = require('node:worker_threads');
const { files, query, isRegex, maxResults } = workerData;
const regex = isRegex
  ? new RegExp(query, 'i')
  : new RegExp(query.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&'), 'i');
const matches = [];
for (const file of files) {
  if (matches.length >= maxResults) break;
  if (regex.test(file.rel)) {
    matches.push('[file] ' + file.rel);
    if (matches.length >= maxResults) break;
  }
  try {
    const stat = fs.statSync(file.full);
    if (stat.size > 512000) continue;
    const content = fs.readFileSync(file.full, 'utf8');
    if (content.includes('\\0')) continue;
    const lines = content.split(/\\r?\\n/);
    for (let i = 0; i < lines.length; i++) {
      if (regex.test(lines[i])) {
        matches.push(file.rel + ':' + (i + 1) + ': ' + lines[i].trim().slice(0, 160));
        if (matches.length >= maxResults) break;
      }
    }
  } catch {
    // Skip unreadable files
  }
}
parentPort.postMessage(matches);
`

function searchFilesInWorker(
  files: Array<{ full: string; rel: string }>,
  query: string,
  isRegex: boolean,
  maxResults: number
): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(SEARCH_WORKER_SCRIPT, {
      eval: true,
      workerData: { files, query, isRegex, maxResults }
    })
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      void worker.terminate()
      reject(new Error('Search timed out (regex may be too complex).'))
    }, SEARCH_WORKER_TIMEOUT_MS)
    worker.once('message', (matches: string[]) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(matches)
    })
    worker.once('error', (err) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(err)
    })
    worker.once('exit', (code) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (code !== 0) reject(new Error(`Search worker exited with code ${code}.`))
      else resolve([])
    })
  })
}

async function runWithAlwaysAskGate(
  toolName: string,
  actionLabel: string,
  args: Record<string, unknown>,
  ctx: WorkspaceToolContext,
  execute: (
    approvedArgs: Record<string, unknown>,
    pinnedCtx: WorkspaceToolContext
  ) => Promise<string> | string
): Promise<string> {
  if (ctx.bypassApproval || (getToolPermissionMode() !== 'always-ask' && ctx.actionSource !== 'routine')) {
    return await execute(args, ctx)
  }
  const actionId = `ws_${randomUUID()}`
  const now = Date.now()
  const payloadHash = createHash('sha256')
    .update(JSON.stringify({ toolName, args }))
    .digest('hex')
  const boundRoot = resolveWorkspaceRoot(ctx)
  const record: ActionRecord = {
    id: actionId,
    type: 'connector',
    intent: actionLabel,
    args: { tool: toolName, ...args },
    risk: 'mutate',
    source: 'routine',
    sourceRef: boundRoot,
    payloadHash,
    rail: 'semantic',
    idempotencyKey: `${toolName}:${payloadHash}`,
    attempts: 0,
    attemptLog: [],
    state: 'awaiting_approval',
    createdAt: now,
    updatedAt: now
  }
  const decisionPromise = gateHost({ action: record }).then(async (decision) => {
    const pinnedCtx: WorkspaceToolContext = { ...ctx, workspaceRoot: boundRoot }
    try {
      if (decision.kind === 'approve') {
        const res = await execute(args, pinnedCtx)
        const failed =
          res.startsWith('Error:') ||
          res.startsWith('Rejected by user:') ||
          /^Exit code:\s*[1-9]\d*/.test(res)
        callHook(HOOKS.actionsObserveTaskResult, {
          id: actionId,
          status: failed ? 'failed' : 'completed'
        })
        return res
      }
      if (decision.kind === 'edit') {
        const res = await execute(decision.args, pinnedCtx)
        const failed =
          res.startsWith('Error:') ||
          res.startsWith('Rejected by user:') ||
          /^Exit code:\s*[1-9]\d*/.test(res)
        callHook(HOOKS.actionsObserveTaskResult, {
          id: actionId,
          status: failed ? 'failed' : 'completed'
        })
        return res
      }
      callHook(HOOKS.actionsObserveTaskResult, { id: actionId, status: 'failed' })
      return `Rejected by user: ${decision.reason || 'declined'}`
    } catch (err) {
      callHook(HOOKS.actionsObserveTaskResult, { id: actionId, status: 'failed' })
      return `Error: ${err instanceof Error ? err.message : String(err)}`
    }
  })
  const outcome = await Promise.race([
    decisionPromise,
    whenActionParked(actionId).then(() => 'parked' as const)
  ])
  if (outcome === 'parked') {
    // Keep decisionPromise alive so approving in Actions > Approvals executes it.
    void decisionPromise.catch(() => {})
    return `Approval required (Always Ask mode) for ${actionLabel}. Approve or reject in Actions > Approvals (${actionId}); once approved, it will run automatically.`
  }
  return outcome
}

export const WORKSPACE_TOOL_SPECS: WorkspaceToolSpec[] = [
  {
    name: 'get_workspace',
    description:
      'Return the active workspace directory path where relative file operations and shell commands run.',
    parameters: { type: 'object', properties: {} },
    run: (_args, ctx) => {
      const root = resolveWorkspaceRoot(ctx)
      ensureWorkspaceDir(root)
      return `Active workspace: ${root} (permission mode: ${getToolPermissionMode()})`
    }
  },
  {
    name: 'read_file',
    description:
      'Read the contents of a text or code file from the workspace or user documents, returning numbered lines. Use this to inspect existing files or read back files you created. Large files are read in windows: pass start_line/end_line to page through them.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Relative path in workspace or absolute path' },
        start_line: { type: 'number', description: 'Optional 1-based start line' },
        end_line: { type: 'number', description: 'Optional 1-based inclusive end line' }
      },
      required: ['path']
    },
    run: (args, ctx) => {
      const root = resolveWorkspaceRoot(ctx)
      const fullPath = safeWorkspacePath(root, String(args.path ?? ''))
      if (!fs.existsSync(fullPath)) return `Error: File not found: ${fullPath}`
      const stat = fs.statSync(fullPath)
      if (stat.isDirectory()) return `Error: "${fullPath}" is a directory. Use list_dir instead.`
      if (!stat.isFile()) return `Error: "${fullPath}" is not a regular file.`
      const startLine = typeof args.start_line === 'number' ? args.start_line : undefined
      const endLine = typeof args.end_line === 'number' ? args.end_line : undefined
      if (stat.size > 2_000_000) {
        const start = Math.max(1, Math.floor(startLine ?? 1))
        const end = Math.max(start, Math.floor(endLine ?? start + MAX_READ_LINES - 1))
        const win = readLineWindow(fullPath, start, end)
        if (win.binary) {
          return `Error: "${fullPath}" looks binary (${stat.size} bytes). read_file only reads text; use run_command (file, xxd, grep -a) to inspect it.`
        }
        if (win.lines.length === 0) {
          return win.totalLines !== null
            ? `(File has ${win.totalLines} lines; requested start_line ${start} is past EOF.)`
            : `Error: could not read lines ${start}-${end} of "${fullPath}"; use run_command with sed -n '${start},${end}p' ${fullPath}.`
        }
        let out = win.lines.map((line, i) => `${start + i}: ${line}`).join('\n')
        out = capReadBytes(out, start)
        if (out.length <= MAX_READ_BYTES) {
          const lastShown = start + win.lines.length - 1
          if (win.totalLines !== null && end < win.totalLines) {
            out += `\n... (showing lines ${start}-${end} of ${win.totalLines}; pass start_line=${end + 1} for more)`
          } else if (win.totalLines === null) {
            out += `\n... (showing lines ${start}-${lastShown}; pass start_line=${lastShown + 1} for more)`
          }
        }
        return `File: ${fullPath} (${stat.size} bytes — large file, read in part)\n${out}`
      }
      const raw = fs.readFileSync(fullPath, 'utf8')
      if (raw.includes('\0')) {
        return `Error: "${fullPath}" looks binary (${stat.size} bytes). read_file only reads text; use run_command (file, xxd, grep -a) to inspect it.`
      }
      return `File: ${fullPath}\n${formatLineRange(raw, startLine, endLine)}`
    }
  },
  {
    name: 'write_file',
    description:
      'Create a new file or overwrite/append to a file on disk inside the workspace or user documents. Automatically creates parent directories. Always use this when the user asks to create or save a file.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Relative path in workspace or absolute path' },
        content: { type: 'string', description: 'Full text content to write' },
        append: {
          type: 'boolean',
          description: 'If true, append content to the end of the file instead of overwriting'
        }
      },
      required: ['path', 'content']
    },
    run: async (args, ctx) => {
      const targetLabel = `writing ${String(args.path ?? 'file')}`
      return await runWithAlwaysAskGate('write_file', targetLabel, args, ctx, (approvedArgs, pinnedCtx) => {
        const root = resolveWorkspaceRoot(pinnedCtx)
        ensureWorkspaceDir(root)
        const fullPath = safeWorkspacePath(root, String(approvedArgs.path ?? ''))
        const content = String(approvedArgs.content ?? '')
        const append = approvedArgs.append === true
        fs.mkdirSync(path.dirname(fullPath), { recursive: true })
        if (append) {
          fs.appendFileSync(fullPath, content, 'utf8')
        } else {
          fs.writeFileSync(fullPath, content, 'utf8')
        }
        const stat = fs.statSync(fullPath)
        const lineCount = content.split(/\r?\n/).length
        return `${append ? 'Appended to' : 'Wrote'} ${fullPath} (${stat.size} bytes, ${lineCount} lines).`
      })
    }
  },
  {
    name: 'edit_file',
    description:
      'Make a targeted search-and-replace edit in an existing file. Fails cleanly if the target snippet is not found or matches more than once.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Relative path in workspace or absolute path' },
        target: { type: 'string', description: 'Exact existing text to replace' },
        replacement: { type: 'string', description: 'Replacement text' }
      },
      required: ['path', 'target', 'replacement']
    },
    run: async (args, ctx) => {
      const targetLabel = `editing ${String(args.path ?? 'file')}`
      return await runWithAlwaysAskGate('edit_file', targetLabel, args, ctx, (approvedArgs, pinnedCtx) => {
        const root = resolveWorkspaceRoot(pinnedCtx)
        const fullPath = safeWorkspacePath(root, String(approvedArgs.path ?? ''))
        if (!fs.existsSync(fullPath)) return `Error: File not found: ${fullPath}`
        const target = String(approvedArgs.target ?? '')
        const replacement = String(approvedArgs.replacement ?? '')
        if (!target) return 'Error: target cannot be empty.'
        const current = fs.readFileSync(fullPath, 'utf8')
        const firstIdx = current.indexOf(target)
        if (firstIdx === -1) {
          return `Error: Target snippet not found in ${fullPath}. Read the file first to match exact text.`
        }
        const secondIdx = current.indexOf(target, firstIdx + target.length)
        if (secondIdx !== -1) {
          return `Error: Target snippet appears multiple times in ${fullPath}. Include more surrounding context.`
        }
        const updated =
          current.slice(0, firstIdx) + replacement + current.slice(firstIdx + target.length)
        fs.writeFileSync(fullPath, updated, 'utf8')
        return `Edited ${fullPath} successfully.`
      })
    }
  },
  {
    name: 'list_dir',
    description:
      'List files and subdirectories in the workspace or a specified directory. Useful for exploring project structure and verifying created files.',
    parameters: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Optional directory path (defaults to the active workspace root)'
        },
        recursive: { type: 'boolean', description: 'If true, list subdirectories recursively' }
      }
    },
    run: (args, ctx) => {
      const root = resolveWorkspaceRoot(ctx)
      ensureWorkspaceDir(root)
      const target = typeof args.path === 'string' && args.path.trim() ? args.path.trim() : '.'
      const fullDir = safeWorkspacePath(root, target)
      if (!fs.existsSync(fullDir)) return `Error: Directory not found: ${fullDir}`
      if (!fs.statSync(fullDir).isDirectory()) return `Error: "${fullDir}" is a file, not a directory.`
      const recursive = args.recursive === true
      const entries = walkFiles(fullDir, recursive, MAX_DIR_ENTRIES)
      if (entries.length === 0) return `Directory is empty: ${fullDir}`
      return `Directory: ${fullDir}\n${entries.join('\n')}`
    }
  },
  {
    name: 'search_files',
    description:
      'Search file names and file contents inside the workspace for a text query or regex pattern.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Text or regex pattern to search for' },
        path: { type: 'string', description: 'Optional subdirectory to search in' },
        is_regex: { type: 'boolean', description: 'Treat query as a regular expression' },
        file_pattern: {
          type: 'string',
          description: 'Optional filename filter like *.ts or *.md'
        }
      },
      required: ['query']
    },
    run: async (args, ctx) => {
      const root = resolveWorkspaceRoot(ctx)
      ensureWorkspaceDir(root)
      const query = String(args.query ?? '').trim()
      if (!query) return 'Error: query cannot be empty.'
      const targetDir =
        typeof args.path === 'string' && args.path.trim()
          ? safeWorkspacePath(root, args.path.trim())
          : root
      if (!isWithinBase(targetDir, root)) {
        return `Error: Search path "${targetDir}" must be inside the active workspace.`
      }
      if (!fs.existsSync(targetDir)) return `Error: Directory not found: ${targetDir}`

      try {
        if (args.is_regex === true) {
          new RegExp(query, 'i')
        }
      } catch (err) {
        return `Error: Invalid regex: ${err instanceof Error ? err.message : String(err)}`
      }
      const filePattern =
        typeof args.file_pattern === 'string' && args.file_pattern.trim()
          ? args.file_pattern.trim()
          : null

      const candidates: Array<{ full: string; rel: string }> = []
      const stack: string[] = [targetDir]
      let visited = 0
      while (stack.length > 0 && candidates.length < 2_000 && visited < 10_000) {
        const current = stack.pop()!
        let entries: fs.Dirent[]
        try {
          entries = fs.readdirSync(current, { withFileTypes: true })
        } catch {
          continue
        }
        for (const entry of entries) {
          visited += 1
          if (candidates.length >= 2_000 || visited >= 10_000) break
          if (entry.isDirectory() && IGNORE_DIRS.has(entry.name)) continue
          const full = path.join(current, entry.name)
          if (hasBlockedSegment(full)) continue
          try {
            const realFull = fs.realpathSync(full)
            if (hasBlockedSegment(realFull)) continue
          } catch {
            continue
          }
          if (entry.isDirectory()) {
            stack.push(full)
            continue
          }
          if (!entry.isFile()) continue
          const rel = path.relative(root, full).split(path.sep).join('/')
          if (filePattern && !globMatches(filePattern, entry.name) && !globMatches(filePattern, rel)) {
            continue
          }
          candidates.push({ full, rel })
        }
      }
      try {
        const matches = await searchFilesInWorker(
          candidates,
          query,
          args.is_regex === true,
          MAX_SEARCH_RESULTS
        )
        if (matches.length === 0) return `No matches found for "${query}" in ${targetDir}.`
        return matches.join('\n')
      } catch (err) {
        return `Error: ${err instanceof Error ? err.message : String(err)}`
      }
    }
  },
  {
    name: 'run_command',
    description:
      'Run a shell command (e.g. node, python, npm, git, tests, linters) inside the active workspace directory and return its exit code, stdout, and stderr.',
    parameters: {
      type: 'object',
      properties: {
        command: { type: 'string', description: 'Shell command to execute' },
        cwd: { type: 'string', description: 'Optional working directory inside workspace' },
        timeout_ms: {
          type: 'number',
          description: 'Timeout in milliseconds (default 30000, max 120000)'
        }
      },
      required: ['command']
    },
    run: async (args, ctx) => {
      const root = resolveWorkspaceRoot(ctx)
      ensureWorkspaceDir(root)
      const command = String(args.command ?? '').trim()
      const security = checkCommandSecurity(command)
      if (!security.allowed) {
        return `Error: ${security.reason}`
      }
      const cwd =
        typeof args.cwd === 'string' && args.cwd.trim()
          ? safeWorkspacePath(root, args.cwd.trim())
          : root
      if (!isWithinBase(cwd, root)) {
        return `Error: Working directory "${cwd}" must be inside the active workspace.`
      }
      const mode = getToolPermissionMode()
      if (!ctx.bypassApproval && mode === 'auto') {
        const audit = await auditCommandWithLlm(command, cwd)
        if (!audit.safe) {
          return `Blocked by Auto security audit: ${audit.reason}`
        }
      }
      return await runWithAlwaysAskGate(
        'run_command',
        `running command "${command.slice(0, 120)}"`,
        args,
        ctx,
        async (approvedArgs) => {
          const cmd = String(approvedArgs.command ?? command).trim()
          const timeoutMs =
            typeof approvedArgs.timeout_ms === 'number' && Number.isFinite(approvedArgs.timeout_ms)
              ? Math.max(1_000, Math.min(MAX_CMD_TIMEOUT_MS, Math.round(approvedArgs.timeout_ms)))
              : DEFAULT_CMD_TIMEOUT_MS
          try {
            const { stdout, stderr } = await execAsync(cmd, {
              cwd,
              timeout: timeoutMs,
              maxBuffer: 1024 * 1024
            })
            const combined = [stdout.trim(), stderr.trim()].filter(Boolean).join('\n')
            const clipped =
              combined.length > MAX_CMD_OUTPUT_CHARS
                ? `...${combined.slice(combined.length - MAX_CMD_OUTPUT_CHARS)}`
                : combined
            return `Exit code: 0\n${clipped || '(no output)'}`
          } catch (error) {
            const err = error as {
              code?: number | string
              stdout?: string | Buffer
              stderr?: string | Buffer
              message?: string
            }
            const out = String(err.stdout ?? '').trim()
            const errOut = String(err.stderr ?? err.message ?? '').trim()
            const combined = [out, errOut].filter(Boolean).join('\n')
            const clipped =
              combined.length > MAX_CMD_OUTPUT_CHARS
                ? `...${combined.slice(combined.length - MAX_CMD_OUTPUT_CHARS)}`
                : combined
            return `Exit code: ${typeof err.code === 'number' ? err.code : 1}\n${clipped || '(failed with no output)'}`
          }
        }
      )
    }
  }
]
