type IssueCategory = 'spelling' | 'grammar' | 'punctuation' | 'style' | 'clarity' | 'tone' | 'word-choice';
type IssueSeverity = 'error' | 'warning' | 'suggestion';
/**
 * The single ordering of severities — higher = more serious. Shared by merge
 * (priority when two flags overlap) and score (penalty weight per issue) so the
 * two never drift. Do not redefine this map anywhere else.
 */
declare const SEVERITY_RANK: Record<IssueSeverity, number>;
/**
 * The DEFAULT severity for a category, used when a producer (e.g. the LLM pass)
 * has no per-item severity of its own. The rule catalog sets explicit per-rule
 * severities that intentionally override this — this is only the fallback.
 */
declare const CATEGORY_SEVERITY: Record<IssueCategory, IssueSeverity>;
/** The default severity for a category (single source of truth). */
declare function defaultSeverityFor(category: IssueCategory): IssueSeverity;
type IssueSource = 'rules' | 'llm' | 'model';
/**
 * A grammar checker the engine consults on the live pass in addition to the built-in rules. Desktop
 * supplies a GECToR-backed one (a small on-device model specialized for grammatical error
 * correction). Injected so the engine stays portable and the implementation is swappable — the rest
 * of the app depends on this interface, never the concrete checker. Returns issues in the same
 * contract everything else speaks.
 */
interface GrammarChecker {
    check(text: string): Promise<Issue[]>;
    /** True once the underlying model is downloaded + loaded and ready to check. */
    ready(): boolean;
}
/** A single flagged span in the text. The one contract both engines + the UI speak. */
interface Issue {
    /** [start, end) character offsets into the ORIGINAL text. */
    span: [start: number, end: number];
    category: IssueCategory;
    severity: IssueSeverity;
    /** Human-readable explanation, e.g. "Passive voice — consider active". */
    message: string;
    /** Ordered best-first. May be empty (advisory only). */
    replacements: string[];
    source: IssueSource;
    /** Stable id of the rule that produced this (rules only). */
    ruleId?: string;
}
/**
 * How deep a check goes. `live` is correctness only (spelling, grammar, punctuation): the
 * underlines shown while typing. `review` adds clarity, style and word choice for the side panel.
 */
type CheckMode = 'live' | 'review';
/** The categories each mode may show. Single source of truth for the live/review split. */
declare const MODE_CATEGORIES: Record<CheckMode, ReadonlySet<IssueCategory>>;
/**
 * Names and terms the user knows (contacts, CRM entities, added words). Never flagged as
 * misspellings. Synchronous because the live check asks per word; the host keeps the set in
 * memory and refreshes it on its own schedule.
 */
interface DictionaryProvider {
    /** True when `word` is known. Case-insensitive. */
    has(word: string): boolean;
    /** Changes whenever the set changes, so a checker drops results computed with the old set. */
    readonly version: number;
}
/** The local model transport. Desktop wraps the llama gateway; mobile wraps llama.rn. */
interface CompletionClient {
    /** Grammar/JSON-constrained completion. Returns the parsed object. */
    json<T>(prompt: string, schema: object, opts?: {
        maxTokens?: number;
    }): Promise<T>;
    /** Streaming completion. Calls onToken per chunk; resolves with the full text. */
    stream(prompt: string, onToken: (t: string) => void, opts?: {
        maxTokens?: number;
    }): Promise<string>;
}
interface AcceptedEdit {
    original: string;
    replacement: string;
    category: IssueCategory;
    /** App/surface the edit happened in, e.g. 'chat', 'Gmail'. */
    surface?: string;
}
interface EditFeedback {
    original: string;
    suggested: string;
    accepted: boolean;
    category: IssueCategory;
}
/**
 * The shared brain. Desktop implements this over crm/rag/preferences; mobile over
 * its own stores. Every method has a safe no-op default so the engine runs without it.
 */
interface ContextStore {
    /** Entity names + aliases + custom dictionary → never flag these as misspellings. */
    knownTerms(): Promise<Set<string>>;
    /** Composed "how you write" block (style guides + learned + observed), prepended to
     *  rewrite/companion prompts. `domain` activates scoped style guides. */
    styleContext(domain?: string): Promise<string>;
    recordAccepted(edit: AcceptedEdit): Promise<void>;
    recordFeedback(feedback: EditFeedback): Promise<void>;
    teachTerm(term: string): Promise<void>;
}
/** Every rewrite action, in one canonical list. Other code validates an
 *  incoming action against this array; the RewriteAction type is derived from it
 *  so the two can never drift. */
declare const REWRITE_ACTIONS: readonly ["improve", "tone", "shorten", "expand", "simplify", "fix-grammar", "translate", "persuasive", "structure"];
type RewriteAction = (typeof REWRITE_ACTIONS)[number];
/** The actions that change wording: every action but Structure (which is a layout, not an action). */
type WordingAction = Exclude<RewriteAction, 'structure'>;
/** The wording row a picker shows, in order. Translate and Tone take their own extra field. */
declare const WORDING_ACTIONS: readonly WordingAction[];
/**
 * Tones a picker offers. `tone` is free text, so a host may send its own too. Persuasive is an
 * action, not a tone: it brings its own rules (benefit first, "you" over "we"), so it shows once.
 */
declare const REWRITE_TONES: readonly ["formal", "casual", "friendly", "confident"];
type RewriteTone = (typeof REWRITE_TONES)[number];
/**
 * `keep`: the text keeps its own layout (lists, paragraphs, labels), whatever the action.
 * `auto`: the layout is kept, and a result that is a wall of text (needsLayout) is laid out. What
 * Improve does on every surface: formatting comes with the rewrite, with no switch for it.
 * `lay-out`: the text is laid out for reading (real lists as lists, short paragraphs) with the
 * user's own words: never reworded, every label, list and link kept, checked after the model.
 */
type RewriteLayout = 'keep' | 'auto' | 'lay-out';
declare const REWRITE_LAYOUTS: readonly RewriteLayout[];
declare const WORDING_LABELS: Readonly<Record<WordingAction, string>>;
declare const TONE_LABELS: Readonly<Record<RewriteTone, string>>;
/** The tone row's "no tone chosen" choice (sends no tone). */
declare const SAME_TONE_LABEL = "Same tone";
/** The layout switch: off keeps the text's layout, on lays it out. */
declare const LAYOUT_LABELS: Readonly<Record<RewriteLayout, string>>;
/** The rows a picker draws, in order, ready to map. */
declare const WORDING_OPTIONS: readonly {
    id: WordingAction;
    label: string;
}[];
declare const TONE_OPTIONS: readonly {
    id: RewriteTone;
    label: string;
}[];
interface RewriteRequest {
    text: string;
    action: RewriteAction;
    /** For action 'translate'. */
    targetLanguage?: string;
    /** The tone to write in, with any wording action ('improve' + 'formal'). For action 'tone' it
     *  overrides the default tone, as before. */
    tone?: string;
    /** Keep the layout (default) or lay the result out. Composes with every action and tone. */
    layout?: RewriteLayout;
    /** A voice/personality to emulate, e.g. 'David Ogilvy' or a template style. Any action. */
    voice?: string;
    /** Where the text will be published, e.g. 'Email', 'Twitter/X', 'LinkedIn'. Tailors format +
     *  length + register to the channel. Any action. */
    destination?: string;
    /** For a laid-out result (`layout: 'lay-out'` or action 'structure'): Markdown where the field
     *  renders it, plain line breaks where not. Default from `formatTargetFor(surface)`. */
    format?: 'markdown' | 'plain';
    /** Versions already shown: the model writes a different one ("another version"). */
    previous?: string[];
    /** The text around the one being rewritten, so the version fits what comes before and after.
     *  Read only: it is never rewritten or returned. */
    context?: string;
    /** What the writer wants the text to do, in their own words ("ask for stage, budget and
     *  timeline"). The version is written to do that: it may add questions, a list, a greeting or a
     *  sign-off, so the shape of the draft is not kept. */
    direction?: string;
    /** For a directed version: what the writer's own records say (their name, the people named,
     *  free times). Read only; used where it helps, never quoted as a source. See replyFacts. */
    facts?: string;
}

interface YouWeRatio {
    /** you, your, yours, yourself, yourselves. */
    you: number;
    /** we, us, our, ours, ourselves, I, me, my, mine, myself. */
    we: number;
    /** you / we; null when there is no we/I (JSON has no Infinity). */
    ratio: number | null;
    /** The standard's target: you at least twice we/I. */
    target: number;
    meetsTarget: boolean;
}
/**
 * The you:we count. Null when the text doesn't address a reader (no "you" at all, or under 40
 * words), where the ratio means nothing. "I" counts only as the capital pronoun.
 */
declare function youWeRatio(text: string): YouWeRatio | null;
interface SoWhatFinding {
    /** Offsets of the claim in the text. */
    span: [number, number];
    /** The claim as written. */
    claim: string;
    /** Why the reader may not see what they get, in one line. */
    why: string;
    /**
     * The paragraph rewritten benefit first, using only facts in the text; null when a benefit
     * can't be stated without inventing one (then `why` says what to add).
     */
    rewrite: string | null;
    /** The paragraph the rewrite replaces. */
    paragraphSpan: [number, number];
}
interface ParagraphRef {
    index: number;
    text: string;
    start: number;
    end: number;
}
/**
 * Prose paragraphs with offsets. Read as Markdown blocks, so a list is a list even with no blank line
 * before it ("What we do:" then "- item"); headings, lists, code, quotes and tables are left out.
 */
declare function proseParagraphs(text: string): ParagraphRef[];
/** The model prompt: the standard (cached prefix), the task, then the numbered paragraphs. */
declare function buildSoWhatPrompt(paragraphs: ParagraphRef[]): {
    prompt: string;
    schema: object;
};
/**
 * Turn the model's answer into findings with offsets. A claim that isn't quoted exactly from its
 * paragraph is dropped: an offset the model made up would underline the wrong words.
 */
