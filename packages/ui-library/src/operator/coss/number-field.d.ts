import type { NumberField as Base } from '@base-ui/react/number-field'
import type { ComponentProps, ReactElement } from 'react'
export declare function NumberField(
  props: ComponentProps<typeof Base.Root> & { size?: 'sm' | 'default' | 'lg' }
): ReactElement
export declare const NumberFieldGroup: typeof Base.Group
export declare const NumberFieldInput: typeof Base.Input
export declare const NumberFieldIncrement: typeof Base.Increment
export declare const NumberFieldDecrement: typeof Base.Decrement
