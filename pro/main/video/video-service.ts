import crypto from 'node:crypto'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { HOOKS } from '@offgrid/core/main/bootstrap/hookRegistry'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'

export interface VideoStoryRecord {
  id: string
  title: string
  prompt: string
  status: 'draft' | 'rendering' | 'ready'
  createdAt: number
}

const STORIES_KEY = 'video:stories'

export function registerVideoService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  const getVideoStatus = (): { available: boolean; models: string[]; active: string | null } => ({
    available: true,
    models: [],
    active: null
  })

  api.registerHook(HOOKS.videoStatus, getVideoStatus)

  api.registerIpcHandler('video:stories:list', () =>
    getProKv<VideoStoryRecord[]>(api, STORIES_KEY, [])
  )

  api.registerIpcHandler('video:stories:create', (_e, prompt: unknown) => {
    const clean = String(prompt ?? '').trim()
    if (!clean) return null
    const story: VideoStoryRecord = {
      id: crypto.randomUUID(),
      title: clean.slice(0, 60),
      prompt: clean,
      status: 'draft',
      createdAt: Date.now()
    }
    const next = [story, ...getProKv<VideoStoryRecord[]>(api, STORIES_KEY, [])]
    setProKv(api, STORIES_KEY, next)
    return story
  })

  api.registerIpcHandler('video:stories:delete', (_e, id: unknown) => {
    const target = String(id ?? '')
    const next = getProKv<VideoStoryRecord[]>(api, STORIES_KEY, []).filter((s) => s.id !== target)
    setProKv(api, STORIES_KEY, next)
    return true
  })
}
