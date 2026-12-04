import crypto from 'node:crypto'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'

export type PersonalityScopeMode = 'global' | 'chat-only' | 'off'

export interface LearnedTrait {
  id: string
  category: 'stack' | 'style' | 'tone' | 'workflow' | 'custom'
  label: string
  value: string
  confidence: number
  pinned: boolean
  conversationId: string | null
  updatedAt: number
}

const GLOBAL_ENABLED_KEY = 'personality:auto_learn_enabled'
const GLOBAL_CUSTOM_ADDENDUM_KEY = 'personality:custom_addendum'

export function registerPersonalityService(api: ProMainApi): void {
  ensureProCrmSchema(api)

  api.runMigration(
    `
    CREATE TABLE IF NOT EXISTS learned_personality_traits (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      label TEXT NOT NULL,
      value TEXT NOT NULL,
      confidence REAL NOT NULL DEFAULT 0.6,
      pinned INTEGER NOT NULL DEFAULT 0,
      conversation_id TEXT,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS chat_personality_scopes (
      conversation_id TEXT PRIMARY KEY,
      mode TEXT NOT NULL DEFAULT 'global',
      custom_addendum TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL
    );
    `
  )

  const db = (): ReturnType<ProMainApi['getDB']> => api.getDB()

  const getScope = (
    conversationId?: string
  ): { mode: PersonalityScopeMode; customAddendum: string } => {
    if (!conversationId) {
      const enabled = getProKv<boolean>(api, GLOBAL_ENABLED_KEY, true)
      return {
        mode: enabled ? 'global' : 'off',
        customAddendum: getProKv<string>(api, GLOBAL_CUSTOM_ADDENDUM_KEY, '')
      }
    }
    const row = db()
      .prepare(
        'SELECT mode, custom_addendum FROM chat_personality_scopes WHERE conversation_id = ?'
      )
      .get(conversationId) as { mode: PersonalityScopeMode; custom_addendum: string } | undefined
    if (row) return { mode: row.mode, customAddendum: row.custom_addendum }
    const enabled = getProKv<boolean>(api, GLOBAL_ENABLED_KEY, true)
    return {
      mode: enabled ? 'global' : 'off',
      customAddendum: ''
    }
  }

  const listTraits = (conversationId?: string): LearnedTrait[] => {
    const scope = getScope(conversationId)
    if (scope.mode === 'off') return []
    const rows = (
      scope.mode === 'chat-only' && conversationId
        ? db()
            .prepare(
              `SELECT id, category, label, value, confidence, pinned, conversation_id AS conversationId, updated_at AS updatedAt
               FROM learned_personality_traits
               WHERE conversation_id = ?
               ORDER BY pinned DESC, confidence DESC, updated_at DESC`
            )
            .all(conversationId)
        : db()
            .prepare(
              `SELECT id, category, label, value, confidence, pinned, conversation_id AS conversationId, updated_at AS updatedAt
               FROM learned_personality_traits
               WHERE conversation_id IS NULL
               ORDER BY pinned DESC, confidence DESC, updated_at DESC`
            )
            .all()
    ) as Array<Record<string, unknown>>

    return rows.map((r) => ({
      id: String(r.id),
      category: (r.category ?? 'style') as LearnedTrait['category'],
      label: String(r.label),
      value: String(r.value),
      confidence: Number(r.confidence ?? 0.6),
      pinned: Boolean(r.pinned),
      conversationId: r.conversationId ? String(r.conversationId) : null,
      updatedAt: Number(r.updatedAt ?? Date.now())
    }))
  }

  const buildAddendum = (conversationId?: string): string => {
    const scope = getScope(conversationId)
    if (scope.mode === 'off') return ''
    const traits = listTraits(conversationId).slice(0, 10)
    const lines: string[] = []
    for (const t of traits) {
      lines.push(`- ${t.label}: ${t.value}`)
    }
    const custom =
      scope.mode === 'chat-only'
        ? scope.customAddendum
        : getProKv<string>(api, GLOBAL_CUSTOM_ADDENDUM_KEY, '')
    if (custom.trim()) lines.push(`- Custom preference: ${custom.trim()}`)
    if (lines.length === 0) return ''
    return `[Adaptive Learned Personality (${scope.mode})]\n${lines.join('\n')}`
  }

  const upsertTrait = (input: {
    category: LearnedTrait['category']
    label: string
    value: string
    confidence?: number
    pinned?: boolean
    conversationId?: string | null
  }): void => {
    const convId = input.conversationId ?? null
    const existing = (
      convId
        ? db()
            .prepare(
              'SELECT id, confidence, pinned FROM learned_personality_traits WHERE label = ? AND conversation_id = ?'
            )
            .get(input.label, convId)
        : db()
            .prepare(
              'SELECT id, confidence, pinned FROM learned_personality_traits WHERE label = ? AND conversation_id IS NULL'
            )
            .get(input.label)
    ) as { id: string; confidence: number; pinned: number } | undefined

    const now = Date.now()
    if (existing) {
      const nextConf = Math.min(1, Math.max(existing.confidence, input.confidence ?? 0.7) + 0.05)
      db()
        .prepare(
          'UPDATE learned_personality_traits SET value = ?, confidence = ?, pinned = ?, updated_at = ? WHERE id = ?'
        )
        .run(
          input.value,
          nextConf,
          input.pinned !== undefined ? (input.pinned ? 1 : 0) : existing.pinned,
          now,
          existing.id
        )
    } else {
      db()
        .prepare(
          `INSERT INTO learned_personality_traits (id, category, label, value, confidence, pinned, conversation_id, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          crypto.randomUUID(),
          input.category,
          input.label,
          input.value,
          input.confidence ?? 0.7,
          input.pinned ? 1 : 0,
          convId,
          now
        )
    }
  }

  api.registerIpcHandler('pro:personality:get', (_e, conversationId?: unknown) => {
    const convId = typeof conversationId === 'string' && conversationId ? conversationId : undefined
    const scope = getScope(convId)
    return {
      scope: scope.mode,
      autoLearn: getProKv<boolean>(api, GLOBAL_ENABLED_KEY, true),
      customAddendum:
        scope.mode === 'chat-only'
          ? scope.customAddendum
          : getProKv<string>(api, GLOBAL_CUSTOM_ADDENDUM_KEY, ''),
      traits: listTraits(convId),
      addendum: buildAddendum(convId)
    }
  })

  api.registerIpcHandler(
    'pro:personality:set-scope',
    (
      _e,
      input?: {
        conversationId?: string
        mode?: PersonalityScopeMode
        customAddendum?: string
      } | null
    ) => {
      const mode: PersonalityScopeMode =
        input?.mode === 'chat-only' || input?.mode === 'off' ? input.mode : 'global'
      if (input?.conversationId) {
        db()
          .prepare(
            `INSERT INTO chat_personality_scopes (conversation_id, mode, custom_addendum, updated_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(conversation_id) DO UPDATE SET mode = excluded.mode,
               custom_addendum = COALESCE(?, chat_personality_scopes.custom_addendum),
               updated_at = excluded.updated_at`
          )
          .run(
            input.conversationId,
            mode,
            input.customAddendum ?? '',
            Date.now(),
            input.customAddendum ?? null
          )
      } else {
        setProKv(api, GLOBAL_ENABLED_KEY, mode !== 'off')
        if (typeof input?.customAddendum === 'string') {
          setProKv(api, GLOBAL_CUSTOM_ADDENDUM_KEY, input.customAddendum)
        }
      }
      return { ok: true, scope: mode, addendum: buildAddendum(input?.conversationId) }
    }
  )

  api.registerIpcHandler(
    'pro:personality:observe',
    (
      _e,
      signal?: {
        conversationId?: string
        text?: string
        mode?: string
        verbosity?: 'concise' | 'detailed'
      } | null
    ) => {
      const convId = signal?.conversationId
      const scope = getScope(convId)
      if (scope.mode === 'off') return { ok: true, skipped: true }
      const targetConv = scope.mode === 'chat-only' && convId ? convId : null
      const raw = String(signal?.text ?? '')

      // Detect coding languages & preferences locally from user prompts
      const langs: string[] = []
      if (/\b(typescript|tsx|vitest|electron|react)\b/i.test(raw)) langs.push('TypeScript/React')
      if (/\b(python|pytest|pytorch|cuda|fastapi)\b/i.test(raw)) langs.push('Python/ML')
      if (/\b(rust|cargo)\b/i.test(raw)) langs.push('Rust')
      if (langs.length > 0) {
        upsertTrait({
          category: 'stack',
          label: 'Primary stack',
          value: langs.join(', '),
          conversationId: targetConv
        })
      }
      if (
        signal?.verbosity === 'concise' ||
        /\b(concise|short|brief|tl;dr|diff only)\b/i.test(raw)
      ) {
        upsertTrait({
          category: 'style',
          label: 'Response style',
          value: 'Concise, direct, diff-first answers',
          conversationId: targetConv
        })
      } else if (
        signal?.verbosity === 'detailed' ||
        /\b(deep dive|explain thoroughly|step by step)\b/i.test(raw)
      ) {
        upsertTrait({
          category: 'style',
          label: 'Response style',
          value: 'Structured step-by-step deep explanations',
          conversationId: targetConv
        })
      }
      if (signal?.mode) {
        upsertTrait({
          category: 'workflow',
          label: 'Frequent mode',
          value: signal.mode,
          conversationId: targetConv
        })
      }
      return { ok: true, traits: listTraits(convId), addendum: buildAddendum(convId) }
    }
  )

  api.registerIpcHandler(
    'pro:personality:add-trait',
    (
      _e,
      input?: {
        category?: LearnedTrait['category']
        label: string
        value: string
        pinned?: boolean
        conversationId?: string
      } | null
    ) => {
      const scope = getScope(input?.conversationId)
      upsertTrait({
        category: input?.category ?? 'custom',
        label: String(input?.label || 'Preference').trim(),
        value: String(input?.value || '').trim(),
        pinned: input?.pinned ?? true,
        confidence: 1,
        conversationId:
          scope.mode === 'chat-only' && input?.conversationId ? input.conversationId : null
      })
      return { ok: true, traits: listTraits(input?.conversationId) }
    }
  )

  api.registerIpcHandler('pro:personality:pin', (_e, id: unknown, pinned: unknown) => {
    db()
      .prepare('UPDATE learned_personality_traits SET pinned = ?, updated_at = ? WHERE id = ?')
      .run(pinned ? 1 : 0, Date.now(), String(id ?? ''))
    return { ok: true }
  })

  api.registerIpcHandler('pro:personality:remove', (_e, id: unknown) => {
    db()
      .prepare('DELETE FROM learned_personality_traits WHERE id = ?')
      .run(String(id ?? ''))
    return { ok: true }
  })

  api.registerIpcHandler('pro:personality:reset', (_e, conversationId?: unknown) => {
    const convId = typeof conversationId === 'string' && conversationId ? conversationId : null
    if (convId) {
      db().prepare('DELETE FROM learned_personality_traits WHERE conversation_id = ?').run(convId)
      db().prepare('DELETE FROM chat_personality_scopes WHERE conversation_id = ?').run(convId)
    } else {
      db().prepare('DELETE FROM learned_personality_traits WHERE conversation_id IS NULL').run()
      setProKv(api, GLOBAL_CUSTOM_ADDENDUM_KEY, '')
    }
    return { ok: true }
  })
}
