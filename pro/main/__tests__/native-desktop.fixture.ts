// A real Electron main process with real Pro activation on an X11 desktop: GStreamer records the screen and
// both audio inputs, ffmpeg reads the file back, and xdotool pastes into one window.
import { app, BrowserWindow, clipboard } from 'electron'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { nativeRecordingSupported } from '../native-recording'
import { pasteIntoWindow } from '../desktop-paste'

const run = promisify(execFile)
const timer = setTimeout(() => app.exit(1), 45_000)
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')

const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

async function page(title: string, body: string): Promise<BrowserWindow> {
  const win = new BrowserWindow({ width: 480, height: 320, title })
  await win.loadURL(`data:text/html,${encodeURIComponent(`<title>${title}</title>${body}`)}`)
  return win
}

function xid(win: BrowserWindow): number {
  return win.getNativeWindowHandle().readUInt32LE(0)
}

async function verifyRecording(): Promise<void> {
  assert.ok(nativeRecordingSupported(), 'This fixture needs an X11 session.')
  const screen = await page('Synthetic meeting', '<body style="margin:0;background:#f00">')
  screen.maximize()
  screen.focus()
  await screen.webContents.executeJavaScript(
    'const audio = new AudioContext(); const tone = audio.createOscillator();' +
      'tone.frequency.value = 440; tone.connect(audio.destination); tone.start(); audio.resume()',
    true
  )
  // The desktop's own window starts and stops the meeting over real IPC.
  const desktop = new BrowserWindow({
    show: false,
    webPreferences: { nodeIntegration: true, contextIsolation: false, sandbox: false }
  })
  await desktop.loadURL('data:text/html,<title>desktop</title>')
  const ipc = <T>(channel: string, ...args: unknown[]): Promise<T> =>
    desktop.webContents.executeJavaScript(
      `require('electron').ipcRenderer.invoke(...${JSON.stringify([channel, ...args])})`
    )
  screen.focus()
  const started = await ipc<{ recording: boolean; error: string | null }>('meeting:start', 'test')
  assert.equal(started.recording, true, started.error ?? '')
  await pause(3000)
  const stopped = await ipc<{ recording: boolean; error: string | null; meetingId: number }>(
    'meeting:stop'
  )
  assert.equal(stopped.error, null)
  const meetings = await ipc<Array<{ id: number; audioPath: string }>>('meeting:list')
  const file = meetings.find((meeting) => meeting.id === stopped.meetingId)!.audioPath
  desktop.destroy()

  const probe = JSON.parse(
    (await run('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', file])).stdout
  ) as { streams: Array<{ codec_type: string }> }
  assert.deepEqual(probe.streams.map((stream) => stream.codec_type).sort(), [
    'audio',
    'audio',
    'video'
  ])
  for (const track of [0, 1]) {
    const { stderr } = await run('ffmpeg', [
      ...['-hide_banner', '-i', file, '-map', `0:a:${track}`],
      ...['-af', 'volumedetect', '-f', 'null', '-']
    ])
    const peak = Number(/max_volume: (-?[\d.]+) dB/.exec(stderr)?.[1] ?? -Infinity)
    // The CI desktop's default source monitors the sink that plays the tone.
    assert.ok(peak > -50, `audio track ${track} is silent (${peak} dB)`)
  }
  // The last frame shows the red page that filled the screen.
  const { stdout } = await run(
    'ffmpeg',
    [
      // Decoded from the start: a short recording has a single keyframe.
      ...['-v', 'error', '-i', file, '-ss', '2', '-frames:v', '1'],
      ...['-vf', 'scale=32:32', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    ],
    { encoding: 'buffer' }
  )
  let red = 0
  for (let i = 0; i < stdout.length; i += 3) {
    if (stdout[i]! > 180 && stdout[i + 1]! < 80 && stdout[i + 2]! < 80) red++
  }
  assert.ok(red > 100, `the recorded video does not show the window (${red} red pixels)`)
  screen.destroy()
}

async function verifyPaste(): Promise<void> {
  const field = '<textarea autofocus></textarea>'
  const target = await page('Selected editor', field)
  const other = await page('Other editor', field)
  other.focus()
  await pause(500)
  const text = 'Synthetic transcript: ünïcode and "quotes"'
  clipboard.writeText(text)
  await pasteIntoWindow(xid(target))
  const value = (win: BrowserWindow): Promise<string> =>
    win.webContents.executeJavaScript('document.querySelector("textarea").value')
  for (let attempt = 0; attempt < 50 && !(await value(target)); attempt++) await pause(100)
  assert.equal(await value(target), text)
  assert.equal(await value(other), '')
  await assert.rejects(pasteIntoWindow(-1), /Invalid window/)
}

app.on('window-all-closed', () => {})
app
  .whenReady()
  .then(async () => {
    const { loadProFeaturesMain, proMainActivationFailed } =
      await import('../../../src/main/bootstrap/loadProFeaturesMain')
    await loadProFeaturesMain()
    assert.equal(proMainActivationFailed(), false)
    await verifyRecording()
    await verifyPaste()
    console.log('NATIVE_DESKTOP_PASSED')
    clearTimeout(timer)
    app.exit(0)
  })
  .catch((error) => {
    console.error(error)
    clearTimeout(timer)
    app.exit(1)
  })
