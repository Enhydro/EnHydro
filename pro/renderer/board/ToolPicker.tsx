import type { BoardToolInfo } from '../../shared/board'

function warning(tool: BoardToolInfo): string {
  return [
    tool.needsApproval ? 'needs your approval' : null,
    tool.leavesDevice ? 'sends text off this computer' : null
  ]
    .filter(Boolean)
    .join(', ')
}

/** The tools one agent may call. Nothing is ticked until the user ticks it. */
export function ToolPicker({
  tools,
  picked,
  onChange
}: {
  tools: readonly BoardToolInfo[]
  picked: readonly string[]
  onChange: (picked: string[]) => void
}): React.JSX.Element | null {
  if (tools.length === 0) return null
  return (
    <details className="text-xs text-neutral-300">
      <summary className="cursor-pointer">
        Tools ({picked.length === 0 ? 'none' : picked.length})
      </summary>
      <ul className="mt-1 max-h-48 space-y-1 overflow-y-auto">
        {tools.map((tool) => (
          <li key={tool.name}>
            <label className="flex items-baseline gap-2">
              <input
                type="checkbox"
                checked={picked.includes(tool.name)}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...picked, tool.name]
                      : picked.filter((name) => name !== tool.name)
                  )
                }
              />
              <span>{tool.title}</span>
              {warning(tool) ? <span className="text-neutral-500">{warning(tool)}</span> : null}
            </label>
          </li>
        ))}
      </ul>
    </details>
  )
}
