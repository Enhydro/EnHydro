import type { FC } from 'react';
export type QueuedMessage = { id: string; text: string; [key: string]: any };
export type QueueEdit = Record<string, any>;
export type MessageQueueLabels = Record<string, any>;
export declare const MessageQueue: FC<Record<string, any>>;
