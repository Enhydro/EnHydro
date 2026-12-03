import { createElement as h } from 'react'
export function Stat({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function StatLabel({ children, className = '', ...rest }) { return h('div', { className: `text-xs text-neutral-500 ${className}`.trim(), ...rest }, children) }
export function StatValue({ children, className = '', ...rest }) { return h('div', { className: `text-lg font-semibold ${className}`.trim(), ...rest }, children) }
