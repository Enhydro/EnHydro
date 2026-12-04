import type { Dialog } from 'radix-ui'
import type { ComponentProps, ReactElement, RefObject } from 'react'
export declare function useSheet(): { isOpen: boolean; setIsOpen: (open: boolean) => void }
export declare const Sheet: typeof Dialog.Root
export declare const SheetPortal: typeof Dialog.Portal
export declare function SheetContent(
  props: ComponentProps<typeof Dialog.Content> & {
    side?: 'left' | 'right'
    /** Where focus returns on close; otherwise it returns to the element that had it. */
    restoreFocusRef?: RefObject<HTMLElement | null>
    /** Acquired while the sheet is mounted; returns its release. */
    occlusion?: () => () => void
  }
): ReactElement
