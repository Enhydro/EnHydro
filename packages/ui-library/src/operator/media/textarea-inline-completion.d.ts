import type { ComponentPropsWithRef, ReactElement } from 'react'
export declare function TextareaInlineCompletion(
  props: Omit<ComponentPropsWithRef<'textarea'>, 'value'> & {
    value?: string
    suggestion?: string
    /** Receives the value with the suggestion appended. */
    onAccept?: (nextValue: string) => void
    onDismiss?: () => void
    onValueChange?: (value: string) => void
    containerClassName?: string
  }
): ReactElement
