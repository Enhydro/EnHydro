import type { FC, ReactNode } from 'react';
export type ToolTraceEntry =
  | {
      id: string;
      kind: 'tool';
      name?: string;
      label?: string;
      state: 'running' | 'success' | 'error' | 'stopped' | 'pending';
      [key: string]: any;
    }
  | {
      id: string;
      kind: 'thinking';
      text?: ReactNode | null;
      render?: ReactNode;
      streaming?: boolean;
      [key: string]: any;
    };
export interface ToolTimelineProps {
  state: 'working' | 'done' | 'stopped' | 'failed' | 'needs-attention';
  entries?: ToolTraceEntry[];
  items?: ToolTraceEntry[];
  [key: string]: any;
}
export declare const ToolTimeline: FC<ToolTimelineProps>;
