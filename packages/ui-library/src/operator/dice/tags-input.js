import { createElement as h } from 'react'
export function TagsInput({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function TagsInputLabel({ children, className = '', ...rest }) { return h('label', { className, ...rest }, children) }
export function TagsInputList({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function TagsInputItem({ children, value, className = '', ...rest }) { return h('span', { className, ...rest }, children ?? value) }
export function TagsInputInput({ className = '', ...rest }) { return h('input', { type: 'text', className, ...rest }) }
