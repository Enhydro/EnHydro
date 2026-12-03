import { createElement as h } from 'react'
export function Empty({ className = '', ...props }) { return h('section', { ...props, 'data-slot': 'empty', className }) }
export function EmptyHeader(props) { return h('div', { ...props, 'data-slot': 'empty-header' }) }
export function EmptyTitle(props) { return h('h3', { ...props, 'data-slot': 'empty-title' }) }
export function EmptyDescription(props) { return h('p', { ...props, 'data-slot': 'empty-description' }) }
export function EmptyContent(props) { return h('div', { ...props, 'data-slot': 'empty-content' }) }
export function EmptyMedia(props) { return h('div', { ...props, 'data-slot': 'empty-media' }) }
