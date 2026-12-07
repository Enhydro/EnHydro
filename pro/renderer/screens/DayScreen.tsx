import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowClockwise,
  CalendarBlank,
  CheckCircle,
  Play
} from '@phosphor-icons/react'
import type { ProViewContext } from '@offgrid/core/renderer/src/bootstrap/proView'
import { Button } from '@renderer/components/ui/button'

interface TimelineBlock {
  startSec: number
  endSec: number
  activeSec: number
  surface: string
  label: string
  frameCount: number
  firstFrameTs: number
}

interface DayActivityData {
  blocks: TimelineBlock[]
  totalActiveSec: number
  bySurface: Array<{ surface: string; activeSec: number }>
  framesCount: number
}

function startOfDaySec(offsetDays = 0): number {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + offsetDays)
  return Math.floor(d.getTime() / 1000)
}

function formatMinutes(sec: number): string {
  const mins = Math.round(sec / 60)
  return `${mins}m`
}

function formatTime(sec: number): string {
  return new Date(sec * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function DayScreen({ ctx }: { ctx: ProViewContext }): React.JSX.Element {
  const [dayOffset, setDayOffset] = useState(0)
  const [activity, setActivity] = useState<DayActivityData>({
    blocks: [],
    totalActiveSec: 0,
    bySurface: [],
    framesCount: 0
  })
  const [journal, setJournal] = useState<string>('')
  const [openTodos, setOpenTodos] = useState<Array<{ id: number; text: string; due?: string }>>([])
  const [aheadEvents, setAheadEvents] = useState<
    Array<{ id: number; title: string; startTs: number; location?: string }>
  >([])
  const [dayTab, setDayTab] = useState<'behind' | 'ahead'>('behind')
  const [calendarConnected, setCalendarConnected] = useState(false)
  const [icsInput, setIcsInput] = useState('')
  const [icsBusy, setIcsBusy] = useState(false)
  const [icsStatus, setIcsStatus] = useState<string | null>(null)
  const [exportNote, setExportNote] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const dayStart = startOfDaySec(dayOffset)
  const dayEnd = dayStart + 86399

  const load = useCallback(async (): Promise<void> => {
    setLoading(true)
    try {
      const [actRes, journalRes, actionsRes, aheadRes, todayRes, icsRes] = await Promise.all([
        availableDesktopApi()
          .crmDayActivity?.(dayStart, dayEnd)
          .catch(() => null),
        window.api.proInvoke?.('crm:day-journal-result', dayStart).catch(() => null),
        availableDesktopApi()
          .crmListActions?.()
          .catch(() => []),
        availableDesktopApi()
          .crmAhead?.()
          .catch(() => null),
        window.api.proInvoke?.('crm:today').catch(() => null),
        window.api.proInvoke?.('crm:calendar-ics:get').catch(() => null)
      ])
      if (icsRes && typeof icsRes === 'object' && 'url' in icsRes) {
        const savedUrl = (icsRes as { url?: string | null }).url
        setIcsInput(typeof savedUrl === 'string' ? savedUrl : '')
      }
      if (todayRes && typeof todayRes === 'object') {
        const today = todayRes as {
          calendarConnected?: boolean
          events?: typeof aheadEvents
          todos?: typeof openTodos
        }
        setCalendarConnected(Boolean(today.calendarConnected))
        if (Array.isArray(today.events)) setAheadEvents(today.events)
        if (Array.isArray(today.todos)) setOpenTodos(today.todos)
      } else {
        if (aheadRes && typeof aheadRes === 'object' && 'events' in aheadRes) {
          const ev = (aheadRes as { events?: typeof aheadEvents }).events
          if (Array.isArray(ev)) setAheadEvents(ev)
        }
        if (Array.isArray(actionsRes)) {
          setOpenTodos(
            (actionsRes as Array<{ id: number; text: string; due?: string; status: string }>).filter(
              (a) => a.status === 'open'
            )
          )
        }
      }
      if (actRes && typeof actRes === 'object') {
        setActivity(actRes as DayActivityData)
      }
      if (journalRes && typeof journalRes === 'object' && 'text' in journalRes) {
        setJournal(String((journalRes as { text?: string }).text ?? ''))
      } else {
        setJournal('')
      }
    } finally {
      setLoading(false)
    }
  }, [dayStart, dayEnd])

  useEffect(() => {
    void load()
    const off = availableDesktopApi().onCrmChanged?.(() => void load())
    return () => off?.()
  }, [load])

  const dayTitle =
    dayOffset === 0
      ? 'Today'
      : dayOffset === -1
        ? 'Yesterday'
        : new Date(dayStart * 1000).toLocaleDateString(undefined, {
            weekday: 'long',
            month: 'short',
            day: 'numeric'
          })

  const maxSurfaceSec = Math.max(1, ...activity.bySurface.map((s) => s.activeSec))

  return (
    <div className="flex h-full flex-col overflow-y-auto px-6 py-6">
      <header
        data-slot="page-header"
        className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-800 pb-4"
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-100">{dayTitle}</h1>
          <p className="mt-1 text-xs text-neutral-500">
            {formatMinutes(activity.totalActiveSec)} active · {activity.blocks.length} blocks
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            aria-label="Previous day"
            onClick={() => setDayOffset((d) => d - 1)}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            aria-label="Next day"
            disabled={dayOffset >= 0}
            onClick={() => setDayOffset((d) => Math.min(0, d + 1))}
          >
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setDayTab((t) => (t === 'behind' ? 'ahead' : 'behind'))}
          >
            {dayTab === 'behind' ? 'View Ahead' : 'View Behind'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              const md = [
                `# ${dayTitle}`,
                '',
                `Active: ${formatMinutes(activity.totalActiveSec)}`,
                '',
                ...activity.blocks.map(
                  (b) =>
                    `- **${formatTime(b.startSec)}** · ${b.surface} — ${b.label} (${formatMinutes(b.activeSec)})`
                )
              ].join('\n')
              const res = (await window.api.proInvoke?.('pro:export:content', {
                filename: `day-${new Date(dayStart * 1000).toISOString().slice(0, 10)}.md`,
                content: md
              })) as { ok?: boolean } | null
              if (res?.ok) setExportNote('Exported Day timeline to Markdown.')
            }}
          >
            Export MD
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setDayOffset(0)
              void load()
            }}
          >
            <ArrowClockwise className="h-4 w-4" />
            Reset layout
          </Button>
        </div>
      </header>

      {exportNote ? (
        <div
          role="status"
          className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
        >
          {exportNote}
        </div>
      ) : null}

      {dayTab === 'ahead' ? (
        <section className="mb-6 rounded-xl border border-neutral-800 bg-neutral-900/40 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-100">
              Ahead · Upcoming & Deep-Work Protection
            </h2>
            <span className="text-xs text-emerald-400">
              {aheadEvents.length >= 4
                ? 'Heavy meeting day — protect a 90m focus block'
                : 'Open focus runway available'}
            </span>
          </div>
          {aheadEvents.length === 0 ? (
            <p className="text-xs text-neutral-500">
              {calendarConnected
                ? 'No upcoming scheduled meetings yet. Great window for protected deep work.'
                : 'Calendar not connected. Add a read-only ICS calendar link below to see upcoming events.'}
            </p>
          ) : (
            <ul className="space-y-2">
              {aheadEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between rounded-lg border border-neutral-800 bg-neutral-950/60 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-neutral-100">{ev.title}</span>
                  <span className="text-neutral-500">{formatTime(ev.startTs)}</span>
                </li>
              ))}
            </ul>
          )}
          <form
            aria-label="Read-only ICS calendar link"
            className="mt-3 flex flex-wrap items-center gap-2 border-t border-neutral-800/80 pt-3"
            onSubmit={async (event) => {
              event.preventDefault()
              setIcsBusy(true)
              setIcsStatus(null)
              try {
                const res = (await window.api.proInvoke?.(
                  'crm:calendar-ics:set',
                  icsInput
                )) as { url?: string | null; syncedCount?: number } | undefined
                setIcsStatus(
                  res?.url
                    ? `Synced ${res.syncedCount ?? 0} calendar events.`
                    : 'Calendar link removed.'
                )
                await load()
              } catch (error) {
                setIcsStatus(error instanceof Error ? error.message : String(error))
              } finally {
                setIcsBusy(false)
              }
            }}
          >
            <input
              aria-label="Private ICS calendar URL"
              type="url"
              placeholder="Paste Google or Outlook.com private .ics link"
              value={icsInput}
              onChange={(event) => setIcsInput(event.target.value)}
              className="min-w-64 flex-1 rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100"
            />
            <Button type="submit" size="sm" variant="secondary" disabled={icsBusy}>
              Save &amp; sync
            </Button>
            {calendarConnected ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={icsBusy}
                  onClick={async () => {
                    setIcsBusy(true)
                    setIcsStatus(null)
                    try {
                      const res = (await window.api.proInvoke?.('crm:calendar-ics:sync')) as
                        | { syncedCount?: number }
                        | undefined
                      setIcsStatus(`Synced ${res?.syncedCount ?? 0} calendar events.`)
                      await load()
                    } catch (error) {
                      setIcsStatus(error instanceof Error ? error.message : String(error))
                    } finally {
                      setIcsBusy(false)
                    }
                  }}
                >
                  Sync now
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={icsBusy}
                  onClick={async () => {
                    setIcsBusy(true)
                    setIcsStatus(null)
                    try {
                      await window.api.proInvoke?.('crm:calendar-ics:set', null)
                      setIcsInput('')
                      setIcsStatus('Calendar link removed.')
                      await load()
                    } catch (error) {
                      setIcsStatus(error instanceof Error ? error.message : String(error))
                    } finally {
                      setIcsBusy(false)
                    }
                  }}
                >
                  Disconnect
                </Button>
              </>
            ) : null}
            {icsStatus ? (
              <span role="status" className="w-full text-xs text-neutral-400">
                {icsStatus}
              </span>
            ) : null}
          </form>
          <p className="mt-1.5 text-[11px] text-neutral-500">
            Note: Only https:// and webcal:// feeds are supported; recurring rules (RRULE) and
            non-UTC/local TZID timezones are not expanded.
          </p>
        </section>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-500">Loading your day…</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
          {/* Timeline blocks */}
          <section className="space-y-4">
            <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              Timeline
            </h2>
            {journal ? (
              <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-4 text-sm text-neutral-300">
                {journal}
              </div>
            ) : null}

            {activity.blocks.length === 0 ? (
              <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-6 text-sm text-neutral-500">
                No captured activity blocks for this day yet.
              </div>
            ) : (
              <div className="space-y-2">
                {activity.blocks.map((block, idx) => {
                  const timeStr = formatTime(block.startSec)
                  return (
                    <div
                      key={`${block.startSec}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-900/40 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-neutral-100">
                          {block.label}
                        </div>
                        <div className="mt-0.5 text-xs text-neutral-500">
                          {block.surface} · {timeStr} · {formatMinutes(block.activeSec)}
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        aria-label={`Open ${block.label} at ${timeStr} in Replay`}
                        onClick={() =>
                          ctx.onNavigate({
                            view: 'replay',
                            replayTs: block.firstFrameTs
                          } as Parameters<ProViewContext['onNavigate']>[0])
                        }
                      >
                        <Play className="h-3.5 w-3.5" />
                        Replay
                      </Button>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Surfaces + Open To-dos */}
          <aside className="space-y-6">
            <section className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-neutral-500">
                <CalendarBlank className="h-4 w-4" />
                Time by app
              </div>
              {activity.bySurface.length === 0 ? (
                <p className="text-xs text-neutral-500">No surface activity recorded.</p>
              ) : (
                <div className="space-y-2.5">
                  {activity.bySurface.map((s) => {
                    const minsLabel = formatMinutes(s.activeSec)
                    return (
                      <div key={s.surface} className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-neutral-300">
                          <span>{s.surface}</span>
                          <span className="text-neutral-500">{minsLabel}</span>
                        </div>
                        <div
                          role="meter"
                          aria-label={s.surface}
                          aria-valuemin={0}
                          aria-valuemax={maxSurfaceSec}
                          aria-valuenow={s.activeSec}
                          aria-valuetext={minsLabel}
                          className="h-2 w-full overflow-hidden rounded-full bg-neutral-800"
                        >
                          <div
                            className="h-full rounded-full bg-emerald-500/80"
                            style={{
                              width: `${Math.max(4, (s.activeSec / maxSurfaceSec) * 100)}%`
                            }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-neutral-500">
                  <CheckCircle className="h-4 w-4" />
                  Open to-dos
                </div>
                <Button variant="ghost" size="sm" onClick={() => ctx.setView('actions')}>
                  View all
                </Button>
              </div>
              {openTodos.length === 0 ? (
                <p className="text-xs text-neutral-500">No open to-dos.</p>
              ) : (
                <ul className="space-y-2">
                  {openTodos.slice(0, 6).map((todo) => (
                    <li
                      key={todo.id}
                      className="flex items-center justify-between gap-2 text-xs text-neutral-200"
                    >
                      <span className="truncate">{todo.text}</span>
                      {todo.due ? (
                        <span className="shrink-0 text-neutral-500">{todo.due}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      )}
    </div>
  )
}
