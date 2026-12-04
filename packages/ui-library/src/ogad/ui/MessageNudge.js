import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { cx } from '../../internal/part.js'

export function MessageNudge({ children, label, text, className, ...props }) {
  return h(
    'div',
    { role: 'note', ...props, className: cx('ogad-nudge', className) },
    children ?? label ?? text ?? null
  )
}
MessageNudge.propTypes = {
  children: PropTypes.node,
  label: PropTypes.node,
  text: PropTypes.node,
  className: PropTypes.string
}
export default MessageNudge
