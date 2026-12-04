import type { ComponentPropsWithRef, ElementType, ReactElement } from 'react'
export type Part<T extends ElementType> = (props: ComponentPropsWithRef<T>) => ReactElement
