import { motion } from 'motion/react'
import PropTypes from 'prop-types'
import { createElement as h, useEffect, useRef } from 'react'
import { baseProps, cx } from '../internal/part.js'
import { useReducedMotion } from '../internal/motion.js'

export function PageHeader({ title, description, eyebrow, actions, className, ...props }) {
  return h(
    'header',
    { ...props, 'data-slot': 'page-header', className: cx('ogad-page-header', className) },
    h(
      'div',
      { className: 'ogad-grow' },
      eyebrow ? h('div', { className: 'ogad-eyebrow' }, eyebrow) : null,
      h('h1', { className: 'ogad-page-title' }, title),
      description ? h('p', { className: 'ogad-page-description' }, description) : null
    ),
    actions ? h('div', { className: 'ogad-row' }, actions) : null
  )
}
PageHeader.propTypes = {
  title: PropTypes.node,
  description: PropTypes.node,
  eyebrow: PropTypes.node,
  actions: PropTypes.node,
  className: PropTypes.string
}

export function Section({
  title,
  label,
  description,
  eyebrow,
  actions,
  children,
  className,
  ...props
}) {
  const heading = title ?? label
  const head =
    heading || description || eyebrow || actions
      ? h(
          'div',
          { className: 'ogad-section-head' },
          h(
            'div',
            { className: 'ogad-grow' },
            eyebrow ? h('div', { className: 'ogad-eyebrow' }, eyebrow) : null,
            heading ? h('h2', { className: 'ogad-section-title' }, heading) : null,
            description ? h('p', { className: 'ogad-section-description' }, description) : null
          ),
          actions ? h('div', { className: 'ogad-row' }, actions) : null
        )
      : null
  return h(
    'section',
    { ...props, 'data-slot': 'section', className: cx('ogad-section', className) },
    head,
    children
  )
}
Section.propTypes = {
  title: PropTypes.node,
  label: PropTypes.node,
  description: PropTypes.node,
  eyebrow: PropTypes.node,
  actions: PropTypes.node,
  ...baseProps
}

/** Fades the content in when the screen changes, without remounting it. */
export function ScreenTransition({ screenKey, className, ...props }) {
  const node = useRef(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    node.current?.animate?.(
      [
        { opacity: 0, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' }
      ],
      { duration: 220, easing: 'ease-out' }
    )
  }, [screenKey, reduced])
  return h('div', {
    ...props,
    ref: node,
    'data-slot': 'screen-transition',
    className: className || undefined
  })
}
ScreenTransition.propTypes = { screenKey: PropTypes.string, className: PropTypes.string }

/** The active item's backdrop. Items sharing a group see it glide between them. */
export function NavHighlight({ active, group = 'nav', className }) {
  const reduced = useReducedMotion()
  if (!active) return null
  return h(motion.span, {
    layoutId: reduced ? undefined : `ogad-nav-${group}`,
    transition: { type: 'spring', bounce: 0.15, duration: 0.4 },
    'data-slot': 'nav-highlight',
    'aria-hidden': true,
    className: cx('ogad-nav-highlight', className)
  })
}
NavHighlight.propTypes = {
  active: PropTypes.bool,
  group: PropTypes.string,
  className: PropTypes.string
}
