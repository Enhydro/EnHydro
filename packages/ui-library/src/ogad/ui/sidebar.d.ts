import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
import type { Part } from '../../internal/part'
export interface SidebarState {
  open: boolean
  setOpen: (open: boolean) => void
  animate: boolean
}
export declare function useSidebar(): SidebarState
export declare function SidebarProvider(
  props: Partial<SidebarState> & { children?: ReactNode }
): ReactElement
export declare const Sidebar: typeof SidebarProvider
export declare function DesktopSidebar(props: ComponentPropsWithoutRef<'div'>): ReactElement
export declare const SidebarBody: typeof DesktopSidebar
export declare const MobileSidebar: Part<'div'>
export declare function SidebarLink(
  props: ComponentPropsWithoutRef<'a'> & {
    link: { href?: string; icon?: ReactNode; label?: ReactNode }
  }
): ReactElement