declare function parseSoWhat(answer: {
    findings?: {
        paragraph?: unknown;
        claim?: unknown;
        why?: unknown;
        rewrite?: unknown;
    }[];
}, paragraphs: ParagraphRef[]): SoWhatFinding[];
/** Run the "So what?" pass. Empty when the text isn't English, has no prose, or the model fails. */
declare function soWhatReview(text: string, client: CompletionClient): Promise<SoWhatFinding[]>;
interface WallOfTextFinding {
    /** The paragraph. */
    span: [number, number];
    /** Over ~90 words, or 3+ list-like items written inline. */
    reason: 'long-paragraph' | 'inline-list';
    words: number;
    /** For 'inline-list': how many items. */
    items?: number;
    /** The one-tap fix: lay it out (`layout: 'lay-out'`; 'structure' is its request name). */
    suggest: 'structure';
}
declare const WALL_OF_TEXT_WORDS = 90;
/**
 * Paragraphs that read as a wall of text. Prose paragraphs only; lists, code and tables are skipped.
 * A paragraph the writer already broke into lines (one item or point per line) is judged line by
 * line: it is laid out, so only a line that is itself a wall is flagged.
 */
declare function wallOfText(text: string): WallOfTextFinding[];
interface ReviewSignals {
    /** Null when the text doesn't address a reader. */
    youWe: YouWeRatio | null;
    /** Paragraphs to offer the Structure rewrite for. Empty when none. */
    wallOfText: WallOfTextFinding[];
    /** Present only when the "So what?" pass ran (on request, with a model loaded). */
    soWhat?: SoWhatFinding[];
}
/**
 * True when a review found nothing: no issue and no signal (no wall of text, no "So what?" finding,
 * "you" at target or not measured). The one test for "Looks good": a surface never shows it, or a
 * score of 100, beside an issue or a signal.
 */
declare function isCleanReview(review: {
    issues: readonly Issue[];
    signals: ReviewSignals;
}): boolean;
/**
 * The review score: the issues (scoreText), with each signal weighed as a suggestion. 100 only for a
 * clean review, so the number, the list and "Looks good" tell one story.
 */
declare function scoreReview(text: string, issues: readonly Issue[], signals: ReviewSignals): number;
/**
 * Does the text need laying out? A wall of text (see wallOfText) or a prose paragraph of more than 4
 * sentences. A text that is already laid out (Ali's labelled list) needs no model call.
 */
declare function needsLayout(text: string): boolean;
/**
 * The signals from a review reply, checked against the text they were found in: malformed or
 * out-of-range parts are dropped, and the you:we ratio is worked out again from the counts.
 */
declare function parseReviewSignals(raw: unknown, length: number): ReviewSignals;
declare const NO_SIGNALS: ReviewSignals;
interface MergedReview {
    issues: Issue[];
    signals: ReviewSignals;
    score: number;
    clean: boolean;
}
/**
 * The desktop's review with the local live check's issues added where the desktop has none at that
 * place (the desktop's issue wins a place it already marked), so a review never reads clean while
 * the page underlines a word. Score and `clean` come from the same rule as the review itself; the
 * score is also never above the desktop's own. `desktop` null: the desktop did not answer, and the
 * local check alone shows.
 */
declare function mergeReview(desktop: {
    issues: readonly Issue[];
    signals?: ReviewSignals;
    score?: number | null;
} | null, local: readonly Issue[], text: string): MergedReview;

declare const WRITING_API: {
    readonly grammar: "/v1/writing/grammar";
    readonly rewrite: "/v1/writing/rewrite";
    readonly tone: "/v1/writing/tone";
    readonly teachTerm: "/v1/writing/teach-term";
    readonly feedback: "/v1/writing/feedback";
    readonly status: "/v1/writing/status";
};
type WritingEndpoint = keyof typeof WRITING_API;
/** Why a call failed. The client turns each into the one-line state the plan names. */
type WritingErrorCode = 
/** The desktop app isn't running or unreachable (client-side only). */
'not-running'
/** The caller isn't paired with this desktop. */
 | 'unpaired'
/** Scribe is a Pro feature and this install isn't Pro. */
 | 'not-pro'
/** A rewrite, tone or review call needs a chat model and none is loaded. */
 | 'no-model'
/** The model is busy (e.g. a chat reply); the call may retry. */
 | 'busy' | 'bad-request' | 'internal';
interface WritingError {
    error: WritingErrorCode;
    message: string;
    /** For `no-model`: the model the app recommends loading. */
    recommendedModel?: string;
}
interface GrammarRequest {
    text: string;
    /** The field's formatted content. When sent, the check runs on it as Markdown (so a list is
     *  read as a list) and the response's `text` is the Markdown its offsets point into. */
    html?: string;
    /** `live` (default): correctness only. `review`: everything, plus the LLM pass when a model is loaded. */
    mode?: CheckMode;
    /** Where the text is, e.g. 'mail.google.com', 'com.apple.mail', 'notes'. Picks the style guide. */
    surface?: string;
    /** Review mode only: also run the model "So what?" pass (needs a loaded model). */
    soWhat?: boolean;
}
interface GrammarResponse {
    /** Offsets into `GrammarRequest.text` (or into `text` below when `html` was sent), sorted,
     *  non-overlapping. Empty when `language` is null. */
    issues: Issue[];
    /** When the request sent `html`: the Markdown that was checked. */
    text?: string;
    /** Review mode only: true when nothing at all was found (no issue and no signal). A surface
     *  says "Looks good" and shows 100 only when this is true. */
    clean?: boolean;
    /** BCP-47 base of the text when it is checkable ('en'); null when the text isn't English. */
    language: string | null;
    /** 0-100, only in review mode. */
    score?: number;
    /** Review mode only: the you:we ratio and, when asked for, the "So what?" findings. */
    signals?: ReviewSignals;
    /** Whether the grammar model took part. Rules always do. */
    grammarModel: GrammarModelState;
}
/**
 * One rewrite: a wording action, an optional tone and a layout, composed. Build it with
 * `composeRewriteRequest`, read it with `parseRewriteApiRequest` (see ../request.ts).
 *
 * - `action`: the wording (improve, simplify = Clearer, shorten, expand, fix-grammar, persuasive,
 *   translate), or 'tone' when only the tone changes, or 'structure' when only the layout does.
 * - `tone`: with any action ('improve' + 'formal'); with 'tone', the tone to write in.
 * - `layout`: 'keep' (default) keeps lists, labels and paragraphs; 'auto' keeps them and lays out a
 *   result that is a wall of text; 'lay-out' lays the result out in the user's own words.
 *   `{ action: 'structure' }` is the same as layout alone.
 * - `html`: the field's formatted content; `text` stays its plain text for older servers.
 */
interface RewriteApiRequest {
    text: string;
    action: RewriteAction;
    /** How many versions: 1 (default; the UI asks for another with `previous`). 3 still works. */
    options?: 1 | 3;
    /** The tone to write in, e.g. 'formal', 'casual', 'persuasive'. Any action. */
    tone?: string;
    /** 'lay-out' lays the result out (never rewording it); 'auto' only a wall of text; default 'keep'. */
    layout?: RewriteLayout;
    /** The field's formatted content (HTML). Lists, labels, emphasis and links survive. */
    html?: string;
    /** For action 'translate'. */
    targetLanguage?: string;
    /** A voice to emulate. */
    voice?: string;
    /** Where the text will be published ('Email', 'Slack', ...). */
    destination?: string;
    surface?: string;
    /** For a laid-out result: the output format. Default `formatTargetFor(surface)`. */
    format?: 'markdown' | 'plain';
    /** "Another version": the versions already shown. Each request streams one new version. */
    previous?: string[];
    /** The text around the one being rewritten (read only), so the version fits it. */
    context?: string;
    /** What the writer wants the text to do, in their own words. */
    direction?: string;
    /** What the writer's own records say, for a directed version (see replyFacts). */
    facts?: string;
}
/**
 * One SSE `data:` payload. Tokens of different options may interleave. `reset`: drop what was
 * streamed for that option (the rewrite changed the text's shape and is being redone).
 */
type RewriteStreamEvent = {
    type: 'token';
    option: number;
    text: string;
} | {
    type: 'reset';
    option: number;
} | {
    type: 'done';
    options: string[];
} | ({
    type: 'error';
} & WritingError);
declare const REWRITE_STREAM_CONTENT_TYPE = "text/event-stream";
/**
 * One poll of a running rewrite, for hosts that read the stream in steps (the extension's
 * `rewriteRead`) instead of over SSE.
 */
interface RewriteReadResponse {
    /** The text from `from` (default 0) up to what is written now. */
    text: string;
    /** The text's length now: the `from` for the next read. */
    length: number;
    /** Changes when the version is redone (it broke the text's shape): drop what was read, read from 0. */
    restarts: number;
    /** True while the chat model starts; the text begins once it has. */
    warming?: boolean;
    done: boolean;
    error?: WritingErrorCode;
}
/** Encode one event as an SSE frame. */
declare function encodeRewriteEvent(event: RewriteStreamEvent): string;
/**
 * Parse SSE frames from a buffer. Returns the complete events and the unparsed tail to prepend
 * to the next chunk. Frames that aren't valid JSON events are skipped.
 */
declare function parseRewriteEvents(buffer: string): {
    events: RewriteStreamEvent[];
    rest: string;
};
type ToneLabel = 'neutral' | 'friendly' | 'formal' | 'casual' | 'confident' | 'hesitant' | 'harsh';
interface ToneReading {
    label: ToneLabel;
    /** True when a softer version is worth offering before send. */
    harsh: boolean;
    /** 0-1. */
    confidence: number;
    /** Short reasons, e.g. 'ALL CAPS', 'blame ("you always")'. */
    signals: string[];
    source: 'heuristic' | 'llm';
}
interface ToneRequest {
    text: string;
    /** Ask the loaded model when the heuristic is unsure. Default false (heuristic only, instant). */
    deep?: boolean;
}
interface ToneResponse {
    /** Null when the text isn't English or is too short to read. */
    tone: ToneReading | null;
}
interface TeachTermRequest {
    term: string;
    /** Undo: forget the term again. */
    remove?: boolean;
}
interface TeachTermResponse {
    term: string;
    known: boolean;
}
interface FeedbackRequest {
    original: string;
    suggested: string;
    accepted: boolean;
    category: IssueCategory;
    ruleId?: string;
    surface?: string;
}
/** What "Wrong" taught, so the card can say it in one line and offer Undo. */
type Learned = {
    kind: 'term';
    term: string;
} | {
    kind: 'rule-muted';
    ruleId: string;
};
interface FeedbackResponse {
    learned: Learned | null;
}
type GrammarModelState = {
    state: 'absent';
} | {
    state: 'downloading';
    progress: number;
} | {
    state: 'ready';
} | {
    state: 'error';
    message: string;
};
interface StatusResponse {
    pro: boolean;
    /** Rules and spelling are always available once the app runs. */
    rules: true;
    grammarModel: GrammarModelState;
    rewriteModel: {
        loaded: boolean;
        name?: string;
        recommended?: string;
        /** True while the chat model starts; rewrites begin once it has. */
        warming?: boolean;
    };
    /** The engine version, for cache invalidation on the client. */
    version: string;
}

