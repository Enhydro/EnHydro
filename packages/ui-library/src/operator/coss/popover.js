import { Popover as Base } from '@base-ui/react/popover'
import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx } from '../../internal/part.js'

export const Popover = Base.Root
export const PopoverTrigger = Base.Trigger

export const PopoverContent = forwardRef(function PopoverContent(
  { side = 'bottom', align = 'center', sideOffset = 6, className, children, ...props },
  ref
) {
  return h(
    Base.Portal,
    null,
    h(
      Base.Positioner,
      { side, align, sideOffset, className: 'ogad-popup-positioner' },
      h(
        Base.Popup,
        { ...props, ref, 'data-slot': 'popover-content', className: cx('ogad-popup', className) },
        children
      )
    )
  )
})
PopoverContent.propTypes = {
  side: PropTypes.string,
  align: PropTypes.oneOf(['start', 'center', 'end']),
  sideOffset: PropTypes.number,
  className: PropTypes.string,
  children: PropTypes.node
}
