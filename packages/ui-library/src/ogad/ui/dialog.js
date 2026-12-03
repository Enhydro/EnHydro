import { createElement as h, useCallback, useRef } from 'react'
import { Dialog as Primitive } from 'radix-ui'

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

function styled(Component, baseClass) {
  return function Part({ className, ...props }) {
    return h(Component, { ...props, className: [baseClass, className].filter(Boolean).join(' ') })
  }
}

export const DialogOverlay = styled(Primitive.Overlay, 'ogad-dialog-overlay')
export const DialogHeader = styled('div', 'ogad-dialog-header')
export const DialogFooter = styled('div', 'ogad-dialog-footer')
export const DialogTitle = styled(Primitive.Title, 'ogad-dialog-title')
export const DialogDescription = styled(Primitive.Description, 'ogad-dialog-description')

export function DialogContent({ className, ...props }) {
  const cleanup = useRef(undefined)
  const attach = useCallback((node) => {
    cleanup.current?.()
    cleanup.current = node ? acquireOcclusion?.() : undefined
  }, [])
  return h(DialogPortal, null,
    h(DialogOverlay),
    h(Primitive.Content, {
      ...props,
      ref: attach,
      'data-slot': 'dialog-content',
      className: ['ogad-dialog-content', className].filter(Boolean).join(' ')
    })
  )
}
