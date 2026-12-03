import { createElement as h } from 'react'
export function Waveform({ className = '', ...rest }) {
  return h('div', { 'data-slot': 'waveform', className, ...rest })
}
