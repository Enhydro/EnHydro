import PropTypes from 'prop-types'
import { createElement as h, useState } from 'react'
import CopyButton from '../ogad/ui/CopyButton.js'
import { cx } from '../internal/part.js'

export default function AiArtifact({
  title = 'Artifact',
  preview = null,
  code = '',
  copyText,
  children,
  className,
  ...props
}) {
  const [tab, setTab] = useState('preview')
  const hasPreview = Boolean(preview ?? children)
  const showCode = Boolean(code) && (tab === 'code' || !hasPreview)
  const toggle = (id, label, active) =>
    h(
      'button',
      { type: 'button', className: 'ogad-chip', 'aria-pressed': active, onClick: () => setTab(id) },
      label
    )
  return h(
    'div',
    { ...props, 'data-slot': 'ai-artifact', className: cx('ogad-artifact', className) },
    h(
      'div',
      { className: 'ogad-artifact-header' },
      h('span', { className: 'ogad-artifact-title' }, title),
      h(
        'div',
        { className: 'ogad-row', role: 'group', 'aria-label': 'Artifact view' },
        hasPreview ? toggle('preview', 'Preview', !showCode) : null,
        code ? toggle('code', 'Code', showCode) : null,
        copyText ? h(CopyButton, { text: copyText, className: 'ogad-chip' }) : null
      )
    ),
    h(
      'div',
      { className: 'ogad-artifact-body' },
      showCode ? h('pre', { className: 'ogad-code', tabIndex: 0 }, code) : (preview ?? children)
    )
  )
}
AiArtifact.propTypes = {
  title: PropTypes.node,
  preview: PropTypes.node,
  code: PropTypes.string,
  copyText: PropTypes.string,
  children: PropTypes.node,
  className: PropTypes.string
}
