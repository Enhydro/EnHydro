import PropTypes from 'prop-types'
import { Dialog } from 'radix-ui'
import {
  createContext,
  createElement as h,
  forwardRef,
  useContext,
  useEffect,
  useMemo,
  useRef
} from 'react'
import { cx } from '../../../../internal/part.js'

const SheetContext = createContext({ isOpen: false, setIsOpen: () => {} })
export function useSheet() {
  return useContext(SheetContext)
}

export function Sheet({ open, onOpenChange, children, ...props }) {
  const value = useMemo(
    () => ({ isOpen: Boolean(open), setIsOpen: (next) => onOpenChange?.(next) }),
    [open, onOpenChange]
  )
  return h(
    SheetContext.Provider,
    { value },
    h(Dialog.Root, { ...props, open, onOpenChange }, children)
  )
}
Sheet.propTypes = { open: PropTypes.bool, onOpenChange: PropTypes.func, children: PropTypes.node }

export const SheetPortal = Dialog.Portal

export const SheetContent = forwardRef(function SheetContent(
  { side = 'right', restoreFocusRef, occlusion, onCloseAutoFocus, className, ...props },
  ref
) {
  const opener = useRef(null)
  useEffect(() => {
    opener.current = document.activeElement
    return occlusion?.()
  }, [occlusion])

  return h(Dialog.Content, {
    'aria-describedby': undefined,
    ...props,
    ref,
    'data-slot': 'sheet-content',
    'data-side': side,
    className: cx('ogad-sheet-content', className),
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
})
SheetContent.propTypes = {
  side: PropTypes.oneOf(['left', 'right']),
  restoreFocusRef: PropTypes.shape({ current: PropTypes.object }),
  occlusion: PropTypes.func,
  onCloseAutoFocus: PropTypes.func,
  className: PropTypes.string
}