interface RuleContext {
    text: string;
    /** True if the word is a known name/term (entity, custom dictionary) — never flag it. */
    isKnownTerm: (word: string) => boolean;
}
interface Rule {
    id: string;
    /** Which check toggle gates this rule. */
    group: 'style' | 'clarity' | 'punctuation' | 'grammar';
    check(ctx: RuleContext): Issue[];
}

type Tone = 'neutral' | 'professional' | 'friendly' | 'confident' | 'concise' | 'academic' | 'casual';
type Audience = 'general' | 'knowledgeable' | 'expert';
type Formality = 'informal' | 'neutral' | 'formal';
type Domain = 'general' | 'email' | 'academic' | 'creative' | 'technical' | 'casual';
/** How the system-wide feature decides which apps it runs in. */
interface AppRules {
    mode: 'all' | 'allowlist' | 'denylist';
    /** macOS bundle ids (or app names) it's allowed in (allowlist mode). */
    allow: string[];
    /** macOS bundle ids it's disabled in (denylist mode). */
    deny: string[];
}
interface CheckToggles {
    spelling: boolean;
    grammar: boolean;
    punctuation: boolean;
    style: boolean;
    clarity: boolean;
    /** Reserved: the tone-consistency check is an LLM/on-demand pass, not one of the
     *  synchronous rule groups, so no Rule.group maps to it (see GROUP_TO_CHECK). Kept
     *  as a user toggle for that pass; it deliberately gates none of the DEFAULT_RULES. */
    toneConsistency: boolean;
}
/**
 * The explicit, type-safe bridge from a Rule's `group` to the CheckToggles key
 * that gates it. This is the single source of truth: adding a new Rule.group
 * without a mapping here is a compile error, so no rule can slip through an
 * `?? true` silent fallback. Spelling is handled separately (it's SymSpell, not
 * a Rule), so it is not a Rule.group and not listed here.
 */
declare const GROUP_TO_CHECK: Record<Rule['group'], keyof CheckToggles>;
/** Is the given rule enabled under these toggles? Type-safe: every Rule.group
 *  maps to a real CheckToggles key via GROUP_TO_CHECK, no silent fallback. */
declare function isRuleEnabled(group: Rule['group'], checks: CheckToggles): boolean;
/** The companion (converse/brainstorm/think) capability, distinct from correction. */
interface CompanionSettings {
    enabled: boolean;
    /** Enable the model's reasoning ("thinking mode") for brainstorm/think actions. */
    thinkingMode: boolean;
    /** Pull entities/RAG/preferences from the shared brain into companion + rewrite context. */
    useMemoryContext: boolean;
    /** Fold what you write + companion sessions into memory as observations (like dictation). */
    createEntities: boolean;
}
interface WritingSettings {
    /** Master on/off. */
    enabled: boolean;
    /** Correction dialect, e.g. 'en-US', 'en-GB'. */
    language: string;
    /** If set, exposes the Translate action targeting this language. */
    translateTo?: string;
    defaultTone: Tone;
    audience: Audience;
    formality: Formality;
    domain: Domain;
    /** Free-text steer, e.g. "sound like a calm senior engineer". */
    customToneNote?: string;
    surfaces: {
        inApp: boolean;
        systemWide: boolean;
        /** Draw live inline squiggles in other apps (the native overlay), not just the hotkey. */
        inlineOverlay: boolean;
    };
    appRules: AppRules;
    /** Epoch ms; while now < pausedUntil the companion is snoozed everywhere. */
    pausedUntil?: number;
    trigger: 'realtime' | 'on-pause' | 'manual';
    applyMode: 'suggest' | 'autofix';
    showDiff: boolean;
    checks: CheckToggles;
    companion: CompanionSettings;
    /** Never-flag terms on top of the entity-derived dictionary. */
    customDictionary: string[];
    /** Accelerator string for the global hotkey (Voice is Option+Space). */
    hotkey: string;
}
/** Every check turned on — the default, and the fallback the proofreader uses when
 *  no toggles are supplied. Single source of truth for "all checks enabled". */
declare const ALL_CHECKS_ON: CheckToggles;
declare const DEFAULT_WRITING_SETTINGS: WritingSettings;
/**
 * Validate a renderer-supplied settings patch against the known shape, keeping only
 * recognized keys and coercing/validating each. Nested objects fall back to the current
 * value for any invalid field. Returns a safe partial to merge.
 */
declare function sanitizeWritingSettingsPatch(patch: unknown, current: WritingSettings): Partial<WritingSettings>;
/** Is the companion active right now, given master switch + snooze? */
declare function isActive(s: WritingSettings, now: number): boolean;
/** Should it run in the given app (system-wide), per app rules? The DENY (disabled-apps) list
 *  always wins — a user who disabled an app means it, in every mode. 'allowlist' further restricts
 *  to the allow list; 'all' / 'denylist' run everywhere the deny list doesn't block. */
declare function isAllowedApp(rules: AppRules, appId: string): boolean;

interface Speller {
    /** True when the word is in the list. Case-insensitive. */
    has(word: string): boolean;
    /** Corrections, best first (edit distance, then frequency). Empty when none are close. */
    suggest(word: string, max?: number): string[];
}
interface SpellerOptions {
    /** Index only the N most frequent words for suggestions. Membership still covers every word. */
    suggestTop?: number;
    /** Max edit distance for suggestions. Default 2. */
    maxEdit?: number;
    /** SymSpell prefix length. Default 5: 22 MB and ~80 ms to build over the full list, with the same top corrections as 7. */
    prefixLength?: number;
    /** Deletes indexed per word. Default 1: a quarter of the memory of 2, and a query's own
     *  deletes still reach nearly every word within `maxEdit`. */
    indexDepth?: number;
}
/**
 * A speller over `words`, most frequent first. Rank stands in for frequency. Words added later
 * (`add`) are known and suggested.
 */
declare function createSpeller(words: readonly string[], opts?: SpellerOptions): Speller & {
    add(word: string): void;
    readonly size: number;
};
/**
 * Where the word list comes from, for hosts that can't load the bundled chunk with `import()`
 * (a content script). The loader returns the text of `dist/english-words.txt`, e.g.
 * `() => fetch(chrome.runtime.getURL('english-words.txt')).then((r) => r.text())`.
 * Call before the first check.
 */
declare function setEnglishDictionarySource(loader: () => Promise<string>): void;
/** A speller from the text of `english-words.txt` (words most frequent first, space-separated). */
declare function spellerFromWordList(text: string, opts?: SpellerOptions): Speller & {
    readonly size: number;
};
/**
 * The English dictionary (SymSpell's frequency_dictionary_en_82_765, MIT): from the source set by
 * `setEnglishDictionarySource`, else the bundled chunk. Loaded once per runtime; later calls share it.
 */
declare function loadEnglishDictionary(opts?: SpellerOptions): Promise<Speller & {
    readonly size: number;
}>;

interface CheckerOptions {
    /** Default 'live'. */
    mode?: CheckMode;
    /** Names and terms never flagged. */
    dictionary?: DictionaryProvider;
    /**
     * The word list. Default: the bundled English dictionary, loaded lazily on first check. Until it
     * is ready, spelling is skipped and rules still run; `ready()` resolves when it is loaded.
     */
    speller?: Speller | (() => Promise<Speller>);
    /** Per-group toggles from the user's settings. Mode filtering applies on top. */
    checks?: CheckToggles;
    /** Paragraph cache size. Default 512. */
    cacheSize?: number;
}
interface Paragraph {
    text: string;
    start: number;
    end: number;
}
interface IncrementalChecker {
    /** Sync, model-free. Safe on every keystroke. */
    check(text: string): Issue[];
    /**
     * `check`, plus the grammar model on the paragraphs whose sentences are finished. Model issues
     * are cached per paragraph like rule issues.
     */
    checkWithModel(text: string, model: GrammarChecker): Promise<Issue[]>;
    /** Resolves when the dictionary is loaded. Recheck then: spelling was skipped before. */
    ready(): Promise<void>;
    readonly mode: CheckMode;
    setMode(mode: CheckMode): void;
    setChecks(checks: CheckToggles): void;
    /** Drop every cached result (e.g. after the user teaches a word). */
    clear(): void;
}
/**
 * Paragraphs are separated by a blank line or a single newline: a chat box or an email uses single
 * newlines between lines, and a line is the unit people edit. Offsets are into `text`.
 */
declare function splitParagraphs(text: string): Paragraph[];
declare function createChecker(opts?: CheckerOptions): IncrementalChecker;
/** A DictionaryProvider over a plain list, for hosts that hold the names in memory. */
declare function createDictionaryProvider(words?: Iterable<string>): DictionaryProvider & {
    add(word: string): void;
    remove(word: string): void;
    replace(words: Iterable<string>): void;
};

/** Inline spans that are never checked. Pure. */
declare function protectedRanges(text: string): [number, number][];
/**
 * Multi-line regions that are never checked: YAML frontmatter at the top, fenced code (``` and
 * ~~~), math blocks ($$), HTML comments and Markdown tables' separator rows. Offsets cover whole
 * lines. Pure.
 */
declare function protectedBlocks(text: string): [number, number][];

/**
 * 'en' when the text reads as English (or is too short to tell and uses the Latin script),
 * null otherwise.
 */
declare function detectLanguage(text: string): 'en' | null;

/** True if `lc` (lowercased) is a real contraction: a known head + a standard clitic. `headOk`
 *  validates the pre-apostrophe part against the spell dict / broad lexicon. Pure + exported. */
declare function isContraction(lc: string, headOk: (base: string) => boolean): boolean;
/** The message on a word with no close dictionary word: no fix, only "Add to dictionary". */
declare const UNKNOWN_WORD_MESSAGE = "Not a word Scribe knows.";
interface ProofreadOptions {
    /** Known names/terms (entities + custom dictionary) — never flagged as misspellings. */
    isKnownTerm?: (word: string) => boolean;
    /**
     * Broad validity check — a large lexicon (OS dictionary on desktop, a bundled list
     * on mobile). A word that IS valid here is never flagged, even if it's absent from
     * the compact frequency list used to RANK suggestions. Injected so the engine stays
     * portable; without it, only the frequency list gates spelling (more false positives).
     */
    isValidWord?: (word: string) => boolean;
    checks?: CheckToggles;
    /**
     * Upper bound on returned issues — a guard for very large documents where thousands
     * of flags would jank the live-squiggle render. mergeIssues already sorts by position,
     * so capping keeps the earliest N by position. Under the cap, behavior is unchanged.
     */
    maxIssues?: number;
}
declare class RuleProofreader {
    private readonly spell;
    private readonly rules;
    /** `spell` null: rules only, no spelling (the dictionary is still loading). */
    constructor(spell: Speller | null, rules?: Rule[]);
    check(text: string, opts?: ProofreadOptions): Issue[];
    private spelling;
}

