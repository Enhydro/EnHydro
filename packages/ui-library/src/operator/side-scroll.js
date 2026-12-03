import { createElement as h } from 'react'
export function SideScrollRow({ children, className = '', ...rest }) {
  return h('div', { className: `flex overflow-x-auto ${className}`.trim(), ...rest }, children)
}
