import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { cx } from '../../internal/part.js'

export function LoadingDots({ size = 'default', className, ...props }) {
  return h(
    'span',
    {
      role: 'status',
      'aria-label': 'Loading',
      ...props,
      'data-size': size,
      className: cx('ogad-loading-dots', className)
    },
    [0, 1, 2].map((index) => h('span', { key: index, 'aria-hidden': true }))
  )
}
LoadingDots.propTypes = { size: PropTypes.oneOf(['small', 'default']), className: PropTypes.string }
export default LoadingDots
