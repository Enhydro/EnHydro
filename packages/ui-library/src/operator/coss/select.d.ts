import type { ComponentProps, ReactElement } from 'react';
export declare const Select: typeof import('@base-ui/react/select').Select.Root;
export declare const SelectValue: typeof import('@base-ui/react/select').Select.Value;
export declare function SelectTrigger(
  props: Omit<ComponentProps<'button'>, 'size'> & { size?: string | number; [key: string]: any }
): ReactElement;
export declare function SelectItem(
  props: ComponentProps<'div'> & { value: string; disabled?: boolean; [key: string]: any }
): ReactElement;
export declare function SelectPopup(
  props: ComponentProps<'div'> & { portalProps?: object; [key: string]: any }
): ReactElement;
