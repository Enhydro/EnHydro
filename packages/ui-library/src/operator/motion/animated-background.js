import { createElement as h } from 'react'
export function AnimatedBackground({ children, className = '', ...rest }) {
  return h('div', { className, ...rest }, children)
}
