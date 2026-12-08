import { useCallback, useEffect, useRef, useState } from 'react'
import {
  IconDownload,
  IconFolderOpen,
  IconLayoutGrid,
  IconList,
  IconLoader2,
  IconSearch,
  IconTrash,
  IconUpload
} from '@tabler/icons-react'
import { Badge } from '@offgrid/operator-ui/operator/coss/badge'
import { Button } from '@offgrid/operator-ui/operator/coss/button'
import { Card } from '@offgrid/operator-ui/operator/coss/card'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput
} from '@offgrid/operator-ui/operator/coss/input-group'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@offgrid/operator-ui/operator/coss/table'
import { Segmented } from '@offgrid/operator-ui/operator/segmented'

interface TextLoraItem {
  id: string
  name: string
  filename: string
  path: string
  sizeBytes: number
}

interface ActiveTextLora {
  path: string
  scale?: number
}

interface ImageLoraItem {
  id: string
  name: string
  filename: string
  sizeBytes: number
}

interface HfLoraEntry {
  id: string
  author: string
  downloads: number
  likes: number
  file?: string
}

type LoraKind = 'text' | 'image'
type LayoutMode = 'grid' | 'list'

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB'
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function imageLoraFilename(repoId: string, filePath: string): string {
  const safe = `${repoId}--${filePath}`.replace(/[^a-zA-Z0-9._-]+/g, '-')
  return safe.toLowerCase().endsWith('.safetensors') ? safe : `${safe}.safetensors`
}

function matchesTextLora(entryPath: string, lora: TextLoraItem): boolean {
  const raw = entryPath.trim()
  if (!raw) return false
  if (raw === lora.filename || raw === lora.path) return true
  const isAbsolute = raw.startsWith('/') || raw.startsWith('\\') || /^[a-zA-Z]:[\\/]/.test(raw)
  if (isAbsolute) return false
  const parts = raw.split(/[\\/]/)
  if (parts.includes('..')) return false
  return parts[parts.length - 1] === lora.filename
}

