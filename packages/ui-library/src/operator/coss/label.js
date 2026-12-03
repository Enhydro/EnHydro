import { createElement as h, forwardRef } from 'react'
export const Label = forwardRef(function Label(props, ref) { return h('label', { ...props, ref, 'data-slot': 'label' }) })
