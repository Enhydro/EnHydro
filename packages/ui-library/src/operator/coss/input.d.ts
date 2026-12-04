import type { ComponentPropsWithRef, ReactElement } from 'react'
export type InputProps = Omit<ComponentPropsWithRef<'input'>, 'size'> & {
  /** A named control height, or the native character width. */
  size?: 'sm' | 'default' | 'lg' | number
}
export declare function Input(props: InputProps): ReactElement
