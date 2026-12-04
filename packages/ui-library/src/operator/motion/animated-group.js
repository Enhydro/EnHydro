import PropTypes from 'prop-types'
import { Children, createElement as h, isValidElement } from 'react'
import { baseProps, cx } from '../../internal/part.js'

/** Children that enter one after another. `asChild` wraps each in that element. */
export function AnimatedGroup({
  as = 'div',
  asChild,
  preset = 'fade',
  children,
  className,
  ...props
}) {
  const content = asChild
    ? Children.map(children, (child) =>
        isValidElement(child) ? h(asChild, { key: child.key }, child) : child
      )
    : children
  return h(
    as,
    { ...props, 'data-preset': preset, className: cx('ogad-animated-group', className) },
    content
  )
}
AnimatedGroup.propTypes = {
  as: PropTypes.elementType,
  asChild: PropTypes.elementType,
  preset: PropTypes.oneOf(['fade', 'slide']),
  ...baseProps
}
