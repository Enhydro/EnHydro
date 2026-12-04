import PropTypes from 'prop-types'
import { Dialog } from 'radix-ui'
import { createContext, createElement as h, useContext, useMemo, useState } from 'react'
import { baseProps, cx, part } from '../../internal/part.js'

const ModalContext = createContext({ open: false, setOpen: () => {} })
export function useModal() {
  return useContext(ModalContext)
}

// A Radix dialog: Escape closes only the top layer, and focus returns to the trigger that opened it.
export function ModalProvider({ children }) {
  const [open, setOpen] = useState(false)
  const value = useMemo(() => ({ open, setOpen }), [open])
  return h(
    ModalContext.Provider,
    { value },
    h(Dialog.Root, { open, onOpenChange: setOpen }, children)
  )
}
ModalProvider.propTypes = { children: PropTypes.node }
export const Modal = ModalProvider
export const ModalTrigger = part(Dialog.Trigger, 'modal-trigger')

export function ModalBody({ children, className, ...props }) {
  return h(
    Dialog.Portal,
    null,
    h(Dialog.Overlay, { className: 'ogad-dialog-overlay' }),
    h(
      Dialog.Content,
      { 'aria-describedby': undefined, ...props, className: cx('ogad-dialog-content', className) },
      h(Dialog.Title, { className: 'ogad-sr-only' }, props['aria-label'] ?? 'Dialog'),
      children
    )
  )
}
ModalBody.propTypes = { ...baseProps, 'aria-label': PropTypes.string }
export const ModalContent = part('div', 'modal-content', 'ogad-modal-content')
export const ModalFooter = part('div', 'modal-footer', 'ogad-dialog-footer')
