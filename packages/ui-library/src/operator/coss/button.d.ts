import type { ButtonHTMLAttributes, ForwardRefExoticComponent, RefAttributes } from 'react';
export declare const Button: ForwardRefExoticComponent<
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: string;
    size?: string;
    loading?: boolean;
    className?: string;
    [key: string]: any;
  } & RefAttributes<HTMLButtonElement>
>;
