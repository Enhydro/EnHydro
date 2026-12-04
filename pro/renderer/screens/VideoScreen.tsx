import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useState } from 'react'
import { DownloadSimple, FilmStrip, Plus, Trash } from '@phosphor-icons/react'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'

interface VideoStory {
  id: string
  title: string
  prompt: string
  status: string
  createdAt: number
}

interface GeneratedVideo {
  path: string
  name: string
  mtime: number
}

export function VideoScreen(): React.JSX.Element {
  const [stories, setStories] = useState<VideoStory[]>([])
  const [videos, setVideos] = useState<GeneratedVideo[]>([])
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (): Promise<void> => {
    try {
      const [s, v] = await Promise.all([
        window.api.proInvoke?.('video:stories:list').catch(() => []),
        availableDesktopApi()
          .listGeneratedVideos?.()
          .catch(() => [])
      ])
      setStories(Array.isArray(s) ? (s as VideoStory[]) : [])
      setVideos(Array.isArray(v) ? (v as GeneratedVideo[]) : [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <PageShell
      title="Video"
      description="Turn one sentence into a storyboard and narrated short film, rendered on your device."
    >
      <div className="space-y-6">
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!prompt.trim()) return
            await window.api.proInvoke?.('video:stories:create', prompt.trim())
            setPrompt('')
            await load()
          }}
        >
          <input
            type="text"
            placeholder="Describe a short film or scene…"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="flex-1 rounded-lg border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
          />
          <Button type="submit" size="sm">
            <Plus className="h-4 w-4" />
            New story
          </Button>
        </form>

        {loading ? (
          <p className="text-sm text-neutral-500">Loading video studio…</p>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="space-y-3">
              <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                Stories ({stories.length})
              </h2>
              {stories.length === 0 ? (
                <p className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-6 text-xs text-neutral-500">
                  No film stories yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {stories.map((story) => (
                    <li
                      key={story.id}
                      className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-neutral-100">
                          {story.title}
                        </div>
                        <div className="text-xs text-neutral-500">{story.status}</div>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await window.api.proInvoke?.('video:stories:delete', story.id)
                          await load()
                        }}
                      >
                        <Trash className="h-3.5 w-3.5" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                Rendered clips ({videos.length})
              </h2>
              {videos.length === 0 ? (
                <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-6 text-center text-xs text-neutral-500">
                  <FilmStrip className="mx-auto mb-2 h-5 w-5 text-neutral-600" />
                  No rendered clips yet.
                </div>
              ) : (
                <ul className="space-y-2">
                  {videos.map((v) => (
                    <li
                      key={v.path}
                      className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900/40 p-3.5"
                    >
                      <span className="truncate text-sm text-neutral-200">{v.name}</span>
                      <div className="flex gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            void availableDesktopApi().exportGeneratedVideo?.(v.path, v.name)
                          }
                        >
                          <DownloadSimple className="h-3.5 w-3.5" />
                          Export
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            await availableDesktopApi().deleteGeneratedVideo?.(v.path)
                            await load()
                          }}
                        >
                          <Trash className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </PageShell>
  )
}
