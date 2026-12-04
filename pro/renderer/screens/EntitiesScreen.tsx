import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Check, GitMerge, Trash } from '@phosphor-icons/react'
import type { ProViewContext } from '@offgrid/core/renderer/src/bootstrap/proView'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'

interface EntitySummary {
  id: number
  name: string
  type: string
  summary: string | null
  hidden: boolean
  confirmed: boolean
  suggested: boolean
  observationCount: number
}

interface EntityRecord {
  entity: EntitySummary
  observations: Array<{ id: number; summary: string; surface: string; ts: string }>
  aliases: Array<{ id: number; kind: string; value: string }>
  actions: Array<{ id: number; text: string; status: string }>
  related: Array<{ id: number; name: string; type: string }>
}

export function EntitiesScreen({ ctx }: { ctx: ProViewContext }): React.JSX.Element {
  const [entities, setEntities] = useState<EntitySummary[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(ctx.selectedEntityId)
  const [record, setRecord] = useState<EntityRecord | null>(null)
  const [showSuggested, setShowSuggested] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const [mergeOpen, setMergeOpen] = useState(false)
  const [mergeQuery, setMergeQuery] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const validEntityTabs = [
    'all',
    'people',
    'projects',
    'companies',
    'topics',
    'places',
    'objects'
  ] as const
  type EntityTab = (typeof validEntityTabs)[number]
  const normalizeEntityTab = (sub?: string | null): EntityTab =>
    validEntityTabs.includes(sub as EntityTab) ? (sub as EntityTab) : 'all'
  const [entityTab, setEntityTab] = useState<EntityTab>(() =>
    normalizeEntityTab(ctx.navigationSubroute)
  )
  const [exportStatus, setExportStatus] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const sub = ctx.navigationSubroute
    const next = normalizeEntityTab(sub)
    setEntityTab(next)
    if (sub && next === 'all' && sub !== 'all') ctx.setNavigationSubroute(null)
  }, [ctx.navigationSubroute, ctx])

  const loadList = useCallback(async (): Promise<void> => {
    try {
      const list = await availableDesktopApi()
        .crmListEntities?.()
        .catch(() => [])
      setEntities(Array.isArray(list) ? (list as EntitySummary[]) : [])
    } finally {
      setLoading(false)
    }
  }, [])

  const loadRecord = useCallback(async (id: number): Promise<void> => {
    const rec = await availableDesktopApi()
      .crmEntityRecord?.(id)
      .catch(() => null)
    setRecord((rec as EntityRecord | null) ?? null)
  }, [])

  useEffect(() => {
    void loadList()
    const off = availableDesktopApi().onCrmChanged?.(() => {
      void loadList()
      if (selectedId) void loadRecord(selectedId)
    })
    return () => off?.()
  }, [loadList, loadRecord, selectedId])

  useEffect(() => {
    if (ctx.selectedEntityId && ctx.selectedEntityId !== selectedId) {
      setSelectedId(ctx.selectedEntityId)
    }
  }, [ctx.selectedEntityId, selectedId])

  useEffect(() => {
    if (selectedId) {
      setConfirmDelete(false)
      setMergeOpen(false)
      void loadRecord(selectedId)
    } else {
      setRecord(null)
    }
  }, [selectedId, loadRecord])

  const suggestedList = useMemo(() => entities.filter((e) => !e.hidden && e.suggested), [entities])
  const archivedList = useMemo(() => entities.filter((e) => e.hidden), [entities])
  const visiblePeople = useMemo(
    () =>
      entities.filter(
        (e) =>
          !e.hidden &&
          !e.suggested &&
          (e.type.toLowerCase() === 'person' || e.type.toLowerCase() === 'unknown')
      ),
    [entities]
  )
  const otherEntities = useMemo(
    () =>
      entities.filter(
        (e) =>
          !e.hidden &&
          !e.suggested &&
          e.type.toLowerCase() !== 'person' &&
          e.type.toLowerCase() !== 'unknown'
      ),
    [entities]
  )

  const mergeCandidates = useMemo(() => {
    const q = mergeQuery.trim().toLowerCase()
    return entities.filter(
      (e) => e.id !== selectedId && !e.hidden && (!q || e.name.toLowerCase().includes(q))
    )
  }, [entities, mergeQuery, selectedId])

  if (selectedId && record) {
    const entity = record.entity
    return (
      <PageShell title={entity.name} eyebrow={entity.type}>
        <article aria-label={`${entity.name} dossier`} className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedId(null)
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to entities
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  ctx.onNavigate({ view: 'replay' } as Parameters<ProViewContext['onNavigate']>[0])
                }
              >
                Open in Replay
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  const md = [
                    `# ${entity.name} (${entity.type})`,
                    '',
                    entity.summary || '',
                    '',
                    '## Evidence',
                    ...record.observations.map((o) => `- [${o.surface}] ${o.summary}`)
                  ].join('\n')
                  await window.api.proInvoke?.('pro:export:content', {
                    filename: `entity-${entity.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`,
                    content: md,
                    toNotes: true
                  })
                  setExportStatus(`Exported ${entity.name} dossier to Notes.`)
                }}
              >
                Export to Notes
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setMergeOpen(true)}>
                <GitMerge className="h-4 w-4" />
                Merge into another entity
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  await availableDesktopApi().crmSetHidden?.(entity.id, true)
                  setSelectedId(null)
                  await loadList()
                }}
              >
                Archive
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setConfirmDelete(true)}>
                <Trash className="h-4 w-4" />
                Delete
              </Button>
            </div>
          </div>

          {confirmDelete ? (
            <div
              role="group"
              aria-label={`Delete ${entity.name}?`}
              className="flex items-center justify-between gap-3 rounded-xl border border-red-800/60 bg-red-950/30 p-4"
            >
              <span className="text-sm text-red-200">
                Permanently delete {entity.name} and its links?
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={async () => {
                    await availableDesktopApi().deleteEntity?.(entity.id)
                    setSelectedId(null)
                    await loadList()
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          ) : null}

          {mergeOpen ? (
            <div
              role="dialog"
              aria-label={`Merge ${entity.name} into another entity`}
              className="rounded-xl border border-neutral-700 bg-neutral-900 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-neutral-100">Merge {entity.name} into</h2>
                <Button size="sm" variant="ghost" onClick={() => setMergeOpen(false)}>
                  Cancel
                </Button>
              </div>
              <input
                type="text"
                placeholder="Search the survivor entity…"
                value={mergeQuery}
                onChange={(e) => setMergeQuery(e.target.value)}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100"
              />
              <ul className="max-h-48 space-y-1 overflow-y-auto">
                {mergeCandidates.map((cand) => (
                  <li key={cand.id}>
                    <button
                      type="button"
                      onClick={async () => {
                        await availableDesktopApi().crmMergeEntities?.(cand.id, entity.id)
                        setMergeOpen(false)
                        setSelectedId(cand.id)
                        await loadList()
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-neutral-200 hover:bg-neutral-800"
                    >
                      <span>{cand.name}</span>
                      <span className="text-xs text-neutral-500">{cand.type}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {entity.summary ? (
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-4 text-sm text-neutral-300">
              {entity.summary}
            </div>
          ) : null}

          <section className="space-y-2">
            <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              Evidence & observations ({record.observations.length})
            </h2>
            {record.observations.length === 0 ? (
              <p className="text-xs text-neutral-500">No observations recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {record.observations.map((obs) => (
                  <li
                    key={obs.id}
                    className="rounded-lg border border-neutral-800 bg-neutral-900/40 p-3 text-xs text-neutral-200"
                  >
                    <p>{obs.summary}</p>
                    <p className="mt-1 text-neutral-500">
                      {obs.surface} · {obs.ts}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </article>
      </PageShell>
    )
  }

  return (
    <PageShell
      title="Entities"
      description="People, projects, and organizations from your private work graph."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={showSuggested ? 'default' : 'secondary'}
            size="sm"
            aria-pressed={showSuggested}
            onClick={() => setShowSuggested((v) => !v)}
          >
            Suggested ({suggestedList.length})
          </Button>
          {archivedList.length > 0 || showArchived ? (
            <Button variant="secondary" size="sm" onClick={() => setShowArchived((v) => !v)}>
              {showArchived ? 'Hide archived' : `Show archived (${archivedList.length})`}
            </Button>
          ) : null}
        </div>
      }
    >
      {exportStatus ? (
        <div
          role="status"
          className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
        >
          {exportStatus}
        </div>
      ) : null}

      <div role="radiogroup" aria-label="Entity filter" className="mb-4 flex flex-wrap gap-1.5">
        {(
          [
            ['all', 'All'],
            ['people', 'People'],
            ['projects', 'Projects'],
            ['companies', 'Companies'],
            ['topics', 'Topics'],
            ['places', 'Places'],
            ['objects', 'Objects']
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            role="radio"
            aria-checked={entityTab === val}
            onClick={() => {
              setEntityTab(val)
              ctx.setNavigationSubroute(val === 'all' ? null : val)
            }}
            className={`rounded-lg border px-3 py-1 text-xs ${
              entityTab === val
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-neutral-800 bg-neutral-900/40 text-neutral-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-neutral-500">Loading entities…</p>
      ) : (
        <div className="space-y-6">
          {showSuggested ? (
            <section className="space-y-2">
              <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                Suggested entities
              </h2>
              {suggestedList.length === 0 ? (
                <p className="text-xs text-neutral-500">No suggested entities.</p>
              ) : (
                <ul className="space-y-2">
                  {suggestedList.map((e) => (
                    <li
                      key={e.id}
                      className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900/40 px-4 py-3"
                    >
                      <div>
                        <div className="text-sm font-medium text-neutral-100">{e.name}</div>
                        <div className="text-xs text-neutral-500">
                          {e.type} · {e.observationCount} mentions
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={async () => {
                          await window.api.proInvoke?.('crm:confirm-entity', e.id)
                          await loadList()
                        }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Confirm
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}

          {showArchived ? (
            <section className="space-y-2">
              <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                Archived entities
              </h2>
              <ul className="space-y-2">
                {archivedList.map((e) => (
                  <li
                    key={e.id}
                    className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900/30 px-4 py-3"
                  >
                    <span className="text-sm text-neutral-300">{e.name}</span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        await availableDesktopApi().crmSetHidden?.(e.id, false)
                        await loadList()
                      }}
                    >
                      Unhide
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="space-y-2">
            <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500">
              People
            </h2>
            <table
              aria-label="Person entities"
              className="w-full border-collapse text-left text-sm"
            >
              <thead>
                <tr className="border-b border-neutral-800 text-xs text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Mentions</th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {visiblePeople.map((person) => (
                  <tr key={person.id} className="border-b border-neutral-900">
                    <td className="py-2.5 pr-4 font-medium text-neutral-100">{person.name}</td>
                    <td className="py-2.5 pr-4 text-xs text-neutral-500">
                      {person.observationCount}
                    </td>
                    <td className="py-2.5 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        aria-label={`Open ${person.name}`}
                        onClick={() => {
                          setSelectedId(person.id)
                          ctx.onSelectEntity(person.id)
                        }}
                      >
                        Open
                      </Button>
                    </td>
                  </tr>
                ))}
                {visiblePeople.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-6 text-center text-xs text-neutral-500">
                      No people recorded yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </section>

          {otherEntities.length > 0 ? (
            <section className="space-y-2">
              <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                Projects & Organizations
              </h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {otherEntities.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Open ${item.name}`}
                    onClick={() => {
                      setSelectedId(item.id)
                      ctx.onSelectEntity(item.id)
                    }}
                    className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900/40 px-4 py-3 text-left hover:border-neutral-700"
                  >
                    <div>
                      <div className="text-sm font-medium text-neutral-100">{item.name}</div>
                      <div className="text-xs text-neutral-500">{item.type}</div>
                    </div>
                    <span className="text-xs text-neutral-500">{item.observationCount}</span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </PageShell>
  )
}
