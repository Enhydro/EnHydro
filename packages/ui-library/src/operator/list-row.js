import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { baseProps, cx } from '../internal/part.js'

// A thin list row. With onSelect the row's text is a button; meta and actions sit beside it, so a
// row's own controls are never nested inside that button.
export function ListRow({
  title,
  label,
  description,
  leading,
  trailing,
  meta,
  actions,
  onSelect,
  selected,
  density = 'default',
  children,
  className,
  ...props
}) {
  const selectable = typeof onSelect === 'function'
  const line = selectable ? 'span' : 'div'
  const heading = title ?? label
  const text = [
    heading ? h(line, { key: 'title', className: 'ogad-list-title' }, heading) : null,
    description
      ? h(line, { key: 'description', className: 'ogad-list-description' }, description)
      : null
  ]
  const slot = (name, content) =>
    content ? h('div', { className: `ogad-list-${name}` }, content) : null
  return h(
    'div',
    {
      ...props,
      'data-slot': 'list-row',
      'data-density': density,
      'data-selected': selected ? '' : undefined,
      className: cx('ogad-list-row', className)
    },
    slot('leading', leading),
    h(
      'div',
      { className: 'ogad-grow' },
      selectable
        ? h(
            'button',
            {
              type: 'button',
              onClick: onSelect,
              'aria-current': selected ? 'true' : undefined,
              className: 'ogad-list-select'
            },
            text
          )
        : text,
      children
    ),
    slot('meta', meta),
    slot('leading', trailing),
    slot('actions', actions)
  )
}
ListRow.propTypes = {
  title: PropTypes.node,
  label: PropTypes.node,
  description: PropTypes.node,
  leading: PropTypes.node,
  trailing: PropTypes.node,
  meta: PropTypes.node,
  actions: PropTypes.node,
  onSelect: PropTypes.func,
  selected: PropTypes.bool,
  density: PropTypes.oneOf(['default', 'compact']),
  ...baseProps
}
