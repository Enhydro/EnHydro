import type { Select as Base } from '@base-ui/react/select'
import type { ComponentProps, ReactElement } from 'react'
export declare const Select: typeof Base.Root
export declare const SelectValue: typeof Base.Value
export declare function SelectTrigger(
  props: ComponentProps<typeof Base.Trigger> & { size?: 'sm' | 'default' | 'lg' }
): ReactElement
export declare function SelectItem(props: ComponentProps<typeof Base.Item>): ReactElement
export declare function SelectPopup(
  props: ComponentProps<typeof Base.Popup> & {
    portalProps?: ComponentProps<typeof Base.Portal>
    alignItemWithTrigger?: boolean
  }
): ReactElement
