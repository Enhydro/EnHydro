import { createElement as h } from 'react'
export default function Counter({ value = 0, className = '', ...rest }) {
  return h('span', { className, ...rest }, String(value))
}
