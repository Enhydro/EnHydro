import { Children, createElement as h } from 'react'
export function AnimatedGroup({ as: Tag = 'div', asChild: ChildTag, children, className = '', ...rest }) {
  const content = ChildTag
    ? Children.map(children, (child, i) => (child != null ? h(ChildTag, { key: i }, child) : null))
    : children
  return h(Tag, { className, ...rest }, content)
}
