import PropTypes from 'prop-types'
import { createElement as h, Fragment, useEffect } from 'react'
import { useReducedMotion } from '../internal/motion.js'

/** Marks the app root for the alive stylesheets and publishes the pointer position to CSS. */
export function AliveProvider({ children }) {
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return undefined
    const root = document.documentElement
    let frame = 0
    const onMove = ({ clientX, clientY }) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        root.style.setProperty('--og-pointer-x', `${clientX}px`)
        root.style.setProperty('--og-pointer-y', `${clientY}px`)
      })
    }
    document.getElementById('root')?.setAttribute('data-og-alive', '')
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      document.getElementById('root')?.removeAttribute('data-og-alive')
    }
  }, [reduced])
  return h(Fragment, null, children)
}
AliveProvider.propTypes = { children: PropTypes.node }

/** A faint light under the pointer. Decorative, and never in the way of input. */
export function LivingField() {
  return h('div', {
    'aria-hidden': true,
    'data-slot': 'living-field',
    className: 'ogad-living-field'
  })
}
