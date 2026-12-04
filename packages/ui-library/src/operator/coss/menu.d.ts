import type { Menu as Base } from '@base-ui/react/menu'
import type { ComponentProps, ReactElement } from 'react'
export declare const Menu: typeof Base.Root
export declare const MenuTrigger: typeof Base.Trigger
export declare function MenuItem(
  props: ComponentProps<typeof Base.Item> & { variant?: 'default' | 'destructive' }
): ReactElement
type Placement = Pick<ComponentProps<typeof Base.Positioner>, 'align' | 'side' | 'sideOffset'>
export declare function MenuPopup(
  props: ComponentProps<typeof Base.Popup> & Placement
): ReactElement
