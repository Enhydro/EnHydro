import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx, part } from '../../internal/part.js'

export const InputGroup = part('div', 'input-group', 'ogad-input-group', { role: 'group' })

// A press on an addon's blank space or icon puts the caret in the group's field.
function focusField(event) {
  if (event.target.closest('button, a, input, textarea, select')) return
  event.preventDefault()
  event.currentTarget.parentElement?.querySelector('input, textarea')?.focus()
}

export const InputGroupAddon = forwardRef(function InputGroupAddon(
  { align = 'inline-start', className, onMouseDown, ...props },
  ref
) {
  return h('span', {
    ...props,
    ref,
    onMouseDown: (event) => {
      onMouseDown?.(event)
      if (!event.defaultPrevented) focusField(event)
    },
    'data-slot': 'input-group-addon',
    'data-align': align,
    className: cx('ogad-input-group-addon', className)
  })
})
InputGroupAddon.propTypes = {
  align: PropTypes.oneOf(['inline-start', 'inline-end']),
  className: PropTypes.string,
  onMouseDown: PropTypes.func
}

export const InputGroupInput = forwardRef(function InputGroupInput(
  { className, size, ...props },
  ref
) {
  return h('input', {
    ...props,
    ref,
    size: typeof size === 'number' ? size : undefined,
    'data-size': typeof size === 'string' ? size : undefined,
    'data-slot': 'input-group-input',
    className: cx('ogad-input', className)
  })
})
InputGroupInput.propTypes = {
  className: PropTypes.string,
  size: PropTypes.oneOfType([PropTypes.number, PropTypes.string])
}
