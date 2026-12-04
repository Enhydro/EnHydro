// The macOS commands the app runs by absolute path (`/usr/bin/open`, `mdfind`, `mdls`,
// `PlistBuddy`), for a test's `node:child_process` mock, so no real app is ever opened. They read
// and record the fake desktop of harness/fake-mac-desktop.ts. A mock factory imports this module,
// so it must not import anything that imports `node:child_process` at runtime: that would be a
// cycle the loader never resolves.
import fs from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import type * as ChildProcess from 'node:child_process'
import type { DesktopState } from './fake-mac-desktop'

const OS_COMMANDS = new Set([
  '/usr/bin/open',
  '/usr/bin/mdfind',
  '/usr/bin/mdls',
  '/usr/libexec/PlistBuddy'
])

/** `node:child_process` with the macOS commands answered by the fake desktop in OFFGRID_BIN_DIR. */
export function macOsCommands(actual: typeof ChildProcess): typeof ChildProcess {
  const answer = (file: string, args: readonly string[]): string => {
    const desktopFile = path.join(process.env.OFFGRID_BIN_DIR ?? '', 'desktop.json')
    const state = JSON.parse(fs.readFileSync(desktopFile, 'utf8')) as DesktopState
    state.log.push([path.basename(file), ...args].join(' '))
    if (file === '/usr/bin/open') {
      const name = path.basename(args.at(-1) ?? '', '.app')
      if (!state.running.includes(name)) state.running.push(name)
    }
    fs.writeFileSync(desktopFile, JSON.stringify(state))
    if (file === '/usr/bin/mdfind')
      return state.installed.map((name) => `/Applications/${name}.app`).join('\0')
    return ''
  }
  const execFile = ((file: string, ...rest: unknown[]) => {
    if (!OS_COMMANDS.has(file))
      return (actual.execFile as (...a: unknown[]) => unknown)(file, ...rest)
    const args = (Array.isArray(rest[0]) ? rest[0] : []) as string[]
    const callback = rest.find((value) => typeof value === 'function') as
      ((error: Error | null, stdout: string, stderr: string) => void) | undefined
    const stdout = answer(file, args)
    queueMicrotask(() => callback?.(null, stdout, ''))
    return undefined
  }) as unknown as typeof actual.execFile
  Object.defineProperty(execFile, promisify.custom, {
    value: (file: string, args: string[] = [], options?: unknown) =>
      OS_COMMANDS.has(file)
        ? Promise.resolve({ stdout: answer(file, args), stderr: '' })
        : (promisify(actual.execFile) as (...a: unknown[]) => Promise<unknown>)(file, args, options)
  })
  return { ...actual, execFile, default: { ...actual, execFile } } as typeof ChildProcess
}
