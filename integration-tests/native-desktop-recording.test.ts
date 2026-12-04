import { it, expect } from 'vitest'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

// Needs a disposable X11 desktop with a window manager, PulseAudio, GStreamer, xdotool and
// ffmpeg, as the CI workflow sets up. It records that desktop and replaces its clipboard.
// There is no native recorder for Windows or macOS here.
it.runIf(process.env.OFFGRID_NATIVE_DESKTOP_TEST === '1' && process.platform === 'linux')(
  'records native video and both audio tracks and pastes into the selected window',
  async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'offgrid-native-recording-'))
    const output = path.resolve('coverage-native-desktop-raw')
    try {
      await fs.mkdir(output, { recursive: true })
      const compiled = path.join(output, 'desktop')
      await promisify(execFile)(process.execPath, [
        'scripts/compile-native-desktop-test.mjs',
        compiled,
        'pro/main/__tests__/native-desktop.fixture.ts'
      ])
      const env = {
        ...process.env,
        OFFGRID_PRO: '1',
        NODE_V8_COVERAGE: output,
        OFFGRID_DATA_DIR: path.join(root, 'data'),
        OFFGRID_NATIVE_PROFILE: root,
        OFFGRID_BIN_DIR: path.join(root, 'no-model-binaries')
      }
      delete env.ELECTRON_RUN_AS_NODE
      const result = await promisify(execFile)(
        require('electron') as string,
        ['--no-sandbox', path.join(compiled, 'main.cjs')],
        { env, timeout: 55_000, maxBuffer: 4 * 1024 * 1024 }
      )
      expect(result.stdout).toContain('NATIVE_DESKTOP_PASSED')
    } finally {
      await fs.rm(root, { recursive: true, force: true })
    }
  },
  75_000
)
