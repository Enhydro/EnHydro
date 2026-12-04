import { Menu as Base } from '@base-ui/react/menu'
import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx } from '../../internal/part.js'

export const Menu = Base.Root
export const MenuTrigger = Base.Trigger

export const MenuItem = forwardRef(function MenuItem(
  { variant = 'default', className, ...props },
  ref
) {
  return h(Base.Item, {
    ...props,
    ref,
    'data-slot': 'menu-item',
    'data-variant': variant,
    className: cx('ogad-menu-item', className)
  })
})
MenuItem.propTypes = { variant: PropTypes.string, className: PropTypes.string }

export const MenuPopup = forwardRef(function MenuPopup(
  { align = 'start', side = 'bottom', sideOffset = 6, className, children, ...props },
  ref
) {
  return h(
    Base.Portal,
    null,
    h(
      Base.Positioner,
      { align, side, sideOffset, className: 'ogad-popup-positioner' },
      h(
        Base.Popup,
        { ...props, ref, 'data-slot': 'menu-popup', className: cx('ogad-popup', className) },
        children
      )
    )
  )
})
MenuPopup.propTypes = {
  align: PropTypes.oneOf(['start', 'center', 'end']),
  side: PropTypes.string,
  sideOffset: PropTypes.number,
  className: PropTypes.string,
  children: PropTypes.node
}
