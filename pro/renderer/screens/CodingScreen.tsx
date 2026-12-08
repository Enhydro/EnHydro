import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  Bug,
  Check,
  Code,
  Copy,
  FileText,
  FolderOpen,
  GitBranch,
  Graph,
  ListChecks,
  MagnifyingGlass,
  Package,
  Play,
  PushPin,
  ShieldWarning,
  Sparkle,
  Wrench
} from '@phosphor-icons/react'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'

type ToolTab = 'files' | 'symbols' | 'runner' | 'git' | 'audit' | 'ai'
type CodingAiMode =
  | 'explain'
  | 'review'
  | 'fix-error'
  | 'gen-tests'
  | 'commit-msg'
  | 'edit-file'
  | 'refactor'

interface ParsedError {
  file: string
  line: number
  col: number
  message: string
  snippet: string
}

interface SymbolHit {
  symbol: string
  kind: string
  path: string
  line: number
  snippet: string
}

interface SecretFinding {
  path: string
  line: number
  kind: string
  preview: string
}

interface TodoItem {
  path: string
  line: number
  tag: string
  text: string
}

interface GitDetails {
  ok?: boolean
  branch?: string
  commits?: string[]
  changedFiles?: string[]
  changedFileEntries?: Array<{ status: string; path: string }>
  diffStat?: string
  diff?: string
  diffTruncated?: boolean
  error?: string
}

interface PackageJsonInfo {
  ok?: boolean
  name?: string
  version?: string
  scripts?: Record<string, string>
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  error?: string
}

interface EditOperation {
  relPath: string
  original: string
  existed: boolean
  proposed: string
  diff: string
}

interface EditPlan {
  id: string
  workspace: string
  operations: EditOperation[]
  applied: boolean
  createdAt: number
}

