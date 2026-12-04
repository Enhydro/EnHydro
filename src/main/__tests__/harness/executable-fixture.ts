import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

let windowsLauncher: Buffer | undefined

function compileWindowsLauncher(): Buffer {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'enhydro-test-launcher-'))
  const source = path.join(temporary, 'launcher.cs')
  const executable = path.join(temporary, 'launcher.exe')
  const compiler = path.join(
    process.env.WINDIR ?? 'C:\\Windows',
    'Microsoft.NET',
    'Framework64',
    'v4.0.30319',
    'csc.exe'
  )
  try {
    fs.writeFileSync(
      source,
      String.raw`
using System;
using System.Diagnostics;
using System.Reflection;
using System.Text;

public static class Fixture {
    private static string Quote(string value) {
        var output = new StringBuilder("\"");
        int backslashes = 0;
        foreach (char character in value) {
            if (character == '\\') {
                backslashes++;
                continue;
            }
            output.Append('\\', character == '"' ? backslashes * 2 + 1 : backslashes);
            output.Append(character);
            backslashes = 0;
        }
        output.Append('\\', backslashes * 2);
        return output.Append('"').ToString();
    }

    public static int Main(string[] args) {
        var start = new ProcessStartInfo(${JSON.stringify(process.execPath)});
        start.UseShellExecute = false;
        var command = new StringBuilder(Quote(Assembly.GetExecutingAssembly().Location + ".js"));
        foreach (string argument in args) command.Append(' ').Append(Quote(argument));
        start.Arguments = command.ToString();
        using (var child = Process.Start(start)) {
            child.WaitForExit();
            return child.ExitCode;
        }
    }
}
`
    )
    execFileSync(compiler, ['/nologo', '/target:exe', `/out:${executable}`, source], {
      windowsHide: true
    })
    return fs.readFileSync(executable)
  } finally {
    fs.rmSync(source, { force: true })
    fs.rmSync(executable, { force: true })
    fs.rmdirSync(temporary)
  }
}

/** Runs a JavaScript fixture through the same real subprocess boundary on every host. */
export function writeExecutableFixture(file: string, source: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const code = source.replace(/^#![^\n]*\n/, '')
  if (process.platform !== 'win32') {
    fs.writeFileSync(file, `#!/usr/bin/env node\n${code}`, { mode: 0o755 })
    return
  }
  const executable = file.endsWith('.exe') ? file : `${file}.exe`
  windowsLauncher ??= compileWindowsLauncher()
  if (!fs.existsSync(executable)) fs.writeFileSync(executable, windowsLauncher)
  fs.writeFileSync(
    `${executable}.js`,
    `const fixtureLauncher = process.ppid
const fixtureTimer = setInterval(() => {
  try { process.kill(fixtureLauncher, 0) } catch { process.exit(0) }
}, 100)
fixtureTimer.unref()
${code}`
  )
}
