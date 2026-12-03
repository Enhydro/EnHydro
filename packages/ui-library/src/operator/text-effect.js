import { createElement as h } from 'react'
export function TextEffect({ as: Tag = 'span', children, className = '', ...rest }) {
  return h(Tag, { className, ...rest }, children)
}
