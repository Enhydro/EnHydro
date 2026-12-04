import type { ComponentPropsWithRef, ReactElement } from 'react'
export type ButtonVariant = 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'link'
export type ButtonSize = 'default' | 'xs' | 'sm' | 'lg' | 'icon' | 'icon-xs' | 'icon-sm'
export type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Disables the button, marks it busy and shows a spinner. */
  loading?: boolean
}
export declare function Button(props: ButtonProps): ReactElement
