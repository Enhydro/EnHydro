import { createElement as h } from 'react'
import { DropdownMenu as Menu } from 'radix-ui'

export function DropdownMenu({ modal = false, ...props }) {
  return h(Menu.Root, { modal, ...props })
}
export const DropdownMenuTrigger = Menu.Trigger
export const DropdownMenuPortal = Menu.Portal
export const DropdownMenuGroup = Menu.Group
export const DropdownMenuRadioGroup = Menu.RadioGroup
export const DropdownMenuSub = Menu.Sub

function styled(Component, baseClass) {
  return function Part({ className, ...props }) {
    return h(Component, { ...props, className: [baseClass, className].filter(Boolean).join(' ') })
  }
}

export function DropdownMenuContent({ sideOffset = 6, collisionPadding = 10, ...props }) {
  return h(Menu.Portal, null, h(MenuContent, { sideOffset, collisionPadding, ...props }))
}

const MenuContent = styled(Menu.Content, 'ogad-menu')
export const DropdownMenuSubContent = styled(Menu.SubContent, 'ogad-menu')
export const DropdownMenuItem = styled(Menu.Item, 'ogad-menu-item')
export const DropdownMenuCheckboxItem = styled(Menu.CheckboxItem, 'ogad-menu-item')
export const DropdownMenuRadioItem = styled(Menu.RadioItem, 'ogad-menu-item')
export const DropdownMenuSubTrigger = styled(Menu.SubTrigger, 'ogad-menu-item')
export const DropdownMenuLabel = styled(Menu.Label, 'ogad-menu-label')
export const DropdownMenuSeparator = styled(Menu.Separator, 'ogad-menu-separator')
export const DropdownMenuShortcut = styled('span', 'ogad-menu-shortcut')
