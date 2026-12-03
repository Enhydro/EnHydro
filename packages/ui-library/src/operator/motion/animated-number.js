import { createElement as h } from 'react'
export function AnimatedNumber({ value = 0, format, className = '', ...rest }) {
  const display = typeof format === 'function' ? format(value) : String(value)
  return h('span', { className, ...rest }, display)
}
