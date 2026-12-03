export * from '../../operator/coss/command.js'
import { createElement as h } from 'react'
export function CommandShortcut({ children, className = '', ...rest }) { return h('span', { className, ...rest }, children) }
export function CommandSeparator({ className = '', ...rest }) { return h('hr', { className, ...rest }) }
