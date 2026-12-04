import { Autocomplete } from '@base-ui/react/autocomplete'
import { Dialog } from '@base-ui/react/dialog'
import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { baseProps, cx, part } from '../../internal/part.js'

export const CommandDialog = Dialog.Root
export const CommandDialogPrimitive = Dialog

export const CommandDialogPopup = forwardRef(function CommandDialogPopup(
  { className, children, ...props },
  ref
) {
  return h(
    Dialog.Portal,
    null,
    h(Dialog.Backdrop, { className: 'ogad-dialog-overlay' }),
    h(
      Dialog.Popup,
      {
        'aria-label': 'Command palette',
        ...props,
        ref,
        'data-slot': 'command-dialog-popup',
        className: cx('ogad-command-popup', className)
      },
      children
    )
  )
})
CommandDialogPopup.propTypes = baseProps

/** An always-open, inline autocomplete: the list lives in the surrounding surface. */
export function Command({ children, ...props }) {
  return h(Autocomplete.Root, { inline: true, open: true, ...props }, children)
}
Command.propTypes = { children: PropTypes.node }

export const CommandInput = part(Autocomplete.Input, 'command-input', 'ogad-command-input')
export const CommandList = part(Autocomplete.List, 'command-list', 'ogad-command-list')
export const CommandPanel = part('div', 'command-panel', 'ogad-command-panel')
export const CommandGroup = part(Autocomplete.Group, 'command-group', 'ogad-command-group')
export const CommandGroupLabel = part(
  Autocomplete.GroupLabel,
  'command-group-label',
  'ogad-menu-label'
)
export const CommandCollection = Autocomplete.Collection
export const CommandItem = part(Autocomplete.Item, 'command-item', 'ogad-menu-item')
export const CommandEmpty = part(Autocomplete.Empty, 'command-empty', 'ogad-command-empty')
export const CommandFooter = part('div', 'command-footer', 'ogad-command-footer')
