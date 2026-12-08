import { describe, expect, it } from 'vitest'
import { normalizeMarkdown } from '../normalize-markdown'

describe('normalizeMarkdown', () => {
  describe('money and other dollar signs stay plain', () => {
    it.each([
      '$5 and $10',
      'costs $20.',
      '$5-$10',
      'US$5 and US$6',
      '$HOME/$USER',
      String.raw`\$x\$`
    ])('%s', (source) => {
      expect(normalizeMarkdown(source)).toBe(source)
    })

    it('escapes dollar runs that open nothing', () => {
      expect(normalizeMarkdown('$$ - $$$')).toBe(String.raw`\$\$ - \$\$\$`)
    })
  })

  describe('math', () => {
    it('reads the single-dollar formula a model writes', () => {
      expect(normalizeMarkdown('Solve $x^5 - 15x^3 + 45x - 17 = 0$ first.')).toBe(
        'Solve $$ x^5 - 15x^3 + 45x - 17 = 0 $$ first.'
      )
    })

    it('keeps money beside a formula as text', () => {
      expect(normalizeMarkdown('$20 and $x$')).toBe('$20 and $$ x $$')
    })

    it('reads \\( \\) as inline math', () => {
      expect(normalizeMarkdown(String.raw`So \(a+b\) holds`)).toBe('So $$ a+b $$ holds')
    })

    it('reads \\[ \\] on one line as display math', () => {
      expect(normalizeMarkdown(String.raw`\[x^2\]`)).toBe('$$\nx^2\n$$')
    })

    it('reads \\[ \\] across several lines as display math', () => {
      expect(normalizeMarkdown('Where\n\\[\n\\frac{a}{b}\n\\]\nholds')).toBe(
        'Where\n$$\n\\frac{a}{b}\n$$\nholds'
      )
    })

    it('reads \\[ \\] mid-line as inline math only when it looks like math', () => {
      expect(normalizeMarkdown(String.raw`see \[1\]`)).toBe(String.raw`see \[1\]`)
      expect(normalizeMarkdown(String.raw`then \[x^2\] grows`)).toBe('then $$ x^2 $$ grows')
    })

    it('never reads \\[...\\](url) as math', () => {
      const source = String.raw`\[x^2\](https://example.com)`
      expect(normalizeMarkdown(source)).toBe(source)
    })

    it('shows $$x$$ alone on its line as display math', () => {
      expect(normalizeMarkdown('$$x$$')).toBe('$$\nx\n$$')
    })

    it('keeps $$x$$ in a sentence inline', () => {
      expect(normalizeMarkdown('Then $$x$$ here')).toBe('Then $$ x $$ here')
    })

    it('keeps the body of $$x^2 then $$ on the next line', () => {
      expect(normalizeMarkdown('$$x^2\n$$')).toBe('$$\nx^2\n$$')
    })

    it('keeps display math inside a list item', () => {
      expect(normalizeMarkdown('- $$x$$')).toBe('- $$\n  x\n  $$')
      expect(normalizeMarkdown('1. Item\n   \\[\n   a\n   \\]')).toBe('1. Item\n   $$\n   a\n   $$')
    })

    it('keeps display math inside a blockquote', () => {
      expect(normalizeMarkdown('> \\[\n> x^2\n> \\]')).toBe('> $$\n> x^2\n> $$')
    })

    it('keeps a pipe in a table cell formula from splitting the cell', () => {
      expect(normalizeMarkdown('| A |\n| --- |\n| $a|b$ |')).toBe(
        '| A |\n| --- |\n| $$ a\\vert{}b $$ |'
      )
    })

    it('keeps a URL inside a TeX argument in the formula', () => {
      expect(normalizeMarkdown(String.raw`$\href{https://example.com}{x}$`)).toBe(
        String.raw`$$ \href{https://example.com}{x} $$`
      )
    })

    it('pads the body so one ending in \\$ still closes', () => {
      expect(normalizeMarkdown(String.raw`$cost\$$`)).toBe(String.raw`$$ cost\$ $$`)
    })
  })

  describe('code, links and html are untouched', () => {
    it.each([
      '`$x$ and 2*3`',
      '``a `$x$` b``',
      '```\n$x$ 2*3\n```',
      '```python\nprint("$x$")',
      'Text\n\n    $x$ 2*3',
      '[link](https://example.com/?a=$b$)',
      '<https://example.com/$a$>',
      'see https://example.com/?a=$b$',
      '<span title="$a$">x</span>'
    ])('%s', (source) => {
      expect(normalizeMarkdown(source)).toBe(source)
    })
  })

  describe('unfinished math keeps its text', () => {
    it('escapes an unmatched $$ so the prose after it still renders', () => {
      expect(normalizeMarkdown('$$ then **bold**')).toBe(String.raw`\$\$ then **bold**`)
    })

    it('leaves a lone \\[ as written', () => {
      expect(normalizeMarkdown(String.raw`\[ lone`)).toBe(String.raw`\[ lone`)
    })

    it('leaves an unclosed $x^ as written', () => {
      expect(normalizeMarkdown('$x^')).toBe('$x^')
    })

    it('never pairs across a blank line', () => {
      expect(normalizeMarkdown('$$a\n\nb$$')).toBe('\\$\\$a\n\nb\\$\\$')
    })
  })

  describe('inline math written over several lines is put on one', () => {
    it.each([
      ['$$x=1\n$$, so **y**', '$$ x=1  $$, so **y**'],
      ['$$\nx\n$$ is **the** result.', '$$  x  $$ is **the** result.'],
      [String.raw`so \[` + '\nx^2\n' + String.raw`\] and **more**`, 'so $$  x^2  $$ and **more**'],
      [String.raw`- item \(` + '\n  x\n  ' + String.raw`\) end`, '- item $$  x  $$ end'],
      ['> so $$a +\n> b$$ end', '> so $$ a + b $$ end'],
      [String.raw`Sum \(a` + '\n' + String.raw`- b\) end`, 'Sum $$ a - b $$ end'],
      ['> so $$a +\r\n> b$$ end', '> so $$ a + b $$ end'],
      ['If a > b then $$c\n> d$$', 'If a > b then $$ c > d $$']
    ])('%j', (source, expected) => {
      expect(normalizeMarkdown(source)).toBe(expected)
    })

    it('drops a % comment that would swallow the joined lines', () => {
      const output = normalizeMarkdown(String.raw`\(a % note` + '\n' + String.raw`+ b\)`)
      expect(output).toContain('+ b')
      expect(output).not.toContain('note')
    })
  })

  describe('dollar signs in ordinary text', () => {
    it.each([
      'Put it in $HOME/${USER}/x',
      'Run $HOME/$(whoami) now',
      '$PWD/${FILE%.*}',
      'Price ($), Total ($)',
      '| Price ($) | Tax ($) |\n|---|---|\n| 1 | 2 |',
      'Costs $100 (in US$).',
      'It is $5, not 5$.',
      'Between $5 and 10$ per day',
      'Rate: $20/hour (paid in AU$).'
    ])('%j stays as written', (source) => {
      expect(normalizeMarkdown(source)).toBe(source)
    })

    it('still reads formulas that start with a digit', () => {
      expect(normalizeMarkdown('So $2n - 1$ and $3 - 1$ and $1, 2, 3$')).toBe(
        'So $$ 2n - 1 $$ and $$ 3 - 1 $$ and $$ 1, 2, 3 $$'
      )
    })

    it('still reads formulas holding brackets and pipes', () => {
      expect(normalizeMarkdown('$P(A | B)$ and $[0,1]$ and $(a,b)$ and $-x$ and $f(x)$.')).toBe(
        '$$ P(A | B) $$ and $$ [0,1] $$ and $$ (a,b) $$ and $$ -x $$ and $$ f(x) $$.'
      )
    })
  })

  describe('prose that mentions delimiters', () => {
    it.each([
      [
        'Use $$ for display and $$ for inline',
        String.raw`Use \$\$ for display and \$\$ for inline`
      ],
      ['Tiers: $$ (mid) or $$ (high)', String.raw`Tiers: \$\$ (mid) or \$\$ (high)`],
      [String.raw`Escape parens as \( and \) in sed`, String.raw`Escape parens as \( and \) in sed`]
    ])('%j is not math', (source, expected) => {
      expect(normalizeMarkdown(source)).toBe(expected)
    })

    it('still reads padded formulas', () => {
      expect(normalizeMarkdown('where $$ n $$ is, and $$ a + b $$ too')).toBe(
        'where $$  n  $$ is, and $$  a + b  $$ too'
      )
      expect(normalizeMarkdown(String.raw`so \( \sin x \) and \( x \text{ and } y \)`)).toBe(
        String.raw`so $$  \sin x  $$ and $$  x \text{ and } y  $$`
      )
    })
  })

  it('keeps pipe math from splitting a cell in a table without a leading pipe', () => {
    expect(normalizeMarkdown('a | b\n---|---\n$x|y$ | 2')).toBe(
      'a | b\n---|---\n$$ x\\vert{}y $$ | 2'
    )
  })

  it('never pairs across a blank line in CRLF text', () => {
    expect(normalizeMarkdown('$$ a\r\n\r\nb $$')).toBe('\\$\\$ a\r\n\r\nb \\$\\$')
  })

  describe('multiplication', () => {
    it('escapes 2*3 in prose only', () => {
      expect(normalizeMarkdown('2*3 and `2*3` and $2*3$')).toBe('2\\*3 and `2*3` and $$ 2*3 $$')
    })
  })
})
