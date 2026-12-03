import { createContext, createElement as h, useContext, useState } from 'react'

const SidebarCtx = createContext({ open: false, setOpen: () => {}, animate: true })

export function useSidebar() {
  return useContext(SidebarCtx)
}

export function SidebarProvider({ children, open: openProp, setOpen: setOpenProp, animate = true }) {
  const [openState, setOpenState] = useState(false)
  const open = openProp !== undefined ? openProp : openState
  const setOpen = setOpenProp !== undefined ? setOpenProp : setOpenState
  return h(SidebarCtx.Provider, { value: { open, setOpen, animate } }, children)
}

export function Sidebar({ children, open, setOpen, animate }) {
  return h(SidebarProvider, { open, setOpen, animate }, children)
}

export function DesktopSidebar({ children, className = '', ...rest }) {
  return h('div', { className: `flex h-full flex-col ${className}`.trim(), ...rest }, children)
}

export function MobileSidebar({ children, className = '', ...rest }) {
  return h('div', { className, ...rest }, children)
}

export function SidebarBody({ children, className = '', ...rest }) {
  return h('div', { className: `flex h-full flex-col ${className}`.trim(), ...rest }, children)
}

export function SidebarLink({ link, className = '', ...rest }) {
  return h('a', { href: link?.href ?? '#', className, ...rest }, link?.icon, link?.label)
}
