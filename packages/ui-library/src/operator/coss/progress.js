import { createElement as h } from 'react'
export function Progress({ value = 0, max = 100, className = '', ...props }) { const pct = max > 0 ? Math.max(0, Math.min(100, value / max * 100)) : 0; return h('div', { ...props, role: 'progressbar', 'aria-valuenow': value, 'aria-valuemin': 0, 'aria-valuemax': max, 'data-slot': 'progress', className: `ogad-progress ${className}`.trim() }, h('div', { 'data-slot': 'progress-indicator', style: { width: `${pct}%` } })) }
export const ProgressTrack = ({ children, ...props }) => h('div', { ...props, 'data-slot': 'progress-track' }, children)
export const ProgressIndicator = ({ ...props }) => h('div', { ...props, 'data-slot': 'progress-indicator' })
