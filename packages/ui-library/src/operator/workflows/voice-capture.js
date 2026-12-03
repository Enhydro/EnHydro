import { createElement as h } from 'react'
export function VoiceCapture({
  phase = 'idle',
  message,
  interimTranscript,
  elapsedMs: _elapsedMs,
  subscribeAmplitudes: _subscribeAmplitudes,
  mode,
  children,
  className = '',
  ...rest
}) {
  return h(
    'div',
    { 'data-slot': 'voice-capture', 'data-phase': phase, 'data-mode': mode, className, ...rest },
    message ? h('p', { 'data-slot': 'voice-capture-message' }, message) : null,
    interimTranscript
      ? h('p', { 'aria-label': 'Interim transcript' }, interimTranscript)
      : null,
    children
  )
}
