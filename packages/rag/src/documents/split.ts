// Split a document's pages into passages. The splitting itself is LangChain's recursive character
// splitter (what AnythingLLM and Open WebUI use): headings and paragraphs first, then lines,
// sentences, words. We add what the splitter does not know about: pages and headings are kept on
// every passage, and each passage carries a short "file › heading › page" header that both keyword
// search and embeddings see (the cheap form of Anthropic's contextual retrieval). Pure.

import { MarkdownTextSplitter, RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import type { DocumentChunk, DocumentPage } from './ports';

/** ~900 chars ≈ 220 tokens: under MiniLM's 256-token limit, large enough to answer from. */
export const CHUNK_CHARS = 900;
export const CHUNK_OVERLAP = 150;
const MIN_CHUNK_CHARS = 40;

// Twelfths of a token keep the 1.5 and 4 characters/token estimates exact before rounding.
const CJK = /[\p{Script=Han}\p{Script_Extensions=Hiragana}\p{Script_Extensions=Katakana}\p{Script=Hangul}]/u;

/** Estimate tokens: CJK characters cost 1/1.5 tokens; other code points cost 1/4. */
export function estimateTokens(text: string): number {
  let units = 0;
  for (const ch of text) units += CJK.test(ch) ? 8 : 3;
  return Math.ceil(units / 12);
}

const HEADING =
  /^(#{1,6}\s+\S.*|(chapter|book|part|section|canto|article|schedule|annex(ure)?|appendix|clause)\s+[\p{L}\p{N}.-]+.*|[\p{Lu}\p{N}][\p{Lu}\p{N}\s.,:'’&-]{2,60})$/iu;

function headingOf(line: string): string | null {
  const text = line.trim();
  if (text.length < 3 || text.length > 80 || /[.!?;]$/.test(text)) return null;
  if (!HEADING.test(text)) return null;
  // A line of capitals counts only if it has letters, not just numbers and punctuation.
  if (!/\p{L}{3,}/u.test(text)) return null;
  return text.replace(/^#+\s*/, '');
}

/** The heading in force at the end of `text`, starting from `current`. */
function lastHeading(text: string, current: string | undefined): string | undefined {
  let heading = current;
  for (const line of text.split('\n')) heading = headingOf(line) ?? heading;
  return heading;
}

function makeSplitter(kind: string): RecursiveCharacterTextSplitter {
  const options = { chunkSize: CHUNK_CHARS, chunkOverlap: CHUNK_OVERLAP };
  return kind === 'markdown' ? new MarkdownTextSplitter(options) : new RecursiveCharacterTextSplitter(options);
}

/** "Iliad.pdf › Book IX › p. 214": prepended to a passage for keyword search and embeddings. */
export function contextualHeader(name: string, chunk: Pick<DocumentChunk, 'page' | 'label' | 'heading'>): string {
  const where = chunk.label ?? `p. ${chunk.page}`;
  return [name, chunk.heading, where].filter(Boolean).join(' › ');
}

/** The text that keyword search and embeddings index for a passage. */
export function indexedText(name: string, chunk: DocumentChunk): string {
  return `${contextualHeader(name, chunk)}\n${chunk.text}`;
}

/**
 * Split pages into passages that never cross a page, so every passage has one page to cite.
 * `startPosition` continues numbering for pages added later (OCR); `heading` carries the heading
 * in force from the previous page.
 */
export async function splitPages(
  documentId: string,
  kind: string,
  pages: DocumentPage[],
  startPosition = 0,
  heading?: string
): Promise<{ chunks: DocumentChunk[]; heading?: string }> {
  const splitter = makeSplitter(kind);
  const chunks: DocumentChunk[] = [];
  let position = startPosition;
  let current = heading;
  for (const page of pages) {
    const text = page.text.trim();
    if (!text) continue;
    const pieces = text.length <= CHUNK_CHARS ? [text] : await splitter.splitText(text);
    let offsetHeading = current;
    for (const piece of pieces) {
      const body = piece.trim();
      if (body.length < MIN_CHUNK_CHARS && chunks.length && chunks[chunks.length - 1]!.page === page.page) {
        // A sliver left at the end of a page joins the passage before it.
        const previous = chunks[chunks.length - 1]!;
        previous.text = `${previous.text}\n${body}`;
        previous.tokens = estimateTokens(previous.text);
        continue;
      }
      if (!body) continue;
      // A passage that opens with a heading belongs to that heading.
      offsetHeading = headingOf(body.split('\n', 1)[0]!) ?? offsetHeading;
      chunks.push({
        documentId,
        position: position++,
        page: page.page,
        ...(page.label ? { label: page.label } : {}),
        ...(offsetHeading ? { heading: offsetHeading } : {}),
        text: body,
        tokens: estimateTokens(body),
      });
      offsetHeading = lastHeading(body, offsetHeading);
    }
    current = lastHeading(text, current);
  }
  return { chunks, heading: current };
}
