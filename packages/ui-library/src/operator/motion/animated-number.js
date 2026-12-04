import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { cx } from '../../internal/part.js'

/** A formatted number that rises into place when it changes. */
export function AnimatedNumber({ value = 0, format, className, ...props }) {
  const text = format ? format(value) : value.toLocaleString()
  return h(
    'span',
    { ...props, className: cx('ogad-number', className) },
    h('span', { key: text, className: 'ogad-enter' }, text)
  )
}
AnimatedNumber.propTypes = {
  value: PropTypes.number,
  format: PropTypes.func,
  className: PropTypes.string
}
