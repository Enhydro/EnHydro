import type { ButtonHTMLAttributes, ForwardRefExoticComponent, RefAttributes } from 'react';
export declare function buttonVariants(opts?: Record<string, any>): string;
export declare const Button: ForwardRefExoticComponent<
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: string;
    size?: string;
    loading?: boolean;
    asChild?: boolean;
    className?: string;
    [key: string]: any;
  } & RefAttributes<HTMLButtonElement>
>;
