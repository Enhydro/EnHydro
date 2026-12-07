import { useCallback, useEffect, useState } from 'react'
import { ArrowCounterClockwise, Check, PenNib, Plus, Sparkle, X } from '@phosphor-icons/react'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'

interface ScribeIssue {
  id: string
  from: number
  to: number
  message: string
  suggestions?: string[]
  category?: string
}

interface ScribeCheckResult {
  issues: ScribeIssue[]
  score?: { overall?: number; clarity?: number; correctness?: number }
}

interface HumanScoreDto {
  score: number
  flags: string[]
  sentenceCount: number
  avgSentenceWords: number
}

interface HumanizerModelStatusDto {
  downloaded: boolean
  downloading: boolean
  activeVariant: 'Q4_K_M' | 'IQ3_XXS-QAT' | 'IQ2_XS-QAT'
  installedVariants: Array<'Q4_K_M' | 'IQ3_XXS-QAT' | 'IQ2_XS-QAT'>
  modelPath: string | null
  bytesDownloaded: number
  totalBytes: number
  progress: number
  error: string | null
  repoUrl: string
}

interface HumanizeResultDto {
  ok: boolean
  output: string
  originalScore: number
  humanizedScore: number
  flagsRemoved: string[]
  remainingFlags: string[]
  needsDownload?: boolean
  error?: string
}

