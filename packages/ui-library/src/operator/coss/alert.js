import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx } from '../../internal/part.js'

export const Alert = forwardRef(function Alert(
  { variant = 'default', role = 'alert', className, ...props },
  ref
) {
  return h('div', {
    ...props,
    ref,
    role,
    'data-slot': 'alert',
    'data-variant': variant,
    className: cx('ogad-alert', className)
  })
})
Alert.propTypes = { variant: PropTypes.string, role: PropTypes.string, className: PropTypes.string }
