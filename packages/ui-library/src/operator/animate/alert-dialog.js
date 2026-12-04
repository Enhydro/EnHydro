import PropTypes from 'prop-types'
import { AlertDialog as Base } from 'radix-ui'
import { cloneElement, createElement as h, forwardRef } from 'react'
import { baseProps, cx, part } from '../../internal/part.js'

export const AlertDialog = Base.Root

export const AlertDialogPopup = forwardRef(function AlertDialogPopup(
  { className, children, ...props },
  ref
) {
  // An explicit name replaces the title as the dialog's label.
  const naming = props['aria-label'] ? { 'aria-labelledby': undefined } : {}
  return h(
    Base.Portal,
    null,
    h(Base.Overlay, { className: 'ogad-dialog-overlay' }),
    h(
      Base.Content,
      {
        ...naming,
        ...props,
        ref,
        'data-slot': 'alert-dialog',
        className: cx('ogad-dialog-content', className)
      },
      children
    )
  )
})
AlertDialogPopup.propTypes = { ...baseProps, 'aria-label': PropTypes.string }
export const AlertDialogHeader = part('div', 'alert-dialog-header', 'ogad-dialog-header')
export const AlertDialogFooter = part('div', 'alert-dialog-footer', 'ogad-dialog-footer')
export const AlertDialogTitle = part(Base.Title, 'alert-dialog-title', 'ogad-dialog-title')
export const AlertDialogDescription = part(
  Base.Description,
  'alert-dialog-description',
  'ogad-dialog-description'
)

export const AlertDialogClose = forwardRef(function AlertDialogClose(
  { render, children, ...props },
  ref
) {
  if (!render) return h(Base.Cancel, { ...props, ref }, children)
  return h(Base.Cancel, { ...props, ref, asChild: true }, cloneElement(render, undefined, children))
})
AlertDialogClose.propTypes = { render: PropTypes.element, children: PropTypes.node }
