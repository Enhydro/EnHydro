import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Brain,
  Code,
  Copy,
  Eye,
  FloppyDisk,
  FolderOpen,
  GitBranch,
  MagnifyingGlass,
  NotePencil,
  Play,
  Sparkle
} from '@phosphor-icons/react'
import { Button } from '@renderer/components/ui/button'

export type StudioTab = 'coding' | 'canvas' | 'research'
type EditorViewMode = 'edit' | 'split' | 'preview'
type HumanizerVariant = 'Q4_K_M' | 'IQ3_XXS-QAT' | 'IQ2_XS-QAT'

interface HumanizerStatusDto {
  downloaded: boolean
  downloading: boolean
  activeVariant: HumanizerVariant
  bytesDownloaded: number
  totalBytes: number
  progress: number
  error: string | null
}

function renderMarkdownBlocks(markdown: string): React.JSX.Element[] {
  const lines = markdown.split(/\r?\n/)
  const nodes: React.JSX.Element[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]!
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = []
      i += 1
      while (i < lines.length && !lines[i]!.trim().startsWith('```')) {
        codeLines.push(lines[i]!)
        i += 1
      }
      nodes.push(
        <pre
          key={`code-${i}`}
          className="my-2 overflow-auto rounded-lg border border-neutral-800 bg-neutral-900/80 p-2.5 font-mono text-xs text-emerald-200"
        >
          {codeLines.join('\n')}
        </pre>
      )
      i += 1
      continue
    }
    if (/^###\s+/.test(line)) {
      nodes.push(
        <h3 key={`h3-${i}`} className="mt-3 mb-1 text-sm font-semibold text-neutral-100">
          {line.replace(/^###\s+/, '')}
        </h3>
      )
    } else if (/^##\s+/.test(line)) {
      nodes.push(
        <h2 key={`h2-${i}`} className="mt-3.5 mb-1.5 text-base font-semibold text-neutral-50">
          {line.replace(/^##\s+/, '')}
        </h2>
      )
    } else if (/^#\s+/.test(line)) {
      nodes.push(
        <h1 key={`h1-${i}`} className="mt-2 mb-2 text-lg font-bold text-white">
          {line.replace(/^#\s+/, '')}
        </h1>
      )
    } else if (/^>\s?/.test(line)) {
      nodes.push(
        <blockquote
          key={`bq-${i}`}
          className="my-1.5 border-l-2 border-emerald-500/50 pl-3 text-xs italic text-neutral-300"
        >
          {line.replace(/^>\s?/, '')}
        </blockquote>
      )
    } else if (/^-\s+\[( |x|X)\]\s+/.test(line)) {
      const checked = /^-\s+\[(x|X)\]/.test(line)
      nodes.push(
        <div key={`chk-${i}`} className="flex items-center gap-2 py-0.5 text-xs text-neutral-200">
          <span className={checked ? 'text-emerald-400' : 'text-neutral-500'}>
            {checked ? '☑' : '☐'}
          </span>
          <span className={checked ? 'line-through text-neutral-400' : ''}>
            {line.replace(/^-\s+\[(?: |x|X)\]\s+/, '')}
          </span>
        </div>
      )
    } else if (/^[-*]\s+/.test(line)) {
      nodes.push(
        <div key={`li-${i}`} className="flex gap-2 py-0.5 text-xs text-neutral-200">
          <span className="text-neutral-500">•</span>
          <span>{line.replace(/^[-*]\s+/, '')}</span>
        </div>
      )
    } else if (/^---+$/.test(line.trim())) {
      nodes.push(<hr key={`hr-${i}`} className="my-2 border-neutral-800" />)
    } else if (!line.trim()) {
      nodes.push(<div key={`sp-${i}`} className="h-2" />)
    } else {
      nodes.push(
        <p key={`p-${i}`} className="my-1 text-xs leading-relaxed text-neutral-200">
          {line}
        </p>
      )
    }
    i += 1
  }
  return nodes
}

export function ProStudioPanel({
  activeTab,
  onTabChange
}: {
  activeTab: StudioTab
  onTabChange: (tab: StudioTab) => void
}): React.JSX.Element {
  // Coding Mode state
  const [workspace, setWorkspace] = useState('')
  const [codingOutputTitle, setCodingOutputTitle] = useState('Output & File Viewer')
  const [codingOutput, setCodingOutput] = useState('')
  const [codingBusy, setCodingBusy] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchHits, setSearchHits] = useState<
    Array<{ path: string; score: number; snippet: string }>
  >([])
  const [runCommand, setRunCommand] = useState('git status -sb')

  // Document Editor state
  const [canvasDoc, setCanvasDoc] = useState(
    '# Draft Document\n\nWrite, format, humanize, or polish your draft locally.'
  )
  const [canvasHistory, setCanvasHistory] = useState<string[]>([])
  const [canvasSelection, setCanvasSelection] = useState('')
  const [selectionRange, setSelectionRange] = useState<{ start: number; end: number } | null>(null)
  const [editorView, setEditorView] = useState<EditorViewMode>('split')
  const [editorTone, setEditorTone] = useState<'balanced' | 'casual' | 'professional'>('balanced')
  const [customAiPrompt, setCustomAiPrompt] = useState('')
  const [editorBusy, setEditorBusy] = useState(false)
  const [workspaceFiles, setWorkspaceFiles] = useState<string[]>([])
  const [filePickerOpen, setFilePickerOpen] = useState(false)
  const [humanizerStatus, setHumanizerStatus] = useState<HumanizerStatusDto | null>(null)
  const [humanizerVariant, setHumanizerVariant] = useState<HumanizerVariant>('Q4_K_M')
  const [showHumanizerDownload, setShowHumanizerDownload] = useState(false)
  const editorRef = useRef<HTMLTextAreaElement | null>(null)
  const canvasDocRef = useRef(canvasDoc)
  canvasDocRef.current = canvasDoc

  // Deep Research state
  const [researchQuery, setResearchQuery] = useState('')
  const [researchOut, setResearchOut] = useState<{
    report: string
    followUps: string[]
  } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const loadWorkspace = useCallback(async (): Promise<void> => {
    const ws = await window.api.proInvoke?.('pro:coding:workspace:get').catch(() => null)
    if (ws && typeof ws === 'object' && 'root' in ws) {
      setWorkspace(String((ws as { root: string }).root))
    }
  }, [])

  useEffect(() => {
    void loadWorkspace()
    void window.api
      .proInvoke?.('scribe:humanizer:status')
      .then((res) => {
        if (res && typeof res === 'object') {
          const st = res as HumanizerStatusDto
          setHumanizerStatus(st)
          setHumanizerVariant(st.activeVariant)
        }
      })
      .catch(() => {})
    const off = window.api.proOn?.('scribe:humanizer:download-progress', (payload) => {
      if (payload && typeof payload === 'object') {
        const st = payload as HumanizerStatusDto
        setHumanizerStatus(st)
        if (st.downloaded) setShowHumanizerDownload(false)
      }
    })
    return () => {
      if (typeof off === 'function') off()
    }
  }, [loadWorkspace])

  const openWorkspaceFile = async (relPath: string): Promise<void> => {
    setCodingBusy(true)
    try {
      const res = (await window.api.proInvoke?.('pro:coding:read-file', relPath)) as {
        ok?: boolean
        path?: string
        content?: string
        truncated?: boolean
        error?: string
      } | null
      if (res?.ok) {
        setCodingOutputTitle(`File: ${res.path ?? relPath}${res.truncated ? ' (truncated)' : ''}`)
        setCodingOutput(res.content ?? '')
      } else {
        setCodingOutputTitle(`File: ${relPath}`)
        setCodingOutput(res?.error ?? 'Unable to open file.')
      }
    } finally {
      setCodingBusy(false)
    }
  }

  const executeWorkspaceCommand = async (cmd: string): Promise<void> => {
    const trimmed = cmd.trim()
    if (!trimmed) return
    setRunCommand(trimmed)
    setCodingBusy(true)
    setCodingOutputTitle(`Command: ${trimmed}`)
    setCodingOutput(`Running \`${trimmed}\`…`)
    try {
      const res = (await window.api.proInvoke?.('pro:coding:run', trimmed)) as {
        ok?: boolean
        exitCode?: number
        stdout?: string
        stderr?: string
      } | null
      const parts = [res?.stdout?.trimEnd(), res?.stderr?.trimEnd()].filter(Boolean)
      setCodingOutput(
        parts.length > 0
          ? `$ ${trimmed} (exit ${res?.exitCode ?? 0})\n\n${parts.join('\n\n')}`
          : `$ ${trimmed} (exit ${res?.exitCode ?? 0}) — no output.`
      )
    } finally {
      setCodingBusy(false)
    }
  }

  const applyFormatting = (prefix: string, suffix = ''): void => {
    const el = editorRef.current
    const start = el?.selectionStart ?? canvasDoc.length
    const end = el?.selectionEnd ?? canvasDoc.length
    const selected = canvasDoc.slice(start, end)
    const next =
      canvasDoc.slice(0, start) + prefix + (selected || 'text') + suffix + canvasDoc.slice(end)
    setCanvasHistory((h) => [canvasDoc, ...h].slice(0, 15))
    setCanvasDoc(next)
  }

  const runEditorAi = async (
    action: 'polish' | 'shorten' | 'expand' | 'grammar' | 'humanize' | 'custom'
  ): Promise<void> => {
    const submittedDoc = canvasDoc
    const submittedRange = selectionRange
    const targetText =
      submittedRange && submittedRange.end > submittedRange.start
        ? submittedDoc.slice(submittedRange.start, submittedRange.end)
        : submittedDoc
    if (!targetText.trim()) return
    setEditorBusy(true)
    setNotice(null)
    try {
      const res = (await window.api.proInvoke?.('pro:studio:rewrite', {
        text: targetText,
        action,
        customPrompt: customAiPrompt,
        tone: editorTone,
        strength: 'medium'
      })) as { ok?: boolean; output?: string; needsDownload?: boolean; error?: string } | null
      if (!res?.ok || !res.output) {
        if (res?.needsDownload) {
          setShowHumanizerDownload(true)
        }
        setNotice(res?.error ?? 'AI rewrite failed.')
        return
      }
      if (canvasDocRef.current !== submittedDoc) {
        setNotice('Draft changed while AI rewrite was running. Please retry.')
        return
      }
      setCanvasHistory((h) => [submittedDoc, ...h].slice(0, 15))
      if (submittedRange && submittedRange.end > submittedRange.start) {
        const next =
          submittedDoc.slice(0, submittedRange.start) +
          res.output +
          submittedDoc.slice(submittedRange.end)
        setCanvasDoc(next)
        setCanvasSelection('')
        setSelectionRange(null)
      } else {
        setCanvasDoc(res.output)
        setCanvasSelection('')
        setSelectionRange(null)
      }
      setNotice(`Applied ${action} edit.`)
    } finally {
      setEditorBusy(false)
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800/80 pb-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['coding', 'Coding Mode', Code],
              ['canvas', 'Document Editor', NotePencil],
              ['research', 'Deep Research', Brain]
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
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-800/80 bg-neutral-900/40 px-3.5 py-2.5">
            <div className="min-w-0 text-xs text-neutral-300">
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
                disabled={codingBusy}
                onClick={async () => {
                  setCodingBusy(true)
                  try {
                    const [map, rules] = await Promise.all([
                      window.api.proInvoke?.('pro:coding:repo-map', 80),
                      window.api.proInvoke?.('pro:coding:repo-rules')
                    ])
                    const mapText =
                      map && typeof map === 'object' && 'mapText' in map
                        ? String((map as { mapText: string }).mapText)
                        : ''
                    const rulesText =
                      rules && typeof rules === 'object' && 'combined' in rules
                        ? String((rules as { combined: string }).combined)
                        : ''
                    setCodingOutputTitle('Repo Map & Rules')
                    setCodingOutput(
                      [mapText, rulesText].filter(Boolean).join('\n\n') ||
                        'Bind a workspace folder with source files first.'
                    )
                  } finally {
                    setCodingBusy(false)
                  }
                }}
              >
                Repo Map & Rules
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={codingBusy}
                onClick={async () => {
                  setCodingBusy(true)
                  try {
                    const res = (await window.api.proInvoke?.('pro:coding:git-review')) as {
                      ok?: boolean
                      draftCommit?: string
                      diffStat?: string
                      error?: string
                    } | null
                    setCodingOutputTitle('Git Diff Review')
                    setCodingOutput(
                      res?.ok
                        ? `Draft commit: ${res.draftCommit}\n\n${res.diffStat || 'Working tree clean.'}`
                        : res?.error || 'Git review unavailable.'
                    )
                  } finally {
                    setCodingBusy(false)
                  }
                }}
              >
                <GitBranch className="h-3.5 w-3.5" />
                Git Diff Review
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
                <div className="text-xs font-medium text-neutral-200">Workspace Search</div>
                <form
                  className="flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    if (!window.api.proInvoke) return
                    try {
                      const res = (await window.api.proInvoke('pro:coding:search', searchQuery)) as {
                        hits?: typeof searchHits
                      } | null
                      setSearchHits(res?.hits ?? [])
                    } catch (err) {
                      setNotice(err instanceof Error ? err.message : 'Workspace search failed.')
                    }
                  }}
                >
                  <input
                    type="text"
                    placeholder="Search files & symbols…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 focus:border-emerald-500/40 focus:outline-none"
                  />
                  <Button type="submit" size="sm" variant="secondary">
                    <MagnifyingGlass className="h-3.5 w-3.5" />
                    Search
                  </Button>
                </form>
                {searchHits.length > 0 ? (
                  <ul className="max-h-36 space-y-1 overflow-auto pr-1">
                    {searchHits.map((hit) => (
                      <li key={hit.path}>
                        <button
                          type="button"
                          onClick={() => void openWorkspaceFile(hit.path)}
                          className="w-full rounded-lg border border-neutral-800/80 bg-neutral-950/70 px-2.5 py-1.5 text-left transition-colors hover:border-emerald-500/40"
                        >
                          <div className="truncate font-mono text-[11px] text-emerald-300">
                            {hit.path}
                          </div>
                          <div className="truncate text-[11px] text-neutral-400">{hit.snippet}</div>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
                <div className="text-xs font-medium text-neutral-200">Command Runner</div>
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void executeWorkspaceCommand(runCommand)
                  }}
                >
                  <input
                    type="text"
                    placeholder="Run command in workspace (e.g. npm test)…"
                    value={runCommand}
                    onChange={(e) => setRunCommand(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 font-mono text-xs text-neutral-100 focus:border-emerald-500/40 focus:outline-none"
                  />
                  <Button type="submit" size="sm" disabled={codingBusy}>
                    <Play className="h-3.5 w-3.5" />
                    Run
                  </Button>
                </form>
                <div className="flex flex-wrap gap-1.5">
                  {(['git status -sb', 'npm test', 'npm run typecheck', 'git diff --stat'] as const).map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={codingBusy}
                        onClick={() => void executeWorkspaceCommand(preset)}
                        className="rounded-md border border-neutral-800 bg-neutral-950 px-2 py-0.5 font-mono text-[11px] text-neutral-300 hover:border-emerald-500/40 hover:text-emerald-300"
                      >
                        {preset}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-neutral-200">
                  {codingOutputTitle}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={!codingOutput}
                    onClick={() => {
                      if (!codingOutput) return
                      void navigator.clipboard.writeText(codingOutput)
                      setNotice('Copied coding output.')
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!codingOutput}
                    onClick={() => {
                      if (!codingOutput) return
                      setCanvasHistory((h) => [canvasDoc, ...h].slice(0, 10))
                      setCanvasDoc(codingOutput)
                      onTabChange('canvas')
                    }}
                  >
                    Send to Canvas
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={!codingOutput}
                    onClick={() => {
                      setCodingOutput('')
                      setCodingOutputTitle('Output & File Viewer')
                    }}
                  >
                    Clear
                  </Button>
                </div>
              </div>
              <pre className="h-[26rem] overflow-auto whitespace-pre-wrap rounded-lg border border-neutral-800 bg-neutral-950 p-3 font-mono text-[11px] leading-relaxed text-neutral-300">
                {codingOutput ||
                  'Bind a workspace and search files, run commands, inspect files, or generate a Repo Map / Git Diff Review.'}
              </pre>
            </div>
          </div>
        </div>
      ) : activeTab === 'canvas' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-neutral-400">
                Document Editor · {canvasHistory.length} saved versions
              </span>
              <div className="flex rounded-lg border border-neutral-800 bg-neutral-950 p-0.5 text-[11px]">
                {(
                  [
                    ['edit', 'Edit'],
                    ['split', 'Split'],
                    ['preview', 'Preview']
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setEditorView(mode)}
                    className={`rounded-md px-2 py-0.5 transition-colors ${
                      editorView === mode
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  const res = (await window.api.proInvoke?.('pro:coding:list-files', 500)) as {
                    files?: string[]
                  } | null
                  const mdFiles = (res?.files ?? []).filter((f) => /\.(?:md|txt)$/i.test(f))
                  setWorkspaceFiles(mdFiles)
                  setFilePickerOpen((v) => !v)
                }}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                Load File
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setCanvasHistory((h) => [canvasDoc, ...h].slice(0, 15))
                  setNotice('Saved version snapshot.')
                }}
              >
                Snapshot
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
                variant="secondary"
                onClick={async () => {
                  await window.api.proInvoke?.('pro:clipboard:write-text', canvasDoc)
                  setNotice('Copied document to clipboard.')
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  await window.api.proInvoke?.('pro:export:content', {
                    filename: `document-${Date.now()}.md`,
                    content: canvasDoc
                  })
                  setNotice('Exported Markdown file.')
                }}
              >
                <FloppyDisk className="h-3.5 w-3.5" />
                Save File
              </Button>
              <Button
                size="sm"
                onClick={async () => {
                  await window.api.proInvoke?.('pro:export:content', {
                    filename: `document-${Date.now()}.md`,
                    content: canvasDoc,
                    toNotes: true
                  })
                  setNotice('Saved document to Notes.')
                }}
              >
                Save to Notes
              </Button>
            </div>
          </div>

          {filePickerOpen ? (
            <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-2.5 text-xs">
              <div className="mb-1.5 font-medium text-neutral-300">
                Workspace Markdown & Text Files
              </div>
              {workspaceFiles.length === 0 ? (
                <p className="text-neutral-500">
                  No `.md` or `.txt` files found in bound workspace.
                </p>
              ) : (
                <div className="flex max-h-28 flex-wrap gap-1.5 overflow-auto">
                  {workspaceFiles.slice(0, 24).map((file) => (
                    <button
                      key={file}
                      type="button"
                      onClick={async () => {
                        const docBeforeLoad = canvasDocRef.current
                        const res = (await window.api.proInvoke?.(
                          'pro:coding:read-file',
                          file
                        )) as { ok?: boolean; content?: string; truncated?: boolean } | null
                        if (res?.ok && res.content !== undefined) {
                          if (res.truncated) {
                            setNotice(`${file} is too large for the Document Editor and was truncated.`)
                            return
                          }
                          if (canvasDocRef.current !== docBeforeLoad) {
                            setNotice(`Draft changed while loading ${file}. Please retry.`)
                            return
                          }
                          setCanvasHistory((h) => [docBeforeLoad, ...h].slice(0, 15))
                          setCanvasDoc(res.content)
                          setCanvasSelection('')
                          setSelectionRange(null)
                          setFilePickerOpen(false)
                          setNotice(`Loaded ${file}`)
                        }
                      }}
                      className="rounded border border-neutral-800 bg-neutral-900 px-2 py-0.5 font-mono text-[11px] text-neutral-200 hover:border-emerald-500/40"
                    >
                      {file}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-900/40 px-2.5 py-1.5">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  ['H1', '# ', ''],
                  ['H2', '## ', ''],
                  ['Bold', '**', '**'],
                  ['Italic', '*', '*'],
                  ['Code', '`', '`'],
                  ['List', '- ', ''],
                  ['Checklist', '- [ ] ', ''],
                  ['Quote', '> ', '']
                ] as const
              ).map(([label, pre, suf]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => applyFormatting(pre, suf)}
                  className="rounded border border-neutral-800 bg-neutral-950 px-2 py-0.5 text-[11px] text-neutral-300 hover:border-neutral-700 hover:text-white"
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                aria-label="Document Humanize tone"
                value={editorTone}
                onChange={(e) =>
                  setEditorTone(e.target.value as 'balanced' | 'casual' | 'professional')
                }
                className="rounded border border-neutral-800 bg-neutral-950 px-1.5 py-0.5 text-[11px] text-neutral-300"
              >
                <option value="balanced">Balanced</option>
                <option value="casual">Casual</option>
                <option value="professional">Professional</option>
              </select>
              {(
                [
                  ['humanize', 'Humanize'],
                  ['polish', 'Polish'],
                  ['shorten', 'Shorten'],
                  ['expand', 'Expand'],
                  ['grammar', 'Fix Grammar']
                ] as const
              ).map(([action, label]) => (
                <Button
                  key={action}
                  size="sm"
                  variant={action === 'humanize' ? 'default' : 'secondary'}
                  disabled={editorBusy}
                  onClick={() => void runEditorAi(action)}
                >
                  {action === 'humanize' ? <Sparkle className="h-3 w-3" /> : null}
                  {label}
                </Button>
              ))}
            </div>
          </div>

          {showHumanizerDownload ||
          (humanizerStatus && !humanizerStatus.downloaded && humanizerStatus.downloading) ? (
            <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-amber-200">
                  Download Humanizer 12B from Hugging Face (jialinyyzz/humanizer-GGUF)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    aria-label="Document Humanizer variant"
                    disabled={humanizerStatus?.downloading}
                    value={humanizerVariant}
                    onChange={(e) => {
                      const v = e.target.value as HumanizerVariant
                      setHumanizerVariant(v)
                      void window.api.proInvoke?.('scribe:humanizer:set-variant', v)
                    }}
                    className="rounded border border-neutral-800 bg-neutral-950 px-2 py-0.5 text-[11px] text-neutral-200"
                  >
                    <option value="Q4_K_M">Q4_K_M · 7.1 GB</option>
                    <option value="IQ3_XXS-QAT">IQ3_XXS-QAT · 5.2 GB</option>
                    <option value="IQ2_XS-QAT">IQ2_XS-QAT · 3.63 GB</option>
                  </select>
                  {humanizerStatus?.downloading ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void window.api.proInvoke?.('scribe:humanizer:cancel')}
                    >
                      Cancel
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() =>
                        void window.api.proInvoke?.('scribe:humanizer:download', humanizerVariant)
                      }
                    >
                      Download Model
                    </Button>
                  )}
                </div>
              </div>
              {humanizerStatus?.downloading ? (
                <div className="space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
                    <div
                      className="h-full bg-emerald-400 transition-all"
                      style={{ width: `${humanizerStatus.progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-neutral-400">
                    <span>Downloading {humanizerVariant}…</span>
                    <span>{humanizerStatus.progress}%</span>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void runEditorAi('custom')
            }}
          >
            <input
              type="text"
              placeholder={
                canvasSelection
                  ? `Custom AI instruction for ${canvasSelection.length} selected chars…`
                  : 'Custom AI instruction for full document (e.g. "Turn into executive summary")…'
              }
              value={customAiPrompt}
              onChange={(e) => setCustomAiPrompt(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
            />
            <Button type="submit" size="sm" variant="secondary" disabled={editorBusy || !customAiPrompt.trim()}>
              {editorBusy ? 'Working…' : 'Apply AI'}
            </Button>
          </form>

          <div
            className={`grid gap-3 ${editorView === 'split' ? 'lg:grid-cols-2' : 'grid-cols-1'}`}
          >
            {editorView !== 'preview' ? (
              <textarea
                ref={editorRef}
                rows={15}
                value={canvasDoc}
                onChange={(e) => setCanvasDoc(e.target.value)}
                onSelect={(e) => {
                  const el = e.currentTarget
                  setCanvasSelection(el.value.slice(el.selectionStart, el.selectionEnd))
                  setSelectionRange({ start: el.selectionStart, end: el.selectionEnd })
                }}
                className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-3 font-mono text-xs text-neutral-100"
              />
            ) : null}
            {editorView !== 'edit' ? (
              <div className="max-h-[340px] overflow-auto rounded-lg border border-neutral-800 bg-neutral-950/70 p-3">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                  <Eye className="h-3.5 w-3.5" />
                  Live Preview
                </div>
                <div>{renderMarkdownBlocks(canvasDoc)}</div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
            <span>
              {canvasDoc.trim() ? canvasDoc.trim().split(/\s+/).length : 0} words ·{' '}
              {canvasDoc.length} chars · {canvasDoc.split(/\r?\n/).length} lines · ~
              {Math.max(
                1,
                Math.ceil((canvasDoc.trim() ? canvasDoc.trim().split(/\s+/).length : 0) / 200)
              )}{' '}
              min read
            </span>
            {canvasSelection ? (
              <span>Selected {canvasSelection.length} chars (AI actions target selection)</span>
            ) : (
              <span>AI actions apply to full document</span>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-900/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-medium text-neutral-200">
              Local Deep Research (Memory + Docs + Meetings)
            </div>
            {researchOut ? (
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    void navigator.clipboard.writeText(researchOut.report)
                    setNotice('Copied research report.')
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setCanvasHistory((h) => [canvasDoc, ...h].slice(0, 10))
                    setCanvasDoc(researchOut.report)
                    onTabChange('canvas')
                  }}
                >
                  Send to Canvas
                </Button>
              </div>
            ) : null}
          </div>
          <form
            className="flex flex-wrap gap-2"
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
              className="min-w-0 flex-1 rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-100"
            />
            <Button type="submit" size="sm">
              <MagnifyingGlass className="h-3.5 w-3.5" />
              Research
            </Button>
          </form>
          {researchOut ? (
            <div className="space-y-2 rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-xs text-neutral-200">
              <pre className="max-h-80 overflow-auto whitespace-pre-wrap font-sans">
                {researchOut.report}
              </pre>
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
          ) : (
            <p className="rounded-lg border border-dashed border-neutral-800 bg-neutral-950/50 px-3 py-6 text-center text-xs text-neutral-500">
              Search across your local memories, ingested documents, and meeting notes.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
