import { useRender } from '@base-ui/react/use-render'
import PropTypes from 'prop-types'
import { forwardRef } from 'react'
import { cx } from '../../internal/part.js'

export const Badge = forwardRef(function Badge(
  { variant = 'default', size = 'default', className, render, ...props },
  ref
) {
  return useRender({
    render,
    ref,
    defaultTagName: 'span',
    props: {
      ...props,
      'data-slot': 'badge',
      'data-variant': variant,
      'data-size': size,
      className: cx('ogad-badge', className)
    }
  })
})
Badge.propTypes = {
  className: PropTypes.string,
  variant: PropTypes.string,
  size: PropTypes.string,
  render: PropTypes.oneOfType([PropTypes.element, PropTypes.func])
}
