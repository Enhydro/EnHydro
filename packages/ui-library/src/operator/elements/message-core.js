import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx, part } from '../../internal/part.js'

export const Message = forwardRef(function Message({ from, className, ...props }, ref) {
  return h('div', {
    ...props,
    ref,
    'data-slot': 'message',
    'data-from': from,
    className: cx('ogad-message', className)
  })
})
Message.propTypes = { from: PropTypes.oneOf(['user', 'assistant']), className: PropTypes.string }
export const MessageContent = part('div', 'message-content', 'ogad-message-content')
