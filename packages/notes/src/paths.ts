// Vault paths: POSIX, relative to the vault root, no leading '/'. Pure string helpers (no node:path,
// so they run in a worker and on phones).

export const NOTE_EXT = '.md'

export function isNote(path: string): boolean {
  return path.toLowerCase().endsWith(NOTE_EXT)
}

export function dirname(path: string): string {
  const i = path.lastIndexOf('/')
  return i < 0 ? '' : path.slice(0, i)
}

export function basename(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

/** The name a note is linked by: its file name without `.md`. Other files keep their extension. */
export function linkName(path: string): string {
  const b = basename(path)
  return isNote(b) ? b.slice(0, -NOTE_EXT.length) : b
}

export function join(dir: string, rel: string): string {
  return normalize(dir ? `${dir}/${rel}` : rel)
}

/** Resolve `.` and `..`, collapse slashes, drop a leading '/'. '..' above the root is dropped. */
export function normalize(path: string): string {
  const out: string[] = []
  for (const part of path.replace(/\\/g, '/').split('/')) {
    if (!part || part === '.') continue
    if (part === '..') out.pop()
    else out.push(part)
  }
  return out.join('/')
}

/** The relative path from directory `fromDir` to `to`. */
export function relative(fromDir: string, to: string): string {
  const a = fromDir ? fromDir.split('/') : []
  const b = to.split('/')
  let i = 0
  while (i < a.length && i < b.length - 1 && a[i] === b[i]) i++
  return [...Array(a.length - i).fill('..'), ...b.slice(i)].join('/')
}

/** Encode a path for a Markdown link the way Obsidian writes it: spaces and a few others. */
export function encodeLinkPath(path: string): string {
  return path.replace(/[ %()<>]/g, (c) => encodeURIComponent(c))
}
