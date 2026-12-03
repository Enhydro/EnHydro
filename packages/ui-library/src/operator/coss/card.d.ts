import type { HTMLAttributes, ReactElement } from 'react';
export declare function Card(
  props: HTMLAttributes<HTMLDivElement> & { variant?: string; render?: ReactElement; [key: string]: any }
): ReactElement;
export declare function CardHeader(props: HTMLAttributes<HTMLDivElement> & { [key: string]: any }): ReactElement;
export declare function CardTitle(props: HTMLAttributes<HTMLHeadingElement> & { [key: string]: any }): ReactElement;
export declare function CardDescription(props: HTMLAttributes<HTMLParagraphElement> & { [key: string]: any }): ReactElement;
export declare function CardContent(props: HTMLAttributes<HTMLDivElement> & { [key: string]: any }): ReactElement;
export declare function CardFooter(props: HTMLAttributes<HTMLDivElement> & { [key: string]: any }): ReactElement;
