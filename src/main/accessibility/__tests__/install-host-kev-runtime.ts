import fs from 'node:fs'
import path from 'node:path'
import { writeExecutableFixture } from '../../__tests__/harness/executable-fixture'
import {
  installFakeKevRuntime,
  type FakeKevRuntime
} from '../../__tests__/harness/fake-kev-runtime'

/**
 * The fake Kev runtime laid out as this host's package has it. Windows starts
 * `kev-runtime/python/python.exe`, one folder above the macOS and Linux `python/bin/python3`.
 */
export function installHostKevRuntime(binDir: string): FakeKevRuntime {
  const runtime = installFakeKevRuntime(binDir)
  if (process.platform === 'win32') {
    const python = path.join(binDir, 'kev-runtime', 'python')
    const server = fs.readFileSync(path.join(python, 'bin', 'python3'), 'utf8')
    writeExecutableFixture(
      path.join(python, 'python.exe'),
      server.replace("path.resolve(__dirname, '../../..')", "path.resolve(__dirname, '../..')")
    )
  }
  return runtime
}
