import { createElement as h, useState } from 'react'

export default function AiArtifact({ title = 'Artifact', preview = null, code = '', copyText, children, className = '', ...rest }) {
  const [tab, setTab] = useState('preview')
  return h(
    'div',
    { 'data-slot': 'ai-artifact', className, ...rest },
    h(
      'div',
      { className: 'flex items-center justify-between border-b border-border/60 px-3 py-2 text-xs' },
      h('span', { className: 'font-medium' }, title),
      h(
        'div',
        { className: 'flex items-center gap-1' },
        preview ? h('button', { type: 'button', 'aria-pressed': tab === 'preview', onClick: () => setTab('preview') }, 'Preview') : null,
        code ? h('button', { type: 'button', 'aria-pressed': tab === 'code', onClick: () => setTab('code') }, 'Code') : null,
        copyText ? h('button', { type: 'button', onClick: () => void navigator.clipboard?.writeText(copyText) }, 'Copy') : null
      )
    ),
    h(
      'div',
      { className: 'min-h-0 flex-1' },
      tab === 'code' && code ? h('pre', { className: 'p-3 text-xs overflow-auto' }, code) : (preview ?? children)
    )
  )
}
