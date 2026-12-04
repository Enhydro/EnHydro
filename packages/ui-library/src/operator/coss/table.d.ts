import type { ComponentPropsWithRef, ReactElement } from 'react'
import type { Part } from '../../internal/part'
export declare function Table(
  props: ComponentPropsWithRef<'table'> & { render?: ReactElement }
): ReactElement
export declare const TableHeader: Part<'thead'>
export declare const TableBody: Part<'tbody'>
export declare const TableRow: Part<'tr'>
export declare const TableHead: Part<'th'>
export declare const TableCell: Part<'td'>
