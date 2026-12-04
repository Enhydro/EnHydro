import crypto from 'node:crypto'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'

export interface VoiceRecordingRecord {
  id: string
  source: 'dictation' | 'file'
  audioPath: string | null
  transcript: string
  status: 'transcribing' | 'done' | 'error'
  error: string | null
  createdAt: number
}

export interface DictationSettings {
  mode: 'hold' | 'toggle'
  paste: boolean
  ingest: boolean
  language: string
  sttEngine: string
}

const DICTATION_SETTINGS_KEY = 'voice:dictation:settings'

const DEFAULT_DICTATION_SETTINGS: DictationSettings = {
  mode: 'hold',
  paste: true,
  ingest: false,
  language: 'auto',
  sttEngine: 'whisper'
}

export function registerVoiceService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  api.runMigration(
    `
    CREATE TABLE IF NOT EXISTS voice_recordings (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL DEFAULT 'dictation',
      audio_path TEXT,
      transcript TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'done',
      error TEXT,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_voice_recordings_ts ON voice_recordings(created_at DESC);
    `
  )

  const db = (): ReturnType<ProMainApi['getDB']> => api.getDB()

  api.registerIpcHandler('voice:recordings:list', (_e, limit?: unknown) => {
    const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50))
    return db()
      .prepare(
        `SELECT id, source, audio_path AS audioPath, transcript, status, error, created_at AS createdAt
         FROM voice_recordings
         ORDER BY created_at DESC
         LIMIT ?`
      )
      .all(safeLimit) as VoiceRecordingRecord[]
  })

  api.registerIpcHandler(
    'voice:recordings:add',
    (
      _e,
      input?: {
        source?: 'dictation' | 'file'
        audioPath?: string | null
        transcript?: string
        status?: 'transcribing' | 'done' | 'error'
        error?: string | null
      } | null
    ) => {
      const id = crypto.randomUUID()
      const now = Date.now()
      const source = input?.source === 'file' ? 'file' : 'dictation'
      const status = input?.status ?? 'done'
      const transcript = String(input?.transcript ?? '')
      db()
        .prepare(
          `INSERT INTO voice_recordings (id, source, audio_path, transcript, status, error, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(id, source, input?.audioPath ?? null, transcript, status, input?.error ?? null, now)
      return {
        id,
        source,
        audioPath: input?.audioPath ?? null,
        transcript,
        status,
        error: input?.error ?? null,
        createdAt: now
      }
    }
  )

  api.registerIpcHandler('voice:recordings:delete', (_e, id: unknown) => {
    db()
      .prepare('DELETE FROM voice_recordings WHERE id = ?')
      .run(String(id ?? ''))
    return true
  })

  api.registerIpcHandler('voice:dictation:get-settings', () =>
    getProKv<DictationSettings>(api, DICTATION_SETTINGS_KEY, DEFAULT_DICTATION_SETTINGS)
  )

  api.registerIpcHandler(
    'voice:dictation:set-settings',
    (_e, patch?: Partial<DictationSettings> | null) => {
      const current = getProKv<DictationSettings>(
        api,
        DICTATION_SETTINGS_KEY,
        DEFAULT_DICTATION_SETTINGS
      )
      const next: DictationSettings = {
        ...current,
        ...(patch && typeof patch === 'object' ? patch : {})
      }
      setProKv(api, DICTATION_SETTINGS_KEY, next)
      return next
    }
  )
}
