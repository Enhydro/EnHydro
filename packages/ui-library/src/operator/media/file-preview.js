import { createElement as h } from 'react'
export function FilePreview({ children, className = '', ...rest }) {
  return h('div', { 'data-slot': 'file-preview', className, ...rest }, children)
}
