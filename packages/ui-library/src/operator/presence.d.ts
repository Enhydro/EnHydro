import type { ComponentPropsWithoutRef, ElementType, ReactElement, ReactNode } from 'react'
export type StateTone = 'on' | 'busy' | 'warn' | 'off'
export declare function AutoHeight(props: ComponentPropsWithoutRef<'div'>): ReactElement
export declare function Highlight(
  props: ComponentPropsWithoutRef<'span'> & { text?: string; query?: string }
): ReactElement
export declare function LiveStatus(
  props: ComponentPropsWithoutRef<'span'> & {
    as?: ElementType
    label?: ReactNode
    travel?: 'across'
  }
): ReactElement
export declare function SettingRow(
  props: Omit<ComponentPropsWithoutRef<'div'>, 'title'> & {
    icon?: ReactNode
    label?: ReactNode
    title?: ReactNode
    description?: ReactNode
    control?: ReactNode
    toggle?: ReactNode
  }
): ReactElement
export declare function StatePill(
  props: ComponentPropsWithoutRef<'span'> & { label?: ReactNode; tone?: StateTone }
): ReactElement
