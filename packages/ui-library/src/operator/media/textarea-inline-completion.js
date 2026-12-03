import { createElement as h, forwardRef } from 'react'
export const TextareaInlineCompletion = forwardRef(function TextareaInlineCompletion({ onValueChange, onChange, className = '', ...rest }, ref) {
  return h('textarea', {
    ref,
    className,
    onChange: (e) => {
      onChange?.(e)
      onValueChange?.(e.target.value)
    },
    ...rest
  })
})
