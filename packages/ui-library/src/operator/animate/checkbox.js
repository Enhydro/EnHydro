import { createElement as h, forwardRef } from 'react'

export const Checkbox = forwardRef(function Checkbox({ checked, defaultChecked, onCheckedChange, onChange, className = '', ...rest }, ref) {
  return h('input', {
    ref,
    type: 'checkbox',
    checked,
    defaultChecked,
    className,
    onChange: (e) => {
      onChange?.(e)
      onCheckedChange?.(e.target.checked)
    },
    ...rest
  })
})
