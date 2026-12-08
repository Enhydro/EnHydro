// A meeting transcript → notes, decisions and action items, then one summary (R12).
//
// Ported from the meeting pipelines read at source (ownscribe, Meetily, Hyprnote/anarlog, Amurex):
// - turns keep their speaker and start time (`T12 [04:31] You: …`), so every extracted item names
//   the turn it rests on;
// - one pass when the transcript fits; otherwise whole turns are packed into chunks with ~5%
//   overlap and coverage is asserted (Meetily #602 silently skipped text);
// - each chunk maps to grammar-constrained JSON with every key required and nullable values
//   (Graphiti #1909: grammar decoding drops optional keys), and sees the items still open from
//   earlier chunks so it can change, reassign, finish or cancel them;
// - the merge is code, not a model: a quote must appear in its turn, near-duplicates fold only
//   when owner, numbers and dates agree, and updates apply in order;
// - the reduce folds duplicates, keeps every fact and adds nothing; commitments only when
//   explicit ("do not turn proposals into commitments").
//
// Pure: the host supplies the model calls and the token counter.

import { quoteAppears } from '../retrieval/cite';
import { jaccard } from '../retrieval/rank';
import { formatDay, resolveDatesRule } from '../retrieval/time';

// --- Transcript lines and turns ---

/** `mm:ss` (or `h:mm:ss` past an hour) for a time in seconds from the start of the recording. */
export function formatTurnTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const pad = (n: number): string => String(n).padStart(2, '0');
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** One stored transcript line: `[mm:ss] Speaker: text`. */
export function transcriptLine(startSeconds: number, speaker: string, text: string): string {
  return `[${formatTurnTime(startSeconds)}] ${speaker}: ${text.trim()}`;
}

const TIME_PREFIX = /^\[(\d{1,2}:\d{2}(?::\d{2})?)\]/;
const SPEAKER_PREFIX = /^(you|them|speaker \d+)\s*:/i;

/**
 * A transcript line's time, speaker and words. Reads both the timed form (`[04:31] You: …`) and
 * the older untimed one (`You: …`). Speaker is null for an unlabelled line.
 */
export function parseTranscriptLine(line: string): { time: string | null; speaker: string | null; text: string } {
  let rest = line.trimStart();
  let time: string | null = null;
  const timeMatch = TIME_PREFIX.exec(rest);
  if (timeMatch) {
    time = timeMatch[1] ?? null;
    rest = rest.slice(timeMatch[0].length).trimStart();
  }
  let speaker: string | null = null;
  const speakerMatch = SPEAKER_PREFIX.exec(rest);
  if (speakerMatch) {
    const rawSpeaker = speakerMatch[1]!;
    speaker = rawSpeaker.charAt(0).toUpperCase() + rawSpeaker.slice(1).toLowerCase();
    rest = rest.slice(speakerMatch[0].length);
  }
  return { time, speaker, text: rest.trim() };
}

/**
 * The transcript as a document for the document engine: turns separated by blank lines, so the
 * engine's parts hold whole turns (with their times) instead of cutting one long line anywhere.
 */
export function meetingDocumentText(transcript: string): string {
  return transcript
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n\n');
}

export interface MeetingTurn {
  /** `T1`, `T2`, … in transcript order. */
  id: string;
  time: string | null;
  speaker: string | null;
  text: string;
}

type CountTokens = (text: string) => number;

