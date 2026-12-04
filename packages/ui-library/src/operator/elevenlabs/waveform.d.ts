import type { ComponentPropsWithoutRef, ReactElement } from 'react'
export declare function Waveform(
  props: ComponentPropsWithoutRef<'div'> & {
    data?: number[]
    height?: number
    barWidth?: number
    barGap?: number
    barColor?: string
  }
): ReactElement