declare function mergeIssues(issues: Issue[]): Issue[];

/** The writing standard every rewrite follows (see ../standard.ts). Kept under its PR 23 name. */
declare const NO_AI_TELLS: string;
/**
 * Build the rewrite prompt. `styleContext` is the user's own voice/preferences from the shared brain.
 * A request with a wording action builds the wording prompt (tone composed in, the layout kept);
 * layout alone builds the layout prompt. A combined request's layout is a second pass over the
 * wording result (see rewriteKeepingShape), so it is never in this prompt.
 */
declare function buildRewritePrompt(req: RewriteRequest, settings: WritingSettings, styleContext?: string): string;
/**
 * The layout prompt: the layout rules and the target format, then the text. No writing standard:
 * its "fix errors, cut filler" is rewording, which laying out never does. Byte-stable prefix.
 */
declare function buildLayoutPrompt(text: string, format?: 'markdown' | 'plain'): string;
/** Companion prompt: brainstorm / think-with-me, grounded in the writer's data. */
declare function buildCompanionPrompt(userPrompt: string, selection?: string, styleContext?: string): string;
/** Deeper grammar/clarity pass via the model. On-demand (not per keystroke). */
declare class LlmProofreader {
    private readonly client;
    constructor(client: CompletionClient);
    check(text: string): Promise<Issue[]>;
}
declare class LlmRewriter {
    private readonly client;
    constructor(client: CompletionClient);
    /** One version, streamed, keeping the Markdown block shape (see rewriteKeepingShape). */
    rewrite(req: RewriteRequest, settings: WritingSettings, styleContext: string, onToken: (t: string) => void, onReset?: (differences: string[]) => void): Promise<string>;
}
/**
 * A rewrite that comes back with the source's lists and links, laid out when asked. Wording and
 * layout are separate passes, each checked:
 *
 * - Wording (any action but Structure) keeps the Markdown block shape. Layout the model added that
 *   the source lacks (a list, a heading, bold) is undone locally, with no retry. If a source list was
 *   lost or flattened, a label or a link dropped, asks once more with the differences named; if that
 *   fails too, rewrites each list item and paragraph on its own and puts them back in the source's
 *   structure. Translate is checked the same way, except that its labels are translated too.
 * - Layout (`layout: 'lay-out'`, or action Structure; or `'auto'` when the result is a wall of
 *   text) lays out the wording result, or the source when there is no wording action, and never
 *   rewords it (see layOut).
 *
 * `onReset(differences)` tells the UI to drop what was streamed (the text being replaced) and says
 * why, for the host's log.
 */
declare function rewriteKeepingShape(client: CompletionClient, req: RewriteRequest, settings: WritingSettings, styleContext: string, onToken: (t: string) => void, onReset?: (differences: string[]) => void): Promise<string>;
/**
 * Lay `source` out without rewording it. Text that is already laid out (no wall, no paragraph over
 * 4 sentences) comes back as it is, with no model call. Otherwise streams the model's layout and
 * checks it word for word,
 * with every list, label and link (compareLayout). If it changed the words, asks once more with the
 * difference named; if that fails too, lays the text out by rules (paragraphs and inline lists,
 * every word kept), and if even that would change a word, returns the source as written.
 */
declare function layOut(client: CompletionClient, source: string, format: "markdown" | "plain" | undefined, onToken: (t: string) => void, onReset?: (differences: string[]) => void): Promise<string>;
/** The line the model writes between options. */
declare const REWRITE_OPTION_SEPARATOR = "---";
/**
 * Prompt for `count` distinct rewrites in one completion, separated by a line holding only
 * `---`. One completion (not three) keeps the prompt cache warm and the first token fast.
 */
declare function buildRewriteOptionsPrompt(req: RewriteRequest, settings: WritingSettings, styleContext?: string, count?: number): string;
/** Split a finished multi-version completion into clean options (empty ones dropped). */
declare function parseRewriteOptions(output: string): string[];
/**
 * Routes streamed tokens of a multi-version completion to their option index, for the
 * `/v1/writing/rewrite` SSE stream. Holds back a partial line that may turn out to be a separator.
 */
declare class RewriteOptionsSplitter {
    private option;
    private pending;
    private readonly texts;
    /** Feed a token; returns the text to emit now for each option it touched. */
    push(token: string): {
        option: number;
        text: string;
    }[];
    /** Flush and return the final options. */
    finish(): string[];
    private emit;
}
/** The softer version offered when the tone reading is harsh. */
declare function softerRequest(text: string): RewriteRequest;

/** The asks in a draft: its bulleted lines, or an inline dash list. Fewer than two is no list. */
declare function draftAsks(draft: string): string[];
/** The draft's asks that none of whose key words appear in the version. */
declare function missingAsks(draft: string, version: string): string[];

declare function keepsTense(action: string): boolean;
/**
 * Put back an auxiliary the rewrite dropped in front of an unchanged main verb ("shipped" →
 * "has shipped"). Only when it is unambiguous: the source always uses that verb behind that
 * auxiliary (never bare), and the rewrite has the verb bare exactly as many times as it lost the
 * pair. Returns the text and what was restored, for the host's log.
 */
declare function restoreAuxiliaries(source: string, output: string): {
    text: string;
    restored: string[];
};

declare const commaSplice: Rule;
declare const DEFAULT_RULES: Rule[];
declare function runRules(ctx: RuleContext, rules?: Rule[]): Issue[];

interface Segment {
    text: string;
    start: number;
    end: number;
    issue?: Issue;
}
/**
 * Given text and a set of NON-OVERLAPPING issues (run mergeIssues first), return the
 * text broken into segments in order. Segments with an `issue` are the underlined runs.
 * Guarantees the concatenation of all segment texts equals the input exactly.
 */
declare function toSegments(text: string, issues: Issue[]): Segment[];
/** Remove an issue's span cleanly (for filler/redundant words with no replacement): delete the
 *  span plus ONE adjacent space so no double-space or leading space is left behind. Returns the
 *  new string + caret. Pure + tested. */
declare function removeSpan(text: string, issue: Issue): {
    text: string;
    caret: number;
};
/** Apply a single replacement to text, returning the new string and new caret offset. */
declare function applyReplacement(text: string, issue: Issue, replacement: string): {
    text: string;
    caret: number;
};
/** Replace an arbitrary [start, end) range with text; returns new string + caret. */
declare function replaceRange(text: string, start: number, end: number, replacement: string): {
    text: string;
    caret: number;
};

/**
 * Candidate lemmas for an inflected English word, most-specific first. Always includes
 * the word itself. Deliberately over-generates a little (cheap) — the caller intersects
 * these with a real dictionary, so a bogus stem that isn't a word does no harm.
 */
declare function candidateStems(word: string): string[];
/**
 * True when `word` is built from known words: an inflection (candidateStems), a known prefix or
 * derivational suffix on a known word ("reimplement", "swappable", "unshipped"), or two known
 * words joined ("filesystem", "loopback"). Used before flagging a word the dictionary lacks and
 * has no close correction for, so a real derived word is not called unknown. Stems are at least
 * three letters; depth is bounded.
 */
declare function isDerivedWord(word: string, isWord: (w: string) => boolean, depth?: number): boolean;

interface SpellSuggestion {
    term: string;
    distance: number;
    count: number;
}
declare class SymSpell {
    private readonly maxEdit;
    private readonly prefixLength;
    /** How many deletes are indexed per word. Below maxEdit, the index is far smaller and lookups
     *  still find nearly every candidate within maxEdit: a query delete meets a word delete. */
    private readonly indexDepth;
    private readonly words;
    /** delete -> word, or words when several share it (most deletes have one word). */
    private readonly deletes;
    private maxWordLen;
    constructor(maxEdit?: number, prefixLength?: number, indexDepth?: number);
    get size(): number;
    has(word: string): boolean;
    add(word: string, count?: number): void;
    load(entries: Iterable<readonly [string, number]>): void;
    /** Suggestions for a term, best-first (distance asc, then frequency desc). */
    lookup(term: string, maxEdit?: number): SpellSuggestion[];
    private prefix;
    private index;
    /** All delete-variants of `word` up to `depth`, over its prefix (SymSpell prefix optimization). */
    private editsPrefix;
    private editsRec;
}
/**
 * Damerau-Levenshtein (optimal string alignment) with an early-exit ceiling.
 * Returns the distance, or -1 if it provably exceeds `max`.
 */
declare function damerauLevenshtein(a: string, b: string, max?: number): number;

interface Token {
    text: string;
    start: number;
    /** exclusive end offset */
    end: number;
}
/** All word tokens with their offsets. Punctuation/whitespace are skipped. */
declare function tokenizeWords(text: string): Token[];
interface Sentence {
    text: string;
    start: number;
    end: number;
}
declare function segmentSentences(text: string): Sentence[];

declare function scoreText(text: string, issues: Issue[]): number;

interface RepeatedWord {
    word: string;
    count: number;
}
interface LongSentence {
    text: string;
    words: number;
}
interface DocumentReport {
    words: number;
    sentences: number;
    /** words / sentences (0 when there are no sentences). */
    averageSentenceLength: number;
    /** Population stdev of per-sentence word counts. Low = monotonous rhythm. */
    sentenceLengthVariety: number;
    /** Flesch Reading Ease, clamped 0-100. Higher = easier. 100 for empty text. */
    readingEase: number;
    /** Flesch-Kincaid grade level. 0 for empty text. */
    readingGrade: number;
    /** Content words used unusually often (stopwords excluded), most-frequent first. */
    repeatedWords: RepeatedWord[];
    /** Up to 3 sentences over the long-sentence threshold, longest first. */
    longestSentences: LongSentence[];
}
declare function analyzeDocument(text: string): DocumentReport;

interface ReadabilitySpan {
    /** [start, end) character offsets into the ORIGINAL text. */
    span: [number, number];
    kind: 'hard' | 'very-hard' | 'adverb';
    note: string;
}
/**
 * Find sentence-level readability spans plus weakening -ly adverbs.
 * Hemingway's model: long/dense sentences are hard to read; -ly adverbs often
 * weaken a sentence. All returned spans are absolute [start, end) offsets.
 */
