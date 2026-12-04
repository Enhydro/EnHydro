import PropTypes from 'prop-types'
import { createElement as h } from 'react'
import { cx } from '../../internal/part.js'

export function MessageQueue({
  items = [],
  queue = [],
  labels = {},
  rowRole = 'group',
  rowLabel,
  edit = null,
  copiedId = null,
  onCopy,
  onEdit,
  onEditChange,
  onSaveEdit,
  onCancelEdit,
  onMove,
  onSendNow,
  onRetry,
  onCancel,
  onRemove,
  children,
  className,
  ...rest
}) {
  const list = items.length ? items : queue
  if (list.length === 0 && !children) return null
  const sectionWord = labels.section ?? 'queued'

  return h(
    'section',
    {
      'data-slot': 'message-queue',
      'aria-label': labels.queue ?? 'Queued messages',
      ...rest,
      className: cx('ogad-queue', className)
    },
    h('div', { className: 'ogad-timeline-note' }, `${list.length} ${sectionWord}`),
    children ??
      list.map((item, index) => {
        const id = item?.id ?? String(index)
        const isEditing = edit?.id === id
        const accessibleName =
          typeof rowLabel === 'function' ? rowLabel(item, index) : `Queued message ${index + 1}`
        const attachmentLabel =
          !item?.text && item?.attachments?.length && typeof labels.attachmentsOnly === 'function'
            ? labels.attachmentsOnly(item)
            : null

        return h(
          'div',
          {
            key: id,
            role: rowRole,
            'aria-label': accessibleName,
            className: 'ogad-queue-row',
            'data-state': item?.state
          },
          isEditing
            ? h(
                'div',
                { className: 'ogad-queue-text ogad-row' },
                h('input', {
                  type: 'text',
                  'aria-label': labels.editField ?? 'Edit queued message',
                  value: edit?.text ?? '',
                  autoFocus: true,
                  onChange: (e) => onEditChange?.(e.target.value),
                  onKeyDown: (e) => {
                    if (e.nativeEvent.isComposing) return
                    if (e.key !== 'Enter' && e.key !== 'Escape') return
                    e.preventDefault()
                    e.stopPropagation()
                    if (e.key === 'Enter') onSaveEdit?.()
                    else onCancelEdit?.()
                  },
                  className: 'ogad-input'
                }),
                h(
                  'button',
                  { type: 'button', className: 'ogad-chip', onClick: () => onSaveEdit?.() },
                  'Save'
                ),
                h(
                  'button',
                  { type: 'button', className: 'ogad-chip', onClick: () => onCancelEdit?.() },
                  'Cancel'
                )
              )
            : h(
                'div',
                { className: 'ogad-queue-text' },
                item?.text ?? '',
                attachmentLabel
                  ? h('span', { className: 'ogad-timeline-note' }, attachmentLabel)
                  : null
              ),
          h(
            'div',
            { className: 'ogad-row ogad-queue-actions' },
            onSendNow
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'ogad-chip',
                    'aria-label': labels.sendNow ?? 'Send queued message now',
                    onClick: () => onSendNow(id)
                  },
                  'Send'
                )
              : null,
            onMove && index > 0
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'ogad-chip',
                    'aria-label': labels.moveUp ?? 'Move queued message up',
                    onClick: () => onMove(id, -1)
                  },
                  'Up'
                )
              : null,
            onMove && index < list.length - 1
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'ogad-chip',
                    'aria-label': labels.moveDown ?? 'Move queued message down',
                    onClick: () => onMove(id, 1)
                  },
                  'Down'
                )
              : null,
            onEdit
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'ogad-chip',
                    'aria-label': labels.edit ?? 'Edit queued message',
                    onClick: () => onEdit(id)
                  },
                  'Edit'
                )
              : null,
            onCopy
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'ogad-chip',
                    'aria-label':
                      copiedId === id
                        ? (labels.copied ?? 'Copied')
                        : (labels.copy ?? 'Copy queued message'),
                    onClick: () => onCopy(id)
                  },
                  copiedId === id ? 'Copied' : 'Copy'
                )
              : null,
            onRetry && item?.state === 'failed'
              ? h(
                  'button',
                  { type: 'button', className: 'ogad-chip', onClick: () => onRetry(id) },
                  'Retry'
                )
              : null,
            onCancel
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'ogad-chip',
                    'aria-label': labels.cancel ?? 'Cancel queued message',
                    onClick: () => onCancel(id)
                  },
                  'Cancel'
                )
              : null,
            onRemove
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'ogad-chip',
                    'aria-label': labels.remove ?? 'Delete queued message',
                    onClick: () => onRemove(id)
                  },
                  'Remove'
                )
              : null
          )
        )
      })
  )
}
MessageQueue.propTypes = {
  items: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      text: PropTypes.string,
      state: PropTypes.string,
      attachments: PropTypes.array
    })
  ),
  queue: PropTypes.array,
  labels: PropTypes.shape({
    queue: PropTypes.string,
    section: PropTypes.string,
    attachmentsOnly: PropTypes.func,
    sendNow: PropTypes.string,
    remove: PropTypes.string,
    cancel: PropTypes.string,
    copy: PropTypes.string,
    copied: PropTypes.string,
    edit: PropTypes.string,
    moveUp: PropTypes.string,
    moveDown: PropTypes.string,
    editField: PropTypes.string
  }),
  rowRole: PropTypes.string,
  rowLabel: PropTypes.func,
  edit: PropTypes.shape({ id: PropTypes.string.isRequired, text: PropTypes.string.isRequired }),
  copiedId: PropTypes.string,
  onCopy: PropTypes.func,
  onEdit: PropTypes.func,
  onEditChange: PropTypes.func,
  onSaveEdit: PropTypes.func,
  onCancelEdit: PropTypes.func,
  onMove: PropTypes.func,
  onSendNow: PropTypes.func,
  onRetry: PropTypes.func,
  onCancel: PropTypes.func,
  onRemove: PropTypes.func,
  children: PropTypes.node,
  className: PropTypes.string
}
