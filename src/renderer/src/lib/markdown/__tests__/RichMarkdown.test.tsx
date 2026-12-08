// @vitest-environment jsdom

import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chatMarkdownComponents } from '@renderer/components/chat-markdown-components'
import { RichMarkdown } from '../RichMarkdown'

function renderMarkdown(content: string): HTMLElement {
  return render(<RichMarkdown content={content} components={chatMarkdownComponents} />).container
}

describe('<RichMarkdown/>', () => {
  beforeEach(() => {
    ;(Element.prototype as unknown as { scrollIntoView: () => void }).scrollIntoView = vi.fn()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  describe('math', () => {
    it.each([
      ['single dollars', 'Solve $x^5 - 15x^3 + 45x - 17 = 0$ now'],
      ['double dollars in a sentence', 'Then $$x^2$$ here'],
      ['parentheses', String.raw`So \(a+b\) holds`],
      ['brackets in a sentence', String.raw`then \[x^2\] grows`]
    ])('renders %s as inline math', (_name, content) => {
      const container = renderMarkdown(content)
      expect(container.querySelector('.katex')).not.toBeNull()
      expect(container.querySelector('.katex-display')).toBeNull()
    })

    it.each([
      ['double dollars on their own line', 'Where\n$$x^2$$\nholds'],
      ['brackets on their own lines', 'Where\n\\[\n\\frac{a}{b}\n\\]\nholds'],
      ['a math fence', '```math\nx^2\n```'],
      ['a latex fence', '```latex\n\\frac{a}{b}\n```'],
      ['a latex fence holding $$', '```LaTeX\n$$\\sqrt{2}$$\n```']
    ])('renders %s as display math', (_name, content) => {
      const container = renderMarkdown(content)
      expect(container.querySelector('.katex-display')).not.toBeNull()
      expect(container.querySelector('pre')).toBeNull()
    })

    it('keeps the sentences around display math', () => {
      const container = renderMarkdown('Where\n$$x^2$$\nholds')
      expect(container.textContent).toContain('Where')
      expect(container.textContent).toContain('holds')
    })

    it('keeps display math inside its list item and blockquote', () => {
      const container = renderMarkdown('- $$x$$\n\n> \\[\n> y\n> \\]')
      expect(container.querySelector('li .katex-display')).not.toBeNull()
      expect(container.querySelector('blockquote .katex-display')).not.toBeNull()
    })

    it('keeps a LaTeX document fence as code', () => {
      const container = renderMarkdown(
        '```latex\n\\documentclass{article}\n\\begin{document}\nHi\n\\end{document}\n```'
      )
      expect(container.querySelector('pre code')?.textContent).toContain('\\documentclass')
      expect(container.querySelector('.katex')).toBeNull()
    })

    it('keeps an unfinished latex fence as code', () => {
      const container = renderMarkdown('```latex\n\\frac{a}{b}')
      expect(container.querySelector('pre code')?.textContent).toContain('\\frac{a}{b}')
      expect(container.querySelector('.katex')).toBeNull()
    })

    it('shows invalid TeX as its source without throwing', () => {
      const container = renderMarkdown('Bad $\\frac{a}{$ and \\(\\undefinedcommand{x}\\)')
      expect(container.textContent).toContain('\\undefinedcommand{x}')
    })

    it('keeps all the text of unfinished math', () => {
      const container = renderMarkdown('Start $$ then **bold** and $x^')
      expect(container.textContent).toBe('Start $$ then bold and $x^')
      expect(container.querySelector('strong')?.textContent).toBe('bold')
    })

    it('leaves money as text', () => {
      const container = renderMarkdown('It costs $5 and $10.')
      expect(container.textContent).toBe('It costs $5 and $10.')
      expect(container.querySelector('.katex')).toBeNull()
    })

    it('leaves code holding dollars as code', () => {
      const container = renderMarkdown('Run `echo $x$` then\n\n```sh\necho $HOME $x$\n```')
      expect(container.querySelector('.katex')).toBeNull()
      expect(container.querySelector('pre code')?.textContent).toContain('echo $HOME $x$')
    })

    it('does not make a link from \\href', () => {
      const container = renderMarkdown(String.raw`$\href{https://example.com}{x}$`)
      expect(container.querySelector('a')).toBeNull()
    })
  })

  describe('highlight', () => {
    it('marks ==text== including formatting inside it', () => {
      const container = renderMarkdown('Read ==this **part** now== please')
      const mark = container.querySelector('mark')
      expect(mark?.textContent).toBe('this part now')
      expect(mark?.querySelector('strong')?.textContent).toBe('part')
    })

    it.each(['if x==1 and y==2', 'a == b', '`==code==`'])('leaves %s unmarked', (content) => {
      expect(renderMarkdown(content).querySelector('mark')).toBeNull()
    })
  })

  describe('GitHub-flavoured Markdown', () => {
    it('renders headings, strikethrough, task lists and tables', () => {
      const container = renderMarkdown(
        [
          '# One',
          '#### Four',
          '###### Six',
          '~~gone~~',
          '',
          '- [x] done',
          '- [ ] todo',
          '',
          '| A | B |',
          '| --- | --- |',
          '| 1 | 2 |'
        ].join('\n')
      )
      expect(container.querySelector('h1')?.textContent).toBe('One')
      expect(container.querySelector('h4')?.textContent).toBe('Four')
      expect(container.querySelector('h6')?.textContent).toBe('Six')
      expect(container.querySelector('del')?.textContent).toBe('gone')
      const boxes = container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
      expect([...boxes].map((box) => box.checked)).toEqual([true, false])
      const taskList = container.querySelector('ul')
      expect(taskList?.className).toContain('contains-task-list')
      expect(taskList?.style.listStyleType).toBe('none')
      expect(container.querySelector('table td')?.textContent).toBe('1')
    })

    it('scrolls to a footnote instead of opening it as a link', () => {
      const openUrl = vi.fn()
      const openExternal = vi.fn()
      Object.defineProperty(window, 'api', {
        configurable: true,
        value: { openExternal, browser: { openUrl } }
      })
      const container = renderMarkdown('A claim[^1].\n\n[^1]: The source.')
      const reference = container.querySelector<HTMLAnchorElement>('a[data-footnote-ref]')
      expect(reference).not.toBeNull()
      const targetId = reference!.getAttribute('href')!.slice(1)
      const target = document.getElementById(targetId)
      expect(target?.textContent).toContain('The source.')

      fireEvent.click(reference!)

      expect(target!.scrollIntoView).toHaveBeenCalled()
      expect(openUrl).not.toHaveBeenCalled()
      expect(openExternal).not.toHaveBeenCalled()
      expect(container.querySelector('a[data-footnote-backref]')?.getAttribute('aria-label')).toBe(
        'Back to reference 1'
      )
      expect(container.querySelector('h2.sr-only')).not.toBeNull()
    })

    it('gives each message its own footnote ids', () => {
      const first = renderMarkdown('One[^1].\n\n[^1]: First.')
      const second = renderMarkdown('Two[^1].\n\n[^1]: Second.')
      const firstId = first.querySelector('a[data-footnote-ref]')?.getAttribute('href')
      const secondId = second.querySelector('a[data-footnote-ref]')?.getAttribute('href')
      expect(firstId).toBeTruthy()
      expect(firstId).not.toBe(secondId)
    })
  })

  it('keeps the paragraphs after inline math written over several lines', () => {
    const container = renderMarkdown('so \\[\nx^2\n\\] and **more**\n\nlast **para**')
    expect(container.querySelectorAll('.katex')).toHaveLength(1)
    expect(container.querySelector('.katex-error')).toBeNull()
    expect(container.querySelectorAll('strong')).toHaveLength(2)
  })

  it('carries a numbered list on after display math', () => {
    const lists = renderMarkdown('1. a\n\n$$x$$\n\n2. b').querySelectorAll('ol')
    expect(lists).toHaveLength(2)
    expect(lists[1]?.getAttribute('start')).toBe('2')
  })

  it('shows literal content without math or highlight', () => {
    const container = render(
      <RichMarkdown variant="literal" content={'run \\(foo\\) $x$ ==y== **b**'} />
    ).container
    expect(container.querySelector('.katex')).toBeNull()
    expect(container.querySelector('mark')).toBeNull()
    expect(container.querySelector('strong')?.textContent).toBe('b')
    expect(container.textContent).toContain('$x$')
    expect(container.textContent).toContain('==y==')
  })

  it('never runs raw HTML', () => {
    const container = renderMarkdown(
      'Hi <script>window.hacked = true</script>\n\n<img src="x" onerror="window.hacked = true">'
    )
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
  })
})
