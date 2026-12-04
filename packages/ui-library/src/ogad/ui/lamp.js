import { createElement as h } from 'react'
import { baseProps, cx } from '../../internal/part.js'

/** Content lit from above. */
export function LampContainer({ children, className, ...props }) {
  return h(
    'div',
    { ...props, className: cx('ogad-lamp', className) },
    h('div', { 'aria-hidden': true, className: 'ogad-lamp-light' }),
    children
  )
}
LampContainer.propTypes = baseProps
export default LampContainer
