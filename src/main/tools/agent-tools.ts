/**
 * The tools a board agent can be given, and the one way it runs them. Reading tools run at once.
 * A connector tool that is not marked read-only goes to the approval queue through the action
 * engine, and runs only if the user approves it there.
 */
import { createHash, randomUUID } from 'node:crypto'
import type { ActionRecord, TickOutcome } from '@offgrid/use'
import { callConnectorTool, fetchTools, listConnectors } from '../mcp'
import { enabledToolSchemas, runTool, type ToolResult } from '../tools'
import {
  runChatConnectorAction,
  type ChatConnectorActionsPort
} from '../actions/chat-connector-action'
import { withdrawActionApproval } from '../actions/approval'
import {
  gateHost,
  onActionParked,
  rejectActionGatesFrom,
  resolveActionGate
} from '../actions/gate-host'
import { productionToolAutonomy, runsWithoutAsking } from '../actions/tool-autonomy'
import { getActionsRuntime } from '../actions/use-runtime'
import {
  buildConnectorToolSchema,
  formatConnectorToolResult,
  type ConnectorToolDefinition
} from './mcpConnectorToolExtension-logic'

export interface AgentToolSpec {
  name: string
  title: string
  description: string
  /** Changes something, so each call waits for the user's approval. */
  needsApproval: boolean
  /** Sends what the agent gives it off this computer. */
  leavesDevice: boolean
  /** The OpenAI function schema the model is offered. */
  schema: unknown
}

export type AgentToolResult =
  | { status: 'completed' | 'failed'; text: string }
  | { status: 'awaiting-approval'; text: string; actionId: string }

export interface AgentTools {
  list(): Promise<AgentToolSpec[]>
  run(
    name: string,
    args: Record<string, unknown>,
    context: { projectId: string | null; sourceRef: string }
  ): Promise<AgentToolResult>
  /** What came of a call that was waiting for approval; null if nothing was heard. */
  whenSettled(actionId: string): Promise<AgentToolResult | null>
  /** Refuses a waiting call, so a later approval cannot run it, and takes it out of the queue. */
  decline(actionId: string, reason: string): void
  /** Refuses every call still waiting that this source made, as `decline` does for one. */
  declineAllFrom(sourceRef: string, reason: string): void
}

/** Built-in tools an agent may be given. Screen reading and image generation are left out. */
const BUILTINS: Readonly<
  Record<string, { title: string; leavesDevice: boolean; needsApproval?: boolean }>
> = {
  get_workspace: { title: 'Active workspace', leavesDevice: false },
  read_file: { title: 'Read file', leavesDevice: false },
  write_file: { title: 'Write file', leavesDevice: false, needsApproval: true },
  edit_file: { title: 'Edit file', leavesDevice: false, needsApproval: true },
  list_dir: { title: 'List directory', leavesDevice: false },
  search_files: { title: 'Search files', leavesDevice: false },
  run_command: { title: 'Run command', leavesDevice: false, needsApproval: true },
  calculator: { title: 'Calculator', leavesDevice: false },
  get_datetime: { title: 'Date and time', leavesDevice: false },
  search_memory: { title: 'Memory search', leavesDevice: false },
  search_knowledge_base: { title: 'Project knowledge search', leavesDevice: false },
  web_search: { title: 'Web search', leavesDevice: true },
  read_url: { title: 'Read a web page', leavesDevice: true }
}

/** How long a waiting approval is listened for. */
const APPROVAL_WAIT_MS = 24 * 60 * 60_000

export interface AgentToolsBoundary {
  builtinSchemas(): Promise<unknown[]>
  runBuiltin(
    name: string,
    args: Record<string, unknown>,
    projectId: string | null
  ): Promise<ToolResult>
  connectors(): readonly { id: number; name: string; enabled: number }[]
  connectorTools(connectorId: number): Promise<ConnectorToolDefinition[]>
  callConnector(
    connectorId: number,
    tool: string,
    args: Record<string, unknown>
  ): Promise<{ ok: boolean; result?: unknown; error?: string }>
  actions(): ChatConnectorActionsPort
  rejectGate(actionId: string, reason: string): void
  /** Rejects the source's parked calls and returns their action ids. */
  rejectGatesFrom(sourceRef: string, reason: string): string[]
  withdrawApproval(actionId: string, reason: string): void
}

