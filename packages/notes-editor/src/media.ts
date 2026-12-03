// Images, videos and files in a page: where a link or image points, how a local file is shown
// (through a URL the host gives for it), and copying files into the note's `attachments` folder
// (through the host's AttachPort).

const sepOf = (dir: string): string => (dir.includes('\\') && !dir.includes('/') ? '\\' : '/')

function join(dir: string, rel: string): string {
  const sep = sepOf(dir)
  const tail = sep === '/' ? rel : rel.replace(/\//g, '\\')
  return dir.endsWith(sep) ? dir + tail : dir + sep + tail
}

const failure = (error: unknown): string =>
  error instanceof Error && error.message ? error.message : 'That didn’t work. Try again.'

export const VIDEO = /\.(mp4|mov|m4v|webm)$/i
export const IMAGE = /\.(png|jpe?g|gif|webp|heic|heif|tiff?|bmp|ico|svg|avif)$/i

export type Target = { web: string } | { file: string }

/** Where a link or image in the note points: a web address, or a file on this computer. */
export function resolveSrc(dir: string, src: string): Target {
  if (!src || (/^[a-z][a-z0-9+.-]+:/i.test(src) && !/^file:/i.test(src))) return { web: src }
  let p = src
  try {
    p = decodeURIComponent(src)
  } catch {
    /* keep it as written */
  }
  if (p.startsWith('file://')) p = p.slice(7)
  if (p.startsWith('/') || /^[a-zA-Z]:[\\/]/.test(p)) return { file: p }
  const sep = dir.includes('\\') && !dir.includes('/') ? '\\' : '/'
  const out = dir.split(/[\\/]/)
  for (const s of p.split(/[\\/]/)) {
    if (s === '..') out.pop()
    else if (s && s !== '.') out.push(s)
  }
  return { file: out.join(sep) }
}

/** A file's path for a Markdown link or image in the note: relative to its folder when inside it. */
export function relPath(dir: string, p: string): string {
  const inside = dir && (p.startsWith(dir + '/') || p.startsWith(dir + '\\'))
  return (inside ? p.slice(dir.length + 1) : p)
    .split(/[\\/]/)
    .map((s) => (/^[a-zA-Z]:$/.test(s) ? s : encodeURIComponent(s)))
    .join('/')
}

/** Where `![[file]]` may be: beside the note, or in its attachments folder. */
export function embedCandidates(dir: string, target: string): string[] {
  if (!dir) return []
  const t = target.replace(/\\/g, '/')
  return [join(dir, t), join(dir, `attachments/${t}`)]
}

/** How the host shows a local file: a URL the page can load it from, or null. */
export type MediaUrl = (absPath: string) => Promise<string | null>

let hostMediaUrl: MediaUrl | null = null

/** The host's way to show local files, set when a page opens. */
export function setMediaUrl(resolve: MediaUrl | null): void {
  hostMediaUrl = resolve
}

/** A URL the page can load a local file from; null when there is none. */
export async function mediaUrl(absPath: string): Promise<string | null> {
  if (!hostMediaUrl) return null
  try {
    return await hostMediaUrl(absPath)
  } catch {
    return null
  }
}

export const baseName = (p: string): string => p.split(/[\\/]/).pop() ?? p

export interface Attach {
  /** A pasted or dropped file with no path on disk. */
  data(name: string, base64: string): Promise<string[]>
  files(paths: string[]): Promise<string[]>
  url(url: string): Promise<string[]>
  pick(media: boolean): Promise<string[]>
}

/** How the host copies files into a folder: each resolves to the copied files' paths. */
export interface AttachPort {
  data(dir: string, name: string, base64: string): Promise<string>
  files(dir: string, paths: string[]): Promise<string[]>
  url(dir: string, url: string): Promise<string>
  pick(dir: string, media: boolean): Promise<string[]>
}

/** Copies files into the note's attachments; a failure says why and gives no files. */
export function attachments(
  dir: () => string,
  message: (text: string, bad?: boolean) => void,
  port?: AttachPort
): Attach {
  const run = async (f: () => Promise<string[]>): Promise<string[]> => {
    try {
      return await f()
    } catch (error) {
      message(failure(error), true)
      return []
    }
  }
  const host = (): AttachPort => {
    if (!port) throw new Error('Adding files isn’t available here.')
    return port
  }
  return {
    data: (name, base64) => run(async () => [await host().data(dir(), name, base64)]),
    files: (paths) => run(() => host().files(dir(), paths)),
    url: (url) => run(async () => [await host().url(dir(), url)]),
    pick: (media) => run(() => host().pick(dir(), media))
  }
}

/** A File as base64, without the data: prefix. */
export function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '')
    r.onerror = () => reject(r.error ?? new Error('Couldn’t read that file.'))
    r.readAsDataURL(file)
  })
}

/** A pasted image's name: its own, or `pasted-<time>.<ext>`. */
export function pastedName(file: File): string {
  if (file.name && file.name !== 'image.png') return file.name
  const stamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')
  return `pasted-${stamp}.${file.type.split('/')[1] || 'png'}`
}
