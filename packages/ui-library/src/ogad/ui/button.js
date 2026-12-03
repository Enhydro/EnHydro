import { createElement as h, forwardRef } from 'react'
export function buttonVariants(opts = {}) {
  return `ogad-button ${opts.className ?? ''}`.trim()
}
export const Button = forwardRef(function Button({ variant = 'default', size = 'default', className = '', ...props }, ref) {
  return h('button', { type: 'button', ...props, ref, 'data-slot': 'button', 'data-variant': variant, 'data-size': size, className: `ogad-button ${className}`.trim() })
})
