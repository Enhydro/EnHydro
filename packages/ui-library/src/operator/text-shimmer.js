import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { baseProps, cx } from '../internal/part.js'

export function TextShimmer({ as = 'span', duration = 2, className, style, ...props }) {
  return h(as, {
    ...props,
    'data-slot': 'text-shimmer',
    className: cx('ogad-shimmer', className),
    style: { animationDuration: `${duration}s`, ...style }
  })
}
TextShimmer.propTypes = {
  as: PropTypes.elementType,
  duration: PropTypes.number,
  style: PropTypes.object,
  ...baseProps
}
