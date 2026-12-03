import { cloneElement, createContext, createElement as h, isValidElement, useContext, useState } from 'react'

const CollapsibleCtx = createContext({ open: false, setOpen: () => {} })

export function Collapsible({ open, defaultOpen = false, onOpenChange, children, className = '', ...rest }) {
  const [inner, setInner] = useState(defaultOpen)
  const isOpen = open !== undefined ? Boolean(open) : inner
  const setOpen = (v) => {
    setInner(v)
    onOpenChange?.(v)
  }
  return h(
    CollapsibleCtx.Provider,
    { value: { open: isOpen, setOpen } },
    h('div', { 'data-state': isOpen ? 'open' : 'closed', className, ...rest }, children)
  )
}

export function CollapsibleTrigger({ children, asChild, onClick, ...rest }) {
  const { open, setOpen } = useContext(CollapsibleCtx)
  const handle = (e) => {
    onClick?.(e)
    setOpen(!open)
  }
  if (asChild && isValidElement(children)) {
    const childOnClick = children.props?.onClick
    return cloneElement(children, {
      ...rest,
      'aria-expanded': open,
      'data-state': open ? 'open' : 'closed',
      onClick: (e) => {
        childOnClick?.(e)
        handle(e)
      }
    })
  }
  return h(
    'button',
    { type: 'button', 'aria-expanded': open, 'data-state': open ? 'open' : 'closed', onClick: handle, ...rest },
    children
  )
}

export function CollapsibleContent({ children, className = '', ...rest }) {
  const { open } = useContext(CollapsibleCtx)
  if (!open) return null
  return h('div', { className, ...rest }, children)
}
