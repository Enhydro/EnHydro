import type { ToolLlm } from './board-tools'

type ModelReply = Awaited<ReturnType<ToolLlm['streamChat']>>

export function outputUsage(
  reply: ModelReply,
  reasoning: string,
  maxOutputTokens?: number
): { tokens: number | null; estimatedTokens?: boolean } {
  if (reply.metrics?.completionTokens !== undefined) {
    return { tokens: reply.metrics.completionTokens }
  }
  if (maxOutputTokens === undefined) return { tokens: null }
  // Use bytes as a conservative fallback for common local tokenizers. The cap applied to
  // the request also bounds the fallback when a remote service omits its usage metadata.
  const output =
    reply.content + reasoning + reply.toolCalls.map((call) => call.name + call.arguments).join('')
  return {
    tokens: Math.min(maxOutputTokens, Buffer.byteLength(output, 'utf8')),
    estimatedTokens: true
  }
}
