import crypto from 'node:crypto'
import { exec, execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { checkCommandSecurity } from '@offgrid/core/main/tools/workspace-tools'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'
import { redactText } from '../security/privacy-guard'

const execAsync = promisify(exec)
const execFileAsync = promisify(execFile)

const WORKSPACE_KEY = 'coding:workspace_root'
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
const CODE_EXTS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.py',
  '.rs',
  '.go',
  '.md',
  '.json',
  '.css'
])

interface EditOperation {
  relPath: string
  original: string
  existed: boolean
  proposed: string
  diff: string
}

interface StoredEditPlan {
  id: string
  workspace: string
  operations: EditOperation[]
  applied: boolean
  createdAt: number
}

function walkWorkspaceFiles(root: string, maxFiles = 250): string[] {
  const out: string[] = []
  const stack: string[] = [root]
  while (stack.length > 0 && out.length < maxFiles) {
    const dir = stack.pop()!
    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (out.length >= maxFiles) break
      if (entry.name.startsWith('.') && entry.name !== '.cursorrules') continue
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        if (!IGNORE_DIRS.has(entry.name)) stack.push(full)
      } else if (entry.isFile() && CODE_EXTS.has(path.extname(entry.name).toLowerCase())) {
        out.push(path.relative(root, full).split(path.sep).join('/'))
      }
    }
  }
  return out.sort()
}

function extractSymbols(content: string): string[] {
  const symbols: string[] = []
  const re =
    /^(?:export\s+)?(?:async\s+)?(?:function|class|interface|type|const|def)\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm
  for (const m of content.matchAll(re)) {
    if (m[1]) symbols.push(m[1])
    if (symbols.length >= 12) break
  }
  return symbols
}

function safeWorkspaceFile(root: string, relPath: string): string {
  const clean = relPath.replace(/\\/g, '/').replace(/^\/+/, '')
  const resolved = path.resolve(root, clean)
  const rootResolved = path.resolve(root)
  if (resolved !== rootResolved && !resolved.startsWith(`${rootResolved}${path.sep}`)) {
    throw new Error('Path escapes bound workspace.')
  }
  const realRoot = fs.realpathSync(rootResolved)
  let existing = resolved
  while (!fs.existsSync(existing) && existing !== rootResolved) existing = path.dirname(existing)
  const realExisting = fs.realpathSync(existing)
  const relative = path.relative(realRoot, realExisting)
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error('Path escapes bound workspace.')
  }
  return resolved
}

function makeSimpleDiff(relPath: string, before: string, after: string): string {
  const a = before.split(/\r?\n/)
  const b = after.split(/\r?\n/)
  const out = [`--- a/${relPath}`, `+++ b/${relPath}`]
  const max = Math.max(a.length, b.length)
  for (let i = 0; i < max; i++) {
    if (a[i] !== b[i]) {
      if (a[i] !== undefined) out.push(`- ${a[i]}`)
      if (b[i] !== undefined) out.push(`+ ${b[i]}`)
    }
  }
  return out.join('\n')
}

export function changePlan(
  plan: StoredEditPlan,
  apply: boolean
): { ok: boolean; error?: string; appliedCount?: number; revertedCount?: number } {
  const completed: Array<{ file: string; existed: boolean; content: string }> = []
  try {
    for (const op of plan.operations) {
      const file = safeWorkspaceFile(plan.workspace, op.relPath)
      const exists = fs.existsSync(file)
      const expectedExists = apply ? op.existed : true
      const expected = apply ? op.original : op.proposed
      if (exists !== expectedExists || (exists && fs.readFileSync(file, 'utf8') !== expected)) {
        return { ok: false, error: `File changed since preview: ${op.relPath}` }
      }
    }
    for (const op of plan.operations) {
      const file = safeWorkspaceFile(plan.workspace, op.relPath)
      const existed = fs.existsSync(file)
      const content = existed ? fs.readFileSync(file, 'utf8') : ''
      completed.push({ file, existed, content })
      if (!apply && !op.existed) fs.unlinkSync(file)
      else {
        fs.mkdirSync(path.dirname(file), { recursive: true })
        fs.writeFileSync(file, apply ? op.proposed : op.original, 'utf8')
      }
    }
    plan.applied = apply
    return apply
      ? { ok: true, appliedCount: completed.length }
      : { ok: true, revertedCount: completed.length }
  } catch (error) {
    const failures: string[] = []
    for (const previous of completed.reverse()) {
      try {
        if (previous.existed) fs.writeFileSync(previous.file, previous.content, 'utf8')
        else if (fs.existsSync(previous.file)) fs.unlinkSync(previous.file)
      } catch {
        failures.push(path.relative(plan.workspace, previous.file))
      }
    }
    const reason = error instanceof Error ? error.message : 'Edit failed.'
    return {
      ok: false,
      error: failures.length ? `${reason} Recovery failed for: ${failures.join(', ')}` : reason
    }
  }
}

