import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { app, BrowserWindow, dialog, Notification } from 'electron'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'

const WATCHED_FOLDERS_KEY = 'power:watched_folders'
const SKILL_TRIGGERS_KEY = 'power:skill_triggers'
const SOURCE_PRIORITY_KEY = 'power:capture_source_priority'
const BRIEFING_SETTINGS_KEY = 'power:briefing_settings'

const WATCHABLE_EXTS = new Set([
  '.md',
  '.txt',
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.py',
  '.json',
  '.csv',
  '.yml',
  '.yaml'
])

export interface SkillPreset {
  id: string
  name: string
  description: string
  instructions: string
  trigger:
    | { kind: 'schedule'; at: string }
    | { kind: 'keyword'; keywords: string[] }
    | { kind: 'event'; on: 'calendar' | 'approval' }
    | null
}

const PRO_SKILL_PRESETS: SkillPreset[] = [
  {
    id: 'swarm-multi-perspective',
    name: 'Swarm Multi-Perspective Analyst',
    description:
      'Fans a complex prompt into 4 local angles (Memory, Notes/Docs, Critic, Synthesis) and merges into one structured brief.',
    instructions:
      'Analyze the request from four perspectives: (1) Private Memory & Entities, (2) Local Notes & Docs, (3) Critic & Risks, (4) Executive Synthesis. Cite local evidence with [1], [2].',
    trigger: { kind: 'keyword', keywords: ['swarm', 'multi-perspective', 'deep brief'] }
  },
  {
    id: 'morning-briefing',
    name: 'Morning Briefing',
    description: 'Compiles Day Ahead schedule, open Action Items, and yesterday carry-over.',
    instructions:
      'Summarize upcoming calendar events, top open to-dos, yesterday carry-over, and recommend a protected deep-work block.',
    trigger: { kind: 'schedule', at: '08:30' }
  },
  {
    id: 'meeting-to-actions',
    name: 'Meeting to Action Items',
    description:
      'Extracts commitments, owners, and draft follow-ups from meeting transcripts into Approvals.',
    instructions:
      'Read the meeting transcript, list every commitment with owner and due date, and queue consequential follow-ups for user approval.',
    trigger: { kind: 'keyword', keywords: ['meeting actions', 'extract commitments'] }
  },
  {
    id: 'deep-work-guard',
    name: 'Deep-Work Guard',
    description: 'Summarizes pending notices and protects focus blocks on your calendar.',
    instructions:
      'Review Reflect focus metrics and calendar gaps, defer non-urgent notifications, and protect 90-minute deep-work windows.',
    trigger: { kind: 'event', on: 'calendar' }
  },
  {
    id: 'dual-gpu-tuner',
    name: 'Dual-GPU Model Tuner',
    description:
      'Inspects active CUDA/Vulkan VRAM split and recommends optimal ctx-size and offload layers.',
    instructions:
      'Check system GPUs and active model size, compute KV-cache overhead, and recommend optimal tensor split and context window.',
    trigger: { kind: 'keyword', keywords: ['tune gpu', 'vram split', 'optimize model'] }
  }
]

function dirStats(dir: string): { files: number; bytes: number } {
  let files = 0
  let bytes = 0
  if (!fs.existsSync(dir)) return { files, bytes }
  const stack = [dir]
  while (stack.length > 0) {
    const cur = stack.pop()!
    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(cur, { withFileTypes: true })
    } catch {
      continue
    }
    for (const e of entries) {
      const full = path.join(cur, e.name)
      try {
        if (e.isDirectory()) stack.push(full)
        else if (e.isFile()) {
          files += 1
          bytes += fs.statSync(full).size
        }
      } catch {
        // skip
      }
    }
  }
  return { files, bytes }
}

