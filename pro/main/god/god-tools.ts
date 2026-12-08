import { createHash, randomUUID } from 'node:crypto'
import type { ActionRecord } from '@offgrid/use'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { callHook, HOOKS } from '@offgrid/core/main/bootstrap/hookRegistry'
import { gateHost, whenActionParked } from '@offgrid/core/main/actions/gate-host'
import { productionToolAutonomy, runsWithoutAsking } from '@offgrid/core/main/actions/tool-autonomy'
import type { ToolContext, ToolExtension, ToolResult } from '@offgrid/core/main/tools'
import { formatTodayPromptNote, getTodaySummary } from '../crm/today-context'
import { appendNoteInVault, readNoteInVault, searchNotesInVault } from '../notes/notes-vault'

const READ_ONLY_TOOLS = new Set(['read_today', 'search_notes', 'read_note'])
const ALL_TOOLS = new Set([
  'read_today',
  'search_notes',
  'read_note',
  'add_todo',
  'complete_todo',
  'append_note'
])

function parseDueTimestamp(raw: unknown): { due: string | null; dueAt: number | null } {
  if (typeof raw !== 'string' || !raw.trim()) return { due: null, dueAt: null }
  const trimmed = raw.trim()
  const parsed = Date.parse(trimmed)
  return { due: trimmed, dueAt: Number.isFinite(parsed) ? parsed : null }
}

export function executeGodMutation(
  api: ProMainApi,
  name: string,
  args: Record<string, unknown>
): string {
  const db = api.getDB()
  if (name === 'add_todo') {
    const text = typeof args.text === 'string' ? args.text.trim() : ''
    if (!text) throw new Error('To-do text is required.')
    const { due, dueAt } = parseDueTimestamp(args.due)
    const now = Date.now()
    const info = db
      .prepare(
        `INSERT INTO action_items (text, raw_text, due, due_at, status, source_app, created_at)
         VALUES (?, ?, ?, ?, 'open', 'God', ?)`
      )
      .run(text, text, due, dueAt, now)
    return `Added to-do #${Number(info.lastInsertRowid)}: ${text}${due ? ` (due ${due})` : ''}.`
  }

  if (name === 'complete_todo') {
    const id = typeof args.id === 'number' && Number.isFinite(args.id) ? args.id : null
    const text = typeof args.text === 'string' ? args.text.trim() : ''
    if (id !== null) {
      const res = db
        .prepare(`UPDATE action_items SET status = 'done' WHERE id = ? AND status != 'done'`)
        .run(id)
      if (res.changes === 0) throw new Error(`No open to-do found with id #${id}.`)
      return `Marked to-do #${id} as done.`
    }
    if (!text) throw new Error('Provide either a to-do id or text to complete.')
    const row = db
      .prepare(
        `SELECT id, text FROM action_items
         WHERE status IN ('open', 'suggested') AND LOWER(text) LIKE LOWER(?)
         ORDER BY created_at DESC LIMIT 1`
      )
      .get(`%${text}%`) as { id: number; text: string } | undefined
    if (!row) throw new Error(`No open to-do matching "${text}".`)
    db.prepare(`UPDATE action_items SET status = 'done' WHERE id = ?`).run(row.id)
    return `Marked to-do #${row.id} ("${row.text}") as done.`
  }

  if (name === 'append_note') {
    const notePath = typeof args.path === 'string' ? args.path : ''
    const content = typeof args.content === 'string' ? args.content : ''
    if (!content.trim()) throw new Error('Note content to append cannot be empty.')
    const saved = appendNoteInVault(api, notePath, content)
    return `Appended to note "${saved.path}".`
  }

  throw new Error(`Unknown tool: ${name}`)
}

function mutationIntent(name: string, args: Record<string, unknown>): string {
  if (name === 'add_todo') return `Add to-do: ${String(args.text ?? '').trim()}`
  if (name === 'complete_todo') {
    return typeof args.id === 'number'
      ? `Complete to-do #${args.id}`
      : `Complete to-do matching "${String(args.text ?? '').trim()}"`
  }
  if (name === 'append_note') return `Append to note: ${String(args.path ?? '').trim()}`
  return name
}

const UNTRUSTED_CONTEXT_TTL_MS = 30 * 60_000
const readTodayAtByConversation = new Map<string, number>()

function pruneReadTodayContext(nowMs: number): void {
  for (const [key, recordedAt] of readTodayAtByConversation) {
    if (nowMs - recordedAt >= UNTRUSTED_CONTEXT_TTL_MS) {
      readTodayAtByConversation.delete(key)
    }
  }
}

