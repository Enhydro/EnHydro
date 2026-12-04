import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
export type ToolTraceState = 'running' | 'success' | 'error' | 'stopped' | 'pending'
export type ToolTraceEntry =
  | {
      id: string
      kind: 'tool'
      name?: string
      label?: string
      ariaLabel?: string
      state: ToolTraceState
      description?: ReactNode
      summary?: string
      time?: ReactNode
      result?: ReactNode
      onSelect?: () => void
    }
  | {
      id: string
      kind: 'thinking'
      text?: ReactNode
      render?: ReactNode
      streaming?: boolean
    }
export type ToolTimelineState = 'working' | 'done' | 'stopped' | 'failed' | 'needs-attention'
export type ToolTimelineProps = ComponentPropsWithoutRef<'div'> & {
  state: ToolTimelineState
  entries?: ToolTraceEntry[]
  items?: ToolTraceEntry[]
  label?: string
  stateLabels?: Partial<Record<ToolTimelineState, string>>
  showCount?: boolean
  expanded?: boolean
  defaultExpanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
}
export declare function ToolTimeline(props: ToolTimelineProps): ReactElement
