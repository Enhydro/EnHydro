import { createElement as h } from 'react'
export function Editable({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function EditableLabel({ children, className = '', ...rest }) { return h('label', { className, ...rest }, children) }
export function EditableArea({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function EditableInput({ className = '', ...rest }) { return h('input', { type: 'text', className, ...rest }) }
export function EditableToolbar({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function EditableSubmit({ children, className = '', ...rest }) { return h('button', { type: 'submit', className, ...rest }, children) }
export function EditableCancel({ children, className = '', ...rest }) { return h('button', { type: 'button', className, ...rest }, children) }
