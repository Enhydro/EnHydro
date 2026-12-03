import { createElement as h } from 'react'
export function TableVirtuoso({ data = [], fixedHeaderContent, itemContent, className = '', style }) {
  return h(
    'div',
    { className, style },
    h(
      'table',
      { className: 'w-full' },
      fixedHeaderContent ? h('thead', null, fixedHeaderContent()) : null,
      h(
        'tbody',
        null,
        data.map((item, idx) =>
          h('tr', { key: idx }, itemContent ? itemContent(idx, item) : null)
        )
      )
    )
  )
}
