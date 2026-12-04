import type { AlertDialog as Base } from 'radix-ui'
import type { ComponentProps, ReactElement } from 'react'
import type { Part } from '../../internal/part'
export declare const AlertDialog: typeof Base.Root
export declare function AlertDialogPopup(props: ComponentProps<typeof Base.Content>): ReactElement
export declare const AlertDialogHeader: Part<'div'>
export declare const AlertDialogFooter: Part<'div'>
export declare const AlertDialogTitle: typeof Base.Title
export declare const AlertDialogDescription: typeof Base.Description
export declare function AlertDialogClose(
  props: ComponentProps<typeof Base.Cancel> & { render?: ReactElement }
): ReactElement
