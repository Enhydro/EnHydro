import PropTypes from 'prop-types'
import { Slot } from 'radix-ui'
import { createElement as h, forwardRef } from 'react'
import { baseProps, cx } from '../../internal/part.js'

export function buttonVariants({ variant = 'default', size = 'default', className } = {}) {
  return cx('ogad-button', `ogad-button-${variant}`, `ogad-button-size-${size}`, className)
}

export const Button = forwardRef(function Button(
  {
    variant = 'default',
    size = 'default',
    asChild = false,
    loading = false,
    disabled,
    className,
    children,
    ...props
  },
  ref
) {
  const shared = {
    'aria-busy': loading || undefined,
    ...props,
    ref,
    'data-slot': 'button',
    'data-variant': variant,
    'data-size': size,
    className: cx('ogad-button', className)
  }
  if (asChild) return h(Slot.Root, shared, children)
  return h(
    'button',
    { type: 'button', ...shared, disabled: disabled || loading },
    loading ? h('span', { className: 'ogad-spinner', 'aria-hidden': true }) : null,
    children
  )
})
Button.propTypes = {
  ...baseProps,
  variant: PropTypes.string,
  size: PropTypes.string,
  asChild: PropTypes.bool,
  loading: PropTypes.bool,
  disabled: PropTypes.bool
}
