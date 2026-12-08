import { useEffect, useState } from 'react'
import { availableDesktopApi } from '../available-desktop-api'
import { boardErrorMessage } from './boardApi'

export interface ProjectOption {
  id: string
  name: string
}

export function useProjects(): { projects: ProjectOption[]; error: string | null } {
  const [projects, setProjects] = useState<ProjectOption[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async (): Promise<void> => {
      try {
        const list = (await availableDesktopApi().listProjects?.()) as ProjectOption[] | undefined
        setProjects(list ?? [])
      } catch (failure) {
        console.error('[board] could not list projects', failure)
        setError(boardErrorMessage(failure))
      }
    }
    void load()
  }, [])

  return { projects, error }
}
