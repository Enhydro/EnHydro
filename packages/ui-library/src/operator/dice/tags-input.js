import PropTypes from 'prop-types'
import { createContext, createElement as h, useContext, useId, useState } from 'react'
import { baseProps, cx, part } from '../../internal/part.js'

const TagsContext = createContext(null)

export function TagsInput({
  value,
  defaultValue = [],
  onValueChange,
  delimiter = ',',
  addOnPaste = false,
  blurBehavior,
  allowDuplicates = false,
  disabled = false,
  children,
  className,
  ...rest
}) {
  const inputId = useId()
  const [own, setOwn] = useState(defaultValue)
  const tags = value ?? own
  const change = (next) => {
    setOwn(next)
    onValueChange?.(next)
  }
  const add = (candidates) => {
    const next = [...tags]
    for (const candidate of candidates) {
      const tag = candidate.trim()
      if (tag && (allowDuplicates || !next.includes(tag))) next.push(tag)
    }
    if (next.length !== tags.length) change(next)
  }
  const remove = (index) => change(tags.filter((_, at) => at !== index))
  const context = { tags, add, remove, delimiter, addOnPaste, blurBehavior, disabled, inputId }
  return h(
    TagsContext.Provider,
    { value: context },
    h(
      'div',
      { ...rest, 'data-slot': 'tags-input', className: cx('ogad-tags-input', className) },
      children
    )
  )
}

TagsInput.propTypes = {
  value: PropTypes.arrayOf(PropTypes.string),
  defaultValue: PropTypes.arrayOf(PropTypes.string),
  onValueChange: PropTypes.func,
  delimiter: PropTypes.string,
  addOnPaste: PropTypes.bool,
  blurBehavior: PropTypes.oneOf(['add']),
  allowDuplicates: PropTypes.bool,
  disabled: PropTypes.bool,
  ...baseProps
}

export function TagsInputLabel({ className, ...rest }) {
  const context = useContext(TagsContext)
  return h('label', { htmlFor: context.inputId, ...rest, className: cx('ogad-label', className) })
}
TagsInputLabel.propTypes = { className: PropTypes.string }

export const TagsInputList = part('div', 'tags-input-list', 'ogad-tags-list')

export function TagsInputItem({ children, value, index, className, ...rest }) {
  const context = useContext(TagsContext)
  const at = index ?? context.tags.indexOf(value)
  return h(
    'span',
    { ...rest, className: cx('ogad-tag', className) },
    children ?? value,
    h(
      'button',
      {
        type: 'button',
        className: 'ogad-tag-remove',
        'aria-label': `Remove ${value}`,
        disabled: context.disabled,
        onClick: () => context.remove(at)
      },
      '×'
    )
  )
}

TagsInputItem.propTypes = {
  value: PropTypes.string.isRequired,
  index: PropTypes.number,
  ...baseProps
}

export function TagsInputInput({ className, onKeyDown, onBlur, onPaste, onChange, ...rest }) {
  const context = useContext(TagsContext)
  const [draft, setDraft] = useState('')
  const commit = (text) => {
    context.add(text.split(context.delimiter))
    setDraft('')
  }
  return h('input', {
    type: 'text',
    id: context.inputId,
    className: cx('ogad-tags-field', className),
    disabled: context.disabled,
    ...rest,
    value: draft,
    onChange: (event) => {
      onChange?.(event)
      const text = event.target.value
      if (text.includes(context.delimiter)) commit(text)
      else setDraft(text)
    },
    onKeyDown: (event) => {
      onKeyDown?.(event)
      if (event.defaultPrevented) return
      if (event.key === 'Enter' && draft.trim()) {
        event.preventDefault()
        commit(draft)
      } else if (event.key === 'Backspace' && !draft && context.tags.length) {
        context.remove(context.tags.length - 1)
      }
    },
    onPaste: (event) => {
      onPaste?.(event)
      if (!context.addOnPaste || event.defaultPrevented) return
      const text = event.clipboardData.getData('text')
      if (!text.includes(context.delimiter)) return
      event.preventDefault()
      commit(draft + text)
    },
    onBlur: (event) => {
      onBlur?.(event)
      if (context.blurBehavior === 'add' && draft.trim()) commit(draft)
    }
  })
}
TagsInputInput.propTypes = {
  className: PropTypes.string,
  onKeyDown: PropTypes.func,
  onBlur: PropTypes.func,
  onPaste: PropTypes.func,
  onChange: PropTypes.func
}
