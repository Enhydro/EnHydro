import PropTypes from 'prop-types'
import { createContext, createElement as h, forwardRef, useContext } from 'react'
import { baseProps, cx, part } from '../../internal/part.js'

/** A composer form. Submitting reports the textarea's text and any chosen files. */
export const PromptInput = forwardRef(function PromptInput(
  { children, onSubmit, resetOnSubmit = true, groupClassName, className, ...props },
  ref
) {
  const submit = (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const text = form.querySelector('textarea')?.value ?? ''
    const files = Array.from(form.querySelectorAll('input[type="file"]')).flatMap((input) =>
      Array.from(input.files ?? [])
    )
    onSubmit?.({ text, files }, event)
    if (resetOnSubmit) form.reset()
  }
  return h(
    'form',
    { ...props, ref, className: cx('ogad-prompt', className), onSubmit: submit },
    h(
      'div',
      { 'data-slot': 'input-group', className: cx('ogad-prompt-group', groupClassName) },
      children
    )
  )
})
PromptInput.propTypes = {
  ...baseProps,
  onSubmit: PropTypes.func,
  resetOnSubmit: PropTypes.bool,
  groupClassName: PropTypes.string
}
export const PromptInputHeader = part('div', 'prompt-input-header', 'ogad-prompt-header')
export const PromptInputBody = part('div', 'prompt-input-body', 'ogad-prompt-body')
export const PromptInputFooter = part('div', 'prompt-input-footer', 'ogad-row')
export const PromptInputTools = part('div', 'prompt-input-tools', 'ogad-row')

export const PromptInputSubmit = forwardRef(function PromptInputSubmit(
  { children, status, className, ...props },
  ref
) {
  return h(
    'button',
    {
      type: 'submit',
      ...props,
      ref,
      'data-status': status,
      className: cx('ogad-button', className)
    },
    children ?? 'Send'
  )
})
PromptInputSubmit.propTypes = { ...baseProps, status: PropTypes.string }

const CommandContext = createContext(undefined)

/**
 * Suggestions driven from the composer: focus stays in the textarea, so the caller owns the
 * keyboard and says which value is highlighted. Filtering is the caller's.
 */
export function PromptInputCommand({
  label,
  value,
  shouldFilter: _shouldFilter,
  className,
  ...props
}) {
  return h(
    CommandContext.Provider,
    { value },
    h('div', { 'aria-label': label, ...props, className: cx('ogad-prompt-command', className) })
  )
}
PromptInputCommand.propTypes = {
  label: PropTypes.string,
  value: PropTypes.string,
  shouldFilter: PropTypes.oneOf([false]),
  className: PropTypes.string
}
export const PromptInputCommandList = part('div', 'prompt-input-command-list', 'ogad-prompt-list', {
  role: 'listbox'
})
export const PromptInputCommandGroup = part('div', 'prompt-input-command-group', undefined, {
  role: 'group'
})

export const PromptInputCommandItem = forwardRef(function PromptInputCommandItem(
  { value, onSelect, onClick, onMouseDown, className, ...props },
  ref
) {
  const highlighted = useContext(CommandContext)
  const selected = value !== undefined && value === highlighted
  return h('button', {
    type: 'button',
    role: 'option',
    'aria-selected': selected,
    ...props,
    ref,
    className: cx('ogad-menu-item', className),
    // The press must not take the caret out of the composer.
    onMouseDown: (event) => {
      onMouseDown?.(event)
      event.preventDefault()
    },
    onClick: (event) => {
      onClick?.(event)
      if (!event.defaultPrevented) onSelect?.(value)
    }
  })
})
PromptInputCommandItem.propTypes = {
  value: PropTypes.string,
  onSelect: PropTypes.func,
  onClick: PropTypes.func,
  onMouseDown: PropTypes.func,
  className: PropTypes.string
}
