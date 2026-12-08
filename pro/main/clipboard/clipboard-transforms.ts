import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'

export type ClipboardTextKind = 'json' | 'csv' | 'stacktrace' | 'sql' | 'code' | 'prose'

export type ClipboardTransformId =
  | 'fix-json'
  | 'json-to-ts'
  | 'csv-to-markdown'
  | 'format-sql'
  | 'explain-error'
  | 'explain-code'
  | 'rewrite-concise'
  | 'extract-actions'

export interface TransformOption {
  id: ClipboardTransformId
  label: string
  usesLlm: boolean
}

export interface TransformResult {
  ok: boolean
  output: string
  kind: ClipboardTextKind
  error?: string
}

const TRANSFORM_CATALOG: Record<ClipboardTransformId, TransformOption> = {
  'fix-json': { id: 'fix-json', label: 'Fix & Format JSON', usesLlm: false },
  'json-to-ts': { id: 'json-to-ts', label: 'JSON → TypeScript', usesLlm: false },
  'csv-to-markdown': { id: 'csv-to-markdown', label: 'CSV → Markdown Table', usesLlm: false },
  'format-sql': { id: 'format-sql', label: 'Format SQL', usesLlm: false },
  'explain-error': { id: 'explain-error', label: 'Explain Error', usesLlm: true },
  'explain-code': { id: 'explain-code', label: 'Explain Code', usesLlm: true },
  'rewrite-concise': { id: 'rewrite-concise', label: 'Rewrite Concise', usesLlm: true },
  'extract-actions': { id: 'extract-actions', label: 'Extract Checklist', usesLlm: true }
}

export function detectClipboardKind(text: string): ClipboardTextKind {
  const trimmed = text.trim()
  if (!trimmed) return 'prose'

  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    return 'json'
  }

  if (
    /(?:Error:|Exception:|Traceback \(most recent call last\)|at\s+\S+\s+\([^)]+:\d+:\d+\)|error TS\d+:)/m.test(
      trimmed
    )
  ) {
    return 'stacktrace'
  }

  if (
    /^\s*(?:SELECT|INSERT\s+INTO|UPDATE\s+\S+\s+SET|DELETE\s+FROM|CREATE\s+TABLE|WITH\s+\w+\s+AS)\b/i.test(
      trimmed
    )
  ) {
    return 'sql'
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length >= 2 && lines.length <= 200) {
    const commaCounts = lines.slice(0, 5).map((l) => (l.match(/,/g) ?? []).length)
    const tabCounts = lines.slice(0, 5).map((l) => (l.match(/\t/g) ?? []).length)
    if (
      (commaCounts[0]! >= 1 && commaCounts.every((c) => c === commaCounts[0])) ||
      (tabCounts[0]! >= 1 && tabCounts.every((c) => c === tabCounts[0]))
    ) {
      return 'csv'
    }
  }

  if (
    /(?:^|\n)\s*(?:import\s+|export\s+|function\s+|const\s+|let\s+|class\s+|def\s+|fn\s+|pub\s+)/m.test(
      trimmed
    ) ||
    /=>\s*\{/.test(trimmed)
  ) {
    return 'code'
  }

  return 'prose'
}

export function getSuggestedTransforms(kind: ClipboardTextKind): TransformOption[] {
  const idsByKind: Record<ClipboardTextKind, ClipboardTransformId[]> = {
    json: ['fix-json', 'json-to-ts'],
    csv: ['csv-to-markdown'],
    stacktrace: ['explain-error', 'extract-actions'],
    sql: ['format-sql', 'explain-code'],
    code: ['explain-code', 'rewrite-concise'],
    prose: ['rewrite-concise', 'extract-actions']
  }
  return idsByKind[kind].map((id) => TRANSFORM_CATALOG[id])
}

function repairJsonLoose(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    const cleaned = raw
      .trim()
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$-]*)\s*:/g, '$1"$2":')
      .replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, '"$1"')
      .replace(/,\s*([}\]])/g, '$1')
    return JSON.parse(cleaned)
  }
}

function inferTsType(value: unknown, indent = 0): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) {
    if (value.length === 0) return 'unknown[]'
    return `${inferTsType(value[0], indent)}[]`
  }
  if (typeof value === 'object') {
    const pad = '  '.repeat(indent + 1)
    const closePad = '  '.repeat(indent)
    const entries = Object.entries(value as Record<string, unknown>).map(
      ([k, v]) => `${pad}${/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k)}: ${inferTsType(v, indent + 1)}`
    )
    return entries.length === 0 ? 'Record<string, unknown>' : `{\n${entries.join('\n')}\n${closePad}}`
  }
  return typeof value
}

