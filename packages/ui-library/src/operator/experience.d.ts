import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
export declare function PageHeader(
  props: Omit<ComponentPropsWithoutRef<'header'>, 'title'> & {
    title?: ReactNode
    description?: ReactNode
    eyebrow?: ReactNode
    actions?: ReactNode
  }
): ReactElement
export declare function Section(
  props: Omit<ComponentPropsWithoutRef<'section'>, 'title'> & {
    title?: ReactNode
    label?: ReactNode
    description?: ReactNode
    eyebrow?: ReactNode
    actions?: ReactNode
  }
): ReactElement
export declare function ScreenTransition(
  props: ComponentPropsWithoutRef<'div'> & { screenKey?: string }
): ReactElement
export declare function NavHighlight(props: {
  active?: boolean
  group?: string
  className?: string
}): ReactElement | null
