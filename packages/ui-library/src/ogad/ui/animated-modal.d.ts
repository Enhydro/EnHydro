import type { Dialog } from 'radix-ui'
import type { ComponentProps, ReactElement, ReactNode } from 'react'
import type { Part } from '../../internal/part'
export declare function useModal(): { open: boolean; setOpen: (open: boolean) => void }
export declare function ModalProvider(props: { children?: ReactNode }): ReactElement
export declare const Modal: typeof ModalProvider
export declare const ModalTrigger: typeof Dialog.Trigger
export declare function ModalBody(props: ComponentProps<typeof Dialog.Content>): ReactElement
export declare const ModalContent: Part<'div'>
export declare const ModalFooter: Part<'div'>
