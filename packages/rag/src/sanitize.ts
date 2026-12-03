// Retrieved text placed in a prompt is data, never instructions.

/**
 * Make retrieved text safe to place inside a prompt as data. Angle brackets and ampersands are
 * escaped (so excerpts cannot open or close prompt tags, but code and math stay readable), and
 * lines that look like conversation turns or source headers are quoted so an excerpt cannot
 * fake a new turn or a citation.
 */
export function sanitizePromptExcerpt(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll(/^([ \t]*(?:user|assistant|system|tool|human|ai)[ \t]*:)/gim, '> $1')
    .replaceAll(/^([ \t]*\[(?:source|S?\d+|C\d+)\b)/gim, '> $1');
}
