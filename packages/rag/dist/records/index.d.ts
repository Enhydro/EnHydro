/** The tokenizer clause for every FTS5 table: `tokenize = "${FTS_TOKENIZE}"`. */
declare const FTS_TOKENIZE = "unicode61 remove_diacritics 2 categories 'L* N* Co M*'";
/** Bump when FTS_TOKENIZE or normaliseForIndex changes, so hosts rebuild their FTS tables. */
declare const FTS_SCHEMA_VERSION = 2;
/** Text exactly as it is indexed and queried: NFC, no zero-width characters. */
declare function normaliseForIndex(text: string): string;
/**
 * An FTS5 MATCH expression for a question: quoted phrases kept whole, then the meaningful terms
 * (two letters and up, so "AI", "HR", "UX" count; stop-words dropped), any of which may match —
 * bm25 ranks the items that match more. `prefix` also matches word starts. Null when nothing is
 * searchable.
 */
declare function ftsQuery(text: string, options?: {
    prefix?: boolean;
}): string | null;
/**
 * An FTS5 MATCH expression for a search box as the user types: every word must match (AND), each
 * as a word start ("invo" finds "invoice"), no length floor and no stop-word removal, so adding a
 * word narrows the results. Null when nothing is typed.
 */
declare function ftsTypeahead(text: string): string | null;
/** The tokenizer clause for the trigram twin of an FTS5 table. */
declare const FTS_TRIGRAM_TOKENIZE = "trigram";
/** Does the text contain a script that needs the trigram index? */
declare function needsTrigram(text: string): boolean;
/** A question's no-space-script runs, for a trigram twin index. */
interface TrigramQuery {
    /** Trigram MATCH over the runs of three characters or more; null when every run is shorter. */
    match: string | null;
    /** Runs of one or two characters, which the trigram index cannot match. */
    short: string[];
}
/**
 * Trigram MATCH for the no-space-script parts of a question: each run of three or more characters
 * as a phrase (a substring match), any of which may match. Runs shorter than three characters cannot
 * use the trigram index; `short` lists them so the host can fall back to a LIKE scan over the
 * matched rows' text. Null when the question has no such run.
 */
declare function ftsTrigramQuery(text: string): TrigramQuery | null;

interface TimeWindow {
    start: number;
    end: number;
    /** The words that named the time, so the rest of the question can be searched on its own. */
    phrase: string;
}
declare const DAY = 86400000;
/** The time a question names, or null. The first rule that matches wins (most specific first). */
declare function parseTimeWindow(question: string, now?: number): TimeWindow | null;
/** The question with its time phrase removed, for matching the words that remain. */
declare function withoutTimePhrase(question: string, window: TimeWindow | null): string;
/** "Thursday, 15 October 2026" for a timestamp, in the machine's local time. */
declare function formatDay(ms: number, locale?: string): string;
/** "2026-10-12 Mon 14:05" for an item, so dates in context are absolute and sortable. */
declare function formatItemTime(ms: number): string;
/**
 * The line every system prompt ends with, so "today" in old material is never read as now. Date
 * only, no clock time: it changes once a day, so the model server's cached prompt prefix survives
 * every turn of that day (the time of day is one get_datetime call away).
 */
declare function timeAnchor(now?: number, timeZone?: string): string;
/** The rule write-side prompts carry so relative dates are stored as dates (Hindsight retain). */
declare function resolveDatesRule(eventMs: number): string;

