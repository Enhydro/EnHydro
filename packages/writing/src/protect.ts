// Text that is never checked: URLs, emails, @handles, #tags, code, Markdown syntax. Their letter
// runs aren't prose, and a squiggle there is a false flag. Offsets are into the text given.

const INLINE_RE = new RegExp(
  [
    '`+[^`\\n]+?`+', // inline code (any backtick run)
    '</?[a-zA-Z][^>\\n]*>', // HTML tags (opening and closing) and <autolinks>
    '\\[\\[[^\\]\\n]*\\]\\]', // [[wikilinks]] and ![[embeds]]
    '\\]\\([^)\\s]*(?:\\s+"[^"]*")?\\)', // the (url "title") half of a Markdown link or image
    '^\\s*\\[[^\\]\\n]+\\]:\\s*\\S+.*$', // [ref]: url
    'https?://\\S+', // scheme URLs
    'www\\.\\S+', // www URLs
    '[^\\s@()<>]+@[^\\s@()<>]+\\.[^\\s@()<>]+', // emails
    '\\b[a-zA-Z0-9-]+(?:\\.[a-zA-Z0-9-]+)*\\.(?:com|org|net|io|co|is|ai|dev|app|gov|edu|xyz|me|so|sh|in|uk|us|de|fr)\\b', // bare domains
    '\\b[\\w-]+\\.(?:c|h|cc|cpp|hpp|m|mm|ts|tsx|js|jsx|mjs|cjs|json|jsonl|md|mdx|py|rs|go|swift|kt|java|rb|php|sh|zsh|yml|yaml|toml|ini|cfg|conf|txt|log|csv|tsv|pdf|png|jpe?g|gif|svg|webp|heic|mp4|mov|wav|mp3|m4a|pptx?|docx?|xlsx?|zip|tar|gz|dmg|apk|ipa|exe|msi|gguf|onnx|bin|safetensors|html?|css|scss|sql|db|sqlite|lock|env|plist|xml|wasm)\\b', // file names
    '[a-zA-Z]:\\\\\\S+|(?:~|\\.{1,2})?/[\\w.-]+(?:/[\\w.-]+)+', // file paths
    '(?<![\\w&])[@#][\\p{L}\\p{N}_][\\p{L}\\p{N}_./-]*', // @handles and #tags
    '\\^[a-zA-Z0-9-]+$', // Obsidian block ids
    '\\$[^$\\n]+\\$', // inline math
    '^\\s{0,3}>\\s*\\[![\\w-]+\\][+-]?', // callout markers
    '&[a-zA-Z]+;|&#\\d+;' // HTML entities
  ].join('|'),
  'gmu'
)

/** Inline spans that are never checked. Pure. */
export function protectedRanges(text: string): [number, number][] {
  const out: [number, number][] = []
  for (const m of text.matchAll(INLINE_RE)) {
    const start = m.index ?? 0
    if (m[0].length) out.push([start, start + m[0].length])
  }
  return out
}

/**
 * Multi-line regions that are never checked: YAML frontmatter at the top, fenced code (``` and
 * ~~~), math blocks ($$), HTML comments and Markdown tables' separator rows. Offsets cover whole
 * lines. Pure.
 */
export function protectedBlocks(text: string): [number, number][] {
  const out: [number, number][] = []
  const fm = /^---\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/.exec(text)
  if (fm) out.push([0, fm[0].length])

  let open: { start: number; fence: string } | null = null
  let pos = 0
  for (const line of text.split('\n')) {
    const lineEnd = pos + line.length
    if (fm && pos < fm[0].length) {
      pos = lineEnd + 1
      continue
    }
    const t = line.trimStart()
    if (open) {
      if (t.startsWith(open.fence) && t.slice(open.fence.length).trim() === '') {
        out.push([open.start, lineEnd])
        open = null
      }
    } else {
      const m = /^(`{3,}|~{3,}|\$\$)/.exec(t)
      if (m) {
        // `$$ x $$` on one line closes itself
        if (m[1] === '$$' && t.length > 2 && t.trimEnd().endsWith('$$') && t.trim() !== '$$') {
          out.push([pos, lineEnd])
        } else {
          open = { start: pos, fence: m[1] }
        }
      } else if (isTableSeparatorRow(t)) {
        out.push([pos, lineEnd])
      }
    }
    pos = lineEnd + 1
  }
  if (open) out.push([open.start, text.length]) // unclosed fence runs to the end
  for (const m of text.matchAll(/<!--[\s\S]*?(?:-->|$)/g)) {
    const start = m.index ?? 0
    out.push([start, start + m[0].length])
  }
  return out
}

function isTableSeparatorRow(t: string): boolean {
  let s = t.trim()
  if (s.startsWith('|')) s = s.slice(1)
  if (s.endsWith('|')) s = s.slice(0, -1)
  if (!s.includes('-')) return false
  return s.split('|').every((cell) => /^:?-{3,}:?$/.test(cell.trim()))
}
