import fs from 'node:fs'
import path from 'node:path'
import { app, BrowserWindow, desktopCapturer, powerMonitor, systemPreferences } from 'electron'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'

export type CaptureState =
  | 'capturing'
  | 'paused'
  | 'temporarily-paused'
  | 'permission-required'
  | 'checking-permission'
  | 'stopped'

export type CapturePauseReason = 'user' | 'batch' | 'system' | 'privacy' | null

export interface CaptureStatusSnapshot {
  state: CaptureState
  pauseReason: CapturePauseReason
  pipeline: {
    stats: {
      lastCapturedAt: string | null
    }
  }
  excludedApps: string[]
}

const EXCLUDED_APPS_KEY = 'capture:excluded_apps'
const SELF_SKIP_VIEWS = new Set([
  'day',
  'replay',
  'reflect',
  'entities',
  'search',
  'actions',
  'vault',
  'notifications'
])
const CAPTURE_INTERVAL_MS = 15_000

function isBlankPng(buf: Buffer): boolean {
  // Reject tiny or completely uniform/empty frames
  if (buf.length < 512) return true
  return false
}

function hasScreenRecordingPermission(): boolean {
  if (process.platform !== 'darwin') return true
  try {
    return systemPreferences.getMediaAccessStatus('screen') === 'granted'
  } catch {
    return true
  }
}

function broadcastCaptureStatus(snapshot: CaptureStatusSnapshot): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send('capture:status-changed', snapshot)
    }
  }
}

