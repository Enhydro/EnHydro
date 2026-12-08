import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ClipboardText,
  Copy,
  File,
  Image,
  MagicWand,
  MagnifyingGlass,
  ShieldCheck,
  Trash,
  X
} from '@phosphor-icons/react'
import type { ClipboardItemDisplay, ContentType } from '@offgrid/clipboard'
import { Switch } from '@offgrid/operator-ui/operator/animate/switch'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'
import { currentPlatform } from '@renderer/lib/device'

interface TransformOptionDto {
  id: string
  label: string
  usesLlm: boolean
}

interface RedactFindingDto {
  kind: string
  count: number
}

interface ItemActionPreview {
  mode: 'redact' | 'transform'
  loading?: boolean
  error?: string
  contentType?: 'text' | 'image'
  redacted?: string
  totalRedactions?: number
  boxesRedacted?: number
  imageDataUrl?: string
  findings?: RedactFindingDto[]
  kind?: string
  transforms?: TransformOptionDto[]
  selectedTransformLabel?: string
  output?: string
  copied?: boolean
}

export function ClipboardScreen(): React.JSX.Element {
  const [items, setItems] = useState<ClipboardItemDisplay[]>([])
  const [query, setQuery] = useState('')
  const [filterType, setFilterType] = useState<'all' | ContentType>('all')
  const [loading, setLoading] = useState(true)
  const [monitoring, setMonitoring] = useState(true)
  const [shortcutNoticeDismissed, setShortcutNoticeDismissed] = useState(false)
  const [previews, setPreviews] = useState<Record<string, ItemActionPreview>>({})

  const handleRedactItem = async (item: ClipboardItemDisplay): Promise<void> => {
    setPreviews((prev) => ({
      ...prev,
      [item.id]: { mode: 'redact', loading: true }
    }))
    try {
      const res = (await window.api.proInvoke?.('clipboard:redact', {
        id: item.id,
        writeToClipboard: item.contentType === 'image'
      })) as {
        ok?: boolean
        error?: string
        contentType?: 'text' | 'image'
        redacted?: string
        totalRedactions?: number
        boxesRedacted?: number
        imageDataUrl?: string
        findings?: RedactFindingDto[]
      } | null
      if (!res?.ok) {
        setPreviews((prev) => ({
          ...prev,
          [item.id]: { mode: 'redact', error: res?.error ?? 'Redaction failed.' }
        }))
        return
      }
      setPreviews((prev) => ({
        ...prev,
        [item.id]: {
          mode: 'redact',
          contentType: res.contentType,
          redacted: res.redacted,
          totalRedactions: res.totalRedactions,
          boxesRedacted: res.boxesRedacted,
          imageDataUrl: res.imageDataUrl,
          findings: res.findings ?? [],
          copied: res.contentType === 'image' && (res.boxesRedacted ?? 0) > 0
        }
      }))
    } catch (err) {
      setPreviews((prev) => ({
        ...prev,
        [item.id]: {
          mode: 'redact',
          error: err instanceof Error ? err.message : 'Redaction failed.'
        }
      }))
    }
  }

  const handleOpenTransforms = async (item: ClipboardItemDisplay): Promise<void> => {
    const text = item.textContent ?? ''
    setPreviews((prev) => ({
      ...prev,
      [item.id]: { mode: 'transform', loading: true }
    }))
    try {
      const res = (await window.api.proInvoke?.('clipboard:classify', text)) as {
        kind: string
        transforms: TransformOptionDto[]
      } | null
      setPreviews((prev) => ({
        ...prev,
        [item.id]: {
          mode: 'transform',
          kind: res?.kind ?? 'prose',
          transforms: res?.transforms ?? []
        }
      }))
    } catch (err) {
      setPreviews((prev) => ({
        ...prev,
        [item.id]: {
          mode: 'transform',
          error: err instanceof Error ? err.message : 'Classification failed.'
        }
      }))
    }
  }

  const handleRunTransform = async (
    item: ClipboardItemDisplay,
    option: TransformOptionDto
  ): Promise<void> => {
    setPreviews((prev) => ({
      ...prev,
      [item.id]: {
        ...prev[item.id],
        mode: 'transform',
        loading: true,
        selectedTransformLabel: option.label,
        error: undefined
      }
    }))
    try {
      const res = (await window.api.proInvoke?.('clipboard:transform', {
        id: item.id,
        transformId: option.id
      })) as { ok?: boolean; output?: string; kind?: string; error?: string } | null
      setPreviews((prev) => ({
        ...prev,
        [item.id]: {
          ...prev[item.id],
          mode: 'transform',
          loading: false,
          selectedTransformLabel: option.label,
          output: res?.ok ? res.output : undefined,
          error: res?.ok ? undefined : res?.error ?? 'Transform failed.'
        }
      }))
    } catch (err) {
      setPreviews((prev) => ({
        ...prev,
        [item.id]: {
          ...prev[item.id],
          mode: 'transform',
          loading: false,
          error: err instanceof Error ? err.message : 'Transform failed.'
        }
      }))
    }
  }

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
    void window.api.proInvoke
      ?.('clipboard:monitoring:get')
      .then((res) => {
        if (res && typeof res === 'object' && 'enabled' in res) {
          setMonitoring(Boolean((res as { enabled: unknown }).enabled))
        }
      })
      .catch(() => null)
    const offChanged = window.api.proOn?.('clipboard:changed', () => {
      void load()
    })
    const offMonitoring = window.api.proOn?.('clipboard:monitoring-changed', (next: unknown) => {
      if (next && typeof next === 'object' && 'enabled' in next) {
        setMonitoring(Boolean((next as { enabled: unknown }).enabled))
      }
    })
    return () => {
      offChanged?.()
      offMonitoring?.()
    }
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
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-neutral-300">
            <span>Monitor</span>
            <Switch
              aria-label="Monitor clipboard"
              checked={monitoring}
              onCheckedChange={async (checked) => {
                try {
                  const res = (await window.api.proInvoke?.(
                    'clipboard:monitoring:set',
                    checked
                  )) as { enabled?: boolean } | null
                  if (res && typeof res.enabled === 'boolean') {
                    setMonitoring(res.enabled)
                  }
                } catch {
                  // Keep current monitoring state when saving fails.
                }
              }}
            />
          </label>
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
            {filtered.map((item) => {
              const preview = previews[item.id]
              const isTextLike = item.contentType === 'text' || item.contentType === 'rtf'
              return (
                <li
                  key={item.id}
                  className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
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
                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                      {isTextLike || item.contentType === 'image' ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleRedactItem(item)}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Redact PII/Keys
                        </Button>
                      ) : null}
                      {isTextLike && item.textContent ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleOpenTransforms(item)}
                        >
                          <MagicWand className="h-3.5 w-3.5" />
                          Smart Transform
                        </Button>
                      ) : null}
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
                  </div>

                  {preview ? (
                    <div className="rounded-lg border border-neutral-800 bg-neutral-950/70 p-3 text-xs">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="font-medium text-neutral-300">
                          {preview.mode === 'redact'
                            ? 'Privacy Guard'
                            : `Smart Transform${preview.kind ? ` · ${preview.kind}` : ''}`}
                        </span>
                        <button
                          type="button"
                          aria-label="Dismiss preview"
                          className="text-neutral-500 hover:text-neutral-200"
                          onClick={() =>
                            setPreviews((prev) => {
                              const next = { ...prev }
                              delete next[item.id]
                              return next
                            })
                          }
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {preview.loading ? (
                        <p className="text-neutral-400">
                          {preview.mode === 'redact'
                            ? 'Scanning for secrets and PII…'
                            : 'Running transform…'}
                        </p>
                      ) : preview.error ? (
                        <p className="text-red-400">{preview.error}</p>
                      ) : preview.mode === 'redact' ? (
                        <div className="space-y-2">
                          <p className="text-neutral-400">
                            {preview.findings && preview.findings.length > 0
                              ? `Redacted: ${preview.findings.map((f) => `${f.count} ${f.kind}`).join(', ')}`
                              : 'No secrets or PII detected.'}
                            {preview.copied ? ' · Redacted image copied to clipboard.' : ''}
                          </p>
                          {preview.contentType === 'image' && preview.imageDataUrl ? (
                            <img
                              src={preview.imageDataUrl}
                              alt="Redacted clipboard preview"
                              className="max-h-56 rounded border border-neutral-800 object-contain"
                            />
                          ) : null}
                          {preview.contentType === 'text' && preview.redacted !== undefined ? (
                            <>
                              <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded border border-neutral-800 bg-neutral-900/60 p-2 font-mono text-xs text-neutral-200">
                                {preview.redacted}
                              </pre>
                              <div className="flex justify-end">
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={async () => {
                                    await window.api.proInvoke?.('clipboard:redact', {
                                      text: preview.redacted,
                                      writeToClipboard: true
                                    })
                                    setPreviews((prev) => ({
                                      ...prev,
                                      [item.id]: { ...prev[item.id], mode: 'redact', copied: true }
                                    }))
                                  }}
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                  {preview.copied ? 'Copied Redacted' : 'Copy Redacted'}
                                </Button>
                              </div>
                            </>
                          ) : null}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {preview.transforms && preview.transforms.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {preview.transforms.map((opt) => (
                                <Button
                                  key={opt.id}
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => void handleRunTransform(item, opt)}
                                >
                                  {opt.label}
                                  {opt.usesLlm ? ' (AI)' : ''}
                                </Button>
                              ))}
                            </div>
                          ) : null}
                          {preview.output !== undefined ? (
                            <>
                              <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded border border-neutral-800 bg-neutral-900/60 p-2 font-mono text-xs text-neutral-200">
                                {preview.output}
                              </pre>
                              <div className="flex justify-end">
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={async () => {
                                    if (preview.output) {
                                      await window.api.proInvoke?.(
                                        'pro:clipboard:write-text',
                                        preview.output
                                      )
                                      setPreviews((prev) => ({
                                        ...prev,
                                        [item.id]: {
                                          ...prev[item.id],
                                          mode: 'transform',
                                          copied: true
                                        }
                                      }))
                                    }
                                  }}
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                  {preview.copied ? 'Copied' : 'Copy Result'}
                                </Button>
                              </div>
                            </>
                          ) : null}
                        </div>
                      )}
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </PageShell>
  )
}
