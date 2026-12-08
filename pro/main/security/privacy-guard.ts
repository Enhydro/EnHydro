import sharp from 'sharp'

export interface RedactFinding {
  kind: string
  count: number
}

export interface RedactTextResult {
  redacted: string
  totalRedactions: number
  findings: RedactFinding[]
}

export interface RedactBox {
  x: number
  y: number
  width: number
  height: number
}

export interface RedactImageResult {
  buffer: Uint8Array
  boxesRedacted: number
  findings: RedactFinding[]
}

interface RedactRule {
  kind: string
  pattern: RegExp
  replace: string | ((match: string, ...groups: string[]) => string)
}

const SECRET_KEY_RE =
  /(?:password|passwd|secret|api_key|apikey|access_token|auth_token|private_key)/i

function redactSecretAssignments(input: string): { output: string; count: number } {
  const keyPattern = /(["']?)\b([a-zA-Z0-9_.-]+)\b\1(\s*[:=]\s*)/g
  let out = ''
  let lastPos = 0
  let count = 0
  let m: RegExpExecArray | null

  while ((m = keyPattern.exec(input)) !== null) {
    const [, keyQuote = '', key = '', sep = ''] = m
    if (!key || !SECRET_KEY_RE.test(key)) {
      // Advance only past `key:=`, never consuming nonsecret values that may embed a secret.
      continue
    }
    const valStart = keyPattern.lastIndex
    const rest = input.slice(valStart)
    const valMatch =
      /^(?:"((?:\\[^\r\n]|[^"\\\r\n])+)"|'((?:\\[^\r\n]|[^'\\\r\n])+)')/.exec(rest) ??
      /^(?:"([^"\r\n]+)"|'([^'\r\n]+)'|([^\s'"\r\n]{4,}))/.exec(rest)
    if (!valMatch) continue

    const q = valMatch[1] !== undefined ? '"' : valMatch[2] !== undefined ? "'" : ''
    out += input.slice(lastPos, m.index) + `${keyQuote}${key}${keyQuote}${sep}${q}[REDACTED]${q}`
    lastPos = valStart + valMatch[0].length
    keyPattern.lastIndex = lastPos
    count += 1
  }

  if (count === 0) return { output: input, count: 0 }
  return { output: out + input.slice(lastPos), count }
}

