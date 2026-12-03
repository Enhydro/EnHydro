import { createElement as h } from 'react'

function itemPart(slot, defaultProps) {
  return function Part(props) {
    return h('div', { ...defaultProps, ...props, 'data-item-part': slot })
  }
}

export function Item({ size, variant, ...props }) {
  return h('div', {
    ...props,
    'data-item-part': 'row',
    'data-item-size': size,
    'data-item-variant': variant
  })
}

export const ItemGroup = itemPart('group', { role: 'list' })
export const ItemMedia = itemPart('media')
export const ItemContent = itemPart('content')
export const ItemTitle = itemPart('title')
export const ItemDescription = itemPart('description')
export const ItemActions = itemPart('actions')
export const ItemHeader = itemPart('header')
export const ItemFooter = itemPart('footer')

export function ItemSeparator(props) {
  return h('hr', { ...props, 'data-item-part': 'separator' })
}
