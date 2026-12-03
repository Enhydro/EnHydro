import { createElement as h } from 'react'
import { Combobox as Base } from '@base-ui/react/combobox'

export const Combobox = Base.Root
export const ComboboxEmpty = Base.Empty
export const ComboboxList = Base.List

export function ComboboxInput({ className, triggerProps, size, ...props }) {
  return h('div', { className: ['ogad-combobox', className].filter(Boolean).join(' '), 'data-size': size },
    h(Base.Input, { ...props, className: 'ogad-combobox-input' }),
    h(Base.Trigger, { ...triggerProps, className: 'ogad-combobox-trigger' },
      h('span', { 'aria-hidden': 'true' })
    )
  )
}

export function ComboboxItem({ className, children, ...props }) {
  return h(Base.Item, {
    ...props,
    className: ['ogad-menu-item', className].filter(Boolean).join(' ')
  }, children)
}

export function ComboboxPopup({ portalProps, className, children, ...props }) {
  return h(Base.Portal, portalProps,
    h(Base.Positioner, { sideOffset: 6, className: 'ogad-popup-positioner' },
      h(Base.Popup, {
        ...props,
        'data-slot': 'combobox-popup',
        className: ['ogad-popup', className].filter(Boolean).join(' ')
      }, children)
    )
  )
}
