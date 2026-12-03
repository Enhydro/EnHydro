import { createElement as h, Fragment } from 'react'

export function PageHeader({ title, description, eyebrow, actions, className = '' }) {
  return h(
    'header',
    {
      'data-slot': 'page-header',
      className: `flex flex-wrap items-start justify-between gap-4 ${className}`.trim()
    },
    h(
      'div',
      { className: 'min-w-0 flex-1' },
      eyebrow
        ? h('div', { className: 'mb-1 text-xs uppercase tracking-wider text-neutral-500' }, eyebrow)
        : null,
      h('h1', { className: 'text-2xl font-semibold tracking-tight text-neutral-100' }, title),
      description ? h('p', { className: 'mt-1 text-sm text-neutral-400' }, description) : null
    ),
    actions ? h('div', { className: 'flex shrink-0 items-center gap-2' }, actions) : null
  )
}

export function Section({ title, label, description, eyebrow, actions, children, className = '', id, ...rest }) {
  const heading = title ?? label
  return h(
    'section',
    { id, 'data-slot': 'section', className: `space-y-3 ${className}`.trim(), ...rest },
    heading || description || eyebrow || actions
      ? h(
          'div',
          { className: 'flex flex-wrap items-start justify-between gap-2' },
          h(
            'div',
            null,
            eyebrow ? h('div', { className: 'text-[11px] uppercase tracking-wider text-neutral-500' }, eyebrow) : null,
            heading ? h('h2', { className: 'text-sm font-semibold text-neutral-100' }, heading) : null,
            description ? h('p', { className: 'mt-0.5 text-xs text-neutral-400' }, description) : null
          ),
          actions ? h('div', { className: 'flex items-center gap-2' }, actions) : null
        )
      : null,
    children
  )
}

export function ScreenTransition({ children, className = '', ...rest }) {
  return h('div', { 'data-slot': 'screen-transition', className, ...rest }, children)
}

export function NavHighlight({ active, className = '' }) {
  if (!active) return null
  return h('span', {
    'data-slot': 'nav-highlight',
    'aria-hidden': 'true',
    className: `pointer-events-none absolute inset-0 rounded-lg bg-emerald-500/10 ${className}`.trim()
  })
}