export function createGodStage2ToolExtension(api: ProMainApi): ToolExtension {
  return {
    id: 'pro-god-eyes',
    category: 'tool',
    schemas: () => [
      {
        type: 'function',
        function: {
          name: 'read_today',
          description:
            "Read today's date/time, upcoming calendar events (or whether calendar is connected), and open to-dos.",
          parameters: { type: 'object', properties: {} }
        }
      },
      {
        type: 'function',
        function: {
          name: 'search_notes',
          description: 'Search local markdown notes in the Notes vault by keyword.',
          parameters: {
            type: 'object',
            properties: {
              query: { type: 'string', description: 'Search text (empty lists recent notes).' },
              limit: { type: 'number', description: 'Maximum results (default 10).' }
            },
            required: ['query']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'read_note',
          description: 'Read the full markdown contents of a note by path or title.',
          parameters: {
            type: 'object',
            properties: {
              path: { type: 'string', description: 'Relative note path or note title.' }
            },
            required: ['path']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'add_todo',
          description: 'Add an open to-do item with an optional due date.',
          parameters: {
            type: 'object',
            properties: {
              text: { type: 'string', description: 'The to-do item text.' },
              due: { type: 'string', description: 'Optional due date (e.g. 2026-12-06).' }
            },
            required: ['text']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'complete_todo',
          description: 'Mark an open to-do as done by numeric id or text match.',
          parameters: {
            type: 'object',
            properties: {
              id: { type: 'number', description: 'Numeric to-do id.' },
              text: { type: 'string', description: 'Substring to match if id is unknown.' }
            }
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'append_note',
          description: 'Append markdown text to a note in the Notes vault.',
          parameters: {
            type: 'object',
            properties: {
              path: { type: 'string', description: 'Relative note path (e.g. daily/today.md).' },
              content: { type: 'string', description: 'Markdown text to append.' }
            },
            required: ['path', 'content']
          }
        }
      }
    ],
    canHandle: (name) => ALL_TOOLS.has(name),
    isReadOnlyTool: (name) => READ_ONLY_TOOLS.has(name),
    async execute(name, args, context?: ToolContext): Promise<ToolResult> {
      try {
        if (name === 'read_today') {
          const nowMs = Date.now()
          pruneReadTodayContext(nowMs)
          const convoKey = context?.conversationId ?? '__chat__'
          readTodayAtByConversation.set(convoKey, nowMs)
          return {
            status: 'completed',
            text: formatTodayPromptNote(getTodaySummary(api))
          }
        }
        if (name === 'search_notes') {
          const query = typeof args.query === 'string' ? args.query : ''
          const limit =
            typeof args.limit === 'number' && args.limit > 0 ? Math.min(args.limit, 25) : 10
          const matches = searchNotesInVault(api, query, limit)
          return {
            status: 'completed',
            text:
              matches.length === 0
                ? 'No matching notes found.'
                : JSON.stringify(matches, null, 2)
          }
        }
        if (name === 'read_note') {
          const notePath = typeof args.path === 'string' ? args.path : ''
          const note = readNoteInVault(api, notePath)
          return {
            status: 'completed',
            text: `# ${note.path}\n\n${note.content}`
          }
        }

        const nowMs = Date.now()
        pruneReadTodayContext(nowMs)
        const convoKey = context?.conversationId ?? '__chat__'
        const readTodayAt = readTodayAtByConversation.get(convoKey)
        const hasUntrustedReadToday = readTodayAt !== undefined && nowMs - readTodayAt < UNTRUSTED_CONTEXT_TTL_MS
        const isRoutine = context?.actionSource === 'routine'
        const needsApproval =
          hasUntrustedReadToday ||
          (isRoutine &&
            !runsWithoutAsking(
              {
                source: 'routine',
                sourceRef: context.conversationId,
                createdAt: Date.now()
              },
              productionToolAutonomy
            ))

        if (needsApproval) {
          const actionId = `god_${randomUUID()}`
          const now = Date.now()
          const payloadHash = createHash('sha256')
            .update(JSON.stringify({ name, args }))
            .digest('hex')
          const intent = mutationIntent(name, args)
          const record: ActionRecord = {
            id: actionId,
            type: name === 'add_todo' || name === 'complete_todo' ? 'reminder' : 'connector',
            intent,
            args: { tool: name, ...args },
            risk: 'mutate',
            source: isRoutine ? 'routine' : 'chat',
            sourceRef: context?.conversationId ?? 'chat',
            payloadHash,
            rail: 'semantic',
            idempotencyKey: `${name}:${payloadHash}`,
            attempts: 0,
            attemptLog: [],
            state: 'awaiting_approval',
            createdAt: now,
            updatedAt: now
          }

          const decisionPromise = gateHost({ action: record }).then((decision) => {
            if (decision.kind === 'approve' || decision.kind === 'edit') {
              const effectiveArgs = decision.kind === 'edit' ? decision.args : args
              try {
                const text = executeGodMutation(api, name, effectiveArgs)
                callHook(HOOKS.actionsObserveTaskResult, { id: actionId, status: 'completed' })
                return { status: 'completed' as const, text }
              } catch (err) {
                callHook(HOOKS.actionsObserveTaskResult, { id: actionId, status: 'failed' })
                return {
                  status: 'failed' as const,
                  text: err instanceof Error ? err.message : String(err)
                }
              }
            }
            callHook(HOOKS.actionsObserveTaskResult, { id: actionId, status: 'failed' })
            return {
              status: 'failed' as const,
              text: decision.reason || 'Rejected by user.'
            }
          })

          const outcome = await Promise.race([
            decisionPromise,
            whenActionParked(actionId).then(() => 'parked' as const)
          ])
          if (outcome === 'parked') {
            void decisionPromise.catch(() => {})
            return {
              status: 'pending',
              text: `Waiting for user approval in Actions > Approvals: ${intent}.`
            }
          }
          return outcome
        }

        return {
          status: 'completed',
          text: executeGodMutation(api, name, args)
        }
      } catch (error) {
        return {
          status: 'failed',
          text: error instanceof Error ? error.message : String(error)
        }
      }
    }
  }
}
