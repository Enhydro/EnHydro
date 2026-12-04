import PropTypes from 'prop-types'
import { cloneElement, createElement as h, forwardRef } from 'react'
import { cx, part } from '../../internal/part.js'

/** The table inside its scroll container; `render` replaces that container. */
export const Table = forwardRef(function Table({ className, render, ...props }, ref) {
  const table = h('table', {
    ...props,
    ref,
    'data-slot': 'table',
    className: cx('ogad-table', className)
  })
  return cloneElement(
    render ?? h('div', { className: 'ogad-table-container' }),
    { 'data-slot': 'table-container' },
    table
  )
})
Table.propTypes = { className: PropTypes.string, render: PropTypes.element }
export const TableHeader = part('thead', 'table-header', 'ogad-table-header')
export const TableBody = part('tbody', 'table-body', 'ogad-table-body')
export const TableRow = part('tr', 'table-row', 'ogad-table-row')
export const TableHead = part('th', 'table-head', 'ogad-table-head')
export const TableCell = part('td', 'table-cell', 'ogad-table-cell')
