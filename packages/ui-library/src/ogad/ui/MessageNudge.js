import { createElement as h } from 'react'
export function MessageNudge({ children, label, text, className = '', ...rest }) {
  return h('div', { className, ...rest }, children ?? label ?? text ?? null)
}
export default MessageNudge
