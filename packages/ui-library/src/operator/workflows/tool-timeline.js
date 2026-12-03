import { createElement as h, useState } from 'react'

export function ToolTimeline({
  entries = [],
  items = [],
  label = 'Tool calls',
  children,
  className = '',
  ...rest
}) {
  const list = entries.length ? entries : items
  const [openIds, setOpenIds] = useState(() => new Set())

  const toggle = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return h(
    'div',
    {
      'data-slot': 'tool-timeline',
      role: 'list',
      'aria-label': label,
      className,
      ...rest
    },
    children ??
      list.map((entry, i) => {
        const id = entry?.id ?? String(i)
        if (entry?.kind === 'thinking') {
          if (entry.render !== undefined) {
            return h('div', { key: id, role: 'listitem', 'data-kind': 'thinking' }, entry.render)
          }
          return h(
            'div',
            { key: id, role: 'listitem', 'data-kind': 'thinking' },
            h('div', { className: 'text-xs font-medium text-muted-foreground' }, entry.streaming ? 'Thinking' : 'Reasoning'),
            entry.text ? h('div', { className: 'mt-1' }, entry.text) : null
          )
        }

        const isOpen = openIds.has(id)
        const hasResult = Boolean(entry?.result)
        const ariaLabel = entry?.ariaLabel ?? entry?.name ?? entry?.label ?? ''
        return h(
          'div',
          { key: id, role: 'listitem', 'data-kind': 'tool' },
          h(
            'button',
            {
              type: 'button',
              'aria-label': ariaLabel,
              'aria-expanded': hasResult ? isOpen : undefined,
              onClick: () => {
                if (hasResult) toggle(id)
                entry?.onSelect?.()
              },
              className: 'flex w-full items-center gap-2 text-left text-xs'
            },
            h('span', null, entry?.name ?? entry?.label ?? ''),
            entry?.description ? h('span', { className: 'text-muted-foreground' }, entry.description) : null,
            entry?.time ? h('span', { className: 'ml-auto text-muted-foreground tabular-nums' }, entry.time) : null
          ),
          hasResult && isOpen ? h('div', { className: 'mt-1 pl-3' }, entry.result) : null
        )
      })
  )
}
