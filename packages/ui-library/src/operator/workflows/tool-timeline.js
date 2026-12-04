import PropTypes from 'prop-types'
import { Collapsible } from 'radix-ui'
import { createElement as h, useState } from 'react'
import { cx } from '../../internal/part.js'

// The gray marker beside a step that has content to show; a step still waiting has none.
function doneCheckpoint() {
  return h(
    'span',
    { 'data-checkpoint': 'done', 'aria-hidden': true, className: 'ogad-checkpoint' },
    h(
      'svg',
      { width: 8, height: 8, viewBox: '0 0 8 8' },
      h('circle', { cx: 4, cy: 4, r: 3, fill: 'currentColor' })
    )
  )
}

const STATE_LABELS = {
  working: 'Working',
  done: 'Done',
  stopped: 'Stopped',
  failed: 'Failed',
  'needs-attention': 'Needs attention'
}

function ThinkingEntry({ entry }) {
  const words =
    entry.render === undefined
      ? [
          h(
            'div',
            { key: 'title', className: 'ogad-timeline-note' },
            entry.streaming ? 'Thinking' : 'Reasoning'
          ),
          entry.text ? h('div', { key: 'text' }, entry.text) : null
        ]
      : entry.render
  return h(
    'div',
    { role: 'listitem', 'data-kind': 'thinking', className: 'ogad-timeline-entry' },
    entry.streaming ? null : doneCheckpoint(),
    words
  )
}
ThinkingEntry.propTypes = {
  entry: PropTypes.shape({
    streaming: PropTypes.bool,
    text: PropTypes.node,
    render: PropTypes.node
  }).isRequired
}

// A step with a result is a disclosure; every step is focusable, so its state can be read.
function ToolEntry({ entry }) {
  const name = entry.name ?? entry.label ?? ''
  const words = [
    h('span', {
      key: 'badge',
      'data-badge': entry.state,
      'aria-hidden': true,
      className: 'ogad-timeline-badge'
    }),
    h('span', { key: 'name' }, name),
    entry.description
      ? h('span', { key: 'description', className: 'ogad-timeline-note' }, entry.description)
      : null,
    entry.time ? h('span', { key: 'time', className: 'ogad-timeline-time' }, entry.time) : null
  ]
  const button = h(
    'button',
    {
      type: 'button',
      className: 'ogad-timeline-step',
      'aria-label': entry.ariaLabel ?? name,
      onClick: () => entry.onSelect?.()
    },
    words
  )
  // The same tree with or without a result, so a row keeps its element (and focus) when one arrives.
  const inert = entry.result ? {} : { 'aria-expanded': undefined, 'aria-controls': undefined }
  const step = h(
    Collapsible.Root,
    null,
    h(Collapsible.Trigger, { asChild: true, ...inert }, button),
    entry.result
      ? h(Collapsible.Content, { className: 'ogad-timeline-result' }, entry.result)
      : null
  )
  return h(
    'div',
    {
      role: 'listitem',
      'data-kind': 'tool',
      'data-state': entry.state,
      className: 'ogad-timeline-entry'
    },
    step
  )
}
ToolEntry.propTypes = {
  entry: PropTypes.shape({
    name: PropTypes.string,
    label: PropTypes.string,
    ariaLabel: PropTypes.string,
    state: PropTypes.string,
    description: PropTypes.node,
    time: PropTypes.node,
    result: PropTypes.node,
    onSelect: PropTypes.func
  }).isRequired
}

export function ToolTimeline({
  entries = [],
  items = [],
  state = 'done',
  label = 'Tool calls',
  stateLabels = STATE_LABELS,
  showCount = true,
  expanded,
  defaultExpanded = true,
  onExpandedChange,
  children,
  className,
  ...props
}) {
  const list = entries.length ? entries : items
  const [own, setOwn] = useState(defaultExpanded)
  const words = stateLabels[state] ?? STATE_LABELS[state]
  const steps = `${list.length} step${list.length === 1 ? '' : 's'}`
  return h(
    Collapsible.Root,
    {
      ...props,
      open: expanded ?? own,
      onOpenChange: (next) => {
        setOwn(next)
        onExpandedChange?.(next)
      },
      'data-slot': 'collapsible',
      'data-timeline-state': state,
      className: cx('ogad-timeline', className)
    },
    h(
      Collapsible.Trigger,
      {
        'data-slot': 'collapsible-trigger',
        className: 'ogad-timeline-trigger',
        // With no words and no count there is nothing to name: the caller owns the disclosure.
        hidden: !words && !showCount
      },
      words,
      showCount ? h('span', { className: 'ogad-timeline-note' }, steps) : null
    ),
    h(
      Collapsible.Content,
      { 'data-slot': 'collapsible-panel' },
      h(
        'div',
        { role: 'list', 'aria-label': label },
        children ??
          list.map((entry) =>
            h(entry.kind === 'thinking' ? ThinkingEntry : ToolEntry, { key: entry.id, entry })
          )
      )
    )
  )
}
ToolTimeline.propTypes = {
  entries: PropTypes.arrayOf(
    PropTypes.shape({ id: PropTypes.string.isRequired, kind: PropTypes.string })
  ),
  items: PropTypes.arrayOf(
    PropTypes.shape({ id: PropTypes.string.isRequired, kind: PropTypes.string })
  ),
  state: PropTypes.oneOf(Object.keys(STATE_LABELS)),
  label: PropTypes.string,
  stateLabels: PropTypes.objectOf(PropTypes.string),
  showCount: PropTypes.bool,
  expanded: PropTypes.bool,
  defaultExpanded: PropTypes.bool,
  onExpandedChange: PropTypes.func,
  children: PropTypes.node,
  className: PropTypes.string
}