const production: AgentToolsBoundary = {
  builtinSchemas: async () =>
    (await enabledToolSchemas([], { projectActive: true, allMemory: true })).map(
      (entry) => entry.schema
    ),
  runBuiltin: (name, args, projectId) =>
    runTool(name, args, { projectId: projectId ?? undefined }, [], Object.keys(BUILTINS)),
  connectors: listConnectors,
  connectorTools: fetchTools,
  callConnector: callConnectorTool,
  actions: getActionsRuntime,
  rejectGate: (actionId, reason) => void resolveActionGate(actionId, { kind: 'reject', reason }),
  rejectGatesFrom: rejectActionGatesFrom,
  withdrawApproval: withdrawActionApproval
}

interface ConnectorCall {
  connectorId: number
  connector: string
  tool: string
}

type ListedTool = AgentToolSpec & { call?: ConnectorCall }

function builtinTool(schema: unknown): ListedTool | null {
  const fn = (schema as { function?: { name?: string; description?: string } }).function
  const known = fn?.name ? BUILTINS[fn.name] : undefined
  if (!fn?.name || !known) return null
  return {
    name: fn.name,
    title: known.title,
    description: fn.description ?? known.title,
    needsApproval: known.needsApproval === true,
    leavesDevice: known.leavesDevice,
    schema
  }
}

function connectorTool(
  connector: { id: number; name: string },
  tool: ConnectorToolDefinition
): ListedTool {
  const schema = buildConnectorToolSchema(connector, tool)
  const readOnly =
    tool.annotations?.readOnlyHint === true && tool.annotations.destructiveHint !== true
  return {
    name: schema.function.name,
    title: `${connector.name}: ${tool.name}`,
    description: tool.description ?? tool.name,
    needsApproval: !readOnly,
    leavesDevice: true,
    schema,
    call: { connectorId: connector.id, connector: connector.name, tool: tool.name }
  }
}

/** A connector reply as its text, when it holds only text; otherwise as it came. */
function readable(output: string): string {
  try {
    const { content } = JSON.parse(output) as { content?: { type?: string; text?: unknown }[] }
    if (!content?.length || !content.every((part) => part.type === 'text')) return output
    return content.map((part) => String(part.text)).join('\n')
  } catch {
    return output
  }
}

function settled(outcome: TickOutcome): AgentToolResult {
  if (outcome.outcome === 'rejected') {
    return { status: 'failed', text: 'You declined this action, so it did not run.' }
  }
  if (outcome.outcome === 'poisoned') return { status: 'failed', text: outcome.error }
  if (outcome.outcome === 'edited') {
    return { status: 'failed', text: 'The action was held for editing and did not run.' }
  }
  const detail = outcome.record.attemptLog.at(-1)?.detail
  if (outcome.outcome === 'needs_help') {
    return { status: 'failed', text: detail || 'The action could not be confirmed.' }
  }
  return { status: 'completed', text: detail ? readable(detail) : 'The action completed.' }
}

