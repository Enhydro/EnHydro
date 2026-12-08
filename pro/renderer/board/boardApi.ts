/** The renderer's side of the board IPC contract, over the preload's Pro passthrough. */
import { availableDesktopApi } from '../available-desktop-api'
import {
  BOARD_CHANNELS,
  type BoardRun,
  type BoardSettings,
  type BoardSnapshot,
  type BoardToolInfo,
  type StartBoardInput
} from '../../shared/board'

async function invoke<T>(channel: string, ...args: unknown[]): Promise<T> {
  const { proInvoke } = availableDesktopApi()
  if (!proInvoke) throw new Error('The board is not available in this window.')
  return (await proInvoke(channel, ...args)) as T
}

export const boardApi = {
  list: (): Promise<BoardRun[]> => invoke(BOARD_CHANNELS.list),
  tools: (): Promise<BoardToolInfo[]> => invoke(BOARD_CHANNELS.tools),
  getSettings: (): Promise<BoardSettings> => invoke(BOARD_CHANNELS.getSettings),
  setSettings: (patch: Partial<BoardSettings>): Promise<BoardSettings> =>
    invoke(BOARD_CHANNELS.setSettings, patch),
  get: (runId: string): Promise<BoardSnapshot | null> => invoke(BOARD_CHANNELS.get, runId),
  start: (input: StartBoardInput): Promise<BoardSnapshot> => invoke(BOARD_CHANNELS.start, input),
  post: (runId: string, text: string): Promise<BoardSnapshot> =>
    invoke(BOARD_CHANNELS.post, runId, text),
  resume: (runId: string, continuous?: true): Promise<BoardSnapshot> =>
    continuous ? invoke(BOARD_CHANNELS.resume, runId, true) : invoke(BOARD_CHANNELS.resume, runId),
  stop: (runId: string): Promise<BoardSnapshot> => invoke(BOARD_CHANNELS.stop, runId),
  delete: (runId: string): Promise<void> => invoke(BOARD_CHANNELS.delete, runId),
  setAgentPaused: (runId: string, agentId: string, paused: boolean): Promise<BoardSnapshot> =>
    invoke(BOARD_CHANNELS.setAgentPaused, runId, agentId, paused),
  setAgentModel: (runId: string, agentId: string, model: string | null): Promise<BoardSnapshot> =>
    invoke(BOARD_CHANNELS.setAgentModel, runId, agentId, model),
  setPinned: (runId: string, messageId: string, pinned: boolean): Promise<BoardSnapshot> =>
    invoke(BOARD_CHANNELS.setPinned, runId, messageId, pinned),
  /** Returns the unsubscribe for this listener only. */
  onChanged(listener: (runId: string) => void): () => void {
    const unsubscribe = availableDesktopApi().proOn?.(BOARD_CHANNELS.changed, (runId) => {
      if (typeof runId === 'string') listener(runId)
    })
    return () => unsubscribe?.()
  }
}

/** The reason a call failed, without Electron's IPC wrapper text. */
export function boardErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message.replace(/^Error invoking remote method '[^']+': (?:Error: )?/, '')
}