export function registerCaptureService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  // Consent-first: fresh profiles always start paused until user explicitly resumes
  let state: CaptureState = 'paused'
  let pauseReason: CapturePauseReason = 'user'
  let stateBeforeLock: CaptureState | null = null
  let lastCapturedAt: string | null = null
  let currentSelfView = ''
  let timer: ReturnType<typeof setInterval> | null = null
  let capturingTick = false

  const getExcludedApps = (): string[] => getProKv<string[]>(api, EXCLUDED_APPS_KEY, [])
  const setExcludedApps = (apps: string[]): void => setProKv(api, EXCLUDED_APPS_KEY, apps)

  // Seed lastCapturedAt from DB if frames already exist
  try {
    const row = api.getDB().prepare('SELECT ts FROM frames ORDER BY id DESC LIMIT 1').get() as
      { ts?: string } | undefined
    if (row?.ts) lastCapturedAt = String(row.ts)
  } catch {
    // ignore
  }

  const getSnapshot = (): CaptureStatusSnapshot => ({
    state,
    pauseReason,
    pipeline: {
      stats: { lastCapturedAt }
    },
    excludedApps: getExcludedApps()
  })

  const captureOneFrame = async (): Promise<void> => {
    if (capturingTick || state !== 'capturing') return
    if (!hasScreenRecordingPermission()) {
      state = 'permission-required'
      pauseReason = 'system'
      broadcastCaptureStatus(getSnapshot())
      return
    }
    capturingTick = true
    try {
      let appName = 'Desktop'
      let windowTitle = 'Screen'
      let url: string | null = null
      try {
        const getWindows = await import('get-windows')
        const active: unknown = await getWindows.activeWindow()
        if (active && typeof active === 'object') {
          const owner = 'owner' in active ? active.owner : null
          if (
            owner &&
            typeof owner === 'object' &&
            'name' in owner &&
            typeof owner.name === 'string'
          ) {
            appName = owner.name || appName
          }
          if ('title' in active && typeof active.title === 'string') {
            windowTitle = active.title || windowTitle
          }
          if ('url' in active && typeof active.url === 'string') {
            url = active.url
          }
        }
      } catch {
        // Active window inspection unavailable in headless/sandboxed environments
      }

      // Skip excluded apps
      const excluded = getExcludedApps()
      if (excluded.some((name) => name.toLowerCase() === appName.toLowerCase())) {
        return
      }

      // Skip self memory-mirror views to prevent feedback loops
      if (/off grid ai/i.test(appName) && SELF_SKIP_VIEWS.has(currentSelfView.toLowerCase())) {
        return
      }

      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: 1280, height: 720 }
      })
      const primary = sources[0]
      if (!primary || primary.thumbnail.isEmpty()) return
      const png = primary.thumbnail.toPNG()
      if (isBlankPng(png)) return

      const now = new Date()
      const dayDir = now.toISOString().slice(0, 10)
      const dir = path.join(app.getPath('userData'), 'captures', dayDir)
      fs.mkdirSync(dir, { recursive: true })
      const filePath = path.join(dir, `frame-${now.getTime()}.png`)
      fs.writeFileSync(filePath, png)

      const isoTs = now.toISOString().replace('T', ' ').replace('Z', '')
      api
        .getDB()
        .prepare(
          `INSERT INTO frames (ts, surface, app, window_title, url, image_path, source, processing_status)
           VALUES (?, ?, ?, ?, ?, ?, 'screen', 'observed')`
        )
        .run(isoTs, appName, appName, windowTitle, url, filePath)

      lastCapturedAt = now.toISOString()
      broadcastCaptureStatus(getSnapshot())
    } catch {
      // Never crash main process on transient capture error
    } finally {
      capturingTick = false
    }
  }

  const startTimer = (): void => {
    if (timer) return
    timer = setInterval(() => {
      void captureOneFrame()
    }, CAPTURE_INTERVAL_MS)
  }

  const stopTimer = (): void => {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  const onLockScreen = (): void => {
    if (state === 'capturing') {
      stateBeforeLock = 'capturing'
      state = 'temporarily-paused'
      pauseReason = 'system'
      stopTimer()
      broadcastCaptureStatus(getSnapshot())
    }
  }

  const onUnlockScreen = (): void => {
    if (state === 'temporarily-paused' && stateBeforeLock === 'capturing') {
      stateBeforeLock = null
      state = 'capturing'
      pauseReason = null
      startTimer()
      broadcastCaptureStatus(getSnapshot())
    }
  }

  powerMonitor.on('lock-screen', onLockScreen)
  powerMonitor.on('unlock-screen', onUnlockScreen)

  api.registerIpcHandler('capture:status', () => getSnapshot())

  api.registerIpcHandler('capture:resume', () => {
    if (!hasScreenRecordingPermission()) {
      state = 'permission-required'
      pauseReason = 'system'
      const snap = getSnapshot()
      broadcastCaptureStatus(snap)
      return snap
    }
    state = 'capturing'
    pauseReason = null
    stateBeforeLock = null
    startTimer()
    const snap = getSnapshot()
    broadcastCaptureStatus(snap)
    return snap
  })

  api.registerIpcHandler('capture:pause', () => {
    state = 'paused'
    pauseReason = 'user'
    stateBeforeLock = null
    stopTimer()
    const snap = getSnapshot()
    broadcastCaptureStatus(snap)
    return snap
  })

  api.registerIpcHandler('capture:self-view', (_event, view: unknown) => {
    currentSelfView = typeof view === 'string' ? view : ''
    return true
  })

  api.registerIpcHandler('capture:excluded-apps:list', () => getExcludedApps())

  api.registerIpcHandler('capture:excluded-apps:add', (_event, appName: unknown) => {
    const clean = String(appName ?? '').trim()
    if (!clean) return getExcludedApps()
    const list = getExcludedApps()
    if (!list.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      const next = [...list, clean]
      setExcludedApps(next)
      broadcastCaptureStatus(getSnapshot())
      return next
    }
    return list
  })

  api.registerIpcHandler('capture:excluded-apps:remove', (_event, appName: unknown) => {
    const clean = String(appName ?? '')
      .trim()
      .toLowerCase()
    const next = getExcludedApps().filter((item) => item.toLowerCase() !== clean)
    setExcludedApps(next)
    broadcastCaptureStatus(getSnapshot())
    return next
  })

  api.registerIpcHandler('capture:reprocess-today', () => {
    // Re-evaluate today's frames into observations without overwriting accepted ('open')
    // or recreating 'dismissed' action_items.
    const db = api.getDB()
    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)
    const startIso = startOfDay.toISOString().replace('T', ' ').slice(0, 19)
    const frames = db
      .prepare(
        `SELECT id, ts, surface, app, window_title, url, text
         FROM frames
         WHERE ts >= ?
         ORDER BY ts ASC`
      )
      .all(startIso) as Array<{
      id: number
      ts: string
      surface: string | null
      app: string | null
      window_title: string | null
      url: string | null
      text: string | null
    }>

    let processed = 0
    for (const f of frames) {
      const linked = db
        .prepare('SELECT 1 FROM observation_frames WHERE frame_id = ? LIMIT 1')
        .get(f.id)
      if (!linked) {
        const summary = (f.text || f.window_title || f.app || 'Screen activity').slice(0, 240)
        const info = db
          .prepare(
            `INSERT INTO observations (summary, surface, surface_app, url, category, ts)
             VALUES (?, ?, ?, ?, 'work', ?)`
          )
          .run(summary, f.surface ?? f.app ?? 'Desktop', f.app ?? 'Desktop', f.url, f.ts)
        db.prepare(
          'INSERT OR IGNORE INTO observation_frames (observation_id, frame_id) VALUES (?, ?)'
        ).run(info.lastInsertRowid, f.id)
        processed += 1
      }
      db.prepare(
        `UPDATE frames SET processing_status = 'observed', processed_at = CURRENT_TIMESTAMP WHERE id = ?`
      ).run(f.id)
    }

    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send('crm:changed')
    }
    return { ok: true, processed }
  })

  api.registerShutdownOwner('capture', () => {
    stopTimer()
    powerMonitor.removeListener('lock-screen', onLockScreen)
    powerMonitor.removeListener('unlock-screen', onUnlockScreen)
    state = 'stopped'
    pauseReason = null
  })
}
