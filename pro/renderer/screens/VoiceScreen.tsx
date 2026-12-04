import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useState } from 'react'
import { Copy, Trash, UploadSimple, Waveform } from '@phosphor-icons/react'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'

interface VoiceRecording {
  id: string
  source: 'dictation' | 'file'
  audioPath: string | null
  transcript: string
  status: 'transcribing' | 'done' | 'error'
  error: string | null
  createdAt: number
}

interface DictationSettings {
  mode: 'hold' | 'toggle'
  paste: boolean
  ingest: boolean
  language: string
  sttEngine: string
}

export function VoiceScreen(): React.JSX.Element {
  const [recordings, setRecordings] = useState<VoiceRecording[]>([])
  const [settings, setSettings] = useState<DictationSettings>({
    mode: 'hold',
    paste: true,
    ingest: false,
    language: 'auto',
    sttEngine: 'whisper'
  })
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (): Promise<void> => {
    try {
      const [list, cfg] = await Promise.all([
        window.api.proInvoke?.('voice:recordings:list', 100).catch(() => []),
        window.api.proInvoke?.('voice:dictation:get-settings').catch(() => null)
      ])
      setRecordings(Array.isArray(list) ? (list as VoiceRecording[]) : [])
      if (cfg && typeof cfg === 'object') setSettings(cfg as DictationSettings)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const updateSettings = async (patch: Partial<DictationSettings>): Promise<void> => {
    const next = { ...settings, ...patch }
    setSettings(next)
    await window.api.proInvoke?.('voice:dictation:set-settings', next)
  }

  const handleFiles = async (files: FileList | null): Promise<void> => {
    if (!files || files.length === 0) return
    for (const file of Array.from(files)) {
      const buf = new Uint8Array(await file.arrayBuffer())
      const ext = file.name.split('.').pop() || 'wav'
      let transcript = ''
      let status: 'done' | 'error' = 'done'
      let error: string | null = null
      try {
        const res = (await availableDesktopApi().transcribeAudio?.(
          buf,
          ext,
          `voice-file-${Date.now()}`
        )) as { text?: string; error?: string } | undefined
        transcript = res?.text ?? ''
        if (res?.error) {
          status = 'error'
          error = res.error
        }
      } catch (e) {
        status = 'error'
        error = e instanceof Error ? e.message : 'Transcription failed.'
      }
      await window.api.proInvoke?.('voice:recordings:add', {
        source: 'file',
        transcript,
        status,
        error
      })
    }
    await load()
  }

  return (
    <PageShell
      title="Voice"
      description="Local push-to-talk dictation and audio/video transcription."
    >
      <div className="space-y-6">
        {/* Settings bar */}
        <section className="flex flex-wrap items-center gap-4 rounded-xl border border-neutral-800 bg-neutral-900/40 p-4 text-xs">
          <label className="flex items-center gap-2 text-neutral-300">
            Mode
            <select
              value={settings.mode}
              onChange={(e) => void updateSettings({ mode: e.target.value as 'hold' | 'toggle' })}
              className="rounded-md border border-neutral-700 bg-neutral-950 px-2 py-1 text-neutral-100"
            >
              <option value="hold">Push-to-talk (hold)</option>
              <option value="toggle">Toggle</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-neutral-300">
            <input
              type="checkbox"
              checked={settings.paste}
              onChange={(e) => void updateSettings({ paste: e.target.checked })}
            />
            Paste at cursor
          </label>
          <label className="flex items-center gap-2 text-neutral-300">
            <input
              type="checkbox"
              checked={settings.ingest}
              onChange={(e) => void updateSettings({ ingest: e.target.checked })}
            />
            Save to memory
          </label>
        </section>

        {/* Drop target for audio/video files */}
        <section
          aria-label="Voice recordings"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            void handleFiles(e.dataTransfer.files)
          }}
          className="rounded-xl border border-dashed border-neutral-700 bg-neutral-900/30 p-6 text-center space-y-3"
        >
          <UploadSimple className="mx-auto h-6 w-6 text-neutral-400" />
          <p className="text-sm text-neutral-300">
            Drop an audio or video file here to transcribe it on-device
          </p>
          <label className="inline-block cursor-pointer rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs text-neutral-200 hover:border-neutral-500">
            Choose audio file
            <input
              type="file"
              accept="audio/*,video/*"
              className="sr-only"
              onChange={(e) => void handleFiles(e.target.files)}
            />
          </label>
        </section>

        {/* Library */}
        <section className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Recordings ({recordings.length})
          </h2>
          {loading ? (
            <p className="text-sm text-neutral-500">Loading recordings…</p>
          ) : recordings.length === 0 ? (
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-6 text-center text-sm text-neutral-500">
              No voice recordings yet.
            </div>
          ) : (
            <ul className="space-y-2">
              {recordings.map((rec) => (
                <li
                  key={rec.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-900/40 p-4"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <Waveform className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <div className="min-w-0">
                      <p className="text-sm text-neutral-100">
                        {rec.status === 'transcribing'
                          ? 'Transcribing…'
                          : rec.status === 'error'
                            ? rec.error || 'Transcription error'
                            : rec.transcript || '(empty transcript)'}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {rec.source} · {new Date(rec.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    {rec.transcript ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          void availableDesktopApi().writeClipboardText?.(rec.transcript)
                        }
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Delete recording"
                      onClick={async () => {
                        await window.api.proInvoke?.('voice:recordings:delete', rec.id)
                        await load()
                      }}
                    >
                      <Trash className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </PageShell>
  )
}
