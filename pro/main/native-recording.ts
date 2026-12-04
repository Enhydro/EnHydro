// Screen, system audio and microphone recording on a Linux X11 desktop, through the
// system's GStreamer (resources/linux-desktop/meeting-recorder.py).
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import recorderSource from '../resources/linux-desktop/meeting-recorder.py?raw'

const START_TIMEOUT_MS = 15_000
const STOP_TIMEOUT_MS = 20_000

export interface NativeRecording {
  readonly path: string
  /** Finalize the file. Rejects when the recorder failed or wrote nothing. */
  stop(): Promise<string>
}

export function nativeRecordingSupported(): boolean {
  return (
    process.platform === 'linux' &&
    Boolean(process.env.DISPLAY) &&
    process.env.XDG_SESSION_TYPE !== 'wayland' &&
    !(process.env.XDG_SESSION_TYPE !== 'x11' && process.env.WAYLAND_DISPLAY)
  )
}

export function startNativeRecording(output: string): Promise<NativeRecording> {
  const child = spawn(
    process.env.OFFGRID_GSTREAMER_PYTHON || '/usr/bin/python3',
    ['-c', recorderSource, '--output', output],
    { stdio: ['pipe', 'pipe', 'pipe'] }
  )
  let stderr = ''
  child.stderr.on('data', (chunk) => {
    stderr = (stderr + String(chunk)).slice(-4000)
  })
  // A recorder that already exited closes its input; its exit status carries the reason.
  child.stdin.on('error', () => {})
  const exited = new Promise<number | null>((resolve) => {
    child.once('error', (error) => {
      stderr += error.message
      resolve(null)
    })
    child.once('close', resolve)
  })
  const failure = (what: string): Error => new Error(`${what} ${stderr.trim()}`.trim())

  const stop = async (): Promise<string> => {
    child.stdin.end('stop\n')
    const timer = setTimeout(() => child.kill('SIGKILL'), STOP_TIMEOUT_MS)
    const code = await exited
    clearTimeout(timer)
    if (code !== 0) throw failure('The recording could not be finalized.')
    if (!fs.existsSync(output) || fs.statSync(output).size === 0) {
      throw failure('The recording is empty.')
    }
    return output
  }

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => child.kill('SIGKILL'), START_TIMEOUT_MS)
    let stdout = ''
    let started = false
    child.stdout.on('data', (chunk) => {
      stdout += String(chunk)
      if (!started && stdout.includes('READY')) {
        started = true
        clearTimeout(timer)
        resolve({ path: output, stop })
      }
    })
    void exited.then(() => {
      if (started) return
      clearTimeout(timer)
      reject(failure('The recording could not start.'))
    })
  })
}
