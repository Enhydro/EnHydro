import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { cx } from '../../internal/part.js'

/** A light that travels the border of the positioned parent. Colour comes from gradient classes. */
export function BorderBeam({ size = 150, duration = 8, delay = 0, borderWidth = 1, className }) {
  return h(
    'div',
    {
      'aria-hidden': true,
      'data-slot': 'border-beam',
      className: 'ogad-border-beam',
      style: { padding: borderWidth }
    },
    h('div', {
      className: cx('ogad-border-beam-light bg-linear-to-l', className),
      style: {
        width: size,
        height: size,
        offsetPath: `rect(0 auto auto 0 round ${size}px)`,
        animationDuration: `${duration}s`,
        animationDelay: `${-delay}s`
      }
    })
  )
}
BorderBeam.propTypes = {
  size: PropTypes.number,
  duration: PropTypes.number,
  delay: PropTypes.number,
  borderWidth: PropTypes.number,
  className: PropTypes.string
}
export default BorderBeam
