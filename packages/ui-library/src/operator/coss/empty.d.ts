import type { ComponentPropsWithRef, ReactElement } from 'react'
import type { Part } from '../../internal/part'
export declare const Empty: Part<'section'>
export declare const EmptyHeader: Part<'div'>
export declare const EmptyTitle: Part<'h3'>
export declare const EmptyDescription: Part<'p'>
export declare const EmptyContent: Part<'div'>
export declare function EmptyMedia(
  props: ComponentPropsWithRef<'div'> & { variant?: 'default' | 'icon' }
): ReactElement