/** Split text that is too long for one turn at sentence ends (hard cuts only inside a sentence). */
function splitText(text: string, maxTokens: number, countTokens: CountTokens): string[] {
  if (countTokens(text) <= maxTokens) return [text];
  const charsPerToken = Math.max(1, text.length / Math.max(1, countTokens(text)));
  const maxChars = Math.max(80, Math.floor(maxTokens * charsPerToken));
  const sentences = text.match(/[^.!?।]+(?:[.!?।]+["')\]]*\s*)?/gu) ?? [text];
  const pieces: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if (current && (current + sentence).length > maxChars) {
      pieces.push(current.trim());
      current = '';
    }
    if (sentence.length > maxChars) {
      for (let i = 0; i < sentence.length; i += maxChars) pieces.push(sentence.slice(i, i + maxChars).trim());
      continue;
    }
    current += sentence;
  }
  if (current.trim()) pieces.push(current.trim());
  return pieces.filter(Boolean);
}

/** The transcript's turns, numbered. A turn longer than `maxTurnTokens` becomes several turns. */
export function meetingTurns(transcript: string, maxTurnTokens: number, countTokens: CountTokens): MeetingTurn[] {
  const turns: MeetingTurn[] = [];
  for (const line of transcript.split('\n')) {
    const parsed = parseTranscriptLine(line);
    if (!parsed.text) continue;
    for (const piece of splitText(parsed.text, maxTurnTokens, countTokens)) {
      turns.push({ id: `T${turns.length + 1}`, time: parsed.time, speaker: parsed.speaker, text: piece });
    }
  }
  return turns;
}

/** `T12 [04:31] You: text`, the form a model reads and cites. */
export function renderTurn(turn: MeetingTurn): string {
  return `${turn.id}${turn.time ? ` [${turn.time}]` : ''}${turn.speaker ? ` ${turn.speaker}:` : ''} ${turn.text}`;
}

/**
 * Whole turns packed into chunks of at most `budgetTokens`, each chunk after the first starting
 * with the last ~`overlap` of the one before. Throws if any turn is left out.
 */
export function packTurns(
  turns: MeetingTurn[],
  budgetTokens: number,
  countTokens: CountTokens,
  overlap = 0.05
): MeetingTurn[][] {
  if (!turns.length) return [];
  const cost = turns.map((turn) => countTokens(renderTurn(turn)) + 1);
  const chunks: MeetingTurn[][] = [];
  let start = 0;
  while (start < turns.length) {
    let end = start;
    let used = 0;
    // A chunk always takes at least one turn, so a turn over budget is never dropped.
    while (end < turns.length && (end === start || used + cost[end]! <= budgetTokens)) {
      used += cost[end]!;
      end++;
    }
    chunks.push(turns.slice(start, end));
    if (end >= turns.length) break;
    let next = end;
    let carried = 0;
    while (next - 1 > start && carried + cost[next - 1]! <= overlap * budgetTokens) {
      carried += cost[next - 1]!;
      next--;
    }
    start = next;
  }
  assertCovered(turns, chunks);
  return chunks;
}

function assertCovered(turns: MeetingTurn[], chunks: MeetingTurn[][]): void {
  const seen = new Set(chunks.flatMap((chunk) => chunk.map((turn) => turn.id)));
  const missing = turns.filter((turn) => !seen.has(turn.id)).map((turn) => turn.id);
  if (missing.length) throw new Error(`Meeting chunks left out turns ${missing.slice(0, 10).join(', ')}`);
}

// --- The map step: one chunk → structured JSON ---

const NULLABLE_STRING = { type: ['string', 'null'] } as const;

export const MEETING_MAP_SCHEMA = {
  type: 'object',
  properties: {
    notes: {
      type: 'array',
      items: {
        type: 'object',
        properties: { text: { type: 'string' }, turns: { type: 'array', items: { type: 'string' } } },
        required: ['text', 'turns'],
        additionalProperties: false,
      },
    },
    decisions: {
      type: 'array',
      items: {
        type: 'object',
        properties: { text: { type: 'string' }, turn_id: NULLABLE_STRING },
        required: ['text', 'turn_id'],
        additionalProperties: false,
      },
    },
    action_items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          task: { type: 'string' },
          owner: NULLABLE_STRING,
          due: NULLABLE_STRING,
          due_date: NULLABLE_STRING,
          turn_id: { type: 'string' },
          quote: { type: 'string' },
        },
        required: ['task', 'owner', 'due', 'due_date', 'turn_id', 'quote'],
        additionalProperties: false,
      },
    },
    updates: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          ref: { type: 'string' },
          kind: { type: 'string', enum: ['changed', 'reassigned', 'done', 'cancelled'] },
          new_owner: NULLABLE_STRING,
          new_due: NULLABLE_STRING,
          new_due_date: NULLABLE_STRING,
          turn_id: { type: 'string' },
          quote: { type: 'string' },
        },
        required: ['ref', 'kind', 'new_owner', 'new_due', 'new_due_date', 'turn_id', 'quote'],
        additionalProperties: false,
      },
    },
  },
  required: ['notes', 'decisions', 'action_items', 'updates'],
  additionalProperties: false,
} as const;

