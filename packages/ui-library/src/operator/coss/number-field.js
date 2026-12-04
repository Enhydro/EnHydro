import { NumberField as Base } from '@base-ui/react/number-field'
import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx, part } from '../../internal/part.js'

export const NumberField = forwardRef(function NumberField(
  { size = 'default', className, ...props },
  ref
) {
  return h(Base.Root, {
    ...props,
    ref,
    'data-size': size,
    'data-slot': 'number-field',
    className: cx('ogad-number-field', className)
  })
})
NumberField.propTypes = { size: PropTypes.string, className: PropTypes.string }
export const NumberFieldGroup = part(Base.Group, 'number-field-group', 'ogad-input-group')
export const NumberFieldInput = part(Base.Input, 'number-field-input', 'ogad-number-field-input')
export const NumberFieldIncrement = part(
  Base.Increment,
  'number-field-increment',
  'ogad-number-field-step',
  { children: '+' }
)
export const NumberFieldDecrement = part(
  Base.Decrement,
  'number-field-decrement',
  'ogad-number-field-step',
  { children: '−' }
)
