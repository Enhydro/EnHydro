import { createElement as h } from 'react'
import PropTypes from 'prop-types'
import { cx } from '../../internal/part.js'

/** A decorative backdrop filling its positioned parent. */
export function StarfieldBackdrop({ className }) {
  return h('div', {
    'aria-hidden': true,
    'data-slot': 'starfield-backdrop',
    className: cx('ogad-backdrop ogad-starfield-backdrop', className)
  })
}
StarfieldBackdrop.propTypes = { className: PropTypes.string }
export default StarfieldBackdrop
