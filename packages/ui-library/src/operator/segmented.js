import PropTypes from 'prop-types'
import { RadioGroup } from 'radix-ui'
import { createElement as h } from 'react'
import { cx } from '../internal/part.js'

const normal = (option) =>
  typeof option === 'string'
    ? { id: option, label: option }
    : { ...option, id: option.value ?? option.id, label: option.label ?? option.value ?? option.id }

/** One choice of a few. Arrow keys move the choice; Tab enters and leaves the group once. */
export function Segmented({
  options = [],
  value,
  onChange,
  onValueChange,
  label,
  size = 'default',
  tone = 'default',
  className,
  ...props
}) {
  return h(
    RadioGroup.Root,
    {
      'aria-label': label,
      ...props,
      value: value ?? null,
      orientation: 'horizontal',
      onValueChange: (next) => {
        onChange?.(next)
        onValueChange?.(next)
      },
      'data-size': size,
      'data-tone': tone,
      className: cx('ogad-segmented', className)
    },
    options.map(normal).map((option) =>
      h(
        RadioGroup.Item,
        {
          key: option.id,
          value: option.id,
          disabled: option.disabled,
          // An icon replaces the words on screen; they remain the choice's name.
          'aria-label': option.icon && typeof option.label === 'string' ? option.label : undefined,
          className: 'ogad-segment'
        },
        option.icon
          ? h('span', { 'aria-hidden': true, className: 'ogad-row' }, option.icon)
          : option.label
      )
    )
  )
}
const optionShape = PropTypes.shape({
  id: PropTypes.string,
  value: PropTypes.string,
  label: PropTypes.node,
  icon: PropTypes.node,
  disabled: PropTypes.bool
})
Segmented.propTypes = {
  options: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, optionShape])),
  value: PropTypes.string,
  onChange: PropTypes.func,
  onValueChange: PropTypes.func,
  label: PropTypes.string,
  size: PropTypes.oneOf(['sm', 'default']),
  tone: PropTypes.oneOf(['default', 'quiet']),
  className: PropTypes.string
}
