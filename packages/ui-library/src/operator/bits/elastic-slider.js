import { createElement as h, useState } from 'react'

export default function ElasticSlider({
  defaultValue, value, min, max, step,
  startingValue = 0, maxValue = 100, isStepped, stepSize,
  onChange, onValueChange, formatValue = String,
  leftIcon, rightIcon, className = '', ...inputProps
}) {
  const lower = min ?? startingValue
  const upper = max ?? maxValue
  const increment = step ?? stepSize ?? (isStepped === false ? 'any' : 1)
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? lower)
  const displayed = Math.min(upper, Math.max(lower, value ?? uncontrolledValue))
  const percent = upper > lower ? ((displayed - lower) / (upper - lower)) * 100 : 0
  const formatted = formatValue(displayed)

  return h('div', { className: `ogad-elastic-slider ${className}`.trim() },
    h('span', { className: 'ogad-elastic-slider-value', 'aria-hidden': true }, formatted),
    h('div', { className: 'ogad-elastic-slider-row' },
      leftIcon && h('span', { 'aria-hidden': true }, leftIcon),
      h('input', {
        ...inputProps,
        className: 'ogad-elastic-slider-input',
        type: 'range',
        min: lower,
        max: upper,
        step: increment,
        value: displayed,
        'aria-valuenow': displayed,
        'aria-valuetext': inputProps['aria-valuetext'] ?? String(formatted),
        style: { ...inputProps.style, '--og-slider-progress': `${percent}%` },
        onChange: (event) => {
          const next = event.currentTarget.valueAsNumber
          if (value === undefined) setUncontrolledValue(next)
          onChange?.(next)
          onValueChange?.(next)
        }
      }),
      rightIcon && h('span', { 'aria-hidden': true }, rightIcon)
    )
  )
}
