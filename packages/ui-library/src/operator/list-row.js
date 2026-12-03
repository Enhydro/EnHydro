import { createElement as h } from 'react'
export function ListRow({ title, label, description, leading, trailing, children, className = '', ...rest }) {
  return h(
    'div',
    { 'data-slot': 'list-row', className: `flex items-center justify-between gap-3 py-2 ${className}`.trim(), ...rest },
    leading ? h('div', { className: 'shrink-0' }, leading) : null,
    h(
      'div',
      { className: 'min-w-0 flex-1' },
      title || label ? h('div', { className: 'text-sm text-neutral-100' }, title ?? label) : null,
      description ? h('div', { className: 'text-xs text-neutral-500' }, description) : null,
      children
    ),
    trailing ? h('div', { className: 'shrink-0' }, trailing) : null
  )
}
