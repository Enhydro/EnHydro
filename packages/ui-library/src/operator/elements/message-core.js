import { createElement as h } from 'react'
export function Message({ children, from, className = '', ...rest }) {
  return h('div', { 'data-slot': 'message', 'data-from': from, className, ...rest }, children)
}
export function MessageContent({ children, className = '', ...rest }) {
  return h('div', { 'data-slot': 'message-content', className, ...rest }, children)
}
