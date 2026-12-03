import { createElement as h } from 'react'
import { Tooltip as Tip } from 'radix-ui'

export const TooltipProvider = Tip.Provider
export const Tooltip = Tip.Root
export const TooltipTrigger = Tip.Trigger

export function TooltipContent({ className = '', sideOffset = 6, ...props }) {
  return h(Tip.Portal, null, h(Tip.Content, {
    ...props,
    sideOffset,
    className: ['ogad-tooltip', className].filter(Boolean).join(' ')
  }))
}
