import type { FC } from 'react';
export type VoiceCapturePhase = 'idle' | 'listening' | 'recording' | 'transcribing' | 'speaking' | 'error' | (string & {});
export declare const VoiceCapture: FC<Record<string, any>>;
