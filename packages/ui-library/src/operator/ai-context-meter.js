import PropTypes from 'prop-types'
import { Popover } from 'radix-ui'
import { createElement as h } from 'react'
import { cx } from '../internal/part.js'

const count = (value) => value.toLocaleString()

/** How full the model's context window is; pressing it lists where the tokens went. */
export default function AiContextMeter({
  used = 0,
  limit = 0,
  breakdown = [],
  className,
  ...props
}) {
  const percent = limit > 0 ? Math.min(100, Math.max(0, Math.round((used / limit) * 100))) : 0
  const summary = `${count(used)} of ${count(limit)} tokens`
  return h(
    Popover.Root,
    null,
    h(
      Popover.Trigger,
      {
        ...props,
        'aria-label': `Context ${percent}% used, ${summary}`,
        'data-slot': 'ai-context-meter',
        'data-level': percent >= 90 ? 'high' : 'normal',
        className: cx('ogad-context-meter', className)
      },
      h('span', {
        'aria-hidden': true,
        className: 'ogad-context-ring',
        style: { '--og-fill': `${percent}%` }
      }),
      `${percent}%`
    ),
    h(
      Popover.Portal,
      null,
      h(
        Popover.Content,
        {
          sideOffset: 6,
          className: 'ogad-popup ogad-context-detail',
          'aria-label': 'Context usage'
        },
        h('p', null, summary),
        h(
          'dl',
          null,
          breakdown.map((entry) =>
            h(
              'div',
              { key: entry.label },
              h('dt', null, entry.label),
              h('dd', null, count(entry.tokens))
            )
          )
        )
      )
    )
  )
}
AiContextMeter.propTypes = {
  used: PropTypes.number,
  limit: PropTypes.number,
  breakdown: PropTypes.arrayOf(
    PropTypes.shape({ label: PropTypes.string.isRequired, tokens: PropTypes.number.isRequired })
  ),
  className: PropTypes.string
}
