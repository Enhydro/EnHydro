/**
 * One agent turn that may use tools. The agent is offered only the tools on its own list, and a
 * call to anything else is refused here before it can run.
 */
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import type { BoardAgent, BoardMessage } from '../../shared/board'
import type { AgentReply, RecordBoardEvent } from './board-run'
import { outputUsage } from './board-token-usage'

export type BoardTools = ProMainApi['agentTools']
export type ToolLlm = Pick<ProMainApi['llm'], 'streamChat'>

/** Rounds of tool calls in one turn; after them the agent has to answer. */
const MAX_TOOL_ROUNDS = 3
const MAX_RESULT_CHARS = 4_000
const MAX_SHOWN_ARGS_CHARS = 300

export interface ToolTurn {
  agent: BoardAgent
  messages: readonly unknown[]
  llm: ToolLlm
  tools: BoardTools
  context: { projectId: string | null; sourceRef: string }
  /** Puts what a call did on the board. */
  record: RecordBoardEvent
  signal: AbortSignal
  maxOutputTokens?: number
  userCalculation?: string
}

function parseArgs(raw: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(raw.trim() || '{}')
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

const clip = (text: string, limit: number): string =>
  text.length > limit ? `${text.slice(0, limit)}… (cut short)` : text

const calculatorArgs = (expression: string): { expression: string } => ({ expression })

/** Follow an explicit calculator instruction written by the user, once per request. */
export function requestedBoardCalculation(
  goal: string,
  history: readonly BoardMessage[]
): string | undefined {
  const latestUser = history.findLastIndex((message) => message.authorKind === 'user')
  const instruction = history[latestUser]?.text ?? goal
  const expression =
    /(?:^|[.?!\n]\s+)(?:please\s+)?(?:call|use) (?:the )?calculator(?: tool)? with (?:the )?expression "([^"\r\n]{1,160})"/i.exec(
      instruction
    )?.[1]
  if (!expression) return undefined
  const recordedArgs = JSON.stringify(calculatorArgs(expression))
  return history
    .slice(latestUser + 1)
    .some(
      (post) =>
        post.authorKind === 'tool' && post.text.split('\n', 1)[0]?.endsWith(` ${recordedArgs}`)
    )
    ? undefined
    : expression
}

export async function runToolTurn(turn: ToolTurn): Promise<AgentReply> {
  const { agent, llm, tools, signal, record, context } = turn
  const offered = (await tools.list()).filter((tool) => agent.tools.includes(tool.name))
  const messages: unknown[] = [...turn.messages]
  const calculator = offered.find(
    (tool) => tool.name === 'calculator' && !tool.needsApproval && !tool.leavesDevice
  )
  if (calculator && turn.userCalculation) {
    signal.throwIfAborted()
    const args = calculatorArgs(turn.userCalculation)
    const result = await tools.run(calculator.name, args, context)
    const output = clip(result.text, MAX_RESULT_CHARS)
    const rawArgs = JSON.stringify(args)
    const shownCall = `${calculator.title} ${rawArgs}`
    record(`${shownCall}\n${output}`, 'tool')
    if (result.status === 'awaiting-approval') {
      return {
        text: '',
        tokens: null,
        pending: { actionId: result.actionId, agentId: agent.id, call: shownCall }
      }
    }
    messages.push(
      {
        role: 'assistant',
        content: null,
        tool_calls: [
          {
            id: 'call_board_calculator',
            type: 'function',
            function: { name: calculator.name, arguments: rawArgs }
          }
        ]
      },
      { role: 'tool', tool_call_id: 'call_board_calculator', content: output }
    )
  }
  let remaining = turn.maxOutputTokens
  let tokens: number | null = null
  let estimated = false
  const usage = (): Pick<AgentReply, 'tokens' | 'estimatedTokens'> => ({
    tokens,
    ...(estimated ? { estimatedTokens: true } : {})
  })

  for (let round = 0; ; round += 1) {
    signal.throwIfAborted()
    const schemas = round < MAX_TOOL_ROUNDS ? offered.map((tool) => tool.schema) : []
    let reasoning = ''
    const reply = await llm.streamChat(
      messages,
      (text, kind) => {
        if (kind === 'reasoning') reasoning += text
      },
      {
        ...(schemas.length > 0 ? { tools: schemas } : {}),
        thinking: false,
        signal,
        maxTokens: remaining
      }
    )
    signal.throwIfAborted()
    const measured = outputUsage(reply, reasoning, remaining)
    if (measured.tokens !== null) {
      tokens = (tokens ?? 0) + measured.tokens
      estimated ||= measured.estimatedTokens === true
      if (remaining !== undefined) remaining -= measured.tokens
    }
    if (
      schemas.length === 0 ||
      reply.toolCalls.length === 0 ||
      (remaining !== undefined && remaining <= 0)
    ) {
      return { text: reply.content, ...usage() }
    }
    messages.push({
      role: 'assistant',
      content: reply.content || null,
      ...(reply.reasoningDetails?.length ? { reasoning_details: reply.reasoningDetails } : {}),
      tool_calls: reply.toolCalls.map((call) => ({
        id: call.id,
        type: 'function',
        function: { name: call.name, arguments: call.arguments }
      }))
    })
    for (const call of reply.toolCalls) {
      signal.throwIfAborted()
      const answer = (content: string): void =>
        void messages.push({ role: 'tool', tool_call_id: call.id, content })
      const tool = offered.find((candidate) => candidate.name === call.name)
      if (!tool) {
        record(`Refused "${clip(call.name, 80)}": it is not on ${agent.name}'s tool list.`)
        answer('Refused: that tool is not on your list.')
        continue
      }
      const args = parseArgs(call.arguments)
      if (!args) {
        answer('Not run: the arguments were not a JSON object.')
        continue
      }
      const result = await tools.run(tool.name, args, context)
      const output = clip(result.text, MAX_RESULT_CHARS)
      const shownCall = `${tool.title} ${clip(JSON.stringify(args), MAX_SHOWN_ARGS_CHARS)}`
      const waitingWithoutPost = result.status === 'awaiting-approval' && !reply.content.trim()
      record(`${shownCall}\n${output}`, 'tool', waitingWithoutPost ? usage() : undefined)
      if (result.status === 'awaiting-approval') {
        // Nothing more runs until the user decides, including the rest of this round's calls.
        return {
          text: reply.content,
          ...(waitingWithoutPost ? { tokens: null } : usage()),
          pending: { actionId: result.actionId, agentId: agent.id, call: shownCall }
        }
      }
      answer(output)
    }
  }
}
