import type { ComponentPropsWithoutRef, ReactElement } from 'react'
import type { Part } from '../../internal/part'
export declare function TagsInput(
  props: Omit<ComponentPropsWithoutRef<'div'>, 'defaultValue'> & {
    value?: string[]
    defaultValue?: string[]
    onValueChange?: (value: string[]) => void
    delimiter?: string
    addOnPaste?: boolean
    blurBehavior?: 'add'
    allowDuplicates?: boolean
    disabled?: boolean
  }
): ReactElement
export declare function TagsInputLabel(props: ComponentPropsWithoutRef<'label'>): ReactElement
export declare const TagsInputList: Part<'div'>
export declare function TagsInputItem(
  props: ComponentPropsWithoutRef<'span'> & { value: string; index?: number }
): ReactElement
export declare function TagsInputInput(props: ComponentPropsWithoutRef<'input'>): ReactElement
