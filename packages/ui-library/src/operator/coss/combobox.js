import { Combobox as Base } from '@base-ui/react/combobox'
import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx, part } from '../../internal/part.js'

export const Combobox = Base.Root
export const ComboboxEmpty = part(Base.Empty, 'combobox-empty', 'ogad-combobox-empty')
export const ComboboxList = Base.List
export const ComboboxItem = part(Base.Item, 'combobox-item', 'ogad-menu-item')

export const ComboboxInput = forwardRef(function ComboboxInput(
  { className, triggerProps, size = 'default', ...props },
  ref
) {
  return h(
    'div',
    { className: cx('ogad-combobox', className), 'data-size': size },
    h(Base.Input, { ...props, ref, className: 'ogad-combobox-input' }),
    h(
      Base.Trigger,
      { ...triggerProps, className: 'ogad-combobox-trigger' },
      h('span', { 'aria-hidden': 'true' })
    )
  )
})
ComboboxInput.propTypes = {
  className: PropTypes.string,
  triggerProps: PropTypes.object,
  size: PropTypes.string
}

export const ComboboxPopup = forwardRef(function ComboboxPopup(
  { portalProps, className, children, ...props },
  ref
) {
  return h(
    Base.Portal,
    portalProps,
    h(
      Base.Positioner,
      { sideOffset: 6, className: 'ogad-popup-positioner' },
      h(
        Base.Popup,
        { ...props, ref, 'data-slot': 'combobox-popup', className: cx('ogad-popup', className) },
        children
      )
    )
  )
})
ComboboxPopup.propTypes = {
  portalProps: PropTypes.object,
  className: PropTypes.string,
  children: PropTypes.node
}
