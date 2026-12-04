import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useState } from 'react'
import { ChartLineUp } from '@phosphor-icons/react'
import { PageShell } from '@renderer/components/PageShell'

interface ReflectionData {
  totalActiveSec: number
  bySurface: Array<{ surface: string; activeSec: number }>
  topEntities?: Array<{ id: number; name: string; type: string; mentions: number }>
}

interface WeekReflectionData {
  days: Array<{ dayStartSec: number; totalActiveSec: number }>
  totalActiveSec: number
}

function startOfTodaySec(): number {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return Math.floor(d.getTime() / 1000)
}

export function ReflectScreen(): React.JSX.Element {
  const [day, setDay] = useState<ReflectionData>({
    totalActiveSec: 0,
    bySurface: [],
    topEntities: []
  })
  const [week, setWeek] = useState<WeekReflectionData>({ days: [], totalActiveSec: 0 })
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (): Promise<void> => {
    const start = startOfTodaySec()
    const end = start + 86399
    try {
      const [dayRes, weekRes] = await Promise.all([
        availableDesktopApi()
          .crmDayReflection?.(start, end)
          .catch(() => null),
        availableDesktopApi()
          .crmWeekReflection?.(start - 6 * 86400)
          .catch(() => null)
      ])
      if (dayRes && typeof dayRes === 'object') setDay(dayRes as ReflectionData)
      if (weekRes && typeof weekRes === 'object') setWeek(weekRes as WeekReflectionData)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    const off = availableDesktopApi().onCrmChanged?.(() => void load())
    return () => off?.()
  }, [load])

  const activeMins = Math.round(day.totalActiveSec / 60)
  const maxSurface = Math.max(1, ...day.bySurface.map((s) => s.activeSec))
  const maxDaySec = Math.max(1, ...week.days.map((d) => d.totalActiveSec))

  return (
    <PageShell title="Reflect" description="See where your time and attention really go.">
      {loading ? (
        <p className="text-sm text-neutral-500">Loading reflection…</p>
      ) : (
        <div className="space-y-6">
          <section className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-neutral-500">
              <ChartLineUp className="h-4 w-4 text-emerald-400" />
              Today
            </div>
            <div className="mt-2 text-3xl font-semibold text-neutral-100">{activeMins}m active</div>
            <p className="mt-1 text-xs text-neutral-500">
              {Math.round(week.totalActiveSec / 60)}m active over the last 7 days
            </p>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5 space-y-3">
              <h2 className="text-sm font-medium text-neutral-200">Apps & surfaces</h2>
              {day.bySurface.length === 0 ? (
                <p className="text-xs text-neutral-500">No recorded app activity today.</p>
              ) : (
                <div className="space-y-3">
                  {day.bySurface.map((s) => (
                    <div key={s.surface} className="space-y-1">
                      <div className="flex justify-between text-xs text-neutral-300">
                        <span>{s.surface}</span>
                        <span className="text-neutral-500">{Math.round(s.activeSec / 60)}m</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-800">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${Math.max(4, (s.activeSec / maxSurface) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5 space-y-3">
              <h2 className="text-sm font-medium text-neutral-200">Last 7 days</h2>
              <div className="flex h-36 items-end gap-2 pt-4">
                {week.days.map((d) => {
                  const pct = Math.max(4, Math.round((d.totalActiveSec / maxDaySec) * 100))
                  const label = new Date(d.dayStartSec * 1000).toLocaleDateString(undefined, {
                    weekday: 'short'
                  })
                  return (
                    <div key={d.dayStartSec} className="flex flex-1 flex-col items-center gap-1.5">
                      <div className="flex h-24 w-full items-end justify-center">
                        <div
                          className="w-full max-w-[28px] rounded-t-md bg-emerald-500/70"
                          style={{ height: `${pct}%` }}
                          title={`${Math.round(d.totalActiveSec / 60)}m`}
                        />
                      </div>
                      <span className="text-[11px] text-neutral-500">{label}</span>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>
        </div>
      )}
    </PageShell>
  )
}
