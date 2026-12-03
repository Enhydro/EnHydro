import { createElement as h } from 'react'

export function Segmented({
  options = [],
  value,
  onChange,
  onValueChange,
  label,
  size,
  tone,
  className = '',
  'aria-label': ariaLabel,
  ...rest
}) {
  const fire = (v) => {
    onChange?.(v)
    onValueChange?.(v)
  }
  return h(
    'div',
    {
      role: 'radiogroup',
      'aria-label': ariaLabel ?? label,
      'data-size': size,
      'data-tone': tone,
      className: `ogad-segmented ${className}`.trim(),
      ...rest
    },
    options.map((opt) => {
      const val = typeof opt === 'string' ? opt : (opt.value ?? opt.id)
      const optLabel = typeof opt === 'string' ? opt : (opt.label ?? opt.value ?? opt.id)
      const active = val === value
      return h(
        'button',
        {
          key: String(val),
          type: 'button',
          role: 'radio',
          'aria-checked': active,
          disabled: typeof opt === 'object' ? opt.disabled : undefined,
          onClick: () => fire(val),
          className: 'ogad-segment'
        },
        optLabel
      )
    })
  )
}
