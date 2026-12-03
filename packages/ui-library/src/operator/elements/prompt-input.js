import { createElement as h } from 'react'
export function PromptInput({ children, onSubmit, className = '', ...rest }) {
  return h(
    'form',
    {
      className,
      onSubmit: (e) => {
        e.preventDefault()
        onSubmit?.({ text: '', files: [] }, e)
      },
      ...rest
    },
    children
  )
}
export function PromptInputHeader({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function PromptInputBody({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function PromptInputFooter({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function PromptInputTools({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function PromptInputSubmit({ children, status, className = '', ...rest }) {
  return h('button', { type: 'submit', 'data-status': status, className, ...rest }, children ?? 'Send')
}
export function PromptInputCommand({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function PromptInputCommandList({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function PromptInputCommandGroup({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function PromptInputCommandItem({ children, onSelect, onClick, className = '', ...rest }) {
  return h('button', { type: 'button', className, onClick: (e) => { onClick?.(e); onSelect?.() }, ...rest }, children)
}