export function createAgentTools(boundary: AgentToolsBoundary = production): AgentTools {
  const listed = async (): Promise<ListedTool[]> => {
    const builtins = (await boundary.builtinSchemas()).flatMap((s) => builtinTool(s) ?? [])
    const enabled = boundary.connectors().filter((connector) => connector.enabled)
    const connected = await Promise.all(
      enabled.map(async (connector) => {
        try {
          const tools = await boundary.connectorTools(connector.id)
          return tools.map((tool) => connectorTool(connector, tool))
        } catch (error) {
          console.error(`[agent-tools] could not list ${connector.name}`, error)
          return []
        }
      })
    )
    return [...builtins, ...connected.flat()]
  }

  const propose = async (
    call: ConnectorCall,
    args: Record<string, unknown>,
    sourceRef: string
  ): Promise<AgentToolResult> => {
    // 'routine' is the action engine's name for "nobody is watching": a change always waits.
    const execution = await runChatConnectorAction(boundary.actions(), {
      ...call,
      args,
      sourceRef,
      source: 'routine'
    })
    switch (execution.kind) {
      case 'parked':
        return {
          status: 'awaiting-approval',
          actionId: execution.actionId,
          text: `Waiting for your approval in Actions > Approvals.`
        }
      case 'finished':
        return settled(execution.outcome)
      case 'running':
        return {
          status: 'awaiting-approval',
          actionId: execution.actionId,
          text: 'The action is running.'
        }
      case 'deduped':
        return { status: 'failed', text: 'That exact action is already waiting or running.' }
      case 'refused':
        return { status: 'failed', text: `The action was refused: ${execution.reason}` }
      case 'unavailable':
        return { status: 'failed', text: 'The action engine is not available.' }
    }
  }

  const pendingBuiltins = new Map<string, Promise<AgentToolResult>>()

  const proposeBuiltin = async (
    name: string,
    title: string,
    args: Record<string, unknown>,
    projectId: string | null,
    sourceRef: string
  ): Promise<AgentToolResult> => {
    const actionId = `builtin_${randomUUID()}`
    const now = Date.now()
    const payloadHash = createHash('sha256')
      .update(JSON.stringify({ name, args }))
      .digest('hex')
    const detail = String(args.path ?? args.command ?? name).slice(0, 120)
    const record: ActionRecord = {
      id: actionId,
      type: 'connector',
      intent: `${title}: ${detail}`,
      args: { tool: name, ...args },
      risk: 'mutate',
      source: 'routine',
      sourceRef,
      payloadHash,
      rail: 'semantic',
      idempotencyKey: `${name}:${payloadHash}`,
      attempts: 0,
      attemptLog: [],
      state: 'awaiting_approval',
      createdAt: now,
      updatedAt: now
    }
    const decisionPromise = gateHost(
      { action: record },
      { runsWithoutAsking: (action) => runsWithoutAsking(action, productionToolAutonomy) }
    ).then(async (decision) => {
      if (decision.kind === 'approve' || decision.kind === 'edit') {
        const effectiveArgs = decision.kind === 'edit' ? decision.args : args
        const result = await boundary.runBuiltin(name, effectiveArgs, projectId)
        return {
          status: result.status === 'failed' ? ('failed' as const) : ('completed' as const),
          text: result.text
        }
      }
      return {
        status: 'failed' as const,
        text: decision.reason || 'Rejected by user.'
      }
    })
    pendingBuiltins.set(actionId, decisionPromise)
    let unsubParked: (() => void) | undefined
    const parkedPromise = new Promise<'parked'>((resolve) => {
      unsubParked = onActionParked(actionId, () => resolve('parked'))
    })
    const outcome = await Promise.race([
      decisionPromise,
      parkedPromise
    ]).finally(() => unsubParked?.())
    if (outcome === 'parked') {
      void decisionPromise.catch(() => {})
      return {
        status: 'awaiting-approval',
        actionId,
        text: 'Waiting for your approval in Actions > Approvals.'
      }
    }
    pendingBuiltins.delete(actionId)
    return outcome
  }

  return {
    async list() {
      return (await listed()).map((tool) => ({
        name: tool.name,
        title: tool.title,
        description: tool.description,
        needsApproval: tool.needsApproval,
        leavesDevice: tool.leavesDevice,
        schema: tool.schema
      }))
    },
    async run(name, args, { projectId, sourceRef }) {
      const tool = (await listed()).find((candidate) => candidate.name === name)
      if (!tool) return { status: 'failed', text: `There is no tool called ${name}.` }
      try {
        if (!tool.call) {
          if (tool.needsApproval) {
            return await proposeBuiltin(name, tool.title, args, projectId, sourceRef)
          }
          const result = await boundary.runBuiltin(name, args, projectId)
          return {
            status: result.status === 'failed' ? 'failed' : 'completed',
            text: result.text
          }
        }
        if (tool.needsApproval) return await propose(tool.call, args, sourceRef)
        const reply = await boundary.callConnector(tool.call.connectorId, tool.call.tool, args)
        return reply.ok
          ? { status: 'completed', text: readable(formatConnectorToolResult(reply.result)) }
          : { status: 'failed', text: reply.error ?? 'The connector call failed.' }
      } catch (error) {
        console.error(`[agent-tools] ${name} failed`, error)
        return { status: 'failed', text: error instanceof Error ? error.message : String(error) }
      }
    },
    async whenSettled(actionId) {
      const pending = pendingBuiltins.get(actionId)
      if (pending !== undefined) {
        try {
          return await pending
        } finally {
          pendingBuiltins.delete(actionId)
        }
      }
      const outcome = await boundary.actions().waitForOutcome(actionId, APPROVAL_WAIT_MS)
      return outcome ? settled(outcome) : null
    },
    decline(actionId, reason) {
      boundary.rejectGate(actionId, reason)
      boundary.withdrawApproval(actionId, reason)
    },
    declineAllFrom(sourceRef, reason) {
      for (const actionId of boundary.rejectGatesFrom(sourceRef, reason)) {
        boundary.withdrawApproval(actionId, reason)
      }
    }
  }
}
