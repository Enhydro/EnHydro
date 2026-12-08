// The repository's build and probe scripts run under a POSIX shell. On Windows that is the one
// Git for Windows ships; a bare `sh` or `bash` there may be missing or resolve to WSL.
import { execFileSync, spawnSync, type SpawnSyncReturns } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

let gitTools: string | undefined

function gitToolsDir(): string {
  if (!gitTools) {
    // <git>/mingw64/libexec/git-core
    const execPath = execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim()
    gitTools = path.resolve(execPath, '../../../usr/bin')
  }
  return gitTools
}

export function posixShell(name: 'sh' | 'bash' = 'sh'): string {
  return process.platform === 'win32' ? path.join(gitToolsDir(), `${name}.exe`) : `/bin/${name}`
}

/** A script environment whose PATH finds `fakeTools` before the shell's own tools. */
export function posixScriptEnv(fakeTools: string): NodeJS.ProcessEnv {
  const search =
    process.platform === 'win32'
      ? [fakeTools, gitToolsDir(), process.env.PATH]
      : [fakeTools, process.env.PATH]
  return {
    ...process.env,
    PATH: search.filter(Boolean).join(path.delimiter),
    // Git's shell copies on `ln -s` unless told to create real links.
    MSYS: 'winsymlinks:nativestrict'
  }
}

/** Whether the host's shell would execute `file`; Windows has no executable permission bit. */
export function isExecutable(file: string): boolean {
  if (process.platform !== 'win32') return (fs.statSync(file).mode & 0o111) !== 0
  return spawnSync(posixShell(), ['-c', 'test -x "$0"', file]).status === 0
}

/** Launch a shebang script the way the host can: directly, or through Git's shell on Windows. */
export function runScript(file: string, args: string[]): SpawnSyncReturns<string> {
  return process.platform === 'win32'
    ? spawnSync(posixShell(), ['-c', '"$0" "$@"', file, ...args], { encoding: 'utf8' })
    : spawnSync(file, args, { encoding: 'utf8' })
}
