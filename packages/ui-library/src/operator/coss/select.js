import { Select as Base } from '@base-ui/react/select'
import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx } from '../../internal/part.js'

export const Select = Base.Root
export const SelectValue = Base.Value

// Focus the trigger as the press starts, so the press's own focus step cannot pull focus back
// out of the list it just opened (which would close it).
function focusOnPress(onMouseDown) {
  return (event) => {
    onMouseDown?.(event)
    if (event.button === 0) {
      event.currentTarget.focus()
      event.preventDefault()
    }
  }
}

export const SelectTrigger = forwardRef(function SelectTrigger(
  { size = 'default', className, children, onMouseDown, ...props },
  ref
) {
  return h(
    Base.Trigger,
    {
      ...props,
      ref,
      onMouseDown: focusOnPress(onMouseDown),
      'data-slot': 'select-trigger',
      'data-size': size,
      className: cx('ogad-select-trigger', className)
    },
    children
  )
})
SelectTrigger.propTypes = {
  size: PropTypes.string,
  className: PropTypes.string,
  children: PropTypes.node,
  onMouseDown: PropTypes.func
}

// Drawn, not typed: the mark must not become part of the option's text.
function CheckMark() {
  return h(
    'svg',
    {
      width: 14,
      height: 14,
      viewBox: '0 0 16 16',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2
    },
    h('path', { d: 'M3 8.5l3.5 3.5L13 4.5' })
  )
}

export const SelectItem = forwardRef(function SelectItem({ className, children, ...props }, ref) {
  return h(
    Base.Item,
    { ...props, ref, 'data-slot': 'select-item', className: cx('ogad-menu-item', className) },
    children,
    h(Base.ItemIndicator, { 'aria-hidden': true }, h(CheckMark))
  )
})
SelectItem.propTypes = { className: PropTypes.string, children: PropTypes.node }

export const SelectPopup = forwardRef(function SelectPopup(
  { className, children, portalProps, alignItemWithTrigger, ...props },
  ref
) {
  return h(
    Base.Portal,
    portalProps,
    h(
      Base.Positioner,
      { className: 'ogad-popup-positioner', alignItemWithTrigger },
      h(
        Base.Popup,
        { ...props, ref, 'data-slot': 'select-popup', className: cx('ogad-popup', className) },
        h(Base.List, null, children)
      )
    )
  )
})
SelectPopup.propTypes = {
  className: PropTypes.string,
  children: PropTypes.node,
  portalProps: PropTypes.object,
  alignItemWithTrigger: PropTypes.bool
}
