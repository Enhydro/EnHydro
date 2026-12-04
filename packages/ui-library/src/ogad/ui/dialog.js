import { Dialog as Primitive } from 'radix-ui'
import { createElement as h, forwardRef, useCallback, useRef } from 'react'
import { baseProps, cx, part } from '../../internal/part.js'

let acquireOcclusion
export function registerDialogOcclusion(callback) {
  acquireOcclusion = callback
  return () => {
    if (acquireOcclusion === callback) acquireOcclusion = undefined
  }
}

export const Dialog = Primitive.Root
export const DialogTrigger = Primitive.Trigger
export const DialogPortal = Primitive.Portal
export const DialogClose = Primitive.Close
export const DialogOverlay = part(Primitive.Overlay, 'dialog-overlay', 'ogad-dialog-overlay')
export const DialogHeader = part('div', 'dialog-header', 'ogad-dialog-header')
export const DialogFooter = part('div', 'dialog-footer', 'ogad-dialog-footer')
export const DialogTitle = part(Primitive.Title, 'dialog-title', 'ogad-dialog-title')
export const DialogDescription = part(
  Primitive.Description,
  'dialog-description',
  'ogad-dialog-description'
)

export const DialogContent = forwardRef(function DialogContent({ className, ...props }, ref) {
  const cleanup = useRef(undefined)
  const attach = useCallback(
    (node) => {
      cleanup.current?.()
      cleanup.current = node ? acquireOcclusion?.() : undefined
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
    [ref]
  )
  return h(
    DialogPortal,
    null,
    h(DialogOverlay),
    h(Primitive.Content, {
      ...props,
      ref: attach,
      'data-slot': 'dialog-content',
      className: cx('ogad-dialog-content', className)
    })
  )
})
DialogContent.propTypes = baseProps