declare function readabilitySpans(text: string): ReadabilitySpan[];

/**
 * Estimate the number of syllables in a word by counting vowel groups, with a
 * couple of English tweaks: drop a silent trailing "e" (but never below one),
 * and never return below 1 for a word with at least one letter.
 *
 * A rough, well-known heuristic — good enough for a Flesch-style readability
 * estimate and to gauge word density. Not exact. A word with no letters yields 1
 * (callers that need a distinct empty count filter empties before calling).
 */
declare function countSyllables(word: string): number;

interface StyleGuide {
    id: string;
    name: string;
    content: string;
    /** 'always' = every rewrite; otherwise a domain key (e.g. 'email') to scope it. */
    scope: 'always' | string;
    enabled: boolean;
}
interface ComposeStyleInput {
    guides?: StyleGuide[];
    learned?: string;
    observed?: string;
    /** Current writing domain, used to activate scoped guides. */
    domain?: string;
    /** Max characters of the composed block (keeps the injected context small). */
    budget?: number;
}
/** Guides that apply right now: enabled, and scoped to 'always' or the active domain. */
declare function activeGuides(guides: StyleGuide[], domain?: string): StyleGuide[];
/**
 * Build the style block for a rewrite/companion prompt. Declared guides come first and
 * are labeled authoritative; learned rules and observed samples follow. The whole block
 * is trimmed to `budget`, dropping the least-authoritative layers first.
 */
declare function composeStyleContext(input: ComposeStyleInput): string;

/** A source word with its character offsets in the ORIGINAL text. */
interface WordTok {
    text: string;
    start: number;
    end: number;
}
/** Build the verb-form decode map from verb-form-vocab.txt. Lines look like
 *  `abandon_abandoned:VB_VBD`; we key by `<word>_<fromTag>_<toTag>` -> `<targetWord>` (first wins,
 *  matching the reference). */
declare function parseVerbVocab(text: string): Map<string, string>;
/**
 * Apply a single GECToR label to a source word, returning the corrected token — or null when the
 * label is a no-op/unknown for this word (KEEP, or a verb form the vocab doesn't cover). MERGE is
 * handled by the caller (it needs the next word), so it returns null here.
 */
declare function applyLabel(word: string, label: string, verbDecode: Map<string, string>): string | null;
/**
 * Decode per-word GECToR labels into Issues (one squiggle per non-KEEP word). `labels` is aligned to
 * `[$START, ...words]` — labels[0] is the sentinel's label (a leading $APPEND), labels[i+1] is
 * word[i]'s. Confidence thresholding happens upstream (the checker passes KEEP for low-confidence
 * words), so here we just apply whatever label each word carries.
 */
declare function decodeEdits(words: WordTok[], labels: string[], verbDecode: Map<string, string>): Issue[];

interface WritingServiceDeps {
    completion?: CompletionClient;
    store?: ContextStore;
    settings?: WritingSettings;
    /** Persist settings when they change (teachTerm/setSettings). Keeps settings the single source of truth. */
    persist?: (settings: WritingSettings) => void | Promise<void>;
    /** Broad word-validity check (OS dictionary on desktop, bundled list on mobile).
     *  Injected so a real word absent from the compact frequency list isn't flagged. */
    isValidWord?: (word: string) => boolean;
    /** The speller used to RECOGNIZE and SUGGEST corrections. Default: the bundled English
     *  dictionary, loaded on first use (call `ready()` before the first check). */
    spell?: Speller;
    /** Grammar checker consulted on the live pass in addition to the built-in rules (desktop
     *  supplies a Harper-backed one). Swappable; the engine only knows the GrammarChecker interface. */
    grammar?: GrammarChecker;
}
/**
 * Orchestrates the three capabilities: FIX (rules + llm), CONVERSE (companion), REMEMBER (store).
 * checkSync is model-free and instant (per-keystroke); everything else is on-demand.
 */
declare class WritingService {
    private ruleProof;
    private readonly loading;
    private readonly llmProof?;
    private readonly rewriter?;
    private readonly completion?;
    private readonly store?;
    private readonly persist?;
    private readonly isValidWord?;
    private readonly grammar?;
    settings: WritingSettings;
    private knownTerms;
    constructor(deps?: WritingServiceDeps);
    /** Resolves when the dictionary is loaded; spelling is skipped before. */
    ready(): Promise<void>;
    /** Is the grammar model downloaded + loaded? Drives the opt-in download UI. */
    grammarReady(): boolean;
    /** Update settings (partial), persist, and refresh anything derived. The patch may
     *  arrive over IPC from the renderer, so validate it before merging — a malformed
     *  patch (null arrays/objects, bad enums) must never crash the main process. */
    updateSettings(patch: Partial<WritingSettings>): Promise<WritingSettings>;
    /** Refresh the never-flag dictionary from the shared brain + custom dictionary. */
    refreshDictionary(): Promise<void>;
    private isKnownTerm;
    /** Instant, offline, model-free. Safe to call on every keystroke. */
    checkSync(text: string): Issue[];
    /**
     * The LIVE pass for the in-app editor: instant rules, plus the on-device grammar model when it's
     * downloaded + ready. Rules give immediate feedback; the model adds the grammar the rule catalog
     * can't (agreement, verb forms, its/it's, missing commas). Merged so overlapping flags don't
     * double-underline. Falls back to rules alone when the model isn't ready or errors.
     */
    check(text: string): Promise<Issue[]>;
    /** Rules + deeper model pass. On-demand. */
    checkFull(text: string): Promise<Issue[]>;
    /**
     * The review panel: every issue (rules, plus the LLM pass when a model is configured), the score,
     * the writing-standard signals and `clean` (nothing found: the only time to say "Looks good").
     * `soWhat` adds the model "So what?" pass. Send formatted text as Markdown (`requestMarkdown`), so
     * a list is read as a list.
     */
    review(text: string, opts?: {
        soWhat?: boolean;
    }): Promise<{
        issues: Issue[];
        score: number;
        signals: ReviewSignals;
        clean: boolean;
    }>;
    /** Rewrite / tone / shorten / translate, streamed. */
    rewrite(req: RewriteRequest, onToken?: (t: string) => void, 
    /** The UI drops what was streamed; `differences` says why (log it). */
    onReset?: (differences: string[]) => void): Promise<string>;
    /** Several distinct rewrites in one completion, for the "pick one of 3" flow. Streams raw
     *  tokens (with `---` lines between versions); resolves with the parsed options. */
    rewriteOptions(req: RewriteRequest, count?: number, onToken?: (t: string) => void): Promise<string[]>;
    /** Companion: brainstorm / think-with-me, grounded in the writer's data. */
    companion(prompt: string, opts?: {
        selection?: string;
        onToken?: (t: string) => void;
    }): Promise<string>;
    acceptEdit(edit: AcceptedEdit): Promise<void>;
    recordFeedback(feedback: EditFeedback): Promise<void>;
    /** Undo of teachTerm: the word may be flagged again. */
    forgetTerm(term: string): Promise<void>;
    teachTerm(term: string): Promise<void>;
}

interface BusyTime {
    /** Seconds since the epoch. */
    readonly start: number;
    readonly end: number;
}
interface KnownEntity {
    readonly name: string;
    /** 'person', 'organization', ... */
    readonly type?: string;
    readonly summary?: string | null;
}
interface ReplyFactsInput {
    /** The writer's own name, as they sign. */
    readonly writerName?: string | null;
    /** Entities the message or the draft names, as the host found them. */
    readonly entities?: readonly KnownEntity[];
    /** Free times to offer, already chosen (see freeSlots). */
    readonly slots?: readonly string[];
    /** The zone the slots are in, e.g. "GMT+5:30". */
    readonly zone?: string;
}
/** The facts block, or undefined when there is nothing to tell. */
declare function replyFacts(input: ReplyFactsInput): string | undefined;
/** The reply is about finding a time: the direction or the message asks for one. */
declare function wantsTimes(...texts: ReadonlyArray<string | undefined>): boolean;
/** Names worth looking up: capitalised words and pairs ("Adarsh Rajoria", "Montora"). */
declare function candidateNames(text: string, max?: number): string[];
/** The short name of a zone for a reader elsewhere: "GMT+5:30", "PST". */
declare function zoneLabel(timeZone?: string, at?: number): string | undefined;
interface FreeSlotOptions {
    /** Now, in milliseconds. */
    readonly now: number;
    /** How many slots to offer, each on its own day. */
    readonly count?: number;
    /** Working hours, local time. */
    readonly dayStartHour?: number;
    readonly dayEndHour?: number;
    readonly minutes?: number;
    /** Business days to look across, starting tomorrow. */
    readonly days?: number;
    /** For the label; the host's own zone when not given. */
    readonly timeZone?: string;
    readonly locale?: string;
}
/**
 * Free times on the next business days, one per day, that clash with nothing busy: the first
 * free half hour from late morning, then the afternoon. Labelled like "Tue 18 Nov, 11:00".
 */
declare function freeSlots(busy: readonly BusyTime[], opts: FreeSlotOptions): string[];

/** Banned words and the plain word to use instead ('' = cut it). Base forms; rules inflect them. */
declare const SLOP_WORDS: Readonly<Record<string, string>>;
/** Verbs among SLOP_WORDS: their -s/-ed/-ing forms are banned too, and the fix is inflected. */
declare const SLOP_VERBS: ReadonlySet<string>;
interface PhraseFix {
    /** A regex source, matched case-insensitively at word boundaries. */
    pattern: string;
    message: string;
    /** The replacement; '' cuts the phrase (with a trailing comma and space). null: no mechanical fix. */
    fix: string | null;
}
/** Phrases that delay the point. */
declare const EMPTY_PHRASES: readonly PhraseFix[];
/** "Studies show" with no source. */
declare const WEASEL_PHRASES: readonly string[];
/** Openers that announce a summary of what the reader just read. */
declare const SUMMARY_OPENERS: readonly string[];
/** Trailing "-ing" commentary: ", highlighting the team's commitment to ...". */
declare const ING_ANALYSIS: readonly string[];
/**
 * Chat shorthand and what it stands for. These are words, not typos: the speller never flags them
 * (it offered "plus" for "pls", "the" for "thx", "limo" for "imo"). The review suggests spelling
 * them out, as style; the live check stays quiet. '' = known, nothing to suggest ("FYI" reads fine).
 */
