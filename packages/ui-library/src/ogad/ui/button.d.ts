import type { ReactElement } from 'react'
import type {
  ButtonProps as BaseProps,
  ButtonSize,
  ButtonVariant
} from '../../operator/coss/button'
export type ButtonProps = BaseProps & { asChild?: boolean }
export declare function buttonVariants(options?: {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
}): string
export declare function Button(props: ButtonProps): ReactElement