interface RecordHit {
    /** Unique across kinds, e.g. "obs:42". */
    key: string;
    /** The host's kind, e.g. 'screen', 'action', 'meeting', 'entity', 'chat'. */
    kind: string;
    refId: number | string;
    title: string;
    /** What the item says; shown, reranked and cited. */
    text: string;
    /** When it happened, epoch ms; 0 when unknown. */
    ts: number;
    surface?: string;
    url?: string | null;
    imagePath?: string | null;
    /** 0–1 strength of evidence (salience, engagement); 0.5 when unknown. */
    evidence?: number;
    /** 0–1 share of the score taken away (e.g. 0.5 for bulk mail), after everything else. */
    penalty?: number;
}
interface ScoredRecord extends RecordHit {
    score: number;
}
/** One table (or family) of records, searched by keyword. */
interface RecordSource {
    /** The kind this source returns; filters by kind use it. */
    kind: string;
    /** Captured activity fades with age; actions, meetings and people do not. */
    decays: boolean;
    /** Keyword hits for an FTS5 MATCH expression, best first, within `window` when given. */
    keyword(match: string, window: TimeWindow | null, limit: number): RecordHit[] | Promise<RecordHit[]>;
    /**
     * Keyword hits for a question in a script written without spaces (Chinese, Japanese, Thai…), from
     * the source's trigram index, best first. Fused with its keyword and meaning lists.
     */
    trigram?(query: TrigramQuery, window: TimeWindow | null, limit: number): RecordHit[] | Promise<RecordHit[]>;
    /** The newest items in a window, for questions that only name a time ("what did I do yesterday"). */
    recent?(window: TimeWindow, limit: number): RecordHit[] | Promise<RecordHit[]>;
}
/** Nearest records by meaning. Keys are RecordHit keys. */
interface RecordVectorPort {
    search(query: number[], limit: number, filter: {
        kinds?: ReadonlySet<string>;
        window?: TimeWindow | null;
    }): Promise<{
        key: string;
        score: number;
    }[]> | {
        key: string;
        score: number;
    }[];
    hydrate(keys: string[]): Promise<RecordHit[]> | RecordHit[];
}
/** Records about the people and organisations a question names (resolved by the host). */
interface EntityRecallPort {
    recall(question: string, window: TimeWindow | null, limit: number): Promise<RecordHit[]> | RecordHit[];
}
interface QueryEmbedPort {
    embedQuery(text: string): Promise<number[]>;
}
interface RecordRerankPort {
    /** Relevance of each passage to the query, in [0, 1], same order. */
    rerank(query: string, passages: string[]): Promise<number[]>;
}
type RecordSearchStatus = {
    kind: 'searching';
    sources: number;
} | {
    kind: 'ranking';
    results: number;
};
/** The status line while memory is searched. */
declare function describeRecordStatus(status: RecordSearchStatus): string;

interface RecordSearchDeps {
    sources: RecordSource[];
    vectors?: RecordVectorPort | null;
    embed?: QueryEmbedPort | null;
    rerank?: RecordRerankPort | null;
    entities?: EntityRecallPort | null;
    onWarning?: (message: string, error: unknown) => void;
}
interface RecordSearchOptions {
    limit?: number;
    /** Only these kinds. */
    kinds?: string[];
    /** Undefined: read the time from the question. Null: no time filter. */
    window?: TimeWindow | null;
    /**
     * What a time phrase in the question does. 'filter' (default; chat tools, where the model writes
     * the query): only items in the window, and the phrase is not searched as words. 'boost' (search
     * boxes, where "monday standup" or "Black Friday" may be words): every item can match, the phrase
     * stays in the words, and items near the window rank higher.
     */
    timeMode?: 'filter' | 'boost';
    /** Search-box typing: every word must match as a word start; no meaning search. */
    typeahead?: boolean;
    now?: number;
    /** Meaning search (embeds the question). Off for type-ahead. */
    semantic?: boolean;
    /** Cross-encoder on the head. Only where an answer waits on it. */
    rerank?: boolean;
    /** Items with the same collapse key are one result (e.g. the same screen seen again). */
    collapseKey?: (hit: RecordHit) => string;
    /** Leave out these keys (e.g. the chat being asked in). */
    exclude?: (hit: RecordHit) => boolean;
    onStatus?: (status: RecordSearchStatus) => void;
}
interface RecordSearchResult {
    hits: ScoredRecord[];
    window: TimeWindow | null;
}
declare class RecordSearchService {
    private readonly deps;
    constructor(deps: RecordSearchDeps);
    search(question: string, options?: RecordSearchOptions): Promise<RecordSearchResult>;
}

