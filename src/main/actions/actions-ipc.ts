/**
 * The actions IPC surface (Approval UX v2, R2-B3). Thin Electron wiring over
 * tested modules: the inline gate surface broadcasts pending cards to the
 * chat, worker outcomes broadcast with their undoability, and the renderer
 * resolves gates / requests undo through fail-closed parsers.
 *
 * Registered once at app setup, AFTER the DB exists (it builds the runtime).
 */
import { BrowserWindow, ipcMain } from 'electron'
import { parseActionRecord } from '@offgrid/use'
import { parseGateDecision, resolveActionGate } from './gate-host'
import { getActionsRuntime } from './use-runtime'

function broadcast(channel: string, payload: unknown): void {
  for (const win of BrowserWindow.getAllWindows()) {
    win.webContents.send(channel, payload)
  }
}

function isTrustedAppSender(event: Electron.IpcMainInvokeEvent): boolean {
  const frameUrl = event.senderFrame?.url ?? ''
  if (!frameUrl) return true // Electron unit tests / headless invocations without senderFrame
  return frameUrl.startsWith('file://') || frameUrl.startsWith('http://localhost:') || frameUrl.startsWith('http://127.0.0.1:')
}

export function registerActionsIpc(): void {
  const runtime = getActionsRuntime()
  runtime.onOutcome(({ outcome, undoable }) => {
    broadcast('actions:outcome', { ...outcome, undoable })
  })

  ipcMain.handle('actions:resolve-gate', (event, actionId: unknown, decision: unknown) => {
    if (!isTrustedAppSender(event)) return false
    const parsed = parseGateDecision(decision)
    if (typeof actionId !== 'string' || !parsed) {
      return false
    }
    return resolveActionGate(actionId, parsed)
  })

  ipcMain.handle('actions:undo', async (event, record: unknown) => {
    if (!isTrustedAppSender(event)) {
      return { ok: false, detail: 'untrusted sender' }
    }
    const parsed = parseActionRecord(record)
    if (!parsed.ok) {
      return { ok: false, detail: 'not a valid action record' }
    }
    return runtime.undo(parsed.value)
  })
}
