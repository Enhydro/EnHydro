import type {
  ComponentPropsWithoutRef,
  ComponentType,
  Key,
  ReactElement,
  ReactNode,
  Ref
} from 'react'
export type TableRowProps<T, C> = ComponentPropsWithoutRef<'tr'> & {
  item: T
  context: C
  ref?: Ref<HTMLTableRowElement>
}
export interface TableComponents<T, C> {
  Table?: ComponentType<ComponentPropsWithoutRef<'table'> & { context: C }>
  TableHead?: ComponentType<ComponentPropsWithoutRef<'thead'>>
  TableBody?: ComponentType<ComponentPropsWithoutRef<'tbody'>>
  TableRow?: ComponentType<TableRowProps<T, C>>
}
export declare function TableVirtuoso<T, C>(
  props: Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
    data?: readonly T[]
    context?: C
    components?: TableComponents<T, C>
    computeItemKey?: (index: number, item: T, context: C) => Key
    fixedHeaderContent?: () => ReactNode
    itemContent?: (index: number, item: T, context: C) => ReactNode
  }
): ReactElement
