import { createContext, createElement as h, useContext, useState } from 'react'
const ModalCtx = createContext({ open: false, setOpen: () => {} })
export function useModal() { return useContext(ModalCtx) }
export function ModalProvider({ children }) {
  const [open, setOpen] = useState(false)
  return h(ModalCtx.Provider, { value: { open, setOpen } }, children)
}
export function Modal({ children }) { return h(ModalProvider, null, children) }
export function ModalTrigger({ children, className = '', onClick, ...rest }) {
  const { setOpen } = useModal()
  return h('button', { type: 'button', className, onClick: (e) => { onClick?.(e); setOpen(true) }, ...rest }, children)
}
export function ModalBody({ children, className = '', ...rest }) {
  const { open } = useModal()
  if (!open) return null
  return h('div', { role: 'dialog', className, ...rest }, children)
}
export function ModalContent({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
export function ModalFooter({ children, className = '', ...rest }) { return h('div', { className, ...rest }, children) }
