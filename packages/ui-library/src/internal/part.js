import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'

export const cx = (...names) => names.filter(Boolean).join(' ')

export const baseProps = { className: PropTypes.string, children: PropTypes.node }

/** A styled, ref-forwarding element: one tag or primitive, a data-slot and a base class. */
export function part(Component, slot, baseClass, defaults) {
  const Part = forwardRef(function Part({ className, ...props }, ref) {
    return h(Component, {
      ...defaults,
      'data-slot': slot,
      ...props,
      ref,
      className: cx(baseClass, className) || undefined
    })
  })
  Part.displayName = slot
  Part.propTypes = { className: PropTypes.oneOfType([PropTypes.string, PropTypes.func]) }
  return Part
}
