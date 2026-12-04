import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useState } from 'react'
import { MagnifyingGlass } from '@phosphor-icons/react'
import type { ProViewContext } from '@offgrid/core/renderer/src/bootstrap/proView'
import type { SearchHit } from '@offgrid/core/renderer/src/types'
import { PageShell } from '@renderer/components/PageShell'

export function SearchScreen({ ctx }: { ctx: ProViewContext }): React.JSX.Element {
  const [hits, setHits] = useState<SearchHit[]>([])
  const [sources, setSources] = useState<Array<{ source: string; count: number }>>([])
  const [loading, setLoading] = useState(false)

  const runSearch = useCallback(async (): Promise<void> => {
    setLoading(true)
    try {
      const [results, srcList] = await Promise.all([
        availableDesktopApi()
          .universalSearch?.(ctx.searchQuery, {
            limit: 50,
            semantic: true,
            sources: ctx.searchSources.length > 0 ? ctx.searchSources : undefined,
            sort: ctx.searchSort
          })
          .catch(() => []),
        availableDesktopApi()
          .searchSources?.()
          .catch(() => [])
      ])
      setHits(Array.isArray(results) ? (results as SearchHit[]) : [])
      setSources(
        Array.isArray(srcList) ? (srcList as Array<{ source: string; count: number }>) : []
      )
    } finally {
      setLoading(false)
    }
  }, [ctx.searchQuery, ctx.searchSources, ctx.searchSort])

  useEffect(() => {
    const id = setTimeout(() => void runSearch(), 120)
    return () => clearTimeout(id)
  }, [runSearch])

  const toggleSource = (source: string): void => {
    if (ctx.searchSources.includes(source)) {
      ctx.onSearchSourcesChange(ctx.searchSources.filter((s) => s !== source))
    } else {
      ctx.onSearchSourcesChange([...ctx.searchSources, source])
    }
  }

  return (
    <PageShell
      title="Search"
      description="Unified semantic and keyword search across everything on this device."
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              type="text"
              placeholder="Search everything…"
              value={ctx.searchQuery}
              onChange={(e) => ctx.onSearchQueryChange(e.target.value)}
              className="w-full rounded-lg border border-neutral-800 bg-neutral-900/60 py-2 pl-9 pr-3 text-sm text-neutral-100 placeholder:text-neutral-500"
            />
          </div>
          <select
            aria-label="Sort results"
            value={ctx.searchSort}
            onChange={(e) =>
              ctx.onSearchSortChange(e.target.value as 'relevance' | 'recency' | 'match')
            }
            className="rounded-lg border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-200"
          >
            <option value="relevance">Relevance</option>
            <option value="recency">Most recent</option>
            <option value="match">Exact match</option>
          </select>
        </div>

        {sources.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {sources.slice(0, 12).map((s) => {
              const active = ctx.searchSources.includes(s.source)
              return (
                <button
                  key={s.source}
                  type="button"
                  onClick={() => toggleSource(s.source)}
                  className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                    active
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {s.source} ({s.count})
                </button>
              )
            })}
          </div>
        ) : null}

        {loading ? (
          <p className="text-sm text-neutral-500">Searching…</p>
        ) : hits.length === 0 ? (
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-8 text-center text-sm text-neutral-500">
            No matching results.
          </div>
        ) : (
          <ul className="space-y-2">
            {hits.map((hit, idx) => (
              <li key={`${hit.key}-${idx}`}>
                <button
                  type="button"
                  onClick={() => ctx.onOpenHit(hit)}
                  className="flex w-full flex-col gap-1 rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5 text-left transition-colors hover:border-neutral-700"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-neutral-100">
                      {hit.title || hit.snippet || hit.kind}
                    </span>
                    <span className="rounded-full bg-neutral-800 px-2 py-0.5 text-[11px] text-neutral-400">
                      {hit.surface || hit.kind}
                    </span>
                  </div>
                  {hit.snippet ? (
                    <p className="line-clamp-2 text-xs text-neutral-400">{hit.snippet}</p>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageShell>
  )
}
