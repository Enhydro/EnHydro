import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { cx } from '../../internal/part.js'

const REMOVE_CLASS = 'ogad-tag-remove'

// Files waiting in a composer: each says its name, what is happening to it (or why it failed), and
// offers to open or remove it.
function AttachmentChip({ item, onOpen, onRemove }) {
  const failed = item.status === 'error'
  const busy = item.status === 'processing'
  const body = [
    item.url
      ? h('img', { key: 'preview', src: item.url, alt: '', className: 'ogad-attachment-thumb' })
      : null,
    h('span', { key: 'name', className: 'ogad-attachment-name truncate' }, item.name),
    item.kindLabel
      ? h('span', { key: 'kind', className: 'ogad-timeline-note' }, item.kindLabel)
      : null
  ]
  return h(
    'li',
    {
      'data-slot': 'attachment-chip',
      'data-status': item.status,
      'aria-busy': busy || undefined,
      className: 'ogad-attachment',
      title: item.textPreview
    },
    onOpen && item.status === 'ready'
      ? h(
          'button',
          {
            type: 'button',
            onClick: () => onOpen(item.id),
            'aria-label': `Open ${item.name}`,
            className: 'ogad-attachment-open'
          },
          body
        )
      : h('span', { className: 'ogad-attachment-open' }, body),
    item.message
      ? h(
          'span',
          { role: failed ? 'alert' : 'status', className: 'ogad-attachment-message' },
          item.message
        )
      : null,
    typeof item.progress === 'number'
      ? h('progress', {
          max: 100,
          value: item.progress,
          'aria-label': `${item.name} progress`,
          className: 'ogad-attachment-progress'
        })
      : null,
    onRemove
      ? h(
          'button',
          {
            type: 'button',
            onClick: () => onRemove(item.id),
            'aria-label': `Remove ${item.name}`,
            className: REMOVE_CLASS
          },
          '\u00d7'
        )
      : null
  )
}

const itemShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  name: PropTypes.string.isRequired,
  mediaType: PropTypes.string,
  url: PropTypes.string,
  status: PropTypes.oneOf(['processing', 'ready', 'error']),
  progress: PropTypes.number,
  message: PropTypes.string,
  textPreview: PropTypes.string,
  kindLabel: PropTypes.string
})
AttachmentChip.propTypes = {
  item: itemShape.isRequired,
  onOpen: PropTypes.func,
  onRemove: PropTypes.func
}

export function AttachmentList({
  items = [],
  attachments = [],
  children,
  layout = 'list',
  onOpen,
  onRemove,
  className,
  ...rest
}) {
  const list = items.length ? items : attachments
  return h(
    'ul',
    {
      'aria-label': 'Attachments',
      ...rest,
      'data-slot': 'attachment-list',
      'data-layout': layout,
      className: cx('ogad-attachments', className)
    },
    children ?? list.map((item) => h(AttachmentChip, { key: item.id, item, onOpen, onRemove }))
  )
}
AttachmentList.propTypes = {
  items: PropTypes.arrayOf(itemShape),
  attachments: PropTypes.arrayOf(itemShape),
  children: PropTypes.node,
  layout: PropTypes.oneOf(['list', 'chips']),
  onOpen: PropTypes.func,
  onRemove: PropTypes.func,
  className: PropTypes.string
}
