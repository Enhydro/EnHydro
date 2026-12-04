import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ClipboardText, File, Image, MagnifyingGlass } from '@phosphor-icons/react'
import type { ClipboardItemDisplay } from '@offgrid/clipboard'

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (diffSec < 60) return `${diffSec}s ago`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  return `${Math.floor(diffHr / 24)}d ago`
}

export function ClipboardPopup(): React.JSX.Element {
  const [items, setItems] = useState<ClipboardItemDisplay[]>([])
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const load = useCallback(async (): Promise<void> => {
    try {
      const result = await window.api.proInvoke?.('clipboard:list', 100)
      setItems(Array.isArray(result) ? (result as ClipboardItemDisplay[]) : [])
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    inputRef.current?.focus()
    const off = window.api.proOn?.('clipboard:changed', () => {
      void load()
    })
    return () => off?.()
  }, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((item) => {
      const hay = `${item.preview} ${item.textContent ?? ''} ${item.sourceApp ?? ''}`.toLowerCase()
      return hay.includes(q)
    })
  }, [items, query])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query, filtered.length])

  const closePopup = useCallback((): void => {
    void window.api.proInvoke?.('clipboard:popup:close').catch(() => {})
    window.close()
  }, [])

  const pasteSelected = useCallback(
    async (item: ClipboardItemDisplay | undefined): Promise<void> => {
      if (!item) return
      try {
        await window.api.proInvoke?.('clipboard:paste', item.id)
      } catch {
        await window.api.proInvoke?.('clipboard:restore', item.id).catch(() => {})
      }
      closePopup()
    },
    [closePopup]
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closePopup()
      } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        setSelectedIndex((idx) =>
          filtered.length > 0 ? Math.min(filtered.length - 1, idx + 1) : 0
        )
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setSelectedIndex((idx) => Math.max(0, idx - 1))
      } else if (event.key === 'Enter') {
        event.preventDefault()
        void pasteSelected(filtered[selectedIndex])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [closePopup, filtered, pasteSelected, selectedIndex])

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-neutral-950 text-neutral-100 select-none">
      <div className="flex items-center gap-2 border-b border-neutral-800 px-3 py-2.5">
        <MagnifyingGlass className="h-4 w-4 shrink-0 text-neutral-500" />
        <input
          ref={inputRef}
          type="text"
          aria-label="Search clipboard history"
          placeholder="Search clipboard history…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full bg-transparent text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none"
        />
      </div>

      <div className="flex-1 overflow-y-auto p-1.5">
        {loading ? (
          <div className="flex h-full items-center justify-center text-xs text-neutral-500">
            Loading…
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-neutral-500">
            Nothing copied yet
          </div>
        ) : (
          <ul role="listbox" aria-label="Clipboard items" className="space-y-1">
            {filtered.map((item, idx) => {
              const active = idx === selectedIndex
              return (
                <li key={item.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => void pasteSelected(item)}
                    className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'bg-emerald-500/15 text-neutral-100 ring-1 ring-emerald-500/40'
                        : 'text-neutral-300 hover:bg-neutral-900'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0 text-neutral-500">
                      {item.contentType === 'image' ? (
                        <Image className="h-3.5 w-3.5" />
                      ) : item.contentType === 'file' ? (
                        <File className="h-3.5 w-3.5" />
                      ) : (
                        <ClipboardText className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        {item.preview || item.textContent || '(empty)'}
                      </span>
                      <span className="mt-0.5 flex items-center gap-2 text-[11px] text-neutral-500">
                        {item.sourceApp ? <span>{item.sourceApp}</span> : null}
                        <span>{formatRelativeTime(item.timestamp)}</span>
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="border-t border-neutral-800 px-3 py-1.5 text-[11px] text-neutral-500">
        ↑↓ navigate · ↵ paste · esc close
      </div>
    </div>
  )
}
