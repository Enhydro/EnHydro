import fs from 'node:fs'
import path from 'node:path'
import { app, BrowserWindow, dialog } from 'electron'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'
import {
  nativeRecordingSupported,
  startNativeRecording,
  type NativeRecording
} from '../native-recording'

export interface MeetingRecorderState {
  recording: boolean
  busy: boolean
  platform: string | null
  startedAt: number | null
  warnUntil: number | null
  error: string | null
}

const AUTOSTOP_KEY = 'meetings:autostop'

function broadcastMeetingState(state: MeetingRecorderState): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send('meeting:state', state)
    }
  }
}

export function registerMeetingsService(api: ProMainApi): void {
  ensureProCrmSchema(api)
  const db = (): ReturnType<ProMainApi['getDB']> => api.getDB()

  let state: MeetingRecorderState = {
    recording: false,
    busy: false,
    platform: null,
    startedAt: null,
    warnUntil: null,
    error: null
  }
  let retranscribing: { id: number; status: 'running' | 'idle' } | null = null

  const meetingsDir = (): string => {
    const dir = path.join(app.getPath('userData'), 'meetings')
    fs.mkdirSync(dir, { recursive: true })
    return dir
  }

  api.registerIpcHandler('meeting:get-state', () => ({ ...state }))

  // Linux X11 records here; elsewhere the state tracks a recording saved through meeting:save.
  let recorder: NativeRecording | null = null
  let transition: Promise<unknown> = Promise.resolve()
  const serialized = <T>(operation: () => Promise<T>): Promise<T> => {
    const result = transition.then(operation)
    transition = result.catch(() => {})
    return result
  }

  const start = async (platform: unknown): Promise<MeetingRecorderState> => {
    if (state.recording) return { ...state }
    if (nativeRecordingSupported()) {
      try {
        recorder = await startNativeRecording(
          path.join(meetingsDir(), `meeting-${Date.now()}.webm`)
        )
      } catch (error) {
        state = { ...state, error: error instanceof Error ? error.message : String(error) }
        broadcastMeetingState(state)
        return { ...state }
      }
    }
    state = {
      recording: true,
      busy: false,
      platform: typeof platform === 'string' && platform.trim() ? platform.trim() : 'meeting',
      startedAt: Date.now(),
      warnUntil: null,
      error: null
    }
    broadcastMeetingState(state)
    return { ...state }
  }
  api.registerIpcHandler('meeting:start', (_e, platform?: unknown) =>
    serialized(() => start(platform))
  )

  api.registerIpcHandler('meeting:keep-alive', () => {
    if (state.warnUntil) {
      state = { ...state, warnUntil: null }
      broadcastMeetingState(state)
    }
    return { ...state }
  })

  const stop = async (): Promise<MeetingRecorderState & { meetingId?: number }> => {
    if (!state.recording) return { ...state }
    let audioPath: string | null = null
    let error: string | null = null
    const active = recorder
    recorder = null
    if (active) {
      try {
        audioPath = await active.stop()
      } catch (failure) {
        error = failure instanceof Error ? failure.message : String(failure)
      }
    }
    const startedAt = state.startedAt ?? Date.now()
    const endedAt = Date.now()
    const durationSec = Math.max(1, Math.round((endedAt - startedAt) / 1000))
    const label =
      state.platform && state.platform !== 'meeting'
        ? `${state.platform} meeting`
        : 'Meeting recording'
    const title = `${label} · ${new Date(startedAt).toLocaleString()}`

    const info = db()
      .prepare(
        `INSERT INTO meetings (title, transcript, summary, audio_path, started_at, ended_at, duration_sec, created_at)
         VALUES (?, '', '', ?, ?, ?, ?, ?)`
      )
      .run(title, audioPath, startedAt, endedAt, durationSec, endedAt)

    state = {
      recording: false,
      busy: false,
      platform: null,
      startedAt: null,
      warnUntil: null,
      error
    }
    broadcastMeetingState(state)
    return { ...state, meetingId: Number(info.lastInsertRowid) }
  }
  api.registerIpcHandler('meeting:stop', () => serialized(stop))

  api.registerIpcHandler(
    'meeting:save',
    (
      _e,
      audio?: Uint8Array | null,
      meta: { startedAt?: number; endedAt?: number; ext?: string; title?: string } = {}
    ) => {
      const startedAt = meta.startedAt ?? Date.now()
      const endedAt = meta.endedAt ?? Date.now()
      const durationSec = Math.max(1, Math.round((endedAt - startedAt) / 1000))
      const ext = (meta.ext || 'webm').replace(/[^a-z0-9]/gi, '') || 'webm'
      const filePath = path.join(meetingsDir(), `meeting-${startedAt}.${ext}`)
      if (audio && audio.byteLength > 0) {
        fs.writeFileSync(filePath, Buffer.from(audio))
      }
      const title = meta.title || `Meeting · ${new Date(startedAt).toLocaleString()}`
      const info = db()
        .prepare(
          `INSERT INTO meetings (title, transcript, summary, audio_path, started_at, ended_at, duration_sec, created_at)
           VALUES (?, '', '', ?, ?, ?, ?, ?)`
        )
        .run(title, filePath, startedAt, endedAt, durationSec, Date.now())
      return { id: Number(info.lastInsertRowid), audioPath: filePath, title }
    }
  )

  api.registerIpcHandler('meeting:list', () =>
    db()
      .prepare(
        `SELECT id, title, transcript, summary, audio_path AS audioPath,
                started_at AS startedAt, ended_at AS endedAt,
                duration_sec AS durationSec, created_at AS createdAt
         FROM meetings
         ORDER BY COALESCE(started_at, created_at) DESC`
      )
      .all()
  )

  api.registerIpcHandler('meeting:delete', (_e, id: unknown) => {
    const row = db().prepare('SELECT audio_path FROM meetings WHERE id = ?').get(Number(id)) as
      { audio_path: string | null } | undefined
    if (row?.audio_path && fs.existsSync(row.audio_path)) {
      try {
        fs.unlinkSync(row.audio_path)
      } catch {
        // ignore
      }
    }
    db().prepare('DELETE FROM meetings WHERE id = ?').run(Number(id))
    return true
  })

  api.registerIpcHandler('meeting:retranscribe', async (_e, id: unknown) => {
    const numId = Number(id)
    retranscribing = { id: numId, status: 'running' }
    try {
      const row = db()
        .prepare('SELECT id, audio_path, transcript FROM meetings WHERE id = ?')
        .get(numId) as
        { id: number; audio_path: string | null; transcript: string | null } | undefined
      if (!row) return { ok: false, error: 'Meeting not found.' }
      return { ok: true, id: numId, transcript: row.transcript ?? '' }
    } finally {
      retranscribing = null
    }
  })

  api.registerIpcHandler('meeting:retranscribe-status', () => retranscribing)

  api.registerIpcHandler('meeting:export', async (_e, id: unknown, unit: unknown) => {
    const row = db()
      .prepare('SELECT title, transcript, audio_path FROM meetings WHERE id = ?')
      .get(Number(id)) as
      { title?: string; transcript?: string; audio_path?: string | null } | undefined
    if (!row) return false
    const kind = String(unit ?? 'transcript')
    if (kind === 'transcript') {
      const res = await dialog.showSaveDialog({
        title: 'Export transcript',
        defaultPath: `${(row.title || 'meeting').replace(/[^a-z0-9_-]+/gi, '-')}.txt`
      })
      if (res.canceled || !res.filePath) return false
      fs.writeFileSync(res.filePath, row.transcript || '', 'utf8')
      return true
    }
    if (row.audio_path && fs.existsSync(row.audio_path)) {
      const res = await dialog.showSaveDialog({
        title: `Export ${kind}`,
        defaultPath: path.basename(row.audio_path)
      })
      if (res.canceled || !res.filePath) return false
      fs.copyFileSync(row.audio_path, res.filePath)
      return true
    }
    return false
  })

  api.registerIpcHandler('meeting:activity', (_e, id: unknown) => {
    const row = db()
      .prepare('SELECT started_at, ended_at FROM meetings WHERE id = ?')
      .get(Number(id)) as { started_at?: number; ended_at?: number } | undefined
    if (!row?.started_at) return { frames: [], observations: [] }
    return { frames: [], observations: [] }
  })

  api.registerIpcHandler('meeting:get-autostop', () => getProKv<boolean>(api, AUTOSTOP_KEY, true))
  api.registerIpcHandler('meeting:set-autostop', (_e, on: unknown) => {
    const enabled = Boolean(on)
    setProKv(api, AUTOSTOP_KEY, enabled)
    return enabled
  })

  api.registerIpcHandler('meeting:playable-path', (_e, p: unknown) => {
    const str = String(p ?? '')
    return str && fs.existsSync(str) ? str : null
  })

  api.registerShutdownOwner('meetings', async () => {
    await serialized(async () => {
      const active = recorder
      recorder = null
      await active?.stop()
    })
    state = {
      recording: false,
      busy: false,
      platform: null,
      startedAt: null,
      warnUntil: null,
      error: null
    }
    broadcastMeetingState(state)
  })
}
