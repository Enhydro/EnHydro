import type { Autocomplete } from '@base-ui/react/autocomplete'
import type { Dialog } from '@base-ui/react/dialog'
import type { ComponentProps, ReactElement } from 'react'
import type { Part } from '../../internal/part'
export declare const CommandDialog: typeof Dialog.Root
export declare const CommandDialogPrimitive: typeof Dialog
export declare function CommandDialogPopup(props: ComponentProps<typeof Dialog.Popup>): ReactElement
export declare const Command: typeof Autocomplete.Root
export declare const CommandInput: typeof Autocomplete.Input
export declare const CommandList: typeof Autocomplete.List
export declare const CommandPanel: Part<'div'>
export declare const CommandGroup: typeof Autocomplete.Group
export declare const CommandGroupLabel: typeof Autocomplete.GroupLabel
export declare const CommandCollection: typeof Autocomplete.Collection
export declare const CommandItem: typeof Autocomplete.Item
export declare const CommandEmpty: typeof Autocomplete.Empty
export declare const CommandFooter: Part<'div'>
