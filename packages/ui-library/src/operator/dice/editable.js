import PropTypes from 'prop-types'
import {
  cloneElement,
  createContext,
  createElement as h,
  useContext,
  useEffect,
  useId,
  useRef
} from 'react'
import { cx, part } from '../../internal/part.js'

const EditableContext = createContext(null)

export function Editable({
  value = '',
  onValueChange,
  editing = false,
  onEditingChange,
  closeOnSubmit = true,
  submitOnBlur = true,
  onSubmit,
  disabled = false,
  invalid = false,
  children,
  className,
  ...rest
}) {
  const inputId = useId()
  const submit = () => {
    if (disabled) return
    onSubmit?.(value)
    if (closeOnSubmit) onEditingChange?.(false)
  }
  const context = {
    inputId,
    value,
    onValueChange,
    editing,
    cancel: () => onEditingChange?.(false),
    submit,
    submitOnBlur,
    disabled,
    invalid
  }
  return h(
    EditableContext.Provider,
    { value: context },
    h('div', { ...rest, className: cx('ogad-editable', className) }, children)
  )
}
Editable.propTypes = {
  value: PropTypes.string,
  onValueChange: PropTypes.func,
  editing: PropTypes.bool,
  onEditingChange: PropTypes.func,
  closeOnSubmit: PropTypes.bool,
  submitOnBlur: PropTypes.bool,
  onSubmit: PropTypes.func,
  disabled: PropTypes.bool,
  invalid: PropTypes.bool,
  children: PropTypes.node,
  className: PropTypes.string
}

export function EditableLabel({ children, className, ...rest }) {
  const context = useContext(EditableContext)
  return h(
    'label',
    { htmlFor: context.inputId, ...rest, className: cx('ogad-label', className) },
    children
  )
}
EditableLabel.propTypes = { children: PropTypes.node, className: PropTypes.string }

export const EditableArea = part('div', 'editable-area', 'ogad-editable-area')

export function EditableInput({ className, onChange, onKeyDown, onBlur, ...rest }) {
  const context = useContext(EditableContext)
  const ref = useRef(null)
  useEffect(() => {
    if (!context.editing) return
    // After the current task, so a menu that opened the editor has finished moving focus.
    const timer = setTimeout(() => {
      ref.current?.focus()
      ref.current?.select()
    }, 0)
    return () => clearTimeout(timer)
  }, [context.editing])
  return h('input', {
    type: 'text',
    id: context.inputId,
    ref,
    className: cx('ogad-input', className),
    value: context.value,
    disabled: context.disabled,
    'aria-invalid': context.invalid || undefined,
    ...rest,
    onChange: (event) => {
      onChange?.(event)
      context.onValueChange?.(event.target.value)
    },
    onKeyDown: (event) => {
      onKeyDown?.(event)
      if (event.defaultPrevented) return
      if (event.key === 'Enter') {
        event.preventDefault()
        context.submit()
      } else if (event.key === 'Escape') {
        event.preventDefault()
        context.cancel()
      }
    },
    onBlur: (event) => {
      onBlur?.(event)
      if (context.submitOnBlur) context.submit()
    }
  })
}

EditableInput.propTypes = {
  className: PropTypes.string,
  onChange: PropTypes.func,
  onKeyDown: PropTypes.func,
  onBlur: PropTypes.func
}

export const EditableToolbar = part('div', 'editable-toolbar', 'ogad-row')

function EditableButton({ action, render, children, disabled, onClick, ...rest }) {
  const context = useContext(EditableContext)
  const props = {
    ...rest,
    type: 'button',
    disabled: disabled || context.disabled,
    onClick: (event) => {
      onClick?.(event)
      if (!event.defaultPrevented) context[action]()
    }
  }
  return render ? cloneElement(render, props, children) : h('button', props, children)
}
EditableButton.propTypes = {
  action: PropTypes.oneOf(['submit', 'cancel']).isRequired,
  render: PropTypes.element,
  children: PropTypes.node,
  disabled: PropTypes.bool,
  onClick: PropTypes.func
}

export function EditableSubmit(props) {
  return h(EditableButton, { ...props, action: 'submit' })
}

export function EditableCancel(props) {
  return h(EditableButton, { ...props, action: 'cancel' })
}