export const MEETING_MAP_FORMAT = {
  type: 'json_schema',
  json_schema: { name: 'meeting_part', schema: MEETING_MAP_SCHEMA, strict: true },
};

interface MeetingMapPromptInput {
  turns: MeetingTurn[];
  part: number;
  parts: number;
  startedMs: number;
  /** The compact open-items list from earlier chunks (`openItemsList`). */
  openItems: string;
  /** A plain warning to prepend, e.g. that one side of the call was not recorded. */
  notice?: string;
}

export function meetingMapPrompt(input: MeetingMapPromptInput): string {
  const scope =
    input.parts > 1 ? `part ${input.part} of ${input.parts} of a meeting transcript` : 'a meeting transcript';
  return `${input.notice ? `${input.notice}\n\n` : ''}You read ${scope} and record what was said, for a record the user relies on.
${resolveDatesRule(input.startedMs)}
Lines look like "T12 [04:31] You: …". "You" is the user (me); "Them" is the other side of the call. Lines with no speaker are unlabelled.

Return JSON with four lists (use an empty list when there is nothing):
- "notes": every distinct fact, number, name, date, question, problem and opinion stated, each as one short sentence, with the ids of the turns it comes from in "turns". Keep numbers, names and dates exactly. Add nothing that was not said.
- "decisions": what the participants explicitly agreed or decided, with the turn id.
- "action_items": only EXPLICIT commitments ("I'll send…", "we will…") and direct requests that were accepted or plainly assigned to someone. Do not turn proposals, ideas, suggestions, advice or "we could…" into commitments. "task" = a short imperative (at most ~12 words). "owner" = "You" when the user must do it, otherwise the person's name as said, or null when nobody is named. "due" = the deadline words as said, or null. "due_date" = that deadline as YYYY-MM-DD resolved against the meeting date, or null. "turn_id" = the turn that states it. "quote" = words copied exactly from that turn.
- "updates": what this part changes about the OPEN ITEMS below, by their id in "ref": "changed" (new terms or deadline), "reassigned" (new owner), "done" (said to be finished), "cancelled" (withdrawn or no longer needed). "new_owner", "new_due" and "new_due_date" are null when unchanged; "turn_id" and "quote" come from the turn that says it. A task first raised in this part belongs in "action_items", not here.

OPEN ITEMS (from earlier in the meeting):
${input.openItems || '(none)'}

Transcript${input.parts > 1 ? ` part ${input.part} of ${input.parts}` : ''}:
"""
${input.turns.map(renderTurn).join('\n')}
"""

JSON only.`;
}

interface MeetingMapNote {
  text: string;
  turns: string[];
}

interface MeetingMapDecision {
  text: string;
  turnId: string | null;
}

interface MeetingMapItem {
  task: string;
  owner: string | null;
  due: string | null;
  dueDate: string | null;
  turnId: string;
  quote: string;
}

interface MeetingMapUpdate {
  ref: string;
  kind: 'changed' | 'reassigned' | 'done' | 'cancelled';
  newOwner: string | null;
  newDue: string | null;
  newDueDate: string | null;
  turnId: string;
  quote: string;
}

export interface MeetingMap {
  notes: MeetingMapNote[];
  decisions: MeetingMapDecision[];
  items: MeetingMapItem[];
  updates: MeetingMapUpdate[];
}

const UPDATE_KINDS = new Set(['changed', 'reassigned', 'done', 'cancelled']);

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function nullableStr(value: unknown): string | null {
  const text = str(value);
  return text && !/^(null|none|n\/a|unknown)$/i.test(text) ? text : null;
}

function list(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null)
    : [];
}

/**
 * The model's reply as a MeetingMap, or null when it is not a JSON object (the caller retries).
 * Untrusted: malformed entries are dropped, never thrown on.
 */
