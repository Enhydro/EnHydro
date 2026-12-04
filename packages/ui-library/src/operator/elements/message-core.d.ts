import type { ComponentPropsWithRef, ReactElement } from 'react'
import type { Part } from '../../internal/part'
export declare function Message(
  props: ComponentPropsWithRef<'div'> & { from?: 'user' | 'assistant' }
): ReactElement
export declare const MessageContent: Part<'div'>
