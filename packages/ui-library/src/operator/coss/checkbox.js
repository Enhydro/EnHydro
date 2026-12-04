import { Checkbox as Base } from '@base-ui/react/checkbox'
import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx } from '../../internal/part.js'

export const Checkbox = forwardRef(function Checkbox({ className, ...props }, ref) {
  return h(
    Base.Root,
    { ...props, ref, 'data-slot': 'checkbox', className: cx('ogad-checkbox', className) },
    h(
      Base.Indicator,
      { 'data-slot': 'checkbox-indicator', 'aria-hidden': true },
      props.indeterminate ? '−' : '✓'
    )
  )
})
Checkbox.propTypes = { className: PropTypes.string, indeterminate: PropTypes.bool }
