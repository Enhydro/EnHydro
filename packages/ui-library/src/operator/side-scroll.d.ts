import type { ComponentPropsWithoutRef, ReactElement } from 'react'
export declare function SideScrollRow(
  props: ComponentPropsWithoutRef<'div'> & {
    /** Names the arrows: "Scroll {label} left". */
    label?: string
    /** Change it when the row's content changes, to re-check what is out of view. */
    layoutKey?: string
    wrapperClassName?: string
    arrowClassName?: string
  }
): ReactElement
