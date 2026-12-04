import PropTypes from 'prop-types'
import { createElement as h, useEffect, useState } from 'react'
import { cx } from '../../internal/part.js'

function Amplitudes({ subscribe }) {
  const [levels, setLevels] = useState([])
  useEffect(() => subscribe((next) => setLevels(Array.from(next))), [subscribe])
  return h(
    'div',
    { 'aria-hidden': true, 'data-slot': 'voice-capture-meter', className: 'ogad-voice-meter' },
    levels.slice(-48).map((level, index) =>
      h('span', {
        key: index,
        style: { height: `${Math.max(8, Math.min(1, level) * 100)}%` }
      })
    )
  )
}

Amplitudes.propTypes = { subscribe: PropTypes.func.isRequired }

function formatElapsed(ms) {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function ModePicker({ mode, labels, onChange }) {
  return h(
    'div',
    { role: 'group', 'aria-label': 'Voice turn mode', className: 'ogad-voice-modes' },
    Object.entries(labels).map(([id, label]) =>
      h(
        'button',
        {
          key: id,
          type: 'button',
          'aria-pressed': id === mode,
          onClick: () => onChange(id),
          className: 'ogad-chip'
        },
        label
      )
    )
  )
}

ModePicker.propTypes = {
  mode: PropTypes.string,
  labels: PropTypes.objectOf(PropTypes.string).isRequired,
  onChange: PropTypes.func.isRequired
}

/** The voice input surface: the caller's record control, the state in words, a live meter and, when
 * the caller can change it, the turn mode picker. */
export function VoiceCapture({
  phase = 'idle',
  message,
  interimTranscript,
  elapsedMs = 0,
  subscribeAmplitudes,
  mode,
  onModeChange,
  modeLabels,
  // The record control is the caller's, so its wording is too.
  labels: _labels,
  primaryControl,
  children,
  className,
  ...rest
}) {
  return h(
    'div',
    {
      ...rest,
      'data-slot': 'voice-capture',
      'data-phase': phase,
      'data-mode': mode,
      className: cx('ogad-voice', className)
    },
    h(
      'div',
      { className: 'ogad-row' },
      primaryControl,
      h(
        'p',
        {
          'data-slot': 'voice-capture-message',
          role: phase === 'error' || phase === 'no-speech' ? 'alert' : 'status',
          className: 'ogad-grow'
        },
        message
      ),
      elapsedMs > 0
        ? h(
            'span',
            { 'data-slot': 'voice-capture-elapsed', className: 'ogad-voice-elapsed' },
            formatElapsed(elapsedMs)
          )
        : null,
      onModeChange && modeLabels
        ? h(ModePicker, { mode, labels: modeLabels, onChange: onModeChange })
        : null
    ),
    subscribeAmplitudes ? h(Amplitudes, { subscribe: subscribeAmplitudes }) : null,
    interimTranscript ? h('p', { 'aria-label': 'Interim transcript' }, interimTranscript) : null,
    children
  )
}
VoiceCapture.propTypes = {
  phase: PropTypes.string,
  message: PropTypes.node,
  interimTranscript: PropTypes.node,
  elapsedMs: PropTypes.number,
  subscribeAmplitudes: PropTypes.func,
  mode: PropTypes.string,
  onModeChange: PropTypes.func,
  modeLabels: PropTypes.objectOf(PropTypes.string),
  labels: PropTypes.objectOf(PropTypes.string),
  primaryControl: PropTypes.node,
  children: PropTypes.node,
  className: PropTypes.string
}
