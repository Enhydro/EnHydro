import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
export interface TranscriptSegment {
  text: string
  startSecond: number
  endSecond: number
}
export declare function Transcription<S extends TranscriptSegment>(
  props: Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
    segments?: S[]
    currentTime?: number
    onSeek?: (seconds: number) => void
    children?: ReactNode | ((segment: S, index: number) => ReactNode)
  }
): ReactElement
export declare function TranscriptionSegment(
  props: ComponentPropsWithoutRef<'button'> & { segment: TranscriptSegment; index?: number }
): ReactElement
