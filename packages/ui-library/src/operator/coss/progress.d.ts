import type { Progress as Base } from '@base-ui/react/progress'
import type { ComponentProps, ReactElement } from 'react'
export type ProgressProps = Omit<ComponentProps<typeof Base.Root>, 'value'> & {
  value?: number | null
}
export declare function Progress(props: ProgressProps): ReactElement
export declare const ProgressTrack: typeof Base.Track
export declare const ProgressIndicator: typeof Base.Indicator
