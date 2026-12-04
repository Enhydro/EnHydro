import type { useRender } from '@base-ui/react/use-render'
import type { ComponentPropsWithRef, ReactElement } from 'react'
import type { Part } from '../../internal/part'
export type CardProps = ComponentPropsWithRef<'div'> & { render?: useRender.RenderProp }
export declare function Card(props: CardProps): ReactElement
export declare const CardHeader: Part<'div'>
export declare const CardTitle: Part<'h3'>
export declare const CardDescription: Part<'p'>
export declare const CardContent: Part<'div'>
export declare const CardFooter: Part<'div'>
