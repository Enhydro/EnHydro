import type { FC, ReactElement } from 'react';
export declare function Combobox<T = any>(props: Record<string, any> & { items?: readonly T[]; value?: T | null; onValueChange?: (value: T | null) => void; itemToStringLabel?: (item: T) => string; isItemEqualToValue?: (a: T, b: T) => boolean }): ReactElement;
export declare const ComboboxInput: FC<Record<string, any>>;
export declare const ComboboxEmpty: FC<Record<string, any>>;
export declare const ComboboxItem: FC<Record<string, any>>;
export declare const ComboboxList: FC<Record<string, any>>;
export declare const ComboboxPopup: FC<Record<string, any>>;