declare const CHAT_SHORTHAND: Readonly<Record<string, string>>;
declare const STANDARD_LIMITS: {
    /** A sentence over this many words is flagged in review. */
    readonly longSentenceWords: 25;
    /** "Long" for the run rule: more than this many words. */
    readonly runSentenceWords: 20;
    /** This many long sentences in a row is flagged. */
    readonly longRun: 3;
    /** Em dashes in one paragraph that make a cluster. */
    readonly dashCluster: 2;
    /** "You" should outnumber "we/I" by this much in text that addresses a reader. */
    readonly youToWe: 2;
};
/**
 * The standard as the opening block of every rewrite, companion and review prompt. Byte-stable.
 * These rules hold in every mode: the writer's voice, meaning and order, and no slop. Reader-first
 * rewriting ("you", benefit first, leading with the point) is Persuasive only; in Improve it turned
 * a thank-you note into a list of commands.
 */
declare const WRITING_STANDARD: string;
/**
 * Added after WRITING_STANDARD for the Persuasive mode only: reader-first, benefit-first, and
 * allowed to reorder, but never to add a sentence (a benefit lead-in and a closer took a 21-word
 * source to 162%). Byte-stable.
 */
declare const PERSUASIVE_STANDARD: string;
/**
 * Every mode but Structure: lists and links come back exactly (compareShape checks that); prose
 * may be reworded, and Persuasive may reorder it. Byte-stable; follows WRITING_STANDARD.
 */
declare const KEEP_SHAPE: string;
/**
 * Laying out: the layout changes, the words never do. No "lead with the point" (that reorders), no
 * joining words (that rewords). Laid-out text is checked word for word afterwards (see
 * `compareLayout`), so this is the prompt's half of the rule. Byte-stable.
 */
declare const STRUCTURE_STANDARD: string;
/** How Structure output is written, per target. */
declare const STRUCTURE_FORMAT: Readonly<Record<'markdown' | 'plain', string>>;

type MdBlockKind = 'paragraph' | 'heading' | 'list' | 'quote' | 'code' | 'table' | 'rule';
interface MdListItem {
    /** The marker as written: '-', '*', '+', '•' (pasted or read from a page), '1.', '2)'. */
    marker: string;
    /** Leading spaces before the marker (nesting). */
    indent: string;
    /** A lead label with its emphasis, e.g. '*Discovery & use cases:*' or '**Pricing**:'. '' when none. */
    label: string;
    /** The item's text after the marker and label (continuation lines joined with '\n'). */
    body: string;
}
interface MdBlock {
    kind: MdBlockKind;
    /** The block's source text, exactly. */
    raw: string;
    /** Offset of `raw` in the text. */
    start: number;
    /** Lists only. */
    ordered?: boolean;
    items?: MdListItem[];
    /** Headings only. */
    level?: number;
}
/** Split Markdown into blocks. Blank lines separate blocks; `raw` is exact. Pure. */
declare function markdownBlocks(md: string): MdBlock[];
/** Every link target in the text (Markdown links, autolinks, bare URLs), in order. */
declare function linkTargets(md: string): string[];
interface BlockShape {
    /** Block kinds in order. */
    kinds: MdBlockKind[];
    /** Per list: ordered, item count, labels in order. */
    lists: {
        ordered: boolean;
        count: number;
        labels: string[];
    }[];
    links: string[];
}
declare function blockShape(md: string): BlockShape;
/**
 * Does `rewritten` keep the parts of `source` a rewrite must never reshape? Lists: the same number
 * of lists, each with the same type (numbered or bulleted), item count and lead labels in order
 * (verbatim, emphasis included). Links: every source link still present. Prose is free: sentences
 * may move, and paragraphs may split or merge (Persuasive and Structure need that, and judging
 * prose made good rewrites retry). `differences` names what changed, for the stricter retry and
 * for logs.
 */
declare function compareShape(source: string, rewritten: string, 
/** `labels: false` for Translate, where a label is translated too. */
opts?: {
    labels?: boolean;
}): {
    same: boolean;
    differences: string[];
};
/**
 * Put rewritten list-item bodies back into the source list, keeping each item's indent, marker
 * and label byte for byte. `bodies` aligns with `block.items`.
 */
declare function rebuildList(block: MdBlock, bodies: string[]): string;
/** Replace blocks' raw text by index, keeping everything between blocks exactly. */
declare function replaceBlocks(md: string, blocks: MdBlock[], replacements: Map<number, string>): string;
/**
 * Undo layout a rewrite added that the source never had: lists become sentences in one paragraph,
 * headings become sentences, bold comes off. Only for structure the source lacks (a source with
 * lists keeps its lists; that is compareShape's job). Returns the text unchanged when nothing was
 * added. Pure; the fix is local, so no model retry is needed for it.
 */
declare function undoAddedStructure(source: string, rewritten: string): {
    text: string;
    undone: string[];
};
/** The words of a text in order, lower case, with list markers, link targets and punctuation left out. */
declare function wordsOf(md: string): string[];
/**
 * Does a laid-out text keep the source's words? The same words in the same order (case aside). Only
 * an "and" / "or" may go, and only as many as `joinersMayGo` (one per list item the layout made, the
 * joiner before a last item); default none. Returns the first difference.
 */
declare function keepsWords(source: string, laidOut: string, joinersMayGo?: number): {
    same: boolean;
    difference?: string;
};
/** Blank lines between the items of one list come out: a list someone wrote tight stays tight. */
declare function tightenLists(md: string): string;
/**
 * Is `laidOut` a faithful layout of `source`? The words kept in order (see keepsWords); every
 * source list still a list with at least its items and every lead label kept (verbatim with its
 * emphasis, or as plain text when `plain` and the source had none); every link kept; no heading
 * added. `differences` names what broke, for the retry and the host's log.
 */
declare function compareLayout(source: string, laidOut: string): {
    same: boolean;
    differences: string[];
};
interface BulletText {
    markdown: string;
    /** The app's bullet, restored on the rewrite; null when the text had none. */
    bullet: string | null;
}
/**
 * Text read from another app keeps its lists as typed bullets ("• Pricing: …"). A rewrite works on
 * Markdown blocks, so the bullets become "- " on the way in and go back to the app's own marker on
 * the way out (markdownToBullets): the list keeps its shape and looks as it did.
 */
declare function bulletsToMarkdown(text: string): BulletText;
declare function markdownToBullets(markdown: string, bullet: string | null): string;
/** Markdown read as plain text, for display and plain fields: "•" bullets, numbers kept, no markers. */
declare function markdownPlain(md: string): string;

type FormatTarget = 'markdown' | 'plain';
/**
 * Known surfaces (a host name, an app bundle id, or an in-app surface) and how they render text.
 * Matched as a suffix of a host name or a case-insensitive bundle id / name.
 */
declare const DEFAULT_FORMAT_TARGETS: Readonly<Record<string, FormatTarget>>;
/** The format for a surface; plain when unknown (plain text never shows stray symbols). */
declare function formatTargetFor(surface: string | undefined, overrides?: Readonly<Record<string, FormatTarget>>): FormatTarget;

/** A request read as its three choices. `wording` null: lay out only, never reword. */
interface RewriteParts {
    wording: WordingAction | null;
    tone: string | null;
    layout: RewriteLayout;
}
/** Read a request as wording + tone + layout. `action: 'structure'` is layout with no wording. */
declare function rewriteParts(req: Pick<RewriteRequest, 'action' | 'tone' | 'layout'>): RewriteParts;
interface RewriteChoice {
    text: string;
    /** The field's formatted content; the server works on it as Markdown. */
    html?: string;
    /** The wording action; omit (or null) to only change tone or layout. */
    action?: WordingAction | null;
    tone?: string | null;
    layout?: RewriteLayout;
    format?: 'markdown' | 'plain';
    surface?: string;
    targetLanguage?: string;
    voice?: string;
    destination?: string;
    previous?: string[];
    /** The text around it (read only). */
    context?: string;
    /** What the writer wants it to do, in their own words. */
    direction?: string;
}
/**
 * The request for a picker's choices, readable by a server that predates `layout` too: tone alone
 * is action 'tone'; layout alone is action 'structure'. Null when nothing is chosen.
 */
declare function composeRewriteRequest(choice: RewriteChoice): RewriteApiRequest | null;
/**
 * Validate a rewrite request body from any host (HTTP, the extension's bridge, IPC). Unknown
 * fields are dropped, known ones are type-checked. Returns the request or the one-line reason.
 */
declare function parseRewriteApiRequest(body: unknown): {
    request: RewriteApiRequest;
} | {
    error: string;
};
/** The text a request is about, as Markdown: `html` converted when sent, else `text`. */
declare function requestMarkdown(req: {
    text: string;
    html?: string;
}): string;
/** The engine request for an API request: the Markdown text, the layout format for its surface. */
declare function toRewriteRequest(req: RewriteApiRequest): RewriteRequest;

/**
 * HTML to Markdown: paragraphs and line breaks, bulleted and numbered lists (nested by two spaces),
 * bold, italic, links, inline code, headings, quotes and rules. Emphasis keeps its spaces outside
 * the markers (`<i>Label: </i>` becomes `*Label:* `), so lead labels read as labels. Unknown tags
 * keep their text.
 */
declare function htmlToMarkdown(html: string): string;
/**
 * Markdown to HTML for putting a result back into a formatted field: paragraphs (single line
 * breaks become <br>), bulleted and numbered lists (nested by indent), headings, quotes, bold,
 * italic, code and links. Text is escaped.
 */
declare function markdownToHtml(md: string): string;

interface WordSpan {
    text: string;
    start: number;
    end: number;
}
declare function wordSpans(text: string, offset?: number): WordSpan[];
/** Words joined as written: no space before punctuation or after an opening bracket or quote. */
declare function joinWords(words: string[]): string;
/** Fixes from `original` (its words, with offsets) to `corrected` (the model's sentence). */
declare function diffToIssues(original: WordSpan[], corrected: string): Issue[];

/** The choices a request is built from (see composeRewriteRequest). */
interface ChoiceParts {
    action: WordingAction | null;
    tone: RewriteTone | string | null;
    layout: RewriteLayout;
    targetLanguage?: string;
}
/** Lists and quotes keep their Markdown shape in a rewrite, so their versions show formatted. */
declare const isMarkdownShaped: (text: string) => boolean;
/** What the picker opens on: Improve, laid out where the result is a wall of text. */
declare function firstChoice(_text: string): ChoiceParts;
/**
 * A spoken edit for the selected text, or null when the words are dictation. Parts joined by
 * "and" compose: "make this shorter and more formal" is Shorter + Formal. Every part must be an
 * edit, or the whole is dictation.
 */
