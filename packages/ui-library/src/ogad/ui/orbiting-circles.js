import { createElement as h } from 'react'
export function OrbitingCircles({ children, className = '', ...rest }) {
  return h('div', { className, ...rest }, children)
}
export default OrbitingCircles
