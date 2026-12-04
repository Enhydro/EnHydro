import { Progress as Base } from '@base-ui/react/progress'
import PropTypes from 'prop-types'
import { createElement as h, forwardRef } from 'react'
import { cx, part } from '../../internal/part.js'

export const ProgressTrack = part(Base.Track, 'progress-track', 'ogad-progress-track')
export const ProgressIndicator = part(
  Base.Indicator,
  'progress-indicator',
  'ogad-progress-indicator'
)

/** A progress bar. With no children it draws its own track; a null value is indeterminate. */
export const Progress = forwardRef(function Progress(
  { value = 0, className, children, ...props },
  ref
) {
  return h(
    Base.Root,
    { ...props, ref, value, 'data-slot': 'progress', className: cx('ogad-progress', className) },
    children ?? h(ProgressTrack, null, h(ProgressIndicator))
  )
})
Progress.propTypes = {
  value: PropTypes.number,
  className: PropTypes.string,
  children: PropTypes.node
}
