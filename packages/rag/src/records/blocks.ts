// Records in a prompt, the way the strongest memory readers present them: grouped by kind, each
// with its absolute date, oldest first within a group (LongMemEval sorts retrieved sessions by date;
// Zep shows date ranges), tagged [S#] so answers cite them, and cut to a token budget by Hindsight's
// greedy fill. The <source> shape is the one document search uses, so hosts render both alike.

import { estimateTokens } from '../documents/split';
import { sanitizePromptExcerpt } from '../sanitize';
import { fillByBudget } from '../retrieval/rank';
import { formatItemTime } from '../retrieval/time';
import type { RecordHit } from './ports';

const DEFAULT_LABELS: Record<string, string> = {
  screen: 'Screen moments',
  action: 'Actions and to-dos',
  meeting: 'Meetings',
  entity: 'People and organisations',
  chat: 'Chats',
  message: 'Messages',
  summary: 'Chat summaries',
  memory: 'Memories',
  fact: 'Facts',
};

function attribute(value: string): string {
  return sanitizePromptExcerpt(value).replace(/"/g, "'").replace(/\s+/g, ' ').trim();
}

export interface RecordBlock {
  text: string;
  /** The hits that made it into the prompt, in the order they were cited. */
  cited: RecordHit[];
}

/**
 * The hits (best first) as labelled, dated <source> blocks within `budgetTokens`. `cite` gives each
 * hit its [S#] number (the turn's citation registry), so tool results and the turn share numbers.
 */
export function recordBlock(
  query: string,
  hits: RecordHit[],
  cite: (hit: RecordHit) => number,
  options: { budgetTokens?: number; labels?: Record<string, string>; maxChars?: number } = {}
): RecordBlock {
  if (!hits.length) return { text: `Nothing in your memory matches "${attribute(query)}".`, cited: [] };
  const maxChars = options.maxChars ?? 600;
  const body = (hit: RecordHit): string => {
    const text = hit.text.length > maxChars ? `${hit.text.slice(0, maxChars).trimEnd()}…` : hit.text;
    return hit.title && !text.startsWith(hit.title) ? `${hit.title} — ${text}` : text;
  };
  const kept = fillByBudget(hits, (hit) => estimateTokens(body(hit)) + 24, options.budgetTokens ?? 1_500);
  const ids = new Map(kept.map((hit) => [hit.key, cite(hit)]));
  const labels = { ...DEFAULT_LABELS, ...options.labels };
  const groups = new Map<string, RecordHit[]>();
  for (const hit of kept) {
    const group = groups.get(hit.kind) ?? [];
    group.push(hit);
    groups.set(hit.kind, group);
  }
  const sections = [...groups].map(([kind, group]) => {
    const lines = [...group]
      .sort((a, b) => (a.ts || 0) - (b.ts || 0))
      .map((hit) => {
        const where = [hit.surface, labels[kind] ?? kind].filter(Boolean).join(' · ');
        const when = hit.ts ? formatItemTime(hit.ts) : 'date unknown';
        return `<source id="S${ids.get(hit.key)}" document="${attribute(where)}" at="${attribute(when)}">\n${sanitizePromptExcerpt(body(hit))}\n</source>`;
      });
    return `${labels[kind] ?? kind}:\n${lines.join('\n')}`;
  });
  return {
    text:
      `From your memory for "${attribute(query)}" (each with the date it happened). ` +
      `Cite what you use by its tag, like [S${ids.values().next().value}]. When items disagree, the latest is current.\n` +
      sections.join('\n\n'),
    cited: kept,
  };
}
