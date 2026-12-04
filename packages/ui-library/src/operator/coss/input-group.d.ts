import type { ComponentPropsWithRef, ReactElement } from 'react'
import type { Part } from '../../internal/part'
import type { InputProps } from './input'
export declare const InputGroup: Part<'div'>
export declare function InputGroupAddon(
  props: ComponentPropsWithRef<'span'> & { align?: 'inline-start' | 'inline-end' }
): ReactElement
export declare function InputGroupInput(props: InputProps): ReactElement