export function registerKnowledgeWorkflowsService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  api.runMigration(
    `
    CREATE TABLE IF NOT EXISTS watched_files (
      path TEXT PRIMARY KEY,
      folder TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      mtime_ms INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS skill_trigger_audit (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      trigger_id TEXT NOT NULL,
      rule_name TEXT NOT NULL,
      outcome TEXT NOT NULL,
      detail TEXT,
      created_at INTEGER NOT NULL
    );
    `
  )

  const db = (): ReturnType<ProMainApi['getDB']> => api.getDB()
  const watchers = new Map<string, fs.FSWatcher>()

  const indexSingleFile = (folder: string, filePath: string): void => {
    try {
      if (!WATCHABLE_EXTS.has(path.extname(filePath).toLowerCase())) return
      const stat = fs.statSync(filePath)
      if (!stat.isFile() || stat.size > 512 * 1024) return
      const content = fs.readFileSync(filePath, 'utf8').slice(0, 32_000)
      db()
        .prepare(
          `INSERT INTO watched_files (path, folder, title, content, mtime_ms)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(path) DO UPDATE SET content = excluded.content, mtime_ms = excluded.mtime_ms`
        )
        .run(filePath, folder, path.basename(filePath), content, stat.mtimeMs)
    } catch {
      // skip unreadable
    }
  }

  const indexFolder = (folder: string): number => {
    if (!fs.existsSync(folder)) return 0
    let count = 0
    const stack = [folder]
    while (stack.length > 0 && count < 200) {
      const cur = stack.pop()!
      let entries: fs.Dirent[]
      try {
        entries = fs.readdirSync(cur, { withFileTypes: true })
      } catch {
        continue
      }
      for (const e of entries) {
        if (e.name.startsWith('.') || e.name === 'node_modules') continue
        const full = path.join(cur, e.name)
        if (e.isDirectory()) stack.push(full)
        else if (e.isFile() && WATCHABLE_EXTS.has(path.extname(e.name).toLowerCase())) {
          indexSingleFile(folder, full)
          count += 1
        }
      }
    }
    return count
  }

  const ensureWatch = (folder: string): void => {
    if (watchers.has(folder) || !fs.existsSync(folder)) return
    try {
      const w = fs.watch(folder, { recursive: true }, (_event, filename) => {
        if (!filename) return
        indexSingleFile(folder, path.join(folder, String(filename)))
      })
      watchers.set(folder, w)
    } catch {
      // recursive watch unsupported on some platforms
    }
  }

  // Start watching persisted folders
  for (const f of getProKv<string[]>(api, WATCHED_FOLDERS_KEY, [])) {
    ensureWatch(f)
  }

  // --- 10. Local File-System Knowledge Watcher ---
  api.registerIpcHandler('pro:watcher:folders:list', () => {
    const folders = getProKv<string[]>(api, WATCHED_FOLDERS_KEY, [])
    const counts = db()
      .prepare('SELECT folder, COUNT(*) AS c FROM watched_files GROUP BY folder')
      .all() as Array<{ folder: string; c: number }>
    const map = new Map(counts.map((r) => [r.folder, r.c]))
    return folders.map((folder) => ({ folder, indexedFiles: map.get(folder) ?? 0 }))
  })

  api.registerIpcHandler('pro:watcher:folders:add', (_e, folder: unknown) => {
    const clean = String(folder ?? '').trim()
    if (!clean || !fs.existsSync(clean)) return { ok: false, error: 'Folder not found.' }
    const list = getProKv<string[]>(api, WATCHED_FOLDERS_KEY, [])
    if (!list.includes(clean)) {
      setProKv(api, WATCHED_FOLDERS_KEY, [...list, clean])
    }
    const indexed = indexFolder(clean)
    ensureWatch(clean)
    return { ok: true, indexed }
  })

  api.registerIpcHandler('pro:watcher:folders:remove', (_e, folder: unknown) => {
    const clean = String(folder ?? '')
    watchers.get(clean)?.close()
    watchers.delete(clean)
    const next = getProKv<string[]>(api, WATCHED_FOLDERS_KEY, []).filter((f) => f !== clean)
    setProKv(api, WATCHED_FOLDERS_KEY, next)
    db().prepare('DELETE FROM watched_files WHERE folder = ?').run(clean)
    return { ok: true }
  })

  api.registerIpcHandler('pro:watcher:search', (_e, query: unknown) => {
    const q = String(query ?? '').trim()
    if (!q) return []
    const like = `%${q}%`
    return db()
      .prepare(
        `SELECT path, folder, title, substr(content, 1, 240) AS excerpt, mtime_ms AS mtimeMs
         FROM watched_files
         WHERE title LIKE ? OR content LIKE ?
         ORDER BY mtime_ms DESC LIMIT 15`
      )
      .all(like, like)
  })

  // --- 6. Local Markdown / JSON / Obsidian Export ---
  const saveExportFile = async (
    defaultName: string,
    content: string,
    toNotes?: boolean
  ): Promise<{ ok: boolean; path?: string }> => {
    if (toNotes) {
      const notesDir =
        getProKv<string>(api, 'notes:vault_dir', '') || path.join(app.getPath('userData'), 'notes')
      fs.mkdirSync(notesDir, { recursive: true })
      const dest = path.join(
        notesDir,
        defaultName.endsWith('.md') ? defaultName : `${defaultName}.md`
      )
      fs.writeFileSync(dest, content, 'utf8')
      return { ok: true, path: dest }
    }
    const res = await dialog.showSaveDialog({
      title: 'Export locally',
      defaultPath: defaultName
    })
    if (res.canceled || !res.filePath) return { ok: false }
    fs.writeFileSync(res.filePath, content, 'utf8')
    return { ok: true, path: res.filePath }
  }

  api.registerIpcHandler(
    'pro:export:content',
    async (_e, input?: { filename?: string; content?: string; toNotes?: boolean } | null) =>
      saveExportFile(
        String(input?.filename || 'export.md'),
        String(input?.content || ''),
        Boolean(input?.toNotes)
      )
  )

  // --- 2 & 3. One-Click Meeting -> Action Items + Intent -> MCP Approval Bridge ---
  api.registerIpcHandler('pro:meetings:extract-actions', (_e, meetingId: unknown) => {
    const row = db()
      .prepare('SELECT id, title, transcript, summary FROM meetings WHERE id = ?')
      .get(Number(meetingId)) as
      { id: number; title: string; transcript: string | null; summary: string | null } | undefined
    if (!row) return { ok: false, extracted: 0 }

    const sourceText = `${row.summary ?? ''}\n${row.transcript ?? ''}`
    const lines = sourceText
      .split(/[\r\n.]+/)
      .map((l) => l.trim())
      .filter(
        (l) =>
          l.length >= 10 &&
          /\b(will|need to|action|todo|follow up|send|schedule|review|prepare)\b/i.test(l)
      )

    const items = lines.length > 0 ? lines.slice(0, 8) : [`Follow up on ${row.title || 'meeting'}`]
    const now = Date.now()
    let extracted = 0
    for (const text of items) {
      const ownerMatch = text.match(/@([A-Za-z0-9_.-]+)/)
      db()
        .prepare(
          `INSERT INTO action_items (text, raw_text, entity_name, source_app, source_summary, status, created_at)
           VALUES (?, ?, ?, 'Meetings', ?, 'suggested', ?)`
        )
        .run(text, text, ownerMatch?.[1] ?? null, row.title, now)
      extracted += 1
    }
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send('crm:changed')
    }
    return { ok: true, extracted }
  })

  api.registerIpcHandler(
    'pro:actions:to-mcp-approval',
    (
      _e,
      input?: {
        title?: string
        connector?: string
        tool?: string
        detail?: string
        args?: Record<string, unknown>
      } | null
    ) => {
      const actionId = `mcp-bridge-${crypto.randomUUID()}`
      const now = Date.now()
      const info = db()
        .prepare(
          `INSERT INTO pro_approvals
            (action_id, kind, title, detail, source, connector, connector_id, tool, args_json, status, created_at)
           VALUES (?, 'mcp', ?, ?, 'intent-bridge', ?, 0, ?, ?, 'pending', ?)`
        )
        .run(
          actionId,
          String(input?.title || 'Follow-up action'),
          String(input?.detail || input?.title || ''),
          String(input?.connector || 'Local MCP'),
          String(input?.tool || 'create_task'),
          JSON.stringify(input?.args ?? { title: input?.title }),
          now
        )
      for (const win of BrowserWindow.getAllWindows()) {
        if (!win.isDestroyed()) win.webContents.send('approvals:changed')
      }
      return { ok: true, approvalId: Number(info.lastInsertRowid), actionId }
    }
  )

  // --- 1. Screen-Aware Dictation & Voice-to-Code ---
  api.registerIpcHandler('pro:dictation:screen-context', () => {
    const latest = db()
      .prepare(
        'SELECT app, window_title AS windowTitle, url, text, ts FROM frames ORDER BY id DESC LIMIT 1'
      )
      .get() as Record<string, unknown> | undefined
    return {
      activeFrame: latest ?? null,
      workspaceRoot: getProKv<string>(api, 'coding:workspace_root', '')
    }
  })

  // --- 4. Capture <-> Connector Source-of-Truth Priority ---
  api.registerIpcHandler('pro:capture:source-priority:get', () =>
    getProKv(api, SOURCE_PRIORITY_KEY, {
      preferConnectorFor: ['Notion', 'Linear', 'Jira', 'GitHub', 'Slack'],
      enabled: true
    })
  )
  api.registerIpcHandler(
    'pro:capture:source-priority:set',
    (_e, config: Record<string, unknown>) => {
      setProKv(api, SOURCE_PRIORITY_KEY, config)
      return config
    }
  )

  // --- 8. Storage & Retention Manager ---
  api.registerIpcHandler('pro:storage:summary', () => {
    const ud = app.getPath('userData')
    const dbFile = path.join(ud, 'memories.db')
    const dbBytes = fs.existsSync(dbFile) ? fs.statSync(dbFile).size : 0
    return {
      databaseBytes: dbBytes,
      captures: dirStats(path.join(ud, 'captures')),
      meetings: dirStats(path.join(ud, 'meetings')),
      voice: dirStats(path.join(ud, 'voice')),
      videos: dirStats(path.join(ud, 'generated-videos'))
    }
  })

  api.registerIpcHandler('pro:storage:prune', (_e, olderThanDays: unknown) => {
    const days = Math.max(1, Number(olderThanDays) || 30)
    const cutoffMs = Date.now() - days * 86_400_000
    const cutoffIso = new Date(cutoffMs).toISOString().replace('T', ' ').slice(0, 19)
    const resFrames = db().prepare('DELETE FROM frames WHERE ts < ?').run(cutoffIso)
    const resClip = db().prepare('DELETE FROM clipboard_items WHERE timestamp < ?').run(cutoffMs)
    return { ok: true, prunedFrames: resFrames.changes, prunedClipboard: resClip.changes }
  })

  // --- 11 & 14. Skills Framework Triggers & Built-in Pro Skill Presets ---
  api.registerIpcHandler('pro:skills:presets', () => PRO_SKILL_PRESETS)

  api.registerIpcHandler('pro:skills:triggers:list', () =>
    getProKv<
      Array<{ id: string; name: string; trigger: string; action: string; enabled: boolean }>
    >(api, SKILL_TRIGGERS_KEY, [])
  )

  api.registerIpcHandler(
    'pro:skills:triggers:add',
    (_e, rule?: { name?: string; trigger?: string; action?: string } | null) => {
      const list = getProKv<
        Array<{ id: string; name: string; trigger: string; action: string; enabled: boolean }>
      >(api, SKILL_TRIGGERS_KEY, [])
      const item = {
        id: crypto.randomUUID(),
        name: String(rule?.name || 'Trigger rule'),
        trigger: String(rule?.trigger || 'schedule:08:30'),
        action: String(rule?.action || ''),
        enabled: true
      }
      const next = [...list, item]
      setProKv(api, SKILL_TRIGGERS_KEY, next)
      return next
    }
  )

  api.registerIpcHandler('pro:skills:triggers:dry-run', (_e, id: unknown) => {
    const list = getProKv<Array<{ id: string; name: string; trigger: string; action: string }>>(
      api,
      SKILL_TRIGGERS_KEY,
      []
    )
    const found = list.find((r) => r.id === String(id))
    const detail = found
      ? `Dry-run matched trigger "${found.trigger}" -> would queue "${found.action}" for approval.`
      : 'Rule not found.'
    if (found) {
      db()
        .prepare(
          'INSERT INTO skill_trigger_audit (trigger_id, rule_name, outcome, detail, created_at) VALUES (?, ?, ?, ?, ?)'
        )
        .run(found.id, found.name, 'dry-run', detail, Date.now())
    }
    return { ok: Boolean(found), detail }
  })

  api.registerIpcHandler('pro:skills:triggers:audit', () =>
    db().prepare('SELECT * FROM skill_trigger_audit ORDER BY created_at DESC LIMIT 30').all()
  )

  // --- 12. Proactive Delivery & Morning Briefing ---
  api.registerIpcHandler('pro:briefing:generate', (_e, notifyNative?: unknown) => {
    const openTodos = db()
      .prepare(
        `SELECT id, text, due FROM action_items WHERE status = 'open' ORDER BY created_at DESC LIMIT 6`
      )
      .all() as Array<{ id: number; text: string; due: string | null }>
    const nowSec = Math.floor(Date.now() / 1000)
    const upcoming = db()
      .prepare(
        `SELECT id, title, start_ts AS startTs FROM calendar_events WHERE start_ts >= ? ORDER BY start_ts ASC LIMIT 5`
      )
      .all(nowSec) as Array<{ id: number; title: string; startTs: number }>
    const summary = [
      `Morning Briefing (${new Date().toLocaleDateString()})`,
      `Upcoming meetings: ${upcoming.length}`,
      `Open to-dos: ${openTodos.length}`,
      upcoming.length >= 4
        ? 'Focus nudge: Heavy meeting day detected — protect a 90m deep-work block.'
        : 'Focus nudge: Clear schedule for deep work.'
    ].join('\n')

    if (notifyNative && Notification.isSupported()) {
      try {
        new Notification({ title: 'Off Grid AI Morning Briefing', body: summary }).show()
      } catch {
        // ignore headless notification errors
      }
    }
    return { summary, openTodos, upcoming, generatedAt: Date.now() }
  })

  api.registerIpcHandler('pro:briefing:settings:get', () =>
    getProKv(api, BRIEFING_SETTINGS_KEY, { enabled: true, time: '08:30', preMeetingMinutes: 20 })
  )
  api.registerIpcHandler(
    'pro:briefing:settings:set',
    (_e, patch?: Record<string, unknown> | null) => {
      const next = {
        ...getProKv(api, BRIEFING_SETTINGS_KEY, {
          enabled: true,
          time: '08:30',
          preMeetingMinutes: 20
        }),
        ...(patch ?? {})
      }
      setProKv(api, BRIEFING_SETTINGS_KEY, next)
      return next
    }
  )

  // --- 17.4 Local Deep Research + 18.11 Inline Citations + Follow-ups ---
  api.registerIpcHandler('pro:research:run', (_e, query: unknown) => {
    const q = String(query ?? '').trim()
    if (!q) return { report: '', citations: [], followUps: [] }
    const like = `%${q}%`
    const citations: Array<{ index: number; source: string; title: string; excerpt: string }> = []
    let idx = 1

    const obs = db()
      .prepare(
        'SELECT summary, surface FROM observations WHERE summary LIKE ? ORDER BY ts DESC LIMIT 4'
      )
      .all(like) as Array<{ summary: string; surface: string | null }>
    for (const o of obs) {
      citations.push({
        index: idx++,
        source: o.surface || 'Memory',
        title: 'Observation',
        excerpt: o.summary
      })
    }

    const docs = db()
      .prepare(
        'SELECT title, substr(content, 1, 200) AS excerpt FROM watched_files WHERE content LIKE ? OR title LIKE ? LIMIT 4'
      )
      .all(like, like) as Array<{ title: string; excerpt: string }>
    for (const d of docs) {
      citations.push({ index: idx++, source: 'Watched Docs', title: d.title, excerpt: d.excerpt })
    }

    const mtgs = db()
      .prepare(
        'SELECT title, substr(COALESCE(summary, transcript), 1, 200) AS excerpt FROM meetings WHERE title LIKE ? OR transcript LIKE ? LIMIT 3'
      )
      .all(like, like) as Array<{ title: string; excerpt: string }>
    for (const m of mtgs) {
      citations.push({ index: idx++, source: 'Meeting', title: m.title, excerpt: m.excerpt })
    }

    const report =
      citations.length === 0
        ? `Local Deep Research for "${q}": No matching local memory, watched docs, or meetings found yet.`
        : `### Local Deep Research: ${q}\n\n` +
          citations
            .map(
              (c) =>
                `- **${c.title}** (${c.source}) [${c.index}]: ${c.excerpt.replace(/\s+/g, ' ').trim()}`
            )
            .join('\n')

    const followUps = [
      `Extract action items from "${q}"`,
      `Compare risks & open questions on "${q}"`,
      `Draft a Markdown summary of "${q}" to Notes`
    ]
    return { report, citations, followUps }
  })

  // --- 18.10 NotebookLM-style Audio Overview script ---
  api.registerIpcHandler(
    'pro:audio-overview:generate',
    (_e, input?: { title?: string; sourceText?: string } | null) => {
      const title = String(input?.title || 'Overview')
      const excerpt = String(input?.sourceText || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 600)
      const turns = [
        {
          speaker: 'Host A',
          voice: 'af_heart',
          text: `Welcome to your local audio overview on ${title}.`
        },
        {
          speaker: 'Host B',
          voice: 'am_adam',
          text: excerpt
            ? `Here is the key takeaway from your local notes and recordings: ${excerpt}`
            : 'This overview summarizes your key local context and next steps.'
        },
        {
          speaker: 'Host A',
          voice: 'af_heart',
          text: 'Let us know in Chat if you want to drill into any specific item.'
        }
      ]
      return { title, turns, fullScript: turns.map((t) => `${t.speaker}: ${t.text}`).join('\n\n') }
    }
  )

  // --- 13. Image-to-Image Pro Bridge ("Remix in Studio") ---
  api.registerIpcHandler(
    'pro:img2img:prepare',
    (
      _e,
      input?: { imagePath?: string; dataUrl?: string; prompt?: string; strength?: number } | null
    ) => ({
      ok: true,
      imagePath: input?.imagePath ?? null,
      dataUrl: input?.dataUrl ?? null,
      prompt: String(input?.prompt ?? 'Enhance and restyle cleanly'),
      strength: Math.max(0.1, Math.min(0.95, Number(input?.strength) || 0.65))
    })
  )

  api.registerShutdownOwner('knowledge-workflows', () => {
    for (const w of watchers.values()) {
      try {
        w.close()
      } catch {
        // ignore
      }
    }
    watchers.clear()
  })
}
