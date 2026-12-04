import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useState } from 'react'
import {
  Brain,
  Code,
  Cpu,
  FolderOpen,
  GitBranch,
  MagnifyingGlass,
  NotePencil,
  Sparkle,
  Wrench
} from '@phosphor-icons/react'
import { Button } from '@renderer/components/ui/button'

export type StudioTab = 'coding' | 'canvas' | 'research' | 'inference' | 'preferences'

export function ProStudioPanel({
  activeTab,
  onTabChange
}: {
  activeTab: StudioTab
  onTabChange: (tab: StudioTab) => void
}): React.JSX.Element {
  // Coding Mode state
  const [workspace, setWorkspace] = useState('')
  const [repoMap, setRepoMap] = useState('')
  const [repoRules, setRepoRules] = useState('')
  const [gitSummary, setGitSummary] = useState('')
  const [mermaidGraph, setMermaidGraph] = useState('')
  const [errorLog, setErrorLog] = useState('')
  const [parsedErrors, setParsedErrors] = useState<
    Array<{ file: string; line: number; message: string }>
  >([])

  // Split Canvas state
  const [canvasDoc, setCanvasDoc] = useState(
    '# Draft Canvas\n\nSelect any section to shorten, polish, or refactor locally.'
  )
  const [canvasHistory, setCanvasHistory] = useState<string[]>([])
  const [canvasSelection, setCanvasSelection] = useState('')

  // Deep Research + Extractor + Audio Overview state
  const [researchQuery, setResearchQuery] = useState('')
  const [researchOut, setResearchOut] = useState<{
    report: string
    followUps: string[]
  } | null>(null)
  const [extractText, setExtractText] = useState('')
  const [extractFormat, setExtractFormat] = useState<'json' | 'csv'>('json')
  const [extractOut, setExtractOut] = useState('')
  const [audioScript, setAudioScript] = useState('')

  // Inference & Local Model Power state
  const [vramModelGB, setVramModelGB] = useState('8')
  const [vramCtx, setVramCtx] = useState('16384')
  const [vramResult, setVramResult] = useState<Record<string, unknown> | null>(null)
  const [brokenJson, setBrokenJson] = useState("{tool: 'search', args: {query: 'meeting notes',},}")
  const [repairedJson, setRepairedJson] = useState('')

  // Watched folders and learned preferences
  const [watchedFolders, setWatchedFolders] = useState<
    Array<{ folder: string; indexedFiles: number }>
  >([])
  const [traits, setTraits] = useState<
    Array<{ id: string; label: string; value: string; pinned: boolean }>
  >([])
  const [newTraitLabel, setNewTraitLabel] = useState('')
  const [newTraitValue, setNewTraitValue] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  const fetchMeta = useCallback(
    (): Promise<unknown[]> =>
      Promise.all([
        window.api.proInvoke?.('pro:coding:workspace:get').catch(() => null),
        window.api.proInvoke?.('pro:watcher:folders:list').catch(() => []),
        window.api.proInvoke?.('pro:personality:get').catch(() => null)
      ]),
    []
  )

  const applyMeta = useCallback(([ws, wf, pers]: unknown[]): void => {
    if (ws && typeof ws === 'object' && 'root' in ws)
      setWorkspace(String((ws as { root: string }).root))
    if (Array.isArray(wf)) setWatchedFolders(wf as typeof watchedFolders)
    if (pers && typeof pers === 'object' && 'traits' in pers) {
      setTraits((pers as { traits: typeof traits }).traits)
    }
  }, [])

  const loadMeta = useCallback(
    async (): Promise<void> => applyMeta(await fetchMeta()),
    [fetchMeta, applyMeta]
  )

  useEffect(() => {
    void fetchMeta().then(applyMeta)
  }, [fetchMeta, applyMeta])

  return (
    <section className="mt-4 rounded-xl border border-neutral-800 bg-neutral-900/40 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['coding', 'Coding Mode', Code],
              ['canvas', 'Split Canvas', NotePencil],
              ['research', 'Deep Research & Audio', Brain],
              ['inference', 'Local Model & VRAM', Cpu],
              ['preferences', 'Watched Folders & Learned Preferences', Sparkle]
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                activeTab === id
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-neutral-800 bg-neutral-950/60 text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {notice ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
        >
          {notice}
        </div>
      ) : null}

      {activeTab === 'coding' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-neutral-300">
              Bound workspace:{' '}
              <span className="font-mono text-emerald-300">{workspace || 'None selected'}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const chosen = await availableDesktopApi().pickLocalFolder?.({
                    title: 'Bind Coding Workspace'
                  })
                  if (typeof chosen === 'string' && chosen) {
                    await window.api.proInvoke?.('pro:coding:workspace:set', chosen)
                    setWorkspace(chosen)
                    setNotice(`Bound workspace: ${chosen}`)
                  }
                }}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                Bind folder
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const [map, rules] = await Promise.all([
                    window.api.proInvoke?.('pro:coding:repo-map', 80),
                    window.api.proInvoke?.('pro:coding:repo-rules')
                  ])
                  setGitSummary('')
                  setMermaidGraph('')
                  if (map && typeof map === 'object' && 'mapText' in map) {
                    setRepoMap(String((map as { mapText: string }).mapText))
                  }
                  if (rules && typeof rules === 'object' && 'combined' in rules) {
                    setRepoRules(String((rules as { combined: string }).combined))
                  }
                }}
              >
                Build Repo Map & Rules
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const res = (await window.api.proInvoke?.('pro:coding:git-review')) as {
                    ok?: boolean
                    draftCommit?: string
                    diffStat?: string
                    error?: string
                  } | null
                  setGitSummary(
                    res?.ok
                      ? `Draft commit: ${res.draftCommit}\n\n${res.diffStat || 'No diff.'}`
                      : res?.error || 'Git review unavailable.'
                  )
                }}
              >
                <GitBranch className="h-3.5 w-3.5" />
                Git Diff Review
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const res = (await window.api.proInvoke?.('pro:coding:diagram')) as {
                    mermaid?: string
                  } | null
                  setMermaidGraph(res?.mermaid ?? '')
                }}
              >
                Architecture Diagram
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs text-neutral-400">
                Stack-trace / compiler error parser
              </label>
              <textarea
                rows={3}
                placeholder="Paste TS/Vitest/Node error log to locate file:line…"
                value={errorLog}
                onChange={(e) => setErrorLog(e.target.value)}
                className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2 font-mono text-xs text-neutral-100"
              />
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const res = (await window.api.proInvoke?.(
                    'pro:coding:parse-errors',
                    errorLog
                  )) as {
                    errors?: typeof parsedErrors
                  } | null
                  setParsedErrors(res?.errors ?? [])
                }}
              >
                <Wrench className="h-3.5 w-3.5" />
                Parse errors
              </Button>
              {parsedErrors.length > 0 ? (
                <ul className="space-y-1 text-xs text-amber-300">
                  {parsedErrors.map((err, i) => (
                    <li key={i} className="font-mono">
                      {err.file}:{err.line} — {err.message}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-neutral-400">
                Output (Repo Map / Git Review / Mermaid)
              </label>
              <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 font-mono text-[11px] text-neutral-300">
                {gitSummary ||
                  mermaidGraph ||
                  [repoMap, repoRules].filter(Boolean).join('\n\n') ||
                  'Bind a workspace and run Repo Map, Git Diff Review, or Architecture Diagram.'}
              </pre>
            </div>
          </div>
        </div>
      ) : activeTab === 'canvas' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-neutral-400">
              Split Canvas · {canvasHistory.length} saved versions
            </span>
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setCanvasHistory((h) => [canvasDoc, ...h].slice(0, 10))
                  const target = canvasSelection || canvasDoc
                  const shortened = target
                    .split(/\s+/)
                    .slice(0, Math.max(8, Math.floor(target.split(/\s+/).length * 0.6)))
                    .join(' ')
                  setCanvasDoc(
                    canvasSelection ? canvasDoc.replace(canvasSelection, shortened) : shortened
                  )
                }}
              >
                Shorten selection
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={canvasHistory.length === 0}
                onClick={() => {
                  const prev = canvasHistory[0]
                  if (prev !== undefined) {
                    setCanvasDoc(prev)
                    setCanvasHistory((h) => h.slice(1))
                  }
                }}
              >
                Revert version
              </Button>
              <Button
                size="sm"
                onClick={async () => {
                  await window.api.proInvoke?.('pro:export:content', {
                    filename: `canvas-${Date.now()}.md`,
                    content: canvasDoc,
                    toNotes: true
                  })
                  setNotice('Saved canvas snapshot to Notes.')
                }}
              >
                Save to Notes
              </Button>
            </div>
          </div>
          <textarea
            rows={8}
            value={canvasDoc}
            onChange={(e) => setCanvasDoc(e.target.value)}
            onSelect={(e) => {
              const el = e.currentTarget
              setCanvasSelection(el.value.slice(el.selectionStart, el.selectionEnd))
            }}
            className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-3 font-mono text-xs text-neutral-100"
          />
        </div>
      ) : activeTab === 'research' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-neutral-200">
              Local Deep Research (Memory + Docs + Meetings)
            </div>
            <form
              className="flex gap-2"
              onSubmit={async (e) => {
                e.preventDefault()
                const res = (await window.api.proInvoke?.('pro:research:run', researchQuery)) as {
                  report: string
                  followUps: string[]
                } | null
                if (res) setResearchOut(res)
              }}
            >
              <input
                type="text"
                placeholder="Ask a multi-source local research question…"
                value={researchQuery}
                onChange={(e) => setResearchQuery(e.target.value)}
                className="flex-1 rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100"
              />
              <Button type="submit" size="sm">
                <MagnifyingGlass className="h-3.5 w-3.5" />
                Research
              </Button>
            </form>
            {researchOut ? (
              <div className="space-y-2 rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-xs text-neutral-200">
                <pre className="whitespace-pre-wrap font-sans">{researchOut.report}</pre>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {researchOut.followUps.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setResearchQuery(chip)}
                      className="rounded-full border border-neutral-700 bg-neutral-900 px-2.5 py-0.5 text-[11px] text-emerald-300 hover:border-emerald-500/40"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-medium text-neutral-200">
              Structured Extractor & Audio Overview
            </div>
            <textarea
              rows={3}
              placeholder="Paste text, OCR, or meeting notes to extract JSON/CSV or generate a 2-speaker Audio Overview…"
              value={extractText}
              onChange={(e) => setExtractText(e.target.value)}
              className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2 text-xs text-neutral-100"
            />
            <div className="flex flex-wrap gap-2">
              <select
                value={extractFormat}
                onChange={(e) => setExtractFormat(e.target.value as 'json' | 'csv')}
                className="rounded-md border border-neutral-700 bg-neutral-950 px-2 py-1 text-xs text-neutral-200"
              >
                <option value="json">JSON</option>
                <option value="csv">CSV</option>
              </select>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const res = (await window.api.proInvoke?.('pro:extract:structured', {
                    text: extractText,
                    format: extractFormat
                  })) as { output?: string } | null
                  setExtractOut(res?.output ?? '')
                }}
              >
                Extract {extractFormat.toUpperCase()}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const res = (await window.api.proInvoke?.('pro:audio-overview:generate', {
                    title: 'Local Audio Overview',
                    sourceText: extractText || researchOut?.report || ''
                  })) as { fullScript?: string } | null
                  setAudioScript(res?.fullScript ?? '')
                }}
              >
                Audio Overview Script
              </Button>
            </div>
            {extractOut || audioScript ? (
              <pre className="max-h-36 overflow-auto whitespace-pre-wrap rounded-lg border border-neutral-800 bg-neutral-950 p-2 font-mono text-[11px] text-neutral-300">
                {extractOut || audioScript}
              </pre>
            ) : null}
          </div>
        </div>
      ) : activeTab === 'inference' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-neutral-200">
              Pre-Flight Dual-GPU VRAM Fit Estimator
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                value={vramModelGB}
                onChange={(e) => setVramModelGB(e.target.value)}
                placeholder="Model GB"
                className="w-24 rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100"
              />
              <input
                type="number"
                value={vramCtx}
                onChange={(e) => setVramCtx(e.target.value)}
                placeholder="ctx-size"
                className="w-28 rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100"
              />
              <Button
                size="sm"
                onClick={async () => {
                  const gpu = (await availableDesktopApi()
                    .gpuInfo?.()
                    .catch(() => null)) as {
                    gpus?: Array<{ name: string; memoryMB: number }>
                  } | null
                  const res = (await window.api.proInvoke?.('pro:runtime:vram-estimate', {
                    modelSizeGB: Number(vramModelGB),
                    ctxSize: Number(vramCtx),
                    gpus: gpu?.gpus
                  })) as Record<string, unknown> | null
                  setVramResult(res)
                }}
              >
                Estimate Fit
              </Button>
            </div>
            {vramResult ? (
              <pre className="rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 font-mono text-[11px] text-emerald-300">
                {JSON.stringify(vramResult, null, 2)}
              </pre>
            ) : null}
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-medium text-neutral-200">
              Tool-Call JSON Repair (4B–14B Resilience)
            </div>
            <textarea
              rows={2}
              value={brokenJson}
              onChange={(e) => setBrokenJson(e.target.value)}
              className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2 font-mono text-xs text-neutral-100"
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                const res = (await window.api.proInvoke?.('pro:tools:repair-json', brokenJson)) as {
                  fixedText?: string
                  ok?: boolean
                } | null
                setRepairedJson(res?.ok ? (res.fixedText ?? '') : 'Repair failed')
              }}
            >
              Repair JSON
            </Button>
            {repairedJson ? (
              <pre className="rounded-lg border border-neutral-800 bg-neutral-950 p-2 font-mono text-[11px] text-emerald-300">
                {repairedJson}
              </pre>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-neutral-200">
                  Local Knowledge Watcher ({watchedFolders.length} folders)
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    const dir = await availableDesktopApi().pickLocalFolder?.({
                      title: 'Watch folder for local context'
                    })
                    if (typeof dir === 'string' && dir) {
                      await window.api.proInvoke?.('pro:watcher:folders:add', dir)
                      await loadMeta()
                    }
                  }}
                >
                  Add folder
                </Button>
              </div>
              {watchedFolders.map((wf) => (
                <div
                  key={wf.folder}
                  className="flex items-center justify-between rounded-lg border border-neutral-800 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-300"
                >
                  <span className="truncate">
                    {wf.folder} ({wf.indexedFiles} docs)
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      await window.api.proInvoke?.('pro:watcher:folders:remove', wf.folder)
                      await loadMeta()
                    }}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-neutral-200">
                Adaptive Learned Personality Traits ({traits.length})
              </div>
              <form
                className="flex gap-1.5"
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (!newTraitLabel.trim() || !newTraitValue.trim()) return
                  await window.api.proInvoke?.('pro:personality:add-trait', {
                    label: newTraitLabel.trim(),
                    value: newTraitValue.trim(),
                    pinned: true
                  })
                  setNewTraitLabel('')
                  setNewTraitValue('')
                  await loadMeta()
                }}
              >
                <input
                  type="text"
                  placeholder="Trait (e.g. Style)"
                  value={newTraitLabel}
                  onChange={(e) => setNewTraitLabel(e.target.value)}
                  className="w-28 rounded-md border border-neutral-700 bg-neutral-950 px-2 py-1 text-xs text-neutral-100"
                />
                <input
                  type="text"
                  placeholder="Value (e.g. Concise diffs)"
                  value={newTraitValue}
                  onChange={(e) => setNewTraitValue(e.target.value)}
                  className="flex-1 rounded-md border border-neutral-700 bg-neutral-950 px-2 py-1 text-xs text-neutral-100"
                />
                <Button type="submit" size="sm">
                  Pin
                </Button>
              </form>
              {traits.length > 0 ? (
                <ul className="space-y-1">
                  {traits.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between rounded-md border border-neutral-800 bg-neutral-950 px-2.5 py-1 text-xs text-neutral-300"
                    >
                      <span>
                        <strong>{t.label}:</strong> {t.value}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await window.api.proInvoke?.('pro:personality:remove', t.id)
                          await loadMeta()
                        }}
                      >
                        Remove
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
