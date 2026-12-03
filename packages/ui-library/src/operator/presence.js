import { createElement as h } from 'react'

export function AutoHeight({ children, className = '', ...rest }) {
  return h('div', { className, ...rest }, children)
}

export function Highlight({ children, text, query, className = '', ...rest }) {
  const label = text ?? children
  const match = typeof label === 'string' && query
    ? label.toLowerCase().indexOf(query.toLowerCase())
    : -1
  return h('span', { className, ...rest }, match < 0 ? label : [
    label.slice(0, match),
    h('strong', { key: 'match' }, label.slice(match, match + query.length)),
    label.slice(match + query.length)
  ])
}

export function LiveStatus({ label, children, className = '', ...rest }) {
  return h('span', { role: 'status', className: `inline-flex items-center gap-1.5 text-xs ${className}`.trim(), ...rest }, label ?? children)
}

export function SettingRow({ label, title, description, control, toggle, children, className = '', ...rest }) {
  return h(
    'div',
    { className: `flex flex-wrap items-center justify-between gap-3 py-2 ${className}`.trim(), ...rest },
    h(
      'div',
      { className: 'min-w-0 flex-1' },
      label || title ? h('div', { className: 'text-sm font-medium text-neutral-200' }, label ?? title) : null,
      description ? h('div', { className: 'text-xs text-neutral-500' }, description) : null
    ),
    control ?? toggle ?? children
  )
}

export function StatePill({ label, children, tone = 'neutral', className = '', ...rest }) {
  return h(
    'span',
    { 'data-tone': tone, className: `inline-flex items-center rounded-full px-2 py-0.5 text-xs ${className}`.trim(), ...rest },
    label ?? children
  )
}
