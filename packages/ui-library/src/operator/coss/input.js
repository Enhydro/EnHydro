import { createElement as h, forwardRef } from 'react'
export const Input = forwardRef(function Input({ className = '', ...props }, ref) { return h('input', { ...props, ref, 'data-slot': 'input', className: `ogad-input ${className}`.trim() }) })
