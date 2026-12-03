import { createElement as h } from 'react'
export function TextMorph({ as: Tag = 'span', children, className = '', ...rest }) {
  return h(Tag, { className, ...rest }, children)
}
