import type { ComponentPropsWithoutRef, ElementType, ReactElement } from 'react'
export declare function AnimatedGroup(
  props: ComponentPropsWithoutRef<'div'> & {
    as?: ElementType
    asChild?: ElementType
    preset?: 'fade' | 'slide'
  }
): ReactElement
