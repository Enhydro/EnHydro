import PropTypes from 'prop-types'
import { createContext, createElement as h, useContext, useMemo } from 'react'
import { cx } from '../../internal/part.js'

const TranscriptionCtx = createContext({ currentTime: 0, onSeek: undefined })

export function Transcription({ children, segments, currentTime = 0, onSeek, className, ...rest }) {
  const context = useMemo(() => ({ currentTime, onSeek }), [currentTime, onSeek])
  const content =
    typeof children === 'function'
      ? (segments ?? []).map((segment, index) => children(segment, index))
      : children
  return h(
    TranscriptionCtx.Provider,
    { value: context },
    h(
      'div',
      { ...rest, 'data-slot': 'transcription', className: cx('ogad-transcription', className) },
      content
    )
  )
}

Transcription.propTypes = {
  children: PropTypes.oneOfType([PropTypes.node, PropTypes.func]),
  segments: PropTypes.array,
  currentTime: PropTypes.number,
  onSeek: PropTypes.func,
  className: PropTypes.string
}

/** One phrase: lit while the playhead is inside it, and a button that seeks to its start. */
export function TranscriptionSegment({ segment, index, children, className, onClick, ...rest }) {
  const { currentTime, onSeek } = useContext(TranscriptionCtx)
  const active = currentTime >= segment.startSecond && currentTime < segment.endSecond
  const done = currentTime >= segment.endSecond
  return h(
    'button',
    {
      ...rest,
      type: 'button',
      'data-slot': 'transcription-segment',
      'data-index': index,
      'data-active': active ? 'true' : undefined,
      'data-done': done ? 'true' : undefined,
      'aria-current': active ? 'true' : undefined,
      className: cx('ogad-segment-text', className),
      onClick: (event) => {
        onClick?.(event)
        if (!event.defaultPrevented) onSeek?.(segment.startSecond)
      }
    },
    children ?? segment.text
  )
}
TranscriptionSegment.propTypes = {
  segment: PropTypes.shape({
    text: PropTypes.string.isRequired,
    startSecond: PropTypes.number.isRequired,
    endSecond: PropTypes.number.isRequired
  }).isRequired,
  index: PropTypes.number,
  children: PropTypes.node,
  className: PropTypes.string,
  onClick: PropTypes.func
}
