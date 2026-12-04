import crypto from 'node:crypto'
import os from 'node:os'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'

export type IntelligenceProfileId = 'precise' | 'balanced' | 'creative' | 'deep'

export interface IntelligenceProfile {
  id: IntelligenceProfileId
  label: string
  description: string
  temperature: number
  minP: number
  topP: number
  repeatPenalty: number
  presencePenalty: number
  multiPass: boolean
  reasoningBudget: number
  systemHint: string
}

export const INTELLIGENCE_PROFILES: Record<IntelligenceProfileId, IntelligenceProfile> = {
  precise: {
    id: 'precise',
    label: 'Precise',
    description: 'Low temperature, tight min_p, deterministic output for coding, JSON, and facts.',
    temperature: 0.15,
    minP: 0.08,
    topP: 0.9,
    repeatPenalty: 1.05,
    presencePenalty: 0,
    multiPass: false,
    reasoningBudget: 0,
    systemHint:
      'Be exact, concise, and deterministic. Verify every symbol, file path, and factual claim.'
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    description: 'General-purpose sampling with light self-check for everyday local chat.',
    temperature: 0.5,
    minP: 0.05,
    topP: 0.95,
    repeatPenalty: 1.08,
    presencePenalty: 0.1,
    multiPass: false,
    reasoningBudget: 1024,
    systemHint: 'Balance clarity, accuracy, and helpfulness.'
  },
  creative: {
    id: 'creative',
    label: 'Creative',
    description: 'Higher temperature + presence penalty to avoid clichés and spark lateral ideas.',
    temperature: 0.9,
    minP: 0.05,
    topP: 0.97,
    repeatPenalty: 1.12,
    presencePenalty: 0.35,
    multiPass: true,
    reasoningBudget: 1024,
    systemHint:
      'Explore original angles, vivid phrasing, and lateral solutions without repeating clichés.'
  },
  deep: {
    id: 'deep',
    label: 'Deep',
    description:
      'Test-time compute: Draft → Critique → Verify → Synthesize for higher reasoning accuracy.',
    temperature: 0.35,
    minP: 0.06,
    topP: 0.92,
    repeatPenalty: 1.08,
    presencePenalty: 0.1,
    multiPass: true,
    reasoningBudget: 4096,
    systemHint:
      'Draft your solution, critique edge cases and assumptions against provided evidence, then output the verified synthesis.'
  }
}

export const MODE_DEFAULT_PROFILES: Record<string, IntelligenceProfileId> = {
  coding: 'precise',
  extractor: 'precise',
  writing: 'creative',
  canvas: 'creative',
  research: 'deep',
  critic: 'deep',
  chat: 'balanced'
}

export interface PersonaGem {
  id: string
  name: string
  role: string
  systemPrompt: string
  profile: IntelligenceProfileId
  slashCommand: string
}

const DEFAULT_PERSONAS: PersonaGem[] = [
  {
    id: 'coding-architect',
    name: 'Coding Architect',
    role: 'Systems & TypeScript/Python engineer',
    systemPrompt:
      'Design clean, minimal diffs, verify types and edge cases, and cite exact file paths.',
    profile: 'precise',
    slashCommand: '/architect'
  },
  {
    id: 'writing-editor',
    name: 'Writing Editor',
    role: 'Clear, sharp prose editor',
    systemPrompt:
      'Tighten prose, preserve the author voice, eliminate filler, and offer vivid alternatives.',
    profile: 'creative',
    slashCommand: '/edit'
  },
  {
    id: 'research-analyst',
    name: 'Research Analyst',
    role: 'Evidence-first synthesizer',
    systemPrompt:
      'Cross-check claims across local memory, notes, and docs; cite every finding with [1], [2].',
    profile: 'deep',
    slashCommand: '/research'
  },
  {
    id: 'critic-reviewer',
    name: 'Critic & Red Team',
    role: 'Adversarial verifier',
    systemPrompt:
      'Find bugs, missing edge cases, security risks, and unstated assumptions before approving.',
    profile: 'deep',
    slashCommand: '/critique'
  }
]

export interface SlashPromptSnippet {
  id: string
  command: string
  title: string
  template: string
}

