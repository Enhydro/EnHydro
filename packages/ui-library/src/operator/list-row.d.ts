import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
export declare function ListRow(
  props: Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'onSelect'> & {
    title?: ReactNode
    label?: ReactNode
    description?: ReactNode
    leading?: ReactNode
    trailing?: ReactNode
    meta?: ReactNode
    actions?: ReactNode
    onSelect?: () => void
    selected?: boolean
    density?: 'default' | 'compact'
  }
): ReactElement
