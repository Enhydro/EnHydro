import { createElement as h } from 'react'
export function LoadingDots({ className = '', ...rest }) {
  return h('span', { 'aria-label': 'Loading', className, ...rest }, '…')
}
export default LoadingDots
