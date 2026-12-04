import { useRender } from '@base-ui/react/use-render'
import PropTypes from 'prop-types'
import { forwardRef } from 'react'
import { cx, part } from '../../internal/part.js'

export const Card = forwardRef(function Card({ className, render, ...props }, ref) {
  return useRender({
    render,
    ref,
    defaultTagName: 'div',
    props: { 'data-slot': 'card', ...props, className: cx('ogad-card', className) }
  })
})
Card.propTypes = {
  className: PropTypes.string,
  render: PropTypes.oneOfType([PropTypes.element, PropTypes.func])
}
export const CardHeader = part('div', 'card-header', 'ogad-card-header')
export const CardTitle = part('h3', 'card-title', 'ogad-card-title')
export const CardDescription = part('p', 'card-description', 'ogad-card-description')
export const CardContent = part('div', 'card-content', 'ogad-card-content')
export const CardFooter = part('div', 'card-footer', 'ogad-card-footer')
