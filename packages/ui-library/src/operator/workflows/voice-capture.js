import { createElement as h } from 'react'
export function VoiceCapture({ phase = 'idle', children, className = '', ...rest }) {
  return h('div', { 'data-slot': 'voice-capture', 'data-phase': phase, className, ...rest }, children)
}