const REDACT_RULES: RedactRule[] = [
  {
    kind: 'Private key',
    pattern: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
    replace: '[REDACTED_PRIVATE_KEY]'
  },
  {
    kind: 'API key',
    pattern: /\b(?:sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,})\b/g,
    replace: '[REDACTED_API_KEY]'
  },
  {
    kind: 'Access token',
    pattern:
      /\b(?:(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,})\b/g,
    replace: '[REDACTED_TOKEN]'
  },
  {
    kind: 'Bearer token',
    pattern: /\b(Bearer\s+)[A-Za-z0-9._-]{16,}/gi,
    replace: '$1[REDACTED_TOKEN]'
  },
  {
    kind: 'Connection secret',
    pattern: /([a-z][a-z0-9+.-]*:\/\/[^:\s/@]+:)([^@\s/]+)(@)/gi,
    replace: '$1[REDACTED]$3'
  },
  {
    kind: 'Email',
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replace: '[REDACTED_EMAIL]'
  },
  {
    kind: 'Phone',
    pattern: /(?<!\w)(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}(?!\w)/g,
    replace: '[REDACTED_PHONE]'
  },
  {
    kind: 'User path',
    pattern: /([A-Za-z]:\\Users\\)([^\\\s"']+)/g,
    replace: '$1[USER]'
  },
  {
    kind: 'User path',
    pattern: /(\/(?:Users|home)\/)([^/\s"']+)/g,
    replace: '$1[USER]'
  }
]

export function redactText(input: string): RedactTextResult {
  let redacted = input
  const counts = new Map<string, number>()

  for (const rule of REDACT_RULES) {
    let matches = 0
    redacted = redacted.replace(rule.pattern, (...args) => {
      const original = args[0] as string
      const replacement =
        typeof rule.replace === 'function'
          ? rule.replace(...(args as [string, ...string[]]))
          : rule.replace.replace(/\$(\d+)/g, (_g, idx) => String(args[Number(idx)] ?? ''))
      if (replacement !== original) {
        matches += 1
      }
      return replacement
    })
    if (matches > 0) {
      counts.set(rule.kind, (counts.get(rule.kind) ?? 0) + matches)
    }
    if (rule.kind === 'Connection secret') {
      const secretRes = redactSecretAssignments(redacted)
      redacted = secretRes.output
      if (secretRes.count > 0) {
        counts.set('Secret assignment', (counts.get('Secret assignment') ?? 0) + secretRes.count)
      }
    }
  }

  const findings = Array.from(counts.entries()).map(([kind, count]) => ({ kind, count }))
  const totalRedactions = findings.reduce((sum, f) => sum + f.count, 0)
  return { redacted, totalRedactions, findings }
}

export async function redactImageBoxes(
  imageBuffer: Uint8Array,
  boxes: RedactBox[]
): Promise<Uint8Array> {
  if (boxes.length === 0) return imageBuffer
  const meta = await sharp(imageBuffer).metadata()
  const imgW = meta.width
  const imgH = meta.height
  if (imgW <= 0 || imgH <= 0) return imageBuffer

  const overlays = boxes
    .map((box) => {
      const left = Math.max(0, Math.floor(box.x))
      const top = Math.max(0, Math.floor(box.y))
      const width = Math.max(1, Math.min(imgW - left, Math.ceil(box.width)))
      const height = Math.max(1, Math.min(imgH - top, Math.ceil(box.height)))
      const svg = `<svg width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="4" fill="#09090b"/></svg>`
      return { input: Buffer.from(svg), left, top }
    })
    .filter((o) => o.left < imgW && o.top < imgH)

  if (overlays.length === 0) return imageBuffer
  const out = await sharp(imageBuffer).composite(overlays).png().toBuffer()
  return new Uint8Array(out)
}

type OcrDetection = {
  text: string
  box?: Array<[number, number]>
}

type OcrEngine = {
  detect(image: { data: Uint8Array; width: number; height: number }): Promise<{
    texts?: OcrDetection[]
  }>
}

let ocrEnginePromise: Promise<OcrEngine> | null = null

async function getOcrEngine(): Promise<OcrEngine | null> {
  try {
    if (!ocrEnginePromise) {
      ocrEnginePromise = import('@gutenye/ocr-node').then(({ default: Ocr }) =>
        (Ocr as unknown as { create(): Promise<OcrEngine> }).create()
      )
      ocrEnginePromise.catch(() => {
        ocrEnginePromise = null
      })
    }
    return await ocrEnginePromise
  } catch {
    return null
  }
}

function boxFromPolygon(poly?: Array<[number, number]>): RedactBox | null {
  if (!Array.isArray(poly) || poly.length < 2) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const pt of poly) {
    const [x, y] = pt
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  if (!Number.isFinite(minX) || !Number.isFinite(minY) || maxX <= minX || maxY <= minY) {
    return null
  }
  const pad = 4
  return {
    x: Math.max(0, minX - pad),
    y: Math.max(0, minY - pad),
    width: maxX - minX + pad * 2,
    height: maxY - minY + pad * 2
  }
}

export async function redactImage(imageBuffer: Uint8Array): Promise<RedactImageResult> {
  const ocr = await getOcrEngine()
  if (!ocr) {
    throw new Error('OCR engine is unavailable for image redaction.')
  }

  const { data, info } = await sharp(imageBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const detected = await ocr.detect({
    data: new Uint8Array(data),
    width: info.width,
    height: info.height
  })

  const texts = Array.isArray(detected.texts) ? detected.texts : []
  const boxes: RedactBox[] = []
  const counts = new Map<string, number>()

  for (const item of texts) {
    const check = redactText(item.text)
    if (check.totalRedactions === 0) continue
    const box = boxFromPolygon(item.box)
    if (!box) {
      throw new Error('OCR detected sensitive text without a usable bounding box for redaction.')
    }
    boxes.push(box)
    for (const f of check.findings) {
      counts.set(f.kind, (counts.get(f.kind) ?? 0) + f.count)
    }
  }

  const buffer = await redactImageBoxes(imageBuffer, boxes)
  const findings = Array.from(counts.entries()).map(([kind, count]) => ({ kind, count }))
  return { buffer, boxesRedacted: boxes.length, findings }
}
