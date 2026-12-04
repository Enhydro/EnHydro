import type { ComponentPropsWithoutRef, ReactElement } from 'react'
export interface PdfViewerState {
  file: string
  workerSrc: string
  pageNumber?: number
  onPageChange?: (page: number) => void
  scale?: number
  onScaleChange?: (scale: number) => void
  /** Extra pdf.js getDocument options. Keep the object stable: a new one reloads the file. */
  options?: Record<string, string | number | boolean>
}
export type FilePreviewState =
  | { kind: 'loading' }
  | { kind: 'unavailable'; message: string }
  | { kind: 'text'; text: string }
  | { kind: 'audio'; src: string; autoPlay?: boolean }
  | { kind: 'video'; src: string; autoPlay?: boolean }
  | { kind: 'pdf'; viewer: PdfViewerState }
export declare function FilePreview(
  props: ComponentPropsWithoutRef<'div'> & { preview: FilePreviewState }
): ReactElement
