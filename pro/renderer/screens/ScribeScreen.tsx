import { useCallback, useEffect, useState } from 'react'
import { Check, PenNib, Plus, X } from '@phosphor-icons/react'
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

export function ScribeScreen(): React.JSX.Element {
  const [text, setText] = useState('')
  const [result, setResult] = useState<ScribeCheckResult | null>(null)
  const [dictionary, setDictionary] = useState<string[]>([])
  const [newWord, setNewWord] = useState('')
  const [checking, setChecking] = useState(false)

  const loadDictionary = useCallback(async (): Promise<void> => {
    const words = await window.api.proInvoke?.('scribe:dictionary:list').catch(() => [])
    setDictionary(Array.isArray(words) ? (words as string[]) : [])
  }, [])

  useEffect(() => {
    void loadDictionary()
  }, [loadDictionary])

  const runCheck = useCallback(async (input: string): Promise<void> => {
    if (!input.trim()) {
      setResult(null)
      return
    }
    setChecking(true)
    try {
      const res = (await window.api
        .proInvoke?.('scribe:check', input)
        .catch(() => null)) as ScribeCheckResult | null
      setResult(res)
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
