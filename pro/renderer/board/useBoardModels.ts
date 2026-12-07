import { useEffect, useState } from 'react'
import { availableDesktopApi } from '../available-desktop-api'
import { boardErrorMessage } from './boardApi'

export type BoardModelOption = { id: string; name: string }

export function boardModelName(models: readonly BoardModelOption[], modelId: string): string {
  return models.find((model) => model.id === modelId)?.name ?? modelId
}

function installedChatChoices(
  catalog: readonly unknown[],
  installed: readonly string[]
): BoardModelOption[] {
  const installedIds = new Set(installed)
  const choices = new Map<string, BoardModelOption>()
  for (const row of catalog) {
    if (typeof row !== 'object' || row === null) continue
    const { id, name, kind, remoteServerId } = row as Record<string, unknown>
    if (
      typeof id === 'string' &&
      typeof name === 'string' &&
      installedIds.has(id) &&
      (kind === 'text' || kind === 'vision') &&
      !remoteServerId
    ) {
      choices.set(id, { id, name })
    }
  }
  return [...choices.values()]
}

export function useBoardModels(enabled = true): {
  models: BoardModelOption[]
  error: string | null
  loading: boolean
  defaultModel: BoardModelOption | undefined
} {
  const [models, setModels] = useState<BoardModelOption[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeModel, setActiveModel] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) return
    let active = true
    const { getModelCatalog, getInstalledModels, getActiveModel, onModelProgress } =
      availableDesktopApi()
    let request = 0
    const load = async (): Promise<void> => {
      const revision = ++request
      try {
        if (!getModelCatalog || !getInstalledModels) {
          throw new Error('The Models list is unavailable in this window.')
        }
        const [catalog, installed, activeId]: [{ models: unknown[] }, string[], string | null] =
          await Promise.all([
            getModelCatalog(),
            getInstalledModels(),
            getActiveModel?.().catch(() => null) ?? null
          ])
        if (!active || revision !== request) return
        setModels(installedChatChoices(catalog.models, installed))
        setActiveModel(activeId)
        setError(null)
      } catch (failure) {
        if (active && revision === request) setError(boardErrorMessage(failure))
      } finally {
        if (active && revision === request) setLoading(false)
      }
    }
    void load()
    const unsubscribe = onModelProgress?.(({ status }) => {
      if (status === 'completed') void load()
    })
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [enabled])

  return {
    models,
    error,
    loading,
    defaultModel: models.find(({ id }) => id === activeModel) ?? models[0]
  }
}
