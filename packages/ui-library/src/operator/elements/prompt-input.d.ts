import type { ComponentPropsWithRef, FormEvent, ReactElement } from 'react'
import type { Part } from '../../internal/part'
export interface PromptInputMessage {
  text: string
  files: File[]
}
export declare function PromptInput(
  props: Omit<ComponentPropsWithRef<'form'>, 'onSubmit'> & {
    onSubmit?: (message: PromptInputMessage, event: FormEvent<HTMLFormElement>) => void
    resetOnSubmit?: boolean
    groupClassName?: string
  }
): ReactElement
export declare const PromptInputHeader: Part<'div'>
export declare const PromptInputBody: Part<'div'>
export declare const PromptInputFooter: Part<'div'>
export declare const PromptInputTools: Part<'div'>
export declare function PromptInputSubmit(
  props: ComponentPropsWithRef<'button'> & {
    status?: 'ready' | 'submitted' | 'streaming' | 'error'
  }
): ReactElement
export declare function PromptInputCommand(
  props: ComponentPropsWithRef<'div'> & {
    label?: string
    value?: string
    shouldFilter?: false
  }
): ReactElement
export declare const PromptInputCommandList: Part<'div'>
export declare const PromptInputCommandGroup: Part<'div'>
export declare function PromptInputCommandItem(
  props: Omit<ComponentPropsWithRef<'button'>, 'onSelect' | 'value'> & {
    value?: string
    onSelect?: (value: string | undefined) => void
  }
): ReactElement