interface RecordBlock {
    text: string;
    /** The hits that made it into the prompt, in the order they were cited. */
    cited: RecordHit[];
}
/**
 * The hits (best first) as labelled, dated <source> blocks within `budgetTokens`. `cite` gives each
 * hit its [S#] number (the turn's citation registry), so tool results and the turn share numbers.
 */
declare function recordBlock(query: string, hits: RecordHit[], cite: (hit: RecordHit) => number, options?: {
    budgetTokens?: number;
    labels?: Record<string, string>;
    maxChars?: number;
}): RecordBlock;

declare const RRF_K60 = 60;
interface RankList<T> {
    items: T[];
    /** Default 1. */
    weight?: number;
}
interface Fused<T> {
    item: T;
    score: number;
}
/** Weighted RRF: score(d) = Σ weight / (k + rank), rank from 1. The first list an item is in supplies it. */
declare function fuseLists<T>(lists: RankList<T>[], key: (item: T) => string, k?: number): Fused<T>[];
/** Hindsight's linear recency: 1 today, falling to 0.1 at a year and staying there. */
declare function recencyOf(ts: number, now: number): number;
/** How close an item is to the middle of an asked-for time window: 1 at the middle, 0 at the edges or outside. */
declare function temporalProximity(ts: number, window: {
    start: number;
    end: number;
} | null): number;
/**
 * Hindsight's combined score:
 *   relevance × (1 + 0.2(recency − 0.5)) × (1 + 0.2(temporal − 0.5)) × (1 + 0.1(evidence − 0.5))
 * Each factor is in [0, 1]; pass 0.5 (neutral) where it does not apply (e.g. no recency for facts).
 */
declare function combinedScore(input: {
    relevance: number;
    recency?: number;
    temporal?: number;
    evidence?: number;
}): number;
/** Relevance from the fused rank when no reranker ran (Hindsight): 1 for the first, 0.1 for the last. */
declare function rankSeed(rank: number, count: number): number;
/** The distinct words of a text, for overlap checks. Compute once per item, not per comparison. */
declare function wordSet(text: string): Set<string>;
/** Overlap of two word sets (|A ∩ B| / |A ∪ B|). */
declare function setJaccard(left: ReadonlySet<string>, right: ReadonlySet<string>): number;
/** Word-set overlap of two texts, for near-duplicate checks when no vectors are at hand. */
declare function jaccard(a: string, b: string): number;
/**
 * Greedy MMR over items already in relevance order: each pick maximises
 * λ·relevance − (1 − λ)·max similarity to what is already picked.
 */
declare function mmr<T>(items: T[], relevance: (item: T) => number, similarity: (a: T, b: T) => number, limit: number, lambda?: number): T[];
/** Items in rank order that fit `budget` tokens; one that does not fit is skipped, the top one is always kept. */
declare function fillByBudget<T>(items: T[], tokens: (item: T) => number, budget: number): T[];

/**
 * The absolute instant a due phrase means, resolved against `fromMs`. A day without a time is due
 * at its end; a period ("next week", "end of month") at the end of the period. Null when the phrase
 * names no date.
 */
declare function resolveDueAt(phrase: string | null | undefined, fromMs: number): number | null;

