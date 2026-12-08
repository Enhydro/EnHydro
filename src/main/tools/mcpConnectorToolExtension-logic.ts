import type { ActionRisk } from '../actions/approval'
import type { ConnectorToolDefinition } from '../mcp'
export type { ConnectorToolDefinition } from '../mcp'

export const MCP_TOOL_PREFIX = 'mcp__'

export interface ConnectorToolSchema {
  type: 'function'
  function: {
    name: string
    description: string
    parameters: unknown
  }
}

export function isActionTool(tool: string): boolean {
  return !/^(list|get|search|read|fetch|whoami|describe)[_-]/i.test(tool)
}

/** Classify a connector tool for the shared approval seam. Respects MCP tool
 *  annotations when present (`destructiveHint` -> irreversible, `readOnlyHint` -> read)
 *  and falls back to conservative verb heuristics otherwise. */
export function riskOf(
  tool: string,
  annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean }
): ActionRisk {
  if (annotations?.destructiveHint === true) return 'irreversible'
  if (annotations?.readOnlyHint === true) return 'read'
  return isActionTool(tool) ? 'mutate' : 'read'
}

export function buildConnectorToolSchema(
  connector: { id: number; name: string },
  tool: ConnectorToolDefinition
): ConnectorToolSchema {
  return {
    type: 'function',
    function: {
      name: `${MCP_TOOL_PREFIX}${connector.id}__${tool.name}`,
      description: `[${connector.name}] ${tool.description ?? tool.name}`,
      parameters: (tool.inputSchema as Record<string, unknown> | undefined) ?? {
        type: 'object',
        properties: {}
      }
    }
  }
}

export function formatConnectorToolResult(result: unknown): string {
  const output = typeof result === 'string' ? result : JSON.stringify(result)
  return output.length > 8000 ? `${output.slice(0, 8000)}… (truncated)` : output
}
