import type { Combobox as Base } from '@base-ui/react/combobox'
import type { ComponentProps, ReactElement } from 'react'
export declare const Combobox: typeof Base.Root
export declare const ComboboxEmpty: typeof Base.Empty
export declare const ComboboxList: typeof Base.List
export declare const ComboboxItem: typeof Base.Item
export declare function ComboboxInput(
  props: Omit<ComponentProps<typeof Base.Input>, 'size'> & {
    size?: 'sm' | 'default' | 'lg'
    triggerProps?: ComponentProps<typeof Base.Trigger>
  }
): ReactElement
export declare function ComboboxPopup(
  props: ComponentProps<typeof Base.Popup> & { portalProps?: ComponentProps<typeof Base.Portal> }
): ReactElement
