import { createElement as h } from 'react'
export function LampContainer({ children, className = '', ...rest }) {
  return h('div', { className, ...rest }, children)
}
export default LampContainer
