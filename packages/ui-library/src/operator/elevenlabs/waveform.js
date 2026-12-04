import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { cx } from '../../internal/part.js'

/** Amplitudes (0 to 1) as centred bars, stretched to the width available. */
export function Waveform({
  data = [],
  height = 64,
  barWidth = 2,
  barGap = 1,
  barColor = 'currentColor',
  className,
  style,
  ...props
}) {
  const step = barWidth + barGap
  return h(
    'div',
    {
      role: 'img',
      'aria-label': 'Audio waveform',
      ...props,
      'data-slot': 'waveform',
      className: cx('ogad-waveform', className),
      style: { height, ...style }
    },
    h(
      'svg',
      {
        'aria-hidden': true,
        width: '100%',
        height: '100%',
        viewBox: `0 0 ${Math.max(1, data.length * step)} ${height}`,
        preserveAspectRatio: 'none'
      },
      data.map((level, index) => {
        const bar = Math.max(2, Math.min(1, Math.max(0, level)) * height)
        return h('rect', {
          key: index,
          x: index * step,
          y: (height - bar) / 2,
          width: barWidth,
          height: bar,
          rx: barWidth / 2,
          style: { fill: barColor }
        })
      })
    )
  )
}
Waveform.propTypes = {
  data: PropTypes.arrayOf(PropTypes.number),
  height: PropTypes.number,
  barWidth: PropTypes.number,
  barGap: PropTypes.number,
  barColor: PropTypes.string,
  className: PropTypes.string,
  style: PropTypes.object
}
