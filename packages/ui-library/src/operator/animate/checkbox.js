import PropTypes from 'prop-types'
import { createElement as h, forwardRef, useCallback, useState } from 'react'
import { cx } from '../../internal/part.js'

export const Checkbox = forwardRef(function Checkbox(
  { checked, defaultChecked, onCheckedChange, onChange, className, ...props },
  ref
) {
  const [own, setOwn] = useState(defaultChecked ?? false)
  const state = checked ?? own
  const mixed = state === 'indeterminate'
  const attach = useCallback(
    (node) => {
      if (node) node.indeterminate = mixed
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
    [mixed, ref]
  )
  return h('input', {
    ...props,
    ref: attach,
    type: 'checkbox',
    checked: state === true,
    'aria-checked': mixed ? 'mixed' : state,
    'data-slot': 'checkbox',
    className: cx('ogad-native-checkbox', className),
    onChange: (event) => {
      if (checked === undefined) setOwn(event.target.checked)
      onChange?.(event)
      onCheckedChange?.(event.target.checked)
    }
  })
})
Checkbox.propTypes = {
  checked: PropTypes.oneOf([true, false, 'indeterminate']),
  defaultChecked: PropTypes.bool,
  onCheckedChange: PropTypes.func,
  onChange: PropTypes.func,
  className: PropTypes.string
}
