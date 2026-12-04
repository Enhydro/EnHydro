import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { baseProps, cx } from '../internal/part.js'

/** Text that arrives piece by piece. Assistive technology reads it once, whole. */
export function TextEffect({
  as = 'span',
  preset = 'fade',
  per = 'word',
  children,
  className,
  ...props
}) {
  const shared = { ...props, 'data-preset': preset, className: cx('ogad-text-effect', className) }
  if (typeof children !== 'string') return h(as, shared, children)
  const pieces = per === 'char' ? Array.from(children) : children.split(/(\s+)/)
  return h(
    as,
    shared,
    h('span', { className: 'ogad-sr-only' }, children),
    h(
      'span',
      { 'aria-hidden': true },
      pieces.map((piece, index) =>
        h(
          'span',
          {
            key: index,
            className: 'ogad-text-piece',
            style: { animationDelay: `${index * 25}ms` }
          },
          piece
        )
      )
    )
  )
}
TextEffect.propTypes = {
  as: PropTypes.elementType,
  preset: PropTypes.oneOf(['fade', 'fade-in-blur']),
  per: PropTypes.oneOf(['word', 'char']),
  ...baseProps
}
