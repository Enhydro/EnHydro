import { createElement as h } from 'react'
export function CopyButton({ text, value, onCopy, children, className = '', ...rest }) {
  return h(
    'button',
    {
      type: 'button',
      className,
      onClick: () => {
        const s = text ?? value ?? ''
        if (s && navigator?.clipboard?.writeText) void navigator.clipboard.writeText(s).catch(() => {})
        onCopy?.(s)
      },
      ...rest
    },
    children ?? 'Copy'
  )
}
export default CopyButton