declare function voiceEditFor(spoken: string): ChoiceParts | null;

/** What a surface knows about the focused field. Every text property is optional. */
interface FieldFacts {
    /** textarea, a single-line input, a rich editor (contenteditable), or a native control. */
    readonly kind: 'textarea' | 'input' | 'rich' | 'native-multiline' | 'native-single-line';
    /** The input's type attribute, for kind 'input'. */
    readonly inputType?: string;
    /** The autocomplete attribute (web) or the content type (native), lower-cased or not. */
    readonly autocomplete?: string;
    /** name, id, aria-label, placeholder, label text, AX description/title: anything that names it. */
    readonly labels?: readonly string[];
    /** ARIA role or the native role/subrole (AXSearchField, AXComboBox, AXSecureTextField…). */
    readonly role?: string;
    /** True inside a code editor, terminal, spreadsheet grid or other non-prose host. */
    readonly inCodeOrGrid?: boolean;
    /** True inside a search region (role=search, a toolbar search). */
    readonly inSearch?: boolean;
    /** A writing-tool opt-out the page or app set (OPT_OUT_ATTRIBUTES): refuses even an invoke. */
    readonly optedOut?: boolean;
    /** The browser's marks or suggestions are off (QUIET_ATTRIBUTES): no automatic help. */
    readonly suggestionsOff?: boolean;
    readonly readOnly?: boolean;
    /** The field's size on screen, where the surface knows it. */
    readonly size?: {
        readonly width: number;
        readonly height: number;
    };
    /** The field offers completions (aria-autocomplete, a combobox). On one line it is a picker; in a
     *  multi-line box it is a composer's @-mention or emoji list, which stays prose. */
    readonly inPicker?: boolean;
    /** The field sits in a heading (a Notion page title, a Trello card title): a title, not prose. */
    readonly inHeading?: boolean;
}
/** Attributes (on the field or an ancestor) that switch every writing tool off, Scribe included:
 *  even an explicit invoke is refused (optedOut). */
declare const OPT_OUT_ATTRIBUTES: readonly (readonly [string, string])[];
/** The web's signal to writing assistants (writingsuggestions="false"): it stops Scribe's automatic
 *  help but not an explicit invoke (suggestionsOff). spellcheck="false" is not one of them: apps set
 *  it on their own composers to hide the browser's red lines, and Grammarly ignores it too. */
declare const QUIET_ATTRIBUTES: readonly (readonly [string, string])[];
/** Why Scribe stays out of a field, or null when it may help there. `invoked`: the person asked
 *  (a hotkey, a menu), so only a secret, an opt-out or a read-only field still says no. */
declare function nonProseReason(f: FieldFacts, opts?: {
    invoked?: boolean;
}): string | null;
/** True where Scribe may help: someone is writing sentences there. */
declare function isProseField(f: FieldFacts, opts?: {
    invoked?: boolean;
}): boolean;

declare const CATEGORY_LABELS: Readonly<Record<IssueCategory, string>>;
/** What a rewrite or check that failed says, per error code. Each line names the next step. */
declare const ERROR_COPY: Readonly<Record<WritingErrorCode, string>>;
declare const SCRIBE_COPY: {
    /** Inside Off Grid itself, where "load one in Off Grid" would point at the screen you are on. */
    readonly needsModel: "Rewrites need a model.";
    readonly grammarDownloading: "Grammar checks start after the download.";
    readonly wrong: "Wrong";
    readonly addWord: "Add to dictionary";
    readonly ignore: "Ignore";
    readonly reviewAll: "Review all";
    readonly fixAll: (count: number) => string;
    readonly fixed: (count: number) => string;
    readonly rewrite: "Rewrite";
    readonly rewriting: "Rewriting";
    readonly anotherVersion: "Another version";
    readonly replace: "Replace";
    readonly copy: "Copy";
    readonly noFix: "No one-tap fix";
    readonly nothingToChange: "Nothing to change";
    readonly issues: (count: number) => string;
};
/** The card's line for what "Wrong" taught: a word, a kind of fix, or only noted. */
declare function learnedLine(learned: Learned | null): string;
declare const I18N_KEYS: string[];

/**
 * Still inside a leading think block, so nothing is shown yet. The opening tag may arrive split
 * over tokens (`<`, `think`, `>`), so a stream that is still a prefix of it waits too.
 */
declare function insideThinking(streamed: string): boolean;
/**
 * The answer without a leading think block. One that ran out of tokens before `</think>` leaves
 * only reasoning, so nothing of it is kept.
 */
declare function stripThinking(raw: string): string;
/**
 * The answer without the chatter a small model puts before it. Only a leading run that ends in a
 * colon and a line break is taken (or a bare "Sure!" line), so text that merely starts with
 * "Here is" stays.
 */
declare function stripPreamble(raw: string): string;
/** Wrap a token callback so only the text after a think block reaches it, as it streams. */
declare function withoutThinking(onToken: (t: string) => void): (t: string) => void;
/**
 * What a finished version is: `fresh` (show it), `unchanged` (the source as it was: say "Nothing
 * to change"), `repeat` (one already shown) or `empty`.
 */
type VersionOutcome = 'fresh' | 'unchanged' | 'repeat' | 'empty';
declare function classifyVersion(source: string, version: string, previous?: readonly string[]): VersionOutcome;

/** The four groups a card and the review show: spelling, grammar and punctuation are correctness. */
type IssueGroup = 'correctness' | 'clarity' | 'style' | 'tone';
declare const ISSUE_GROUP: Readonly<Record<IssueCategory, IssueGroup>>;
declare const issueGroup: (category: IssueCategory) => IssueGroup;
/** Live underlines show correctness only; clarity, style and tone wait for the review. */
declare const isLive: (issue: Issue) => boolean;
/** The issue under or touching the caret. */
declare function issueAt(issues: readonly Issue[], caret: number): Issue | null;
/**
 * The key an Ignore is remembered by: the rule and the flagged words, not the offsets, so it
 * survives edits elsewhere. Synced between devices, so every surface must build it this way.
 */
declare function ignoreKey(text: string, issue: Issue): string;
/** Valid against this text: inside it, non-empty, and still covering what it flagged. */
declare function stillValid(text: string, issue: Issue, flagged?: string): boolean;
/**
 * Move the remaining issues past an edit at [start, end) that inserted `inserted` characters.
 * Issues the edit touched are dropped; the next check finds them again if they still apply.
 */
declare function shiftIssues(issues: readonly Issue[], edit: {
    readonly start: number;
    readonly end: number;
    readonly inserted: number;
}): Issue[];
/**
 * The issues "Fix all" applies, right to left so earlier offsets stay true: only those with a
 * fix, and of two that overlap, the one further on is kept (its fix lands first).
 */
declare function fixAllOrder(issues: readonly Issue[]): Issue[];
/** Apply every issue's first fix ("Fix all"). `fixed` is how many, for the "N fixed" line. */
declare function fixAll(text: string, issues: readonly Issue[]): {
    text: string;
    fixed: number;
};
/**
 * Fixes sure enough to apply without asking (dictation does): one replacement, an error, spelling
 * or punctuation. Applied right to left so offsets hold.
 */
declare function applySureFixes(text: string, issues: readonly Issue[]): string;

/** A span of the text and its words. */
interface RewriteSpan {
    readonly start: number;
    readonly end: number;
    readonly text: string;
}
/** A block worth one tap: two or more sentences, or a long single one. */
declare const MIN_SENTENCES = 2;
declare const MIN_WORDS = 25;
/** How much text on each side goes along as context. */
declare const CONTEXT_CHARS = 600;
declare function sentenceCount(text: string): number;
declare const wordCount: (text: string) => number;
/** Is this worth a rewrite? Two or more sentences, or a long single one. */
declare const worthImproving: (text: string) => boolean;
/** [start, end) of the line around `caret` (a chat box or an email puts one paragraph per line). */
declare function lineAt(text: string, caret: number): [number, number];
/**
 * [start, end) of what to rewrite around `caret`: a whole list or quote; in prose, the line. Null
 * in code, a table or between blocks. A caret in the spaces just typed after the last word is
 * still in the block.
 */
declare function blockAt(text: string, caret: number): [number, number] | null;
/**
 * [start, end) of what to rewrite for a selection: every block it touches, whole, by the same rule
 * as the caret. Spaces and blank lines at either end are left out, so a drag down to the start of
 * the next paragraph ends before it and Replace never joins two paragraphs.
 */
declare function selectionAt(text: string, start: number, end: number): [number, number];
/** The block around the caret, without its outer spaces, when it is worth a rewrite. */
declare function paragraphAt(text: string, caret: number): RewriteSpan | null;
/** The text on each side of a span, so a rewrite keeps to what comes before and after. Send it as `context`. */
declare function contextAround(text: string, p: {
    start: number;
    end: number;
}): string;
/** The text ends a sentence (a closing quote or bracket may follow): time to ask the model. */
declare const finishedSentence: (text: string) => boolean;

/** The standard's review rules, in priority order (first wins an overlap). */
declare const STANDARD_RULES: Rule[];

/** Instant tone reading. Null when the text isn't English or has fewer than 3 words. */
declare function readTone(text: string): ToneReading | null;
/** The model prompt for a deeper reading. The fixed start lets the model reuse its cache. */
declare function buildTonePrompt(text: string): {
    prompt: string;
    schema: object;
};
/** Model reading; falls back to the heuristic when the model fails or answers out of range. */
declare function readToneDeep(text: string, client: CompletionClient): Promise<ToneReading | null>;
/** The tones a field's badge draws; a reading outside them ("hesitant") shows as neutral. */
type BadgeTone = 'neutral' | 'friendly' | 'confident' | 'formal' | 'casual' | 'harsh';
/** The badge's tone for a draft, harsh first (it offers the softer version). Undefined when unreadable. */
declare function badgeTone(text: string): BadgeTone | undefined;

type DictationTarget = 'markdown' | 'plain';
/**
 * Format a raw transcript for the app it lands in. `markdown` emits `- `, `1. ` and `> `; `plain`
 * uses `•`, `1.` and quotation marks. Both put a blank line between paragraphs and blocks.
 */
