import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useState } from 'react'
import { DownloadSimple, Microphone, Stop, Trash } from '@phosphor-icons/react'
import type { ProViewContext } from '@offgrid/core/renderer/src/bootstrap/proView'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'

interface MeetingRow {
  id: number
  title: string
  transcript: string
  summary: string
  audioPath: string | null
  startedAt: number | null
  durationSec: number | null
}

interface TranscriptionInfo {
  options: Array<{ id: string | null; name: string; active: boolean }>
  selectedId: string | null
  label: string
}

export function MeetingsScreen({ ctx }: { ctx: ProViewContext }): React.JSX.Element {
  const [meetings, setMeetings] = useState<MeetingRow[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(ctx.meetingTarget)
  const [autostop, setAutostop] = useState(true)
  const [sttInfo, setSttInfo] = useState<TranscriptionInfo | null>(null)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [extractNotice, setExtractNotice] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const rec = ctx.rec as {
    recording?: boolean
    startedAt?: number | null
    platform?: string | null
    start?: (platform?: string) => Promise<void>
    stop?: () => Promise<void>
  } | null

  const load = useCallback(async (): Promise<void> => {
    try {
      const [list, auto, info] = await Promise.all([
        availableDesktopApi()
          .meetingList?.()
          .catch(() => []),
        availableDesktopApi()
          .meetingGetAutostop?.()
          .catch(() => true),
        availableDesktopApi()
          .getTranscriptionInfo?.()
          .catch(() => null)
      ])
      setMeetings(Array.isArray(list) ? (list as MeetingRow[]) : [])
      if (typeof auto === 'boolean') setAutostop(auto)
      if (info && typeof info === 'object') setSttInfo(info as TranscriptionInfo)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load, rec?.recording])

  useEffect(() => {
    if (!rec?.recording || !rec.startedAt) {
      setElapsedSec(0)
      return
    }
    const tick = (): void => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - rec.startedAt!) / 1000)))
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [rec?.recording, rec?.startedAt])

  const selected = meetings.find((m) => m.id === selectedId) ?? meetings[0] ?? null

  return (
    <PageShell
      title="Meetings"
      description="Record and transcribe calls locally with zero cloud bots."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {rec?.recording ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                await (rec.stop ? rec.stop() : availableDesktopApi().meetingStop?.())
                await load()
              }}
            >
              <Stop weight="fill" className="h-4 w-4 text-red-400" />
              Stop · {elapsedSec}s
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={async () => {
                await (rec?.start
                  ? rec.start('meeting')
                  : availableDesktopApi().meetingStart?.('meeting'))
                await load()
              }}
            >
              <Microphone className="h-4 w-4" />
              Record meeting
            </Button>
          )}
        </div>
      }
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-neutral-900/40 px-4 py-3">
        <div className="flex items-center gap-3">
          <label htmlFor="meeting-stt-model" className="text-xs text-neutral-300">
            Transcription model
          </label>
          <select
            id="meeting-stt-model"
            value={sttInfo?.selectedId ?? ''}
            onChange={async (e) => {
              await availableDesktopApi().setActiveModalModel?.(
                'transcription',
                e.target.value || null
              )
              await load()
            }}
            className="rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1 text-xs text-neutral-100"
          >
            {(sttInfo?.options ?? []).length === 0 ? (
              <option value="">{sttInfo?.label || 'Local Whisper'}</option>
            ) : (
              sttInfo!.options.map((opt) => (
                <option key={opt.id ?? 'default'} value={opt.id ?? ''}>
                  {opt.name}
                </option>
              ))
            )}
          </select>
        </div>
        <label className="flex items-center gap-2 text-xs text-neutral-300">
          <input
            type="checkbox"
            checked={autostop}
            onChange={async (e) => {
              setAutostop(e.target.checked)
              await availableDesktopApi().meetingSetAutostop?.(e.target.checked)
            }}
          />
          Auto-stop when call ends
        </label>
      </div>

      {loading ? (
        <p className="text-sm text-neutral-500">Loading meetings…</p>
      ) : meetings.length === 0 ? (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-8 text-center text-sm text-neutral-500">
          No meeting recordings yet. Click Record meeting to begin.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
          <ul className="space-y-2">
            {meetings.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    selected?.id === m.id
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-neutral-800 bg-neutral-900/40 hover:border-neutral-700'
                  }`}
                >
                  <div className="truncate text-sm font-medium text-neutral-100">
                    {m.title || `Meeting #${m.id}`}
                  </div>
                  <div className="mt-0.5 text-xs text-neutral-500">
                    {m.durationSec ? `${m.durationSec}s` : 'Recorded'}
                  </div>
                </button>
              </li>
            ))}
          </ul>

          {selected ? (
            <section className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-neutral-100">{selected.title}</h2>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={async () => {
                      const res = (await window.api.proInvoke?.(
                        'pro:meetings:extract-actions',
                        selected.id
                      )) as {
                        extracted?: number
                      } | null
                      setExtractNotice(
                        `Extracted ${res?.extracted ?? 0} action item(s) to Actions.`
                      )
                    }}
                  >
                    Extract Actions
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      const md = `# ${selected.title}\n\n## Summary\n${selected.summary || 'None'}\n\n## Transcript\n${selected.transcript || ''}`
                      await window.api.proInvoke?.('pro:export:content', {
                        filename: `meeting-${selected.id}.md`,
                        content: md,
                        toNotes: true
                      })
                      setExtractNotice('Saved meeting transcript to Notes.')
                    }}
                  >
                    Save to Notes
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      void availableDesktopApi().meetingExport?.(selected.id, 'transcript')
                    }
                  >
                    <DownloadSimple className="h-4 w-4" />
                    Export
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await availableDesktopApi().meetingDelete?.(selected.id)
                      setSelectedId(null)
                      await load()
                    }}
                  >
                    <Trash className="h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </div>
              {extractNotice ? (
                <div
                  role="status"
                  className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
                >
                  {extractNotice}
                </div>
              ) : null}
              {selected.summary ? (
                <div className="rounded-lg bg-neutral-950/60 p-3 text-sm text-neutral-300">
                  {selected.summary}
                </div>
              ) : null}
              <div className="space-y-1">
                <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                  Transcript
                </div>
                <div className="whitespace-pre-wrap rounded-lg bg-neutral-950/60 p-3 text-sm text-neutral-200">
                  {selected.transcript || 'No transcript text available yet.'}
                </div>
              </div>
            </section>
          ) : null}
        </div>
      )}
    </PageShell>
  )
}
