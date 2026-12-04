import type { Dialog as Primitive } from 'radix-ui'
import type { ComponentProps, ReactElement } from 'react'
import type { Part } from '../../internal/part'
/** Registers a hook run while any dialog is on screen; it returns its release. */
export declare function registerDialogOcclusion(acquire: () => () => void): () => void
export declare const Dialog: typeof Primitive.Root
export declare const DialogTrigger: typeof Primitive.Trigger
export declare const DialogPortal: typeof Primitive.Portal
export declare const DialogClose: typeof Primitive.Close
export declare const DialogOverlay: typeof Primitive.Overlay
export declare function DialogContent(props: ComponentProps<typeof Primitive.Content>): ReactElement
export declare const DialogHeader: Part<'div'>
export declare const DialogFooter: Part<'div'>
export declare const DialogTitle: typeof Primitive.Title
export declare const DialogDescription: typeof Primitive.Description
