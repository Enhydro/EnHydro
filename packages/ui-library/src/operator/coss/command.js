import { createContext, createElement as h, forwardRef, useContext } from 'react'

const CommandCtx = createContext({ items: [], value: '', onValueChange: undefined })
const GroupCtx = createContext({ items: [] })

export function Command({ items = [], value = '', onValueChange, children, className = '', ...rest }) {
  return h(
    CommandCtx.Provider,
    { value: { items, value, onValueChange } },
    h('div', { 'data-slot': 'command', className, ...rest }, children)
  )
}

export function CommandDialog({ open, children }) {
  if (open === false) return null
  return h('div', { role: 'dialog', 'aria-label': 'Search Off Grid AI', 'data-slot': 'command-dialog' }, children)
}

export function CommandDialogPopup({ children, className = '', ...rest }) {
  return h('div', { 'data-slot': 'command-dialog-popup', className, ...rest }, children)
}

export function CommandDialogTitle({ children, className = '', ...rest }) {
  return h('h2', { className, ...rest }, children)
}

export const CommandDialogPrimitive = {
  Root: CommandDialog,
  Popup: CommandDialogPopup,
  Title: CommandDialogTitle,
  Description: ({ children, ...rest }) => h('p', rest, children),
  Backdrop: ({ className = '', ...rest }) => h('div', { className, ...rest }),
  Portal: ({ children }) => h('div', null, children),
  Viewport: ({ children, className = '', ...rest }) => h('div', { className, ...rest }, children)
}

export const CommandInput = forwardRef(function CommandInput({ onValueChange, onChange, className = '', ...rest }, ref) {
  const ctx = useContext(CommandCtx)
  return h('input', {
    ref,
    type: 'text',
    role: 'combobox',
    value: ctx.value ?? '',
    className,
    onChange: (e) => {
      onChange?.(e)
      onValueChange?.(e.target.value)
      ctx.onValueChange?.(e.target.value, { reason: 'input-change' })
    },
    ...rest
  })
})

export function CommandList({ children, className = '', ...rest }) {
  const { items } = useContext(CommandCtx)
  const content =
    typeof children === 'function'
      ? (items || []).map((group, idx) => {
          const rendered = children(group, idx)
          return rendered
        })
      : children
  return h('div', { role: 'listbox', className, ...rest }, content)
}

export function CommandPanel({ children, className = '', ...rest }) {
  return h('div', { className, ...rest }, children)
}

export function CommandGroup({ items = [], children, className = '', ...rest }) {
  return h(
    GroupCtx.Provider,
    { value: { items } },
    h('div', { role: 'group', className, ...rest }, children)
  )
}

export function CommandCollection({ children }) {
  const { items } = useContext(GroupCtx)
  if (typeof children === 'function') {
    return h('div', null, (items || []).map((item, idx) => children(item, idx)))
  }
  return h('div', null, children)
}

export function CommandGroupLabel({ children, className = '', ...rest }) {
  return h('div', { className, ...rest }, children)
}

export function CommandItem({ children, value, onSelect, onClick, className = '', ...rest }) {
  return h(
    'button',
    {
      type: 'button',
      role: 'option',
      className,
      onClick: (e) => {
        onClick?.(e)
        onSelect?.(value)
      },
      ...rest
    },
    children
  )
}

export function CommandEmpty({ children, className = '', ...rest }) {
  const { items } = useContext(CommandCtx)
  const total = (items || []).reduce((acc, g) => acc + (g?.items?.length ?? 0), 0)
  if (total > 0) return null
  return h('div', { className, ...rest }, children)
}

export function CommandFooter({ children, className = '', ...rest }) {
  return h('div', { className, ...rest }, children)
}
