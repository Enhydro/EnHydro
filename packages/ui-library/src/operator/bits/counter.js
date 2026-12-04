import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { cx } from '../../internal/part.js'

/** A number whose changed digits roll into place. Its text is always exactly the current value. */
export default function Counter({
  value = 0,
  fontSize,
  fontWeight,
  gap = 0,
  horizontalPadding = 0,
  textColor,
  gradientFrom,
  gradientTo = 'transparent',
  className,
  style,
  ...props
}) {
  const characters = Array.from(String(value))
  const fade =
    gradientFrom && gradientFrom !== 'transparent'
      ? { backgroundImage: `linear-gradient(${gradientFrom}, ${gradientTo})` }
      : {}
  return h(
    'span',
    {
      ...props,
      className: cx('ogad-counter', className),
      style: {
        fontSize,
        fontWeight,
        gap,
        paddingInline: horizontalPadding,
        color: textColor,
        ...fade,
        ...style
      }
    },
    // Keyed from the right, so the ones column stays the ones column as the number grows.
    characters.map((character, index) =>
      h(
        'span',
        { key: `${characters.length - index}-${character}`, className: 'ogad-counter-digit' },
        character
      )
    )
  )
}
Counter.propTypes = {
  value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  fontSize: PropTypes.number,
  fontWeight: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  gap: PropTypes.number,
  horizontalPadding: PropTypes.number,
  textColor: PropTypes.string,
  gradientFrom: PropTypes.string,
  gradientTo: PropTypes.string,
  className: PropTypes.string,
  style: PropTypes.object
}