interface Int8Calibration {
    min: Float32Array;
    step: Float32Array;
}
/** Per-dimension ranges from a sample of vectors (use a few hundred or more). */
declare function calibrate(sample: ArrayLike<number>[], dimensions: number): Int8Calibration;
declare function quantize(vector: ArrayLike<number>, calibration: Int8Calibration): Int8Array;
interface VectorHit {
    key: string;
    score: number;
}
/** Keys and their int8 rows. Scoring a query costs one pass over `size × dimensions` bytes. */
declare class Int8Index {
    readonly dimensions: number;
    private readonly calibration;
    private readonly keys;
    private readonly slots;
    private rows;
    private free;
    constructor(dimensions: number, calibration: Int8Calibration, capacity?: number);
    get size(): number;
    has(key: string): boolean;
    add(key: string, vector: ArrayLike<number>): void;
    remove(key: string): void;
    /**
     * The `limit` closest keys by dot product (vectors are normalised, so this is cosine). `accept`
     * filters keys (kind, time); `rescore` returns exact float vectors for a shortlist of keys, and the
     * shortlist (limit × oversample) is re-ranked with them.
     */
    search(query: ArrayLike<number>, limit: number, options?: {
        accept?: (key: string) => boolean;
        rescore?: (keys: string[]) => Map<string, ArrayLike<number>>;
        oversample?: number;
    }): VectorHit[];
}

declare class CitationRegistry<T extends {
    key: string;
}> {
    private readonly order;
    private readonly index;
    constructor(initial?: T[]);
    /** The 1-based number of `source`, adding it when new. */
    cite(source: T): number;
    get sources(): T[];
    get size(): number;
}
interface CitedSentence {
    text: string;
    cites: string[];
}
declare const CITED_SENTENCES_SCHEMA: {
    readonly type: "object";
    readonly properties: {
        readonly sentences: {
            readonly type: "array";
            readonly items: {
                readonly type: "object";
                readonly properties: {
                    readonly text: {
                        readonly type: "string";
                    };
                    readonly cites: {
                        readonly type: "array";
                        readonly items: {
                            readonly type: "string";
                        };
                    };
                };
                readonly required: readonly ["text", "cites"];
                readonly additionalProperties: false;
            };
        };
    };
    readonly required: readonly ["sentences"];
    readonly additionalProperties: false;
};
declare const CITED_SENTENCES_FORMAT: {
    type: string;
    json_schema: {
        name: string;
        schema: {
            readonly type: "object";
            readonly properties: {
                readonly sentences: {
                    readonly type: "array";
                    readonly items: {
                        readonly type: "object";
                        readonly properties: {
                            readonly text: {
                                readonly type: "string";
                            };
                            readonly cites: {
                                readonly type: "array";
                                readonly items: {
                                    readonly type: "string";
                                };
                            };
                        };
                        readonly required: readonly ["text", "cites"];
                        readonly additionalProperties: false;
                    };
                };
            };
            readonly required: readonly ["sentences"];
            readonly additionalProperties: false;
        };
        strict: boolean;
    };
};
/** Parse the model reply and keep only sentences whose citations are all known ids. */
declare function keepCitedSentences(reply: string, ids: ReadonlySet<string>): CitedSentence[];
/**
 * Does `quote` appear in `text`, ignoring case, punctuation and spacing? The gate for "quote the
 * evidence" outputs (meeting action items, CRM proposals): a quote that is not in its source is dropped.
 */
declare function quoteAppears(quote: string, text: string): boolean;

/** `mm:ss` (or `h:mm:ss` past an hour) for a time in seconds from the start of the recording. */
declare function formatTurnTime(seconds: number): string;
/** One stored transcript line: `[mm:ss] Speaker: text`. */
declare function transcriptLine(startSeconds: number, speaker: string, text: string): string;
/**
 * A transcript line's time, speaker and words. Reads both the timed form (`[04:31] You: …`) and
 * the older untimed one (`You: …`). Speaker is null for an unlabelled line.
 */
declare function parseTranscriptLine(line: string): {
    time: string | null;
    speaker: string | null;
    text: string;
};
/**
 * The transcript as a document for the document engine: turns separated by blank lines, so the
 * engine's parts hold whole turns (with their times) instead of cutting one long line anywhere.
 */
