import { createElement as h, forwardRef } from 'react'
export const Button = forwardRef(function Button({ variant = 'default', size = 'default', className = '', ...props }, ref) {
  return h('button', { ...props, ref, 'data-slot': 'button', 'data-variant': variant, 'data-size': size, className: `ogad-button ${className}`.trim() })
})
