import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
export interface KeyValueEntry {
  id: string
  key: string
  value: string
}
export declare function KeyValue(
  props: Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue'> & {
    value?: KeyValueEntry[]
    defaultValue?: KeyValueEntry[]
    onValueChange?: (items: KeyValueEntry[]) => void
    /** Names are read-only and no rows are added. */
    fixedKeys?: boolean
    /** Values are hidden until revealed, row by row. */
    masked?: boolean
    trim?: boolean
    enablePaste?: boolean
    disabled?: boolean
  }
): ReactElement
export declare function KeyValueList(
  props: Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
    children?: ReactNode | ((item: KeyValueEntry, index: number) => ReactNode)
  }
): ReactElement
export declare function KeyValueItem(
  props: ComponentPropsWithoutRef<'div'> & { item?: KeyValueEntry }
): ReactElement
export declare function KeyValueKeyInput(props: ComponentPropsWithoutRef<'input'>): ReactElement
export declare function KeyValueValueInput(
  props: ComponentPropsWithoutRef<'input'> & { revealLabel?: string; hideLabel?: string }
): ReactElement
