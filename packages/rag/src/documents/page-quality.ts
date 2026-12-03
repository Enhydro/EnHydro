// Whether a page's text layer is usable, or the page should be read by OCR instead. A scanned page
// has no text at all; a PDF with broken font maps (common with Indic fonts) has text that is mostly
// replacement characters, private-use glyphs or `(cid:N)` codes. Pure.

const MIN_CHARACTERS = 30;
const MAX_GARBAGE_SHARE = 0.3;

export function pageNeedsOcr(text: string): boolean {
  const visible = text.replace(/\s+/g, '');
  if (visible.length < MIN_CHARACTERS) return true;
  let garbage = 0;
  for (const ch of visible) {
    const code = ch.codePointAt(0)!;
    if (code === 0xfffd || (code >= 0xe000 && code <= 0xf8ff) || code < 0x20) garbage++;
  }
  for (const match of visible.matchAll(/\(cid:\d+\)/g)) garbage += match[0].length;
  return garbage / visible.length > MAX_GARBAGE_SHARE;
}