export function CodingScreen(): React.JSX.Element {
  const [workspace, setWorkspace] = useState('')
  const [toolTab, setToolTab] = useState<ToolTab>('files')
  const [outputTitle, setOutputTitle] = useState('Output & Code Viewer')
  const [output, setOutput] = useState('')
  const [isCodeView, setIsCodeView] = useState(false)
  const [highlightLine, setHighlightLine] = useState<number | null>(null)
  const [inFileFind, setInFileFind] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const lineRefs = useRef<Record<number, HTMLDivElement | null>>({})

  const [searchQuery, setSearchQuery] = useState('')
  const [searchHits, setSearchHits] = useState<
    Array<{ path: string; score: number; snippet: string }>
  >([])
  const [workspaceFiles, setWorkspaceFiles] = useState<string[]>([])
  const [fileFilter, setFileFilter] = useState('')
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null)
  const [activeFileTruncated, setActiveFileTruncated] = useState(false)
  const fileReqSeqRef = useRef(0)
  const workspaceEpochRef = useRef(0)

  const [symbolQuery, setSymbolQuery] = useState('')
  const [symbolHits, setSymbolHits] = useState<SymbolHit[]>([])

  const [runCommand, setRunCommand] = useState('git status -sb')
  const [cmdHistory, setCmdHistory] = useState<string[]>([])
  const [pinnedCmds, setPinnedCmds] = useState<string[]>([
    'git status -sb',
    'npm test',
    'npm run typecheck',
    'git diff --stat'
  ])
  const [errorLog, setErrorLog] = useState('')
  const [parsedErrors, setParsedErrors] = useState<ParsedError[]>([])

  const [gitDetails, setGitDetails] = useState<GitDetails | null>(null)
  const [pkgInfo, setPkgInfo] = useState<PackageJsonInfo | null>(null)

  const [secretFindings, setSecretFindings] = useState<SecretFinding[]>([])
  const [todoItems, setTodoItems] = useState<TodoItem[]>([])

  const [planPath, setPlanPath] = useState('')
  const [planContent, setPlanContent] = useState('')
  const [activePlan, setActivePlan] = useState<EditPlan | null>(null)

  const [promptTask, setPromptTask] = useState('')
  const [aiInstruction, setAiInstruction] = useState('')
  const [includeRules, setIncludeRules] = useState(true)
  const [includeGitDiff, setIncludeGitDiff] = useState(true)
  const [includeErrors, setIncludeErrors] = useState(false)

  const copyText = async (text: string, successNotice: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text)
      setNotice(successNotice)
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to copy to clipboard.')
    }
  }

  const runAiAssist = async (mode: CodingAiMode): Promise<void> => {
    const startEpoch = workspaceEpochRef.current
    setBusy(true)
    const targetFile = activeFilePath
    try {
      const res = (await window.api.proInvoke?.('pro:coding:ai-assist', {
        mode,
        instruction: aiInstruction,
        activeFile: targetFile,
        errorLog
      })) as {
        ok?: boolean
        output?: string
        sourceVersion?: string
        workspace?: string
        error?: string
      } | null
      if (startEpoch !== workspaceEpochRef.current) return
      if (!res?.ok || !res.output) {
        setNotice(res?.error ?? 'AI Coding Mode request failed.')
        return
      }
      if ((mode === 'edit-file' || mode === 'refactor') && targetFile) {
        setPlanPath(targetFile)
        setPlanContent(res.output)
        const planned = (await window.api.proInvoke?.(
          'pro:coding:plan-edits',
          [{ relPath: targetFile, proposed: res.output }],
          {
            workspace: res.workspace ?? workspace,
            ...(res.sourceVersion ? { expectedVersion: res.sourceVersion } : {})
          }
        )) as { ok?: boolean; plan?: EditPlan; error?: string } | null
        if (startEpoch !== workspaceEpochRef.current) return
        if (planned?.ok && planned.plan) {
          setActivePlan(planned.plan)
          setActiveFilePath(null)
          setActiveFileTruncated(false)
          setIsCodeView(false)
          setHighlightLine(null)
          setOutputTitle(`AI ${mode === 'refactor' ? 'Refactor' : 'Edit'} Diff: ${targetFile}`)
          setOutput(planned.plan.operations.map((op) => op.diff).join('\n\n') || res.output)
          setToolTab('audit')
          setNotice('AI patch staged in Edit Planner. Review diff and click Apply or Revert.')
          return
        }
        setNotice(planned?.error ?? 'Unable to stage AI patch.')
        return
      }
      setActiveFilePath(null)
      setActiveFileTruncated(false)
      setIsCodeView(false)
      setHighlightLine(null)
      setOutputTitle(`AI: ${mode}`)
      setOutput(res.output)
    } finally {
      if (startEpoch === workspaceEpochRef.current) {
        setBusy(false)
      }
    }
  }

  const loadWorkspace = useCallback(async (): Promise<void> => {
    const ws = await window.api.proInvoke?.('pro:coding:workspace:get').catch(() => null)
    if (ws && typeof ws === 'object' && 'root' in ws) {
      setWorkspace(String((ws as { root: string }).root))
    }
  }, [])

  useEffect(() => {
    void loadWorkspace()
  }, [loadWorkspace])

  useEffect(() => {
    const el = highlightLine ? lineRefs.current[highlightLine] : null
    if (el) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }, [highlightLine, output])

  const openWorkspaceFile = async (relPath: string, targetLine?: number): Promise<void> => {
    const reqId = ++fileReqSeqRef.current
    const startEpoch = workspaceEpochRef.current
    setBusy(true)
    try {
      const res = (await window.api.proInvoke?.('pro:coding:read-file', relPath)) as {
        ok?: boolean
        path?: string
        content?: string
        truncated?: boolean
        error?: string
      } | null
      if (reqId !== fileReqSeqRef.current || startEpoch !== workspaceEpochRef.current) return
      if (res?.ok) {
        const resolved = res.path ?? relPath
        setActiveFilePath(resolved)
        setActiveFileTruncated(Boolean(res.truncated))
        setIsCodeView(true)
        setHighlightLine(targetLine ?? null)
        setOutputTitle(`File: ${resolved}${res.truncated ? ' (truncated)' : ''}`)
        setOutput(res.content ?? '')
      } else {
        setActiveFilePath(null)
        setActiveFileTruncated(false)
        setIsCodeView(false)
        setHighlightLine(null)
        setOutputTitle(`File: ${relPath}`)
        setOutput(res?.error ?? 'Unable to open file.')
      }
    } finally {
      if (reqId === fileReqSeqRef.current && startEpoch === workspaceEpochRef.current) {
        setBusy(false)
      }
    }
  }

  const executeWorkspaceCommand = async (cmd: string): Promise<void> => {
    const trimmed = cmd.trim()
    if (!trimmed) return
    const startEpoch = workspaceEpochRef.current
    const reqId = ++fileReqSeqRef.current
    setRunCommand(trimmed)
    setCmdHistory((prev) => [trimmed, ...prev.filter((c) => c !== trimmed)].slice(0, 12))
    setBusy(true)
    setActiveFilePath(null)
    setActiveFileTruncated(false)
    setIsCodeView(false)
    setHighlightLine(null)
    setOutputTitle(`Command: ${trimmed}`)
    setOutput(`Running \`${trimmed}\`…`)
    try {
      const res = (await window.api.proInvoke?.('pro:coding:run', trimmed)) as {
        ok?: boolean
        exitCode?: number
        stdout?: string
        stderr?: string
      } | null
      if (startEpoch !== workspaceEpochRef.current || reqId !== fileReqSeqRef.current) return
      const parts = [res?.stdout?.trimEnd(), res?.stderr?.trimEnd()].filter(Boolean)
      const combined =
        parts.length > 0
          ? `$ ${trimmed} (exit ${res?.exitCode ?? 0})\n\n${parts.join('\n\n')}`
          : `$ ${trimmed} (exit ${res?.exitCode ?? 0}) — no output.`
      setOutput(combined)
      if ((res?.exitCode ?? 0) !== 0 && parts.length > 0) {
        const logText = parts.join('\n')
        setErrorLog(logText)
        const parsed = (await window.api.proInvoke?.('pro:coding:parse-errors', logText)) as {
          errors?: ParsedError[]
        } | null
        if (startEpoch !== workspaceEpochRef.current || reqId !== fileReqSeqRef.current) return
        setParsedErrors(parsed?.errors ?? [])
      }
    } finally {
      if (startEpoch === workspaceEpochRef.current && reqId === fileReqSeqRef.current) {
        setBusy(false)
      }
    }
  }

  const loadGitAndPkg = async (): Promise<void> => {
    setBusy(true)
    try {
      const [git, pkg] = await Promise.all([
        window.api.proInvoke?.('pro:coding:git-details') as Promise<GitDetails | null>,
        window.api.proInvoke?.('pro:coding:package-json') as Promise<PackageJsonInfo | null>
      ])
      setGitDetails(git)
      setPkgInfo(pkg)
      if (git?.ok) {
        setActiveFilePath(null)
        setIsCodeView(false)
        setHighlightLine(null)
        setOutputTitle(`Git Diff (${git.branch || 'HEAD'})`)
        setOutput(
          git.diff?.trim()
            ? `${git.diff}${git.diffTruncated ? '\n\n... (diff truncated at 48KB)' : ''}`
            : git.diffStat || 'Working tree clean.'
        )
      }
    } finally {
      setBusy(false)
    }
  }

  const filteredFiles = fileFilter.trim()
    ? workspaceFiles.filter((f) => f.toLowerCase().includes(fileFilter.trim().toLowerCase()))
    : workspaceFiles

  const codeLines = isCodeView ? output.split(/\r?\n/) : []
  const findTerm = inFileFind.trim().toLowerCase()
  const findMatches =
    isCodeView && findTerm
      ? codeLines.filter((l) => l.toLowerCase().includes(findTerm)).length
      : 0

  return (
    <PageShell
      title="Coding Mode"
      description="Local codebase explorer, symbol finder, command runner with auto-parsed errors, unified git diff, secret & TODO scanner, prompt assembler, and atomic edit planner."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              const chosen = await availableDesktopApi().pickLocalFolder?.({
                title: 'Bind Coding Workspace'
              })
              if (typeof chosen === 'string' && chosen) {
                const res = (await window.api.proInvoke?.('pro:coding:workspace:set', chosen)) as {
                  ok?: boolean
                  root?: string
                  error?: string
                } | null
                if (!res?.ok || !res.root) {
                  setNotice(res?.error ?? 'Failed to bind workspace folder.')
                  return
                }
                workspaceEpochRef.current += 1
                fileReqSeqRef.current += 1
                setBusy(false)
                setWorkspace(res.root)
                setWorkspaceFiles([])
                setSearchHits([])
                setSymbolHits([])
                setSecretFindings([])
                setTodoItems([])
                setGitDetails(null)
                setPkgInfo(null)
                setErrorLog('')
                setParsedErrors([])
                setActivePlan(null)
                setActiveFilePath(null)
                setActiveFileTruncated(false)
                setIsCodeView(false)
                setHighlightLine(null)
                setOutput('')
                setOutputTitle('Output & Code Viewer')
                setNotice(`Bound workspace: ${res.root}`)
              }
            }}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Bind folder
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              setActiveFilePath(null)
              setIsCodeView(false)
              setHighlightLine(null)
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
                setOutputTitle('Repo Map & Rules')
                setOutput(
                  [mapText, rulesText].filter(Boolean).join('\n\n') ||
                    'Bind a workspace folder with source files first.'
                )
              } finally {
                setBusy(false)
              }
            }}
          >
            <Code className="h-3.5 w-3.5" />
            Repo Map
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              setActiveFilePath(null)
              setIsCodeView(false)
              setHighlightLine(null)
              try {
                const res = (await window.api.proInvoke?.('pro:coding:diagram')) as {
                  mermaid?: string
                } | null
                setOutputTitle('Architecture Diagram (Mermaid)')
                setOutput(res?.mermaid ?? 'No diagram available.')
              } finally {
                setBusy(false)
              }
            }}
          >
            <Graph className="h-3.5 w-3.5" />
            Architecture
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => {
              setToolTab('git')
              void loadGitAndPkg()
            }}
          >
            <GitBranch className="h-3.5 w-3.5" />
            Git Diff
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              setToolTab('audit')
              try {
                const res = (await window.api.proInvoke?.('pro:coding:scan-secrets')) as {
                  ok?: boolean
                  findings?: SecretFinding[]
                  error?: string
                } | null
                if (res?.ok === false) {
                  setSecretFindings([])
                  setNotice(res.error ?? 'Secret scan failed.')
                  return
                }
                const list = res?.findings ?? []
                setSecretFindings(list)
                setNotice(
                  list.length > 0
                    ? `Found ${list.length} potential secret${list.length === 1 ? '' : 's'} (previews redacted).`
                    : 'No hardcoded secrets detected.'
                )
              } finally {
                setBusy(false)
              }
            }}
          >
            <ShieldWarning className="h-3.5 w-3.5" />
            Secret Scan
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-800/80 bg-neutral-900/40 px-3.5 py-2.5">
          <div className="min-w-0 text-xs text-neutral-300">
            Bound workspace:{' '}
            <span className="font-mono text-emerald-300">{workspace || 'None selected'}</span>
          </div>
          {notice ? (
            <span role="status" className="text-xs text-emerald-300">
              {notice}
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['files', 'Files & Search', FileText],
                  ['symbols', 'Symbols', Code],
                  ['runner', 'Run & Errors', Play],
                  ['git', 'Git & Scripts', GitBranch],
                  ['audit', 'Audit & Plan', Wrench],
                  ['ai', 'AI & Prompts', Sparkle]
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setToolTab(id)
                    if (id === 'git' && !gitDetails && !pkgInfo) void loadGitAndPkg()
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                    toolTab === id
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-neutral-800 bg-neutral-950/60 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {toolTab === 'files' ? (
              <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-medium text-neutral-200">
                    Workspace Search & File Tree
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={async () => {
                      const res = (await window.api.proInvoke?.('pro:coding:list-files', 250)) as {
                        files?: string[]
                      } | null
                      setWorkspaceFiles(res?.files ?? [])
                    }}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Browse Files
                  </Button>
                </div>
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
                    placeholder="Search files & keywords…"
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
                  <ul className="max-h-56 space-y-1 overflow-auto pr-1">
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
                {workspaceFiles.length > 0 ? (
                  <div className="space-y-1.5 border-t border-neutral-800/70 pt-2">
                    <input
                      type="text"
                      placeholder="Filter workspace files…"
                      value={fileFilter}
                      onChange={(e) => setFileFilter(e.target.value)}
                      className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-2.5 py-1 text-[11px] text-neutral-200 focus:border-emerald-500/40 focus:outline-none"
                    />
                    <ul className="max-h-64 space-y-1 overflow-auto pr-1">
                      {filteredFiles.map((filePath) => (
                        <li key={filePath}>
                          <button
                            type="button"
                            onClick={() => void openWorkspaceFile(filePath)}
                            className="w-full truncate rounded border border-neutral-800/70 bg-neutral-950/60 px-2 py-1 text-left font-mono text-[11px] text-neutral-300 hover:border-emerald-500/40 hover:text-emerald-300"
                          >
                            {filePath}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}

            {toolTab === 'symbols' ? (
              <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
                <div className="text-xs font-medium text-neutral-200">
                  Symbol & Definition Finder
                </div>
                <form
                  className="flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const res = (await window.api.proInvoke?.(
                      'pro:coding:symbols',
                      symbolQuery
                    )) as { symbols?: SymbolHit[] } | null
                    setSymbolHits(res?.symbols ?? [])
                  }}
                >
                  <input
                    type="text"
                    placeholder="Filter functions, classes, types, consts…"
                    value={symbolQuery}
                    onChange={(e) => setSymbolQuery(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 focus:border-emerald-500/40 focus:outline-none"
                  />
                  <Button type="submit" size="sm" variant="secondary">
                    <MagnifyingGlass className="h-3.5 w-3.5" />
                    Find
                  </Button>
                </form>
                <ul className="max-h-80 space-y-1 overflow-auto pr-1">
                  {symbolHits.map((sym, idx) => (
                    <li key={`${sym.path}-${sym.line}-${idx}`}>
                      <button
                        type="button"
                        onClick={() => void openWorkspaceFile(sym.path, sym.line)}
                        className="w-full rounded-lg border border-neutral-800/80 bg-neutral-950/70 px-2.5 py-1.5 text-left hover:border-emerald-500/40"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono text-emerald-300">
                            <span className="text-neutral-500">{sym.kind} </span>
                            {sym.symbol}
                          </span>
                          <span className="truncate font-mono text-neutral-500">
                            {sym.path}:{sym.line}
                          </span>
                        </div>
                        <div className="truncate font-mono text-[10px] text-neutral-400">
                          {sym.snippet}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {toolTab === 'runner' ? (
              <div className="space-y-3">
                <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-medium text-neutral-200">Command Runner</div>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={!runCommand.trim()}
                      onClick={() => {
                        const cmd = runCommand.trim()
                        if (!cmd || pinnedCmds.includes(cmd)) return
                        setPinnedCmds((prev) => [cmd, ...prev].slice(0, 8))
                      }}
                    >
                      <PushPin className="h-3.5 w-3.5" />
                      Pin
                    </Button>
                  </div>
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
                    <Button type="submit" size="sm" disabled={busy}>
                      <Play className="h-3.5 w-3.5" />
                      Run
                    </Button>
                  </form>
                  <div className="flex flex-wrap gap-1.5">
                    {pinnedCmds.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={busy}
                        onClick={() => void executeWorkspaceCommand(preset)}
                        className="rounded-md border border-neutral-800 bg-neutral-950 px-2 py-0.5 font-mono text-[11px] text-neutral-300 hover:border-emerald-500/40 hover:text-emerald-300"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  {cmdHistory.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-neutral-800/70 pt-2 text-[11px] text-neutral-500">
                      <span>Recent:</span>
                      {cmdHistory.slice(0, 5).map((cmd) => (
                        <button
                          key={cmd}
                          type="button"
                          onClick={() => setRunCommand(cmd)}
                          className="rounded bg-neutral-950 px-1.5 py-0.5 font-mono text-neutral-400 hover:text-emerald-300"
                        >
                          {cmd}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-medium text-neutral-200">Error Log Parser</div>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!errorLog.trim() || busy}
                      onClick={async () => {
                        const res = (await window.api.proInvoke?.(
                          'pro:coding:parse-errors',
                          errorLog
                        )) as { errors?: ParsedError[] } | null
                        setParsedErrors(res?.errors ?? [])
                      }}
                    >
                      <Bug className="h-3.5 w-3.5" />
                      Parse Errors
                    </Button>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Paste compiler or test stack trace (auto-populated on failed commands)…"
                    value={errorLog}
                    onChange={(e) => setErrorLog(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2 font-mono text-[11px] text-neutral-200 focus:border-emerald-500/40 focus:outline-none"
                  />
                  {parsedErrors.length > 0 ? (
                    <ul className="max-h-44 space-y-1.5 overflow-auto pr-1">
                      {parsedErrors.map((err, idx) => (
                        <li
                          key={`${err.file}-${err.line}-${idx}`}
                          className="rounded-lg border border-neutral-800 bg-neutral-950/70 p-2 text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-mono text-amber-300">
                              {err.file}:{err.line}:{err.col}
                            </span>
                            <button
                              type="button"
                              onClick={() => void openWorkspaceFile(err.file, err.line)}
                              className="shrink-0 text-emerald-400 hover:underline"
                            >
                              Jump to line
                            </button>
                          </div>
                          <div className="mt-0.5 text-neutral-300">{err.message}</div>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            ) : null}

            {toolTab === 'git' ? (
              <div className="space-y-3">
                <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-medium text-neutral-200">
                      Git Status & Recent Commits{' '}
                      {gitDetails?.branch ? (
                        <span className="ml-1 font-mono text-emerald-300">
                          ({gitDetails.branch})
                        </span>
                      ) : null}
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void loadGitAndPkg()}
                    >
                      Refresh
                    </Button>
                  </div>
                  {gitDetails?.changedFileEntries && gitDetails.changedFileEntries.length > 0 ? (
                    <ul className="max-h-36 space-y-1 overflow-auto pr-1">
                      {gitDetails.changedFileEntries.map((entry) => (
                        <li key={`${entry.status}:${entry.path}`}>
                          <button
                            type="button"
                            onClick={() => void openWorkspaceFile(entry.path)}
                            className="w-full truncate rounded border border-neutral-800/80 bg-neutral-950/70 px-2 py-1 text-left font-mono text-[11px] text-neutral-300 hover:border-emerald-500/40 hover:text-emerald-300"
                          >
                            <span className="mr-2 text-emerald-400">{entry.status}</span>
                            {entry.path}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-neutral-500">
                      {gitDetails?.error ?? 'No uncommitted file changes.'}
                    </p>
                  )}
                  {gitDetails?.commits && gitDetails.commits.length > 0 ? (
                    <div className="border-t border-neutral-800/70 pt-2">
                      <div className="mb-1 text-[11px] font-medium text-neutral-400">
                        Recent Commits
                      </div>
                      <ul className="max-h-28 space-y-0.5 overflow-auto font-mono text-[11px] text-neutral-400">
                        {gitDetails.commits.map((c) => (
                          <li key={c} className="truncate">
                            {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>

                <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-200">
                    <Package className="h-3.5 w-3.5" />
                    package.json Scripts & Dependencies
                  </div>
                  {pkgInfo?.ok ? (
                    <div className="space-y-2">
                      <div className="text-[11px] text-neutral-400">
                        {pkgInfo.name} v{pkgInfo.version} ·{' '}
                        {Object.keys(pkgInfo.dependencies ?? {}).length} deps ·{' '}
                        {Object.keys(pkgInfo.devDependencies ?? {}).length} devDeps
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {Object.keys(pkgInfo.scripts ?? {}).map((scriptName) => (
                          <button
                            key={scriptName}
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setToolTab('runner')
                              void executeWorkspaceCommand(`npm run ${scriptName}`)
                            }}
                            className="rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 font-mono text-[11px] text-emerald-300 hover:border-emerald-500/40"
                          >
                            ▶ {scriptName}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-neutral-500">
                      {pkgInfo?.error ?? 'Click Refresh to inspect package.json.'}
                    </p>
                  )}
                </div>
              </div>
            ) : null}

            {toolTab === 'audit' ? (
              <div className="space-y-3">
                <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-medium text-neutral-200">
                      Secret & TODO Scanner
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busy}
                        onClick={async () => {
                          const res = (await window.api.proInvoke?.('pro:coding:scan-secrets')) as {
                            ok?: boolean
                            findings?: SecretFinding[]
                            error?: string
                          } | null
                          if (res?.ok === false) {
                            setSecretFindings([])
                            setNotice(res.error ?? 'Secret scan failed.')
                            return
                          }
                          setSecretFindings(res?.findings ?? [])
                        }}
                      >
                        <ShieldWarning className="h-3.5 w-3.5" />
                        Scan Secrets
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busy}
                        onClick={async () => {
                          const res = (await window.api.proInvoke?.('pro:coding:scan-todos')) as {
                            items?: TodoItem[]
                          } | null
                          setTodoItems(res?.items ?? [])
                        }}
                      >
                        <ListChecks className="h-3.5 w-3.5" />
                        Scan TODOs
                      </Button>
                    </div>
                  </div>
                  {secretFindings.length > 0 ? (
                    <ul className="max-h-32 space-y-1 overflow-auto pr-1">
                      {secretFindings.map((f, idx) => (
                        <li key={`${f.path}-${f.line}-${idx}`}>
                          <button
                            type="button"
                            onClick={() => void openWorkspaceFile(f.path, f.line)}
                            className="w-full rounded border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-left text-[11px]"
                          >
                            <div className="font-mono text-amber-300">
                              [{f.kind}] {f.path}:{f.line}
                            </div>
                            <div className="truncate font-mono text-[10px] text-neutral-300">
                              {f.preview}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {todoItems.length > 0 ? (
                    <ul className="max-h-36 space-y-1 overflow-auto pr-1">
                      {todoItems.map((item, idx) => (
                        <li key={`${item.path}-${item.line}-${idx}`}>
                          <button
                            type="button"
                            onClick={() => void openWorkspaceFile(item.path, item.line)}
                            className="w-full rounded border border-neutral-800 bg-neutral-950/70 px-2 py-1 text-left text-[11px] hover:border-emerald-500/40"
                          >
                            <span className="font-mono text-emerald-300">
                              {item.tag} {item.path}:{item.line}
                            </span>
                            <span className="ml-2 text-neutral-400">{item.text}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <div className="space-y-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-medium text-neutral-200">Atomic Edit Planner</div>
                    <div className="flex gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={!planPath.trim() || busy}
                        onClick={async () => {
                          const res = (await window.api.proInvoke?.('pro:coding:plan-edits', [
                            { relPath: planPath.trim(), proposed: planContent }
                          ])) as { ok?: boolean; plan?: EditPlan; error?: string } | null
                          if (res?.ok && res.plan) {
                            setActivePlan(res.plan)
                            setActiveFilePath(null)
                            setIsCodeView(false)
                            setHighlightLine(null)
                            setOutputTitle(`Edit Plan Preview: ${planPath.trim()}`)
                            setOutput(
                              res.plan.operations.map((op) => op.diff).join('\n\n') || 'No diff.'
                            )
                            setNotice('Edit plan staged. Review diff before applying.')
                          } else {
                            setNotice(res?.error ?? 'Failed to create edit plan.')
                          }
                        }}
                      >
                        <Wrench className="h-3.5 w-3.5" />
                        Preview Diff
                      </Button>
                      {activePlan && !activePlan.applied ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={busy}
                          onClick={async () => {
                            const res = (await window.api.proInvoke?.(
                              'pro:coding:apply-plan',
                              activePlan.id
                            )) as { ok?: boolean; error?: string } | null
                            if (res?.ok) {
                              setActivePlan({ ...activePlan, applied: true })
                              setNotice('Applied edit plan.')
                            } else {
                              setNotice(res?.error ?? 'Failed to apply edit plan.')
                            }
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Apply
                        </Button>
                      ) : null}
                      {activePlan?.applied ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={busy}
                          onClick={async () => {
                            const res = (await window.api.proInvoke?.(
                              'pro:coding:revert-plan',
                              activePlan.id
                            )) as { ok?: boolean; error?: string } | null
                            if (res?.ok) {
                              setActivePlan({ ...activePlan, applied: false })
                              setNotice('Reverted edit plan.')
                            } else {
                              setNotice(res?.error ?? 'Failed to revert edit plan.')
                            }
                          }}
                        >
                          <ArrowCounterClockwise className="h-3.5 w-3.5" />
                          Revert
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="Relative file path (e.g. src/index.ts)"
                    value={planPath}
                    onChange={(e) => setPlanPath(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-2.5 py-1.5 font-mono text-xs text-neutral-100 focus:border-emerald-500/40 focus:outline-none"
                  />
                  <textarea
                    rows={4}
                    placeholder="Proposed file contents…"
                    value={planContent}
                    onChange={(e) => setPlanContent(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2 font-mono text-[11px] text-neutral-200 focus:border-emerald-500/40 focus:outline-none"
                  />
                </div>
              </div>
            ) : null}

            {toolTab === 'ai' ? (
              <div className="space-y-3">
                <div className="space-y-2.5 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-medium text-neutral-200">
                      Local AI Coding Assistant
                    </div>
                    <span className="truncate font-mono text-[10px] text-neutral-400">
                      {activeFilePath ? `Target: ${activeFilePath}` : 'No file open (uses git diff/errors)'}
                    </span>
                  </div>
                  <input
                    type="text"
                    placeholder="Instruction for AI Edit / Review / Fix (optional)…"
                    value={aiInstruction}
                    onChange={(e) => setAiInstruction(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100 focus:border-emerald-500/40 focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['explain', 'Explain File'],
                        ['review', 'Security & Bug Review'],
                        ['fix-error', 'Fix Errors'],
                        ['gen-tests', 'Generate Tests'],
                        ['commit-msg', 'Commit Msg (Diff)'],
                        ['edit-file', 'AI Edit → Stage Diff'],
                        ['refactor', 'AI Refactor → Stage Diff']
                      ] as const
                    ).map(([mode, label]) => (
                      <Button
                        key={mode}
                        type="button"
                        size="sm"
                        variant={mode === 'edit-file' || mode === 'refactor' ? 'default' : 'secondary'}
                        disabled={busy}
                        onClick={() => void runAiAssist(mode)}
                      >
                        <Sparkle className="h-3.5 w-3.5" />
                        {label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
                  <div className="text-xs font-medium text-neutral-200">
                    Context-Aware Prompt Assembler (@file + rules + diff)
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Describe the coding task (supports @file:src/main.ts mentions)…"
                    value={promptTask}
                    onChange={(e) => setPromptTask(e.target.value)}
                    className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-2 text-xs text-neutral-200 focus:border-emerald-500/40 focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-3 text-xs text-neutral-300">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={includeRules}
                        onChange={(e) => setIncludeRules(e.target.checked)}
                      />
                      Repo rules
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={includeGitDiff}
                        onChange={(e) => setIncludeGitDiff(e.target.checked)}
                      />
                      Git diff
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={includeErrors}
                        onChange={(e) => setIncludeErrors(e.target.checked)}
                      />
                      Last error log
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={async () => {
                        const [assembledRes, mentionRes] = await Promise.all([
                          window.api.proInvoke?.('pro:coding:assemble-prompt', {
                            task: promptTask,
                            activeFile: activeFilePath,
                            includeRules,
                            includeGitDiff,
                            errorLog: includeErrors ? errorLog : ''
                          }) as Promise<{ prompt?: string; approxTokens?: number } | null>,
                          /@[a-zA-Z0-9_./-]+/.test(promptTask)
                            ? (window.api.proInvoke?.(
                                'pro:coding:resolve-mentions',
                                promptTask
                              ) as Promise<{
                                mentions?: Array<{ tag: string; kind: string; content: string }>
                              } | null>)
                            : Promise.resolve(null)
                        ])
                        const mentionBlock =
                          mentionRes?.mentions
                            ?.map((m) => `## Mention: ${m.tag} (${m.kind})\n${m.content}`)
                            .join('\n\n') ?? ''
                        const text = [assembledRes?.prompt, mentionBlock]
                          .filter(Boolean)
                          .join('\n\n')
                        const tokens = Math.ceil(text.length / 4)
                        setActiveFilePath(null)
                        setIsCodeView(false)
                        setHighlightLine(null)
                        setOutputTitle(`Assembled Prompt (~${tokens} tokens)`)
                        setOutput(text)
                        if (text) {
                          await copyText(text, `Assembled & copied (~${tokens} tokens).`)
                        }
                      }}
                    >
                      <Sparkle className="h-3.5 w-3.5" />
                      Assemble & Copy
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-neutral-200">{outputTitle}</span>
              <div className="flex items-center gap-1.5">
                {isCodeView ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      placeholder="Find in file…"
                      value={inFileFind}
                      onChange={(e) => setInFileFind(e.target.value)}
                      className="w-32 rounded border border-neutral-800 bg-neutral-950 px-2 py-1 text-[11px] text-neutral-200 focus:border-emerald-500/40 focus:outline-none"
                    />
                    {findTerm ? (
                      <span className="text-[10px] text-neutral-400">{findMatches}</span>
                    ) : null}
                  </div>
                ) : null}
                {activeFilePath ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={activeFileTruncated}
                    title={
                      activeFileTruncated
                        ? 'Truncated preview cannot be seeded into Edit Planner.'
                        : undefined
                    }
                    onClick={() => {
                      if (activeFileTruncated) {
                        setNotice('Truncated preview cannot be seeded into Edit Planner.')
                        return
                      }
                      setActivePlan(null)
                      setPlanPath(activeFilePath)
                      setPlanContent(output)
                      setToolTab('audit')
                      setNotice(`Loaded ${activeFilePath} into Edit Planner.`)
                    }}
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Edit in Planner
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!output}
                  onClick={() => {
                    if (!output) return
                    void copyText(output, 'Copied output.')
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!output}
                  onClick={() => {
                    setOutput('')
                    setActiveFilePath(null)
                    setIsCodeView(false)
                    setHighlightLine(null)
                    setOutputTitle('Output & Code Viewer')
                  }}
                >
                  Clear
                </Button>
              </div>
            </div>

            {isCodeView ? (
              <div className="min-h-[34rem] max-h-[42rem] flex-1 overflow-auto rounded-lg border border-neutral-800 bg-neutral-950 p-2 font-mono text-[11px] leading-relaxed">
                {codeLines.map((lineText, idx) => {
                  const lineNo = idx + 1
                  const isHighlighted = highlightLine === lineNo
                  const isFindMatch = findTerm ? lineText.toLowerCase().includes(findTerm) : false
                  return (
                    <div
                      key={lineNo}
                      ref={(el) => {
                        lineRefs.current[lineNo] = el
                      }}
                      className={`flex gap-3 px-1.5 ${
                        isHighlighted
                          ? 'bg-emerald-500/20 text-emerald-100'
                          : isFindMatch
                            ? 'bg-amber-500/15 text-amber-100'
                            : 'text-neutral-300'
                      }`}
                    >
                      <span className="w-10 shrink-0 select-none text-right text-neutral-600">
                        {lineNo}
                      </span>
                      <span className="whitespace-pre-wrap break-all">{lineText || ' '}</span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <pre className="min-h-[34rem] max-h-[42rem] flex-1 overflow-auto whitespace-pre-wrap rounded-lg border border-neutral-800 bg-neutral-950 p-3 font-mono text-[11px] leading-relaxed text-neutral-300">
                {output ||
                  'Bind a workspace to search files, inspect symbols, run commands, review Git diffs, scan secrets/TODOs, assemble prompts, or preview atomic edits.'}
              </pre>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  )
}
