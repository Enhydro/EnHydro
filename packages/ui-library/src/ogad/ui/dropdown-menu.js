import PropTypes from 'prop-types'
import { DropdownMenu as Menu } from 'radix-ui'
import { createElement as h, forwardRef } from 'react'
import { baseProps, cx, part } from '../../internal/part.js'

export function DropdownMenu({ modal = false, ...props }) {
  return h(Menu.Root, { modal, ...props })
}
DropdownMenu.propTypes = { modal: PropTypes.bool }
export const DropdownMenuTrigger = Menu.Trigger
export const DropdownMenuPortal = Menu.Portal
export const DropdownMenuGroup = Menu.Group
export const DropdownMenuRadioGroup = Menu.RadioGroup
export const DropdownMenuSub = Menu.Sub

const MenuContent = part(Menu.Content, 'dropdown-menu-content', 'ogad-menu')
export const DropdownMenuContent = forwardRef(function DropdownMenuContent(
  { sideOffset = 6, collisionPadding = 10, ...props },
  ref
) {
  return h(Menu.Portal, null, h(MenuContent, { sideOffset, collisionPadding, ...props, ref }))
})
DropdownMenuContent.propTypes = { sideOffset: PropTypes.number, collisionPadding: PropTypes.number }

export const DropdownMenuSubContent = part(
  Menu.SubContent,
  'dropdown-menu-sub-content',
  'ogad-menu'
)
export const DropdownMenuItem = part(Menu.Item, 'dropdown-menu-item', 'ogad-menu-item')

// A checkable item shows its own mark, so its state is visible and not only announced.
function checkable(Item, slot, mark) {
  const Checkable = forwardRef(function Checkable({ className, children, ...props }, ref) {
    return h(
      Item,
      { ...props, ref, 'data-slot': slot, className: cx('ogad-menu-item', className) },
      h(
        'span',
        { className: 'ogad-menu-mark', 'aria-hidden': true },
        h(Menu.ItemIndicator, null, mark)
      ),
      children
    )
  })
  Checkable.displayName = slot
  Checkable.propTypes = baseProps
  return Checkable
}
export const DropdownMenuCheckboxItem = checkable(
  Menu.CheckboxItem,
  'dropdown-menu-checkbox-item',
  '✓'
)
export const DropdownMenuRadioItem = checkable(Menu.RadioItem, 'dropdown-menu-radio-item', '•')
export const DropdownMenuSubTrigger = part(
  Menu.SubTrigger,
  'dropdown-menu-sub-trigger',
  'ogad-menu-item'
)
export const DropdownMenuLabel = part(Menu.Label, 'dropdown-menu-label', 'ogad-menu-label')
export const DropdownMenuSeparator = part(
  Menu.Separator,
  'dropdown-menu-separator',
  'ogad-menu-separator'
)
export const DropdownMenuShortcut = part('span', 'dropdown-menu-shortcut', 'ogad-menu-shortcut')
