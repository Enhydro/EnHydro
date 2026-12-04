import { useEffect, useState } from 'react'
import type { RagConversationContract } from '../../../src/shared/ipc-contracts'
import { availableDesktopApi } from '../available-desktop-api'
import { boardErrorMessage } from './boardApi'

export function useBoardChats(): {
  chats: RagConversationContract[]
  error: string | null
} {
  const [chats, setChats] = useState<RagConversationContract[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const list = availableDesktopApi().getRagConversations
    if (list) {
      void list(undefined, undefined, 'chat')
        .then((results) => {
          if (active) setChats(results)
        })
        .catch((failure: unknown) => {
          if (active) setError(boardErrorMessage(failure))
        })
    }
    return () => {
      active = false
    }
  }, [])

  return { chats, error }
}
