import { createElement as h, forwardRef } from 'react'
export const Textarea = forwardRef(function Textarea({ className = '', ...props }, ref) { return h('textarea', { ...props, ref, 'data-slot': 'textarea', className: `ogad-input ${className}`.trim() }) })
