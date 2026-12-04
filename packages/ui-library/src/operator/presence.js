import PropTypes from 'prop-types'
import { createElement as h, Fragment, useEffect, useRef } from 'react'
import { baseProps, cx } from '../internal/part.js'
import { useReducedMotion } from '../internal/motion.js'

/** Glides between heights as its content changes. It clips only while gliding. */
export function AutoHeight({ children, className, ...props }) {
  const node = useRef(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const element = node.current
    if (reduced || !element || !globalThis.ResizeObserver || !element.animate) return undefined
    let height = element.offsetHeight
    let running
    const observer = new ResizeObserver(() => {
      if (running?.playState === 'running') return
      const next = element.offsetHeight
      if (next === height) return
      running = element.animate(
        [
          { height: `${height}px`, overflow: 'clip' },
          { height: `${next}px`, overflow: 'clip' }
        ],
        { duration: 180, easing: 'ease-out' }
      )
      height = next
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [reduced])
  return h('div', { ...props, ref: node, className: className || undefined }, children)
}
AutoHeight.propTypes = baseProps

/** Marks every occurrence of the query, ignoring case. */
export function Highlight({ children, text, query, className, ...props }) {
  const label = text ?? children
  let content = label
  const needle = query?.toLowerCase()
  if (typeof label === 'string' && needle) {
    const haystack = label.toLowerCase()
    const parts = []
    let from = 0
    for (let at = haystack.indexOf(needle); at >= 0; at = haystack.indexOf(needle, from)) {
      parts.push(
        label.slice(from, at),
        h('strong', { key: at, className: 'ogad-match' }, label.slice(at, at + needle.length))
      )
      from = at + needle.length
    }
    parts.push(label.slice(from))
    content = h(Fragment, null, ...parts)
  }
  return h('span', { ...props, className: className || undefined }, content)
}
Highlight.propTypes = { text: PropTypes.string, query: PropTypes.string, ...baseProps }

/** A status line whose changes are announced politely. `travel` runs a light across it. */
export function LiveStatus({ as = 'span', label, travel, children, className, ...props }) {
  return h(
    as,
    {
      role: 'status',
      ...props,
      'data-travel': travel,
      className: cx('ogad-live-status', className)
    },
    label ?? children
  )
}
LiveStatus.propTypes = {
  as: PropTypes.elementType,
  label: PropTypes.node,
  travel: PropTypes.oneOf(['across']),
  ...baseProps
}

/** A settings row. A `toggle` leads the row; `control` or children sit at its end. */
export function SettingRow({
  icon,
  label,
  title,
  description,
  control,
  toggle,
  children,
  className,
  ...props
}) {
  const name = label ?? title
  return h(
    'div',
    { ...props, 'data-slot': 'setting-row', className: cx('ogad-setting-row', className) },
    toggle ? h('div', { className: 'ogad-setting-toggle' }, toggle) : null,
    icon ? h('span', { 'aria-hidden': true, className: 'ogad-setting-icon' }, icon) : null,
    h(
      'div',
      { className: 'ogad-grow' },
      name ? h('span', { className: 'ogad-setting-title' }, name) : null,
      description ? h('div', { className: 'ogad-list-description' }, description) : null
    ),
    control,
    children
  )
}
SettingRow.propTypes = {
  icon: PropTypes.node,
  label: PropTypes.node,
  title: PropTypes.node,
  description: PropTypes.node,
  control: PropTypes.node,
  toggle: PropTypes.node,
  ...baseProps
}

export function StatePill({ label, children, tone = 'off', className, ...props }) {
  return h(
    'span',
    {
      ...props,
      'data-slot': 'state-pill',
      'data-tone': tone,
      className: cx('ogad-state-pill', className)
    },
    label ?? children
  )
}
StatePill.propTypes = {
  label: PropTypes.node,
  tone: PropTypes.oneOf(['on', 'busy', 'warn', 'off']),
  ...baseProps
}
