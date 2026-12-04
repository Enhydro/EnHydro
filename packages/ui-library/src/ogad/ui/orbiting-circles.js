import PropTypes from 'prop-types'
import { Children, createElement as h } from 'react'
import { cx } from '../../internal/part.js'

/** Spreads its children evenly around one circular orbit, centred on the positioned parent. */
export function OrbitingCircles({
  children,
  className,
  radius = 160,
  duration = 20,
  delay = 0,
  reverse = false,
  iconSize = 30,
  path = true,
  style,
  ...props
}) {
  const items = Children.toArray(children)
  return h(
    'div',
    { 'data-slot': 'orbit', className: 'ogad-orbit', style },
    path
      ? h('div', {
          'aria-hidden': true,
          className: 'ogad-orbit-path',
          style: { width: radius * 2, height: radius * 2 }
        })
      : null,
    items.map((child, index) =>
      h(
        'div',
        {
          ...props,
          key: child.key ?? index,
          'data-slot': 'orbit-item',
          className: cx('ogad-orbit-item', className),
          style: {
            '--angle': `${(360 / items.length) * index}deg`,
            '--radius': `${radius}px`,
            width: iconSize,
            height: iconSize,
            left: `calc(50% - ${iconSize / 2}px)`,
            top: `calc(50% - ${iconSize / 2}px)`,
            animationName: 'ogad-orbit',
            animationDuration: `${duration}s`,
            animationDelay: `${-delay}s`,
            animationDirection: reverse ? 'reverse' : 'normal'
          }
        },
        child
      )
    )
  )
}
OrbitingCircles.propTypes = {
  children: PropTypes.node,
  className: PropTypes.string,
  radius: PropTypes.number,
  duration: PropTypes.number,
  delay: PropTypes.number,
  reverse: PropTypes.bool,
  iconSize: PropTypes.number,
  path: PropTypes.bool,
  style: PropTypes.object
}
export default OrbitingCircles