export function LorasPanel(): React.JSX.Element {
  const [kind, setKind] = useState<LoraKind>('text')
  const [layout, setLayout] = useState<LayoutMode>('grid')
  const [query, setQuery] = useState('')
  const [showCustomUrl, setShowCustomUrl] = useState(false)

  const [hfResults, setHfResults] = useState<HfLoraEntry[]>([])
  const [hfLoading, setHfLoading] = useState(false)
  const [hfError, setHfError] = useState<string | null>(null)
  const browseSeqRef = useRef(0)
  const saveSeqRef = useRef(0)

  const [textLorasList, setTextLorasList] = useState<TextLoraItem[]>([])
  const [activeTextLoras, setActiveTextLoras] = useState<ActiveTextLora[]>([])
  const [textUrl, setTextUrl] = useState('')
  const [textBusy, setTextBusy] = useState(false)
  const [textProgress, setTextProgress] = useState<{
    filename: string
    progress: number
    error?: string
  } | null>(null)

  const [imageLorasList, setImageLorasList] = useState<ImageLoraItem[]>([])
  const [imageUrl, setImageUrl] = useState('')
  const [imageFilename, setImageFilename] = useState('')
  const [imageBusy, setImageBusy] = useState(false)
  const [imageProgress, setImageProgress] = useState<{
    filename: string
    pct: number
    error?: string
  } | null>(null)

  const refreshInstalled = useCallback(async (): Promise<void> => {
    const api = window.api as Partial<typeof window.api>
    const [textList, llmSettings, imgList] = await Promise.all([
      api.listTextLoras?.().catch(() => []),
      api.getLlmSettings?.().catch(() => null),
      api.listLoras?.().catch(() => [])
    ])
    if (Array.isArray(textList)) setTextLorasList(textList)
    if (llmSettings && typeof llmSettings === 'object' && 'textLoras' in llmSettings) {
      const loras = (llmSettings as { textLoras?: ActiveTextLora[] }).textLoras
      if (Array.isArray(loras)) setActiveTextLoras(loras)
    }
    if (Array.isArray(imgList)) {
      const normalized = imgList
        .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
        .map((item) => {
          const rawFile = String(item.file ?? item.filename ?? '')
          const filename = rawFile.split(/[\\/]/).pop() || String(item.name ?? 'lora')
          const name = String(item.label ?? item.name ?? filename)
          return {
            id: rawFile || filename,
            name,
            filename,
            sizeBytes: Number(item.sizeBytes ?? 0)
          }
        })
      setImageLorasList(normalized)
    }
  }, [])

  const browseHuggingFace = useCallback(async (targetKind: LoraKind, q: string): Promise<void> => {
    const api = window.api as Partial<typeof window.api>
    if (!api.browseHfLoras) return
    const reqSeq = ++browseSeqRef.current
    setHfLoading(true)
    setHfError(null)
    try {
      const res = (await api.browseHfLoras({ kind: targetKind, query: q })) as {
        ok?: boolean
        items?: HfLoraEntry[]
        error?: string
      } | null
      if (reqSeq !== browseSeqRef.current) return
      setHfResults(res?.items ?? [])
      if (res && !res.ok && res.error) setHfError(res.error)
    } catch (err) {
      if (reqSeq !== browseSeqRef.current) return
      setHfError(err instanceof Error ? err.message : 'Failed to browse Hugging Face.')
    } finally {
      if (reqSeq === browseSeqRef.current) {
        setHfLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void refreshInstalled()
    const api = window.api as Partial<typeof window.api>
    const offText = api.onTextLoraProgress?.((p) => {
      if (p.done) {
        setTextProgress(p.error ? { filename: p.filename, progress: 0, error: p.error } : null)
        void refreshInstalled()
      } else {
        setTextProgress({ filename: p.filename, progress: p.progress })
      }
    })
    const offImage = api.onLoraProgress?.((p) => {
      if (p.pct >= 100) {
        setImageProgress(null)
        void refreshInstalled()
      } else {
        setImageProgress({ filename: p.filename, pct: p.pct })
      }
    })
    return () => {
      if (typeof offText === 'function') offText()
      if (typeof offImage === 'function') offImage()
    }
  }, [refreshInstalled])

  useEffect(() => {
    browseSeqRef.current += 1
    const timer = window.setTimeout(() => {
      void browseHuggingFace(kind, query)
    }, 220)
    return () => {
      browseSeqRef.current += 1
      window.clearTimeout(timer)
    }
  }, [kind, query, browseHuggingFace])

  const updateActiveTextLoras = async (next: ActiveTextLora[]): Promise<void> => {
    const saveSeq = ++saveSeqRef.current
    setActiveTextLoras(next)
    const api = window.api as Partial<typeof window.api>
    try {
      await api.setLlmSettings?.({ textLoras: next })
      if (saveSeq !== saveSeqRef.current) return
      const accepted = await api.getLlmSettings?.().catch(() => null)
      if (saveSeq !== saveSeqRef.current) return
      if (accepted && typeof accepted === 'object' && 'textLoras' in accepted) {
        const loras = (accepted as { textLoras?: ActiveTextLora[] }).textLoras
        if (Array.isArray(loras)) setActiveTextLoras(loras)
      }
    } catch (err) {
      if (saveSeq !== saveSeqRef.current) return
      setTextProgress({
        filename: 'textLoras',
        progress: 0,
        error: err instanceof Error ? err.message : 'Failed to save active LoRAs.'
      })
      await refreshInstalled()
    }
  }

  const downloadText = async (target: string): Promise<void> => {
    const trimmed = target.trim()
    if (!trimmed) return
    const api = window.api as Partial<typeof window.api>
    setTextBusy(true)
    setTextProgress(null)
    try {
      await api.downloadTextLora?.(trimmed)
      setTextUrl('')
      await refreshInstalled()
    } catch (err) {
      setTextProgress({
        filename: trimmed,
        progress: 0,
        error: err instanceof Error ? err.message : String(err)
      })
    } finally {
      setTextBusy(false)
    }
  }

  const downloadImage = async (url: string, filename: string): Promise<void> => {
    const api = window.api as Partial<typeof window.api>
    setImageBusy(true)
    setImageProgress(null)
    try {
      await api.downloadLora?.(url, filename)
      setImageUrl('')
      setImageFilename('')
      await refreshInstalled()
    } catch (err) {
      setImageProgress({
        filename,
        pct: 0,
        error: err instanceof Error ? err.message : String(err)
      })
    } finally {
      setImageBusy(false)
    }
  }

  const q = query.trim().toLowerCase()
  const filteredTextInstalled = q
    ? textLorasList.filter(
        (l) => l.name.toLowerCase().includes(q) || l.filename.toLowerCase().includes(q)
      )
    : textLorasList
  const filteredImageInstalled = q
    ? imageLorasList.filter(
        (l) => l.name.toLowerCase().includes(q) || l.filename.toLowerCase().includes(q)
      )
    : imageLorasList

  const installedCount = kind === 'text' ? textLorasList.length : imageLorasList.length
  const busy = kind === 'text' ? textBusy : imageBusy
  const activeProgress = kind === 'text' ? textProgress : imageProgress

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      {/* Filter bar matching ModelsScreen */}
      <div className="model-filter-bar flex shrink-0 flex-wrap items-center gap-2">
        <InputGroup data-focus-surface="loras-search" className="w-60 rounded-lg">
          <InputGroupAddon>
            <IconSearch className="h-3 w-3 shrink-0 text-neutral-600" aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={kind === 'text' ? 'Search GGUF LoRAs…' : 'Search image LoRAs…'}
            className="text-sm"
          />
          {hfLoading && (
            <InputGroupAddon align="inline-end">
              <IconLoader2 className="h-3 w-3 animate-spin text-neutral-600" />
            </InputGroupAddon>
          )}
        </InputGroup>

        <Segmented
          label="LoRA type"
          size="sm"
          tone="quiet"
          value={kind}
          onValueChange={(v) => setKind(v as LoraKind)}
          options={[
            { id: 'text', label: 'Text Gen (GGUF)' },
            { id: 'image', label: 'Image Gen (.safetensors)' }
          ]}
        />

        {kind === 'text' ? (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={async () => {
              const api = window.api as Partial<typeof window.api>
              const imported = await api.importTextLora?.()
              if (imported) await refreshInstalled()
            }}
          >
            <IconUpload className="h-3.5 w-3.5" />
            Import .gguf
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => void (window.api as Partial<typeof window.api>).revealLoras?.()}
          >
            <IconFolderOpen className="h-3.5 w-3.5" />
            Open folder
          </Button>
        )}

        <Button
          size="sm"
          variant={showCustomUrl ? 'secondary' : 'ghost'}
          onClick={() => setShowCustomUrl((v) => !v)}
        >
          <IconDownload className="h-3.5 w-3.5" />
          Direct URL
        </Button>

        <div className="ml-auto flex items-center gap-3">
          <span className="model-secondary-text text-[13px]">
            {installedCount} installed · {hfResults.length} on Hugging Face
          </span>
          <Segmented
            label="Layout"
            size="sm"
            tone="quiet"
            value={layout}
            onValueChange={(v) => setLayout(v as LayoutMode)}
            options={[
              { id: 'grid', label: 'Grid view', icon: <IconLayoutGrid className="h-3 w-3" /> },
              { id: 'list', label: 'List view', icon: <IconList className="h-3 w-3" /> }
            ]}
          />
        </div>
      </div>

      {showCustomUrl && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3">
          {kind === 'text' ? (
            <>
              <input
                type="text"
                placeholder="Hugging Face repo or .gguf URL (e.g. AtomicChat/Ternary-Bonsai-2.5-27B-Uncensored-LoRA-GGUF)"
                value={textUrl}
                onChange={(e) => setTextUrl(e.target.value)}
                className="min-w-0 flex-1 rounded-md border border-neutral-800 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
              />
              <Button
                size="sm"
                variant="secondary"
                disabled={textBusy || !textUrl.trim()}
                onClick={() => void downloadText(textUrl)}
              >
                <IconDownload className="h-3.5 w-3.5" />
                {textBusy ? 'Downloading…' : 'Download'}
              </Button>
            </>
          ) : (
            <>
              <input
                type="text"
                placeholder="Direct .safetensors URL…"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="min-w-0 flex-1 rounded-md border border-neutral-800 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
              />
              <input
                type="text"
                placeholder="Filename (e.g. style.safetensors)"
                value={imageFilename}
                onChange={(e) => setImageFilename(e.target.value)}
                className="w-52 rounded-md border border-neutral-800 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
              />
              <Button
                size="sm"
                variant="secondary"
                disabled={imageBusy || !imageUrl.trim()}
                onClick={() => {
                  const url = imageUrl.trim()
                  if (!url) return
                  const raw =
                    imageFilename.trim() ||
                    url.split('?')[0]?.split('/').pop() ||
                    'image-lora.safetensors'
                  const finalName = raw.toLowerCase().endsWith('.safetensors')
                    ? raw
                    : `${raw}.safetensors`
                  void downloadImage(url, finalName)
                }}
              >
                <IconDownload className="h-3.5 w-3.5" />
                {imageBusy ? 'Downloading…' : 'Download'}
              </Button>
            </>
          )}
        </div>
      )}

      {activeProgress ? (
        <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 px-3 py-2 text-xs text-neutral-300">
          {activeProgress.error ? (
            <span className="text-red-400">{activeProgress.error}</span>
          ) : (
            <span>
              Downloading {activeProgress.filename} (
              {'progress' in activeProgress ? activeProgress.progress : activeProgress.pct}%)…
            </span>
          )}
        </div>
      ) : null}

      {/* Installed LoRAs */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Installed {kind === 'text' ? 'Text LoRAs (GGUF)' : 'Image LoRAs (.safetensors)'}
          </h3>
          <Badge size="sm" variant="secondary">
            {installedCount}
          </Badge>
        </div>

        {kind === 'text' ? (
          filteredTextInstalled.length === 0 ? (
            <p className="text-xs text-neutral-500">
              No GGUF text LoRAs installed yet. Download one from the browser below or import a
              local .gguf file.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">Active</TableHead>
                  <TableHead>Adapter</TableHead>
                  <TableHead className="w-40">Scale</TableHead>
                  <TableHead className="w-24 text-right">Size</TableHead>
                  <TableHead className="w-24 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTextInstalled.map((lora) => {
                  const activeEntry = activeTextLoras.find((a) => matchesTextLora(a.path, lora))
                  const isActive = Boolean(activeEntry)
                  const scale = activeEntry?.scale ?? 1
                  return (
                    <TableRow key={lora.filename}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={isActive}
                          aria-label={`Activate ${lora.name}`}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [
                                  ...activeTextLoras.filter((a) => !matchesTextLora(a.path, lora)),
                                  { path: lora.filename, scale: 1 }
                                ]
                              : activeTextLoras.filter((a) => !matchesTextLora(a.path, lora))
                            void updateActiveTextLoras(next)
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-neutral-100">{lora.name}</div>
                        <div className="font-mono text-[11px] text-neutral-500">
                          {lora.filename}
                        </div>
                      </TableCell>
                      <TableCell>
                        {isActive ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="range"
                              min={0.1}
                              max={2}
                              step={0.1}
                              value={scale}
                              onChange={(e) => {
                                const val = Number(e.target.value)
                                const next = activeTextLoras.map((a) =>
                                  matchesTextLora(a.path, lora) ? { ...a, scale: val } : a
                                )
                                void updateActiveTextLoras(next)
                              }}
                            />
                            <span className="w-7 text-right font-mono text-xs text-neutral-300">
                              {scale.toFixed(1)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-neutral-600">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-neutral-400">
                        {formatBytes(lora.sizeBytes)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={async () => {
                            const api = window.api as Partial<typeof window.api>
                            await api.deleteTextLora?.(lora.filename)
                            await refreshInstalled()
                          }}
                        >
                          <IconTrash className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )
        ) : filteredImageInstalled.length === 0 ? (
          <p className="text-xs text-neutral-500">
            No image LoRAs installed yet. Download one from the browser below or drop
            .safetensors files into the LoRAs folder.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Adapter</TableHead>
                <TableHead>Filename</TableHead>
                <TableHead className="w-24 text-right">Size</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredImageInstalled.map((lora) => (
                <TableRow key={lora.filename}>
                  <TableCell className="font-medium text-neutral-100">{lora.name}</TableCell>
                  <TableCell className="font-mono text-[11px] text-neutral-400">
                    {lora.filename}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-neutral-400">
                    {formatBytes(lora.sizeBytes)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Hugging Face LoRA Browser matching ModelsScreen Grid / List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Browse Hugging Face ({kind === 'text' ? 'GGUF Text LoRAs' : 'Image LoRAs'})
          </h3>
          {hfError ? <span className="text-xs text-red-400">{hfError}</span> : null}
        </div>

        {layout === 'grid' ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {hfResults.map((item) => {
              const title =
                item.author && item.id.startsWith(`${item.author}/`)
                  ? item.id.slice(item.author.length + 1)
                  : item.id
              return (
                <Card
                  key={item.id}
                  className="flex flex-col justify-between gap-3 border-neutral-800/80 bg-neutral-900/40 p-3.5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-neutral-100">{title}</div>
                        <div className="truncate font-mono text-[11px] text-neutral-500">
                          {item.id}
                        </div>
                      </div>
                      <Badge size="sm" variant="secondary">
                        {kind === 'text' ? 'GGUF' : '.safetensors'}
                      </Badge>
                    </div>
                    {item.file ? (
                      <div className="truncate font-mono text-[11px] text-neutral-400">
                        {item.file}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-neutral-800/70 pt-2.5 text-xs text-neutral-400">
                    <span>
                      {item.downloads.toLocaleString()} ↓ · {item.likes} ♥
                    </span>
                    <Button
                      size="xs"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => {
                        if (kind === 'text') {
                          void downloadText(item.id)
                        } else if (item.file) {
                          const url = `https://huggingface.co/${item.id}/resolve/main/${item.file
                            .split('/')
                            .map((seg) => encodeURIComponent(seg))
                            .join('/')}`
                          const base = imageLoraFilename(item.id, item.file)
                          void downloadImage(url, base)
                        }
                      }}
                    >
                      <IconDownload className="h-3.5 w-3.5" />
                      Download
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Repository</TableHead>
                <TableHead>File</TableHead>
                <TableHead className="w-28 text-right">Downloads</TableHead>
                <TableHead className="w-28 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hfResults.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="font-medium text-neutral-100">{item.id}</div>
                    <div className="text-[11px] text-neutral-500">{item.likes} likes</div>
                  </TableCell>
                  <TableCell className="max-w-xs truncate font-mono text-[11px] text-neutral-400">
                    {item.file ?? 'Auto-select GGUF'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-neutral-400">
                    {item.downloads.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="xs"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => {
                        if (kind === 'text') {
                          void downloadText(item.id)
                        } else if (item.file) {
                          const url = `https://huggingface.co/${item.id}/resolve/main/${item.file
                            .split('/')
                            .map((seg) => encodeURIComponent(seg))
                            .join('/')}`
                          const base = imageLoraFilename(item.id, item.file)
                          void downloadImage(url, base)
                        }
                      }}
                    >
                      <IconDownload className="h-3.5 w-3.5" />
                      Download
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}