export function parseMeetingMap(reply: string): MeetingMap | null {
  let parsed: Record<string, unknown>;
  try {
    const value: unknown = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    parsed = value as Record<string, unknown>;
  } catch {
    return null;
  }
  return {
    notes: list(parsed.notes).flatMap((note) => {
      const text = str(note.text);
      const turns = Array.isArray(note.turns) ? note.turns.map(str).filter(Boolean) : [];
      return text ? [{ text, turns }] : [];
    }),
    decisions: list(parsed.decisions).flatMap((decision) => {
      const text = str(decision.text);
      return text ? [{ text, turnId: nullableStr(decision.turn_id) }] : [];
    }),
    items: list(parsed.action_items).flatMap((item) => {
      const task = str(item.task);
      const turnId = str(item.turn_id);
      const quote = str(item.quote);
      if (!task || !turnId || !quote) return [];
      return [
        {
          task,
          owner: nullableStr(item.owner),
          due: nullableStr(item.due),
          dueDate: nullableStr(item.due_date),
          turnId,
          quote,
        },
      ];
    }),
    updates: list(parsed.updates).flatMap((update) => {
      const kind = str(update.kind);
      const ref = str(update.ref);
      const turnId = str(update.turn_id);
      const quote = str(update.quote);
      if (!UPDATE_KINDS.has(kind) || !ref || !turnId || !quote) return [];
      return [
        {
          ref,
          kind: kind as MeetingMapUpdate['kind'],
          newOwner: nullableStr(update.new_owner),
          newDue: nullableStr(update.new_due),
          newDueDate: nullableStr(update.new_due_date),
          turnId,
          quote,
        },
      ];
    }),
  };
}

// --- The merge: code decides what is kept ---

export interface MeetingItem {
  /** `A1`, `A2`, … — the id later chunks use to update it. */
  id: string;
  task: string;
  owner: string | null;
  due: string | null;
  dueDate: string | null;
  turnId: string;
  quote: string;
  status: 'open' | 'done' | 'withdrawn';
  /** Updates applied to it, in order. */
  history: { kind: MeetingMapUpdate['kind']; turnId: string; quote: string }[];
}

function numbersOf(text: string): string {
  return [...new Set(text.match(/\d+(?:[.,:]\d+)*/g) ?? [])].sort().join(' ');
}

