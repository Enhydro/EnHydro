import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
export type VoiceCapturePhase =
  | 'idle'
  | 'opening'
  | 'listening'
  | 'recording'
  | 'transcribing'
  | 'speaking'
  | 'suspended'
  | 'no-speech'
  | 'error'
export declare function VoiceCapture<M extends string>(
  props: Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
    phase?: VoiceCapturePhase
    message?: ReactNode
    interimTranscript?: ReactNode
    elapsedMs?: number
    subscribeAmplitudes?: (listener: (amplitudes: ArrayLike<number>) => void) => () => void
    mode?: M
    onModeChange?: (mode: M) => void
    modeLabels?: Record<M, string>
    /** Accepted for the caller's wording; the record control itself is `primaryControl`. */
    labels?: Record<string, string>
    primaryControl?: ReactNode
    children?: ReactNode
  }
): ReactElement
