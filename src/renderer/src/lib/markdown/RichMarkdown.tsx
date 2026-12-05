import 'katex/dist/katex.min.css'
import './markdown.css'
import { preprocessChatMarkdown } from '@offgrid/sync'
import { useId, useMemo } from 'react'
import ReactMarkdown, { type Components, type Options, type UrlTransform } from 'react-markdown'
import rehypeKatex from 'rehype-katex'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { normalizeMarkdown } from './normalize-markdown'
import { remarkHighlight } from './remark-highlight'
import { remarkLatexFence } from './remark-latex-fence'

type PluginList = NonNullable<Options['remarkPlugins']>

const REMARK_PLUGINS: PluginList = [
  remarkGfm,
  remarkBreaks,
  [remarkMath, { singleDollarTextMath: false }],
  remarkHighlight,
  remarkLatexFence
]

const LITERAL_REMARK_PLUGINS: PluginList = [remarkGfm, remarkBreaks]

const REHYPE_PLUGINS: NonNullable<Options['rehypePlugins']> = [
  [rehypeKatex, { trust: false, errorColor: 'currentColor', maxSize: 50 }]
]

interface RichMarkdownProps {
  content: string
  /** `literal` is for text no one wrote as Markdown math, such as tool output. */
  variant?: 'rich' | 'literal'
  components?: Components
  urlTransform?: UrlTransform
  /** Run after the shared plugins, e.g. linking bare domains in the user's own messages. */
  extraRemarkPlugins?: PluginList
}

/** The one Markdown setup for chat and Board text: GFM, plus highlight and math unless literal. */
export function RichMarkdown({
  content,
  variant = 'rich',
  components,
  urlTransform,
  extraRemarkPlugins
}: Readonly<RichMarkdownProps>): React.JSX.Element {
  const clobberPrefix = `${useId().replace(/\W/g, '')}-`
  const literal = variant === 'literal'
  const prepared = useMemo(
    () => (literal ? preprocessChatMarkdown(content) : normalizeMarkdown(content)),
    [content, literal]
  )
  const remarkPlugins = useMemo(() => {
    const shared = literal ? LITERAL_REMARK_PLUGINS : REMARK_PLUGINS
    return extraRemarkPlugins ? [...shared, ...extraRemarkPlugins] : shared
  }, [extraRemarkPlugins, literal])
  return (
    <ReactMarkdown
      remarkPlugins={remarkPlugins}
      rehypePlugins={literal ? undefined : REHYPE_PLUGINS}
      remarkRehypeOptions={{ clobberPrefix }}
      components={components}
      urlTransform={urlTransform}
    >
      {prepared}
    </ReactMarkdown>
  )
}
