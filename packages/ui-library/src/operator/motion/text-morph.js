import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { baseProps, cx } from '../../internal/part.js'

/** Text that settles into place each time it changes. */
export function TextMorph({ as = 'span', children, className, ...props }) {
  const plain = typeof children === 'string' || typeof children === 'number'
  return h(
    as,
    { ...props, className: cx('ogad-text-morph', className) },
    plain ? h('span', { key: children, className: 'ogad-enter' }, children) : children
  )
}
TextMorph.propTypes = { as: PropTypes.elementType, ...baseProps }
