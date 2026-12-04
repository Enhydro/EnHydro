import type { ComponentPropsWithRef, ReactElement } from 'react'
import type { Part } from '../../internal/part'
export declare function Item(
  props: ComponentPropsWithRef<'div'> & { size?: 'sm' | 'default'; variant?: 'default' | 'outline' }
): ReactElement
export declare const ItemGroup: Part<'div'>
export declare const ItemMedia: Part<'div'>
export declare const ItemContent: Part<'div'>
export declare const ItemTitle: Part<'div'>
export declare const ItemDescription: Part<'div'>
export declare const ItemActions: Part<'div'>
export declare const ItemHeader: Part<'div'>
export declare const ItemFooter: Part<'div'>
export declare const ItemSeparator: Part<'hr'>
