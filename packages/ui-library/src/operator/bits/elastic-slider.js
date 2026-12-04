import PropTypes from 'prop-types'
import { createElement as h, useState } from 'react'
import { cx } from '../../internal/part.js'

export default function ElasticSlider({
  defaultValue,
  value,
  min,
  max,
  step,
  startingValue = 0,
  maxValue = 100,
  isStepped,
  stepSize,
  onChange,
  onValueChange,
  formatValue = String,
  leftIcon,
  rightIcon,
  className,
  ...inputProps
}) {
  const lower = min ?? startingValue
  const upper = max ?? maxValue
  const increment = step ?? stepSize ?? (isStepped === false ? 'any' : 1)
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? lower)
  const displayed = Math.min(upper, Math.max(lower, value ?? uncontrolledValue))
  const percent = upper > lower ? ((displayed - lower) / (upper - lower)) * 100 : 0
  const formatted = formatValue(displayed)

  const commit = (next) => {
    if (value === undefined) setUncontrolledValue(next)
    onChange?.(next)
    onValueChange?.(next)
  }

  // The keys a range input answers to, handled here so every host steps the same way.
  const onKeyDown = (event) => {
    inputProps.onKeyDown?.(event)
    if (event.defaultPrevented || inputProps.disabled) return
    const unit = increment === 'any' ? (upper - lower) / 100 : Number(increment)
    const target = {
      ArrowRight: displayed + unit,
      ArrowUp: displayed + unit,
      ArrowLeft: displayed - unit,
      ArrowDown: displayed - unit,
      PageUp: displayed + unit * 10,
      PageDown: displayed - unit * 10,
      Home: lower,
      End: upper
    }[event.key]
    if (target === undefined) return
    event.preventDefault()
    // toPrecision drops the binary drift of repeated decimal steps (1.0999999999999999).
    const next = Number(Math.min(upper, Math.max(lower, target)).toPrecision(12))
    if (next !== displayed) commit(next)
  }

  return h(
    'div',
    { className: cx('ogad-elastic-slider', className) },
    h('span', { className: 'ogad-elastic-slider-value', 'aria-hidden': true }, formatted),
    h(
      'div',
      { className: 'ogad-elastic-slider-row' },
      leftIcon && h('span', { 'aria-hidden': true }, leftIcon),
      h('input', {
        ...inputProps,
        className: 'ogad-elastic-slider-input',
        type: 'range',
        min: lower,
        max: upper,
        step: increment,
        value: displayed,
        'aria-valuemin': lower,
        'aria-valuemax': upper,
        'aria-valuenow': displayed,
        'aria-valuetext': inputProps['aria-valuetext'] ?? String(formatted),
        style: { ...inputProps.style, '--og-slider-progress': `${percent}%` },
        onKeyDown,
        onChange: (event) => commit(event.currentTarget.valueAsNumber)
      }),
      rightIcon && h('span', { 'aria-hidden': true }, rightIcon)
    )
  )
}
ElasticSlider.propTypes = {
  defaultValue: PropTypes.number,
  value: PropTypes.number,
  min: PropTypes.number,
  max: PropTypes.number,
  step: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  startingValue: PropTypes.number,
  maxValue: PropTypes.number,
  isStepped: PropTypes.bool,
  stepSize: PropTypes.number,
  onChange: PropTypes.func,
  onValueChange: PropTypes.func,
  formatValue: PropTypes.func,
  leftIcon: PropTypes.node,
  rightIcon: PropTypes.node,
  className: PropTypes.string,
  disabled: PropTypes.bool,
  style: PropTypes.object,
  onKeyDown: PropTypes.func,
  'aria-valuetext': PropTypes.string
}
