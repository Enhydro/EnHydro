import type { Popover as Base } from '@base-ui/react/popover'
import type { ComponentProps, ReactElement } from 'react'
export declare const Popover: typeof Base.Root
export declare const PopoverTrigger: typeof Base.Trigger
type Placement = Pick<ComponentProps<typeof Base.Positioner>, 'align' | 'side' | 'sideOffset'>
export declare function PopoverContent(
  props: ComponentProps<typeof Base.Popup> & Placement
): ReactElement
