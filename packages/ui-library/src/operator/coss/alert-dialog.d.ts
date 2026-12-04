import type { AlertDialog as Base } from '@base-ui/react/alert-dialog'
import type { ComponentProps, ReactElement } from 'react'
export declare const AlertDialog: typeof Base.Root
export declare const AlertDialogClose: typeof Base.Close
export declare const AlertDialogDescription: typeof Base.Description
export declare const AlertDialogTitle: typeof Base.Title
export declare function AlertDialogPopup(props: ComponentProps<typeof Base.Popup>): ReactElement
export declare function AlertDialogHeader(props: ComponentProps<'div'>): ReactElement
export declare function AlertDialogFooter(props: ComponentProps<'div'>): ReactElement
