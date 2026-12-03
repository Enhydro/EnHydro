import { createElement as h } from 'react'
export function KeyValue({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function KeyValueList({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function KeyValueItem({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function KeyValueKeyInput({ className = '', ...rest }) { return h('input', { type: 'text', className, ...rest }) }
export function KeyValueValueInput({ className = '', ...rest }) { return h('input', { type: 'text', className, ...rest }) }
