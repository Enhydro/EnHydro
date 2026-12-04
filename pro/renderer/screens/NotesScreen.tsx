import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useState } from 'react'
import { FolderOpen, Note, Plus, Trash } from '@phosphor-icons/react'
import type { ProViewContext } from '@offgrid/core/renderer/src/bootstrap/proView'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'

interface NoteSummary {
  path: string
  title: string
  excerpt: string
  tags: string[]
  updatedAt: number
}

export function NotesScreen({ ctx }: { ctx: ProViewContext }): React.JSX.Element {
  const [notes, setNotes] = useState<NoteSummary[]>([])
  const [vaultDir, setVaultDir] = useState('')
  const [activePath, setActivePath] = useState<string | null>(ctx.navigationSubroute)
  const [content, setContent] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [creating, setCreating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  const loadList = useCallback(async (): Promise<void> => {
    try {
      const [list, dir] = await Promise.all([
        window.api.proInvoke?.('notes:list').catch(() => []),
        window.api.proInvoke?.('notes:vault-dir:get').catch(() => '')
      ])
      setNotes(Array.isArray(list) ? (list as NoteSummary[]) : [])
      setVaultDir(typeof dir === 'string' ? dir : '')
    } finally {
      setLoading(false)
    }
  }, [])

  const openNote = useCallback(
    async (relPath: string): Promise<void> => {
      setActivePath(relPath)
      ctx.setNavigationSubroute(relPath)
      const res = (await window.api.proInvoke?.('notes:read', relPath).catch(() => null)) as {
        content?: string
      } | null
      setContent(res?.content ?? '')
    },
    [ctx]
  )

  useEffect(() => {
    void loadList()
  }, [loadList])

  useEffect(() => {
    if (ctx.navigationSubroute) {
      void openNote(ctx.navigationSubroute)
    }
  }, [ctx.navigationSubroute, openNote])

  const saveCurrent = async (): Promise<void> => {
    if (!activePath) return
    setSaving(true)
    try {
      await window.api.proInvoke?.('notes:save', activePath, content)
      await loadList()
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageShell
      title="Notes"
      description={
        vaultDir ? `Markdown library · ${vaultDir}` : 'Your notes as plain Markdown files.'
      }
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              const chosen = await availableDesktopApi().pickLocalFolder?.({
                title: 'Choose Notes / Obsidian folder',
                defaultPath: vaultDir || undefined
              })
              if (typeof chosen === 'string' && chosen) {
                await window.api.proInvoke?.('notes:vault-dir:set', chosen)
                setActivePath(null)
                setContent('')
                await loadList()
              }
            }}
          >
            <FolderOpen className="h-4 w-4" />
            Open folder
          </Button>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" />
            New note
          </Button>
        </div>
      }
    >
      {creating ? (
        <form
          className="mb-4 flex max-w-md gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            const name = newTitle.trim()
            if (!name) return
            const rel = name.endsWith('.md') ? name : `${name}.md`
            await window.api.proInvoke?.('notes:save', rel, `# ${name.replace(/\.md$/i, '')}\n\n`)
            setNewTitle('')
            setCreating(false)
            await loadList()
            await openNote(rel)
          }}
        >
          <input
            type="text"
            placeholder="Note path (e.g. Work/Plan.md)"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="flex-1 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-sm text-neutral-100"
          />
          <Button type="submit" size="sm">
            Create
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setCreating(false)}>
            Cancel
          </Button>
        </form>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-1.5">
          {loading ? (
            <p className="text-xs text-neutral-500">Loading notes…</p>
          ) : notes.length === 0 ? (
            <p className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-4 text-xs text-neutral-500">
              No Markdown notes yet. Create one or open an existing Obsidian folder.
            </p>
          ) : (
            notes.map((n) => (
              <button
                key={n.path}
                type="button"
                onClick={() => void openNote(n.path)}
                className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                  activePath === n.path
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-neutral-100'
                    : 'border-neutral-800 bg-neutral-900/40 text-neutral-300 hover:border-neutral-700'
                }`}
              >
                <Note className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-500" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium">{n.title}</div>
                  <div className="truncate text-[11px] text-neutral-500">{n.path}</div>
                </div>
              </button>
            ))
          )}
        </aside>

        <section className="flex flex-col gap-3 rounded-xl border border-neutral-800 bg-neutral-900/40 p-4">
          {activePath ? (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-neutral-800 pb-3">
                <span className="font-mono text-xs text-neutral-400">{activePath}</span>
                <div className="flex gap-2">
                  <Button size="sm" disabled={saving} onClick={() => void saveCurrent()}>
                    {saving ? 'Saving…' : 'Save'}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await window.api.proInvoke?.('notes:delete', activePath)
                      setActivePath(null)
                      setContent('')
                      ctx.setNavigationSubroute(null)
                      await loadList()
                    }}
                  >
                    <Trash className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
              <textarea
                aria-label="Note editor"
                rows={18}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full flex-1 resize-y rounded-lg border border-neutral-800 bg-neutral-950/70 p-3 font-mono text-sm text-neutral-100 focus:border-emerald-500/40 focus:outline-none"
              />
            </>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-neutral-500">
              Select a note or create a new Markdown file.
            </div>
          )}
        </section>
      </div>
    </PageShell>
  )
}