const DEFAULT_SLASH_PROMPTS: SlashPromptSnippet[] = [
  {
    id: 'sp-fix',
    command: '/fix',
    title: 'Fix error',
    template: 'Diagnose and fix this error with a minimal diff:\n{{selection}}'
  },
  {
    id: 'sp-shorten',
    command: '/shorten',
    title: 'Shorten selection',
    template: 'Make this selection 40% shorter while preserving all facts:\n{{selection}}'
  },
  {
    id: 'sp-refactor',
    command: '/refactor',
    title: 'Refactor selection',
    template:
      'Refactor this code for clarity and type safety without changing behavior:\n{{selection}}'
  },
  {
    id: 'sp-json',
    command: '/json',
    title: 'Extract JSON',
    template: 'Extract structured JSON from the following text:\n{{selection}}'
  }
]

/**
 * Deterministic JSON repair for malformed tool-call payloads emitted by 4B-14B local models.
 */
export function repairToolCallJson(raw: unknown): {
  ok: boolean
  parsed?: unknown
  repaired: boolean
  fixedText: string
  error?: string
} {
  const trimmed = String(raw ?? '').trim()
  try {
    return { ok: true, parsed: JSON.parse(trimmed), repaired: false, fixedText: trimmed }
  } catch {
    // Attempt deterministic repair
  }

  let candidate = trimmed
    // Strip markdown code fences
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  // Extract first JSON object/array span if surrounded by prose
  const firstBrace = candidate.search(/[{[]/)
  const lastBrace = Math.max(candidate.lastIndexOf('}'), candidate.lastIndexOf(']'))
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    candidate = candidate.slice(firstBrace, lastBrace + 1)
  }

  // Fix trailing commas, single-quoted keys/values, and unquoted keys
  candidate = candidate
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/([{,]\s*)'([^']+)'\s*:/g, '$1"$2":')
    .replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$]*)\s*:/g, '$1"$2":')
    .replace(/:\s*'([^']*)'(\s*[,}\]])/g, ':"$1"$2')
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/\bNone\b/g, 'null')

  // Balance missing closing braces/brackets
  let openCurly = 0
  let openSquare = 0
  let inString = false
  let escaped = false
  for (const ch of candidate) {
    if (escaped) {
      escaped = false
      continue
    }
    if (ch === '\\') {
      escaped = true
      continue
    }
    if (ch === '"') {
      inString = !inString
      continue
    }
    if (!inString) {
      if (ch === '{') openCurly += 1
      else if (ch === '}') openCurly -= 1
      else if (ch === '[') openSquare += 1
      else if (ch === ']') openSquare -= 1
    }
  }
  if (inString) candidate += '"'
  while (openSquare > 0) {
    candidate += ']'
    openSquare -= 1
  }
  while (openCurly > 0) {
    candidate += '}'
    openCurly -= 1
  }

  try {
    return { ok: true, parsed: JSON.parse(candidate), repaired: true, fixedText: candidate }
  } catch (err) {
    return {
      ok: false,
      repaired: false,
      fixedText: candidate,
      error: err instanceof Error ? err.message : 'Unable to repair JSON'
    }
  }
}

export interface ContextChunk {
  id: string
  source: 'memory' | 'notes' | 'docs' | 'mcp'
  title: string
  tokens: number
  preview: string
  enabled: boolean
}

