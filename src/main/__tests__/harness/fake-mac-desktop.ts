// A Mac desktop for Computer Use tests, at the app's real boundaries:
// - `text-extractor`, the Accessibility helper executable: `--apps`, `--elements <app>`,
//   `--default-browser` and `--set-slider-value`, read from and written to `desktop.json`;
// - `computer-use-capture`, the screen-capture helper executable, which writes the display image.
// The macOS commands the app runs are harness/fake-mac-commands.ts, and the input device is
// harness/fake-input-device.ts.
import fs from 'node:fs'
import path from 'node:path'
import { writeBareNameExecutableFixture } from './executable-fixture'

export interface DesktopElement {
  role: string
  label: string
  value?: string
  x: number
  y: number
  w: number
  h: number
  press?: boolean
  enabled?: boolean
}

export interface DesktopState {
  running: string[]
  installed: string[]
  windows: Record<string, { title: string; elements: DesktopElement[] }>
  /** What the helper and the OS were asked to do, oldest first. */
  log: string[]
}

const TEXT_EXTRACTOR = `#!/usr/bin/env node
const fs = require('node:fs')
const path = require('node:path')
const file = path.join(__dirname, 'desktop.json')
const state = JSON.parse(fs.readFileSync(file, 'utf8'))
const [command, app, ...rest] = process.argv.slice(2)
state.log.push([command, app, ...rest].filter((part) => part !== undefined).join(' '))
fs.writeFileSync(file, JSON.stringify(state))
if (command === '--apps') process.stdout.write(state.running.join('\\n') + '\\n')
else if (command === '--default-browser') process.stdout.write('{}')
else if (command === '--elements') {
  const window = state.windows[app]
  if (!window) process.exit(1)
  process.stdout.write('[WINDOW_TITLE] ' + window.title + '\\n')
  process.stdout.write('[WINDOW_CONTEXT] ' + JSON.stringify({ pid: 42, process: app, windowId: app + '-window', platformWindowId: 7, windowX: 0, windowY: 0, windowW: 800, windowH: 600, revision: state.log.length }) + '\\n')
  for (const element of window.elements) process.stdout.write(JSON.stringify({ value: '', enabled: true, press: true, ...element }) + '\\n')
} else if (command === '--set-slider-value') {
  // Sets nothing: this desktop has no slider owner. The request is in the log.
} else process.exit(2)
`

const CAPTURE = `#!/usr/bin/env node
const fs = require('node:fs')
const path = require('node:path')
fs.copyFileSync(path.join(__dirname, 'display.png'), process.argv[2])
`

export interface FakeMacDesktop {
  binDir: string
  read(): DesktopState
  write(update: (state: DesktopState) => void): void
}

/** Install the helpers and an initial desktop under `binDir` (the app's OFFGRID_BIN_DIR). */
export async function installFakeMacDesktop(
  binDir: string,
  initial: Partial<DesktopState> = {}
): Promise<FakeMacDesktop> {
  fs.mkdirSync(binDir, { recursive: true })
  writeBareNameExecutableFixture(path.join(binDir, 'text-extractor'), TEXT_EXTRACTOR)
  writeBareNameExecutableFixture(path.join(binDir, 'computer-use-capture'), CAPTURE)
  const { default: sharp } = await import('sharp')
  await sharp({ create: { width: 800, height: 600, channels: 4, background: '#f4f4f4' } })
    .png()
    .toFile(path.join(binDir, 'display.png'))
  const file = path.join(binDir, 'desktop.json')
  const state: DesktopState = { running: [], installed: [], windows: {}, log: [], ...initial }
  fs.writeFileSync(file, JSON.stringify(state))
  const read = (): DesktopState => JSON.parse(fs.readFileSync(file, 'utf8')) as DesktopState
  return {
    binDir,
    read,
    write: (update) => {
      const next = read()
      update(next)
      fs.writeFileSync(file, JSON.stringify(next))
    }
  }
}
