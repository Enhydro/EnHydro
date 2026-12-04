import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { part } from '../../internal/part.js'

const itemPart = (tag, name, defaults) =>
  part(tag, `item-${name}`, undefined, { ...defaults, 'data-item-part': name })

export const Item = forwardRef(function Item({ size, variant, ...props }, ref) {
  return h('div', {
    ...props,
    ref,
    'data-item-part': 'row',
    'data-item-size': size,
    'data-item-variant': variant
  })
})
Item.propTypes = { size: PropTypes.string, variant: PropTypes.string }

export const ItemGroup = itemPart('div', 'group', { role: 'list' })
export const ItemMedia = itemPart('div', 'media')
export const ItemContent = itemPart('div', 'content')
export const ItemTitle = itemPart('div', 'title')
export const ItemDescription = itemPart('div', 'description')
export const ItemActions = itemPart('div', 'actions')
export const ItemHeader = itemPart('div', 'header')
export const ItemFooter = itemPart('div', 'footer')
export const ItemSeparator = itemPart('hr', 'separator')
