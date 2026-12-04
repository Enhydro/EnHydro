import PropTypes from 'prop-types'
import { createElement as h, forwardRef, useState } from 'react'
import { cx } from '../../internal/part.js'

/**
 * A textarea that offers a continuation as ghost text while focused. Tab accepts it and Escape
 * dismisses it, unless the caller's key handler has already taken the key.
 */
export const TextareaInlineCompletion = forwardRef(function TextareaInlineCompletion(
  {
    suggestion,
    onAccept,
    onDismiss,
    onValueChange,
    onChange,
    onKeyDown,
    onFocus,
    onBlur,
    value,
    containerClassName,
    className,
    ...props
  },
  ref
) {
  const [focused, setFocused] = useState(false)
  const keys = (event) => {
    onKeyDown?.(event)
    const { key, shiftKey, metaKey, ctrlKey, altKey, nativeEvent } = event
    if (!suggestion || event.defaultPrevented || nativeEvent.isComposing) return
    if (metaKey || ctrlKey || altKey) return
    if (key === 'Tab' && !shiftKey) {
      event.preventDefault()
      onAccept?.(`${value ?? event.currentTarget.value}${suggestion}`)
    } else if (key === 'Escape') {
      event.preventDefault()
      onDismiss?.()
    }
  }
  return h(
    'div',
    { className: cx('ogad-completion', containerClassName) },
    h('textarea', {
      ...props,
      ref,
      value,
      className: cx('ogad-completion-field', className),
      // The ghost text takes the placeholder's place while it shows.
      'data-suggesting': suggestion && focused ? '' : undefined,
      onChange: (event) => {
        onChange?.(event)
        onValueChange?.(event.target.value)
      },
      onKeyDown: keys,
      onFocus: (event) => {
        onFocus?.(event)
        setFocused(true)
      },
      onBlur: (event) => {
        onBlur?.(event)
        setFocused(false)
      }
    }),
    suggestion && focused
      ? h(
          'div',
          { 'aria-hidden': true, className: cx('ogad-completion-ghost', className) },
          h('span', { className: 'ogad-completion-typed' }, value),
          suggestion
        )
      : null,
    h(
      'span',
      { 'aria-live': 'polite', className: 'ogad-sr-only' },
      suggestion && focused ? `Suggestion: ${suggestion}. Press Tab to accept.` : ''
    )
  )
})
TextareaInlineCompletion.propTypes = {
  suggestion: PropTypes.string,
  onAccept: PropTypes.func,
  onDismiss: PropTypes.func,
  onValueChange: PropTypes.func,
  onChange: PropTypes.func,
  onKeyDown: PropTypes.func,
  onFocus: PropTypes.func,
  onBlur: PropTypes.func,
  value: PropTypes.string,
  containerClassName: PropTypes.string,
  className: PropTypes.string
}
