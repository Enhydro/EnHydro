import type { useRender } from '@base-ui/react/use-render'
import type { ComponentPropsWithRef, ReactElement } from 'react'
export type BadgeProps = ComponentPropsWithRef<'span'> & {
  variant?: 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'destructive' | 'error'
  size?: 'default' | 'sm' | 'lg'
  render?: useRender.RenderProp
}
export declare function Badge(props: BadgeProps): ReactElement
