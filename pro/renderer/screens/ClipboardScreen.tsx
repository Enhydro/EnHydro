import { useCallback, useEffect, useMemo, useState } from 'react'
import { ClipboardText, Copy, File, Image, MagnifyingGlass, Trash } from '@phosphor-icons/react'
import type { ClipboardItemDisplay, ContentType } from '@offgrid/clipboard'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'
import { currentPlatform } from '@renderer/lib/device'

export function ClipboardScreen(): React.JSX.Element {
  const [items, setItems] = useState<ClipboardItemDisplay[]>([])
  const [query, setQuery] = useState('')
  const [filterType, setFilterType] = useState<'all' | ContentType>('all')
  const [loading, setLoading] = useState(true)
  const [shortcutNoticeDismissed, setShortcutNoticeDismissed] = useState(false)

  const load = useCallback(async (): Promise<void> => {
    try {
      const result = await window.api.proInvoke?.(
        'clipboard:list',
        200,
        filterType === 'all' ? undefined : filterType
      )
      setItems(Array.isArray(result) ? (result as ClipboardItemDisplay[]) : [])
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [filterType])

  useEffect(() => {
    void load()
    const off = window.api.proOn?.('clipboard:changed', () => {
      void load()
    })
    return () => off?.()
  }, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((item) =>
      `${item.preview} ${item.textContent ?? ''} ${item.sourceApp ?? ''}`.toLowerCase().includes(q)
    )
  }, [items, query])

  const isLinux = currentPlatform() === 'linux'

  return (
    <PageShell
      title="Clipboard"
      description="Every copy, kept and searchable on this device."
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void window.api.proInvoke?.('clipboard:popup:open')}
          >
            Open quick clipboard
          </Button>
          {items.length > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                await window.api.proInvoke?.('clipboard:clear')
                await load()
              }}
            >
              <Trash className="h-4 w-4" />
              Clear all
            </Button>
          ) : null}
        </div>
      }
    >
      <div className="space-y-4">
        {isLinux && !shortcutNoticeDismissed ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-900/50 px-4 py-3 text-xs text-neutral-300">
            <span>Add Ctrl+Alt+V to your desktop shortcuts to open quick clipboard anywhere.</span>
            <Button size="sm" variant="secondary" onClick={() => setShortcutNoticeDismissed(true)}>
              Add shortcut
            </Button>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              type="text"
              placeholder="Search content or tags…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-lg border border-neutral-800 bg-neutral-900/60 py-2 pl-9 pr-3 text-sm text-neutral-100 placeholder:text-neutral-500"
            />
          </div>
          <div className="flex gap-1.5">
            {(['all', 'text', 'image', 'file', 'rtf'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs capitalize transition-colors ${
                  filterType === t
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-neutral-500">Loading clipboard history…</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-8 text-center text-sm text-neutral-500">
            Nothing copied yet
          </div>
        ) : (
          <ul className="space-y-2">
            {filtered.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 text-neutral-500">
                    {item.contentType === 'image' ? (
                      <Image className="h-4 w-4" />
                    ) : item.contentType === 'file' ? (
                      <File className="h-4 w-4" />
                    ) : (
                      <ClipboardText className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="break-words text-sm text-neutral-100">
                      {item.textContent || item.preview}
                    </p>
                    <p className="mt-1 text-xs text-neutral-500">
                      {item.sourceApp ? `${item.sourceApp} · ` : ''}
                      {new Date(item.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {item.contentType === 'image' ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        const full = (await window.api.proInvoke?.('clipboard:get', item.id)) as {
                          imageDataUrl?: string
                        } | null
                        await window.api.proInvoke?.('pro:img2img:prepare', {
                          dataUrl: full?.imageDataUrl,
                          prompt: 'Remix clipboard image',
                          strength: 0.65
                        })
                        window.dispatchEvent(
                          new CustomEvent('og:navigate', {
                            detail: {
                              view: 'memory-chat',
                              draftPrompt: 'Remix clipboard image with img2img'
                            }
                          })
                        )
                      }}
                    >
                      Remix (img2img)
                    </Button>
                  ) : null}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void window.api.proInvoke?.('clipboard:restore', item.id)}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Delete clipboard item"
                    onClick={() => void window.api.proInvoke?.('clipboard:delete', item.id)}
                  >
                    <Trash className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageShell>
  )
}
