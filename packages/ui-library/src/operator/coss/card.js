import { createElement as h } from 'react'
export function Card({ className = '', ...props }) { return h('div', { ...props, 'data-slot': 'card', className: `ogad-card ${className}`.trim() }) }
export function CardHeader({ className = '', ...props }) { return h('div', { ...props, 'data-slot': 'card-header', className }) }
export function CardTitle({ className = '', ...props }) { return h('h3', { ...props, 'data-slot': 'card-title', className }) }
export function CardDescription({ className = '', ...props }) { return h('p', { ...props, 'data-slot': 'card-description', className }) }
export function CardContent({ className = '', ...props }) { return h('div', { ...props, 'data-slot': 'card-content', className }) }
export function CardFooter({ className = '', ...props }) { return h('div', { ...props, 'data-slot': 'card-footer', className }) }