function sameOwner(a: string | null, b: string | null): boolean {
  return (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();
}

function sameDay(a: string | null, b: string | null): boolean {
  return !a || !b || a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** Two statements that say the same thing: close wording, and no different numbers. */
function sameStatement(a: string, b: string, threshold: number): boolean {
  return numbersOf(a) === numbersOf(b) && jaccard(a, b) >= threshold;
}

/** Notes, decisions and action items merged across chunks, with updates applied in order. */
export class MeetingDigest {
  readonly notes: MeetingMapNote[] = [];
  readonly decisions: MeetingMapDecision[] = [];
  readonly items: MeetingItem[] = [];
  private readonly turns: Map<string, MeetingTurn>;
  /** Items and updates dropped because their quote is not in the turn they name. */
  dropped = 0;

  constructor(turns: MeetingTurn[]) {
    this.turns = new Map(turns.map((turn) => [turn.id, turn]));
  }

  /** The turn `turnId` names, when `quote` is really in it. */
  private grounded(turnId: string, quote: string): MeetingTurn | null {
    const turn = this.turns.get(turnId.trim().toUpperCase());
    return turn && quoteAppears(quote, turn.text) ? turn : null;
  }

  add(map: MeetingMap): void {
    for (const note of map.notes) {
      const turns = note.turns.map((id) => id.trim().toUpperCase()).filter((id) => this.turns.has(id));
      const known = this.notes.find((existing) => sameStatement(existing.text, note.text, 0.8));
      if (known) {
        for (const id of turns) if (!known.turns.includes(id)) known.turns.push(id);
        continue;
      }
      this.notes.push({ text: note.text, turns });
    }
    for (const decision of map.decisions) {
      if (this.decisions.some((existing) => sameStatement(existing.text, decision.text, 0.8))) continue;
      const turnId = decision.turnId?.trim().toUpperCase() ?? null;
      this.decisions.push({ text: decision.text, turnId: turnId && this.turns.has(turnId) ? turnId : null });
    }
    for (const candidate of map.items) {
      const turn = this.grounded(candidate.turnId, candidate.quote);
      if (!turn) {
        this.dropped++;
        continue;
      }
      const duplicate = this.items.find(
        (item) =>
          (item.turnId === turn.id && (quoteAppears(item.quote, candidate.quote) || quoteAppears(candidate.quote, item.quote))) ||
          (sameOwner(item.owner, candidate.owner) &&
            sameDay(item.dueDate ?? item.due, candidate.dueDate ?? candidate.due) &&
            sameStatement(item.task, candidate.task, 0.6))
      );
      if (duplicate) {
        duplicate.due = duplicate.due ?? candidate.due;
        duplicate.dueDate = duplicate.dueDate ?? candidate.dueDate;
        continue;
      }
      this.items.push({
        id: `A${this.items.length + 1}`,
        task: candidate.task,
        owner: candidate.owner,
        due: candidate.due,
        dueDate: candidate.dueDate,
        turnId: turn.id,
        quote: candidate.quote,
        status: 'open',
        history: [],
      });
    }
    for (const update of map.updates) {
      const item = this.items.find((existing) => existing.id === update.ref.trim().toUpperCase());
      const turn = this.grounded(update.turnId, update.quote);
      if (!item || !turn) {
        this.dropped++;
        continue;
      }
      if (update.newOwner && (update.kind === 'reassigned' || update.kind === 'changed')) item.owner = update.newOwner;
      if (update.newDue || update.newDueDate) {
        item.due = update.newDue ?? item.due;
        item.dueDate = update.newDueDate ?? null;
      }
      if (update.kind === 'done') item.status = 'done';
      if (update.kind === 'cancelled') item.status = 'withdrawn';
      item.history.push({ kind: update.kind, turnId: turn.id, quote: update.quote });
    }
  }

  /** The items still open, one compact line each, for the next chunk's prompt. */
  openItemsList(limit = 40): string {
    return this.items
      .filter((item) => item.status === 'open')
      .slice(-limit)
      .map(
        (item) =>
          `${item.id} | ${item.task} | owner: ${item.owner ?? 'unnamed'} | due: ${item.dueDate ?? item.due ?? 'none'}`
      )
      .join('\n');
  }

  /** What the reduce step reads: notes in order, then decisions, then items with their final state. */
  reduceLines(): string[] {
    const turnTime = (id: string | null): string => {
      const time = id ? this.turns.get(id)?.time : null;
      return time ? `[${time}] ` : '';
    };
    return [
      ...this.notes.map((note) => `- ${turnTime(note.turns[0] ?? null)}${note.text}`),
      ...this.decisions.map((decision) => `- Decision: ${decision.text}`),
      ...this.items.map((item) => {
        const state = item.status === 'open' ? '' : item.status === 'done' ? ' (done during the meeting)' : ' (withdrawn)';
        const due = item.dueDate ?? item.due;
        return `- Action item: ${item.task}${item.owner ? ` (owner: ${item.owner})` : ''}${due ? ` (due: ${due})` : ''}${state}`;
      }),
    ];
  }
}

// --- The reduce: notes → one summary ---

export const MEETING_SUMMARY_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    summary: { type: 'string' },
    people: { type: 'array', items: { type: 'string' } },
  },
  required: ['title', 'summary', 'people'],
  additionalProperties: false,
} as const;

export const MEETING_SUMMARY_FORMAT = {
  type: 'json_schema',
  json_schema: { name: 'meeting_summary', schema: MEETING_SUMMARY_SCHEMA, strict: true },
};

/** Summary length grows with the meeting: about one word in fifteen, from 80 to 700 words. */
export function summaryWordTarget(transcriptWords: number): number {
  return Math.min(700, Math.max(80, Math.round(transcriptWords / 15)));
}