export function registerIntelligenceService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  let incognitoEnabled = false
  let backgroundPausedForImg2Img = false
  let activeChunks: ContextChunk[] = []

  const getActiveProfile = (): {
    profile: IntelligenceProfileId
    autoTune: boolean
    reasoningDepth: 'off' | 'quick' | 'deep'
  } =>
    getProKv(api, 'power:intelligence:state', {
      profile: 'balanced' as IntelligenceProfileId,
      autoTune: true,
      reasoningDepth: 'quick' as 'off' | 'quick' | 'deep'
    })

  api.registerIpcHandler('pro:intelligence:get', () => {
    const state = getActiveProfile()
    return {
      ...state,
      profiles: INTELLIGENCE_PROFILES,
      modeDefaults: MODE_DEFAULT_PROFILES,
      activeConfig: INTELLIGENCE_PROFILES[state.profile]
    }
  })

  api.registerIpcHandler(
    'pro:intelligence:set',
    (
      _e,
      patch?: {
        profile?: IntelligenceProfileId
        mode?: string
        autoTune?: boolean
        reasoningDepth?: 'off' | 'quick' | 'deep'
      } | null
    ) => {
      const current = getActiveProfile()
      const modeProfile =
        patch?.mode && current.autoTune ? MODE_DEFAULT_PROFILES[patch.mode] : undefined
      const next = {
        profile: patch?.profile ?? modeProfile ?? current.profile,
        autoTune: patch?.autoTune ?? current.autoTune,
        reasoningDepth: patch?.reasoningDepth ?? current.reasoningDepth
      }
      setProKv(api, 'power:intelligence:state', next)
      return {
        ...next,
        activeConfig: INTELLIGENCE_PROFILES[next.profile]
      }
    }
  )

  // Personas / Gems
  api.registerIpcHandler('pro:personas:list', () =>
    getProKv<PersonaGem[]>(api, 'power:personas', DEFAULT_PERSONAS)
  )

  api.registerIpcHandler('pro:personas:save', (_e, persona: Partial<PersonaGem>) => {
    const list = getProKv<PersonaGem[]>(api, 'power:personas', DEFAULT_PERSONAS)
    const item: PersonaGem = {
      id: persona.id || crypto.randomUUID(),
      name: String(persona.name ?? 'Custom Persona').trim(),
      role: String(persona.role ?? '').trim(),
      systemPrompt: String(persona.systemPrompt ?? '').trim(),
      profile: persona.profile ?? 'balanced',
      slashCommand: String(persona.slashCommand ?? '/custom').trim()
    }
    const exists = list.some((p) => p.id === item.id)
    const next = exists ? list.map((p) => (p.id === item.id ? item : p)) : [...list, item]
    setProKv(api, 'power:personas', next)
    return next
  })

  api.registerIpcHandler('pro:personas:delete', (_e, id: unknown) => {
    const list = getProKv<PersonaGem[]>(api, 'power:personas', DEFAULT_PERSONAS)
    const next = list.filter((p) => p.id !== String(id ?? ''))
    setProKv(api, 'power:personas', next)
    return next
  })

  // Slash prompts
  api.registerIpcHandler('pro:slash-prompts:list', () =>
    getProKv<SlashPromptSnippet[]>(api, 'power:slash_prompts', DEFAULT_SLASH_PROMPTS)
  )

  api.registerIpcHandler('pro:slash-prompts:save', (_e, snippet: Partial<SlashPromptSnippet>) => {
    const list = getProKv<SlashPromptSnippet[]>(api, 'power:slash_prompts', DEFAULT_SLASH_PROMPTS)
    const item: SlashPromptSnippet = {
      id: snippet.id || crypto.randomUUID(),
      command: String(snippet.command ?? '/prompt').trim(),
      title: String(snippet.title ?? 'Prompt').trim(),
      template: String(snippet.template ?? '')
    }
    const next = list.some((s) => s.id === item.id)
      ? list.map((s) => (s.id === item.id ? item : s))
      : [...list, item]
    setProKv(api, 'power:slash_prompts', next)
    return next
  })

  // Tool-call JSON repair
  api.registerIpcHandler('pro:tools:repair-json', (_e, raw: unknown) =>
    repairToolCallJson(String(raw ?? ''))
  )

  // Pre-flight VRAM fit & dual-GPU split estimator
  api.registerIpcHandler(
    'pro:runtime:vram-estimate',
    (
      _e,
      input: {
        modelSizeGB?: number
        ctxSize?: number
        gpus?: Array<{ name: string; memoryMB: number }>
      } = {}
    ) => {
      const modelSizeGB = Math.max(0.5, Number(input.modelSizeGB) || 6)
      const ctxSize = Math.max(2048, Number(input.ctxSize) || 8192)
      const kvCacheGB = (ctxSize / 8192) * 0.85
      const overheadGB = 0.7
      const requiredGB = Number((modelSizeGB + kvCacheGB + overheadGB).toFixed(2))
      const gpus =
        Array.isArray(input.gpus) && input.gpus.length > 0
          ? input.gpus
          : [{ name: 'System RAM fallback', memoryMB: Math.round(os.totalmem() / (1024 * 1024)) }]
      const totalVramGB = Number(
        (gpus.reduce((sum, g) => sum + (g.memoryMB || 0), 0) / 1024).toFixed(2)
      )
      const fits = totalVramGB >= requiredGB
      const splitRatio =
        gpus.length > 1
          ? gpus.map((g) => Math.max(1, Math.round((g.memoryMB / (totalVramGB * 1024)) * 100)))
          : [100]
      const recommendedCtx =
        totalVramGB >= modelSizeGB + 6
          ? 32768
          : totalVramGB >= modelSizeGB + 3
            ? 16384
            : totalVramGB >= modelSizeGB + 1.5
              ? 8192
              : 4096

      return {
        modelSizeGB,
        ctxSize,
        kvCacheGB: Number(kvCacheGB.toFixed(2)),
        requiredGB,
        totalVramGB,
        fits,
        gpuCount: gpus.length,
        tensorSplit: splitRatio.join(','),
        recommendedCtx,
        recommendedGpuLayers: fits
          ? 'all'
          : Math.max(8, Math.floor((totalVramGB / requiredGB) * 32))
      }
    }
  )

  // Task-tier model routing + img2img pause
  api.registerIpcHandler('pro:routing:get', () => ({
    ...getProKv(api, 'power:routing', {
      backgroundModel: 'auto-fast',
      chatModel: 'active',
      codingModel: 'active',
      autoPauseDuringImg2Img: true
    }),
    backgroundPausedForImg2Img
  }))

  api.registerIpcHandler('pro:routing:set', (_e, patch?: Record<string, unknown> | null) => {
    const cur = getProKv(api, 'power:routing', {
      backgroundModel: 'auto-fast',
      chatModel: 'active',
      codingModel: 'active',
      autoPauseDuringImg2Img: true
    })
    const next = { ...cur, ...(patch ?? {}) }
    setProKv(api, 'power:routing', next)
    return { ...next, backgroundPausedForImg2Img }
  })

  api.registerIpcHandler('pro:routing:pause-background', (_e, paused: unknown) => {
    backgroundPausedForImg2Img = Boolean(paused)
    return { backgroundPausedForImg2Img }
  })

  // Incognito mode & Chat branching
  api.registerIpcHandler('pro:chat:incognito:get', () => ({ enabled: incognitoEnabled }))
  api.registerIpcHandler('pro:chat:incognito:set', (_e, enabled: unknown) => {
    incognitoEnabled = Boolean(enabled)
    return { enabled: incognitoEnabled }
  })

  api.registerIpcHandler(
    'pro:chat:branch',
    (
      _e,
      input?: { sourceConversationId?: string; upToMessageIndex?: number; title?: string } | null
    ) => {
      const db = api.getDB()
      const newId = `branch-${crypto.randomUUID()}`
      const msgs = db
        .prepare(`SELECT role, content FROM rag_messages WHERE conversation_id = ? ORDER BY id ASC`)
        .all(String(input?.sourceConversationId ?? '')) as Array<{ role: string; content: string }>
      const slice =
        typeof input?.upToMessageIndex === 'number'
          ? msgs.slice(0, Math.max(1, input.upToMessageIndex + 1))
          : msgs
      const title = input?.title || `Branch (${slice.length} msgs)`
      try {
        db.prepare(
          `INSERT INTO rag_conversations (id, title, created_at, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`
        ).run(newId, title)
        for (const m of slice) {
          db.prepare(
            `INSERT INTO rag_messages (conversation_id, role, content, created_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)`
          ).run(newId, m.role, m.content)
        }
      } catch {
        // Fallback if schema differs
      }
      return { ok: true, conversationId: newId, copiedMessages: slice.length }
    }
  )

  // Context budget meter + compact + chunk inspector
  api.registerIpcHandler(
    'pro:context:estimate',
    (
      _e,
      input?: {
        text?: string
        messages?: Array<{ content?: string | null }>
        ctxSize?: number
      } | null
    ) => {
      const totalChars =
        (input?.text?.length ?? 0) +
        (input?.messages ?? []).reduce((sum, m) => sum + (m.content?.length ?? 0), 0)
      const estimatedTokens = Math.ceil(totalChars / 4)
      const ctxSize = Math.max(2048, Number(input?.ctxSize) || 8192)
      const pct = Math.min(100, Math.round((estimatedTokens / ctxSize) * 100))
      return { estimatedTokens, ctxSize, percent: pct, needsCompact: pct >= 75 }
    }
  )

  api.registerIpcHandler(
    'pro:context:compact',
    (_e, messages: Array<{ role: string; content: string }> = []) => {
      if (!Array.isArray(messages) || messages.length === 0) {
        return { summary: '', compactedCount: 0 }
      }
      const bullets = messages
        .slice(0, Math.max(1, messages.length - 2))
        .map((m) => `- [${m.role}] ${m.content.replace(/\s+/g, ' ').slice(0, 140)}`)
      const summary = `Compacted conversation summary (${bullets.length} earlier turns):\n${bullets.join('\n')}`
      return { summary, compactedCount: bullets.length }
    }
  )

  api.registerIpcHandler('pro:context:chunks:get', () => activeChunks)
  api.registerIpcHandler('pro:context:chunks:set', (_e, chunks: ContextChunk[]) => {
    activeChunks = Array.isArray(chunks) ? chunks : []
    return activeChunks
  })
  api.registerIpcHandler('pro:context:chunks:toggle', (_e, id: unknown, enabled: unknown) => {
    activeChunks = activeChunks.map((c) =>
      c.id === String(id) ? { ...c, enabled: Boolean(enabled) } : c
    )
    return activeChunks
  })

  // Structured Extractor (JSON / CSV from text, OCR, or transcripts)
  api.registerIpcHandler(
    'pro:extract:structured',
    (_e, input?: { text?: string; format?: 'json' | 'csv'; fields?: string[] } | null) => {
      const text = String(input?.text ?? '')
      const fields =
        Array.isArray(input?.fields) && input.fields.length > 0
          ? input.fields
          : ['item', 'owner', 'due']
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
      const rows = lines.map((line) => {
        const record: Record<string, string> = {}
        const ownerMatch = line.match(/@([A-Za-z0-9_.-]+)/)
        const dueMatch = line.match(
          /\b(today|tomorrow|monday|tuesday|wednesday|thursday|friday|\d{4}-\d{2}-\d{2})\b/i
        )
        for (const f of fields) {
          const key = f.toLowerCase()
          if (key === 'owner' || key === 'person') record[f] = ownerMatch?.[1] ?? ''
          else if (key === 'due' || key === 'date') record[f] = dueMatch?.[1] ?? ''
          else record[f] = line.replace(/^[-*•\d.)\s]+/, '')
        }
        return record
      })
      if (input?.format === 'csv') {
        const header = fields.join(',')
        const body = rows.map((r) =>
          fields.map((f) => `"${String(r[f] ?? '').replace(/"/g, '""')}"`).join(',')
        )
        return { format: 'csv', output: [header, ...body].join('\n'), count: rows.length }
      }
      return { format: 'json', rows, output: JSON.stringify(rows, null, 2), count: rows.length }
    }
  )

  // Prompt & Skill Eval Playground
  api.registerIpcHandler('pro:eval:list', () =>
    getProKv<Array<{ id: string; name: string; prompt: string; cases: string[] }>>(
      api,
      'power:evals',
      []
    )
  )
  api.registerIpcHandler(
    'pro:eval:save',
    (_e, suite: { id?: string; name: string; prompt: string; cases: string[] }) => {
      const list = getProKv<Array<{ id: string; name: string; prompt: string; cases: string[] }>>(
        api,
        'power:evals',
        []
      )
      const entry = {
        id: suite.id || crypto.randomUUID(),
        name: String(suite.name || 'Eval suite'),
        prompt: String(suite.prompt || ''),
        cases: Array.isArray(suite.cases) ? suite.cases : []
      }
      const next = list.some((s) => s.id === entry.id)
        ? list.map((s) => (s.id === entry.id ? entry : s))
        : [...list, entry]
      setProKv(api, 'power:evals', next)
      return next
    }
  )
}
