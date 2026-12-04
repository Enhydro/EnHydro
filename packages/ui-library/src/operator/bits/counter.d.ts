import type { ComponentPropsWithoutRef, CSSProperties, ReactElement } from 'react'
export default function Counter(
  props: ComponentPropsWithoutRef<'span'> & {
    value?: number | string
    fontSize?: number
    fontWeight?: CSSProperties['fontWeight']
    gap?: number
    horizontalPadding?: number
    textColor?: string
    gradientFrom?: string
    gradientTo?: string
  }
): ReactElement
