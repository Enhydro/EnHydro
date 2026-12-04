import { useEffect, useState } from 'react'
import { Bell, Check, Trash } from '@phosphor-icons/react'
import type { ProViewContext } from '@offgrid/core/renderer/src/bootstrap/proView'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'
import { useNotifications } from '@renderer/hooks/useNotifications'

export function NotificationsScreen({ ctx }: { ctx?: ProViewContext }): React.JSX.Element {
  const { notifications, markAllAsRead, clearAll, markAsRead } = useNotifications()
  const [tab, setTab] = useState<'all' | 'sharing'>(() =>
    ctx?.navigationSubroute === 'sharing' ? 'sharing' : 'all'
  )

  // Follow a change of route while rendering; only clearing an unknown subroute is an effect.
  const [seenSubroute, setSeenSubroute] = useState(ctx?.navigationSubroute)
  if (seenSubroute !== ctx?.navigationSubroute) {
    setSeenSubroute(ctx?.navigationSubroute)
    setTab(ctx?.navigationSubroute === 'sharing' ? 'sharing' : 'all')
  }

  useEffect(() => {
    if (ctx?.navigationSubroute && ctx.navigationSubroute !== 'sharing') {
      ctx.setNavigationSubroute(null)
    }
  }, [ctx?.navigationSubroute, ctx])

  return (
    <PageShell
      title="Notifications"
      description="Proactive briefings, meeting reminders, and device notices."
      actions={
        <div className="flex gap-2">
          <div role="radiogroup" aria-label="Notification filter" className="flex gap-1">
            {(
              [
                ['all', 'All', null],
                ['sharing', 'Sharing', 'sharing']
              ] as const
            ).map(([id, label, sub]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={tab === id}
                onClick={() => {
                  setTab(id)
                  ctx?.setNavigationSubroute(sub)
                }}
                className={`rounded-lg border px-3 py-1 text-xs ${
                  tab === id
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-neutral-800 bg-neutral-900/40 text-neutral-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={() => markAllAsRead()}>
            <Check className="h-4 w-4" />
            Mark all read
          </Button>
          <Button variant="secondary" size="sm" onClick={() => clearAll()}>
            <Trash className="h-4 w-4" />
            Clear all
          </Button>
        </div>
      }
    >
      {notifications.length === 0 ? (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-8 text-center text-sm text-neutral-500">
          <Bell className="mx-auto mb-2 h-5 w-5 text-neutral-600" />
          All caught up.
        </div>
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => (
            <li
              key={n.id}
              className={`flex items-start justify-between gap-3 rounded-xl border p-4 ${
                n.read
                  ? 'border-neutral-800 bg-neutral-900/30 text-neutral-400'
                  : 'border-emerald-500/30 bg-emerald-500/5 text-neutral-100'
              }`}
            >
              <div className="min-w-0">
                <div className="text-sm font-medium">{n.title}</div>
                {n.message ? <p className="mt-0.5 text-xs text-neutral-400">{n.message}</p> : null}
              </div>
              {!n.read ? (
                <Button size="sm" variant="ghost" onClick={() => markAsRead(n.id)}>
                  Mark read
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  )
}
