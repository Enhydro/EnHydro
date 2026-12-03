import { createElement as h } from 'react'
export function AttachmentList({ items = [], attachments = [], children, className = '', ...rest }) {
  const list = items.length ? items : attachments
  return h(
    'div',
    { 'data-slot': 'attachment-list', className, ...rest },
    children ?? list.map((a, i) => h('span', { key: a?.id ?? i }, a?.name ?? ''))
  )
}
