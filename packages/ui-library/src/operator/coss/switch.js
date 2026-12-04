import { Switch as Base } from '@base-ui/react/switch'
import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx } from '../../internal/part.js'

export const Switch = forwardRef(function Switch({ className, ...props }, ref) {
  return h(
    Base.Root,
    { ...props, ref, 'data-slot': 'switch', className: cx('ogad-switch', className) },
    h(Base.Thumb, { 'data-slot': 'switch-thumb' })
  )
})
Switch.propTypes = { className: PropTypes.string }
