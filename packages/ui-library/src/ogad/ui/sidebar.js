import PropTypes from 'prop-types'
import { createContext, createElement as h, useContext, useMemo, useState } from 'react'
import { baseProps, cx, part } from '../../internal/part.js'
import { useReducedMotion } from '../../internal/motion.js'

const SidebarContext = createContext({ open: false, setOpen: () => {}, animate: true })

export function useSidebar() {
  return useContext(SidebarContext)
}

export function SidebarProvider({ children, open, setOpen, animate = true }) {
  const [own, setOwn] = useState(false)
  const value = useMemo(
    () => ({ open: open ?? own, setOpen: setOpen ?? setOwn, animate }),
    [open, own, setOpen, animate]
  )
  return h(SidebarContext.Provider, { value }, children)
}
SidebarProvider.propTypes = {
  children: PropTypes.node,
  open: PropTypes.bool,
  setOpen: PropTypes.func,
  animate: PropTypes.bool
}
export const Sidebar = SidebarProvider

export function DesktopSidebar({ children, className, ...props }) {
  const { open, animate } = useSidebar()
  const reduced = useReducedMotion()
  const full = animate === false ? 'off' : 'full'
  return h(
    'div',
    {
      ...props,
      'data-state': open ? 'expanded' : 'collapsed',
      'data-motion': reduced ? 'reduced' : full,
      className: cx('ogad-sidebar', className)
    },
    children
  )
}
DesktopSidebar.propTypes = baseProps
export const MobileSidebar = part('div', 'mobile-sidebar', 'ogad-sidebar')
export const SidebarBody = DesktopSidebar

export function SidebarLink({ link, className, ...props }) {
  return h(
    'a',
    { href: link?.href ?? '#', ...props, className: cx('ogad-sidebar-link', className) },
    link?.icon,
    link?.label
  )
}
SidebarLink.propTypes = {
  link: PropTypes.shape({ href: PropTypes.string, icon: PropTypes.node, label: PropTypes.node }),
  className: PropTypes.string
}
