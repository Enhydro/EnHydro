import PropTypes from 'prop-types'
import {
  createElement as h,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react'
import { baseProps, cx } from '../internal/part.js'

/** A horizontally scrolling row that offers an arrow toward whatever is out of view. */
export function SideScrollRow({
  label = 'row',
  layoutKey,
  wrapperClassName,
  arrowClassName,
  children,
  className,
  onScroll,
  ...props
}) {
  const row = useRef(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  const measure = useCallback(() => {
    const element = row.current
    if (!element) return
    const left = element.scrollLeft > 1
    const right = element.scrollLeft + element.clientWidth < element.scrollWidth - 1
    setEdges((now) => (now.left === left && now.right === right ? now : { left, right }))
  }, [])
  useLayoutEffect(measure, [measure, layoutKey])
  useEffect(() => {
    if (!globalThis.ResizeObserver) return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(row.current)
    return () => observer.disconnect()
  }, [measure])
  const arrow = (side, direction, glyph) =>
    edges[side]
      ? h(
          'button',
          {
            type: 'button',
            'aria-label': `Scroll ${label} ${side}`,
            'data-side': side,
            className: cx('ogad-scroll-arrow', arrowClassName),
            onClick: () =>
              row.current.scrollBy?.({
                left: direction * row.current.clientWidth * 0.8,
                behavior: 'smooth'
              })
          },
          glyph
        )
      : null
  return h(
    'div',
    { className: cx('ogad-side-scroll', wrapperClassName) },
    arrow('left', -1, '‹'),
    h(
      'div',
      {
        ...props,
        ref: row,
        className: cx('ogad-side-scroll-row', className),
        onScroll: (event) => {
          onScroll?.(event)
          measure()
        }
      },
      children
    ),
    arrow('right', 1, '›')
  )
}
SideScrollRow.propTypes = {
  label: PropTypes.string,
  layoutKey: PropTypes.string,
  wrapperClassName: PropTypes.string,
  arrowClassName: PropTypes.string,
  onScroll: PropTypes.func,
  ...baseProps
}
