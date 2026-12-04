import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx } from '../../internal/part.js'

export const Input = forwardRef(function Input({ className, size, ...props }, ref) {
  return h('input', {
    ...props,
    ref,
    size: typeof size === 'number' ? size : undefined,
    'data-size': typeof size === 'string' ? size : undefined,
    'data-slot': 'input',
    className: cx('ogad-input', className)
  })
})
Input.propTypes = {
  className: PropTypes.string,
  size: PropTypes.oneOfType([PropTypes.number, PropTypes.string])
}
