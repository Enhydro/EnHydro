import { createElement as h } from 'react'
export default function AiContextMeter({ used = 0, max = 100, className = '', ...rest }) {
  const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0
  return h('span', { 'data-slot': 'ai-context-meter', className, ...rest }, `${pct}%`)
}
