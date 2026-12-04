// Press the platform's paste shortcut, in the focused window or in a chosen one.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)

/** `windowId`: an X11 window to bring forward first. Only supported on Linux X11. */
export async function pasteIntoWindow(windowId?: number): Promise<void> {
  if (windowId !== undefined) {
    if (process.platform !== 'linux' || process.env.WAYLAND_DISPLAY) {
      throw new Error('Pasting into a chosen window is only supported on Linux X11.')
    }
    if (!Number.isSafeInteger(windowId) || windowId <= 0) throw new Error('Invalid window.')
    await run('xdotool', ['windowactivate', '--sync', String(windowId)], { timeout: 5000 })
  }
  if (process.platform === 'darwin') {
    await run('osascript', [
      '-e',
      'tell application "System Events" to keystroke "v" using command down'
    ])
  } else if (process.platform === 'win32') {
    await run('powershell', [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      '$ws = New-Object -ComObject WScript.Shell; $ws.SendKeys("^v")'
    ])
  } else if (process.env.WAYLAND_DISPLAY) {
    await run('wtype', ['-M', 'ctrl', 'v', '-m', 'ctrl'])
  } else {
    await run('xdotool', ['key', '--clearmodifiers', 'ctrl+v'])
  }
}
