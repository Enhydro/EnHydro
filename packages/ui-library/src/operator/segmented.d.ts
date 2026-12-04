import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
export type SegmentedOption<V extends string> =
  V | ({ id: V; value?: V } & SegmentedContent) | ({ id?: V; value: V } & SegmentedContent)
export interface SegmentedContent {
  label?: ReactNode
  /** Shown instead of the label, which stays the choice's accessible name. */
  icon?: ReactNode
  disabled?: boolean
}
export declare function Segmented<V extends string>(
  props: Omit<ComponentPropsWithoutRef<'div'>, 'onChange' | 'defaultValue' | 'dir'> & {
    options?: readonly SegmentedOption<V>[]
    value?: V
    onChange?: (value: V) => void
    onValueChange?: (value: V) => void
    label?: string
    size?: 'sm' | 'default'
    tone?: 'default' | 'quiet'
  }
): ReactElement
