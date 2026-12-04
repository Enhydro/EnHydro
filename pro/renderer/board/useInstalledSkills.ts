import { useEffect, useState } from 'react'
import { boardErrorMessage } from './boardApi'

export interface InstalledSkill {
  name: string
  description: string
}

/** The skills an agent can be allowed to load, read when the form opens. */
export function useInstalledSkills(): { skills: InstalledSkill[]; error: string | null } {
  const [skills, setSkills] = useState<InstalledSkill[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // The browser preview bridge answers calls it does not implement with nothing.
    const read = async (): Promise<InstalledSkill[]> => {
      const listed = (await window.api.listSkills()) as InstalledSkill[] | undefined
      return listed ?? []
    }
    read().then(setSkills, (failure: unknown) => {
      console.error('[board] could not list skills', failure)
      setError(boardErrorMessage(failure))
    })
  }, [])

  return { skills, error }
}
