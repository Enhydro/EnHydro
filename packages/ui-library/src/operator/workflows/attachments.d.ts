import type { ComponentPropsWithoutRef, ReactElement } from 'react'
export interface ProcessingAttachment {
  id: string
  name: string
  mediaType?: string
  url?: string
  status: 'processing' | 'ready' | 'error'
  progress?: number
  message?: string
  textPreview?: string
  kindLabel?: string
}
export declare function AttachmentList(
  props: ComponentPropsWithoutRef<'ul'> & {
    items?: ProcessingAttachment[]
    attachments?: ProcessingAttachment[]
    layout?: 'list' | 'chips'
    onOpen?: (id: string) => void
    onRemove?: (id: string) => void
  }
): ReactElement
