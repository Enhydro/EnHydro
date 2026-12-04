import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx, part } from '../../internal/part.js'

export const Empty = part('section', 'empty', 'ogad-empty')
export const EmptyHeader = part('div', 'empty-header', 'ogad-empty-header')
export const EmptyTitle = part('h3', 'empty-title', 'ogad-empty-title')
export const EmptyDescription = part('p', 'empty-description', 'ogad-empty-description')
export const EmptyContent = part('div', 'empty-content', 'ogad-empty-content')
export const EmptyMedia = forwardRef(function EmptyMedia(
  { variant = 'default', className, ...props },
  ref
) {
  return h('div', {
    ...props,
    ref,
    'data-slot': 'empty-media',
    'data-variant': variant,
    className: cx('ogad-empty-media', className)
  })
})
EmptyMedia.propTypes = { className: PropTypes.string, variant: PropTypes.string }
