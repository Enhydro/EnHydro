import { createElement as h } from 'react'
import PropTypes from 'prop-types'
import { cx } from '../../internal/part.js'

/** A decorative backdrop filling its positioned parent. */
export function GridBackdrop({ className }) {
  return h('div', {
    'aria-hidden': true,
    'data-slot': 'grid-backdrop',
    className: cx('ogad-backdrop ogad-grid-backdrop', className)
  })
}
GridBackdrop.propTypes = { className: PropTypes.string }
export default GridBackdrop
