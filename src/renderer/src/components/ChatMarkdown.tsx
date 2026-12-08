import { RichMarkdown } from '@renderer/lib/markdown/RichMarkdown'
import { openTaskSidePanel } from '@renderer/lib/task-side-panel'
import { useTaskSessions } from '@renderer/lib/task-session-store'
import type { ComponentProps } from 'react'
import type { Components } from 'react-markdown'
import { ChatMarkdownLink, chatMarkdownComponents } from './chat-markdown-components'

const TASK_REFERENCE_TEXT = /(\b(?:the\s+)?task reference(?:\s+is)?:\s*)([A-Za-z0-9_-]+)/gi
const TASK_REFERENCE_PREFIX = '#offgrid-task:'

function linkTaskReferences(content: string): string {
  return content.replace(
    TASK_REFERENCE_TEXT,
    (_match, prefix: string, taskId: string) =>
      `${prefix}[${taskId}](${TASK_REFERENCE_PREFIX}${taskId})`
  )
}

interface ChatMarkdownProps {
  content: string
  components?: Components
  variant?: ComponentProps<typeof RichMarkdown>['variant']
}

export function ChatMarkdown({
  content,
  components,
  variant
}: Readonly<ChatMarkdownProps>): React.JSX.Element {
  const { tasks } = useTaskSessions()
  const taskAwareComponents: Components = {
    ...chatMarkdownComponents,
    a: (props) => {
      const { href, children } = props
      if (!href?.startsWith(TASK_REFERENCE_PREFIX)) return <ChatMarkdownLink {...props} />
      const taskId = href.slice(TASK_REFERENCE_PREFIX.length)
      const task = tasks.find((candidate) => candidate.taskId === taskId)
      if (!task) return <span className="font-mono text-muted-foreground">{children}</span>
      return (
        <button
          type="button"
          className="font-mono text-green-500 underline underline-offset-2 hover:text-green-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-green-500"
          onClick={() => openTaskSidePanel({ taskId, kind: task.kind, detail: true })}
          aria-label={`Open task details for ${taskId}`}
        >
          {children}
        </button>
      )
    }
  }
  return (
    <RichMarkdown
      content={linkTaskReferences(content)}
      variant={variant}
      components={components ?? taskAwareComponents}
    />
  )
}
