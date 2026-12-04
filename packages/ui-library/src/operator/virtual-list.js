import { useVirtualizer } from '@tanstack/react-virtual'
import PropTypes from 'prop-types'
import { createElement as h, useRef } from 'react'
import { cx } from '../internal/part.js'

const ESTIMATED_ROW = 56
const OVERSCAN = 8

/**
 * A table that mounts only the rows near the viewport, with a header that stays put. Where the
 * viewport has no measurable height, every row is mounted.
 */
export function TableVirtuoso({
  data = [],
  context,
  components = {},
  computeItemKey,
  fixedHeaderContent,
  itemContent,
  className,
  ...props
}) {
  const scroller = useRef(null)
  const keyOf = (index) => (computeItemKey ? computeItemKey(index, data[index], context) : index)
  const virtualizer = useVirtualizer({
    count: data.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => ESTIMATED_ROW,
    getItemKey: keyOf,
    overscan: OVERSCAN
  })
  const visible = virtualizer.getVirtualItems()
  const windowed = visible.length > 0
  const indexes = windowed ? visible.map((row) => row.index) : data.map((_, index) => index)
  const before = windowed ? visible[0].start : 0
  const after = windowed ? virtualizer.getTotalSize() - visible[visible.length - 1].end : 0
  const Table = components.Table ?? 'table'
  const Head = components.TableHead ?? 'thead'
  const Body = components.TableBody ?? 'tbody'
  const Row = components.TableRow ?? 'tr'
  const extra = (component) => (typeof component === 'string' ? {} : { context })
  const spacer = (key, height) =>
    height > 0
      ? h('tr', { key, 'aria-hidden': true }, h('td', { style: { height, padding: 0, border: 0 } }))
      : null
  return h(
    'div',
    { ...props, ref: scroller, className: cx('ogad-virtual', className) },
    h(
      Table,
      { className: 'ogad-virtual-table', 'aria-rowcount': data.length + 1, ...extra(Table) },
      fixedHeaderContent
        ? h(Head, { className: 'ogad-virtual-head', ...extra(Head) }, fixedHeaderContent())
        : null,
      h(
        Body,
        extra(Body),
        spacer('before', before),
        indexes.map((index) =>
          h(
            Row,
            {
              key: keyOf(index),
              ref: virtualizer.measureElement,
              'data-index': index,
              'aria-rowindex': index + 2,
              ...(typeof Row === 'string' ? {} : { item: data[index], context })
            },
            itemContent?.(index, data[index], context)
          )
        ),
        spacer('after', after)
      )
    )
  )
}
TableVirtuoso.propTypes = {
  data: PropTypes.array,
  context: PropTypes.object,
  components: PropTypes.shape({
    Table: PropTypes.elementType,
    TableHead: PropTypes.elementType,
    TableBody: PropTypes.elementType,
    TableRow: PropTypes.elementType
  }),
  computeItemKey: PropTypes.func,
  fixedHeaderContent: PropTypes.func,
  itemContent: PropTypes.func,
  className: PropTypes.string
}