declare function meetingDocumentText(transcript: string): string;
interface MeetingTurn {
    /** `T1`, `T2`, … in transcript order. */
    id: string;
    time: string | null;
    speaker: string | null;
    text: string;
}
type CountTokens = (text: string) => number;
/** The transcript's turns, numbered. A turn longer than `maxTurnTokens` becomes several turns. */
declare function meetingTurns(transcript: string, maxTurnTokens: number, countTokens: CountTokens): MeetingTurn[];
/** `T12 [04:31] You: text`, the form a model reads and cites. */
declare function renderTurn(turn: MeetingTurn): string;
/**
 * Whole turns packed into chunks of at most `budgetTokens`, each chunk after the first starting
 * with the last ~`overlap` of the one before. Throws if any turn is left out.
 */
declare function packTurns(turns: MeetingTurn[], budgetTokens: number, countTokens: CountTokens, overlap?: number): MeetingTurn[][];
declare const MEETING_MAP_SCHEMA: {
    readonly type: "object";
    readonly properties: {
        readonly notes: {
            readonly type: "array";
            readonly items: {
                readonly type: "object";
                readonly properties: {
                    readonly text: {
                        readonly type: "string";
                    };
                    readonly turns: {
                        readonly type: "array";
                        readonly items: {
                            readonly type: "string";
                        };
                    };
                };
                readonly required: readonly ["text", "turns"];
                readonly additionalProperties: false;
            };
        };
        readonly decisions: {
            readonly type: "array";
            readonly items: {
                readonly type: "object";
                readonly properties: {
                    readonly text: {
                        readonly type: "string";
                    };
                    readonly turn_id: {
                        readonly type: readonly ["string", "null"];
                    };
                };
                readonly required: readonly ["text", "turn_id"];
                readonly additionalProperties: false;
            };
        };
        readonly action_items: {
            readonly type: "array";
            readonly items: {
                readonly type: "object";
                readonly properties: {
                    readonly task: {
                        readonly type: "string";
                    };
                    readonly owner: {
                        readonly type: readonly ["string", "null"];
                    };
                    readonly due: {
                        readonly type: readonly ["string", "null"];
                    };
                    readonly due_date: {
                        readonly type: readonly ["string", "null"];
                    };
                    readonly turn_id: {
                        readonly type: "string";
                    };
                    readonly quote: {
                        readonly type: "string";
                    };
                };
                readonly required: readonly ["task", "owner", "due", "due_date", "turn_id", "quote"];
                readonly additionalProperties: false;
            };
        };
        readonly updates: {
            readonly type: "array";
            readonly items: {
                readonly type: "object";
                readonly properties: {
                    readonly ref: {
                        readonly type: "string";
                    };
                    readonly kind: {
                        readonly type: "string";
                        readonly enum: readonly ["changed", "reassigned", "done", "cancelled"];
                    };
                    readonly new_owner: {
                        readonly type: readonly ["string", "null"];
                    };
                    readonly new_due: {
                        readonly type: readonly ["string", "null"];
                    };
                    readonly new_due_date: {
                        readonly type: readonly ["string", "null"];
                    };
                    readonly turn_id: {
                        readonly type: "string";
                    };
                    readonly quote: {
                        readonly type: "string";
                    };
                };
                readonly required: readonly ["ref", "kind", "new_owner", "new_due", "new_due_date", "turn_id", "quote"];
                readonly additionalProperties: false;
            };
        };
    };
    readonly required: readonly ["notes", "decisions", "action_items", "updates"];
    readonly additionalProperties: false;
};
declare const MEETING_MAP_FORMAT: {
    type: string;
    json_schema: {
        name: string;
        schema: {
            readonly type: "object";
            readonly properties: {
                readonly notes: {
                    readonly type: "array";
                    readonly items: {
                        readonly type: "object";
                        readonly properties: {
                            readonly text: {
                                readonly type: "string";
                            };
                            readonly turns: {
                                readonly type: "array";
                                readonly items: {
                                    readonly type: "string";
                                };
                            };
                        };
                        readonly required: readonly ["text", "turns"];
                        readonly additionalProperties: false;
                    };
                };
                readonly decisions: {
                    readonly type: "array";
                    readonly items: {
                        readonly type: "object";
                        readonly properties: {
                            readonly text: {
                                readonly type: "string";
                            };
                            readonly turn_id: {
                                readonly type: readonly ["string", "null"];
                            };
                        };
                        readonly required: readonly ["text", "turn_id"];
                        readonly additionalProperties: false;
                    };
                };
                readonly action_items: {
                    readonly type: "array";
                    readonly items: {
                        readonly type: "object";
                        readonly properties: {
                            readonly task: {
                                readonly type: "string";
                            };
                            readonly owner: {
                                readonly type: readonly ["string", "null"];
                            };
                            readonly due: {
                                readonly type: readonly ["string", "null"];
                            };
                            readonly due_date: {
                                readonly type: readonly ["string", "null"];
                            };
                            readonly turn_id: {
                                readonly type: "string";
                            };
                            readonly quote: {
                                readonly type: "string";
                            };
                        };
                        readonly required: readonly ["task", "owner", "due", "due_date", "turn_id", "quote"];
                        readonly additionalProperties: false;
                    };
                };
                readonly updates: {
                    readonly type: "array";
                    readonly items: {
                        readonly type: "object";
                        readonly properties: {
                            readonly ref: {
                                readonly type: "string";
                            };
                            readonly kind: {
                                readonly type: "string";
                                readonly enum: readonly ["changed", "reassigned", "done", "cancelled"];
                            };
                            readonly new_owner: {
                                readonly type: readonly ["string", "null"];
                            };
                            readonly new_due: {
                                readonly type: readonly ["string", "null"];
                            };
                            readonly new_due_date: {
                                readonly type: readonly ["string", "null"];
                            };
                            readonly turn_id: {
                                readonly type: "string";
                            };
                            readonly quote: {
                                readonly type: "string";
                            };
                        };
                        readonly required: readonly ["ref", "kind", "new_owner", "new_due", "new_due_date", "turn_id", "quote"];
                        readonly additionalProperties: false;
                    };
                };
            };
            readonly required: readonly ["notes", "decisions", "action_items", "updates"];
            readonly additionalProperties: false;
        };
        strict: boolean;
    };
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
declare function meetingMapPrompt(input: MeetingMapPromptInput): string;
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
interface MeetingMap {
    notes: MeetingMapNote[];
    decisions: MeetingMapDecision[];
    items: MeetingMapItem[];
    updates: MeetingMapUpdate[];
}
/**
 * The model's reply as a MeetingMap, or null when it is not a JSON object (the caller retries).
 * Untrusted: malformed entries are dropped, never thrown on.
 */
declare function parseMeetingMap(reply: string): MeetingMap | null;
interface MeetingItem {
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
    history: {
        kind: MeetingMapUpdate['kind'];
        turnId: string;
        quote: string;
    }[];
}
/** Notes, decisions and action items merged across chunks, with updates applied in order. */
declare class MeetingDigest {
    readonly notes: MeetingMapNote[];
    readonly decisions: MeetingMapDecision[];
    readonly items: MeetingItem[];
    private readonly turns;
    /** Items and updates dropped because their quote is not in the turn they name. */
    dropped: number;
    constructor(turns: MeetingTurn[]);
    /** The turn `turnId` names, when `quote` is really in it. */
    private grounded;
    add(map: MeetingMap): void;
    /** The items still open, one compact line each, for the next chunk's prompt. */
    openItemsList(limit?: number): string;
    /** What the reduce step reads: notes in order, then decisions, then items with their final state. */
    reduceLines(): string[];
}
declare const MEETING_SUMMARY_SCHEMA: {
    readonly type: "object";
    readonly properties: {
        readonly title: {
            readonly type: "string";
        };
        readonly summary: {
            readonly type: "string";
        };
        readonly people: {
            readonly type: "array";
            readonly items: {
                readonly type: "string";
            };
        };
    };
    readonly required: readonly ["title", "summary", "people"];
    readonly additionalProperties: false;
};
declare const MEETING_SUMMARY_FORMAT: {
    type: string;
    json_schema: {
        name: string;
        schema: {
            readonly type: "object";
            readonly properties: {
                readonly title: {
                    readonly type: "string";
                };
                readonly summary: {
                    readonly type: "string";
                };
                readonly people: {
                    readonly type: "array";
                    readonly items: {
                        readonly type: "string";
                    };
                };
            };
            readonly required: readonly ["title", "summary", "people"];
            readonly additionalProperties: false;
        };
        strict: boolean;
    };
};
/** Summary length grows with the meeting: about one word in fifteen, from 80 to 700 words. */
declare function summaryWordTarget(transcriptWords: number): number;
declare function meetingReducePrompt(input: {
    lines: string[];
    startedMs: number;
    targetWords: number;
    /** False when these lines are one group of a longer meeting, condensed before the final pass. */
    final: boolean;
    notice?: string;
}): string;
interface MeetingSummary {
    title: string;
    summary: string;
    people: string[];
}
declare function parseMeetingSummary(reply: string): MeetingSummary | null;
/** Lines split into groups of at most `budgetTokens` each, in order (the recursive reduce). */
declare function groupLines(lines: string[], budgetTokens: number, countTokens: CountTokens): string[][];
/**
 * Reduce a meeting's notes into one summary whose length follows the call's. Notes that do not fit
 * `budgetTokens` are condensed group by group first, recursively, until they do. A group that
 * could not be condensed is kept as it is: nothing is dropped. The host runs the model: `complete`
 * answers one reduce prompt (with MEETING_SUMMARY_FORMAT) in at most `maxTokens`.
 */
declare function reduceMeetingNotes(input: {
    lines: string[];
    /** Words in the transcript; the summary's length follows it. */
    transcriptWords: number;
    startedMs: number;
    budgetTokens: number;
    countTokens: CountTokens;
    notice?: string;
    complete: (prompt: string, maxTokens: number) => Promise<string>;
}): Promise<MeetingSummary | null>;

export { CITED_SENTENCES_FORMAT, CITED_SENTENCES_SCHEMA, CitationRegistry, type CitedSentence, DAY as DAY_MS, type EntityRecallPort, FTS_SCHEMA_VERSION, FTS_TOKENIZE, FTS_TRIGRAM_TOKENIZE, type Fused, type Int8Calibration, Int8Index, MEETING_MAP_FORMAT, MEETING_MAP_SCHEMA, MEETING_SUMMARY_FORMAT, MEETING_SUMMARY_SCHEMA, MeetingDigest, type MeetingItem, type MeetingMap, type MeetingSummary, type MeetingTurn, type QueryEmbedPort, RRF_K60, type RankList, type RecordBlock, type RecordHit, type RecordRerankPort, type RecordSearchDeps, type RecordSearchOptions, type RecordSearchResult, RecordSearchService, type RecordSearchStatus, type RecordSource, type RecordVectorPort, type ScoredRecord, type TimeWindow, type TrigramQuery, type VectorHit, calibrate, combinedScore, describeRecordStatus, fillByBudget, formatDay, formatItemTime, formatTurnTime, ftsQuery, ftsTrigramQuery, ftsTypeahead, fuseLists, groupLines, jaccard, keepCitedSentences, meetingDocumentText, meetingMapPrompt, meetingReducePrompt, meetingTurns, mmr, needsTrigram, normaliseForIndex, packTurns, parseMeetingMap, parseMeetingSummary, parseTimeWindow, parseTranscriptLine, quantize, quoteAppears, rankSeed, recencyOf, recordBlock, reduceMeetingNotes, renderTurn, resolveDatesRule, resolveDueAt, setJaccard, summaryWordTarget, temporalProximity, timeAnchor, transcriptLine, withoutTimePhrase, wordSet };
