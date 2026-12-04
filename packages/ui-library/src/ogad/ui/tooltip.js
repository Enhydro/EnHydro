import PropTypes from 'prop-types'
import { Tooltip as Tip } from 'radix-ui'
import { createElement as h, forwardRef } from 'react'
import { cx } from '../../internal/part.js'

export const TooltipProvider = Tip.Provider
export const Tooltip = Tip.Root
export const TooltipTrigger = Tip.Trigger

export const TooltipContent = forwardRef(function TooltipContent(
  { className, sideOffset = 6, ...props },
  ref
) {
  return h(
    Tip.Portal,
    null,
    h(Tip.Content, { ...props, ref, sideOffset, className: cx('ogad-tooltip', className) })
  )
})
TooltipContent.propTypes = { className: PropTypes.string, sideOffset: PropTypes.number }
