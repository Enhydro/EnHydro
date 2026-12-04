import type { ComponentPropsWithoutRef, ReactElement } from 'react'
import type { ProcessingAttachment } from './attachments'
export interface QueuedMessage {
  id: string
  text: string
  state: 'queued' | 'sending' | 'failed'
  attachments?: ProcessingAttachment[]
}
export interface QueueEdit {
  id: string
  text: string
}
export interface MessageQueueLabels {
  queue?: string
  section?: string
  attachmentsOnly?: (message: QueuedMessage) => string
  sendNow?: string
  remove?: string
  cancel?: string
  copy?: string
  copied?: string
  edit?: string
  moveUp?: string
  moveDown?: string
  editField?: string
}
export declare function MessageQueue(
  props: Omit<ComponentPropsWithoutRef<'section'>, 'onCopy'> & {
    items?: QueuedMessage[]
    queue?: QueuedMessage[]
    labels?: MessageQueueLabels
    rowRole?: string
    rowLabel?: (message: QueuedMessage, index: number) => string
    edit?: QueueEdit | null
    copiedId?: string | null
    onCopy?: (id: string) => void
    onEdit?: (id: string) => void
    onEditChange?: (text: string) => void
    onSaveEdit?: () => void
    onCancelEdit?: () => void
    /** -1 moves the message earlier, 1 later. */
    onMove?: (id: string, direction: -1 | 1) => void
    onSendNow?: (id: string) => void
    onRetry?: (id: string) => void
    onCancel?: (id: string) => void
    onRemove?: (id: string) => void
  }
): ReactElement | null
