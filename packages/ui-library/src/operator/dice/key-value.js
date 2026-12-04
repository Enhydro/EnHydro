import PropTypes from 'prop-types'
import { createContext, createElement as h, Fragment, useContext, useMemo, useState } from 'react'
import { baseProps, cx } from '../../internal/part.js'

const ListContext = createContext(null)
const RowContext = createContext(null)

const itemShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  key: PropTypes.string,
  value: PropTypes.string
})

// "NAME=value" or "NAME: value", one pair to a line.
function parsePairs(text) {
  return text
    .split(/\r?\n/)
    .map((line) => /^\s*([^=:\s][^=:]*?)\s*[=:]\s*(.*)$/.exec(line))
    .filter(Boolean)
    .map((match) => ({ key: match[1], value: match[2] }))
}

export function KeyValue({
  value,
  defaultValue = [],
  onValueChange,
  fixedKeys = false,
  masked = false,
  trim = true,
  enablePaste = true,
  disabled = false,
  children,
  className,
  ...props
}) {
  const [own, setOwn] = useState(defaultValue)
  const items = value ?? own
  const context = useMemo(() => {
    const change = (next) => {
      setOwn(next)
      onValueChange?.(next)
    }
    const update = (id, patch) =>
      change(items.map((item) => (item.id === id ? { ...item, ...patch } : item)))
    // Pasted pairs fill matching names; with open keys, unknown names are appended.
    const paste = (text) => {
      if (!enablePaste) return false
      const pairs = parsePairs(text)
      const next = items.map((item) => ({ ...item }))
      let used = 0
      for (const pair of pairs) {
        const match = next.find((item) => item.key === pair.key)
        if (match) match.value = pair.value
        else if (!fixedKeys) next.push({ id: `${pair.key}-${next.length}`, ...pair })
        else continue
        used += 1
      }
      if (used) change(next)
      return used > 0
    }
    return { items, update, paste, fixedKeys, masked, trim, disabled }
  }, [items, onValueChange, enablePaste, fixedKeys, masked, trim, disabled])
  return h(
    ListContext.Provider,
    { value: context },
    h(
      'div',
      { ...props, 'data-slot': 'key-value', className: cx('ogad-key-value', className) },
      children
    )
  )
}
KeyValue.propTypes = {
  value: PropTypes.arrayOf(itemShape),
  defaultValue: PropTypes.arrayOf(itemShape),
  onValueChange: PropTypes.func,
  fixedKeys: PropTypes.bool,
  masked: PropTypes.bool,
  trim: PropTypes.bool,
  enablePaste: PropTypes.bool,
  disabled: PropTypes.bool,
  ...baseProps
}

/** Renders one row per item when given a function child. */
export function KeyValueList({ children, className, ...props }) {
  const { items } = useContext(ListContext)
  return h(
    'div',
    { ...props, className: cx('ogad-key-value-list', className) },
    typeof children === 'function'
      ? items.map((item, index) =>
          h(
            Fragment,
            { key: item.id },
            h(RowContext.Provider, { value: item }, children(item, index))
          )
        )
      : children
  )
}
KeyValueList.propTypes = {
  children: PropTypes.oneOfType([PropTypes.node, PropTypes.func]),
  className: PropTypes.string
}

export function KeyValueItem({ children, className, item, ...props }) {
  const inherited = useContext(RowContext)
  return h(
    RowContext.Provider,
    { value: item ?? inherited },
    h('div', { ...props, className: cx('ogad-key-value-item', className) }, children)
  )
}
KeyValueItem.propTypes = { ...baseProps, item: itemShape }

function useField(field, { onChange, onBlur, onPaste }) {
  const list = useContext(ListContext)
  const item = useContext(RowContext)
  return {
    list,
    value: item[field] ?? '',
    disabled: list.disabled || undefined,
    onChange: (event) => {
      onChange?.(event)
      list.update(item.id, { [field]: event.target.value })
    },
    onBlur: (event) => {
      onBlur?.(event)
      const text = item[field] ?? ''
      if (list.trim && text !== text.trim()) list.update(item.id, { [field]: text.trim() })
    },
    onPaste: (event) => {
      onPaste?.(event)
      if (!event.defaultPrevented && list.paste(event.clipboardData.getData('text'))) {
        event.preventDefault()
      }
    }
  }
}

const fieldProps = {
  className: PropTypes.string,
  onChange: PropTypes.func,
  onBlur: PropTypes.func,
  onPaste: PropTypes.func
}

export function KeyValueKeyInput({ className, onChange, onBlur, onPaste, ...props }) {
  const { list, ...field } = useField('key', { onChange, onBlur, onPaste })
  return h('input', {
    type: 'text',
    'aria-label': 'Name',
    readOnly: list.fixedKeys,
    ...field,
    ...props,
    className: cx('ogad-input', className)
  })
}
KeyValueKeyInput.propTypes = fieldProps

export function KeyValueValueInput({
  className,
  onChange,
  onBlur,
  onPaste,
  revealLabel = 'Show value',
  hideLabel = 'Hide value',
  ...props
}) {
  const { list, ...field } = useField('value', { onChange, onBlur, onPaste })
  const [revealed, setRevealed] = useState(false)
  const input = h('input', {
    'aria-label': 'Value',
    spellCheck: false,
    ...field,
    ...props,
    type: list.masked && !revealed ? 'password' : 'text',
    className: cx('ogad-input', className)
  })
  if (!list.masked) return input
  return h(
    'div',
    { className: 'ogad-secret' },
    input,
    h(
      'button',
      {
        type: 'button',
        className: 'ogad-chip',
        'aria-label': revealed ? hideLabel : revealLabel,
        'aria-pressed': revealed,
        disabled: field.disabled,
        onClick: () => setRevealed((current) => !current)
      },
      revealed ? 'Hide' : 'Show'
    )
  )
}
KeyValueValueInput.propTypes = {
  ...fieldProps,
  revealLabel: PropTypes.string,
  hideLabel: PropTypes.string
}
