import { motion } from 'motion/react'
import PropTypes from 'prop-types'
import { Children, cloneElement, createElement as h, Fragment, useId, useState } from 'react'
import { cx } from '../../internal/part.js'
import { useReducedMotion } from '../../internal/motion.js'

/**
 * One backdrop shared by its children (each with a data-id): it follows hover and focus when
 * `enableHover`, and otherwise rests behind `defaultValue`.
 */
export function AnimatedBackground({
  children,
  className,
  transition,
  enableHover = false,
  defaultValue
}) {
  const layout = useId()
  const reduced = useReducedMotion()
  const [hovered, setHovered] = useState(null)
  const current = enableHover ? hovered : defaultValue
  return h(
    Fragment,
    null,
    Children.map(children, (child) => {
      const id = child.props['data-id']
      const both = (name, extra) => (event) => {
        child.props[name]?.(event)
        if (enableHover) extra()
      }
      return cloneElement(
        child,
        {
          className: cx('ogad-background-item', child.props.className),
          onMouseEnter: both('onMouseEnter', () => setHovered(id)),
          onMouseLeave: both('onMouseLeave', () => setHovered(null)),
          onFocus: both('onFocus', () => setHovered(id)),
          onBlur: both('onBlur', () => setHovered(null))
        },
        current === id
          ? h(motion.span, {
              key: 'ogad-background',
              layoutId: reduced ? undefined : layout,
              transition,
              'aria-hidden': true,
              'data-slot': 'animated-background',
              className: cx('ogad-animated-background', className)
            })
          : null,
        child.props.children
      )
    })
  )
}
AnimatedBackground.propTypes = {
  children: PropTypes.node,
  className: PropTypes.string,
  transition: PropTypes.object,
  enableHover: PropTypes.bool,
  defaultValue: PropTypes.string
}