export function ScribeScreen(): React.JSX.Element {
  const [text, setText] = useState('')
  const [result, setResult] = useState<ScribeCheckResult | null>(null)
  const [dictionary, setDictionary] = useState<string[]>([])
  const [newWord, setNewWord] = useState('')
  const [checking, setChecking] = useState(false)
  const [humanScore, setHumanScore] = useState<HumanScoreDto | null>(null)
  const [humanTone, setHumanTone] = useState<'balanced' | 'casual' | 'professional'>('balanced')
  const [humanStrength, setHumanStrength] = useState<'light' | 'medium' | 'strong'>('medium')
  const [humanizing, setHumanizing] = useState(false)
  const [humanPreview, setHumanPreview] = useState<HumanizeResultDto | null>(null)
  const [undoText, setUndoText] = useState<string | null>(null)
  const [modelStatus, setModelStatus] = useState<HumanizerModelStatusDto | null>(null)
  const [selectedVariant, setSelectedVariant] = useState<'Q4_K_M' | 'IQ3_XXS-QAT' | 'IQ2_XS-QAT'>(
    'Q4_K_M'
  )

  const loadDictionary = useCallback(async (): Promise<void> => {
    const words = await window.api.proInvoke?.('scribe:dictionary:list').catch(() => [])
    setDictionary(Array.isArray(words) ? (words as string[]) : [])
  }, [])

  useEffect(() => {
    void loadDictionary()
    void window.api
      .proInvoke?.('scribe:humanizer:status')
      .then((res) => {
        if (res && typeof res === 'object') {
          const st = res as HumanizerModelStatusDto
          setModelStatus(st)
          setSelectedVariant(st.activeVariant)
        }
      })
      .catch(() => {})
    const off = window.api.proOn?.('scribe:humanizer:download-progress', (payload) => {
      if (payload && typeof payload === 'object') {
        setModelStatus(payload as HumanizerModelStatusDto)
      }
    })
    return () => {
      if (typeof off === 'function') off()
    }
  }, [loadDictionary])

  const runCheck = useCallback(async (input: string): Promise<void> => {
    if (!input.trim()) {
      setResult(null)
      setHumanScore(null)
      return
    }
    setChecking(true)
    try {
      const [res, hScore] = await Promise.all([
        window.api.proInvoke?.('scribe:check', input).catch(() => null) as Promise<
          ScribeCheckResult | null
        >,
        window.api.proInvoke?.('scribe:humanize-score', input).catch(() => null) as Promise<
          HumanScoreDto | null
        >
      ])
      setResult(res)
      setHumanScore(hScore)
    } finally {
      setChecking(false)
    }
  }, [])

  useEffect(() => {
    const id = setTimeout(() => void runCheck(text), 250)
    return () => clearTimeout(id)
  }, [text, runCheck])

  const applySuggestion = (issue: ScribeIssue, replacement: string): void => {
    const next = text.slice(0, issue.from) + replacement + text.slice(issue.to)
    setText(next)
  }

  return (
    <PageShell
      title="Scribe"
      description="On-device grammar, spelling, clarity, and tone assistant."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-800 bg-neutral-900/40 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-neutral-200">AI Humanizer</span>
              {modelStatus?.downloaded ? (
                <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                  12B Model Ready ({modelStatus.activeVariant})
                </span>
              ) : (
                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                  HF Model Not Downloaded
                </span>
              )}
              {humanScore ? (
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                    humanScore.score >= 80
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : humanScore.score >= 55
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                        : 'border-red-500/30 bg-red-500/10 text-red-300'
                  }`}
                >
                  Human Score: {humanScore.score}%
                </span>
              ) : null}
              {humanScore && humanScore.flags.length > 0 ? (
                <span className="text-[11px] text-neutral-400">
                  {humanScore.flags.length} AI pattern{humanScore.flags.length === 1 ? '' : 's'}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                aria-label="Humanizer tone"
                value={humanTone}
                onChange={(e) =>
                  setHumanTone(e.target.value as 'balanced' | 'casual' | 'professional')
                }
                className="rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-200"
              >
                <option value="balanced">Balanced</option>
                <option value="casual">Casual</option>
                <option value="professional">Professional</option>
              </select>
              <select
                aria-label="Humanizer strength"
                value={humanStrength}
                onChange={(e) => setHumanStrength(e.target.value as 'light' | 'medium' | 'strong')}
                className="rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-200"
              >
                <option value="light">Light</option>
                <option value="medium">Medium</option>
                <option value="strong">Strong</option>
              </select>
              {undoText !== null ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setText(undoText)
                    setUndoText(null)
                  }}
                >
                  <ArrowCounterClockwise className="h-3.5 w-3.5" />
                  Undo
                </Button>
              ) : null}
              <Button
                size="sm"
                disabled={humanizing || !text.trim()}
                onClick={async () => {
                  setHumanizing(true)
                  try {
                    const res = (await window.api
                      .proInvoke?.('scribe:humanize', {
                        text,
                        tone: humanTone,
                        strength: humanStrength
                      })
                      .catch(() => null)) as HumanizeResultDto | null
                    if (res) setHumanPreview(res)
                  } finally {
                    setHumanizing(false)
                  }
                }}
              >
                <Sparkle className="h-3.5 w-3.5" />
                {humanizing ? 'Humanizing…' : 'Humanize'}
              </Button>
            </div>
          </div>

          {modelStatus && !modelStatus.downloaded ? (
            <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-medium text-amber-200">
                    Download Humanizer Model (Hugging Face)
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    Uses dedicated <span className="font-mono">jialinyyzz/humanizer-GGUF</span>{' '}
                    12B model locally for human-like rewrites.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Humanizer model quantization"
                    disabled={modelStatus.downloading}
                    value={selectedVariant}
                    onChange={(e) => {
                      const v = e.target.value as 'Q4_K_M' | 'IQ3_XXS-QAT' | 'IQ2_XS-QAT'
                      setSelectedVariant(v)
                      void window.api.proInvoke?.('scribe:humanizer:set-variant', v)
                    }}
                    className="rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-200"
                  >
                    <option value="Q4_K_M">Q4_K_M · 7.1 GB (Recommended)</option>
                    <option value="IQ3_XXS-QAT">IQ3_XXS-QAT · 5.2 GB</option>
                    <option value="IQ2_XS-QAT">IQ2_XS-QAT · 3.63 GB</option>
                  </select>
                  {modelStatus.downloading ? (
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
                        void window.api.proInvoke?.('scribe:humanizer:download', selectedVariant)
                      }
                    >
                      Download from Hugging Face
                    </Button>
                  )}
                </div>
              </div>
              {modelStatus.downloading ? (
                <div className="space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
                    <div
                      className="h-full bg-emerald-400 transition-all"
                      style={{ width: `${modelStatus.progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-neutral-400">
                    <span>Downloading {selectedVariant}…</span>
                    <span>
                      {(modelStatus.bytesDownloaded / 1024 ** 3).toFixed(2)} /{' '}
                      {(modelStatus.totalBytes / 1024 ** 3).toFixed(2)} GB ({modelStatus.progress}%)
                    </span>
                  </div>
                </div>
              ) : null}
              {modelStatus.error ? (
                <p className="text-[11px] text-red-400">{modelStatus.error}</p>
              ) : null}
            </div>
          ) : null}

          {humanPreview ? (
            <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-neutral-950/80 p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-emerald-300">
                  {humanPreview.ok
                    ? `Humanized (${humanPreview.originalScore}% → ${humanPreview.humanizedScore}%)`
                    : 'Humanizer notice'}
                </span>
                <button
                  type="button"
                  aria-label="Dismiss humanizer preview"
                  onClick={() => setHumanPreview(null)}
                  className="text-neutral-500 hover:text-neutral-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {humanPreview.error ? (
                <p className="text-red-400">{humanPreview.error}</p>
              ) : (
                <>
                  {humanPreview.flagsRemoved.length > 0 ? (
                    <p className="text-neutral-400">
                      Removed: {humanPreview.flagsRemoved.join(', ')}
                    </p>
                  ) : null}
                  <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg border border-neutral-800 bg-neutral-900/60 p-2.5 font-sans text-xs text-neutral-100">
                    {humanPreview.output}
                  </pre>
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setHumanPreview(null)}>
                      Dismiss
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setUndoText(text)
                        setText(humanPreview.output)
                        setHumanPreview(null)
                      }}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Apply to editor
                    </Button>
                  </div>
                </>
              )}
            </div>
          ) : null}

          <textarea
            aria-label="Writing editor"
            rows={14}
            placeholder="Write or paste text here to check spelling, grammar, and clarity locally…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-xl border border-neutral-800 bg-neutral-900/50 p-4 text-sm leading-relaxed text-neutral-100 placeholder:text-neutral-500 focus:border-emerald-500/40 focus:outline-none"
          />
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>{text.trim() ? text.trim().split(/\s+/).length : 0} words</span>
            <span>
              {checking ? 'Checking…' : result ? `${result.issues.length} suggestions` : 'Ready'}
            </span>
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-neutral-500">
              <PenNib className="h-4 w-4 text-emerald-400" />
              Suggestions
            </div>
            {!result || result.issues.length === 0 ? (
              <p className="text-xs text-neutral-500">
                {text.trim() ? 'Looks clear and clean.' : 'Start typing to see live suggestions.'}
              </p>
            ) : (
              <ul className="space-y-2">
                {result.issues.map((issue, idx) => (
                  <li
                    key={`${issue.id}-${idx}`}
                    className="rounded-lg border border-neutral-800 bg-neutral-950/60 p-3 space-y-2 text-xs"
                  >
                    <div className="text-neutral-200">{issue.message}</div>
                    {issue.suggestions && issue.suggestions.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {issue.suggestions.slice(0, 3).map((sug) => (
                          <Button
                            key={sug}
                            size="sm"
                            variant="secondary"
                            onClick={() => applySuggestion(issue, sug)}
                          >
                            <Check className="h-3 w-3" />
                            {sug}
                          </Button>
                        ))}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-4 space-y-3">
            <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              Personal dictionary
            </h2>
            <form
              className="flex gap-2"
              onSubmit={async (e) => {
                e.preventDefault()
                if (!newWord.trim()) return
                await window.api.proInvoke?.('scribe:dictionary:add', newWord.trim())
                setNewWord('')
                await loadDictionary()
                void runCheck(text)
              }}
            >
              <input
                type="text"
                placeholder="Add name or term…"
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                className="flex-1 rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-1.5 text-xs text-neutral-100"
              />
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </form>
            {dictionary.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {dictionary.map((word) => (
                  <span
                    key={word}
                    className="inline-flex items-center gap-1 rounded-full border border-neutral-700 bg-neutral-950 px-2.5 py-0.5 text-xs text-neutral-300"
                  >
                    {word}
                    <button
                      type="button"
                      aria-label={`Remove ${word}`}
                      onClick={async () => {
                        await window.api.proInvoke?.('scribe:dictionary:remove', word)
                        await loadDictionary()
                      }}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}
          </section>
        </aside>
      </div>
    </PageShell>
  )
}
