import { createContext, createElement as h, useContext, useEffect, useRef } from 'react'
import { Dialog } from 'radix-ui'

const SheetContext = createContext({ isOpen: false, setIsOpen: () => {} })
export function useSheet() {
  return useContext(SheetContext)
}

export function Sheet({ open, onOpenChange, children, ...props }) {
  return h(SheetContext.Provider, { value: { isOpen: Boolean(open), setIsOpen: onOpenChange } },
    h(Dialog.Root, { ...props, open, onOpenChange }, children)
  )
}

export const SheetPortal = Dialog.Portal

export function SheetContent({
  side = 'right', restoreFocusRef, occlusion, onCloseAutoFocus,
  className, ...props
}) {
  const opener = useRef(null)
  useEffect(() => {
    opener.current = document.activeElement
    return occlusion?.()
  }, [occlusion])

  return h(Dialog.Content, {
    'aria-describedby': undefined,
    ...props,
    'data-slot': 'sheet-content',
    'data-side': side,
    className: ['ogad-sheet-content', className].filter(Boolean).join(' '),
    onCloseAutoFocus: (event) => {
      onCloseAutoFocus?.(event)
      if (event.defaultPrevented) return
      const target = restoreFocusRef?.current ?? opener.current
      if (target?.isConnected && typeof target.focus === 'function') {
        event.preventDefault()
        target.focus()
      }
    }
  })
}
