import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { cx } from '../../internal/part.js'

const LAYERS = [1, 2, 4, 8]

/** Stacked backdrop blurs, each masked closer to the edge, so content fades out of focus. */
export function ProgressiveBlur({ height = '80px', position = 'bottom', className }) {
  const toward = position === 'top' ? 'top' : 'bottom'
  return h(
    'div',
    {
      'aria-hidden': true,
      'data-slot': 'progressive-blur',
      className: cx('ogad-progressive-blur', className),
      style: { height, [toward]: 0 }
    },
    LAYERS.map((radius, index) => {
      const mask = `linear-gradient(to ${toward}, transparent ${index * 20}%, black ${index * 20 + 40}%)`
      return h('div', {
        key: radius,
        style: { backdropFilter: `blur(${radius / 2}px)`, maskImage: mask, WebkitMaskImage: mask }
      })
    })
  )
}
ProgressiveBlur.propTypes = {
  height: PropTypes.string,
  position: PropTypes.oneOf(['top', 'bottom']),
  className: PropTypes.string
}
export default ProgressiveBlur
