import fs from 'node:fs'
import path from 'node:path'
import { app, BrowserWindow, dialog } from 'electron'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { HOOKS } from '@offgrid/core/main/bootstrap/hookRegistry'
import { ensureProCrmSchema, getProKv, setProKv } from './schema'
import { getIcsCalendarUrl, setIcsCalendarUrl, syncIcsCalendar, validateIcsUrl } from './ics-calendar'
import { getTodaySummary } from './today-context'

export interface TimelineBlock {
  startSec: number
  endSec: number
  activeSec: number
  surface: string
  label: string
  frameCount: number
  firstFrameTs: number
}

interface RawFrameRow {
  id: number
  ts: string | number
  surface: string | null
  app: string | null
  window_title: string | null
  url: string | null
  image_path: string | null
  text: string | null
}

function toEpochSec(value: string | number | null | undefined): number {
  if (typeof value === 'number') {
    return value > 1e12 ? Math.floor(value / 1000) : Math.floor(value)
  }
  if (!value) return 0
  const str = String(value).trim()
  if (/^\d+$/.test(str)) {
    const num = Number(str)
    return num > 1e12 ? Math.floor(num / 1000) : num
  }
  const iso = str.includes('T') ? str : str.replace(' ', 'T') + (str.endsWith('Z') ? '' : 'Z')
  const ms = Date.parse(iso)
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : 0
}

/**
 * Canonical block segmentation rule:
 * - Each frame earns time to the next frame, capped at 90s.
 * - A gap > 5 minutes (300s) earns 0s and starts a new block.
 * - The final frame earns 30s.
 * - Adjacent frames with the same surface and label merge into one block.
 */
export function segmentFramesIntoBlocks(frames: RawFrameRow[]): TimelineBlock[] {
  const sorted = frames
    .map((f) => ({
      ...f,
      epochSec: toEpochSec(f.ts),
      surfaceName: (f.surface || f.app || 'Desktop').trim(),
      blockLabel: (f.window_title || f.surface || f.app || 'Activity').trim()
    }))
    .filter((f) => f.epochSec > 0)
    .sort((a, b) => a.epochSec - b.epochSec)

  if (sorted.length === 0) return []

  const blocks: TimelineBlock[] = []
  let current: TimelineBlock | null = null

  for (let i = 0; i < sorted.length; i++) {
    const f = sorted[i]!
    const next = sorted[i + 1]
    const gap = next ? next.epochSec - f.epochSec : null
    const isGapBreak = gap !== null && gap > 300
    const earned = next === undefined ? 30 : isGapBreak ? 0 : Math.min(90, Math.max(0, gap!))

    if (!current || current.surface !== f.surfaceName || current.label !== f.blockLabel) {
      current = {
        startSec: f.epochSec,
        endSec: f.epochSec + earned,
        activeSec: earned,
        surface: f.surfaceName,
        label: f.blockLabel,
        frameCount: 1,
        firstFrameTs: f.epochSec
      }
      blocks.push(current)
    } else {
      current.activeSec += earned
      current.endSec = Math.max(current.endSec, f.epochSec + earned)
      current.frameCount += 1
    }

    if (isGapBreak) {
      current = null
    }
  }

  return blocks
}

function notifyCrmChanged(): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send('crm:changed')
  }
}

function queryFramesInRange(
  db: ReturnType<ProMainApi['getDB']>,
  startSec: number,
  endSec: number
): RawFrameRow[] {
  const rows = db
    .prepare(
      `SELECT id, ts, surface, app, window_title, url, image_path, text
       FROM frames
       ORDER BY ts ASC`
    )
    .all() as RawFrameRow[]
  return rows.filter((r) => {
    const sec = toEpochSec(r.ts)
    return sec >= startSec && sec <= endSec
  })
}

