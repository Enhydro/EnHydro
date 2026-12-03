import { createElement as h } from 'react'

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
  className = '',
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
      className,
      ...rest
    },
    h('div', { className: 'text-xs font-medium text-muted-foreground mb-1' }, `${list.length} ${sectionWord}`),
    children ??
      list.map((item, index) => {
        const id = item?.id ?? String(index)
        const isEditing = edit?.id === id
        const accessibleName = typeof rowLabel === 'function' ? rowLabel(item, index) : `Queued message ${index + 1}`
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
            className: 'flex items-center justify-between gap-2 rounded-md border border-border/60 px-2.5 py-1.5 text-xs'
          },
          isEditing
            ? h(
                'div',
                { className: 'flex flex-1 items-center gap-1.5' },
                h('input', {
                  type: 'text',
                  'aria-label': labels.editField ?? 'Edit queued message',
                  value: edit?.text ?? '',
                  onChange: (e) => onEditChange?.(e.target.value),
                  className: 'flex-1 rounded border border-border bg-background px-2 py-1 text-xs'
                }),
                h('button', { type: 'button', onClick: () => onSaveEdit?.() }, 'Save'),
                h('button', { type: 'button', onClick: () => onCancelEdit?.() }, 'Cancel')
              )
            : h(
                'div',
                { className: 'min-w-0 flex-1 truncate' },
                item?.text ?? '',
                attachmentLabel ? h('span', { className: 'text-muted-foreground ml-1' }, attachmentLabel) : null
              ),
          h(
            'div',
            { className: 'flex shrink-0 items-center gap-1' },
            onSendNow
              ? h('button', { type: 'button', 'aria-label': labels.sendNow ?? 'Send queued message now', onClick: () => onSendNow(id) }, 'Send')
              : null,
            onMove && index > 0
              ? h('button', { type: 'button', 'aria-label': labels.moveUp ?? 'Move queued message up', onClick: () => onMove(id, 'up') }, 'Up')
              : null,
            onMove && index < list.length - 1
              ? h('button', { type: 'button', 'aria-label': labels.moveDown ?? 'Move queued message down', onClick: () => onMove(id, 'down') }, 'Down')
              : null,
            onEdit
              ? h('button', { type: 'button', 'aria-label': labels.edit ?? 'Edit queued message', onClick: () => onEdit(id) }, 'Edit')
              : null,
            onCopy
              ? h(
                  'button',
                  { type: 'button', 'aria-label': copiedId === id ? (labels.copied ?? 'Copied') : (labels.copy ?? 'Copy queued message'), onClick: () => onCopy(id) },
                  copiedId === id ? 'Copied' : 'Copy'
                )
              : null,
            onRetry && item?.status === 'failed'
              ? h('button', { type: 'button', onClick: () => onRetry(id) }, 'Retry')
              : null,
            onCancel
              ? h('button', { type: 'button', 'aria-label': labels.cancel ?? 'Cancel queued message', onClick: () => onCancel(id) }, 'Cancel')
              : null,
            onRemove
              ? h('button', { type: 'button', 'aria-label': labels.remove ?? 'Delete queued message', onClick: () => onRemove(id) }, 'Remove')
              : null
          )
        )
      })
  )
}
