import type { ComponentProps, ReactElement } from 'react';
export declare function Table(
  props: ComponentProps<'table'> & { variant?: string; render?: ReactElement; [key: string]: any }
): ReactElement;
export declare function TableHeader(props: ComponentProps<'thead'> & { [key: string]: any }): ReactElement;
export declare function TableBody(props: ComponentProps<'tbody'> & { [key: string]: any }): ReactElement;
export declare function TableRow(props: ComponentProps<'tr'> & { [key: string]: any }): ReactElement;
export declare function TableHead(props: ComponentProps<'th'> & { [key: string]: any }): ReactElement;
export declare function TableCell(props: ComponentProps<'td'> & { [key: string]: any }): ReactElement;
