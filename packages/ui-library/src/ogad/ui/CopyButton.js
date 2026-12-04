import PropTypes from 'prop-types'
import { createElement as h, useEffect, useRef, useState } from 'react'
import { cx } from '../../internal/part.js'

const FEEDBACK_MS = 1600
const WORDS = { idle: 'Copy', copied: 'Copied', failed: 'Copy failed' }

/** Copies text and says what happened, both on the button and to assistive technology. */
export function CopyButton({ text, value, label, onCopy, onClick, children, className, ...props }) {
  const [state, setState] = useState('idle')
  const timer = useRef(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const settle = (next) => {
    setState(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState('idle'), FEEDBACK_MS)
  }
  const copy = async (event) => {
    onClick?.(event)
    if (event.defaultPrevented) return
    const content = text ?? value ?? ''
    try {
      await navigator.clipboard.writeText(content)
    } catch {
      settle('failed')
      return
    }
    settle('copied')
    onCopy?.(content)
  }
  return h(
    'button',
    {
      type: 'button',
      'aria-label': label,
      title: label,
      ...props,
      'data-state': state,
      className: cx('ogad-button ogad-copy', className),
      onClick: copy
    },
    children ?? WORDS[state],
    h('span', { role: 'status', className: 'ogad-sr-only' }, state === 'idle' ? '' : WORDS[state])
  )
}
CopyButton.propTypes = {
  text: PropTypes.string,
  value: PropTypes.string,
  label: PropTypes.string,
  onCopy: PropTypes.func,
  onClick: PropTypes.func,
  children: PropTypes.node,
  className: PropTypes.string
}
export default CopyButton
