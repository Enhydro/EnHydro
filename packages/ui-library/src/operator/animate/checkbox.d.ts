import type { ComponentPropsWithRef, ReactElement } from 'react'
export declare function Checkbox(
  props: Omit<ComponentPropsWithRef<'input'>, 'checked' | 'type'> & {
    checked?: boolean | 'indeterminate'
    onCheckedChange?: (checked: boolean) => void
  }
): ReactElement
