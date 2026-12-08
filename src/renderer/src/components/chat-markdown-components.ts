import React from 'react'
import { safeChatExternalUrl } from '@offgrid/sync'
import { openChatLink } from '@renderer/lib/chat-link'
import { useActiveConversationId } from '@renderer/lib/active-conversation'
import type { Components } from 'react-markdown'

const element = React.createElement

/** What a Markdown anchor may carry onto the page; react-markdown's `node` is never forwarded. */
export interface ChatMarkdownLinkProps {
  href?: string
  children?: React.ReactNode
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'data-footnote-ref'?: boolean | string
  'data-footnote-backref'?: boolean | string
}

function isFootnoteLink(props: Readonly<ChatMarkdownLinkProps>): boolean {
  const reference = props['data-footnote-ref']
  const backReference = props['data-footnote-backref']
  return (
    (reference !== undefined && reference !== false) ||
    (backReference !== undefined && backReference !== false)
  )
}

/** A footnote reference or back-reference moves within the message; it never opens a page. */
function FootnoteLink(props: Readonly<ChatMarkdownLinkProps>): React.JSX.Element {
  const { href } = props
  return element(
    'a',
    {
      href,
      id: props.id,
      'aria-label': props['aria-label'],
      'aria-describedby': props['aria-describedby'],
      'data-footnote-ref': props['data-footnote-ref'],
      'data-footnote-backref': props['data-footnote-backref'],
      className: 'text-green-500 underline',
      onClick: (event: React.MouseEvent) => {
        event.preventDefault()
        if (href?.startsWith('#')) document.getElementById(href.slice(1))?.scrollIntoView()
      }
    },
    props.children
  )
}

function ExternalChatLink({
  href,
  children
}: Readonly<{ href?: string; children?: React.ReactNode }>): React.JSX.Element {
  const conversationId = useActiveConversationId()
  return element(
    'a',
    {
      href: safeChatExternalUrl(href) ?? undefined,
      className: 'text-green-500 underline',
      onClick: (event: React.MouseEvent) => {
        event.preventDefault()
        openChatLink(href, conversationId)
      }
    },
    children
  )
}

export function ChatMarkdownLink(props: Readonly<ChatMarkdownLinkProps>): React.JSX.Element {
  if (isFootnoteLink(props)) return element(FootnoteLink, props)
  return element(ExternalChatLink, { href: props.href }, props.children)
}

function classNames(...names: ReadonlyArray<string | undefined>): string {
  return names.filter(Boolean).join(' ')
}

function hasClass(className: string | undefined, name: string): boolean {
  return className?.split(/\s+/).includes(name) ?? false
}

/** The props a heading or list keeps from react-markdown: footnotes and task lists need them. */
interface BlockProps {
  children?: React.ReactNode
  id?: string
  className?: string
  /** The first number of an ordered list that carries on from an earlier one. */
  start?: number
}

type BlockComponent = (props: Readonly<BlockProps>) => React.JSX.Element

function heading(
  tag: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6',
  className: string,
  fontWeight: number
): BlockComponent {
  return ({ children, id, className: markdownClassName }) =>
    element(
      tag,
      { id, className: classNames(className, markdownClassName), style: { fontWeight } },
      children
    )
}

function list(tag: 'ul' | 'ol', className: string, marker: string): BlockComponent {
  return ({ children, className: markdownClassName, start }) => {
    const isTaskList = hasClass(markdownClassName, 'contains-task-list')
    return element(
      tag,
      {
        start,
        className: classNames(
          isTaskList ? 'mb-2 space-y-1 pl-1 last:mb-0' : className,
          markdownClassName
        ),
        style: { listStyleType: isTaskList ? 'none' : marker }
      },
      children
    )
  }
}

export const chatMarkdownComponents: Components = {
  h1: heading('h1', 'mb-2 mt-3 text-base font-bold text-neutral-100 first:mt-0', 700),
  h2: heading('h2', 'mb-1.5 mt-3 text-sm font-bold text-neutral-100 first:mt-0', 700),
  h3: heading('h3', 'mb-1 mt-2.5 text-sm font-semibold text-neutral-200 first:mt-0', 600),
  h4: heading('h4', 'mb-1 mt-2 text-sm font-semibold text-neutral-200 first:mt-0', 600),
  h5: heading('h5', 'mb-1 mt-2 text-[0.95em] font-semibold text-neutral-300 first:mt-0', 600),
  h6: heading('h6', 'mb-1 mt-2 text-[0.9em] font-semibold text-neutral-400 first:mt-0', 600),
  p: ({ children }) => element('p', { className: 'mb-2 last:mb-0' }, children),
  ul: list('ul', 'mb-2 list-disc space-y-1 pl-5 last:mb-0', 'disc'),
  ol: list('ol', 'mb-2 list-decimal space-y-1 pl-5 last:mb-0', 'decimal'),
  li: ({ children, id, className }) =>
    element(
      'li',
      {
        id,
        className: classNames('pl-0.5', className),
        style: hasClass(className, 'task-list-item') ? { listStyleType: 'none' } : undefined
      },
      children
    ),
  blockquote: ({ children }) =>
    element(
      'blockquote',
      { className: 'my-2 border-l-2 border-neutral-700 pl-3 text-neutral-400' },
      children
    ),
  strong: ({ children }) =>
    element(
      'strong',
      { className: 'font-bold text-neutral-100', style: { fontWeight: 700 } },
      children
    ),
  mark: ({ children }) =>
    element(
      'mark',
      {
        className: 'rounded-sm bg-amber-400/30 px-0.5',
        style: { color: 'inherit' }
      },
      children
    ),
  hr: () => element('hr', { className: 'my-3 border-neutral-800' }),
  a: ChatMarkdownLink,
  code: ({ children }) =>
    element(
      'code',
      { className: 'font-mono text-[0.9em] bg-neutral-800/60 rounded px-1 py-0.5' },
      children
    ),
  // The block draws one box; the code inside it must not box each line again.
  pre: ({ children }) =>
    element(
      'pre',
      {
        className:
          'my-2 overflow-x-auto rounded bg-neutral-800/60 px-2.5 py-2 last:mb-0 [&>code]:block [&>code]:bg-transparent [&>code]:p-0'
      },
      children
    ),
  table: ({ children }) =>
    element(
      'div',
      { className: 'my-2 max-w-full overflow-x-auto last:mb-0' },
      element('table', { className: 'w-full border-collapse text-left text-[0.95em]' }, children)
    ),
  th: ({ children, style }) =>
    element(
      'th',
      {
        className: 'border-b border-neutral-700 px-2.5 py-1.5 font-semibold text-neutral-100',
        style: { fontWeight: 600, ...style }
      },
      children
    ),
  td: ({ children, style }) =>
    element(
      'td',
      { className: 'border-b border-neutral-800 px-2.5 py-1.5 align-top', style },
      children
    )
}