export function registerCodingService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  const editPlans = new Map<string, StoredEditPlan>()
  const getWorkspace = (): string => getProKv<string>(api, WORKSPACE_KEY, '')

  const parseGitStatusEntries = (stdout: string): Array<{ status: string; path: string }> => {
    const tokens = stdout.split('\0').filter((t) => t.length > 0)
    const entries: Array<{ status: string; path: string }> = []
    for (let i = 0; i < tokens.length; i++) {
      const rec = tokens[i]!
      if (rec.length < 4) continue
      const status = rec.slice(0, 2)
      const filePath = rec.slice(3)
      // In porcelain -z, R/C records are followed by an extra NUL-separated old-path token.
      if (status[0] === 'R' || status[0] === 'C' || status[1] === 'R' || status[1] === 'C') {
        i += 1
      }
      entries.push({ status, path: filePath })
    }
    return entries
  }

  api.registerIpcHandler('pro:coding:workspace:get', () => ({ root: getWorkspace() }))

  api.registerIpcHandler('pro:coding:workspace:set', (_e, dir: unknown) => {
    const clean = typeof dir === 'string' ? path.resolve(dir.trim()) : ''
    if (!clean || !fs.existsSync(clean) || !fs.statSync(clean).isDirectory()) {
      return { ok: false, root: getWorkspace(), error: 'Folder does not exist.' }
    }
    setProKv(api, WORKSPACE_KEY, clean)
    return { ok: true, root: clean }
  })

  api.registerIpcHandler('pro:coding:list-files', (_e, maxFiles?: unknown) => {
    const root = getWorkspace()
    if (!root || !fs.existsSync(root)) return { root: '', files: [] as string[] }
    const limit = Math.min(1000, Math.max(1, Number(maxFiles) || 500))
    return { root, files: walkWorkspaceFiles(root, limit) }
  })

  // Aider-style compact repo map
  api.registerIpcHandler('pro:coding:repo-map', (_e, maxFiles?: unknown) => {
    const root = getWorkspace()
    if (!root || !fs.existsSync(root)) return { root: '', files: [], mapText: '' }
    const files = walkWorkspaceFiles(root, Math.min(300, Number(maxFiles) || 120))
    const entries = files.map((relPath) => {
      try {
        const content = fs.readFileSync(safeWorkspaceFile(root, relPath), 'utf8').slice(0, 8192)
        return { path: relPath, symbols: extractSymbols(content) }
      } catch {
        return { path: relPath, symbols: [] as string[] }
      }
    })
    const mapText = entries
      .map((e) => (e.symbols.length > 0 ? `${e.path}: ${e.symbols.join(', ')}` : e.path))
      .join('\n')
    return { root, files: entries, mapText }
  })

  // Repo rules auto-loader (AGENTS.md / CLAUDE.md / .cursorrules)
  api.registerIpcHandler('pro:coding:repo-rules', () => {
    const root = getWorkspace()
    if (!root || !fs.existsSync(root)) return { files: [], combined: '' }
    const candidates = ['AGENTS.md', 'CLAUDE.md', '.cursorrules', '.github/copilot-instructions.md']
    const loaded: Array<{ file: string; content: string }> = []
    for (const rel of candidates) {
      const full = path.join(root, rel)
      if (fs.existsSync(full)) {
        try {
          loaded.push({ file: rel, content: fs.readFileSync(full, 'utf8').slice(0, 12_000) })
        } catch {
          // skip unreadable
        }
      }
    }
    return {
      files: loaded,
      combined: loaded.map((l) => `## ${l.file}\n${l.content}`).join('\n\n')
    }
  })

  // Cursor-style @file / @folder / @git mention resolver
  api.registerIpcHandler('pro:coding:resolve-mentions', async (_e, prompt: unknown) => {
    const root = getWorkspace()
    const text = String(prompt ?? '')
    const mentions: Array<{ tag: string; kind: 'file' | 'folder' | 'git'; content: string }> = []
    if (!root || !fs.existsSync(root)) return { mentions }

    for (const m of text.matchAll(/@(file|folder|git)(?::([^\s]+))?/g)) {
      const kind = m[1] as 'file' | 'folder' | 'git'
      const target = m[2] ?? ''
      if (kind === 'git') {
        try {
          const { stdout } = await execFileAsync('git', ['diff', '--stat'], {
            cwd: root,
            timeout: 5000
          })
          mentions.push({ tag: m[0], kind: 'git', content: stdout.trim() || 'Clean working tree.' })
        } catch {
          mentions.push({ tag: m[0], kind: 'git', content: 'Git repository unavailable.' })
        }
      } else if (kind === 'file' && target) {
        try {
          const full = safeWorkspaceFile(root, target)
          if (fs.existsSync(full) && fs.statSync(full).isFile()) {
            mentions.push({
              tag: m[0],
              kind: 'file',
              content: fs.readFileSync(full, 'utf8').slice(0, 16_000)
            })
          }
        } catch {
          // ignore
        }
      } else if (kind === 'folder' && target) {
        try {
          const full = safeWorkspaceFile(root, target)
          if (fs.existsSync(full) && fs.statSync(full).isDirectory()) {
            const list = walkWorkspaceFiles(full, 40)
            mentions.push({ tag: m[0], kind: 'folder', content: list.join('\n') })
          }
        } catch {
          // ignore
        }
      }
    }
    return { mentions }
  })

  // Local Git Diff Reviewer & Commit Draft (read-only, never auto-commits)
  api.registerIpcHandler('pro:coding:git-review', async () => {
    const root = getWorkspace()
    if (!root || !fs.existsSync(root)) {
      return { ok: false, error: 'Bind a workspace folder first.' }
    }
    try {
      const [statusRes, diffRes] = await Promise.all([
        execFileAsync('git', ['status', '--porcelain=v1', '-z'], { cwd: root, timeout: 6000 }),
        execFileAsync('git', ['diff', '--stat'], { cwd: root, timeout: 6000 })
      ])
      const changedFileEntries = parseGitStatusEntries(statusRes.stdout)
      const changedFiles = changedFileEntries.map((entry) => `${entry.status} ${entry.path}`)
      const draftCommit =
        changedFiles.length === 0
          ? 'No uncommitted changes.'
          : `chore: update ${changedFiles.length} file${changedFiles.length === 1 ? '' : 's'} (${changedFileEntries
              .slice(0, 3)
              .map((entry) => entry.path)
              .join(', ')})`
      return {
        ok: true,
        changedFiles,
        changedFileEntries,
        diffStat: diffRes.stdout.trim(),
        draftCommit
      }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Git review failed.' }
    }
  })

  // Stack-trace / terminal error parser
  api.registerIpcHandler('pro:coding:parse-errors', (_e, logText: unknown) => {
    const root = getWorkspace()
    const raw = String(logText ?? '')
    const matches: Array<{
      file: string
      line: number
      col: number
      message: string
      snippet: string
    }> = []
    const re = /([^\s(:]+\.[a-z]{1,4})[(:](\d+)[,:](\d+)\)?[:\s-]+(.+)/gi
    for (const m of raw.matchAll(re)) {
      const file = m[1]!
      const line = Number(m[2]) || 1
      const col = Number(m[3]) || 1
      const message = (m[4] ?? '').trim()
      let snippet = ''
      if (root) {
        try {
          const full = safeWorkspaceFile(root, file)
          if (fs.existsSync(full)) {
            const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/)
            const start = Math.max(0, line - 3)
            const end = Math.min(lines.length, line + 3)
            snippet = lines
              .slice(start, end)
              .map((text, idx) => `${start + idx + 1}: ${text}`)
              .join('\n')
          }
        } catch {
          // ignore
        }
      }
      matches.push({ file, line, col, message, snippet })
      if (matches.length >= 20) break
    }
    return { errors: matches }
  })

  // Multi-file atomic edit plan: preview / apply-all / revert-all
  api.registerIpcHandler(
    'pro:coding:plan-edits',
    (
      _e,
      edits?: Array<{ relPath: string; proposed: string } | null> | null,
      options?: { workspace?: string; expectedVersion?: string } | null
    ) => {
      const root = getWorkspace()
      if (!root) return { ok: false, error: 'Bind a workspace folder first.' }
      if (options?.workspace && path.resolve(options.workspace) !== path.resolve(root)) {
        return {
          ok: false,
          error: 'Workspace changed since this edit was generated. Re-run in the active workspace.'
        }
      }
      const ops: EditOperation[] = []
      const seen = new Set<string>()
      for (const ed of edits ?? []) {
        if (
          typeof ed?.relPath !== 'string' ||
          !ed.relPath.trim() ||
          typeof ed.proposed !== 'string'
        ) {
          return { ok: false, error: 'Each edit needs a file path and proposed text.' }
        }
        const full = safeWorkspaceFile(root, ed.relPath)
        const key = process.platform === 'win32' ? full.toLowerCase() : full
        if (seen.has(key))
          return { ok: false, error: 'An edit plan cannot contain the same file twice.' }
        seen.add(key)
        const existed = fs.existsSync(full)
        const original = existed ? fs.readFileSync(full, 'utf8') : ''
        if (options?.expectedVersion && (edits?.length ?? 0) === 1) {
          const actualVersion = crypto.createHash('sha256').update(original, 'utf8').digest('hex')
          if (actualVersion !== options.expectedVersion) {
            return {
              ok: false,
              error:
                'Source file changed on disk since AI read it. Regenerate the edit before staging.'
            }
          }
        }
        ops.push({
          relPath: ed.relPath,
          original,
          existed,
          proposed: ed.proposed,
          diff: makeSimpleDiff(ed.relPath, original, ed.proposed)
        })
      }
      const plan: StoredEditPlan = {
        id: crypto.randomUUID(),
        workspace: root,
        operations: ops,
        applied: false,
        createdAt: Date.now()
      }
      editPlans.set(plan.id, plan)
      return { ok: true, plan }
    }
  )

  api.registerIpcHandler('pro:coding:apply-plan', (_e, planId: unknown) => {
    const plan = editPlans.get(String(planId ?? ''))
    if (!plan) return { ok: false, error: 'Edit plan not found.' }
    if (plan.applied) return { ok: false, error: 'This plan is already applied.' }
    return changePlan(plan, true)
  })

  api.registerIpcHandler('pro:coding:revert-plan', (_e, planId: unknown) => {
    const plan = editPlans.get(String(planId ?? ''))
    if (!plan) return { ok: false, error: 'Edit plan not found.' }
    if (!plan.applied) return { ok: false, error: 'This plan is not applied.' }
    return changePlan(plan, false)
  })

  // Repo architecture Mermaid diagrammer
  api.registerIpcHandler('pro:coding:diagram', () => {
    const root = getWorkspace()
    if (!root || !fs.existsSync(root))
      return { mermaid: 'flowchart LR\n  Workspace["Bind a folder to inspect architecture"]' }
    const files = walkWorkspaceFiles(root, 40)
    const edges: string[] = []
    const idOf = (p: string): string => `n_${p.replace(/[^a-zA-Z0-9]/g, '_')}`
    const nodes = new Set<string>()

    for (const rel of files) {
      nodes.add(`  ${idOf(rel)}["${rel}"]`)
      try {
        const content = fs.readFileSync(safeWorkspaceFile(root, rel), 'utf8').slice(0, 8192)
        for (const m of content.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
          const targetRel = path
            .normalize(path.join(path.dirname(rel), m[1]!))
            .split(path.sep)
            .join('/')
          const match = files.find(
            (f) => f === targetRel || f.startsWith(`${targetRel}.`) || f === `${targetRel}/index.ts`
          )
          if (match) {
            edges.push(`  ${idOf(rel)} --> ${idOf(match)}`)
          }
        }
      } catch {
        // skip
      }
    }
    const mermaid = ['flowchart LR', ...Array.from(nodes).slice(0, 25), ...edges.slice(0, 35)].join(
      '\n'
    )
    return { mermaid }
  })

  // Hybrid keyword + BM25-style workspace search
  api.registerIpcHandler('pro:coding:search', (_e, query: unknown) => {
    const root = getWorkspace()
    const terms = String(query ?? '')
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 2)
    if (!root || !fs.existsSync(root) || terms.length === 0) return { hits: [] }
    const files = walkWorkspaceFiles(root, 150)
    const hits: Array<{ path: string; score: number; snippet: string }> = []
    for (const rel of files) {
      try {
        const content = fs.readFileSync(safeWorkspaceFile(root, rel), 'utf8').slice(0, 24_000)
        const lower = content.toLowerCase()
        let score = 0
        for (const term of terms) {
          if (rel.toLowerCase().includes(term)) score += 3
          if (lower.includes(term)) score += 1
        }
        if (score > 0) {
          const idx = lower.indexOf(terms[0]!)
          const snippet =
            idx >= 0
              ? content
                  .slice(Math.max(0, idx - 60), idx + 140)
                  .replace(/\s+/g, ' ')
                  .trim()
              : content.slice(0, 140).replace(/\s+/g, ' ').trim()
          hits.push({ path: rel, score, snippet })
        }
      } catch {
        // skip
      }
    }
    hits.sort((a, b) => b.score - a.score)
    return { hits: hits.slice(0, 20) }
  })

  api.registerIpcHandler('pro:coding:read-file', (_e, relPath: unknown) => {
    const root = getWorkspace()
    const rel = String(relPath ?? '').trim()
    if (!root || !fs.existsSync(root)) return { ok: false, error: 'Bind a workspace folder first.' }
    if (!rel) return { ok: false, error: 'Provide a relative file path.' }
    try {
      const target = safeWorkspaceFile(root, rel)
      if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
        return { ok: false, error: `File not found: ${rel}` }
      }
      const raw = fs.readFileSync(target, 'utf8')
      const truncated = raw.length > 65_536
      return { ok: true, path: rel, content: truncated ? raw.slice(0, 65_536) : raw, truncated }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Unable to read file.' }
    }
  })

  api.registerIpcHandler('pro:coding:run', async (_e, cmd: unknown) => {
    const root = getWorkspace()
    const command = String(cmd ?? '').trim()
    if (!root || !fs.existsSync(root)) {
      return { ok: false, exitCode: 1, stdout: '', stderr: 'Bind a workspace folder first.' }
    }
    if (!command) {
      return { ok: false, exitCode: 1, stdout: '', stderr: 'Enter a command to run.' }
    }
    const security = checkCommandSecurity(command)
    if (!security.allowed) {
      return {
        ok: false,
        exitCode: 1,
        stdout: '',
        stderr: security.reason ?? 'Command blocked by security policy.'
      }
    }
    try {
      const { stdout, stderr } = await execAsync(command, {
        cwd: root,
        timeout: 60_000,
        maxBuffer: 1024 * 1024,
        windowsHide: true
      })
      return { ok: true, exitCode: 0, stdout: String(stdout), stderr: String(stderr) }
    } catch (err) {
      const execErr = err as { code?: unknown; stdout?: unknown; stderr?: unknown; message?: string }
      return {
        ok: false,
        exitCode: typeof execErr.code === 'number' ? execErr.code : 1,
        stdout: String(execErr.stdout ?? ''),
        stderr: String(execErr.stderr ?? (err instanceof Error ? err.message : 'Command failed.'))
      }
    }
  })

  // Full Git branch, log, status & unified diff inspector
  api.registerIpcHandler('pro:coding:git-details', async () => {
    const root = getWorkspace()
    if (!root || !fs.existsSync(root)) {
      return { ok: false, error: 'Bind a workspace folder first.' }
    }
    try {
      const [branchRes, logRes, statusRes, diffRes, statRes] = await Promise.all([
        execFileAsync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: root, timeout: 6000 }),
        execFileAsync('git', ['log', '-n', '10', '--oneline'], { cwd: root, timeout: 6000 }).catch(
          () => ({ stdout: '' })
        ),
        execFileAsync('git', ['status', '--porcelain=v1', '-z'], { cwd: root, timeout: 6000 }),
        execFileAsync('git', ['diff'], { cwd: root, timeout: 6000, maxBuffer: 1024 * 1024 }),
        execFileAsync('git', ['diff', '--stat'], { cwd: root, timeout: 6000 })
      ])
      const changedFileEntries = parseGitStatusEntries(statusRes.stdout)
      const changedFiles = changedFileEntries.map((entry) => `${entry.status} ${entry.path}`)
      const commits = logRes.stdout.trim().split(/\r?\n/).filter(Boolean)
      const rawDiff = diffRes.stdout
      const diffTruncated = rawDiff.length > 48_000
      return {
        ok: true,
        branch: branchRes.stdout.trim(),
        commits,
        changedFiles,
        changedFileEntries,
        diffStat: statRes.stdout.trim(),
        diff: diffTruncated ? rawDiff.slice(0, 48_000) : rawDiff,
        diffTruncated
      }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Git details unavailable.' }
    }
  })

  // package.json scripts & dependency inspector
  api.registerIpcHandler('pro:coding:package-json', () => {
    const root = getWorkspace()
    if (!root || !fs.existsSync(root)) {
      return { ok: false, error: 'Bind a workspace folder first.' }
    }
    try {
      const pkgPath = safeWorkspaceFile(root, 'package.json')
      if (!fs.existsSync(pkgPath)) {
        return { ok: false, error: 'No package.json in workspace root.' }
      }
      const parsed = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
        name?: string
        version?: string
        scripts?: Record<string, string>
        dependencies?: Record<string, string>
        devDependencies?: Record<string, string>
      }
      return {
        ok: true,
        name: parsed.name ?? 'workspace',
        version: parsed.version ?? '0.0.0',
        scripts: parsed.scripts ?? {},
        dependencies: parsed.dependencies ?? {},
        devDependencies: parsed.devDependencies ?? {}
      }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to parse package.json.'
      }
    }
  })

  // Local symbol definition finder across workspace files
  api.registerIpcHandler('pro:coding:symbols', (_e, query: unknown) => {
    const root = getWorkspace()
    if (!root || !fs.existsSync(root)) return { symbols: [] }
    const filter = String(query ?? '').trim().toLowerCase()
    const files = walkWorkspaceFiles(root, 180)
    const symbols: Array<{
      symbol: string
      kind: string
      path: string
      line: number
      snippet: string
    }> = []
    const defRe =
      /^\s*(?:export\s+)?(?:async\s+)?(?:(function|class|interface|type|enum|const|def|fn|struct)\s+([A-Za-z_][A-Za-z0-9_]*))/
    for (const rel of files) {
      try {
        const lines = fs.readFileSync(safeWorkspaceFile(root, rel), 'utf8').slice(0, 32_000).split(/\r?\n/)
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i]!
          const m = defRe.exec(line)
          if (!m) continue
          const kind = m[1]!
          const symbol = m[2]!
          if (filter && !symbol.toLowerCase().includes(filter) && !rel.toLowerCase().includes(filter)) {
            continue
          }
          symbols.push({
            symbol,
            kind,
            path: rel,
            line: i + 1,
            snippet: line.trim().slice(0, 120)
          })
          if (symbols.length >= 120) return { symbols }
        }
      } catch {
        // skip
      }
    }
    return { symbols }
  })

  // Local secret scanner reusing privacy-guard (never returns raw secret values)
  api.registerIpcHandler('pro:coding:scan-secrets', () => {
    const root = getWorkspace()
    if (!root || !fs.existsSync(root)) {
      return { ok: false, findings: [], error: 'Bind a workspace folder first.' }
    }
    const files = walkWorkspaceFiles(root, 180)
    const findings: Array<{ path: string; line: number; kind: string; preview: string }> = []
    for (const rel of files) {
      try {
        const lines = fs.readFileSync(safeWorkspaceFile(root, rel), 'utf8').slice(0, 32_000).split(/\r?\n/)
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i]!
          if (!line.trim()) continue
          const res = redactText(line)
          const secretFinding = res.findings.find(
            (f) => f.kind !== 'User path' && f.kind !== 'Email' && f.kind !== 'Phone'
          )
          if (secretFinding) {
            findings.push({
              path: rel,
              line: i + 1,
              kind: secretFinding.kind,
              preview: res.redacted.trim().slice(0, 140)
            })
            if (findings.length >= 80) return { ok: true, findings }
          }
        }
      } catch {
        // skip
      }
    }
    return { ok: true, findings }
  })

  // TODO / FIXME / HACK / XXX scanner across workspace
  api.registerIpcHandler('pro:coding:scan-todos', () => {
    const root = getWorkspace()
    if (!root || !fs.existsSync(root)) return { items: [] }
    const files = walkWorkspaceFiles(root, 180)
    const items: Array<{ path: string; line: number; tag: string; text: string }> = []
    const todoRe = /\b(TODO|FIXME|HACK|XXX)\b[:\s-]*(.*)/
    for (const rel of files) {
      try {
        const lines = fs.readFileSync(safeWorkspaceFile(root, rel), 'utf8').slice(0, 32_000).split(/\r?\n/)
        for (let i = 0; i < lines.length; i++) {
          const m = todoRe.exec(lines[i]!)
          if (!m) continue
          items.push({
            path: rel,
            line: i + 1,
            tag: m[1]!,
            text: (m[2] ?? '').trim().slice(0, 140)
          })
          if (items.length >= 120) return { items }
        }
      } catch {
        // skip
      }
    }
    return { items }
  })

  // Context-aware prompt assembler (active file + repo rules + git diff + error log)
  api.registerIpcHandler(
    'pro:coding:assemble-prompt',
    async (
      _e,
      payload?: {
        task?: string
        activeFile?: string | null
        includeRules?: boolean
        includeGitDiff?: boolean
        errorLog?: string
      } | null
    ) => {
      const root = getWorkspace()
      const parts: string[] = []
      const task = String(payload?.task ?? '').trim()
      if (task) parts.push(`## Task\n${task}`)

      if (root && fs.existsSync(root)) {
        if (payload?.includeRules) {
          for (const ruleFile of ['AGENTS.md', '.cursorrules', 'CLAUDE.md']) {
            try {
              const full = safeWorkspaceFile(root, ruleFile)
              if (fs.existsSync(full)) {
                parts.push(`## ${ruleFile}\n${fs.readFileSync(full, 'utf8').slice(0, 4000)}`)
              }
            } catch {
              // skip
            }
          }
        }
        if (payload?.activeFile) {
          try {
            const full = safeWorkspaceFile(root, payload.activeFile)
            if (fs.existsSync(full)) {
              const content = fs.readFileSync(full, 'utf8').slice(0, 12_000)
              parts.push(`## File: ${payload.activeFile}\n\`\`\`\n${content}\n\`\`\``)
            }
          } catch {
            // skip
          }
        }
        if (payload?.includeGitDiff) {
          try {
            const { stdout } = await execFileAsync('git', ['diff'], {
              cwd: root,
              timeout: 6000,
              maxBuffer: 512 * 1024
            })
            if (stdout.trim()) {
              parts.push(`## Git Diff\n\`\`\`diff\n${stdout.slice(0, 10_000)}\n\`\`\``)
            }
          } catch {
            // skip
          }
        }
      }

      const errText = String(payload?.errorLog ?? '').trim()
      if (errText) {
        parts.push(`## Errors\n\`\`\`\n${errText.slice(0, 4000)}\n\`\`\``)
      }

      const assembled = parts.join('\n\n')
      return {
        prompt: assembled,
        approxTokens: Math.ceil(assembled.length / 4)
      }
    }
  )

  // Local AI coding assistant (explain, review, fix-error, gen-tests, commit-msg, edit-file, refactor)
  type CodingAiMode =
    | 'explain'
    | 'review'
    | 'fix-error'
    | 'gen-tests'
    | 'commit-msg'
    | 'edit-file'
    | 'refactor'

  const AI_SYSTEM_PROMPTS: Record<CodingAiMode, string> = {
    explain:
      'You are a senior software engineer. Explain the file clearly: purpose, data flow, key invariants, and edge cases. Be concise and cite exact symbol names.',
    review:
      'You are a strict security and correctness code reviewer. Identify concrete bugs, race conditions, security flaws, or missing edge-case guards with line references. Skip praise.',
    'fix-error':
      'You are a debugging assistant. Given the compiler/test errors and source file, diagnose the root cause and provide the exact corrected code or patch.',
    'gen-tests':
      'You are a test engineer. Write thorough, runnable unit tests (Vitest/Jest style for TS/JS or idiomatic tests for the file language) covering normal cases and edge cases. Return code only.',
    'commit-msg':
      'You are a release engineer. Write a concise Conventional Commit title + bulleted body summarizing the git diff, plus a short PR summary.',
    'edit-file':
      'You are a precise code editor. Apply the user instruction to the provided file and return ONLY the complete updated file contents with no markdown code fences or commentary.',
    refactor:
      'You are a senior engineer. Refactor the provided file for clarity, shallow nesting, and strong types while preserving exact behavior. Return ONLY the complete updated file contents with no markdown code fences or commentary.'
  }

  api.registerIpcHandler(
    'pro:coding:ai-assist',
    async (
      _e,
      payload?: {
        mode?: CodingAiMode
        instruction?: string
        activeFile?: string | null
        errorLog?: string
      } | null
    ) => {
      if (!api.llm.hasTextModel()) {
        return {
          ok: false,
          error: 'Load a text model in Models first to run AI Coding Mode actions.'
        }
      }
      const mode: CodingAiMode =
        payload?.mode && payload.mode in AI_SYSTEM_PROMPTS ? payload.mode : 'explain'
      const root = getWorkspace()
      const contextParts: string[] = []

      const isReplacementMode = mode === 'edit-file' || mode === 'refactor'
      let sourceVersion: string | undefined
      if (isReplacementMode && (!root || !fs.existsSync(root) || !payload?.activeFile)) {
        return {
          ok: false,
          error: 'Open a file in the bound workspace before running AI Edit or AI Refactor.'
        }
      }
      if (payload?.instruction?.trim()) {
        contextParts.push(`Instruction: ${payload.instruction.trim()}`)
      }
      if (root && fs.existsSync(root) && payload?.activeFile) {
        try {
          const full = safeWorkspaceFile(root, payload.activeFile)
          if (!fs.existsSync(full)) {
            if (isReplacementMode) {
              return {
                ok: false,
                error: 'Selected file no longer exists on disk. Reopen a file before running AI Edit or AI Refactor.'
              }
            }
          } else {
            const raw = fs.readFileSync(full, 'utf8')
            if (isReplacementMode) {
              const MAX_WHOLE_FILE_CHARS = 24_000
              if (raw.length > MAX_WHOLE_FILE_CHARS) {
                return {
                  ok: false,
                  error: `File is too large for whole-file AI replacement (${raw.length.toLocaleString()} chars; max ${MAX_WHOLE_FILE_CHARS.toLocaleString()}).`
                }
              }
              sourceVersion = crypto.createHash('sha256').update(raw, 'utf8').digest('hex')
              contextParts.push(`File (${payload.activeFile}):\n\`\`\`\n${raw}\n\`\`\``)
            } else {
              const content = raw.slice(0, 14_000)
              contextParts.push(`File (${payload.activeFile}):\n\`\`\`\n${content}\n\`\`\``)
            }
          }
        } catch (err) {
          if (isReplacementMode) {
            return {
              ok: false,
              error:
                err instanceof Error
                  ? err.message
                  : 'Unable to read the selected file for whole-file AI replacement.'
            }
          }
        }
      }
      if (isReplacementMode && !sourceVersion) {
        return {
          ok: false,
          error: 'A complete source read is required before running AI Edit or AI Refactor.'
        }
      }
      if (mode === 'commit-msg' || (mode === 'review' && !payload?.activeFile)) {
        if (root && fs.existsSync(root)) {
          try {
            const [stagedRes, unstagedRes] = await Promise.all([
              mode === 'commit-msg'
                ? execFileAsync('git', ['diff', '--cached'], {
                    cwd: root,
                    timeout: 6000,
                    maxBuffer: 512 * 1024
                  }).catch(() => ({ stdout: '' }))
                : Promise.resolve({ stdout: '' }),
              execFileAsync('git', ['diff'], {
                cwd: root,
                timeout: 6000,
                maxBuffer: 512 * 1024
              }).catch(() => ({ stdout: '' }))
            ])
            const staged = stagedRes.stdout.trim()
            const unstaged = unstagedRes.stdout.trim()
            if (staged) {
              contextParts.push(`Staged Git Diff:\n\`\`\`diff\n${staged.slice(0, 10_000)}\n\`\`\``)
            }
            if (unstaged) {
              contextParts.push(`Unstaged Git Diff:\n\`\`\`diff\n${unstaged.slice(0, 8_000)}\n\`\`\``)
            }
          } catch {
            // ignore
          }
        }
      }
      if (mode === 'fix-error' && payload?.errorLog?.trim()) {
        contextParts.push(`Errors:\n\`\`\`\n${payload.errorLog.trim().slice(0, 5000)}\n\`\`\``)
      }

      if (contextParts.length === 0) {
        return {
          ok: false,
          error: 'Open a file, stage a git diff, or provide errors/instructions first.'
        }
      }

      try {
        const res = await api.llm.chatMessagesWithMeta(
          [
            { role: 'system', content: AI_SYSTEM_PROMPTS[mode] },
            { role: 'user', content: contextParts.join('\n\n') }
          ],
          60_000,
          3_072,
          { temperature: isReplacementMode || mode === 'fix-error' ? 0.15 : 0.3 }
        )
        if (isReplacementMode && res.truncated) {
          return {
            ok: false,
            error:
              'AI replacement stopped at the token limit and may be incomplete. Try a smaller file or narrower instruction.'
          }
        }
        const trimmed = res.text.trim()
        const stripped = isReplacementMode
          ? trimmed.replace(/^```[a-zA-Z0-9_-]*\r?\n/, '').replace(/\r?\n```$/, '')
          : trimmed
        return {
          ok: true,
          mode,
          output: stripped,
          ...(sourceVersion ? { sourceVersion, workspace: root } : {})
        }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'AI Coding Mode request failed.'
        }
      }
    }
  )
}
