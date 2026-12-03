import type { ComponentProps, ForwardRefExoticComponent, ReactElement, RefAttributes } from 'react';
export declare function InputGroup(props: ComponentProps<'div'> & { [key: string]: any }): ReactElement;
export declare function InputGroupAddon(props: ComponentProps<'span'> & { align?: 'inline-start' | 'inline-end' | string; [key: string]: any }): ReactElement;
export declare const InputGroupInput: ForwardRefExoticComponent<
  Omit<ComponentProps<'input'>, 'size'> & { size?: 'sm' | 'md' | 'lg' | number | (string & {}); [key: string]: any } & RefAttributes<HTMLInputElement>
>;
