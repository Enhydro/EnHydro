import { useEffect, useState } from 'react'
import type { BoardToolInfo } from '../../shared/board'
import { boardApi, boardErrorMessage } from './boardApi'

/** The tools an agent can be given, read when the form opens. */
export function useBoardTools(): { tools: BoardToolInfo[]; error: string | null } {
  const [tools, setTools] = useState<BoardToolInfo[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    boardApi.tools().then(setTools, (failure: unknown) => {
      console.error('[board] could not list tools', failure)
      setError(boardErrorMessage(failure))
    })
  }, [])

  return { tools, error }
}