declare function formatDictation(text: string, target: DictationTarget): string;
/**
 * Apply spoken corrections. "Meet on Monday, no, I meant Tuesday" → "Meet on Tuesday". The
 * replacement replaces the run of words before the cue that matches it best: the same number of
 * words, preferring a word of the same kind (a day for a day, a number for a number, a capitalised
 * name for a name). When nothing fits, the cue is removed and the replacement kept.
 */
declare function applySpokenCorrections(text: string): string;
/**
 * The Structure layout by rules, for when no model is loaded and for typed text in general: walls
 * of text become paragraphs of up to 4 sentences, inline and ordinal lists become bullets or
 * numbers. Existing lists, headings, quotes, code and tables are kept as written. Words are kept;
 * only ordinal lead-ins ("First,") give way to numbers. Plain targets use "- " bullets.
 */
declare function structureText(text: string, target: DictationTarget): string;
/** Spoken text as it lands in a field: the speaker's own corrections first, then the format. One order everywhere. */
declare function formatSpoken(text: string, target: DictationTarget): string;

interface RewriteEvalCase {
    id: string;
    action: RewriteAction;
    text: string;
    /** Groups of words or phrases (usually one per source sentence): at least one of each group must survive. */
    keep: string[][];
    /** Words or phrases the output must not contain (an obligation or blame the writer never put there). */
    avoid?: string[];
    /** Composed with the action. */
    tone?: string;
    layout?: RewriteLayout;
    format?: 'markdown' | 'plain';
}
declare const REWRITE_EVAL_CASES: readonly RewriteEvalCase[];
interface RewriteEvalResult {
    id: string;
    action: RewriteAction;
    output: string;
    pass: boolean;
    failures: string[];
    /** Output words ÷ source words. */
    lengthRatio: number;
}
/** Check one rewrite against its source. Pure. */
declare function checkRewrite(c: RewriteEvalCase, output: string): RewriteEvalResult;
interface RewriteEvalReport {
    results: RewriteEvalResult[];
    passed: number;
    total: number;
}
/**
 * Run the eval on a model: `rewrite` is the host's rewrite (e.g. `(req) => service.rewrite(req)`).
 * Cases run one at a time (one GPU). A rewrite that throws fails its case.
 */
declare function runRewriteEval(rewrite: (req: RewriteRequest) => Promise<string>, cases?: readonly RewriteEvalCase[]): Promise<RewriteEvalReport>;

/** One gold or predicted edit, on token offsets of a whitespace-tokenised sentence. */
interface Edit {
    start: number;
    end: number;
    correction: string;
}
interface M2Sentence {
    /** Original tokens. */
    tokens: string[];
    /** Gold edits per annotator. A prediction is scored against the annotator it matches best. */
    annotators: Edit[][];
}
/** Parse an M2 file (`S` lines, then `A start end|||type|||correction|||...|||annotator`). */
declare function parseM2(text: string): M2Sentence[];
/**
 * Turn issues on `tokens.join(' ')` into token-level edits (first replacement only; advisory
 * issues without a replacement are not edits).
 */
declare function issuesToEdits(tokens: string[], issues: Issue[]): Edit[];
interface Counts {
    tp: number;
    fp: number;
    fn: number;
}
/** Score one sentence: the annotator that gives the best F0.5 wins (as in the M2 scorer). */
declare function scoreSentence(predicted: Edit[], gold: M2Sentence): Counts;
declare function fBeta(c: Counts, beta?: number): number;
interface GrammarScore extends Counts {
    precision: number;
    recall: number;
    f05: number;
    sentences: number;
}
/** Corpus-level F0.5 for a checker over M2 sentences. */
declare function scoreM2(sentences: M2Sentence[], check: (text: string) => Issue[] | Promise<Issue[]>): Promise<GrammarScore>;
interface FalseFlagScore {
    words: number;
    flags: number;
    /** Flags per 1,000 words. */
    per1k: number;
    /** The flagged text, for the CI log. */
    samples: {
        text: string;
        message: string;
    }[];
}
/** Every issue on clean text is a false flag. */
declare function scoreFalseFlags(documents: string[], check: (text: string) => Issue[] | Promise<Issue[]>): Promise<FalseFlagScore>;
interface QualityBaseline {
    bea2019DevF05?: number;
    conll2014F05?: number;
    falseFlagsPer1k?: number;
}
/** The gate: a lower F0.5 or more false flags than the baseline fails. */
declare function compareToBaseline(now: QualityBaseline, baseline: QualityBaseline, tolerance?: number): {
    pass: boolean;
    failures: string[];
};

export { ALL_CHECKS_ON, type AcceptedEdit, type AppRules, type Audience, type BadgeTone, type BlockShape, type BulletText, type BusyTime, CATEGORY_LABELS, CATEGORY_SEVERITY, CHAT_SHORTHAND, CONTEXT_CHARS, type CheckMode, type CheckToggles, type CheckerOptions, type ChoiceParts, type CompanionSettings, type CompletionClient, type ComposeStyleInput, type ContextStore, type Counts, DEFAULT_FORMAT_TARGETS, DEFAULT_RULES, DEFAULT_WRITING_SETTINGS, type DictationTarget, type DictionaryProvider, type DocumentReport, type Domain, EMPTY_PHRASES, ERROR_COPY, type Edit, type EditFeedback, type FalseFlagScore, type FeedbackRequest, type FeedbackResponse, type FieldFacts, type Formality, type FormatTarget, type FreeSlotOptions, GROUP_TO_CHECK, type GrammarChecker, type GrammarModelState, type GrammarRequest, type GrammarResponse, type GrammarScore, I18N_KEYS, ING_ANALYSIS, ISSUE_GROUP, type IncrementalChecker, type Issue, type IssueCategory, type IssueGroup, type IssueSeverity, type IssueSource, KEEP_SHAPE, type KnownEntity, LAYOUT_LABELS, type Learned, LlmProofreader, LlmRewriter, type M2Sentence, MIN_SENTENCES, MIN_WORDS, MODE_CATEGORIES, type MdBlock, type MdBlockKind, type MdListItem, type MergedReview, NO_AI_TELLS, NO_SIGNALS, OPT_OUT_ATTRIBUTES, PERSUASIVE_STANDARD, type Paragraph, type ParagraphRef, type PhraseFix, type ProofreadOptions, QUIET_ATTRIBUTES, type QualityBaseline, REWRITE_ACTIONS, REWRITE_EVAL_CASES, REWRITE_LAYOUTS, REWRITE_OPTION_SEPARATOR, REWRITE_STREAM_CONTENT_TYPE, REWRITE_TONES, type ReadabilitySpan, type ReplyFactsInput, type ReviewSignals, type RewriteAction, type RewriteApiRequest, type RewriteChoice, type RewriteEvalCase, type RewriteEvalReport, type RewriteEvalResult, type RewriteLayout, RewriteOptionsSplitter, type RewriteParts, type RewriteReadResponse, type RewriteRequest, type RewriteSpan, type RewriteStreamEvent, type RewriteTone, type Rule, type RuleContext, RuleProofreader, SAME_TONE_LABEL, SCRIBE_COPY, SEVERITY_RANK, SLOP_VERBS, SLOP_WORDS, STANDARD_LIMITS, STANDARD_RULES, STRUCTURE_FORMAT, STRUCTURE_STANDARD, SUMMARY_OPENERS, type Segment, type Sentence, type SoWhatFinding, type SpellSuggestion, type Speller, type SpellerOptions, type StatusResponse, type StyleGuide, SymSpell, TONE_LABELS, TONE_OPTIONS, type TeachTermRequest, type TeachTermResponse, type Token, type Tone, type ToneLabel, type ToneReading, type ToneRequest, type ToneResponse, UNKNOWN_WORD_MESSAGE, type VersionOutcome, WALL_OF_TEXT_WORDS, WEASEL_PHRASES, WORDING_ACTIONS, WORDING_LABELS, WORDING_OPTIONS, WRITING_API, WRITING_STANDARD, type WallOfTextFinding, type WordSpan, type WordTok, type WordingAction, type WritingEndpoint, type WritingError, type WritingErrorCode, WritingService, type WritingServiceDeps, type WritingSettings, type YouWeRatio, activeGuides, analyzeDocument, applyLabel, applyReplacement, applySpokenCorrections, applySureFixes, badgeTone, blockAt, blockShape, buildCompanionPrompt, buildLayoutPrompt, buildRewriteOptionsPrompt, buildRewritePrompt, buildSoWhatPrompt, buildTonePrompt, bulletsToMarkdown, candidateNames, candidateStems, checkRewrite, classifyVersion, commaSplice, compareLayout, compareShape, compareToBaseline, composeRewriteRequest, composeStyleContext, contextAround, countSyllables, createChecker, createDictionaryProvider, createSpeller, damerauLevenshtein, decodeEdits, defaultSeverityFor, detectLanguage, diffToIssues, draftAsks, encodeRewriteEvent, fBeta, finishedSentence, firstChoice, fixAll, fixAllOrder, formatDictation, formatSpoken, formatTargetFor, freeSlots, htmlToMarkdown, ignoreKey, insideThinking, isActive, isAllowedApp, isCleanReview, isContraction, isDerivedWord, isLive, isMarkdownShaped, isProseField, isRuleEnabled, issueAt, issueGroup, issuesToEdits, joinWords, keepsTense, keepsWords, layOut, learnedLine, lineAt, linkTargets, loadEnglishDictionary, markdownBlocks, markdownPlain, markdownToBullets, markdownToHtml, mergeIssues, mergeReview, missingAsks, needsLayout, nonProseReason, paragraphAt, parseM2, parseReviewSignals, parseRewriteApiRequest, parseRewriteEvents, parseRewriteOptions, parseSoWhat, parseVerbVocab, proseParagraphs, protectedBlocks, protectedRanges, readTone, readToneDeep, readabilitySpans, rebuildList, removeSpan, replaceBlocks, replaceRange, replyFacts, requestMarkdown, restoreAuxiliaries, rewriteKeepingShape, rewriteParts, runRewriteEval, runRules, sanitizeWritingSettingsPatch, scoreFalseFlags, scoreM2, scoreReview, scoreSentence, scoreText, segmentSentences, selectionAt, sentenceCount, setEnglishDictionarySource, shiftIssues, soWhatReview, softerRequest, spellerFromWordList, splitParagraphs, stillValid, stripPreamble, stripThinking, structureText, tightenLists, toRewriteRequest, toSegments, tokenizeWords, undoAddedStructure, voiceEditFor, wallOfText, wantsTimes, withoutThinking, wordCount, wordSpans, wordsOf, worthImproving, youWeRatio, zoneLabel };
