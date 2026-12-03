import type { InputHTMLAttributes, ForwardRefExoticComponent, RefAttributes } from 'react';
export declare const Input: ForwardRefExoticComponent<
  Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
    size?: 'sm' | 'md' | 'lg' | number | (string & {});
  } & RefAttributes<HTMLInputElement>
>;
