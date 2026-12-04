import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { baseProps, cx } from '../../internal/part.js'

export const Button = forwardRef(function Button(
  {
    variant = 'default',
    size = 'default',
    loading = false,
    disabled,
    className,
    children,
    ...props
  },
  ref
) {
  return h(
    'button',
    {
      'aria-busy': loading || undefined,
      ...props,
      ref,
      disabled: disabled || loading,
      'data-slot': 'button',
      'data-variant': variant,
      'data-size': size,
      'data-loading': loading ? '' : undefined,
      className: cx('ogad-button', className)
    },
    loading ? h('span', { className: 'ogad-spinner', 'aria-hidden': true }) : null,
    children
  )
})
Button.propTypes = {
  ...baseProps,
  variant: PropTypes.string,
  size: PropTypes.string,
  loading: PropTypes.bool,
  disabled: PropTypes.bool
}
