import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
export declare function AnimatedNumber(
  props: Omit<ComponentPropsWithoutRef<'span'>, 'children'> & {
    value?: number
    format?: (value: number) => ReactNode
  }
): ReactElement