export function registerCrmService(api: ProMainApi): void {
  ensureProCrmSchema(api)
  const db = (): ReturnType<ProMainApi['getDB']> => api.getDB()

  // --- Day Activity & Reflect ---
  const computeDayActivity = (
    startSec: number,
    endSec: number
  ): {
    blocks: TimelineBlock[]
    totalActiveSec: number
    bySurface: Array<{ surface: string; activeSec: number }>
    framesCount: number
  } => {
    const frames = queryFramesInRange(db(), startSec, endSec)
    const blocks = segmentFramesIntoBlocks(frames)
    const totalActiveSec = blocks.reduce((acc, b) => acc + b.activeSec, 0)
    const surfaceTotals = new Map<string, number>()
    for (const b of blocks) {
      surfaceTotals.set(b.surface, (surfaceTotals.get(b.surface) ?? 0) + b.activeSec)
    }
    const bySurface = [...surfaceTotals.entries()]
      .map(([surface, activeSec]) => ({ surface, activeSec }))
      .sort((a, b) => b.activeSec - a.activeSec)

    return {
      blocks,
      totalActiveSec,
      bySurface,
      framesCount: frames.length
    }
  }

  api.registerIpcHandler('crm:day-activity', (_e, startSec: number, endSec: number) =>
    computeDayActivity(Number(startSec) || 0, Number(endSec) || Math.floor(Date.now() / 1000))
  )

  api.registerIpcHandler('crm:day-reflection', (_e, startSec: number, endSec: number) => {
    const activity = computeDayActivity(
      Number(startSec) || 0,
      Number(endSec) || Math.floor(Date.now() / 1000)
    )
    const topEntities = db()
      .prepare(
        `SELECT e.id, e.name, e.type, COUNT(oe.observation_id) AS mentions
         FROM entities e
         JOIN observation_entities oe ON oe.entity_id = e.id
         WHERE COALESCE(e.hidden, 0) = 0
         GROUP BY e.id
         ORDER BY mentions DESC
         LIMIT 10`
      )
      .all()
    return {
      ...activity,
      topEntities
    }
  })

  api.registerIpcHandler('crm:week-reflection', (_e, anchorDayStartSec: number) => {
    const anchor = Number(anchorDayStartSec) || Math.floor(Date.now() / 1000) - 86400 * 6
    const days: Array<{ dayStartSec: number; totalActiveSec: number }> = []
    let totalActiveSec = 0
    const surfaceMap = new Map<string, number>()

    for (let i = 0; i < 7; i++) {
      const start = anchor + i * 86400
      const end = start + 86399
      const act = computeDayActivity(start, end)
      days.push({ dayStartSec: start, totalActiveSec: act.totalActiveSec })
      totalActiveSec += act.totalActiveSec
      for (const s of act.bySurface) {
        surfaceMap.set(s.surface, (surfaceMap.get(s.surface) ?? 0) + s.activeSec)
      }
    }

    const bySurface = [...surfaceMap.entries()]
      .map(([surface, activeSec]) => ({ surface, activeSec }))
      .sort((a, b) => b.activeSec - a.activeSec)

    return { days, totalActiveSec, bySurface }
  })

  // --- Calendar / Ahead / Day Plan / Day Journal ---
  api.registerIpcHandler('crm:calendar', (_e, startSec: number, endSec: number) => {
    return db()
      .prepare(
        `SELECT id, title, start_ts AS startTs, end_ts AS endTs, source, attendees_json AS attendeesJson, location, notes
         FROM calendar_events
         WHERE start_ts >= ? AND start_ts <= ?
         ORDER BY start_ts ASC`
      )
      .all(Number(startSec) || 0, Number(endSec) || Math.floor(Date.now() / 1000) + 86400)
  })

  api.registerIpcHandler('crm:calendar-sources', () =>
    getIcsCalendarUrl(api) ? ['local', 'ics'] : ['local']
  )

  api.registerIpcHandler('crm:today', () => getTodaySummary(api))

  api.registerIpcHandler('crm:calendar-ics:get', () => ({
    url: getIcsCalendarUrl(api)
  }))

  api.registerIpcHandler('crm:calendar-ics:set', async (_e, rawUrl: unknown) => {
    const clean = typeof rawUrl === 'string' ? rawUrl.trim() : ''
    if (!clean) {
      setIcsCalendarUrl(api, null)
      db().prepare(`DELETE FROM calendar_events WHERE source = 'ics'`).run()
      return { url: null, syncedCount: 0 }
    }
    const validUrl = validateIcsUrl(clean)
    const { syncedCount } = await syncIcsCalendar(api, fetch, validUrl)
    const url = setIcsCalendarUrl(api, validUrl)
    return { url, syncedCount }
  })

  api.registerIpcHandler('crm:calendar-ics:sync', async () => syncIcsCalendar(api))

  api.registerIpcHandler('crm:ahead', (_e, nowSec?: number) => {
    const now = Number(nowSec) || Math.floor(Date.now() / 1000)
    const events = db()
      .prepare(
        `SELECT id, title, start_ts AS startTs, end_ts AS endTs, source, location
         FROM calendar_events WHERE start_ts >= ? ORDER BY start_ts ASC LIMIT 10`
      )
      .all(now)
    const openActions = db()
      .prepare(
        `SELECT id, text, due, due_at AS dueAt, entity_name AS entityName, status
         FROM action_items WHERE status = 'open' ORDER BY created_at DESC LIMIT 10`
      )
      .all()
    return { events, openActions }
  })

  api.registerIpcHandler(
    'crm:event-prep',
    (_e, title: string, attendees: string[] = [], emails: string[] = []) => {
      const names = [...attendees, ...emails].filter(Boolean)
      const relatedObservations = names.length
        ? db()
            .prepare(
              `SELECT o.id, o.summary, o.surface, o.ts
               FROM observations o
               JOIN observation_entities oe ON oe.observation_id = o.id
               JOIN entities e ON e.id = oe.entity_id
               WHERE lower(e.name) IN (${names.map(() => '?').join(',')})
               ORDER BY o.ts DESC LIMIT 10`
            )
            .all(...names.map((n) => n.toLowerCase()))
        : []
      return {
        title,
        attendees,
        notes: relatedObservations
      }
    }
  )

  const buildDayPlan = (
    nowSec?: number
  ): { dayStart: number; priorities: unknown[]; generatedAt: number } => {
    const now = Number(nowSec) || Math.floor(Date.now() / 1000)
    const dayStart = Math.floor(now / 86400) * 86400
    const openActions = db()
      .prepare(
        `SELECT id, text, due, entity_name AS entityName FROM action_items WHERE status = 'open' LIMIT 10`
      )
      .all()
    const plan = { dayStart, priorities: openActions, generatedAt: Date.now() }
    db()
      .prepare(
        `INSERT INTO day_plans (day_start_sec, plan_json, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(day_start_sec) DO UPDATE SET plan_json = excluded.plan_json, updated_at = excluded.updated_at`
      )
      .run(dayStart, JSON.stringify(plan), Date.now())
    return plan
  }

  api.registerIpcHandler('crm:day-plan', (_e, nowSec?: number) => buildDayPlan(nowSec))
  api.registerIpcHandler('crm:day-plan-cached', (_e, nowSec?: number) => {
    const now = Number(nowSec) || Math.floor(Date.now() / 1000)
    const dayStart = Math.floor(now / 86400) * 86400
    const row = db()
      .prepare('SELECT plan_json FROM day_plans WHERE day_start_sec = ?')
      .get(dayStart) as { plan_json: string } | undefined
    return row ? JSON.parse(row.plan_json) : null
  })

  api.registerIpcHandler('crm:propose-actions', () => {
    const suggested = db()
      .prepare(
        `SELECT * FROM action_items WHERE status = 'suggested' ORDER BY created_at DESC LIMIT 20`
      )
      .all()
    return { proposed: suggested }
  })

  api.registerIpcHandler('crm:day-journal', (_e, startSec: number, endSec: number) => {
    const act = computeDayActivity(
      Number(startSec) || 0,
      Number(endSec) || Math.floor(Date.now() / 1000)
    )
    if (act.blocks.length === 0) return { text: '', empty: true }
    const text = act.blocks
      .map((b) => `${b.surface}: ${b.label} (${Math.max(1, Math.round(b.activeSec / 60))}m)`)
      .join('. ')
    db()
      .prepare(
        `INSERT INTO day_journals (day_start_sec, text, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(day_start_sec) DO UPDATE SET text = excluded.text, updated_at = excluded.updated_at`
      )
      .run(Number(startSec) || 0, text, Date.now())
    return { text, empty: false }
  })

  api.registerIpcHandler('crm:day-journal-cached', (_e, startSec: number) => {
    const row = db()
      .prepare('SELECT text FROM day_journals WHERE day_start_sec = ?')
      .get(Number(startSec) || 0) as { text: string } | undefined
    return row ? { text: row.text, empty: !row.text } : { text: '', empty: true }
  })

  api.registerIpcHandler('crm:day-journal-result', (_e, startSec?: number) => {
    if (typeof startSec === 'number') {
      const row = db()
        .prepare('SELECT text FROM day_journals WHERE day_start_sec = ?')
        .get(startSec) as { text: string } | undefined
      return row ? { text: row.text, empty: !row.text } : { text: '', empty: true }
    }
    return { text: '', empty: true }
  })

  api.registerIpcHandler('crm:day-journal-sentences', (_e, startSec: number, endSec: number) => {
    const act = computeDayActivity(
      Number(startSec) || 0,
      Number(endSec) || Math.floor(Date.now() / 1000)
    )
    return act.blocks.map((b) => ({
      text: `${b.surface} — ${b.label}`,
      ts: b.startSec,
      surface: b.surface
    }))
  })

  // --- Replay ---
  api.registerIpcHandler('crm:replay-default-day', () => {
    const latest = db().prepare('SELECT ts FROM frames ORDER BY ts DESC LIMIT 1').get() as
      { ts?: string | number } | undefined
    if (latest?.ts) {
      const sec = toEpochSec(latest.ts)
      const d = new Date(sec * 1000)
      d.setHours(0, 0, 0, 0)
      return Math.floor(d.getTime() / 1000)
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return Math.floor(today.getTime() / 1000)
  })

  api.registerIpcHandler('crm:replay-frames', (_e, startSec: number, endSec: number) => {
    const frames = queryFramesInRange(
      db(),
      Number(startSec) || 0,
      Number(endSec) || Math.floor(Date.now() / 1000)
    )
    // Only return moments backed by an actual captured screenshot path
    return frames
      .filter((f) => Boolean(f.image_path))
      .map((f) => ({
        id: f.id,
        ts: toEpochSec(f.ts),
        path: f.image_path!,
        app: f.app || f.surface || 'Desktop',
        surface: f.surface || f.app || 'Desktop',
        windowTitle: f.window_title || '',
        caption: f.text || f.window_title || f.app || ''
      }))
  })

  api.registerIpcHandler('crm:replay-threads', (_e, startSec: number, endSec: number) => {
    const rows = db()
      .prepare(
        `SELECT DISTINCT oe.entity_id AS entityId, e.name, e.type
         FROM observation_entities oe
         JOIN entities e ON e.id = oe.entity_id
         JOIN observation_frames ofr ON ofr.observation_id = oe.observation_id
         JOIN frames f ON f.id = ofr.frame_id
         WHERE COALESCE(e.hidden, 0) = 0`
      )
      .all() as Array<{ entityId: number; name: string; type: string }>
    void startSec
    void endSec
    return rows
  })

  api.registerIpcHandler(
    'crm:replay-entity-day',
    (_e, entityId: number, startSec: number, endSec: number) => {
      const frames = queryFramesInRange(
        db(),
        Number(startSec) || 0,
        Number(endSec) || Math.floor(Date.now() / 1000)
      ).filter((f) => Boolean(f.image_path))
      const frameTimes = frames.map((f) => toEpochSec(f.ts))

      const obs = db()
        .prepare(
          `SELECT o.id, o.ts, o.surface, o.summary
           FROM observations o
           JOIN observation_entities oe ON oe.observation_id = o.id
           WHERE oe.entity_id = ?
           ORDER BY o.ts ASC`
        )
        .all(Number(entityId)) as Array<{
        id: number
        ts: string | number
        surface: string | null
        summary: string | null
      }>

      // Only include scenes backed by a captured screen frame (within 5s)
      const scenes = obs
        .map((o) => ({
          ts: toEpochSec(o.ts),
          surface: o.surface || 'Desktop',
          summary: o.summary || ''
        }))
        .filter(
          (scene) =>
            scene.ts >= startSec &&
            scene.ts <= endSec &&
            frameTimes.some((ft) => Math.abs(ft - scene.ts) <= 5)
        )

      return { scenes }
    }
  )

  api.registerIpcHandler(
    'crm:replay-save-frame-edit',
    (_e, imagePath: string, caption: string, _tags: string[] = []) => {
      db().prepare('UPDATE frames SET text = ? WHERE image_path = ?').run(caption, imagePath)
      notifyCrmChanged()
      return { ok: true }
    }
  )

  api.registerIpcHandler('crm:replay-reprocess-frame', (_e, imagePath: string) => {
    db()
      .prepare(
        `UPDATE frames SET processing_status = 'observed', processed_at = CURRENT_TIMESTAMP WHERE image_path = ?`
      )
      .run(imagePath)
    notifyCrmChanged()
    return { ok: true }
  })

  // --- Entities & Observations ---
  api.registerIpcHandler('crm:list-entities', () => {
    const entities = db()
      .prepare(
        `SELECT e.id, e.name, e.type, e.summary, COALESCE(e.hidden, 0) AS hidden,
                e.parent_id AS parentId, e.photo_path AS photoPath, COALESCE(e.confirmed, 0) AS confirmed,
                e.created_at AS createdAt, e.updated_at AS updatedAt,
                COUNT(DISTINCT oe.observation_id) AS observationCount,
                COUNT(DISTINCT CASE WHEN COALESCE(o.category, 'work') != 'consumption' OR o.source_key IS NULL THEN oe.observation_id END) AS directCount
         FROM entities e
         LEFT JOIN observation_entities oe ON oe.entity_id = e.id
         LEFT JOIN observations o ON o.id = oe.observation_id
         GROUP BY e.id
         ORDER BY observationCount DESC, e.name COLLATE NOCASE ASC`
      )
      .all() as Array<{
      id: number
      name: string
      type: string
      summary: string | null
      hidden: number
      parentId: number | null
      photoPath: string | null
      confirmed: number
      createdAt: string
      updatedAt: string
      observationCount: number
      directCount: number
    }>

    return entities.map((e) => {
      const isPerson = e.type.toLowerCase() === 'person'
      // Bulk-mail-only unconfirmed people stay in Suggested until confirmed
      const suggested =
        isPerson && e.confirmed === 0 && e.directCount === 0 && e.observationCount > 0
      return {
        ...e,
        hidden: Boolean(e.hidden),
        confirmed: Boolean(e.confirmed),
        suggested
      }
    })
  })

  api.registerIpcHandler(
    'crm:entity-record',
    (_e, entityId: number, opts?: { surface?: string; limit?: number }) => {
      const entity = db()
        .prepare(
          `SELECT id, name, type, summary, COALESCE(hidden, 0) AS hidden,
                  parent_id AS parentId, photo_path AS photoPath, COALESCE(confirmed, 0) AS confirmed
           FROM entities WHERE id = ?`
        )
        .get(Number(entityId)) as Record<string, unknown> | undefined
      if (!entity) return null

      const limit = Math.max(1, Math.min(200, opts?.limit ?? 50))
      const observations = (
        opts?.surface
          ? db()
              .prepare(
                `SELECT o.id, o.summary, o.surface, o.surface_app AS surfaceApp, o.url, o.category, o.ts
                 FROM observations o
                 JOIN observation_entities oe ON oe.observation_id = o.id
                 WHERE oe.entity_id = ? AND o.surface = ?
                 ORDER BY o.ts DESC LIMIT ?`
              )
              .all(Number(entityId), opts.surface, limit)
          : db()
              .prepare(
                `SELECT o.id, o.summary, o.surface, o.surface_app AS surfaceApp, o.url, o.category, o.ts
                 FROM observations o
                 JOIN observation_entities oe ON oe.observation_id = o.id
                 WHERE oe.entity_id = ?
                 ORDER BY o.ts DESC LIMIT ?`
              )
              .all(Number(entityId), limit)
      ) as Array<Record<string, unknown>>

      const aliases = db()
        .prepare('SELECT id, kind, value FROM entity_aliases WHERE entity_id = ?')
        .all(Number(entityId))

      const actions = db()
        .prepare(
          `SELECT id, text, due, status, created_at AS createdAt
           FROM action_items WHERE entity_id = ? ORDER BY created_at DESC LIMIT 20`
        )
        .all(Number(entityId))

      const edges = db()
        .prepare(
          `SELECT e.id, e.name, e.type, ed.weight, ed.evidence_count AS evidenceCount
           FROM entity_edges ed
           JOIN entities e ON e.id = CASE WHEN ed.source_entity_id = ? THEN ed.target_entity_id ELSE ed.source_entity_id END
           WHERE (ed.source_entity_id = ? OR ed.target_entity_id = ?) AND COALESCE(e.hidden, 0) = 0
           ORDER BY ed.weight DESC LIMIT 15`
        )
        .all(Number(entityId), Number(entityId), Number(entityId))

      return {
        entity: {
          ...entity,
          hidden: Boolean(entity.hidden),
          confirmed: Boolean(entity.confirmed)
        },
        observations,
        aliases,
        actions,
        related: edges
      }
    }
  )

  api.registerIpcHandler('crm:observation-frames', (_e, observationId: number) =>
    db()
      .prepare(
        `SELECT f.id, f.ts, f.image_path AS path, f.app, f.window_title AS windowTitle
         FROM frames f
         JOIN observation_frames ofr ON ofr.frame_id = f.id
         WHERE ofr.observation_id = ?
         ORDER BY f.ts ASC`
      )
      .all(Number(observationId))
  )

  api.registerIpcHandler('crm:meeting-frames', (_e, meetingId: number) => {
    const meeting = db()
      .prepare('SELECT started_at, ended_at FROM meetings WHERE id = ?')
      .get(Number(meetingId)) as { started_at?: number; ended_at?: number } | undefined
    if (!meeting?.started_at) return []
    const startSec = toEpochSec(meeting.started_at)
    const endSec = meeting.ended_at ? toEpochSec(meeting.ended_at) : startSec + 3600
    return queryFramesInRange(db(), startSec, endSec)
      .filter((f) => Boolean(f.image_path))
      .map((f) => ({ id: f.id, ts: toEpochSec(f.ts), path: f.image_path, app: f.app }))
  })

  api.registerIpcHandler('crm:rename-entity', (_e, id: number, name: string) => {
    db()
      .prepare('UPDATE entities SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(String(name).trim(), Number(id))
    notifyCrmChanged()
    return true
  })

  api.registerIpcHandler('crm:retype-entity', (_e, id: number, type: string) => {
    db()
      .prepare('UPDATE entities SET type = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(String(type).trim(), Number(id))
    notifyCrmChanged()
    return true
  })

  api.registerIpcHandler('crm:confirm-entity', (_e, id: number) => {
    db()
      .prepare('UPDATE entities SET confirmed = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(Number(id))
    notifyCrmChanged()
    return true
  })

  api.registerIpcHandler('crm:add-alias', (_e, id: number, kind: string, value: string) => {
    db()
      .prepare('INSERT OR IGNORE INTO entity_aliases (entity_id, kind, value) VALUES (?, ?, ?)')
      .run(Number(id), String(kind), String(value).trim())
    notifyCrmChanged()
    return true
  })

  api.registerIpcHandler('crm:remove-alias', (_e, aliasId: number) => {
    db().prepare('DELETE FROM entity_aliases WHERE id = ?').run(Number(aliasId))
    notifyCrmChanged()
    return true
  })

  api.registerIpcHandler('crm:set-entity-photo', async (_e, id: number) => {
    const res = await dialog.showOpenDialog({
      title: 'Choose entity photo',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }]
    })
    if (res.canceled || !res.filePaths[0]) return null
    const src = res.filePaths[0]
    const dir = path.join(app.getPath('userData'), 'entity-photos')
    fs.mkdirSync(dir, { recursive: true })
    const dest = path.join(dir, `entity-${id}${path.extname(src)}`)
    fs.copyFileSync(src, dest)
    db()
      .prepare('UPDATE entities SET photo_path = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(dest, Number(id))
    notifyCrmChanged()
    return dest
  })

  api.registerIpcHandler('crm:clear-entity-photo', (_e, id: number) => {
    db()
      .prepare('UPDATE entities SET photo_path = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(Number(id))
    notifyCrmChanged()
    return true
  })

  api.registerIpcHandler('crm:merge-entities', (_e, keepId: number, mergeId: number) => {
    const k = Number(keepId)
    const m = Number(mergeId)
    if (!k || !m || k === m) return false
    const conn = db()
    const merged = conn.prepare('SELECT name FROM entities WHERE id = ?').get(m) as
      { name: string } | undefined
    conn.transaction(() => {
      // Re-point observations
      conn
        .prepare(
          `INSERT OR IGNORE INTO observation_entities (observation_id, entity_id, role)
           SELECT observation_id, ?, role FROM observation_entities WHERE entity_id = ?`
        )
        .run(k, m)
      conn.prepare('DELETE FROM observation_entities WHERE entity_id = ?').run(m)
      // Re-point action items
      conn.prepare('UPDATE action_items SET entity_id = ? WHERE entity_id = ?').run(k, m)
      // Preserve merged name as alias
      if (merged?.name) {
        conn
          .prepare('INSERT OR IGNORE INTO entity_aliases (entity_id, kind, value) VALUES (?, ?, ?)')
          .run(k, 'name', merged.name)
      }
      // Remove edges & merged entity
      conn
        .prepare('DELETE FROM entity_edges WHERE source_entity_id = ? OR target_entity_id = ?')
        .run(m, m)
      conn.prepare('DELETE FROM entities WHERE id = ?').run(m)
      conn
        .prepare('UPDATE entities SET confirmed = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(k)
    })()
    notifyCrmChanged()
    return true
  })

  api.registerIpcHandler(
    'crm:split-observations',
    (_e, observationIds: number[], toName: string, toType = 'Person') => {
      const conn = db()
      const cleanName = String(toName).trim()
      if (!cleanName || !Array.isArray(observationIds) || observationIds.length === 0) return null
      let target = conn
        .prepare('SELECT id FROM entities WHERE lower(name) = lower(?) AND type = ?')
        .get(cleanName, toType) as { id: number } | undefined
      if (!target) {
        const info = conn
          .prepare('INSERT INTO entities (name, type, confirmed) VALUES (?, ?, 1)')
          .run(cleanName, toType)
        target = { id: Number(info.lastInsertRowid) }
      }
      for (const obsId of observationIds) {
        conn
          .prepare(
            'INSERT OR IGNORE INTO observation_entities (observation_id, entity_id) VALUES (?, ?)'
          )
          .run(Number(obsId), target.id)
      }
      notifyCrmChanged()
      return target.id
    }
  )

  api.registerIpcHandler('crm:merge-suggestions', () => [])
  api.registerIpcHandler('crm:dismiss-suggestion', (_e, id: number) => {
    void id
    return true
  })

  api.registerIpcHandler('crm:set-parent', (_e, childId: number, parentId: number | null) => {
    db()
      .prepare('UPDATE entities SET parent_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(parentId === null ? null : Number(parentId), Number(childId))
    notifyCrmChanged()
    return true
  })

  api.registerIpcHandler('crm:set-hidden', (_e, id: number, hidden: boolean) => {
    db()
      .prepare('UPDATE entities SET hidden = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(hidden ? 1 : 0, Number(id))
    notifyCrmChanged()
    return true
  })

  api.registerIpcHandler('crm:unlink-observation', (_e, obsId: number, entityId: number) => {
    db()
      .prepare('DELETE FROM observation_entities WHERE observation_id = ? AND entity_id = ?')
      .run(Number(obsId), Number(entityId))
    notifyCrmChanged()
    return true
  })

  api.registerIpcHandler(
    'crm:reassign-observation',
    (_e, obsId: number, fromEntityId: number, toName: string, toType = 'Person') => {
      const conn = db()
      conn
        .prepare('DELETE FROM observation_entities WHERE observation_id = ? AND entity_id = ?')
        .run(Number(obsId), Number(fromEntityId))
      let target = conn
        .prepare('SELECT id FROM entities WHERE lower(name) = lower(?) AND type = ?')
        .get(toName.trim(), toType) as { id: number } | undefined
      if (!target) {
        const info = conn
          .prepare('INSERT INTO entities (name, type, confirmed) VALUES (?, ?, 1)')
          .run(toName.trim(), toType)
        target = { id: Number(info.lastInsertRowid) }
      }
      conn
        .prepare(
          'INSERT OR IGNORE INTO observation_entities (observation_id, entity_id) VALUES (?, ?)'
        )
        .run(Number(obsId), target.id)
      notifyCrmChanged()
      return true
    }
  )

  api.registerIpcHandler('crm:delete-observation', (_e, obsId: number) => {
    const conn = db()
    conn.prepare('DELETE FROM observation_entities WHERE observation_id = ?').run(Number(obsId))
    conn.prepare('DELETE FROM observation_frames WHERE observation_id = ?').run(Number(obsId))
    conn.prepare('DELETE FROM observations WHERE id = ?').run(Number(obsId))
    notifyCrmChanged()
    return true
  })

  api.registerIpcHandler('crm:children', (_e, parentId: number) =>
    db()
      .prepare(
        'SELECT id, name, type, summary FROM entities WHERE parent_id = ? AND COALESCE(hidden, 0) = 0'
      )
      .all(Number(parentId))
  )

  api.registerIpcHandler('crm:organize', () => ({ ok: true }))

  api.registerIpcHandler('crm:summarize-entity', async (_e, id: number) => {
    const rows = db()
      .prepare(
        `SELECT o.summary FROM observations o
         JOIN observation_entities oe ON oe.observation_id = o.id
         WHERE oe.entity_id = ? ORDER BY o.ts DESC LIMIT 10`
      )
      .all(Number(id)) as Array<{ summary: string | null }>
    const summary = rows
      .map((r) => r.summary)
      .filter(Boolean)
      .slice(0, 3)
      .join(' ')
    if (summary) {
      db()
        .prepare('UPDATE entities SET summary = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(summary, Number(id))
      notifyCrmChanged()
    }
    return { summary }
  })

  // --- Action items (To-dos) ---
  api.registerIpcHandler('crm:list-actions', () =>
    db()
      .prepare(
        `SELECT id, text, raw_text AS rawText, due, due_at AS dueAt,
                entity_name AS entityName, entity_id AS entityId,
                source_app AS sourceApp, source_summary AS sourceSummary,
                source_ts AS sourceTs, confidence, status, created_at AS createdAt
         FROM action_items
         ORDER BY created_at DESC`
      )
      .all()
  )

  api.registerIpcHandler(
    'crm:set-action-status',
    (_e, id: number, status: 'open' | 'done' | 'dismissed') => {
      db().prepare('UPDATE action_items SET status = ? WHERE id = ?').run(status, Number(id))
      notifyCrmChanged()
      return true
    }
  )

  api.registerIpcHandler('crm:add-todo', (_e, text: unknown) => {
    const clean = String(text ?? '').trim()
    if (!clean) return null
    const now = Date.now()
    const info = db()
      .prepare(
        `INSERT INTO action_items (text, raw_text, status, source_app, created_at)
         VALUES (?, ?, 'open', 'Manual', ?)`
      )
      .run(clean, clean, now)
    notifyCrmChanged()
    return { id: Number(info.lastInsertRowid), text: clean, status: 'open', createdAt: now }
  })

  // --- Identity ---
  api.registerIpcHandler('id:get', () =>
    getProKv(api, 'identity:profile', {
      name: '',
      email: '',
      emails: [] as string[],
      aliases: [] as string[]
    })
  )
  api.registerIpcHandler('id:set', (_e, profile: Record<string, unknown>) => {
    setProKv(api, 'identity:profile', profile)
    return profile
  })
  api.registerIpcHandler('id:detect', () =>
    getProKv(api, 'identity:profile', {
      name: '',
      email: '',
      emails: [] as string[],
      aliases: [] as string[]
    })
  )
  api.registerIpcHandler('id:trail', () => [])

  // --- Hooks for Core Chat & Universal Search ---
  api.registerHook(HOOKS.chatAugmentContext, async (basePrompt: string, query?: string | null) => {
    const sections: string[] = []
    const q = String(query ?? '').trim()
    try {
      // 1. Adaptive Learned Personality (Global scope)
      const autoLearn = getProKv<boolean>(api, 'personality:auto_learn_enabled', true)
      if (autoLearn) {
        const traits = db()
          .prepare(
            `SELECT label, value FROM learned_personality_traits
             WHERE conversation_id IS NULL
             ORDER BY pinned DESC, confidence DESC LIMIT 6`
          )
          .all() as Array<{ label: string; value: string }>
        if (traits.length > 0) {
          sections.push(
            `[Adaptive Learned Personality]\n${traits.map((t) => `- ${t.label}: ${t.value}`).join('\n')}`
          )
        }
      }

      if (q) {
        const terms = q
          .split(/\s+/)
          .filter((t) => t.length >= 3)
          .slice(0, 4)
        if (terms.length > 0) {
          const like = `%${terms[0]}%`
          // 2. Private captured memory observations
          const recent = db()
            .prepare(
              `SELECT summary, surface, ts FROM observations
               WHERE summary LIKE ?
               ORDER BY ts DESC LIMIT 5`
            )
            .all(like) as Array<{ summary: string; surface: string | null; ts: string }>
          if (recent.length > 0) {
            sections.push(
              `[Private captured memory context]\n${recent
                .map((r) => `- [${r.surface || 'Activity'} @ ${r.ts}] ${r.summary}`)
                .join('\n')}`
            )
          }
          // 3. Local File-System Watched Docs
          const watched = db()
            .prepare(
              `SELECT title, substr(content, 1, 220) AS excerpt FROM watched_files
               WHERE title LIKE ? OR content LIKE ?
               ORDER BY mtime_ms DESC LIMIT 3`
            )
            .all(like, like) as Array<{ title: string; excerpt: string }>
          if (watched.length > 0) {
            sections.push(
              `[Watched local documents]\n${watched
                .map((w) => `- ${w.title}: ${w.excerpt.replace(/\s+/g, ' ').trim()}`)
                .join('\n')}`
            )
          }
        }
      }
    } catch {
      // Never block chat if a Pro table hasn't initialized yet
    }
    return sections.length > 0 ? `${basePrompt}\n\n${sections.join('\n\n')}` : basePrompt
  })

  api.registerHook(HOOKS.searchExtraSources, async () => [])
}
