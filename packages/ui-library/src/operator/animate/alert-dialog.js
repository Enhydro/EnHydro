import { createElement as h } from 'react'

export function AlertDialog({ open, children }) {
  if (open === false) return null
  return h('div', { role: 'alertdialog', 'data-slot': 'alert-dialog' }, children)
}
export function AlertDialogPopup({ children, className = '', ...rest }) {
  return h('div', { className, ...rest }, children)
}
export function AlertDialogHeader({ children, className = '', ...rest }) {
  return h('div', { className, ...rest }, children)
}
export function AlertDialogFooter({ children, className = '', ...rest }) {
  return h('div', { className, ...rest }, children)
}
export function AlertDialogTitle({ children, className = '', ...rest }) {
  return h('h2', { className, ...rest }, children)
}
export function AlertDialogDescription({ children, className = '', ...rest }) {
  return h('p', { className, ...rest }, children)
}
export function AlertDialogClose({ children, render, onClick, className = '', ...rest }) {
  if (render) return render
  return h('button', { type: 'button', className, onClick, ...rest }, children)
}
