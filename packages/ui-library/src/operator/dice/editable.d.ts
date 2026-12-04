import type { ComponentPropsWithoutRef, ReactElement } from 'react'
import type { Part } from '../../internal/part'
export declare function Editable(
  props: Omit<ComponentPropsWithoutRef<'div'>, 'onSubmit'> & {
    value?: string
    onValueChange?: (value: string) => void
    editing?: boolean
    onEditingChange?: (editing: boolean) => void
    closeOnSubmit?: boolean
    submitOnBlur?: boolean
    onSubmit?: (value: string) => void
    disabled?: boolean
    invalid?: boolean
  }
): ReactElement
export declare function EditableLabel(props: ComponentPropsWithoutRef<'label'>): ReactElement
export declare const EditableArea: Part<'div'>
export declare function EditableInput(props: ComponentPropsWithoutRef<'input'>): ReactElement
export declare const EditableToolbar: Part<'div'>
type EditableButtonProps = ComponentPropsWithoutRef<'button'> & { render?: ReactElement }
export declare function EditableSubmit(props: EditableButtonProps): ReactElement
export declare function EditableCancel(props: EditableButtonProps): ReactElement
