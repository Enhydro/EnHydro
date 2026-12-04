import { AlertDialog as Base } from '@base-ui/react/alert-dialog'
import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx, part } from '../../internal/part.js'

export const AlertDialog = Base.Root
export const AlertDialogClose = Base.Close
export const AlertDialogDescription = part(
  Base.Description,
  'alert-dialog-description',
  'ogad-dialog-description'
)
export const AlertDialogTitle = part(Base.Title, 'alert-dialog-title', 'ogad-dialog-title')
export const AlertDialogHeader = part('div', 'alert-dialog-header', 'ogad-dialog-header')
export const AlertDialogFooter = part('div', 'alert-dialog-footer', 'ogad-dialog-footer')

export const AlertDialogPopup = forwardRef(function AlertDialogPopup(
  { className, children, ...props },
  ref
) {
  return h(
    Base.Portal,
    null,
    h(Base.Backdrop, { 'data-slot': 'alert-dialog-backdrop', className: 'ogad-dialog-overlay' }),
    h(
      Base.Popup,
      {
        ...props,
        ref,
        'data-slot': 'alert-dialog-popup',
        className: cx('ogad-dialog-content', className)
      },
      children
    )
  )
})
AlertDialogPopup.propTypes = { className: PropTypes.string, children: PropTypes.node }