function csvToMarkdown(raw: string): string {
  const lines = raw
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0)
  const sep = (lines[0]?.includes('\t') ?? false) ? '\t' : ','
  const rows = lines.map((line) =>
    line.split(sep).map((cell) => cell.trim().replace(/\\/g, '\\\\').replace(/\|/g, '\\|'))
  )
  const header = rows[0] ?? []
  if (header.length === 0) return ''
  const divider = header.map(() => '---')
  const body = rows.slice(1).map((r) => {
    const padded = header.map((_, i) => r[i] ?? '')
    return `| ${padded.join(' | ')} |`
  })
  return [`| ${header.join(' | ')} |`, `| ${divider.join(' | ')} |`, ...body].join('\n')
}

function formatSql(raw: string): string {
  const keywords = [
    'SELECT',
    'FROM',
    'WHERE',
    'INNER JOIN',
    'LEFT JOIN',
    'RIGHT JOIN',
    'JOIN',
    'GROUP BY',
    'ORDER BY',
    'HAVING',
    'LIMIT',
    'INSERT INTO',
    'VALUES',
    'UPDATE',
    'SET',
    'DELETE FROM'
  ]
  let out = raw.trim().replace(/\s+/g, ' ')
  for (const kw of keywords) {
    const re = new RegExp(`\\b${kw}\\b`, 'gi')
    out = out.replace(re, `\n${kw}`)
  }
  return out.trim()
}

export function runDeterministicTransform(
  text: string,
  transformId: ClipboardTransformId
): { ok: boolean; output: string; error?: string } | null {
  if (transformId === 'fix-json') {
    try {
      const parsed = repairJsonLoose(text)
      return { ok: true, output: JSON.stringify(parsed, null, 2) }
    } catch (err) {
      return {
        ok: false,
        output: '',
        error: err instanceof Error ? err.message : 'Invalid JSON'
      }
    }
  }

  if (transformId === 'json-to-ts') {
    try {
      const parsed = repairJsonLoose(text)
      return { ok: true, output: `export type ClipboardPayload = ${inferTsType(parsed)}` }
    } catch (err) {
      return {
        ok: false,
        output: '',
        error: err instanceof Error ? err.message : 'Invalid JSON'
      }
    }
  }

  if (transformId === 'csv-to-markdown') {
    const table = csvToMarkdown(text)
    return table ? { ok: true, output: table } : { ok: false, output: '', error: 'Empty CSV' }
  }

  if (transformId === 'format-sql') {
    return { ok: true, output: formatSql(text) }
  }

  return null
}

const LLM_PROMPTS: Record<
  'explain-error' | 'explain-code' | 'rewrite-concise' | 'extract-actions',
  string
> = {
  'explain-error':
    'Explain this error or stack trace concisely in 3-5 bullet points: root cause, affected file/symbol if visible, and the most likely fix.',
  'explain-code':
    'Summarize what this code or query does concisely in plain English, noting any edge cases or bugs.',
  'rewrite-concise':
    'Rewrite the following text so it is clear, direct, and concise while preserving all facts and tone. Return only the rewritten text.',
  'extract-actions':
    'Extract concrete action items as a clean Markdown checklist (- [ ] ...). Include owners or deadlines only if explicitly stated.'
}

export async function runClipboardTransform(
  api: ProMainApi,
  text: string,
  transformId: ClipboardTransformId
): Promise<TransformResult> {
  const kind = detectClipboardKind(text)
  const deterministic = runDeterministicTransform(text, transformId)
  if (deterministic) {
    return { ...deterministic, kind }
  }

  if (api.llm.usesRemoteTextModel() || !api.llm.hasTextModel()) {
    return {
      ok: false,
      output: '',
      kind,
      error: 'Load a local text model to run AI clipboard transforms.'
    }
  }

  const instruction = LLM_PROMPTS[transformId as keyof typeof LLM_PROMPTS]
  const reply = await api.llm.chatMessages(
    [
      { role: 'system', content: 'You are a concise, accurate local desktop assistant.' },
      { role: 'user', content: `${instruction}\n\n---\n${text.slice(0, 8000)}` }
    ],
    30_000,
    768,
    { temperature: 0.2 }
  )

  return { ok: true, output: reply.trim(), kind }
}