export function meetingReducePrompt(input: {
  lines: string[];
  startedMs: number;
  targetWords: number;
  /** False when these lines are one group of a longer meeting, condensed before the final pass. */
  final: boolean;
  notice?: string;
}): string {
  const task = input.final
    ? 'Write the summary of this meeting.'
    : 'Condense these notes from part of a longer meeting into fewer notes; another pass writes the summary.';
  return `${input.notice ? `${input.notice}\n\n` : ''}Below are notes taken, in order, from a meeting held on ${formatDay(input.startedMs)}. ${task}

Rules:
- Fold duplicates into one statement.
- Keep every distinct fact, number, name, date and decision.
- Add nothing that is not in the notes. Do not turn proposals into commitments.
- Write about the meeting itself, never about "notes", "parts" or "the transcript".
- Name the real people and companies; never write "the other person" or "the client" when a name is present.
- Next steps are only the action items listed; say when one was done during the meeting or withdrawn.
- About ${input.targetWords} words.

Return JSON: {"title": "<3-7 word title naming the actual topic>", "summary": "<the ${input.final ? 'summary' : 'condensed notes'}>", "people": ["<full names of people named in the notes>"]}

Notes:
${input.lines.join('\n')}`;
}

export interface MeetingSummary {
  title: string;
  summary: string;
  people: string[];
}

export function parseMeetingSummary(reply: string): MeetingSummary | null {
  try {
    const value = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1)) as Record<string, unknown>;
    const summary = str(value.summary);
    if (!summary) return null;
    return {
      title: str(value.title),
      summary,
      people: Array.isArray(value.people) ? value.people.map(str).filter((name) => name.length > 1) : [],
    };
  } catch {
    return null;
  }
}

/** Lines split into groups of at most `budgetTokens` each, in order (the recursive reduce). */
export function groupLines(lines: string[], budgetTokens: number, countTokens: CountTokens): string[][] {
  const groups: string[][] = [];
  let current: string[] = [];
  let used = 0;
  for (const line of lines) {
    const cost = countTokens(line) + 1;
    if (current.length && used + cost > budgetTokens) {
      groups.push(current);
      current = [];
      used = 0;
    }
    current.push(line);
    used += cost;
  }
  if (current.length) groups.push(current);
  return groups;
}

/** Rounds of group-by-group condensing before the final pass writes the summary anyway. */
const MAX_REDUCE_ROUNDS = 4;

/**
 * Reduce a meeting's notes into one summary whose length follows the call's. Notes that do not fit
 * `budgetTokens` are condensed group by group first, recursively, until they do. A group that
 * could not be condensed is kept as it is: nothing is dropped. The host runs the model: `complete`
 * answers one reduce prompt (with MEETING_SUMMARY_FORMAT) in at most `maxTokens`.
 */
export async function reduceMeetingNotes(input: {
  lines: string[];
  /** Words in the transcript; the summary's length follows it. */
  transcriptWords: number;
  startedMs: number;
  budgetTokens: number;
  countTokens: CountTokens;
  notice?: string;
  complete: (prompt: string, maxTokens: number) => Promise<string>;
}): Promise<MeetingSummary | null> {
  let lines = input.lines;
  if (!lines.length) return null;
  const targetWords = summaryWordTarget(input.transcriptWords);
  const reduceOnce = async (group: string[], words: number, final: boolean): Promise<MeetingSummary | null> =>
    parseMeetingSummary(
      await input.complete(
        meetingReducePrompt({ lines: group, startedMs: input.startedMs, targetWords: words, final, notice: input.notice }),
        Math.min(2_048, words * 2 + 300),
      ),
    );
  const size = (group: string[]): number => input.countTokens(group.join('\n'));
  for (let round = 0; size(lines) > input.budgetTokens && round < MAX_REDUCE_ROUNDS; round++) {
    const groups = groupLines(lines, input.budgetTokens, input.countTokens);
    if (groups.length < 2) break;
    const share = Math.max(80, Math.round((targetWords * 2) / groups.length));
    const condensed: string[] = [];
    for (const group of groups) {
      const result = await reduceOnce(group, share, false);
      condensed.push(...(result?.summary ? [result.summary] : group));
    }
    lines = condensed;
  }
  return reduceOnce(lines, targetWords, true);
}
