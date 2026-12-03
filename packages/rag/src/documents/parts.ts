// Text without pages (Word, plain text, pasted text, transcripts) cut at paragraph boundaries into
// labelled parts, so it can be indexed and cited like pages. Pure; shared by desktop and mobile.

import type { DocumentPage } from './ports';

/** Text without pages is cut into parts of about this size. */
const PART_CHARS = 4_000;

/** Text without pages, cut at paragraph boundaries into labelled parts. */
export function textParts(text: string): DocumentPage[] {
  const parts: DocumentPage[] = []
  let current = ''
  const push = (): void => {
    if (!current.trim()) return
    const n = parts.length + 1
    // Text that was never on a page is never a scan: OCR has nothing to read, however short it is.
    parts.push({ page: n, label: `part ${n}`, text: current.trim(), needsOcr: false })
    current = ''
  }
  for (const paragraph of text.replace(/\r\n?/g, '\n').split(/\n\s*\n/)) {
    if (current && current.length + paragraph.length > PART_CHARS) push()
    if (paragraph.length > PART_CHARS * 2) {
      // A single huge paragraph (minified JSON, one-line exports) is cut into fixed parts.
      for (let i = 0; i < paragraph.length; i += PART_CHARS) {
        current = paragraph.slice(i, i + PART_CHARS)
        push()
      }
      continue
    }
    current = current ? `${current}\n\n${paragraph}` : paragraph
  }
  push()
  return parts
}

