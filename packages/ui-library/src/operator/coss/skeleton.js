import { createElement as h } from 'react'
export function Skeleton({ className = '', ...props }) { return h('div', { ...props, 'aria-hidden': true, 'data-slot': 'skeleton', className: `ogad-skeleton ${className}`.trim() }) }
