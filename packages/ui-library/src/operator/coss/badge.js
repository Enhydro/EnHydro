import { createElement as h } from 'react'
export function Badge({ variant = 'default', className = '', ...props }) { return h('span', { ...props, 'data-slot': 'badge', 'data-variant': variant, className: `ogad-badge ${className}`.trim() }) }
