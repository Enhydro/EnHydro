import { createElement as h } from 'react'
export function Transcription({ children, segments, className = '', ...rest }) {
  if (typeof children === 'function' && Array.isArray(segments)) {
    return h('div', { className, ...rest }, segments.map((seg, i) => children(seg, i)))
  }
  return h('div', { className, ...rest }, children)
}
export function TranscriptionSegment({ segment, children, className = '', ...rest }) {
  return h('span', { className, ...rest }, children ?? segment?.text ?? '')
}
