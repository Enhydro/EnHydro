import { M as ModelEntry, a as ModelKind, b as ModelRecommendationTier, c as ModelFile, D as DownloadBridge, d as ModelStore, e as DownloadProgress, T as TranscriptionEngine } from './types-BPFxLXYj.mjs';
export { f as DownloadStatus, E as EffectiveImageParameters, I as ImageGenMode, g as ImageGenProvider, h as ImageGenRequest, i as ImageGenResult, j as ImageParameterOverride, k as ImageParameterStore, S as StandardImageModelDefaults, l as effectiveImageParameter, m as hasImageParameterOverride, n as imageTaesdFilename, r as resolveImageParameters, s as setImageParameterOverride, o as standardImageModelDefaults, p as supportsMode, v as validateImageGenRequest } from './types-BPFxLXYj.mjs';

declare const RECOMMENDATION_TIERS: ModelRecommendationTier[];
declare function recommendForRam(ramGb: number): ModelRecommendationTier;
declare const CATALOG: ModelEntry[];
/** True when a catalog entry can serve the requested model rail. A GUI grounder can
 * remain a normal vision model for chat while also serving the Computer Use rail. */
declare function modelSupportsKind(model: Pick<ModelEntry, 'kind' | 'grounder'>, kind: ModelKind): boolean;
declare function modelsByKind(kind: ModelKind): ModelEntry[];
declare const MODEL_KINDS: ModelKind[];
declare function isGrounderModel(idOrName: string, catalog?: ModelEntry[]): boolean;

/** True iff the file set includes a vision projector (mmproj). This is what actually
 *  gives a chat model image input at load time. */
declare function hasVisionProjector(files: readonly Pick<ModelFile, 'role'>[]): boolean;
/** Derive a model's kind from its files: a projector upgrades a chat model to vision.
 *  Non-chat kinds (image/voice/transcription) are returned unchanged — an mmproj is a
 *  chat/VLM concept and never reclassifies them. */
declare function deriveKind(files: readonly ModelFile[], declared: ModelKind): ModelKind;
/** What a model can do, as the pickers show it. Each one is read from data, never guessed from a
 *  name: files, catalog fields and tags here, and the chat template (tools, reasoning) where the
 *  host can read it. A capability we cannot prove is left off. */
type ModelCapability = 'vision' | 'tools' | 'reasoning' | 'multilingual' | 'image_edit';
/** The order capabilities are shown in, and the words each one carries. */
declare const MODEL_CAPABILITIES: readonly {
    id: ModelCapability;
    label: string;
}[];
/** The fields the rule reads. A catalog entry fits; so does an installed or remote row. */
interface CapabilitySource {
    readonly kind: string;
    readonly name?: string;
    readonly sourceModelId?: string;
    readonly files?: readonly Pick<ModelFile, 'role' | 'name'>[];
    readonly tags?: readonly string[];
    readonly imageModes?: readonly string[];
    readonly engine?: string;
    /** Set by the host from the model's chat template. */
    readonly tools?: boolean;
    /** Set by the host from the model's chat template (it exposes a thinking control). */
    readonly reasoning?: boolean;
}
declare function modelCapabilities(m: CapabilitySource): ModelCapability[];
/** A short size for a picker row: the parameter count when the catalog knows it, else the weight of
 *  the primary file. Null when neither is known. */
declare function modelSizeLabel(m: {
    readonly params?: number;
    readonly files?: readonly Pick<ModelFile, 'role' | 'sizeBytes'>[];
}): string | null;

/** Setting value meaning "no budget": when thinking is on, the model reasons for as
 *  long as it wants. Stored as 0 (a literal 0-token thinking cap is expressed by
 *  turning thinking off, not by a budget). */
declare const REASONING_BUDGET_AUTO = 0;
/** The budgets the Settings UI offers, in tokens. Auto is prepended by the UI via
 *  REASONING_BUDGET_AUTO. */
declare const REASONING_BUDGET_OPTIONS: readonly [512, 1024, 2048, 4096, 8192];
/** THE rule: the budget to send, or undefined for "send nothing". A budget applies
 *  only when thinking is ON (a budget on suppressed thinking is meaningless) and a
 *  positive budget is set; auto (<= 0) leaves the engine's unrestricted default (-1). */
declare function resolveReasoningBudgetTokens(thinking: boolean, setting: number): number | undefined;
/** llama-server wire fragment (OGAD): the engine calls the field `reasoning_budget_tokens`. */
declare function reasoningBudgetPayload(thinking: boolean, setting: number): {
    reasoning_budget_tokens?: number;
};
/** llama.rn wire fragment (OGAM): same engine rule, but the RN binding names the
 *  completion param `thinking_budget_tokens`. The wire key is the ONLY difference
 *  between the hosts; the decision above is shared. */
declare function thinkingBudgetPayload(thinking: boolean, setting: number): {
    thinking_budget_tokens?: number;
};
/** OpenAI-compatible REMOTE wire fragment (OpenRouter): the same decision, expressed in
 *  OpenRouter's unified `reasoning` object.
 *
 *  A remote endpoint has never seen `reasoning_budget_tokens` - that is a llama.cpp field - so a
 *  request to one silently dropped the user's budget and the model reasoned until it exhausted
 *  max_tokens. On a hard screenshot that meant it never emitted the action at all, which the
 *  computer-use runner reports as "model returned no response".
 *
 *  `reasoning.max_tokens` carries the configured cap. With Auto there is no number to send, so fall
 *  back to the coarse effort knob rather than nothing, preserving the previous behaviour. */
declare function openRouterReasoningPayload(thinking: boolean, setting: number): {
    reasoning?: {
        max_tokens: number;
    } | {
        effort: "medium";
    };
};
/** Label for one budget value, shared so both apps render identical options
 *  ("Auto (unrestricted)", "512 tokens", "2K tokens"). */
declare function reasoningBudgetLabel(value: number): string;
/** How the active model takes thinking, read from what the host detected (its chat template, or a
 *  remote server's metadata), never from its name:
 *  - none: no thinking control at all
 *  - switch: on or off only (a template switch with no token cap)
 *  - effort: named levels (low / medium / high), as Ollama takes them
 *  - budget: on/off plus a token cap, as llama.cpp and OpenRouter take them
 *  `mandatory`: the provider refuses to turn reasoning off. */
type ThinkingSupport = {
    kind: "none" | "switch" | "effort" | "budget";
    mandatory?: boolean;
};
/** The controls a host detects. Local llama-server reports its template dialect; a remote server
 *  reports its provider's control and whether it caps thinking by tokens. */
type ThinkingControl = "none" | "enable-thinking" | "reasoning-strength" | "openrouter" | "ollama" | "lmstudio";
declare function thinkingSupportOf(control: ThinkingControl, facts: {
    tokenBudget: boolean;
    mandatory?: boolean;
    reasoningEffort?: boolean;
}): ThinkingSupport;
/** Thinking effort: the thinking switch and the budget said in plain words, for a person who wants
 *  "think less" without counting tokens. Not a setting of its own: each level is one (thinking,
 *  budget) pair, and the level is read back from those two, so every picker agrees. Light, Standard
 *  and Deep are also exactly the low / medium / high an effort-level model is sent. */
type ThinkingEffort = "off" | "on" | "light" | "standard" | "deep" | "unlimited";
type ThinkingEffortLevel = {
    effort: ThinkingEffort;
    label: string;
    thinking: boolean;
    /** The budget the level stores; null keeps whatever budget is stored. */
    budget: number | null;
};
/** What each level does, said after the model's name ("Qwen3.8 thinks briefly, then answers.").
 *  One wording for every app's thinking picker. */
declare const THINKING_EFFORT_HINTS: Readonly<Record<ThinkingEffort, string>>;
/** The levels this model takes. `allowedBudgets` is the budget picker's own list (Auto plus the
 *  budgets under the reply's ceiling), so both pickers apply one rule. */
declare function thinkingEffortsFor(support: ThinkingSupport, allowedBudgets: readonly number[]): readonly ThinkingEffortLevel[];
/** The level the two settings describe among `levels`, or null for a budget no level names (set in
 *  the token picker). With thinking off the stored budget is kept for next time. */
declare function thinkingEffortOf(levels: readonly ThinkingEffortLevel[], thinking: boolean, budget: number): ThinkingEffort | null;
/** One model's own thinking choice: the switch and the budget. A field left out falls back. */
type ModelThinking = {
    thinking?: boolean;
    budget?: number;
};
type ModelThinkingMap = Readonly<Record<string, ModelThinking>>;
/** The live thinking values for the model `key`: its own choice where it made one, else the
 *  fallback (the values from before choices were kept per model). With no active model, the
 *  fallback. Another model's choice never applies. */
declare function modelThinkingOf(map: ModelThinkingMap, key: string | null, fallback: {
    thinking?: boolean;
    budget: number;
}): {
    thinking?: boolean;
    budget: number;
};
/** Record a thinking choice for the model `key` only. With no active model there is nothing to
 *  record it against, so the map is unchanged. */
declare function withModelThinking(map: ModelThinkingMap, key: string | null, patch: ModelThinking): ModelThinkingMap;

type NextMessageSurface = "browser" | "desktop" | "mobile";
type SuggestionMessage = {
    role: "system" | "user";
    content: string;
};
/** The request: what was asked, how it was answered, and for the browser the page the user is on.
 *  Text only, no tools; ask for it with thinking off and a small reply cap. */
declare function suggestionMessages(s: {
    readonly asked: string;
    readonly answer: string;
    readonly pageTitle?: string;
    readonly surface?: NextMessageSurface;
}): SuggestionMessage[];
/** The model's reply as one usable instruction, or null when it is not one. */
declare function cleanSuggestion(raw: string): string | null;
/** The reasoning in a reply, closed or cut off; '' when the model went straight to its answer. */
declare function thoughtOf(raw: string): string;
/** The request again, with the model's own reasoning closed off as the start of its reply. Some
 *  models (LFM3 1.7B) reason even with thinking off; given their thought as finished, they answer
 *  next instead of reasoning again. Runs where the server continues a last assistant message. */
declare function suggestionAfterThought(messages: readonly SuggestionMessage[], thought: string): {
    role: "system" | "user" | "assistant";
    content: string;
}[];
/** The reply cap for the request. A model that answers straight away stops after one short line;
 *  a remote model that reasons even with thinking off (a server with no switch we can send) spends
 *  its reasoning inside this cap first, and at 40 it ran out before the line, so no suggestion
 *  ever showed. */
declare const NEXT_MESSAGE_MAX_TOKENS = 512;

/** "No cap of mine." Max-output and thinking-budget both store 0 for auto, so one predicate
 *  covers both rather than each caller knowing which sentinel it holds. */
declare const BUDGET_AUTO = 0;
/** Is this stored value "auto"? Auto can never exceed a ceiling, so it is always allowed. */
declare function isBudgetAuto(value: number): boolean;
/**
 * Hold a budget at or below its ceiling.
 *
 * THE rule, in one place. Auto passes through untouched; a ceiling of 0 or less means "unknown"
 * and constrains nothing. Numeric, so a slider host and a picker host share it — a picker may then
 * snap the result onto whichever values it happens to offer, which is its own concern.
 */
declare function clampToCeiling(value: number, ceiling: number): number;
/** The offered values that fit inside `ceiling` — the same rule applied to a host's option list.
 *  A ceiling of 0 or less filters nothing. */
declare function optionsWithinCeiling(options: readonly number[], ceiling: number): number[];
/**
 * Reconcile all three at once, outer to inner.
 *
 * One function so neither app re-derives the cascade: a host changes whichever value the user
 * touched and hands the trio here, instead of every screen remembering that output follows context
 * and thinking follows output.
 */
declare function reconcileBudgets(input: {
    contextWindow: number;
    maxOutput: number;
    thinkingBudget: number;
}): {
    contextWindow: number;
    maxOutput: number;
    thinkingBudget: number;
};

/** Cross-platform policy for one tool-using model response. Pure functions, zero IO. */
declare const MIN_MAX_TOOL_CALLS = 1;
declare const MAX_MAX_TOOL_CALLS = 100;
declare const DEFAULT_MAX_TOOL_CALLS = 25;
declare const MAX_TOOL_RESULT_CHARS = 24000;
declare const MIN_TOOL_RESULT_CHARS = 1000;
declare const TOOL_RESULT_CHARS_PER_TOKEN = 4;
declare const DEFAULT_TOOL_REPLY_RESERVE_TOKENS = 1024;
/** Normalize persisted or caller-supplied limits before a tool loop uses them. */
declare function normalizeMaxToolCalls(value: unknown): number;
/** The total allowance left across all rounds in one response. */
declare function remainingToolCalls(executed: number, maximum: unknown): number;
/** Admit calls in model order without letting a parallel batch exceed the total allowance. */
declare function callsWithinToolBudget<T>(calls: readonly T[], executed: number, maximum: unknown): T[];
/** Replace tool-use guidance after the call budget is spent so the model must synthesize an answer. */
declare function toolLimitFinalAnswerInstruction(maximum: unknown): string;
/** A conservative character estimate for the messages and tool schemas sent to a model. */
declare function toolPromptChars(messages: readonly unknown[], tools?: readonly unknown[]): number;
/**
 * The room one tool result has beside the prompt and the reply reserve. An unknown context window
 * keeps the flat cap. The floor leaves enough room for a useful head and a truncation notice.
 */
declare function toolResultCharBudget(input: {
    contextLength?: number | null;
    promptChars: number;
    replyReserveTokens?: number | null;
}): number;
/** Keep the useful head of a result and tell the model exactly what it did not receive. */
declare function boundToolResult(name: string, content: string, maxChars?: number): string;
/** Use completed tool data when the model returns no final text. */
declare function finalResponseFromToolResults(modelResponse: string, successfulResults: readonly string[]): string;
/**
 * Map a tool name the model emitted to the offered tool it meant: an exact name, the same name
 * with a namespace or different casing/punctuation (`functions.web_search`, `webSearch`), or a
 * common alias (`search`, `fetch`). Anything else is returned unchanged.
 */
declare function resolveToolName(name: string, offered: readonly string[]): string;
/** A recoverable result for a call to a tool that does not exist: name the real ones. */
declare function unknownToolMessage(name: string, available: readonly string[]): string;
/** A recoverable result for a tool that threw: the model may correct itself but never claim success. */
declare function toolFailureMessage(name: string, error: string): string;
/** Identity of a call for repeat detection: same tool, same arguments in any key order. */
declare function toolCallKey(name: string, args: unknown): string;
/** What happened to one call in the current response. `repeated` means it was not run. */
type ToolCallOutcome = 'completed' | 'failed' | 'pending' | 'repeated';
interface ToolCallRecord {
    key: string;
    outcome: ToolCallOutcome;
}
type RepeatedToolCallDecision = {
    action: 'run';
} | {
    action: 'skip';
    note: string;
} | {
    action: 'stop';
};
/**
 * Decide whether to run a call identical to the one just before it. A call that already returned
 * a result is not run again; a failed call may be retried once (a transient error can clear); a
 * model that repeats after being told not to is stopped and must answer.
 */
declare function repeatedToolCallDecision(previous: readonly ToolCallRecord[], name: string, key: string): RepeatedToolCallDecision;
/** The forced final answer after a model kept repeating one call. */
declare function repeatedToolCallFinalAnswerInstruction(name: string): string;
/** Once the prompt reaches this share of its budget, older tool results are elided. */
declare const TOOL_RESULT_ELISION_RATIO = 0.6;
/** The most recent tool results always stay verbatim. */
declare const TOOL_RESULTS_KEPT_VERBATIM = 2;
/** Results shorter than this cost little and are kept verbatim. */
declare const MIN_ELIDED_TOOL_RESULT_CHARS = 1000;
interface ToolLoopMessage {
    role: string;
    content?: unknown;
    tool_call_id?: string;
    tool_calls?: readonly {
        id?: string;
        function?: {
            name?: string;
        };
    }[];
}
/**
 * Cheap, rule-based context management inside one response: once the prompt passes the soft
 * threshold, replace every bulky tool result except the most recent ones with a short stub that
 * says how to get it again. All eligible results are elided in one pass, so the prompt prefix
 * changes once per threshold crossing rather than every round (engines reuse a cached prefix).
 */
declare function elideStaleToolResults<T extends ToolLoopMessage>(messages: readonly T[], maxPromptChars: number): {
    messages: T[];
    elided: number;
};
/** One thing wrong with a call's arguments, named by its field path (`query`, `items[0].id`). */
interface ToolArgumentProblem {
    field: string;
    problem: 'missing' | 'wrong_type';
    expected?: string;
    received?: string;
}
/**
 * Parse JSON the way small models write it: strict first, then with unquoted object keys quoted
 * (`{expression: "2+2"}`). Throws when neither reads, so a caller can try another call format.
 */
declare function parseLenientJson(text: string): unknown;
/**
 * A call's arguments as an object. Empty input is no arguments. Text that is not a JSON object is
 * reported in `error` (never silently turned into `{}`), so the loop can ask the model to repair it.
 */
declare function parseToolArguments(raw: unknown): {
    args: Record<string, unknown>;
    error?: string;
};
/** The parameters schema of the offered tool with this name (OpenAI `function` shape or bare). */
declare function toolParametersSchema(tools: readonly unknown[], name: string): unknown;
/**
 * Check arguments against a tool's parameters schema: required fields present, values of the
 * declared type. Unambiguous conversions are applied in `args` ("5" for a number, a lone value for
 * a list). Fields the schema does not describe pass through untouched.
 */
declare function checkToolArguments(schema: unknown, args: Record<string, unknown>): {
    args: Record<string, unknown>;
    problems: ToolArgumentProblem[];
};
/** Repair turns allowed per tool in one response before tool use ends. */
declare const TOOL_ARGUMENT_REPAIRS = 1;
type ToolArgumentsDecision = {
    action: 'run';
    args: Record<string, unknown>;
} | {
    action: 'repair';
    message: string;
    problems: ToolArgumentProblem[];
} | {
    action: 'stop';
    message: string;
    instruction: string;
    problems: ToolArgumentProblem[];
};
/**
 * Decide what to do with one call's arguments before it runs. Valid (or safely converted) arguments
 * run. The first invalid call to a tool in a response is not run: the model gets one repair turn
 * naming the bad field. A further invalid call to that tool ends tool use with a forced answer that
 * says the step could not be done. `invalidSoFar` is how many invalid calls to this tool the
 * response already had. A tool with no schema offered runs unchecked.
 */
declare function toolArgumentsDecision(input: {
    name: string;
    args: Record<string, unknown>;
    parseError?: string;
    tools: readonly unknown[];
    invalidSoFar: number;
}): ToolArgumentsDecision;

/**
 * Where one turn's prompt goes, in estimated tokens. Logged with every model request so a slow
 * prompt read can be traced to the part that grew (prompt reading is the slowest local step).
 * Counts only: never the text itself.
 */
interface PromptBreakdown {
    /** The fixed system instructions, without the hints below. */
    systemBase: number;
    /** Each system-prompt addition, by where it came from (memory, project, an extension id…). */
    hints: Record<string, number>;
    /** Tool schemas sent with the request. */
    tools: number;
    toolCount: number;
    /** Earlier turns of the conversation (or their summary). */
    history: number;
    /** Attached documents and their passages. */
    documents: number;
    /** The person's message, with any page or time note it carries. */
    question: number;
    /** Tool calls and results added during this response. */
    toolResults: number;
    /** The sum of every part above. */
    total: number;
}
/** Build a breakdown from each part's token estimate; empty hints are left out. */
declare function promptBreakdown(parts: {
    systemBase: number;
    hints?: Readonly<Record<string, number>>;
    tools?: number;
    toolCount?: number;
    history?: number;
    documents?: number;
    question?: number;
    toolResults?: number;
}): PromptBreakdown;

/**
 * Cross-platform policy for compacting a conversation that no longer fits the model window: one
 * model call writes a structured summary of the earlier turns, and that summary stands in for them
 * from then on. Pure functions, zero IO; the app owns the model call and where the summary is kept.
 */
declare const CONVERSATION_SUMMARY_PREFIX = "Summary of the earlier conversation";
/** Output allowance for the summary call. */
declare const CONVERSATION_SUMMARY_MAX_TOKENS = 800;
/** A summary longer than this is cut, so it can never crowd out the conversation it serves. */
declare const CONVERSATION_SUMMARY_MAX_CHARS = 4000;
interface ConversationTurn {
    role: string;
    content: string;
}
interface ConversationCompactionTokenBudget {
    maxTokens: number;
}
/** Estimate text tokens: CJK characters cost 1/1.5 tokens; other code points cost 1/4. */
declare function estimateTextTokens(text: string): number;
/** Whether a history turn is a summary that stands in for earlier, compacted turns. */
declare function isConversationSummaryTurn(turn: ConversationTurn): boolean;
/**
 * The model request that summarizes `turns`. A leading summary turn from an earlier compaction is
 * passed as the previous summary to update. The whole request stays within `maxChars`: every turn
 * keeps its head, and long turns are cut so they share the room fairly.
 * Pass `{ maxTokens }` to budget estimated tokens instead, including the previous summary.
 * The token budget must be finite and large enough for the instructions, labels and wrappers;
 * otherwise a RangeError is thrown. Model-specific chat framing is not included.
 */
declare function conversationSummaryRequest(turns: readonly ConversationTurn[], maxChars: number | ConversationCompactionTokenBudget): ConversationTurn[];
/**
 * Clean the summary call's reply; `null` when it is not a usable summary.
 * An optional token budget replaces the default character limit. It must be finite and non-negative.
 */
declare function normalizeConversationSummary(reply: string, budget?: ConversationCompactionTokenBudget): string | null;
/** The history turn that stands in for every compacted turn. */
declare function conversationSummaryTurn(summary: string): ConversationTurn;

/**
 * What to do when a chat request fails. A request that does not fit the window is retried once with
 * attached documents cut to a smaller share (token estimates can run short of the real tokenizer);
 * a refused request fails the same way on every model, so it fails once. A server that could not answer at
 * all is retried once on the same model (a restart clears most outages), then on at most one other
 * local model. Never a remote server the user did not pick, and never a walk through every model.
 * GPU faults restart the same model once, then restart it on the CPU once, then fail.
 * A GPU fault never selects another model. Pure.
 */
type ChatFailureKind = 'unavailable' | 'overflow' | 'rejected' | 'aborted' | 'unknown' | 'device_fault';
type ChatFallbackStep = {
    action: 'fail';
} | {
    action: 'retry-same';
} | {
    action: 'restart-same';
} | {
    action: 'restart-cpu';
}
/** Same model, attached documents cut to `scale` of their budget. */
 | {
    action: 'retry-smaller';
    scale: number;
} | {
    action: 'switch';
    to: string;
};
interface ChatFallbackInput {
    kind: ChatFailureKind;
    /** Failures so far on this turn, including this one (1 for the first failure). */
    failures: number;
    /** Other installed local models, best first. Remote servers are never listed here. */
    localAlternatives: readonly string[];
}
declare function nextChatFallbackStep(input: ChatFallbackInput): ChatFallbackStep;

declare class ModelDownloader {
    private readonly bridge;
    private readonly store;
    private aborts;
    private listeners;
    constructor(bridge: DownloadBridge, store: ModelStore);
    onProgress(cb: (p: DownloadProgress) => void): () => void;
    isInstalled(modelId: string): boolean;
    cancel(modelId: string): void;
    private emit;
    download(entry: ModelEntry): Promise<boolean>;
}

/** The id every quantization of a model shares: the full model's id. */
declare function quantFamilyId(model: Pick<ModelEntry, 'id' | 'quantOf'>): string;
/** Every quantization of `model` in `catalog`, the full model first, then in catalog order. */
declare function quantOptions<T extends Pick<ModelEntry, 'id' | 'quantOf'>>(model: Pick<ModelEntry, 'id' | 'quantOf'>, catalog: readonly T[]): T[];
type CollapsedModel<T> = T & {
    /** Every quantization of this model, including this one. One entry means nothing to choose. */
    quantOptions: T[];
};
/**
 * One entry per model, in the order of `sorted`. The group is shown as its first option in `sorted`
 * (callers sort active, then installed, then recommended first), unless `prefer` names another, for
 * example the option that is downloading. Options come from `catalog`, so a filter that hid one
 * option still leaves it in the list to pick.
 */
declare function collapseQuantizations<T extends Pick<ModelEntry, 'id' | 'quantOf'>>(sorted: readonly T[], catalog: readonly T[], prefer?: (option: T) => boolean): CollapsedModel<T>[];

/** Off Grid AI's own conversions live under this Hugging Face profile. */
declare const OFF_GRID_HF_ORG = "off-grid-ai";
/**
 * The profile's earlier name. Hugging Face redirects it, and catalog ids keep it on purpose: an id is
 * how installed models and active selections are saved, so renaming one would orphan them.
 */
declare const LEGACY_OFF_GRID_HF_ORG = "offgrid-ai";
/** Whether a model id or repo is one of Off Grid AI's own conversions, under either profile name. */
declare function isOffGridHfRepo(id: string): boolean;
/** The Hugging Face repo for a model id: an id saved under the earlier profile name points at the current one. */
declare function huggingFaceRepoFor(id: string): string;

type Credibility = 'offgrid' | 'official' | 'lmstudio' | 'verified-quantizer' | 'community';
declare const LMSTUDIO_AUTHORS: string[];
declare const OFFICIAL_MODEL_AUTHORS: Record<string, string>;
declare const VERIFIED_QUANTIZERS: Record<string, string>;
declare const CREDIBILITY_LABELS: Record<Credibility, {
    label: string;
    description: string;
    color: string;
}>;
/** Classify a HF author into a credibility tier. */
declare function determineCredibility(author: string): Credibility;

type FetchLike$1 = (url: string, init?: {
    headers?: Record<string, string>;
}) => Promise<{
    ok: boolean;
    status: number;
    json: () => Promise<unknown>;
}>;
interface HFSearchResult {
    id: string;
    name: string;
    org: string;
    downloads?: number;
    likes?: number;
    lastModified?: string;
    credibility: Credibility;
    /** Other uploads of the same model, most trusted first. The card shows one model. */
    variants?: string[];
    /** An upload of this model carries an MTP head, so replies can come faster. */
    hasMtp?: boolean;
    /** Total and active parameters, in billions, for a mixture-of-experts model. */
    params?: number;
    activeParams?: number;
    /** A newer model that does this one's job better. */
    newer?: string;
    /** The repo ships a vision projector (or, with no file list, its name says vision). */
    readsImages?: boolean;
}
/** A selectable quantization variant within a HF repo (for the file picker). */
interface ModelFileVariant {
    fileName: string;
    quant: string;
    quality: string;
    recommended: boolean;
    sizeBytes: number;
    downloadUrl: string;
    sha256?: string;
    /** Matched vision projector for this weight, when the repo is multimodal. */
    mmproj?: {
        fileName: string;
        url: string;
        sizeBytes?: number;
    };
}
/** Search the HF hub for models, scoped to a modality (kind) when given so each
 *  tab only surfaces models it can actually use. */
declare function searchHuggingFace(query: string, opts?: {
    limit?: number;
    sort?: string;
    kind?: ModelKind;
    fetchImpl?: FetchLike$1;
}): Promise<HFSearchResult[]>;
/** List a repo's GGUF quantization variants (with matched mmproj), for a file
 * picker. Sorted recommended-first, then smallest. */
declare function getModelFiles(repoId: string, opts?: {
    kind?: ModelKind;
    fetchImpl?: FetchLike$1;
}): Promise<ModelFileVariant[]>;
/**
 * Resolve a HF repo into a downloadable ModelEntry: a primary GGUF (preferring
 * Q4_K_M) plus a matching mmproj when the repo is multimodal. Returns null if no
 * usable GGUF is found.
 */
declare function resolveHuggingFaceModel(repoId: string, opts?: {
    kind?: ModelKind;
    fileName?: string;
    fetchImpl?: FetchLike$1;
}): Promise<ModelEntry | null>;

interface QuantInfo {
    bitsPerWeight: number;
    quality: string;
    description: string;
    recommended: boolean;
}
declare const QUANTIZATION_INFO: Record<string, QuantInfo>;
/** Extract a quantization label from a GGUF filename. */
declare function extractQuantization(fileName: string): string;
declare function isMMProjFile(fileName: string): boolean;
declare function formatFileSize(bytes: number): string;

type ChatRole = 'system' | 'user' | 'assistant';
interface ChatMessage {
    role: ChatRole;
    content: string;
}
interface ChatOptions {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    signal?: AbortSignal;
}
interface ProviderModel {
    id: string;
    name: string;
}
/** Local or remote LLM. chat() streams text chunks. */
interface InferenceProvider {
    readonly id: string;
    readonly name: string;
    listModels(): Promise<ProviderModel[]>;
    chat(messages: ChatMessage[], opts?: ChatOptions): AsyncIterable<string>;
}
type RemoteServerKind = 'openai' | 'ollama';
interface RemoteServerConfig {
    id: string;
    name: string;
    kind: RemoteServerKind;
    /** Base URL. OpenAI-compatible includes the /v1 suffix; Ollama is the host root. */
    endpoint: string;
    apiKey?: string;
}
interface FetchResponse {
    ok: boolean;
    status: number;
    json(): Promise<unknown>;
    body: ReadableStream<Uint8Array> | null;
}
type FetchLike = (url: string, init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
}) => Promise<FetchResponse>;
/** OpenAI-compatible provider: local llama-server, LM Studio, LocalAI, OpenAI. */
declare function openAICompatibleProvider(cfg: {
    id: string;
    name: string;
    endpoint: string;
    apiKey?: string;
    fetchImpl?: FetchLike;
}): InferenceProvider;
/** Ollama provider (/api/tags, /api/chat NDJSON). */
declare function ollamaProvider(cfg: {
    id: string;
    name: string;
    endpoint: string;
    fetchImpl?: FetchLike;
}): InferenceProvider;
/** Build a provider from a remote server config. */
declare function createProvider(server: RemoteServerConfig, fetchImpl?: FetchLike): InferenceProvider;
/** Registry of available providers (local + remote) with an active selection. */
declare class ProviderRegistry {
    private providers;
    private activeId;
    register(provider: InferenceProvider): void;
    unregister(id: string): void;
    list(): InferenceProvider[];
    setActive(id: string): void;
    active(): InferenceProvider | null;
}

type ModelTypeFilter = 'all' | 'text' | 'vision' | 'code' | 'image-gen';
type CredibilityFilter = 'all' | Credibility;
type SizeFilter = 'all' | 'tiny' | 'small' | 'medium' | 'large';
type SortOption = 'recommended' | 'bestfit' | 'size' | 'downloads' | 'recency';
interface FilterState {
    orgs: string[];
    type: ModelTypeFilter;
    source: CredibilityFilter;
    size: SizeFilter;
    quant: string;
    sort: SortOption;
}
declare const initialFilterState: FilterState;
/** Normalized model the filters/sorts operate on (map HF results into this). */
interface FilterableModel {
    id: string;
    name: string;
    org: string;
    credibility?: Credibility;
    params?: number | null;
    tags?: string[];
    downloads?: number;
    likes?: number;
    lastModified?: string;
    minRamGb?: number;
    files?: {
        sizeBytes?: number;
        quant?: string;
    }[];
}
declare const SIZE_OPTIONS: readonly [{
    readonly key: "tiny";
    readonly label: "Tiny (<2B)";
    readonly min: 0;
    readonly max: 2;
}, {
    readonly key: "small";
    readonly label: "Small (2-5B)";
    readonly min: 2;
    readonly max: 5;
}, {
    readonly key: "medium";
    readonly label: "Medium (5-15B)";
    readonly min: 5;
    readonly max: 15;
}, {
    readonly key: "large";
    readonly label: "Large (15B+)";
    readonly min: 15;
    readonly max: number;
}];
declare const MODEL_TYPE_OPTIONS: readonly [{
    readonly key: "text";
    readonly label: "Text";
}, {
    readonly key: "vision";
    readonly label: "Vision";
}, {
    readonly key: "code";
    readonly label: "Code";
}, {
    readonly key: "image-gen";
    readonly label: "Image";
}];
declare const CREDIBILITY_OPTIONS: readonly [{
    readonly key: "offgrid";
    readonly label: "Off Grid";
}, {
    readonly key: "official";
    readonly label: "Official";
}, {
    readonly key: "lmstudio";
    readonly label: "LM Studio";
}, {
    readonly key: "verified-quantizer";
    readonly label: "Verified";
}, {
    readonly key: "community";
    readonly label: "Community";
}];
declare const SORT_OPTIONS: readonly [{
    readonly key: "recommended";
    readonly label: "Recommended";
}, {
    readonly key: "bestfit";
    readonly label: "Best fit";
}, {
    readonly key: "downloads";
    readonly label: "Downloads";
}, {
    readonly key: "size";
    readonly label: "Size";
}, {
    readonly key: "recency";
    readonly label: "Recent";
}];
/** Parse a billions-of-parameters count from a model name/id, in billions
 *  ("Qwen3.5-2B" -> 2, "SmolVLM2-500M" -> 0.5). Returns null if none found. */
declare function parseParamCount(nameOrId: string): number | null;
/** Detect a model's type from its name + tags. */
declare function getModelType(name: string, tags?: string[]): ModelTypeFilter;
/** Lower is better. Ideal model uses ~40% of RAM; penalize >75% (too slow). */
declare function bestFitScore(m: FilterableModel, ramGb: number): number;
declare function hasActiveFilters(state: FilterState): boolean;
declare function applyFilters<T extends FilterableModel>(models: T[], state: FilterState): T[];
declare function applySort<T extends FilterableModel>(models: T[], sort: SortOption, ramGb?: number): T[];
/** Apply filters then sort in one pass. */
declare function filterAndSort<T extends FilterableModel>(models: T[], state: FilterState, ramGb?: number): T[];

/** The minimal shape the recommendation reads — id, kind, tags. Structural so
 *  callers can pass either the package `ModelEntry` or a renderer-local model type
 *  (whose `kind` is a plain string) without a cast. */
interface RecommendableModel {
    id: string;
    kind: string;
    tags?: string[];
}
/** RAM (GB) at or below which the lighter (Light-tagged) quant is recommended.
 *  16GB is the ceiling: verified that the full Q8 DreamShaper pegs memory (~4.7GB
 *  peak) and can freeze a 16GB Mac, while the Q4 (~3.08GB peak) does not. */
declare const LIGHT_MODEL_RAM_CEILING_GB = 16;
/**
 * The image model id best suited to a machine with `ramGb` RAM, or null when no
 * image model qualifies. General over the 'Light' tag:
 *   - ramGb <= LIGHT_MODEL_RAM_CEILING_GB → prefer a Light-tagged image model;
 *   - ramGb >  ceiling                    → prefer the full (non-Light) sibling
 *                                            of a family that HAS a Light variant.
 * The "has a Light sibling" constraint keeps the badge on the versatile default
 * family (DreamShaper) rather than an unrelated heavy model. Falls back to any
 * Light model when only that exists (small machine) / the family's full entry.
 */
declare function recommendedImageModelId(models: RecommendableModel[], ramGb: number | null | undefined): string | null;

type ResidentType = "text" | "image" | "video" | "whisper" | "tts" | "classifier" | "embedding" | "grounding" | "decision";
interface Resident {
    /** Unique id (a model id, or an engine id when one engine holds one model at a time). */
    key: string;
    type: ResidentType;
    /** Approximate resident memory cost in MB. */
    sizeMB: number;
    /** Never evicted (e.g. a small always-on classifier). */
    pinned?: boolean;
    /** Epoch ms of last use, for least-recently-used order. */
    lastUsedAt: number;
    /** Its memory cannot be paged out (Core ML or ONNX image weights), unlike memory-mapped GGUF. */
    dirtyMemory?: boolean;
    /** The model in this slot, when the key names a slot ("text") rather than a model. */
    modelId?: string;
}
interface IncomingModel {
    key: string;
    type: ResidentType;
    sizeMB: number;
    /** Its memory cannot be paged out (see Resident.dirtyMemory). */
    dirtyMemory?: boolean;
    /** The model wanted in this slot (see Resident.modelId). */
    modelId?: string;
}
interface EvictionPlan {
    /** Residents to unload, in eviction order. */
    evict: Resident[];
    /** Whether the incoming model fits the budget after these evictions. */
    fits: boolean;
    freedMB: number;
}
/** Speech, TTS and the embedding model are small sidecars. */
declare const SIDECAR_TYPES: ReadonlySet<ResidentType>;
/**
 * The single rule for "which resident to evict next": lowest priority, then least recently used,
 * honouring pinned residents and the sidecar restriction. Undefined when nothing is evictable.
 */
declare function selectEvictionVictim(current: readonly Resident[], incoming: IncomingModel, isEvicted: (resident: Resident) => boolean): Resident | undefined;
/**
 * Plan which residents to evict so `incoming` fits within `budgetMB`. Keeps as many models
 * co-resident as the budget allows. `singleModel` evicts every evictable resident instead (give
 * one model all the memory).
 */
declare function planEviction(current: readonly Resident[], incoming: IncomingModel, budgetMB: number, opts?: {
    singleModel?: boolean;
}): EvictionPlan;
/**
 * The memory budget for resident models from LIVE memory: what the residents hold now plus what
 * the system can still give, less a headroom kept for the OS and the person's other apps.
 * Live, not total: a 32 GB machine running a browser, a VM and an IDE does not have 32 GB to give.
 */
declare function liveBudgetMB(input: {
    residentMB: number;
    availableMB: number;
    headroomMB: number;
}): number;
/**
 * Live memory a dirty load leaves free, by platform, phone size and load policy. On Android a fixed
 * 1 GB on top of a 2.8 GB clip refused a 12 GB phone with 3.8 GB available, so a large Android phone
 * keeps less back. iOS keeps the full margin: an iPhone 17 Pro Max was killed for page shortage
 * while iOS still reported several GB free.
 */
declare function dirtyHeadroomMB(totalMB: number, policy: 'conservative' | 'balanced' | 'aggressive', platform: string): number;
/** Whether `incoming` fits beside every resident without evicting anything. */
declare function fitsWithoutEviction(current: readonly Resident[], incoming: Pick<IncomingModel, "key" | "sizeMB">, budgetMB: number): boolean;
/** Whether unpageable memory is involved in this load: the incoming model, or any resident. */
declare function hasDirtyPressure(current: readonly Resident[], incoming: IncomingModel): boolean;
/**
 * The budget one load is admitted against. Memory-mapped weights page in and out freely, so
 * without dirty pressure the platform's physical cap is the limit, floored so a small model
 * always loads. With dirty pressure the load must also fit live memory (`liveBudgetMB`), with no
 * floor: at critically low free memory even a small dirty load waits.
 */
declare function admissionBudgetMB(input: {
    physicalCapMB: number;
    floorMB: number;
    dirtyPressure: boolean;
    residentMB: number;
    availableMB: number;
    headroomMB: number;
}): number;
/**
 * Whether a dirty incoming model, with the dirty residents the plan keeps, goes over `ceilingMB`.
 * A larger total budget is safe for pageable weights but not for memory the OS cannot page out.
 * An incoming model that replaces its own resident entry is counted once.
 */
declare function exceedsDirtyCeiling(current: readonly Resident[], incoming: IncomingModel, plan: EvictionPlan, ceilingMB: number): boolean;
/** What to free when the OS warns of low memory: idle sidecars, which are small and quick to
 *  reload. Generation models and pinned (or in-use) residents stay. */
declare function memoryWarningVictims(current: readonly Resident[]): Resident[];
/** Devices with at most this much memory free idle speech recognition while a reply generates. */
declare const SMALL_DEVICE_MAX_MB: number;
/** Whether idle speech recognition is freed for a generation turn on a device of this size. */
declare function freesIdleSpeechForGeneration(totalMB: number): boolean;

/** A catalog-shaped entry the resolver can match: by id, or by any of its files. */
interface ModelNameCatalogEntry {
    id: string;
    name?: string;
    kind?: string;
    /** For a downloaded quant: the catalog model it belongs to. */
    sourceModelId?: string;
    files?: ReadonlyArray<{
        name: string;
        role?: string;
    }>;
}
/** A free-form Hugging Face download, as the app's download registry records it. */
interface ModelNameDownloadedEntry {
    id: string;
    name?: string;
    familyId?: string;
    kind?: string;
    files: readonly string[];
}
/** An imported ("local:") or discovered ("external:") model file. */
interface ModelNameLocalEntry {
    id: string;
    name?: string;
    kind?: string;
    primary: string;
    mmproj?: string;
}
/** One remote server's advertised models. */
interface ModelNameRemoteServer {
    serverId: string;
    models: ReadonlyArray<{
        id: string;
        name?: string;
        kind?: string;
    }>;
}
interface ModelNameSources {
    /** Extra catalog entries (an app's own catalog, or a merged list). The shared catalog is always included. */
    catalog?: readonly ModelNameCatalogEntry[];
    downloaded?: readonly ModelNameDownloadedEntry[];
    locals?: readonly ModelNameLocalEntry[];
    remote?: readonly ModelNameRemoteServer[];
}
interface ModelDescription {
    /** The reference as given. */
    id: string;
    /** The name to show. Never a file name, a path or an "org/repo" id. */
    displayName: string;
    kind?: string;
    /** The catalog entry the reference resolved to, when there is one. */
    catalogId?: string;
}
/** Whether a name is still in a machine form: a path, a file name or an "org/repo" id. */
declare function isRawModelName(name: string): boolean;
/**
 * Read a machine model name the way a person says it: "Qwen3.5-2B-GGUF" reads "Qwen3.5 2B",
 * "decider-0.8b-q8_0" reads "Decider 0.8B", "qwen3:8b" reads "Qwen3 8B". The quantization is
 * left out: it is shown on its own where it matters.
 */
declare function cleanModelName(raw: string): string;
/**
 * Describe any model reference. `displayName` is always a name a person reads: the catalog
 * name when the reference or one of its files is in a catalog, the family's name for a
 * downloaded quant, a remote server's advertised name, else a cleaned form of the reference.
 * A remote model's name never carries its server's name: screens show the server on its own.
 */
declare function describeModel(ref: string, sources?: ModelNameSources): ModelDescription;
/** The display name for a reference, or null when there is no reference. */
declare function modelDisplayName(ref: string | null | undefined, sources?: ModelNameSources): string | null;
/** The catalog id a reference stands for (an id, a file name or a path), or the reference itself. */
declare function canonicalModelId(ref: string, sources?: ModelNameSources): string;
/**
 * The name a person reads for a remote server. Internal shorthand ("OGAD") reads as the product
 * name, and a server with no name reads "Remote server".
 */
declare function remoteServerDisplayName(name: string | null | undefined): string;

type GatewayMode = 'single' | 'team';
declare const GATEWAY_MODES: readonly GatewayMode[];
declare const DEFAULT_GATEWAY_MODE: GatewayMode;
declare function isGatewayMode(value: unknown): value is GatewayMode;
/** Without a memory reading, a slot needs at least this much of the person's context to be worth
 *  opening. */
declare const MIN_TOKENS_PER_SLOT = 2048;
/** With a memory reading, the pool is sized so each slot can hold this many tokens. */
declare const TEAM_TARGET_TOKENS_PER_SLOT = 8192;
/** llama-server's compute buffers beside the weights and the KV pool, in MB. */
declare const LLM_COMPUTE_BUFFER_MB = 1536;
/** Share of the remaining memory left unused as headroom. */
declare const POOL_HEADROOM = 0.1;
/**
 * Where the model runs, which caps how many slots are worth opening:
 * - 'apple-unified': Metal on unified memory, decode is bandwidth bound: 4 slots up to 32 GB,
 *   8 up to 96 GB (Max), 16 above (Ultra, 128 GB+).
 * - 'cuda': a discrete NVIDIA card: 8 from 24 GB of VRAM, 16 from 48 GB, 32 from 96 GB (4 below).
 * - 'other': CPU, Vulkan, anything not measured: 4.
 */
type SlotPlatform = 'apple-unified' | 'cuda' | 'other';
declare function slotCap(platform: SlotPlatform, totalMemoryGb: number | undefined): number;
/** The ceiling when free memory or the model's KV shape is not known. */
declare const UNKNOWN_MEMORY_SLOT_CEILING = 4;
type KvElement = 'f16' | 'q8_0' | 'q4_0';
/** Bytes per stored element: f16 2, q8_0 34/32, q4_0 18/32 (ggml block sizes). */
declare const KV_ELEMENT_BYTES: Record<KvElement, number>;
/** The attention shape that sets the KV cache's size, from the GGUF header. */
interface KvShape {
    /** Layers that keep a KV cache: all of them, or only the full-attention ones in a hybrid model. */
    attentionLayers: number;
    kvHeads: number;
    keyDim: number;
    valueDim: number;
}
/** KV cache bytes one token costs: layers × KV heads × (K dim × K bytes + V dim × V bytes). */
declare function kvBytesPerToken(shape: KvShape, k: KvElement, v: KvElement): number;
/**
 * KV cache types for team mode. A type the person chose themselves is kept for both K and V; only
 * when it is f16 and `tight` (team mode would otherwise get one slot) does it move to q8_0. A type
 * that came from a default or a mode preset follows the team defaults: Gemma keeps f16 (its quality
 * drops on a quantized cache), V is never q4_0, and q8_0 is used when the memory is too tight for
 * the slot cap.
 */
declare function teamKvTypes(input: {
    chosen: KvElement;
    architecture?: string;
    tight: boolean;
    /** The person set the cache type themselves (not a default or a mode preset). */
    explicit?: boolean;
}): {
    k: KvElement;
    v: KvElement;
};
interface LlmSlotInput {
    mode: GatewayMode;
    /** The context the person chose; one conversation may always use all of it. */
    ctxSize: number;
    /** The speculative-decoding mode in effect ('off', 'ngram', 'mtp', 'draft', 'dflash'). */
    speculativeDecoding?: string;
    platform?: SlotPlatform;
    /** RAM on a Mac, VRAM on a CUDA card, in GB: sets the slot cap. */
    totalMemoryGb?: number;
    /** Memory this engine may use, in MB: on a Mac the recommended working set less other resident
     *  models (counting this model's own, if loaded), on CUDA free VRAM plus this model's own. */
    freeMemoryMB?: number;
    weightsMB?: number;
    mmprojMB?: number;
    /** The model's attention shape (GGUF). Unknown: the context rule alone sizes the slots. */
    kvShape?: KvShape;
    architecture?: string;
    /** The person's KV cache type. */
    kvCacheType?: KvElement;
    /** The person set the cache type themselves: it is kept unless team mode would get one slot. */
    kvCacheTypeExplicit?: boolean;
    /** Recurrent state per extra slot for hybrid models, in MB (Qwen3.8 4B measured 50 MB). */
    recurrentSlotMB?: number;
    /** The person's own "requests at once": used up to the memory rule's safe maximum, never past
     *  it. Unset: the rule's own value ("Auto"). */
    requestedSlots?: number;
}
interface LlmSlotPlan {
    slots: number;
    /** The most slots the memory rule allows: what "Auto" uses, and the ceiling for a manual value. */
    maxSlots: number;
    /** Tokens in the unified KV pool: never below the person's context. */
    poolCtx: number;
    /** The KV types to launch with. */
    kv: {
        k: KvElement;
        v: KvElement;
    };
    /** Memory the plan adds beside the model and a pool of the person's context, in MB. */
    extraMB: number;
    /** Why the KV types differ from the person's choice, when they do (for the log). */
    kvNote?: string;
}
/**
 * llama-server slots, their shared KV pool and its cache types. Single mode keeps one slot, the
 * person's context and cache type. Team mode with a memory reading and the model's KV shape sizes
 * the pool from memory: what is left after the weights, projector, compute buffers and per-slot
 * state, less 10%, in tokens; one slot per 8K tokens up to the platform cap; the pool never smaller
 * than the person's context. A cache too tight for the cap at f16 moves to q8_0 (not for Gemma).
 * Without a reading, up to four slots share a pool of the person's context. DFlash drafting is not
 * verified with several slots in the bundled engine, so the person's choice keeps one slot.
 */
declare function llmSlotPlan(input: LlmSlotInput): LlmSlotPlan;
declare function llmSlotCount(input: LlmSlotInput): number;
/** The llama-server argv for the slot rule. Single mode is exactly `--parallel 1`. */
declare function llmParallelFlags(input: LlmSlotInput): string[];
/** Batch and micro-batch for team mode, one rule on every backend. Source: the llama.cpp
 *  maintainer's batched-serving benches run n_batch 2048, n_ubatch 2048 on Metal
 *  (benches/mac-m2-ultra) and CUDA (benches/dgx-spark); no published source asks for another
 *  value on any backend. */
declare const TEAM_BATCH = 2048;
declare function teamBatchFlags(_platform?: SlotPlatform): string[];
/** A local llama-server request with no bytes either way for this long is cut (a non-streamed
 *  reply sends nothing until it is done, so this is generous). An idle limit, never a total one. */
declare const GATEWAY_LOCAL_IDLE_TIMEOUT_MS: number;
/** The same for a remote provider: no response headers or no stream bytes for this long. */
declare const GATEWAY_REMOTE_IDLE_TIMEOUT_MS: number;
/** How long a relaunch for changed settings waits for team-mode requests in flight to finish. */
declare const TEAM_DRAIN_TIMEOUT_MS = 60000;
/** How long the machine is kept awake after the last team-mode request ends. */
declare const TEAM_KEEP_AWAKE_GRACE_MS = 60000;
/** The gateway mode and "requests at once" chosen for one launch (a headless server), or
 *  undefined for each that was not given. `clients` null means Auto. */
interface GatewayLaunchOverride {
    mode?: GatewayMode;
    clients?: number | null;
    /** Values that were given but not understood, to log. */
    invalid: string[];
}
/**
 * Read `--gateway-mode=team|single` and `--gateway-clients=auto|N` from the command line, or
 * OFFGRID_GATEWAY_MODE / OFFGRID_GATEWAY_CLIENTS from the environment; a flag wins over the
 * environment. A value that is not understood is left out and reported in `invalid`.
 */
declare function parseGatewayLaunchOverride(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): GatewayLaunchOverride;
/** How long a refused client is told to wait before it tries again. */
declare const LIMITER_RETRY_AFTER_SECONDS = 2;
/** Requests a remote provider may have in flight from this gateway in team mode. */
declare const REMOTE_TEAM_CONCURRENCY = 8;
/** Waiters a limiter of this capacity keeps before it refuses: four turns of every slot. */
declare function limiterQueueDepth(capacity: number): number;
interface LimiterSnapshot {
    active: number;
    queued: number;
    capacity: number;
    maxQueued: number;
    /** Something needs the runtime to itself (a model swap, an eviction): nobody new starts. */
    exclusive: boolean;
    /** Token budget (llama-server's KV pool): what running requests may use at most, together. */
    tokenBudget?: number;
    /** Tokens the running requests may use (prompt estimate + max_tokens each). */
    activeTokens?: number;
    /** Tokens this request may use. */
    requestTokens?: number;
}
type LimiterAdmission = 'run' | 'queue' | 'reject';
/** A new request starts now, waits its turn (FIFO: never ahead of a waiter), or is refused. */
declare function limiterAdmission(s: LimiterSnapshot): LimiterAdmission;
/** The head waiter may start: a slot is free and its tokens fit the pool beside the running ones. */
declare function limiterCanStart(s: Pick<LimiterSnapshot, 'active' | 'capacity' | 'exclusive' | 'tokenBudget' | 'activeTokens' | 'requestTokens'>): boolean;
/** The reply length assumed for a request that sets no max_tokens (most OpenAI clients). */
declare const DEFAULT_REPLY_TOKENS = 1024;
/** The same when the request asks for thinking: reasoning tokens count toward the reply. */
declare const DEFAULT_THINKING_REPLY_TOKENS = 4096;
/** Tokens one image costs a vision model's prompt, for admission (the projector's usual budget). */
declare const IMAGE_PROMPT_TOKENS = 1024;
/** Tokens a chat request is expected to use: its prompt (about four characters a token, images
 *  counted at IMAGE_PROMPT_TOKENS each, never by their encoded size) and its reply cap, or the
 *  default for its kind when it sets none (thinking replies are longer); never more than one slot
 *  can hold. */
declare function chatRequestTokens(promptChars: number, maxTokens: number | undefined, ctxSize: number, extra?: {
    images?: number;
    thinking?: boolean;
}): number;
type GatewayRuntime = 'chat' | 'grounder' | 'decision' | 'kev' | 'remote' | 'image' | 'transcription' | 'speech' | 'embeddings';
interface GatewayRuntimeInput {
    /** llama-server slots for the chat model (llmSlotCount). */
    chatSlots: number;
    /** llama-server slots for a specialist (grounder / decision) llama-server. */
    specialistSlots: number;
    totalRamGb: number;
}
/** Kokoro's resident cost per worker, in MB (the Settings note: on-demand frees about 330 MB). */
declare const SPEECH_WORKER_MB = 330;
/** RAM kept for the OS, the chat model and the person's apps before extra media workers start. */
declare const MEDIA_WORKER_RAM_FLOOR_GB = 16;
/** Live memory kept free beside an extra media worker (a transcription lane, a voice worker), in MB. */
declare const MEDIA_WORKER_HEADROOM_MB = 1024;
/** An extra media worker closes after this long without a request. */
declare const MEDIA_WORKER_IDLE_MS: number;
/** Whether one more media worker of `workerMB` may start with `availableMB` of live memory left.
 *  Unknown memory: yes (the RAM rule alone bounds it). */
declare function mayStartMediaWorker(availableMB: number | undefined, workerMB: number): boolean;
/**
 * Parallel processes or workers a media engine may run, by RAM: one below 16 GB, two from 16 GB,
 * three from 32 GB, four from 64 GB. Each whisper-cli / Parakeet / ExecuTorch call is its own
 * process holding its own model copy, and each ONNX speech worker holds its own Kokoro session.
 */
declare function mediaWorkerCount(totalRamGb: number): number;
/**
 * The team-mode policy, one row per runtime: how many requests it serves at once and why. Single
 * mode has no row: every runtime keeps today's serialisation. Anything past `concurrency` waits in
 * a bounded FIFO (limiterQueueDepth) and the overflow gets 429.
 */
declare function gatewayRuntimeTable(input: GatewayRuntimeInput): Record<GatewayRuntime, {
    concurrency: number;
    lever: string;
}>;
/** Texts one coalesced embeddings batch may carry. */
declare const EMBEDDING_BATCH_MAX = 256;
/** Characters one batch may carry (about 32K tokens): padding grows with the longest text. */
declare const EMBEDDING_BATCH_CHARS = 131072;
/** How long a batch waits for more requests before it starts, in ms. */
declare const EMBEDDING_BATCH_WINDOW_MS = 3;
/** How many of the waiting requests (their text counts and sizes, in order) the next batch takes:
 *  at least one, then while the batch stays within the text and character budgets. */
declare function embeddingBatchSize(waiting: readonly {
    texts: number;
    chars: number;
}[]): number;

type SpeedDeviceClass = 'mac' | 'cuda' | 'vulkan' | 'cpu';
type GpuPlacement = 'auto' | 'manual';
type SpeedKvCache = 'f16' | 'q8_0' | 'q4_0';
type SpeedSpeculativeMode = 'off' | 'ngram' | 'mtp' | 'draft' | 'dflash';
interface SpeedDeviceRow {
    /** The model can run on a GPU (or NPU) at all. */
    gpu: boolean;
    /** GPU and CPU share one memory (Apple Silicon, phones). */
    unifiedMemory: boolean;
    flashAttn: boolean;
    /** Speculative modes this engine supports with no extra model file. */
    speculativeModes: readonly SpeedSpeculativeMode[];
    /** Draft tokens per MTP step. */
    mtpDraftTokens: number;
    /** MTP only pays when the whole model fits in GPU memory: the head shares VRAM with the
     *  weights. A CPU-only row has no VRAM to share, so it keeps MTP. */
    mtpNeedsFit: boolean;
    /** Batch and micro-batch for an MoE whose experts run on the CPU (null: engine defaults). */
    spillBatch: number | null;
}
/** Draft tokens per MTP step. Source: llama.cpp `--spec-draft-n-max` default 3 (tools/server/README.md
 *  at b11889) and PR #22673 (>2x at 3 drafts); Metal PR #29869's few-row kernels speed up Q4_K
 *  verification from 4 rows, i.e. 3 drafts. See desktop docs/fastest-settings-sources.md. */
declare const MTP_DRAFT_TOKENS = 3;
/**
 * The device table.
 * - mac: Metal on unified memory. `--fit` keeps everything on the GPU while the model fits the
 *   Metal working set.
 * - cuda / vulkan: a discrete card. `--fit` moves MoE expert tensors to the CPU when VRAM is
 *   short; a 2048 batch then gave +38% prompt speed (measured on a 12 GB card).
 * - cpu: no usable GPU. llama.cpp picks nothing to place; threads are the lever.
 */
declare const SPEED_DEVICE_ROWS: Record<SpeedDeviceClass, SpeedDeviceRow>;
/** KV cache cost per 1K tokens for an ~8B model; larger estimates keep the choice safe. */
declare const KV_GB_PER_1K_TOKENS: Record<SpeedKvCache, number>;
/** llama.cpp's `--fit` leaves 1 GiB free on each device; the compute buffers live there too. */
declare const GPU_FIT_MARGIN_GB = 1;
/** Metal's recommended working set is about three quarters of unified memory. */
declare const METAL_WORKING_SET_SHARE = 0.75;
interface SpeedMachine {
    device: SpeedDeviceClass;
    totalRamGb: number;
    /** Memory the GPU can hold the model in: VRAM on a card, the Metal working set on a Mac.
     *  null when unknown or when there is no GPU. */
    gpuMemoryGb: number | null;
    /** Cores llama.cpp should use when the model runs on the CPU (performance cores on Apple). */
    performanceCores: number;
}
interface SpeedModel {
    /** Weights plus projector and companion files, in GB. */
    weightsGb: number;
    /** A mixture-of-experts model (GGUF `expert_count` above zero). */
    isMoe: boolean;
    /** The model has MTP prediction heads, built in or as an installed companion file. */
    hasMtpHead: boolean;
    hasMmproj: boolean;
}
/** Choices the person made themselves. Each one wins over the table. */
interface SpeedOverrides {
    gpuPlacement?: GpuPlacement;
    gpuLayers?: number;
    speculativeDecoding?: SpeedSpeculativeMode;
    speculativeDraftMax?: number;
    kvCacheType?: SpeedKvCache;
    flashAttn?: boolean;
    threads?: number;
    batchSize?: number;
}
interface FastestSettingsInput {
    machine: SpeedMachine;
    model: SpeedModel;
    ctxSize: number;
    overrides?: SpeedOverrides;
}
interface FastestSettings {
    gpuPlacement: GpuPlacement;
    /** Layers on the GPU for Manual placement (99 = all, 0 = CPU). Auto passes none. */
    gpuLayers: number;
    /** Batch and micro-batch, or null for the engine defaults. */
    batchSize: number | null;
    ubatchSize: number | null;
    speculativeDecoding: SpeedSpeculativeMode;
    speculativeDraftMax: number;
    kvCacheType: SpeedKvCache;
    flashAttn: boolean;
    /** 0: the engine chooses. */
    threads: number;
    /** The whole model and its KV cache fit in GPU memory. */
    fitsGpu: boolean;
}
/** f16 when RAM holds the context at full precision (the reference path), else the lightest
 *  quantization that still fits. */
declare function fastestKvCache(ctxSize: number, totalRamGb: number, weightsGb: number): SpeedKvCache;
/** Whether the weights and the KV cache fit in GPU memory with `--fit`'s margin. Unknown GPU
 *  memory never counts as fitting. */
declare function modelFitsGpu(input: {
    gpuMemoryGb: number | null;
    weightsGb: number;
    ctxSize: number;
    kvCacheType: SpeedKvCache;
}): boolean;
/** Batch and micro-batch for a launch: an MoE that spills its experts to the CPU under Auto
 *  placement reads prompts faster with a wide batch. `fitsGpu` null means GPU memory is unknown,
 *  so no spill is assumed. Null: leave the engine defaults. */
declare function spillBatchSize(input: {
    device: SpeedDeviceClass;
    gpuPlacement: GpuPlacement;
    isMoe: boolean;
    fitsGpu: boolean | null;
}): number | null;
/** The fastest engine settings for this device and model. The person's own choices win. */
declare function planFastestSettings(input: FastestSettingsInput): FastestSettings;

interface MtpHeadFile {
    name: string;
    url: string;
    sizeBytes: number;
    sha256: string;
}
declare const MTP_HEADS: {
    readonly 'unsloth/gemma-4-E4B-it-GGUF': {
        readonly name: "mtp-gemma-4-E4B-it-Q8_0.gguf";
        readonly url: "https://huggingface.co/unsloth/gemma-4-E4B-it-GGUF/resolve/bfc15c382204943c3a8fff0c750b94ae2364d7a3/MTP/mtp-gemma-4-E4B-it-Q8_0.gguf";
        readonly sizeBytes: 98653248;
        readonly sha256: "b6a723115efa510d3b3215db1e26790dae84cd08c2134a764f3d194f1f0c3376";
    };
    readonly 'unsloth/gemma-4-12b-it-GGUF': {
        readonly name: "mtp-gemma-4-12b-it-Q8_0.gguf";
        readonly url: "https://huggingface.co/unsloth/gemma-4-12b-it-GGUF/resolve/fc034cfff751157913579611efad8462ac1be606/MTP/mtp-gemma-4-12b-it-Q8_0.gguf";
        readonly sizeBytes: 465109248;
        readonly sha256: "145db9094bc0f85f1701e255a2ed216dcc9800fc8bc8631ad00905b456bd451b";
    };
    readonly 'bartowski/tencent_UI-Mate-9B-GGUF+MTP': {
        readonly name: "Qwen3.5-9B-MTP-ONLY-Q4_K_M.gguf";
        readonly url: "https://huggingface.co/a4lg/Qwen3.5-9B-MTP-ONLY-GGUF/resolve/b609b41c40921b0d1912f0d42347e53e28d22731/Qwen3.5-9B-MTP-ONLY-Q4_K_M.gguf";
        readonly sizeBytes: 1576551712;
        readonly sha256: "82f356f754e70172f474e70229153bb0fe7137f3a181af5bc5e6fe43d56876fa";
    };
    readonly 'unsloth/Qwen3.8-27B-GGUF': {
        readonly name: "mtp-Qwen3.8-27B-Q4_0.gguf";
        readonly url: "https://huggingface.co/unsloth/Qwen3.8-27B-GGUF/resolve/4ca720788d1e01f1bff70c033e0d0028fd02e502/MTP/mtp-Qwen3.8-27B-Q4_0.gguf";
        readonly sizeBytes: 1369590656;
        readonly sha256: "50d9ce5a6da381bbcfb31061cf73df94a90e6faf8efeddee379a9cb8f1501c6e";
    };
};
type MtpHeadModelId = keyof typeof MTP_HEADS;
/** The published MTP head for a primary weights file, or undefined when it has none. */
declare function mtpHeadForPrimaryFile(fileName: string): MtpHeadFile | undefined;
/** The published MTP head for a catalog model id, or undefined when it has none. */
declare function mtpHeadForModel(modelId: string): MtpHeadFile | undefined;

declare function namesUncensored(repoId: string): boolean;
/** One key for every upload of the same model: "unsloth/Qwen3.6-35B-A3B-MTP-GGUF" and
 *  "bartowski/Qwen_Qwen3.6-35B-A3B-GGUF" both read "qwen3.6-35b-a3b". */
declare function baseModelKey(repoId: string): string;
declare function trustRank(credibility: Credibility): number;
/** A repo whose name says it carries a draft head (MTP, DFlash or DSpark), so replies can come faster. */
declare function namesMtp(repoId: string): boolean;
/** A draft-only upload (DFlash, DSpark): a helper for the model, never the model itself. */
declare function namesDraftOnly(repoId: string): boolean;
/** Total and active parameters from a mixture-of-experts name: "35B-A3B" → { 35, 3 }. */
declare function parseMoeParams(name: string): {
    params: number;
    activeParams: number;
} | null;
/** The newer model that does this one's job better, or undefined when it is current. */
declare function newerModelFor(repoId: string): string | undefined;

/** An MTP head published beside a model ("MTP/mtp-….gguf", "…-MTP-ONLY-….gguf"). It is not a size of
 *  the model: it downloads with MTP, never as a quantization choice. */
declare function isMtpHeadFile(path: string): boolean;
/** A draft model published beside the main one (DFlash, DSpark): it speeds the model up, it is not
 *  a size of it. */
declare function isDraftModelFile(path: string): boolean;
/** An importance matrix ("…-imatrix.gguf", "imatrix.dat"): the calibration data a quantizer used,
 *  not a model. Downloaded on its own it loads as nothing. */
declare function isImatrixFile(path: string): boolean;
/** One part of a model Hugging Face split into several files ("…-00001-of-00003.gguf"). The model is
 *  all of its parts together; llama.cpp loads them from the first part's path. */
declare function isSplitGgufPart(path: string): boolean;
/** A split model's name as a person reads it: without its part number ("…-Q8_0.gguf"); a whole
 *  file's name unchanged. */
declare function splitGgufModelName(path: string): string;
/** Every part's path of the split model a file belongs to, in order; just the path for a whole file. */
declare function splitGgufPartNames(path: string): string[];
/**
 * A repo's files as the sizes a person picks from: a complete split model becomes one entry, its
 * first part sized as the whole, with every part listed in order; a set missing a part is dropped,
 * since it loads as nothing. Whole files pass through unchanged.
 */
declare function collapseSplitGgufParts<T extends {
    name: string;
    size: number;
}>(files: readonly T[]): Array<T & {
    parts?: T[];
}>;
/** A file published beside a model that is not a size of it: an MTP head, a draft model or an
 *  importance matrix. The one rule every file list applies. */
declare function isCompanionFile(path: string): boolean;
/**
 * The model-identity stem of a gguf or mmproj file name: lowercased, without the extension, the mmproj
 * marker and the quantization, so name and variant remain. gemma-4-E2B-it-Q4_K_M.gguf and
 * gemma-4-E2B-it-Q8_0-mmproj.gguf both reduce to `gemma4e2bit`; E4B stays distinct.
 */
declare function modelIdentityStem(fileName: string): string;
/**
 * The projectors that may pair with a weights file: one named for this exact model and variant, else
 * the repo's generic ones (no model name, or the placeholder `model`). A projector named for a different
 * model is the wrong architecture and is never offered, even at the same quantization.
 */
declare function projectorsFor<T extends {
    rfilename: string;
}>(weightName: string, projectors: T[]): T[];

type MobileBackend = 'cpu' | 'htp' | 'opencl' | 'metal';
type MobileDeviceClass = 'android-npu' | 'android-adreno' | 'android-low-ram' | 'iphone-recent' | 'iphone-older';
type MobileKvCache = 'f16' | 'q8_0';
interface MobileBackendRow {
    /** n_batch and n_ubatch. llama.cpp's Snapdragon guide uses 128 for HTP. */
    batch: number;
    flashAttn: boolean;
    /** A quantized KV cache (q8_0). False forces f16. */
    quantizedKv: boolean;
    ctxShift: boolean;
    /** llama.rn can save and restore the KV state (not on OpenCL without kv_unified). */
    sessionSave: boolean;
}
/**
 * The backend table. The HTP and OpenCL rows keep today's guards (flash attention off, f16 KV,
 * no ctx_shift on OpenCL) until a real phone proves them safe; flipping one is a one-line change.
 */
declare const MOBILE_BACKEND_ROWS: Record<MobileBackend, MobileBackendRow>;
interface MobileDeviceRow {
    /** The backend before a benchmark has run. */
    defaultBackend: MobileBackend;
    /** Backends a first-launch benchmark compares, in fallback order. */
    benchBackends: readonly MobileBackend[];
}
/**
 * The device table. Android stays on the CPU by default: it works on every phone, and the
 * benchmark moves it to the NPU or GPU only when that measures faster.
 */
declare const MOBILE_DEVICE_ROWS: Record<MobileDeviceClass, MobileDeviceRow>;
/** Inference threads on an iPhone. Measured on an A19 Pro (2 performance + 4 efficiency cores),
 *  Qwen 3.5 0.8B on the CPU: 2 threads 34 tok/s, 4 threads 41-44 tok/s, 6 threads 35 tok/s. The two
 *  performance cores alone leave speed unused; all six oversubscribe. */
declare const IPHONE_INFERENCE_THREADS = 4;
interface MobileDevice {
    platform: 'android' | 'ios';
    totalRamGb: number;
    /** A Qualcomm Hexagon NPU that llama.rn's HTP backend can use. */
    hasNpu: boolean;
    /** An Adreno GPU. llama.rn's OpenCL backend runs on Adreno only, never Mali. */
    hasAdreno: boolean;
}
declare function classifyMobileDevice(device: MobileDevice): MobileDeviceClass;
/**
 * Inference threads from the kernel's per-core capacity (`cpu_capacity`, or max frequency).
 *
 * Every core that is not an efficiency core is a worker, with one exception: a lone prime core
 * next to a larger performance cluster. On the OnePlus CPH2707 (3 efficiency, 4 performance,
 * 1 prime) five threads measured slower than four: the prime shares the performance cluster's
 * thermal budget. A prime PAIR is its own cluster and counts (Snapdragon 8 Elite: 2 + 6 = 8).
 *
 * - 380x3 873x4 1024x1  -> 4
 * - 8 Elite (2 prime + 6 performance) -> 8
 * - 4 + 4 big.LITTLE -> 4; uniform 8 -> 8
 */
declare function androidInferenceThreads(coreValues: readonly number[]): number;
/**
 * GGUF `general.file_type` values whose weights llama.cpp repacks for ARM CPUs
 * (ggml-cpu/repack.cpp): Q4_0, Q8_0, Q2_K, Q4_K_S/M, Q5_K_S/M, Q6_K, IQ4_NL, MXFP4.
 * mmap gains nothing for these: the weights are copied into the repacked layout anyway.
 */
declare const REPACKED_FILE_TYPES: ReadonlySet<number>;
/** mmap off on Android for a repacked quant type; on otherwise (and always on iOS). A low-RAM phone
 *  keeps mmap: unmapped weights are dirty memory the low-memory killer counts against the app. */
declare function mobileUseMmap(platform: MobileDevice['platform'], fileType: number | null, totalRamGb?: number): boolean;
/** llama.rn's `state_cache_budget_mb`, sized by free RAM. */
declare function stateCacheBudgetMb(freeRamMb: number): number;
/** llama.cpp's default MTP draft length: the same rule as the desktop table. */
declare const MOBILE_MTP_DRAFT_TOKENS = 3;
interface BackendBenchResult {
    backend: MobileBackend;
    /** Generation speed, or null when the backend failed to load or to run. */
    tokensPerSecond: number | null;
}
/** The fastest backend that ran; the fallback when none did. */
declare function fastestBenchedBackend(results: readonly BackendBenchResult[], fallback: MobileBackend): MobileBackend;
/** Choices the person made themselves. Each one wins over the table. */
interface MobileSpeedOverrides {
    backend?: MobileBackend;
    threads?: number;
    batch?: number;
    kvCacheType?: MobileKvCache;
    flashAttn?: boolean;
    mtp?: boolean;
    mtpDraftTokens?: number;
}
interface MobileFastestSettingsInput {
    device: MobileDevice;
    /** Per-core capacity values (Android sysfs); empty on iOS. */
    coreValues: readonly number[];
    freeRamMb: number;
    /** GGUF `general.file_type`, or null when the header was not read. */
    modelFileType: number | null;
    /** The backend a benchmark measured fastest on this device, if one ran. */
    benchedBackend?: MobileBackend | null;
    overrides?: MobileSpeedOverrides;
}
interface MobileFastestSettings {
    deviceClass: MobileDeviceClass;
    backend: MobileBackend;
    /** 0: let the app's own fallback decide (the topology read gave nothing). */
    threads: number;
    batch: number;
    ubatch: number;
    flashAttn: boolean;
    kvCacheType: MobileKvCache;
    useMmap: boolean;
    ctxShift: boolean;
    sessionSave: boolean;
    /** MTP stays off unless the person turns it on: llama.rn reprocesses the whole prompt each
     *  turn when the MTP draft shares the KV cache, so the first token gets slower from turn 2. */
    mtp: boolean;
    mtpDraftTokens: number;
    stateCacheBudgetMb: number;
}
/** The fastest llama.rn settings for this phone and model. The person's own choices win. */
declare function planMobileFastestSettings(input: MobileFastestSettingsInput): MobileFastestSettings;
/** Q4_0 is the quant llama.cpp repacks best for ARM CPUs and the one HTP runs natively, so an
 *  Android phone on the CPU or the NPU downloads it when the catalog offers it. */
declare function prefersQ4_0(platform: MobileDevice['platform'], backend: MobileBackend): boolean;

/** Share of RAM the balanced budget may use: the loader's comfortable ceiling. */
declare const FIT_SOFT_FRAC = 0.65;
/** Share of RAM the aggressive budget may use: past it a model reads "Too big". */
declare const FIT_CEIL_FRAC = 0.82;
type FitTier = "easy" | "fits" | "tight" | "wontFit";
/** The share of RAM a model's download size may take: comfortable up to `soft`, loadable up to
 *  `ceil`. One rule; each device class passes its own shares. */
interface FitBudget {
    soft: number;
    ceil: number;
}
/** A computer: the balanced and aggressive budgets the loader runs with. */
declare const DESKTOP_FIT_BUDGET: FitBudget;
/**
 * An Android phone. The OS caps one app well below total RAM, and llama.cpp copies the weights of
 * the common quantizations (no mmap, see mobileUseMmap), so the whole file counts against the app
 * along with the KV cache and compute buffers. 0.36 left a 12 GB phone at a 4B while 7B-9B
 * models run on such phones, so runs well reaches 0.52 of RAM (K2 Horizon 7B, 5.6 GB, on a
 * 12 GB phone) and loadable 0.62, inside the loader's own 0.60-0.70 budget (memoryBudget).
 */
declare const PHONE_FIT_BUDGET: FitBudget;
/**
 * An iPhone. The weights are memory-mapped, so they do not count against the app's memory limit
 * the way copied weights do. Measured on a 12 GB iPhone 17 Pro Max (11.2 GB reported): Gemma 4 E4B
 * (5.0 GB) and a Qwen 3.5 9B Q4_K_M build (5.6 GB) load and answer at a 4K context. The vision
 * file loads only with an image, so runs well reaches 0.60 of RAM (the 9B with its vision file,
 * 6.6 GB, on a 12 GB iPhone) and loadable 0.70, inside the loader's 0.78 for 12 GB and up.
 */
declare const IPHONE_FIT_BUDGET: FitBudget;
/** Share of RAM the phone's loader commits to models (balanced policy): half of a 4 GB phone, 60%
 *  of a 6-8 GB phone, and 70% from 12 GB up (78% on an iPhone, which holds the increased-memory
 *  entitlement). The one source for the loader (mobile memoryBudget) and the phone fit budget. */
declare function phoneLoaderShare(ramGb: number, platform: "ios" | "android"): number;
/**
 * The fit budget for a phone platform. The Android budget above is set on 12 GB phones; on a phone
 * with less RAM the loader gives models a smaller share, so "Runs well" (and the picks) shrinks by the
 * same ratio. The loadable ceiling stays as it is: Load Anyway still loads what fits under it.
 * Measured in the app (60 days to 2026-11-18): on 8 GB Android, Spark 4B (3.5 GB) worked for 20 of
 * 37 people and K2 Horizon 3.7B (3.2 GB) for 50 of 70. Only the 6-8 GB tier shrinks; without `ramGb`,
 * and on a 4 GB phone, the 12 GB budget.
 */
declare function phoneFitBudget(platform: "ios" | "android", ramGb?: number): FitBudget;
/** Four-way verdict for a model's download size (GB) on a device with `ramGb` total. Only a model
 *  past the ceiling is "Too big"; everything below it stays loadable. */
declare function fitTier(weightsGb: number, ramGb: number, budget?: FitBudget): FitTier;
/**
 * The verdict with the catalog's RAM floor applied. A model's download size understates what some
 * models need while they run: a video model also holds its activations and decodes every frame, so
 * LTX 2.3 (minRamGb 32) read as loadable on a 16 GB PC by its size alone and then ran out of memory.
 * Below its minRamGb a model is "Too big", whatever its size.
 */
declare function catalogFitTier(weightsGb: number, ramGb: number, minRamGb: number | undefined, budget?: FitBudget): FitTier;
type FitLevel = "ok" | "tight" | "risky";
/** The same verdict in three steps, for the activation warning: easy and fits are both "ok". */
declare function fitLevel(weightsGb: number, ramGb: number, budget?: FitBudget, minRamGb?: number): FitLevel;
/** True when the device could load this model at all (up to the aggressive ceiling). */
declare function isLoadableOnDevice(weightsGb: number, ramGb: number, budget?: FitBudget): boolean;
/** Words for a verdict. "Runs well" covers easy and fits. */
declare function fitLabel(tier: FitTier): "Runs well" | "Tight" | "Too big";
interface PickCandidate {
    id: string;
    /** Total download size in bytes: weights plus every companion file. */
    sizeBytes: number;
    /** Parameters in billions, when known. */
    params?: number;
    /** Catalog quality score (see ModelEntry.quality). When any candidate has one, picks rank by it. */
    quality?: number;
    /** Active parameters per token for a mixture-of-experts model; sets its speed. */
    activeParams?: number;
    /** Replaced by a newer model: never picked. */
    supersededBy?: string;
    /** Non-commercial licence. Shown on the card; it does not keep a model out of the picks (a
     *  marketplace model the person downloads from Hugging Face themselves). */
    nonCommercial?: boolean;
    /** Oldest llama.cpp build that loads it: left out when the app's engine is older. */
    minLlamaBuild?: number;
    /** Who makes it (catalog `org`). Picks come from names people know. */
    org?: string;
    /** The upstream model this build is of: builds of one model compete as one. */
    sourceModelId?: string;
    /** The catalog's RAM floor (see catalogFitTier): never picked below it. */
    minRamGb?: number;
}
/** True when the model's maker is one people know. */
declare function isKnownMaker(org: string | undefined): boolean;
interface DevicePicks {
    fast: string | null;
    balanced: string | null;
    best: string | null;
}
/** Which models the picks choose from: "roomy" (well inside the comfortable budget, Desktop's
 *  default) or "runsWell" (every model labelled Runs well). A phone budget already carries the
 *  load overhead measured on a phone, so phones pick from everything that Runs well. */
type PickPool = "roomy" | "runsWell";
/**
 * Three models for this device, from those that fit with room.
 *
 * Chat models carry a quality score, and then:
 * - best: the highest quality of every model that Runs well (so the newest large model where it runs);
 * - balanced: the next highest;
 * - fast: the highest quality of the rest that runs at 4B speed or faster and quicker than
 *   balanced, so a mixture-of-experts model (35B total, 3B active) can be Fast.
 * The faster of fast and balanced is always called Fast. Picks come from makers people know (Qwen,
 * Gemma, Llama, Mistral, Phi, DeepSeek, gpt-oss) when any fits. A model replaced by a newer one,
 * one the engine is too old for, or an uncensored upload, is never picked.
 *
 * Kinds without scores (image, speech) are chosen by size: best is the largest that fits, fast the
 * smallest of the rest with at least 2B parameters, and balanced the one nearest the middle.
 * A slot stays null when the device has nothing left for it.
 */
declare function pickModelsForDevice(candidates: readonly PickCandidate[], ramGb: number | null, budget?: FitBudget, pool?: PickPool, llamaBuild?: number): DevicePicks;
/** The catalog facts a pick weighs, from a catalog entry and its full download size. */
declare function toPickCandidate(entry: Omit<PickCandidate, "sizeBytes">, sizeBytes: number): PickCandidate;
/** How much of the device a setup may use: the same three choices on every app. */
type PickMode = "conservative" | "balanced" | "extreme";
/** The pick a setup mode takes: Fast for conservative, Balanced, Best for extreme. When the device
 *  has no model for that slot, the nearest slot it has. */
declare function pickForMode(picks: DevicePicks, mode: PickMode): string | null;
/** Peak memory while generating with Qwen-Image 2.1 (the repos' BENCHMARKS): the 4-bit build
 *  peaks near 9.8 GB, the 8-bit near 13.1 GB. Fit is judged on this, not on the download. */
declare const QWEN_IMAGE_PEAK_GB: {
    readonly q4: 9.8;
    readonly q8: 13.1;
};
/** Peak memory footprint while generating a 1024px FLUX 3 Image Klein image with Desktop's sd-cli
 *  arguments: the Light (Q4_K) build with its Qwen3-VL encoder and VAE measured 8.7 GB on a Mac
 *  (2026-10-27). The Full (Q8_0) peak adds its 2.6 GB larger weight. */
declare const FLUX3_KLEIN_PEAK_GB: {
    readonly q4: 8.7;
    readonly q8: 11.3;
};
/** Desktop's image picks, set by product. Where FLUX 3 Image Klein runs (joint #1 open-weight model,
 *  late 2026) it is Best. Balanced is Qwen-Image 2.1 Turbo where Qwen runs, else FLUX.2 klein 4B;
 *  one SDXL model stays among the picks as Fast. Below that the SDXL line holds all three. The size
 *  of a pick (Full quality or Light) is chosen in its panel. */
declare function desktopImagePicks(ramGb: number | null, budget?: FitBudget): DevicePicks;

/** The highest catalog schema this build understands. A newer file is ignored, not misread. */
declare const REMOTE_CATALOG_SCHEMA_VERSION = 1;
declare const DESKTOP_CATALOG_URL = "https://raw.githubusercontent.com/off-grid-ai/OGAD/main/catalog/models.json";
declare const MOBILE_CATALOG_URL = "https://raw.githubusercontent.com/off-grid-ai/OGAM/main/catalog/models.json";
type CatalogFetch = (url: string, init?: {
    signal?: AbortSignal;
    headers?: Record<string, string>;
}) => Promise<{
    ok: boolean;
    status: number;
    text(): Promise<string>;
}>;
/** Where an app keeps the last good catalog file (a file on desktop, AsyncStorage on mobile). */
interface CatalogCache {
    read(): Promise<string | null>;
    write(raw: string): Promise<void>;
}
interface RemoteCatalogEnvelope<S> {
    schemaVersion: number;
    updatedAt: string;
    sections: S;
}
interface CachedCatalog<S> extends RemoteCatalogEnvelope<S> {
    /** When this device last fetched the file (ms since epoch). */
    fetchedAt: number;
}
type CatalogRefreshResult<S> = {
    status: 'updated' | 'unchanged';
    catalog: CachedCatalog<S>;
} | {
    status: 'failed';
    error: string;
    catalog: CachedCatalog<S> | null;
};
interface RemoteCatalogSource<S> {
    url: string;
    fetch: CatalogFetch;
    cache: CatalogCache;
    /** Turns the raw `sections` object into valid sections, dropping malformed entries. */
    parseSections(raw: unknown): S;
    now?: () => number;
}
/** Reads a catalog file. Null when it is not a catalog or needs a newer app. */
declare function parseCatalogEnvelope<S>(raw: unknown, parseSections: (raw: unknown) => S): RemoteCatalogEnvelope<S> | null;
/** The last good catalog this device fetched, or null. */
declare function loadCachedCatalog<S>(source: Pick<RemoteCatalogSource<S>, 'cache' | 'parseSections'>): Promise<CachedCatalog<S> | null>;
/**
 * Fetches the catalog, validates it and caches it. On any failure the last good cached catalog
 * is returned with the error, so a bad push or no network never takes models away.
 */
declare function refreshRemoteCatalog<S>(source: RemoteCatalogSource<S>): Promise<CatalogRefreshResult<S>>;
interface MergedCatalogChanges<T> {
    /** Entries whose key the earlier list did not have. */
    added: T[];
    /** Entries with a key the earlier list had, but different contents. */
    changed: T[];
    /** Entries of the earlier list whose key is gone. */
    removed: T[];
}
/**
 * What a check did to one merged list the person sees: compare the list before the check with
 * the list after it (both from mergeCatalogEntries, so the bundled list is the baseline when no
 * catalog was cached). Nothing added, changed or removed means the list is up to date.
 */
declare function diffMergedCatalog<T>(before: readonly T[], after: readonly T[], key: (entry: T) => string): MergedCatalogChanges<T>;
/**
 * Bundled list + remote list → one list. Remote entries come first, in the catalog's order, and
 * replace a bundled entry with the same key. Bundled entries the catalog does not name follow.
 */
declare function mergeCatalogEntries<T>(bundled: readonly T[], remote: readonly T[] | undefined, key: (entry: T) => string): T[];
interface DesktopCatalogSections {
    models?: ModelEntry[];
}
declare function parseDesktopModelEntry(raw: Record<string, unknown>): ModelEntry | null;
declare function parseDesktopCatalogSections(raw: unknown): DesktopCatalogSections;
/** A recommended GGUF chat/vision repo. Files are resolved live from Hugging Face. */
interface MobileTextCatalogModel {
    id: string;
    name: string;
    params: number;
    description: string;
    minRam: number;
    maxRam?: number;
    type: 'text' | 'vision';
    org: string;
    isNew?: boolean;
    /** Active parameters (billions) of a mixture-of-experts model. */
    activeParams?: number;
    /** Research-only licence. */
    nonCommercial?: boolean;
}
/** A whisper.cpp ggml speech-to-text model. `size` is in MB. */
interface MobileWhisperCatalogModel {
    id: string;
    name: string;
    size: number;
    lang: 'en' | 'multi';
    url: string;
    description: string;
}
/** An Apple Core ML Stable Diffusion repo (iOS image generation). */
interface MobileCoreMLCatalogRepo {
    repo: string;
    name: string;
    description: string;
    /** 'split_einsum' (default, ANE) or 'original' (CPU/GPU, lower peak memory). */
    variant?: 'original';
}
/** A pinned LiteRT-LM model file (Android GPU chat). */
interface MobileLiteRTCatalogEntry {
    fileName: string;
    hfRepoId: string;
    commitHash: string;
    sizeBytes: number;
    displayName: string;
    highlight: string;
    liteRTVision: boolean;
    liteRTAudio: boolean;
    maxContextTokens?: number;
    confirmDownload?: {
        title: string;
        message: string;
    };
}
interface MobileCatalogSections {
    /** The pool each phone picks Fast, Balanced and Best from (and catalog search): full entries
     *  with file sizes and `quality`, the same shape as desktop's. Merged over the shared CATALOG. */
    models?: ModelEntry[];
    text?: MobileTextCatalogModel[];
    transcription?: MobileWhisperCatalogModel[];
    coreml?: MobileCoreMLCatalogRepo[];
    litert?: MobileLiteRTCatalogEntry[];
}
/** Merge keys, one per mobile section. */
declare const mobileCatalogKey: {
    models: (m: ModelEntry) => string;
    text: (m: MobileTextCatalogModel) => string;
    transcription: (m: MobileWhisperCatalogModel) => string;
    coreml: (r: MobileCoreMLCatalogRepo) => string;
    litert: (e: MobileLiteRTCatalogEntry) => string;
};
declare function parseMobileCatalogSections(raw: unknown): MobileCatalogSections;

type VideoFormat = "portrait" | "landscape" | "square";
declare const VIDEO_FORMATS: readonly VideoFormat[];
declare const RECOMMENDED_VIDEO_FORMAT: VideoFormat;
type VideoQuality = "draft" | "final";
type VideoShotSeconds = 3 | 5 | 7;
declare const VIDEO_SHOT_SECONDS: readonly VideoShotSeconds[];
declare const DEFAULT_SHOT_SECONDS: VideoShotSeconds;
/** Clips render at this rate, then frame interpolation brings them to VIDEO_EXPORT_FPS. */
declare const VIDEO_RENDER_FPS = 16;
declare const VIDEO_EXPORT_FPS = 30;
/** The cross-fade between two shots, in seconds. */
declare const VIDEO_JOIN_FADE_SECONDS = 0.3;
declare const MAX_STORY_SHOTS = 8;
declare const DEFAULT_STORY_SHOTS = 4;
declare const MAX_CHARACTER_PHOTOS = 4;
type VideoShotStart = "cut" | "continue";
type VideoShotStatus = "pending" | "still" | "drafted" | "final" | "failed";
type VideoStoryStatus = "storyboard" | "queued" | "rendering" | "done" | "failed" | "cancelled";
interface VideoCharacterPhoto {
    id: string;
    sha256: string;
    mime: "image/jpeg" | "image/png";
    width: number;
    height: number;
}
/** A person kept the same in every shot. Photo bytes stay on the user's own devices. */
interface VideoCharacter {
    id: string;
    name: string;
    photos: VideoCharacterPhoto[];
    /** When the user confirmed the photos are of themselves or of people who agreed. */
    consentAt: number;
    createdAt: number;
    updatedAt: number;
}
interface VideoStoryShot {
    id: string;
    index: number;
    /** What the camera sees. */
    prompt: string;
    /** What the narrator says over this shot. Empty for a silent shot. */
    narration: string;
    seconds: VideoShotSeconds;
    /** "continue" starts from the last frame of the shot before; "cut" starts fresh. */
    start: VideoShotStart;
    characterIds: string[];
    /** A start image the user chose for this shot. */
    initImageId?: string;
    /** "generated": a frame of a clip we made (no person consent needed). "photo": a real photo. */
    initImageSource?: "generated" | "photo";
    status: VideoShotStatus;
    error?: string;
}
interface VideoStoryFilm {
    syncId: string;
    durationSeconds: number;
    width: number;
    height: number;
}
interface VideoStory {
    id: string;
    title: string;
    /** The one sentence the user wrote. */
    sentence: string;
    format: VideoFormat;
    characterIds: string[];
    shots: VideoStoryShot[];
    /** Kokoro voice id. Null means no narration. */
    voice: string | null;
    captions: boolean;
    quality: VideoQuality;
    schedule: "now" | "tonight";
    status: VideoStoryStatus;
    film?: VideoStoryFilm;
    conversationId?: string;
    createdAt: number;
    updatedAt: number;
}
declare const VIDEO_STORY_STEPS: Record<VideoQuality, number>;
declare function videoRenderSize(format: VideoFormat, quality: VideoQuality): {
    width: number;
    height: number;
};
declare function videoExportSize(format: VideoFormat): {
    width: number;
    height: number;
};
/** Frames for a shot: 4n + 1 (Wan), at most 121. 3/5/7 s at 16 fps = 49/81/113. */
declare function shotFrames(seconds: number, fps?: number): number;
declare function isVideoFormat(value: unknown): value is VideoFormat;
declare function nearestShotSeconds(value: unknown): VideoShotSeconds;
/** Length of the joined film: each join overlaps two shots by the fade. */
declare function storyDurationSeconds(shots: readonly Pick<VideoStoryShot, "seconds">[]): number;
/** One request asks for a film when it says so, or asks for more than one clip can hold. */
declare function asksForFilm(text: string): boolean;
/** Saved characters named in the text, by full or first name, whole words, any case. */
declare function charactersNamedIn<T extends {
    name: string;
}>(text: string, characters: readonly T[]): T[];
interface StoryboardCharacter {
    name: string;
}
/** The instruction for the user's local text model. It answers with JSON only. */
declare function storyboardInstruction(sentence: string, characters?: readonly StoryboardCharacter[], shotCount?: number): string;
interface StoryboardDraft {
    title: string;
    shots: Array<Pick<VideoStoryShot, "prompt" | "narration" | "seconds" | "start">>;
}
/** Read the text model's answer. Returns null when it is not a usable storyboard. */
declare function parseStoryboard(text: string): StoryboardDraft | null;
/** A film's title from its words: at most 40 characters, cut between words, never mid-word. */
declare function storyTitle(text: string, max?: number): string;
/** When no text model is ready: four shots built from the sentence itself. */
declare function templateStoryboard(sentence: string, shotCount?: number): StoryboardDraft;
type VideoSafetyResult = {
    ok: true;
} | {
    ok: false;
    reason: string;
};
/**
 * A light check before any render, on the device and on a serving OGAD. Nothing is logged.
 * Blocks sexual content with minors, sexual or abusive content of real people from photos,
 * and photos of people without the user's consent.
 */
declare function checkVideoSafety(input: {
    text: string;
    hasPersonPhoto?: boolean;
    consent?: boolean;
}): VideoSafetyResult;
/** Measured per device class by the benchmark. Seconds. */
interface VideoSpeedProfile {
    /** One sampling step over one million latent-free pixels-per-frame × frames. */
    stepSecondsPerMegavoxel: number;
    /** Model load, text encode and VAE decode for one clip. */
    clipOverheadSeconds: number;
    /** One key still (character method), 0 when not used. */
    stillSeconds: number;
    /** Upscale one frame (final only). */
    upscaleSecondsPerFrame: number;
    /** Interpolation, join, narration and labelling, per second of film. */
    finishSecondsPerFilmSecond: number;
}
/** A conservative default until this computer has measured itself. */
declare const DEFAULT_VIDEO_SPEED_PROFILE: VideoSpeedProfile;
declare function estimateStorySeconds(story: Pick<VideoStory, "format" | "shots" | "characterIds">, quality: VideoQuality, profile?: VideoSpeedProfile): number;
/** Fit a profile to measured clips: least squares on (steps × megavoxels) → seconds. */
declare function fitVideoSpeedProfile(samples: readonly {
    steps: number;
    megavoxels: number;
    seconds: number;
}[], base?: VideoSpeedProfile): VideoSpeedProfile;
/** When each shot starts in the joined film (fades overlap neighbours). */
declare function shotStartTimes(shots: readonly Pick<VideoStoryShot, "seconds">[]): number[];
/** One cue per narrated shot. `spoken` is each line's audio length, when known. */
declare function storyCaptionsVtt(shots: readonly Pick<VideoStoryShot, "seconds" | "narration">[], spoken?: readonly (number | undefined)[]): string;
/** ffmpeg signalstats averages for one clip (YAVG, UAVG, VAVG, SATAVG). */
interface ClipColourStats {
    y: number;
    u: number;
    v: number;
    sat: number;
}
/**
 * An ffmpeg filter that pulls a clip's colour toward the first shot. Small, bounded moves, with
 * filters every LGPL ffmpeg build has (no `eq`, which needs a GPL build).
 */
declare function colourCorrectionFilter(clip: ClipColourStats, reference: ClipColourStats): string;
/**
 * The filter graph that joins normalised clips with a cross-fade. Inputs are ffmpeg inputs 0..n-1.
 * Each clip is scaled to the export size, set to the export rate and colour-matched to shot 1.
 */
declare function joinFilterGraph(input: {
    durations: readonly number[];
    format: VideoFormat;
    corrections?: readonly (string | null)[];
}): {
    filter: string;
    output: string;
};
/** Every export says it was made with AI (EU AI Act Art. 50): a metadata tag and a C2PA claim. */
declare const VIDEO_AI_LABEL: Readonly<{
    comment: "Made with AI by Off Grid AI";
    /** IPTC digital source type for media made by a trained model. */
    digitalSourceType: "http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia";
}>;
declare function videoAiMetadataArgs(): string[];
/** The manifest c2patool signs into the MP4. */
declare function videoC2paManifest(input: {
    title: string;
    appVersion: string;
}): Record<string, unknown>;
/** Accept a story from another device. Throws a user-facing message when it is not valid. */
declare function readVideoStory(value: unknown): VideoStory;
/** The 2× upscaler both apps fetch on the first final render (Real-ESRGAN, BSD-3). */
declare const VIDEO_UPSCALER_MODEL: Readonly<{
    name: "RealESRGAN_x2plus.pth";
    url: "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.1/RealESRGAN_x2plus.pth";
    sha256: "49fafd45f8fd7aa8d31ab2a22d14d91b536c34494a5cfe31eb5d89c2fa266abb";
    sizeBytes: 67061725;
    license: "BSD-3-Clause";
}>;

interface VideoGenerationRequestContract {
    prompt: string;
    model?: string;
    width?: number;
    height?: number;
    frames?: number;
    fps?: number;
    steps?: number;
    guidance?: number;
    seed?: number;
    negativePrompt?: string;
    enhancePrompt?: boolean;
    /** Start image: image-to-video, or the last frame of the shot before (Continue). Host-local path. */
    initImage?: string;
    /** Character reference photos, 1–4. Host-local paths. */
    refImages?: string[];
    /** The story shot this clip renders. */
    storyShotId?: string;
    format?: VideoFormat;
}
/** Fields that describe what to render, not how: they never take a default. */
type VideoRequestInputs = "model" | "enhancePrompt" | "initImage" | "refImages" | "storyShotId" | "format";
interface VideoGenerationOutputContract {
    path: string;
    prompt: string;
    negativePrompt: string;
    model: string;
    width: number;
    height: number;
    frames: number;
    fps: number;
    steps: number;
    guidance: number;
    seed: number;
    durationSeconds: number;
}
interface VideoGenerationResultContract extends VideoGenerationOutputContract {
    syncId: string;
    durationMs: number;
}
type VideoGenerationStage = "enhancing" | "preparing" | "conditioning" | "generating" | "decoding" | "encoding";
type VideoGenerationPhase = "idle" | "running" | "succeeded" | "failed" | "cancelled";
interface VideoGenerationProgressContract {
    step: number;
    total: number;
}
interface VideoGenerationUpdateContract {
    stage: VideoGenerationStage;
    backend?: "npu" | "gpu" | "cpu" | null;
    enhancedPrompt?: string;
    progress?: VideoGenerationProgressContract | null;
    /** First final decoded frame, reused by the video encoder. Host-local path. */
    preview?: {
        path: string;
        width: number;
        height: number;
    } | null;
    /** Queued behind a film on this host: when that film should be done (epoch ms). Null once started. */
    waitingUntil?: number | null;
}
interface VideoGenerationJobContract {
    id: string | null;
    phase: VideoGenerationPhase;
    conversationId: string | null;
    projectId: string | null;
    stage: VideoGenerationStage | null;
    backend?: "npu" | "gpu" | "cpu" | null;
    enhancedPrompt: string;
    progress: VideoGenerationProgressContract | null;
    preview?: VideoGenerationUpdateContract["preview"];
    waitingUntil?: number | null;
    outputPath: string | null;
    error: string | null;
    startedAt: number | null;
    finishedAt: number | null;
}
/** Portable parameters only. File paths, loaded state and memory policy stay on each host. */
declare const VIDEO_DEFAULTS: Readonly<{
    width: 320;
    height: 192;
    frames: 17;
    fps: 8;
    steps: 20;
    guidance: 6;
}>;
/** Wan's own negative prompt, sent when the person leaves theirs empty: it holds the clip away from
 *  static frames, a painted look, subtitles and malformed hands (sample_neg_prompt in
 *  wan/configs/shared_config.py of both Wan-Video/Wan2.1 and Wan-Video/Wan2.2). */
declare const WAN_DEFAULT_NEGATIVE = "\u8272\u8C03\u8273\u4E3D\uFF0C\u8FC7\u66DD\uFF0C\u9759\u6001\uFF0C\u7EC6\u8282\u6A21\u7CCA\u4E0D\u6E05\uFF0C\u5B57\u5E55\uFF0C\u98CE\u683C\uFF0C\u4F5C\u54C1\uFF0C\u753B\u4F5C\uFF0C\u753B\u9762\uFF0C\u9759\u6B62\uFF0C\u6574\u4F53\u53D1\u7070\uFF0C\u6700\u5DEE\u8D28\u91CF\uFF0C\u4F4E\u8D28\u91CF\uFF0CJPEG\u538B\u7F29\u6B8B\u7559\uFF0C\u4E11\u964B\u7684\uFF0C\u6B8B\u7F3A\u7684\uFF0C\u591A\u4F59\u7684\u624B\u6307\uFF0C\u753B\u5F97\u4E0D\u597D\u7684\u624B\u90E8\uFF0C\u753B\u5F97\u4E0D\u597D\u7684\u8138\u90E8\uFF0C\u7578\u5F62\u7684\uFF0C\u6BC1\u5BB9\u7684\uFF0C\u5F62\u6001\u7578\u5F62\u7684\u80A2\u4F53\uFF0C\u624B\u6307\u878D\u5408\uFF0C\u9759\u6B62\u4E0D\u52A8\u7684\u753B\u9762\uFF0C\u6742\u4E71\u7684\u80CC\u666F\uFF0C\u4E09\u6761\u817F\uFF0C\u80CC\u666F\u4EBA\u5F88\u591A\uFF0C\u5012\u7740\u8D70";
/** LingBot's own negative, sent when the person leaves theirs empty (DEFAULT_NEGATIVE_PROMPT in
 *  Robbyant/lingbot-video pipeline_lingbot_video.py): the model reads JSON captions. */
declare const LINGBOT_DEFAULT_NEGATIVE = "{\"universal_negative\": {\"visual_quality\": [\"low quality\", \"worst quality\", \"blurry\", \"pixelated\", \"jpeg artifacts\", \"low resolution\", \"unstable color\", \"color flicker\", \"underexposed\", \"overexposed\", \"invisible subject\", \"subject hidden in darkness\"], \"artistic_style\": [\"painting\", \"illustration\", \"drawing\", \"cartoon\", \"3d render\", \"cgi\", \"sketch\", \"digital art\"], \"composition_and_content\": [\"text\", \"watermark\", \"signature\", \"logo\", \"subtitles\", \"pillarboxed\", \"side bars\", \"portrait image in landscape frame\"], \"temporal_and_motion_stability\": [\"flickering\", \"jittery\", \"motion blur\", \"temporal inconsistency\", \"warping\", \"morphing\", \"incoherent motion\", \"unnatural movement\", \"static object with sudden jump\", \"frame-to-frame inconsistency\"], \"material_and_structure\": [\"plastic-like glass\", \"unrealistic texture\", \"deformed bottle\", \"liquid freezing improperly\", \"distorted reflections\"]}}";
declare const VIDEO_VAE_FILENAME = "wan_2.1_vae.safetensors";
declare const VIDEO_WAN22_VAE_FILENAME = "wan2.2_vae.safetensors";
declare const VIDEO_ENCODER_FILENAME = "umt5-xxl-encoder-Q4_K_M.gguf";
/** Whether a video weight can start from an image (a photo, or Continue from the last frame):
 *  only Wan 2.2 TI2V. Screens disable start-image actions, saying why, when no installed model can. */
declare function videoTakesStartImage(weight: string): boolean;
/** Runtime inputs for each supported architecture. Shared by all hosts. */
interface VideoModelPack {
    weight: string;
    vae: string;
    encoder?: string;
    llm?: string;
    embeddings?: string;
    audioVae?: string;
}
type VideoArchitecture = "wan21" | "wan22" | "ltx23" | "ltx25" | "hunyuan15" | "lingbot";
declare function videoArchitecture(weight: string): VideoArchitecture | null;
declare function videoPackFiles(weight: string): VideoModelPack | null;
declare function videoTinyDecoder(weight: string): string | null;
declare function videoVaeFilename(weight: string): string | null;
declare function isSupportedVideoWeight(name: string): boolean;
declare function videoModelDefaults(weight?: string): Readonly<{
    width: 320;
    height: 192;
    frames: 17;
    fps: 8;
    steps: 20;
    guidance: 6;
}> | {
    frames: number;
    fps: number;
    steps: number;
    guidance: number;
    width: number;
    height: number;
};
declare function videoModelLimits(weight?: string): {
    widthMax: number;
    heightMax: number;
    sizeStep: number;
    frameStep: number;
    framesMax: number;
};
type ResolvedVideoRequest = Required<Omit<VideoGenerationRequestContract, VideoRequestInputs>>;
declare function resolveVideoRequest(input: VideoGenerationRequestContract, defaults?: Partial<VideoGenerationRequestContract>): ResolvedVideoRequest;
declare const VIDEO_SETTING_KEYS: readonly ["videoParams", "videoSeed", "videoNegative", "enhanceVideoPrompts"];
declare function acceptsVideoSetting(key: string, value: unknown): boolean;
/** Validate the complete architecture-specific pack before downloading or loading it. */
declare function videoPackError(files: readonly {
    name: string;
    role?: string;
}[]): string | null;

/**
 * Video generation behaviour shared by every host. Hosts own only their I/O: process or
 * native-module execution, files, HTTP transport, and persistence. The rules below are the
 * ones the Desktop runtime verified, so Desktop and Mobile make the same decisions.
 */
type VideoHostPlatform = "darwin" | "win32" | "linux" | "ios" | "android" | (string & {});
interface VideoEngineSettings {
    sampler: "euler";
    /** The model's sampling shift; 0 leaves the engine's own (LTX picks its scheduler's). */
    flowShift: number;
    /** Decode on the CPU where the GPU decoder is known to be slower or to fault. */
    vaeOnCpu: boolean;
}
/** Engine settings both runtimes agree on. Memory tiling stays with each native engine. */
declare function videoEngineSettings(pack: Pick<VideoModelPack, "weight" | "vae">, platform: VideoHostPlatform, 
/** The clip's height: Wan 2.1's shift follows its resolution. */
height?: number): VideoEngineSettings;
/**
 * Each model's published sampling shift. sd.cpp falls back to its own default when none is passed
 * (7 for Hunyuan, 5 for Wan), so every model with a published value sends it.
 */
declare function videoFlowShift(weight: string, height?: number): number;
/** stable-diffusion.cpp `sd-cli` arguments for one clip. */
declare function videoCliArgs(pack: VideoModelPack, request: ResolvedVideoRequest, output: string, platform: VideoHostPlatform, 
/** Start image (image-to-video / Continue) and reference images (VACE R2V). Host-local paths. */
conditioning?: {
    initImage?: string;
    refImages?: readonly string[];
    vaceStrength?: number;
}, 
/** The tiny decoder for this model (videoTinyDecoder), when it is on disk. Host-local path. */
tinyDecoder?: string): string[];
/**
 * The engine also reports tensor-loading and VAE-tile counters through the same progress
 * channel. Only a sampling step of this request advances generation progress.
 */
declare function isSamplingStep(lastStep: number, step: number, total: number, steps: number): boolean;
interface VideoEngineLogState {
    tail: string;
    lastStep: number;
    decoding: boolean;
    decodeMarker: string;
    framePublished: boolean;
}
declare const initialVideoEngineLog: () => VideoEngineLogState;
interface VideoEngineLogRead {
    state: VideoEngineLogState;
    /** Progress updates to publish, in order. */
    updates: VideoGenerationUpdateContract[];
    /** The first decoded frame's size, once; the host attaches its preview file. */
    frame?: {
        width: number;
        height: number;
    };
}
/** Read `sd-cli` output: sampling steps, decode sections and the first decoded frame. */
declare function readVideoEngineLog(previous: VideoEngineLogState, chunk: string, steps: number): VideoEngineLogRead;
/** Mark the first decoded frame as published once its preview file exists. */
declare function videoFramePublished(state: VideoEngineLogState): VideoEngineLogState;
/** Memory one local clip needs: its weights plus the latent and decoded frames. */
declare function estimateVideoMemoryMB(modelBytes: number, request: Pick<ResolvedVideoRequest, "width" | "height" | "frames">): number;
declare const VIDEO_STOPPED_MESSAGE = "Video generation stopped.";
declare function isVideoStopError(error: unknown): boolean;
declare const idleVideoJob: () => VideoGenerationJobContract;
declare function startedVideoJob(id: string, home: {
    conversationId?: string | null;
    projectId?: string | null;
}, now: number): VideoGenerationJobContract;
/** Apply an engine update to the running job it belongs to. Late updates are ignored. */
declare function updatedVideoJob(job: VideoGenerationJobContract, id: string, update: VideoGenerationUpdateContract): VideoGenerationJobContract;
declare function succeededVideoJob(job: VideoGenerationJobContract, outputPath: string, now: number): VideoGenerationJobContract;
/** A stopped job is cancelled, not failed: the UI shows no error for it. */
declare function endedVideoJob(job: VideoGenerationJobContract, error: unknown, now: number): VideoGenerationJobContract;
type VideoApiStatus = "queued" | "in_progress" | "completed" | "failed";
interface VideoApiError {
    code: string;
    message: string;
}
/** A finished Off Grid clip: the shared result without the host-local path. */
type VideoApiResult = Omit<VideoGenerationResultContract, "path"> & {
    provenance?: unknown;
    url?: string;
};
/** OpenAI's Video object, plus Off Grid's optional fields. */
interface VideoApiObject {
    id: string;
    object: "video";
    status: VideoApiStatus;
    /** 0–100. */
    progress: number;
    /** Unix seconds. */
    created_at: number;
    completed_at: number | null;
    expires_at: number | null;
    model: string;
    prompt: string;
    /** Whole seconds. */
    seconds: string;
    /** `WIDTHxHEIGHT`. */
    size: string;
    remixed_from_video_id: string | null;
    error: VideoApiError | null;
    stage?: VideoGenerationStage | null;
    /** The engine's own counter behind `progress`. */
    step_progress?: VideoGenerationProgressContract | null;
    /** A decoded frame is ready at `GET /v1/videos/{id}/content?variant=thumbnail`. */
    preview?: {
        width: number;
        height: number;
    } | null;
    /** Queued behind a film: when that film should be done (epoch ms). */
    waiting_until?: number | null;
    result?: VideoApiResult | null;
}
/** `POST /v1/videos`. OpenAI's fields, then Off Grid's. */
interface VideoApiCreateBody {
    model?: string;
    prompt: string;
    seconds?: string;
    size?: string;
    /** OpenAI's JSON reference image: an http(s) URL or a base64 data URL. */
    input_reference?: {
        image_url: string;
    };
    negative_prompt?: string;
    steps?: number;
    guidance?: number;
    seed?: number;
    fps?: number;
    /** Exact frame count; wins over `seconds`. */
    frames?: number;
    enhance_prompt?: boolean;
    /** `generated`: the start image is a frame Off Grid made, so it shows no real person. */
    init_image_source?: "photo" | "generated";
    /** The person's own yes to animating a photo. Never assumed. */
    consent?: boolean;
    ref_images?: string[];
    /** Makes a retried create the same job. */
    client_job_id?: string;
    format?: VideoFormat;
    use_remote?: boolean;
}
/** What a server publishes per model at `GET /v1/videos/models` (OpenRouter's fields). */
interface VideoModelInfo {
    id: string;
    supported_durations?: number[];
    supported_sizes?: string[];
    supported_resolutions?: string[];
    supported_aspect_ratios?: string[];
    supported_frame_images?: string[];
    seed?: boolean;
    /** OpenRouter: the model takes `generate_audio`. A model without it (HeyGen, Grok, Runway) refuses the field. */
    generate_audio?: boolean;
    /** Off Grid: the grid this model renders on. A request keeps its exact size and length inside it. */
    limits?: {
        width_max: number;
        height_max: number;
        size_step: number;
        frames_max: number;
        frame_step: number;
        fps: number;
    };
}
/** Which body a server reads: Off Grid's (OpenAI + extras), plain OpenAI, or OpenRouter's. */
type VideoApiDialect = "offgrid" | "openai" | "openrouter";
declare function videoApiDialect(endpoint: string, offGrid: boolean): VideoApiDialect;
/** Query for a job's content. OpenRouter numbers its outputs; OpenAI names a variant. */
declare function videoContentQuery(dialect: VideoApiDialect, variant?: "video" | "thumbnail"): string;
declare const videoApiSize: (width: number, height: number) => string;
declare const videoApiSeconds: (frames: number, fps: number) => string;
/** The published limits of one local video weight, in OpenRouter's terms plus Off Grid's grid. */
declare function videoModelInfo(weight: string): VideoModelInfo;
/**
 * The create body for one clip on one server, snapped to the limits it publishes
 * (`GET /v1/videos/models`). `effective` names the settings the server will use instead.
 */
declare function videoCreateRequest(input: {
    dialect: VideoApiDialect;
    model: string;
    request: ResolvedVideoRequest;
    /** This model's entry from the server's `/v1/videos/models`, when it publishes one. */
    info?: VideoModelInfo;
    /** A start image as a URL or base64 data URL. */
    startImage?: string;
    startImageSource?: "photo" | "generated";
    consent?: boolean;
    refImages?: readonly string[];
    clientJobId?: string;
}): {
    body: Record<string, unknown>;
    effective: Partial<ResolvedVideoRequest>;
};
/** A create body as the host reads it: the clip contract plus the images and job identity. */
interface VideoCreateInput {
    request: VideoGenerationRequestContract;
    /** A URL or data URL; the host fetches or decodes it. */
    startImage?: unknown;
    startImageSource?: unknown;
    refImages: unknown[];
    consent: boolean;
    clientJobId?: unknown;
    useRemote?: unknown;
}
/**
 * Read a `POST /v1/videos` body: JSON, or multipart text fields (strings). `seconds` becomes
 * the nearest valid frame count at the model's frame rate, capped at its longest clip; `size`
 * becomes width and height. `defaultModel` is the model the host would use when none is named.
 */
declare function readVideoCreateBody(body: Record<string, unknown>, defaultModel?: string): VideoCreateInput;
/** A host's job, as the Video object describes it. Times are epoch ms. */
interface VideoApiJob {
    id: string;
    status: "queued" | "running" | "completed" | "failed";
    createdAt: number;
    finishedAt?: number | null;
    model: string;
    request: Pick<ResolvedVideoRequest, "prompt" | "width" | "height" | "frames" | "fps">;
    stage?: VideoGenerationStage | null;
    progress?: VideoGenerationProgressContract | null;
    preview?: {
        width: number;
        height: number;
    } | null;
    waitingUntil?: number | null;
    result?: VideoApiResult | null;
    error?: {
        type: string;
        message: string;
    } | null;
}
/** 0–100 from the sampling steps; decode and encode hold at 99 until the file is written. */
declare function videoApiProgress(job: Pick<VideoApiJob, "status" | "stage" | "progress">): number;
declare function videoApiObject(job: VideoApiJob): VideoApiObject;
/** A job as any video server reports it, in one vocabulary. */
interface VideoJobState {
    /** `waiting`: queued or pending. `ended`: failed, cancelled or expired (see `endedBy`). */
    phase: "waiting" | "in_progress" | "completed" | "ended";
    endedBy: "failed" | "cancelled" | "expired" | null;
    stage: VideoGenerationStage | null;
    /** Off Grid's step counter, or OpenAI's percent as `{ step, total: 100 }`. */
    progress: VideoGenerationProgressContract | null;
    preview: {
        width: number;
        height: number;
    } | null;
    error: string | null;
    /** Off Grid's result record once the job completed. */
    result: Record<string, unknown> | null;
}
/** Normalise an OpenAI, OpenRouter or Off Grid video job. Unknown fields are ignored. */
declare function readVideoJob(value: unknown): VideoJobState;
/** Why a remote job ended. A cancelled job reads as stopped, never as a failure. */
declare function videoJobEndedError(state: VideoJobState): Error;
interface VideoJobPollOptions {
    /** Fetch the job's current Video object. Network errors throw. */
    poll: () => Promise<unknown>;
    onStatus?: (state: VideoJobState) => void | Promise<void>;
    sleep: (ms: number) => Promise<void>;
    now: () => number;
    isCancelled: () => boolean;
    intervalMs?: number;
    /** Give up on a job that has not finished in this long. */
    timeoutMs?: number;
    /** Consecutive transport failures tolerated before the job is reported lost. */
    maxNetworkFailures?: number;
}
/**
 * Poll a video job until it completes. A dropped connection is retried with backoff; only
 * repeated failures, the overall deadline or the job ending stop it.
 */
declare function pollVideoJob(options: VideoJobPollOptions): Promise<VideoJobState>;
/** A device class video support is decided for. Matches the sync protocol's device platforms. */
type VideoSupportPlatform = "macos" | "windows" | "linux" | "ios" | "android";
/**
 * - `supported`: a clip has completed on this platform with the shipped runtime.
 * - `experimental`: the runtime loads it, but no complete clip has been verified here.
 * - `unsupported`: never offered, downloaded, or sent to this platform.
 */
type VideoSupportLevel = "supported" | "experimental" | "unsupported";
/**
 * The single record of where each video architecture runs. Every host gates catalog listing,
 * local status and model transfer on this table, so a platform's support changes in one place.
 */
declare const VIDEO_PLATFORM_SUPPORT: Readonly<Record<VideoArchitecture, Readonly<Record<VideoSupportPlatform, VideoSupportLevel>>>>;
/** Map a host's runtime platform name (`process.platform`, `Platform.OS`) to its device class. */
declare function videoSupportPlatform(platform: VideoHostPlatform): VideoSupportPlatform | null;
/** Support for one video weight on one platform. Unknown weights and platforms are unsupported. */
declare function videoSupportLevel(weight: string, platform: VideoHostPlatform): VideoSupportLevel;
/** Whether a platform may list, download, run or receive this video weight. */
declare function isVideoWeightAvailableOn(weight: string, platform: VideoHostPlatform): boolean;

/** Whether the person is asking for a video to be made. Pattern only: no model call. */
declare function isVideoRequest(message: string): boolean;

/**
 * Visual styles a person can add to a picture or a clip. One list for every host: Desktop and Mobile
 * show the same names and add the same words. A host bundles each style's preview by its `id`.
 */
interface MediaStyle {
    /** Stable key: previews are named by it and a saved turn records it. */
    id: string;
    name: string;
    /** The words the style adds to the prompt. */
    words: string;
}
declare const IMAGE_STYLES: readonly MediaStyle[];
declare const VIDEO_STYLES: readonly MediaStyle[];
type MediaStyleKind = "image" | "video";
/** The style with this id for pictures or clips, if there is one. */
declare function mediaStyle(kind: MediaStyleKind, id: string | null | undefined): MediaStyle | undefined;
/** The prompt with the style's words after it; the prompt as it is with no style. */
declare function withMediaStyle(prompt: string, style: MediaStyle | undefined): string;

type ImageIntent = "image" | "text";
/**
 * Image or text by pattern, or null when the patterns cannot tell (a host may then ask a model).
 * Image patterns run first.
 */
declare function classifyImageIntent(message: string): ImageIntent | null;
/** Whether the person is asking for a picture to be made. Pattern only: no model call. */
declare function isImageRequest(message: string): boolean;

/**
 * stable-diffusion.cpp image generation rules shared by Desktop (`sd-cli`) and Mobile (the
 * native sd.cpp module). Desktop's runtime is the verified reference: the same model family
 * gets the same sampler, scheduler and companion files on every host. Hosts own only I/O.
 */
/** Z-Image family (the 3-model diffusion-transformer stack) by filename. */
declare function isZImageModel(base: string): boolean;
/** Qwen-Image 2.1 family (diffusion transformer + Qwen3-VL + its own VAE). */
declare function isQwenImage21Model(base: string): boolean;
/** The Qwen-Image 2.1 diffusion weight itself, never one of its companions. */
declare const QWEN_IMAGE_21_WEIGHT: RegExp;
/** Companion files a Qwen-Image 2.1 pack loads beside its weight. */
declare const QWEN_IMAGE_21_COMPANIONS: Readonly<{
    llm: RegExp;
    llmVision: RegExp;
    vae: RegExp;
}>;
/** FLUX.2 klein (4B/9B distilled): diffusion transformer + Qwen3 text encoder + FLUX.2 VAE. */
declare function isFlux2KleinModel(base: string): boolean;
/** FLUX 3 Image Klein: FLUX.3 diffusion transformer + Qwen3-VL 4B text encoder + FLUX.2 VAE. */
declare function isFlux3KleinModel(base: string): boolean;
/**
 * How the image runtime loads a model: one complete checkpoint, or a diffusion-transformer pack
 * (the weight plus the text encoder and VAE beside it). Decided from the weight's file name.
 */
type SDImageFamily = 'checkpoint' | 'qwen-image-2.1' | 'z-image' | 'flux2-klein' | 'flux3-klein';
/** A diffusion-transformer pack: the weight's file name and the companion files that load with it. */
interface SDImagePack {
    family: Exclude<SDImageFamily, 'checkpoint'>;
    weight: RegExp;
    llm: RegExp;
    vae: RegExp;
    /** Vision projector, loaded only to edit an image. */
    llmVision?: RegExp;
}
/** Every diffusion-transformer pack the image runtime loads, on Desktop and Mobile. */
declare const SD_IMAGE_PACKS: readonly SDImagePack[];
/** The diffusion-transformer pack a weight file belongs to, if any. */
declare function sdImagePackFor(weightName: string): SDImagePack | undefined;
/** The image family of a weight file: a known pack, else a complete checkpoint. */
declare function sdImageFamily(weightName: string): SDImageFamily;
/** Device classes image support is decided for (the video table uses the same names). */
type ImageSupportPlatform = 'macos' | 'windows' | 'linux' | 'ios' | 'android';
/**
 * - `supported`: an image has completed on this platform with the shipped runtime.
 * - `experimental`: the shipped runtime has the architecture, but no image is verified there yet.
 * - `unsupported`: the shipped runtime cannot load it; never offered there.
 */
type ImageSupportLevel = 'supported' | 'experimental' | 'unsupported';
/**
 * Where each image family runs. Desktop ships stable-diffusion.cpp master-1015 (engine-pins.json);
 * phones ship 3f8527a (OGAM scripts/video/revision, 2026-09-27). FLUX 3 Klein landed in
 * stable-diffusion.cpp 8cd731e (#2143, 2026-10-15), so phones need an engine update to load it.
 */
declare const IMAGE_PLATFORM_SUPPORT: Readonly<Record<SDImageFamily, Readonly<Record<ImageSupportPlatform, ImageSupportLevel>>>>;
/** Support for one image weight on one platform. Unknown platforms are unsupported. */
declare function imageSupportLevel(weightName: string, platform: string): ImageSupportLevel;
/** Whether a platform may list, download or run this image weight. */
declare function isImageWeightAvailableOn(weightName: string, platform: string): boolean;
/** A quantized checkpoint (q8_0 / Q4_K …) — LoRA can't be merged into these. */
declare function isQuantizedModel(base: string): boolean;
/** An image weight a host can offer: a diffusion-transformer pack's weight, or a complete SD
 * checkpoint candidate. Checkpoint candidates must still pass {@link isCompleteSDCheckpointHeader}. */
declare function isSDImageWeight(name: string): boolean;
interface ImageEngineSettings {
    sampler: string;
    /** Absent: the engine's own default for this model, as Desktop runs it. */
    scheduler?: string;
}
/** Sampler and scheduler for one model. Diffusion-transformer stacks keep the engine default. */
declare function imageEngineSettings(base: string): ImageEngineSettings;
/** Bytes of a checkpoint's header a host reads for {@link isCompleteSDCheckpointHeader}. */
declare const SD_CHECKPOINT_HEADER_BYTES: number;
/**
 * Read tensor names, never model data or metadata strings, to reject text models, adapters,
 * and UNet-only exports. A bounded or malformed header fails closed.
 */
declare function isCompleteSDCheckpointHeader(bytes: Uint8Array): boolean;
/** A general-purpose negative prompt that meaningfully lifts quality when the
 *  caller doesn't supply one. Kept conservative so it doesn't fight most prompts:
 *  no "text", which would push against a prompt that asks for a sign or a caption. */
declare const DEFAULT_IMAGE_NEGATIVE = "blurry, low quality, low resolution, jpeg artifacts, deformed, disfigured, bad anatomy, extra limbs, watermark, signature, grainy, oversaturated";
interface ZImageArgsInput {
    model: string;
    /** Resolved Qwen3-4B text-encoder path. */
    llm: string;
    /** Resolved FLUX VAE path. */
    vae: string;
    prompt: string;
    outPath: string;
    width?: number;
    height?: number;
    steps?: number;
    cfgScale?: number;
    seed: number;
    threads: string;
    previewArgs: string[];
}
/** Z-Image is a separate stack: diffusion transformer + Qwen3-4B text encoder
 *  (--llm) + FLUX VAE (--vae). --offload-to-cpu keeps unified memory light.
 *  Distilled turbo model to cfg 1.0, ~8 steps, euler, no negative prompt.
 *  Default 768 (not 1024): a diffusion transformer's cost scales ~with pixel
 *  count, so 768 squared is ~44% less compute/memory than 1024 squared. */
declare function buildZImageArgs(i: ZImageArgsInput): string[];
interface QwenImage21ArgsInput {
    model: string;
    llm: string;
    llmVision: string;
    vae: string;
    prompt: string;
    outPath: string;
    width?: number;
    height?: number;
    steps?: number;
    cfgScale?: number;
    seed: number;
    threads: string;
    previewArgs: string[];
    initImage?: string;
}
/** Qwen-Image 2.1 uses a standalone DiT, Qwen3-VL encoder, vision projector,
 * and its own VAE. Reference images use sd.cpp's `-r` edit path. */
declare function buildQwenImage21Args(i: QwenImage21ArgsInput): string[];
interface FluxKleinArgsInput {
    model: string;
    /** Resolved text encoder: Qwen3-4B (FLUX.2 klein) or Qwen3-VL 4B (FLUX 3 Klein). */
    llm: string;
    /** Resolved FLUX.2 VAE. */
    vae: string;
    prompt: string;
    outPath: string;
    width?: number;
    height?: number;
    steps?: number;
    cfgScale?: number;
    seed: number;
    threads: string;
    previewArgs: string[];
    /** Reference image: both klein models edit with sd.cpp's `-r`. */
    initImage?: string;
}
/**
 * FLUX.2 klein and FLUX 3 Image Klein: a distilled diffusion transformer, its Qwen text encoder
 * (--llm) and the FLUX.2 VAE. Steps and CFG are the stable-diffusion.cpp docs' (docs/flux2.md:
 * klein 4B, 4 steps, CFG 1.0; docs/flux3.md: Image Klein, 16 steps, CFG 1.0), euler, no negative
 * prompt. `--offload-to-cpu` keeps the encoder off the GPU while the transformer samples.
 */
declare function buildFluxKleinArgs(i: FluxKleinArgsInput): string[];
/**
 * Qwen-Image keeps `--offload-to-cpu` on every backend: without a VRAM reading per device, dropping
 * it on CUDA only fits data-centre cards (it was tuned on an L40S) and runs a consumer card out of
 * memory mid-image. `freeVramBytes`/`needBytes`, when both are known, allow the weights to stay on
 * the GPU.
 */
declare function qwenImageArgsForBackend(args: string[], backend: string, vram?: {
    freeVramBytes: number;
    needBytes: number;
}): string[];
interface StandardArgsInput {
    /** Model filename (basename) — drives the shared defaults. */
    base: string;
    /** Model-loading flags: ['-m', model] for a full checkpoint, or the
     *  --diffusion-model + --clip_l/--clip_g/--vae vector for a UNET-only quant.
     *  Resolved by the I/O shell (companion lookup). */
    modelFlags: string[];
    prompt: string;
    outPath: string;
    width?: number;
    height?: number;
    steps?: number;
    cfgScale?: number;
    seed: number;
    threads: string;
    previewArgs: string[];
    /** Resolved TAESD decoder path when fastVae is on and the file is installed;
     *  null otherwise. When present it makes VAE-tiling moot (preferred). */
    taesdPath?: string | null;
    negativePrompt?: string;
    /** Init image path for img2img (undefined for txt2img). */
    initImage?: string;
    strength?: number;
}
/** Standard sd-cli checkpoint. Per-model defaults come from standardImageModelDefaults. */
declare function buildStandardArgs(i: StandardArgsInput): string[];

type TranscriptionPlatform = 'macos' | 'windows' | 'linux' | 'ios' | 'android';
/**
 * - whisper: whisper.cpp on Desktop (engine-pins.json) and whisper.rn on phones.
 * - parakeet: the sherpa-onnx CLI Desktop ships (engine-pins.json `sherpa`). Phones ship no
 *   sherpa-onnx runtime.
 * - qwen3-asr: llama.cpp's `qwen3a` audio projector (llama.cpp b8769, PR #19441). Desktop runs it
 *   on its bundled llama-server; phones on llama.rn 0.13.0-rc.7, whose iOS and Android builds both
 *   carry the `qwen3a` graph and audio preprocessor.
 */
declare const TRANSCRIPTION_PLATFORM_SUPPORT: Readonly<Record<TranscriptionEngine, Readonly<Record<TranscriptionPlatform, boolean>>>>;
/** The engine a transcription catalog entry runs on. An entry without one is a Whisper model. */
declare function transcriptionEngineOf(entry: Pick<ModelEntry, 'engine'> | null | undefined): TranscriptionEngine;
/** Whether a platform may list, download or run models of this transcription engine. */
declare function isTranscriptionEngineAvailableOn(engine: TranscriptionEngine, platform: string): boolean;

declare const BACKEND_MODALITIES: readonly ["llm", "image", "video", "stt", "tts", "grounding", "decision", "embeddings"];
type BackendModality = (typeof BACKEND_MODALITIES)[number];
/** Where a modality runs, as people see it, after Fastest settings chose for this device. */
interface ModalityPlacement {
    modality: BackendModality;
    place: 'npu' | 'gpu' | 'cpu';
    /** The host's engine (llama.cpp, sd.cpp, ONNX Runtime, ...). */
    engine: string;
    /** Why this place, when it is not the fastest one on paper (a fault, a documented exception). */
    reason?: string;
}
type BackendPreference = 'auto' | 'cuda' | 'vulkan' | 'metal' | 'webgpu' | 'directml' | 'cpu';
type BackendPreferences = Record<BackendModality, BackendPreference>;
/** What an engine folder was built for. */
type NativeBackend = 'cuda' | 'vulkan' | 'metal' | 'cpu';
type OnnxDevice = 'cuda' | 'dml' | 'webgpu' | 'coreml' | 'cpu';
type BackendReasonCode = 'needs-pack' | 'driver-too-old' | 'no-device' | 'not-installed' | 'failed-this-session' | 'not-verified';
interface BackendReason {
    code: BackendReasonCode;
    have?: string;
    need?: string;
}
interface EngineCandidate {
    id: string;
    backend: NativeBackend;
    usable: boolean;
    reason?: BackendReason;
}
interface BackendFacts {
    platform: string;
    arch: string;
    engines: Partial<Record<BackendModality, EngineCandidate[]>>;
    nvidiaDriver: string | null;
    pack: {
        offered: boolean;
        installed: boolean;
    };
    onnxCuda: {
        usable: boolean;
        reason?: BackendReason;
    };
    demoted: Partial<Record<BackendModality, NativeBackend[]>>;
}
interface BackendStep {
    engine: string;
    backend: NativeBackend | OnnxDevice;
    cpuOnly: boolean;
    reason?: BackendReason;
}
interface BackendChoice {
    value: BackendPreference;
    available: boolean;
    reason?: BackendReason;
}
declare const NVIDIA_DRIVER_FLOORS: {
    cuda12: Record<'win32' | 'linux', string>;
    cuda13: Record<'win32' | 'linux', string>;
};
declare function compareDriverVersions(a: string, b: string): number;
declare function nvidiaDriverMeets(version: string | null, floor: string): boolean;
declare function backendChoicesFor(modality: BackendModality, facts: BackendFacts): BackendChoice[];
declare function backendLadder(modality: BackendModality, preference: BackendPreference, facts: BackendFacts): BackendStep[];
declare function backendReasonText(reason: BackendReason): string;
declare function normalizeBackendPreference(_modality: BackendModality, value: unknown): BackendPreference;

/** True when the model card says the model does not reason. An empty or missing card proves
 *  nothing, so it returns false and the chat template decides as before. */
declare function modelCardDeniesReasoning(card: string | null | undefined): boolean;
/** Where a Hugging Face repo's model card lives, at the revision the files came from. */
declare function modelCardUrl(repoId: string, revision?: string): string;

type BoostPromoDevice = "phone" | "computer";
/** Where the promo shows, for its analytics: the models list, a model settings surface, a step
 * of onboarding, or the feature row on Home. */
type BoostPromoSurface = "models" | "model_settings" | "onboarding" | "home" | "pro_tab" | "remote_servers";
declare const BOOST_PROMO: {
    readonly version: "2026-11-17";
    readonly url: "https://getoffgridai.co/boost";
    readonly action: "Claim my discount";
    readonly close: "Close";
};
interface BoostPromoCopy {
    title: string;
    /** The offer in a few words, for a slim row. */
    line: string;
    body: string;
    action: string;
    close: string;
    url: string;
}
/** Boost as a server in an app's remote servers: everything but the person's own key. Boost speaks
 * the OpenAI API, so it is added like any other server; only its key is the person's. */
declare const BOOST_SERVER: {
    readonly name: "Boost";
    readonly endpoint: "https://api.getoffgridai.co/v1";
};
/** The promo's words for a phone or a computer. A computer is never named by its OS. */
declare function boostPromoCopy(device: BoostPromoDevice): BoostPromoCopy;
/** Every word the promo shows, for the translation catalogs (the apps render the copy as data). */
declare const BOOST_PROMO_I18N_KEYS: string[];
/** The offer page, tagged with the app and the surface that sent the person (the site's UTM
 * format: utm_source names the app, utm_medium the place, utm_campaign stays in-app). */
declare function boostPromoLink(app: "mobile" | "desktop", surface: BoostPromoSurface): string;
/** Shown unless this version was closed. A new version shows it once more. */
declare function boostPromoVisible(closedVersion: string | null | undefined): boolean;

declare const GUIDE_FLOWS: GuideFlow[];
declare const GUIDE_NOT_SUPPORTED: GuideNotSupported[];

/** The model the vectors below come from. A question must be embedded with the same one. */
declare const GUIDE_KB_VECTOR_MODEL = "all-MiniLM-L6-v2";

/** Where a flow is done: one of the apps, or across devices. */
type GuideFlowSurface = "desktop" | "mobile" | "extension" | "cross";
/** A platform a flow is limited to, as the code gates it. */
type GuideFlowPlatform = "ios" | "android" | "mac" | "windows" | "linux" | "chrome" | "firefox";
interface GuideFlow {
    id: string;
    surface: GuideFlowSurface;
    /** What it does, as a short instruction: "Use the phone's GPU for faster answers". */
    task: string;
    /** Ways people ask for it: what a question is matched on, with the task. */
    ask: string[];
    /** The app's own labels in the order you tap them. "(…)" is an action, not a label; "<…>" is a
     * name the app fills in; "A / B" is a choice. */
    steps: string[];
    note?: string;
    /** What it gives the person, in one line. */
    explain?: string;
    /** The guide topic whose card shows with the answer. */
    topic: string;
    pro?: boolean;
    only?: GuideFlowPlatform[];
    /** Words to look for in the source instead of the steps, where a label is built in code. */
    check?: string[];
    /** Where the last control is: path in its repo, with a line. */
    source: string;
    /** What must be true for this flow to work, and the entry to show when it is not: "both on the
     * same Wi-Fi" → add the computer by address. A follow-up such as "what if we're not on the same
     * Wi-Fi?" goes to `otherwise`. */
    requires?: GuideFlowRequirement[];
    /** Entries a person usually wants after this one, offered as follow-ups under the answer. */
    next?: string[];
}
interface GuideFlowRequirement {
    /** The condition as the note says it: "both devices on the same Wi-Fi". */
    when: string;
    /** The flow or not-supported answer for when it is not true. */
    otherwise: string;
}
interface GuideNotSupported {
    id: string;
    surface: GuideFlowSurface;
    ask: string[];
    /** That it is not there, in one sentence. */
    answer: string;
    /** What to do instead: a real path. */
    instead: string;
    topic: string;
    only?: GuideFlowPlatform[];
    source: string;
}
/** One entry of the knowledge base: a flow, or something the app does not do. */
type GuideFlowEntry = {
    kind: "flow";
    item: GuideFlow;
} | {
    kind: "not-supported";
    item: GuideNotSupported;
};
type GuideFlowMatch = GuideFlowEntry & {
    score: number;
    coverage: number;
    /** How close the question is in meaning (cosine, 0 to 1) to the entry's nearest phrasing. Only
     * when the question came with its vector. */
    meaning?: number;
};
/** How a question is asked: on which platform, and, when the app could embed it with
 * GUIDE_KB_VECTOR_MODEL, its vector, so it is matched by meaning as well as by words. */
interface GuideAskOptions {
    platform?: GuideFlowPlatform;
    vector?: ArrayLike<number>;
    /** The flow the last answer showed (guideLastFlowId). A follow-up about one of its conditions
     * ("what if we're not on the same Wi-Fi?") is answered from its `requires`. */
    after?: string;
}
type GuideApp = "desktop" | "mobile";
/** The devices a flow or not-supported answer is done on. A cross-device flow names each one in its
 * switch steps, so "Pair two computers" is the computer's alone (17 Nov). */
declare function guideFlowDevices(entry: GuideFlowEntry): Set<Exclude<GuideFlowSurface, "cross">>;
/**
 * The flows and not-supported answers a question is about, best first. `coverage` is the share of
 * the question's words the entry matched: a question with words no entry has ("a lighthouse at
 * dusk") covers little and is left to the model.
 *
 * Only flows done on the app asking, or on a device the question names ("…on my computer?"), are
 * searched. A named device's flows rank up, and one that joins the two ranks first: from the phone,
 * "pair with my computer" is pairing the phone, not pairing two computers.
 */
declare function guideFindFlows(app: GuideApp, question: string, options?: GuideAskOptions & {
    max?: number;
}): GuideFlowMatch[];
/** A flow or not-supported answer as the guide shows it, with its topic's card when this app has it. */
declare function guideFlowText(app: GuideApp, match: GuideFlowEntry, topicIds?: Set<string>, platform?: GuideFlowPlatform): string;
type GuideFlowOutcome = {
    kind: "flow";
    match: GuideFlowMatch;
} | {
    kind: "pick";
    matches: GuideFlowMatch[];
} | {
    kind: "model";
};
/** What the guide does with a question: one flow's steps, a short list to pick from, or the model. */
declare function guideFlowOutcome(app: GuideApp, question: string, options?: GuideAskOptions): GuideFlowOutcome;
/**
 * The branch a follow-up asks for: the `otherwise` of the condition of `afterId` that the question
 * says is not met, by the condition's own words. Null when the question is not about one.
 */
declare function guideBranchFor(afterId: string, question: string, platform?: GuideFlowPlatform): GuideFlowEntry | null;
/** What to offer under a flow's answer: each condition's branch, then its follow-ups. */
declare function guideFollowUps(app: GuideApp, id: string, platform?: GuideFlowPlatform): Array<{
    id: string;
    label: string;
}>;
/** The flow the latest guide answer in these texts showed, newest last; for `after`. */
declare function guideLastFlowId(answers: string[]): string | undefined;
/**
 * The answer to a "how do I…" or "can it…" question, straight from checked flows: the app's own
 * labels in order, no model; or, when a few flows fit about as well, those to pick from as
 * [[pick:id|label]] lines. Null when no flow fits well enough; the model answers those.
 */
declare function guideFlowAnswer(app: GuideApp, question: string, topics: Array<{
    id: string;
}>, options?: GuideAskOptions): string | null;
/** The steps for a flow the person picked from a list, by its id. Null for an id no longer known. */
declare function guideFlowAnswerById(app: GuideApp, id: string, topics: Array<{
    id: string;
}>, platform?: GuideFlowPlatform): string | null;
/** Flows found for a question, as facts for the model: the exact path, Free or Pro. */
declare function guideFlowFacts(app: GuideApp, found: GuideFlowMatch[]): string;

/** The app showing the guide. */
type GuideSurface = "desktop" | "mobile";
/** Where a feature runs. */
type GuideWhere = "computer" | "phone" | "browser";
/** What a topic offers to someone who does not have it on this device: the page to get it. */
type GuideGet = "desktop" | "mobile" | "extension";
interface GuideTopicFacts {
    /** Stable id: the Ask box shows a topic by it, and each app keys its icon, picture and screen by it. */
    id: string;
    label: string;
    /** A shorter name where the app already says where it runs (on the phone, "Voice mode"). */
    labels?: Partial<Record<GuideSurface, string>>;
    tagline: string;
    description: string;
    highlights: string[];
    /** Words people use for it that its text may not: what the Ask box matches a question on. */
    keywords?: string[];
    where: GuideWhere;
    pro: boolean;
    /** The group this topic sits in on each app's guide. A surface missing here does not show it. */
    groups: Partial<Record<GuideSurface, string>>;
    /** The page to get it, when it lives outside the app showing it. */
    get?: GuideGet;
}
declare const GUIDE_LINKS: Record<GuideGet, string>;
/** The phone's groups, in page order. The desktop's own groups come from its Pro catalog, plus
 * `beyond` for the phone and the browser. */
declare const MOBILE_GUIDE_GROUPS: readonly [{
    readonly id: "create";
    readonly title: "Chat and create";
}, {
    readonly id: "write";
    readonly title: "Write and keep";
}, {
    readonly id: "connect";
    readonly title: "Your devices and tools";
}, {
    readonly id: "beyond";
    readonly title: "On your computer and browser";
}];
declare const DESKTOP_BEYOND_GROUP: {
    readonly id: "beyond";
    readonly title: "On your phone and browser";
};
/** Questions to start from, in each app's words. */
declare const GUIDE_STARTERS: Record<GuideSurface, string[]>;
/** A few topics worth a first look, shown under the Ask box before anything is asked. */
declare const GUIDE_FIRST_LOOK: Record<GuideSurface, string[]>;
/** Where a topic runs, said from the device showing it. */
declare function guideWhereLabel(surface: GuideSurface, where: GuideWhere): string;
declare const GUIDE_TOPICS: GuideTopicFacts[];
/** The topics one app's guide shows, each with the group it sits in and the name it goes by there. */
declare function guideTopicsFor(surface: GuideSurface): Array<GuideTopicFacts & {
    group: string;
}>;
type FactsForPrompt = Pick<GuideTopicFacts, "id" | "label" | "tagline" | "description" | "highlights" | "where" | "pro"> & {
    keywords?: string[];
};
type Turn = {
    role: "user" | "assistant";
    content: string;
};
/**
 * The topics a conversation is about, best first, at most `max`. The latest question leads; an
 * earlier one helps a follow-up like "and on my phone?", and topics the last answer showed stay in
 * play for "tell me more". None match: every topic, so nothing is lost.
 */
declare function guideRelevantTopics<T extends FactsForPrompt>(history: Turn[], topics: T[], max?: number): T[];
/** The grounding the local model answers from: the given topics, nothing else. */
declare function guideSystemPrompt(surface: GuideSurface, topics: FactsForPrompt[], options?: {
    pro?: boolean;
}): string;
/**
 * The grounding for this conversation: only the topics it is about, so a small model answers the
 * question asked instead of rewording the whole list. A question about Pro or price gets every
 * topic and the Pro summary, since it is about all of them.
 */
declare function guideGrounding(surface: GuideSurface, topics: FactsForPrompt[], history: Turn[], options?: GuideAskOptions): string;
/**
 * What Pro adds, said outright: a small model asked "what does Pro add?" cannot gather it from the
 * scattered facts and answers "it is all free" (phone, 2026-11-17). Built from the topics marked
 * Pro, plus a free topic's highlights marked "(Pro)", so it can never list something the page
 * does not show.
 */
declare function guideProSummary(surface: GuideSurface, topics: FactsForPrompt[]): string;
/**
 * The answer to a starter question, built from the topics this app shows, with [[show:id]] markers
 * like a model's answer. Null for any other question, or a starter whose topics this app lacks
 * (a feature not on this platform): the model answers those.
 */
declare function guideStarterAnswer(surface: GuideSurface, question: string, topics: Array<Pick<GuideTopicFacts, "id" | "label" | "description" | "highlights" | "where" | "pro">>): string | null;
/** A flow the person can pick: tapping it shows that flow's steps (guideFlowAnswerById). */
interface GuidePick {
    id: string;
    label: string;
}
type GuideAnswerPart<T> = {
    kind: "text";
    text: string;
} | {
    kind: "topic";
    topic: T;
} | {
    kind: "pick";
    pick: GuidePick;
} | {
    kind: "next";
    next: GuidePick;
};
/**
 * Splits an answer into text and the topics it asked to show. A model that forgets the markers
 * still gets pictures: the topics it names, at most three. A model is asked for three cards; a
 * starter's answer may show more (every Pro feature), so the cap is `max`.
 */
declare function guideAnswerParts<T extends {
    id: string;
    label: string;
}>(raw: string, topics: T[], max?: number): GuideAnswerPart<T>[];
type GuideAnswerBlock<T> = {
    kind: "text";
    text: string;
} | {
    kind: "topics";
    topics: T[];
} | {
    kind: "picks";
    picks: GuidePick[];
} | {
    kind: "nexts";
    nexts: GuidePick[];
};
/** An answer's parts with cards that follow one another put together: one card shows on its own
 * with its picture, several as a grid. */
declare function guideAnswerBlocks<T>(parts: GuideAnswerPart<T>[]): GuideAnswerBlock<T>[];
/** How far an answer goes while it types out: its text plus a beat for each set of cards. */
declare function guideAnswerLength<T>(blocks: GuideAnswerBlock<T>[]): number;
/** How long an answer of `length` takes to type out: quick to start reading, never a wait. */
declare function guideTypingMs(length: number): number;
/**
 * An answer typed out to `shown` characters, the same on every app: text cut mid-way, cards
 * appearing in turn once the text before them is done. A cut that leaves bold or code open closes
 * it, so a half-typed "**word" never shows its asterisks.
 */
declare function guideAnswerReveal<T>(blocks: GuideAnswerBlock<T>[], shown: number): GuideAnswerBlock<T>[];
/** A question left unanswered stays on screen but is not sent: two user turns in a row break
 * models that need user and assistant turns to alternate. Keeps the last `max` turns. */
declare function guideTurnsToSend<T extends {
    role: "user" | "assistant";
}>(history: T[], max?: number): T[];

/** The words of a flow that must appear in its app's code: each step's labels, with actions "(…)"
 * and names the app fills in "<…>" left out and choices "A / B" split; or its own `check` words
 * where a label is built in code. The build and each app's test look for these. */
declare function guideFlowLabels(flow: {
    steps?: string[];
    check?: string[];
}): string[];

/**
 * Web search, the same on every device: which providers answer a search, in what order, and how each
 * answer becomes results. The apps bring `fetch` and the stored key; this owns everything else.
 *
 * Built in (free, no key): DuckDuckGo Lite, then Bing's RSS feed, then Brave's results page. Bing's feed
 * often answers with pages unrelated to the query (Nov 2026: "best local llm for iphone" gave WhatsApp Web),
 * so its answer counts only when a result mentions a word of the query. Scripted requests to Brave's page
 * get HTTP 429 and a captcha, so it is asked last.
 * A person can also point search at their own SearXNG server or use their own Brave Search API or Tavily
 * key. A chosen provider is asked first; when it does not answer, the built-in search steps in, so a
 * wrong address or a spent key never leaves the model without the web.
 */
type WebSearchProviderId = 'builtin' | 'searxng' | 'brave' | 'tavily' | 'exa' | 'serper' | 'jina' | 'kagi' | 'perplexity' | 'serpapi' | 'searchapi' | 'youcom' | 'linkup' | 'mojeek' | 'serpstack' | 'ollama' | 'bocha';
interface WebSearchSettings {
    provider: WebSearchProviderId;
    /** The SearXNG server's address, for provider `searxng`. */
    searxngUrl?: string;
}
interface WebSearchResult {
    title: string;
    url: string;
    snippet: string;
}
type WebSearchFetch = (url: string, init?: RequestInit) => Promise<Pick<Response, 'status' | 'text'>>;
interface WebSearchEnv {
    fetch: WebSearchFetch;
    settings?: WebSearchSettings;
    /** The key for provider `brave` or `tavily`. */
    apiKey?: string | null;
    timeoutMs?: number;
    /** Told about each provider that did not answer, for the app's log. */
    onRefused?: (provider: string, reason: string) => void;
}
declare const DEFAULT_WEB_SEARCH_SETTINGS: WebSearchSettings;
/** What each choice is called and says, in the settings of every app. */
declare const WEB_SEARCH_PROVIDERS: readonly {
    id: WebSearchProviderId;
    label: string;
    detail: string;
    needs: 'nothing' | 'address' | 'key';
}[];
/** What a provider needs before it can search: nothing, a server address, or a key. */
declare function webSearchNeeds(provider: WebSearchProviderId): 'nothing' | 'address' | 'key';
declare const WEB_SEARCH_COPY: {
    readonly title: "Web search";
    readonly intro: "Where searches go when a model looks something up.";
    readonly fallback: "If it does not answer, the built-in search steps in.";
    readonly addressLabel: "Server address";
    readonly addressPlaceholder: "https://search.example.com";
    readonly keyLabel: "API key";
    readonly keyPlaceholder: "Paste your key";
    readonly keySaved: "Key saved on this device";
    readonly replaceKey: "Replace key";
    readonly removeKey: "Remove key";
    readonly test: "Test";
    readonly testing: "Testing…";
    readonly works: "Works";
    readonly failed: "Did not answer";
    readonly needsAddress: "Add the server address first.";
    readonly needsKey: "Add your key first.";
};
/** Why a provider did not answer, as the Test result shows it. */
declare const WEB_SEARCH_REASONS: {
    readonly refused: "the key or server refused the request";
    readonly tooMany: "too many searches, try again soon";
    readonly late: "no answer in time";
    readonly botCheck: "a bot check";
    readonly unrelated: "results unrelated to the search";
    readonly unreachable: "could not reach it";
};
/** Raised when no provider answered: the search failed, which is not the same as the web having nothing. */
declare class WebSearchUnavailableError extends Error {
    readonly reasons: string[];
    constructor(reasons: string[]);
}
declare function decodeEntities(text: string): string;
declare function parseBingRss(xml: string): WebSearchResult[];
declare function parseDuckDuckGoLite(html: string): WebSearchResult[];
declare function parseBravePage(html: string): WebSearchResult[];
declare function parseSearxng(body: string): WebSearchResult[];
declare function parseBraveApi(body: string): WebSearchResult[];
declare function parseTavily(body: string): WebSearchResult[];
/** A server address as typed: scheme added when missing, trailing slashes and a pasted /search dropped. */
declare function normalizeSearxngUrl(raw: string): string;
/** Parse a keyed API's JSON answer into results. Exported for tests with recorded answers. */
declare function parseKeyedApi(provider: WebSearchProviderId, body: string): WebSearchResult[];
/** Whether any result mentions a word of the query (words of three letters or more, any script). */
declare function mentionsQuery(query: string, results: readonly WebSearchResult[]): boolean;
/**
 * Search the web. The chosen provider first, then the built-in ones. Resolves with the first results; an
 * empty array when providers answered but found nothing; throws WebSearchUnavailableError when none answered.
 */
declare function searchWeb(query: string, env: WebSearchEnv): Promise<{
    results: WebSearchResult[];
    source: string;
}>;
/** Results as the model reads them: numbered, title linked, one snippet line. */
declare function formatWebSearchResults(query: string, results: readonly WebSearchResult[], limit?: number): string;
type WebSearchTestResult = {
    ok: true;
    results: number;
} | {
    ok: false;
    reason: string;
};
/** The settings Test button: asks only the chosen provider, never the built-in ones behind it. */
declare function testWebSearchProvider(env: WebSearchEnv): Promise<WebSearchTestResult>;
/** Where a provider's key is kept, the same name on every device. */
declare function webSearchKeyName(provider: WebSearchProviderId): string;
/** Text the apps show from this module, for their i18n catalogs. */
declare const WEB_SEARCH_I18N_KEYS: string[];

/** Text the apps show from this package's data, for their i18n catalogs. */
declare const I18N_KEYS: string[];

export { BACKEND_MODALITIES, BOOST_PROMO, BOOST_PROMO_I18N_KEYS, BOOST_SERVER, BUDGET_AUTO, type BackendBenchResult, type BackendChoice, type BackendFacts, type BackendModality, type BackendPreference, type BackendPreferences, type BackendReason, type BackendReasonCode, type BackendStep, type BoostPromoCopy, type BoostPromoDevice, type BoostPromoSurface, CATALOG, CONVERSATION_SUMMARY_MAX_CHARS, CONVERSATION_SUMMARY_MAX_TOKENS, CONVERSATION_SUMMARY_PREFIX, CREDIBILITY_LABELS, CREDIBILITY_OPTIONS, type CachedCatalog, type CapabilitySource, type CatalogCache, type CatalogFetch, type CatalogRefreshResult, type ChatFailureKind, type ChatFallbackInput, type ChatFallbackStep, type ChatMessage, type ChatOptions, type ChatRole, type ClipColourStats, type CollapsedModel, type ConversationCompactionTokenBudget, type ConversationTurn, type Credibility, type CredibilityFilter, DEFAULT_GATEWAY_MODE, DEFAULT_IMAGE_NEGATIVE, DEFAULT_MAX_TOOL_CALLS, DEFAULT_REPLY_TOKENS, DEFAULT_SHOT_SECONDS, DEFAULT_STORY_SHOTS, DEFAULT_THINKING_REPLY_TOKENS, DEFAULT_TOOL_REPLY_RESERVE_TOKENS, DEFAULT_VIDEO_SPEED_PROFILE, DEFAULT_WEB_SEARCH_SETTINGS, DESKTOP_BEYOND_GROUP, DESKTOP_CATALOG_URL, DESKTOP_FIT_BUDGET, type DesktopCatalogSections, type DevicePicks, DownloadBridge, DownloadProgress, EMBEDDING_BATCH_CHARS, EMBEDDING_BATCH_MAX, EMBEDDING_BATCH_WINDOW_MS, type EngineCandidate, type EvictionPlan, FIT_CEIL_FRAC, FIT_SOFT_FRAC, FLUX3_KLEIN_PEAK_GB, type FastestSettings, type FastestSettingsInput, type FetchLike, type FilterState, type FilterableModel, type FitBudget, type FitLevel, type FitTier, type FluxKleinArgsInput, GATEWAY_LOCAL_IDLE_TIMEOUT_MS, GATEWAY_MODES, GATEWAY_REMOTE_IDLE_TIMEOUT_MS, GPU_FIT_MARGIN_GB, GUIDE_FIRST_LOOK, GUIDE_FLOWS, GUIDE_KB_VECTOR_MODEL, GUIDE_LINKS, GUIDE_NOT_SUPPORTED, GUIDE_STARTERS, GUIDE_TOPICS, type GatewayLaunchOverride, type GatewayMode, type GatewayRuntime, type GatewayRuntimeInput, type GpuPlacement, type GuideAnswerBlock, type GuideAnswerPart, type GuideAskOptions, type GuideFlow, type GuideFlowMatch, type GuideFlowOutcome, type GuideFlowPlatform, type GuideFlowRequirement, type GuideFlowSurface, type GuideGet, type GuideNotSupported, type GuidePick, type GuideSurface, type GuideTopicFacts, type GuideWhere, type HFSearchResult, I18N_KEYS, IMAGE_PLATFORM_SUPPORT, IMAGE_PROMPT_TOKENS, IMAGE_STYLES, IPHONE_FIT_BUDGET, IPHONE_INFERENCE_THREADS, type ImageEngineSettings, type ImageIntent, type ImageSupportLevel, type ImageSupportPlatform, type IncomingModel, type InferenceProvider, KV_ELEMENT_BYTES, KV_GB_PER_1K_TOKENS, type KvElement, type KvShape, LEGACY_OFF_GRID_HF_ORG, LIGHT_MODEL_RAM_CEILING_GB, LIMITER_RETRY_AFTER_SECONDS, LINGBOT_DEFAULT_NEGATIVE, LLM_COMPUTE_BUFFER_MB, LMSTUDIO_AUTHORS, type LimiterAdmission, type LimiterSnapshot, type LlmSlotInput, type LlmSlotPlan, MAX_CHARACTER_PHOTOS, MAX_MAX_TOOL_CALLS, MAX_STORY_SHOTS, MAX_TOOL_RESULT_CHARS, MEDIA_WORKER_HEADROOM_MB, MEDIA_WORKER_IDLE_MS, MEDIA_WORKER_RAM_FLOOR_GB, METAL_WORKING_SET_SHARE, MIN_ELIDED_TOOL_RESULT_CHARS, MIN_MAX_TOOL_CALLS, MIN_TOKENS_PER_SLOT, MIN_TOOL_RESULT_CHARS, MOBILE_BACKEND_ROWS, MOBILE_CATALOG_URL, MOBILE_DEVICE_ROWS, MOBILE_GUIDE_GROUPS, MOBILE_MTP_DRAFT_TOKENS, MODEL_CAPABILITIES, MODEL_KINDS, MODEL_TYPE_OPTIONS, MTP_DRAFT_TOKENS, MTP_HEADS, type MediaStyle, type MediaStyleKind, type MergedCatalogChanges, type MobileBackend, type MobileBackendRow, type MobileCatalogSections, type MobileCoreMLCatalogRepo, type MobileDevice, type MobileDeviceClass, type MobileDeviceRow, type MobileFastestSettings, type MobileFastestSettingsInput, type MobileKvCache, type MobileLiteRTCatalogEntry, type MobileSpeedOverrides, type MobileTextCatalogModel, type MobileWhisperCatalogModel, type ModalityPlacement, type ModelCapability, type ModelDescription, ModelDownloader, ModelEntry, ModelFile, type ModelFileVariant, ModelKind, type ModelNameCatalogEntry, type ModelNameDownloadedEntry, type ModelNameLocalEntry, type ModelNameRemoteServer, type ModelNameSources, ModelRecommendationTier, ModelStore, type ModelThinking, type ModelThinkingMap, type ModelTypeFilter, type MtpHeadFile, type MtpHeadModelId, NEXT_MESSAGE_MAX_TOKENS, NVIDIA_DRIVER_FLOORS, type NativeBackend, type NextMessageSurface, OFFICIAL_MODEL_AUTHORS, OFF_GRID_HF_ORG, type OnnxDevice, PHONE_FIT_BUDGET, POOL_HEADROOM, type PickCandidate, type PickMode, type PickPool, type PromptBreakdown, type ProviderModel, ProviderRegistry, QUANTIZATION_INFO, QWEN_IMAGE_21_COMPANIONS, QWEN_IMAGE_21_WEIGHT, QWEN_IMAGE_PEAK_GB, type QuantInfo, type QwenImage21ArgsInput, REASONING_BUDGET_AUTO, REASONING_BUDGET_OPTIONS, RECOMMENDATION_TIERS, RECOMMENDED_VIDEO_FORMAT, REMOTE_CATALOG_SCHEMA_VERSION, REMOTE_TEAM_CONCURRENCY, REPACKED_FILE_TYPES, type RecommendableModel, type RemoteCatalogEnvelope, type RemoteCatalogSource, type RemoteServerConfig, type RemoteServerKind, type RepeatedToolCallDecision, type Resident, type ResidentType, type ResolvedVideoRequest, type SDImageFamily, type SDImagePack, SD_CHECKPOINT_HEADER_BYTES, SD_IMAGE_PACKS, SIDECAR_TYPES, SIZE_OPTIONS, SMALL_DEVICE_MAX_MB, SORT_OPTIONS, SPEECH_WORKER_MB, SPEED_DEVICE_ROWS, type SizeFilter, type SlotPlatform, type SortOption, type SpeedDeviceClass, type SpeedDeviceRow, type SpeedKvCache, type SpeedMachine, type SpeedModel, type SpeedOverrides, type SpeedSpeculativeMode, type StandardArgsInput, type StoryboardCharacter, type StoryboardDraft, TEAM_BATCH, TEAM_DRAIN_TIMEOUT_MS, TEAM_KEEP_AWAKE_GRACE_MS, TEAM_TARGET_TOKENS_PER_SLOT, THINKING_EFFORT_HINTS, TOOL_ARGUMENT_REPAIRS, TOOL_RESULTS_KEPT_VERBATIM, TOOL_RESULT_CHARS_PER_TOKEN, TOOL_RESULT_ELISION_RATIO, TRANSCRIPTION_PLATFORM_SUPPORT, type ThinkingControl, type ThinkingEffort, type ThinkingEffortLevel, type ThinkingSupport, type ToolArgumentProblem, type ToolArgumentsDecision, type ToolCallOutcome, type ToolCallRecord, type ToolLoopMessage, TranscriptionEngine, type TranscriptionPlatform, UNKNOWN_MEMORY_SLOT_CEILING, VERIFIED_QUANTIZERS, VIDEO_AI_LABEL, VIDEO_DEFAULTS, VIDEO_ENCODER_FILENAME, VIDEO_EXPORT_FPS, VIDEO_FORMATS, VIDEO_JOIN_FADE_SECONDS, VIDEO_PLATFORM_SUPPORT, VIDEO_RENDER_FPS, VIDEO_SETTING_KEYS, VIDEO_SHOT_SECONDS, VIDEO_STOPPED_MESSAGE, VIDEO_STORY_STEPS, VIDEO_STYLES, VIDEO_UPSCALER_MODEL, VIDEO_VAE_FILENAME, VIDEO_WAN22_VAE_FILENAME, type VideoApiCreateBody, type VideoApiDialect, type VideoApiError, type VideoApiJob, type VideoApiObject, type VideoApiResult, type VideoApiStatus, type VideoArchitecture, type VideoCharacter, type VideoCharacterPhoto, type VideoCreateInput, type VideoEngineLogRead, type VideoEngineLogState, type VideoEngineSettings, type VideoFormat, type VideoGenerationJobContract, type VideoGenerationOutputContract, type VideoGenerationPhase, type VideoGenerationProgressContract, type VideoGenerationRequestContract, type VideoGenerationResultContract, type VideoGenerationStage, type VideoGenerationUpdateContract, type VideoHostPlatform, type VideoJobPollOptions, type VideoJobState, type VideoModelInfo, type VideoModelPack, type VideoQuality, type VideoSafetyResult, type VideoShotSeconds, type VideoShotStart, type VideoShotStatus, type VideoSpeedProfile, type VideoStory, type VideoStoryFilm, type VideoStoryShot, type VideoStoryStatus, type VideoSupportLevel, type VideoSupportPlatform, WAN_DEFAULT_NEGATIVE, WEB_SEARCH_COPY, WEB_SEARCH_I18N_KEYS, WEB_SEARCH_PROVIDERS, WEB_SEARCH_REASONS, type WebSearchEnv, type WebSearchFetch, type WebSearchProviderId, type WebSearchResult, type WebSearchSettings, type WebSearchTestResult, WebSearchUnavailableError, type ZImageArgsInput, acceptsVideoSetting, admissionBudgetMB, androidInferenceThreads, applyFilters, applySort, asksForFilm, backendChoicesFor, backendLadder, backendReasonText, baseModelKey, bestFitScore, boostPromoCopy, boostPromoLink, boostPromoVisible, boundToolResult, buildFluxKleinArgs, buildQwenImage21Args, buildStandardArgs, buildZImageArgs, callsWithinToolBudget, canonicalModelId, catalogFitTier, charactersNamedIn, chatRequestTokens, checkToolArguments, checkVideoSafety, clampToCeiling, classifyImageIntent, classifyMobileDevice, cleanModelName, cleanSuggestion, collapseQuantizations, collapseSplitGgufParts, colourCorrectionFilter, compareDriverVersions, conversationSummaryRequest, conversationSummaryTurn, createProvider, decodeEntities, deriveKind, describeModel, desktopImagePicks, determineCredibility, diffMergedCatalog, dirtyHeadroomMB, elideStaleToolResults, embeddingBatchSize, endedVideoJob, estimateStorySeconds, estimateTextTokens, estimateVideoMemoryMB, exceedsDirtyCeiling, extractQuantization, fastestBenchedBackend, fastestKvCache, filterAndSort, finalResponseFromToolResults, fitLabel, fitLevel, fitTier, fitVideoSpeedProfile, fitsWithoutEviction, formatFileSize, formatWebSearchResults, freesIdleSpeechForGeneration, gatewayRuntimeTable, getModelFiles, getModelType, guideAnswerBlocks, guideAnswerLength, guideAnswerParts, guideAnswerReveal, guideBranchFor, guideFindFlows, guideFlowAnswer, guideFlowAnswerById, guideFlowDevices, guideFlowFacts, guideFlowLabels, guideFlowOutcome, guideFlowText, guideFollowUps, guideGrounding, guideLastFlowId, guideProSummary, guideRelevantTopics, guideStarterAnswer, guideSystemPrompt, guideTopicsFor, guideTurnsToSend, guideTypingMs, guideWhereLabel, hasActiveFilters, hasDirtyPressure, hasVisionProjector, huggingFaceRepoFor, idleVideoJob, imageEngineSettings, imageSupportLevel, initialFilterState, initialVideoEngineLog, isBudgetAuto, isCompanionFile, isCompleteSDCheckpointHeader, isConversationSummaryTurn, isDraftModelFile, isFlux2KleinModel, isFlux3KleinModel, isGatewayMode, isGrounderModel, isImageRequest, isImageWeightAvailableOn, isImatrixFile, isKnownMaker, isLoadableOnDevice, isMMProjFile, isMtpHeadFile, isOffGridHfRepo, isQuantizedModel, isQwenImage21Model, isRawModelName, isSDImageWeight, isSamplingStep, isSplitGgufPart, isSupportedVideoWeight, isTranscriptionEngineAvailableOn, isVideoFormat, isVideoRequest, isVideoStopError, isVideoWeightAvailableOn, isZImageModel, joinFilterGraph, kvBytesPerToken, limiterAdmission, limiterCanStart, limiterQueueDepth, liveBudgetMB, llmParallelFlags, llmSlotCount, llmSlotPlan, loadCachedCatalog, mayStartMediaWorker, mediaStyle, mediaWorkerCount, memoryWarningVictims, mentionsQuery, mergeCatalogEntries, mobileCatalogKey, mobileUseMmap, modelCapabilities, modelCardDeniesReasoning, modelCardUrl, modelDisplayName, modelFitsGpu, modelIdentityStem, modelSizeLabel, modelSupportsKind, modelThinkingOf, modelsByKind, mtpHeadForModel, mtpHeadForPrimaryFile, namesDraftOnly, namesMtp, namesUncensored, nearestShotSeconds, newerModelFor, nextChatFallbackStep, normalizeBackendPreference, normalizeConversationSummary, normalizeMaxToolCalls, normalizeSearxngUrl, nvidiaDriverMeets, ollamaProvider, openAICompatibleProvider, openRouterReasoningPayload, optionsWithinCeiling, parseBingRss, parseBraveApi, parseBravePage, parseCatalogEnvelope, parseDesktopCatalogSections, parseDesktopModelEntry, parseDuckDuckGoLite, parseGatewayLaunchOverride, parseKeyedApi, parseLenientJson, parseMobileCatalogSections, parseMoeParams, parseParamCount, parseSearxng, parseStoryboard, parseTavily, parseToolArguments, phoneFitBudget, phoneLoaderShare, pickForMode, pickModelsForDevice, planEviction, planFastestSettings, planMobileFastestSettings, pollVideoJob, prefersQ4_0, projectorsFor, promptBreakdown, quantFamilyId, quantOptions, qwenImageArgsForBackend, readVideoCreateBody, readVideoEngineLog, readVideoJob, readVideoStory, reasoningBudgetLabel, reasoningBudgetPayload, recommendForRam, recommendedImageModelId, reconcileBudgets, refreshRemoteCatalog, remainingToolCalls, remoteServerDisplayName, repeatedToolCallDecision, repeatedToolCallFinalAnswerInstruction, resolveHuggingFaceModel, resolveReasoningBudgetTokens, resolveToolName, resolveVideoRequest, sdImageFamily, sdImagePackFor, searchHuggingFace, searchWeb, selectEvictionVictim, shotFrames, shotStartTimes, slotCap, spillBatchSize, splitGgufModelName, splitGgufPartNames, startedVideoJob, stateCacheBudgetMb, storyCaptionsVtt, storyDurationSeconds, storyTitle, storyboardInstruction, succeededVideoJob, suggestionAfterThought, suggestionMessages, teamBatchFlags, teamKvTypes, templateStoryboard, testWebSearchProvider, thinkingBudgetPayload, thinkingEffortOf, thinkingEffortsFor, thinkingSupportOf, thoughtOf, toPickCandidate, toolArgumentsDecision, toolCallKey, toolFailureMessage, toolLimitFinalAnswerInstruction, toolParametersSchema, toolPromptChars, toolResultCharBudget, transcriptionEngineOf, trustRank, unknownToolMessage, updatedVideoJob, videoAiMetadataArgs, videoApiDialect, videoApiObject, videoApiProgress, videoApiSeconds, videoApiSize, videoArchitecture, videoC2paManifest, videoCliArgs, videoContentQuery, videoCreateRequest, videoEngineSettings, videoExportSize, videoFlowShift, videoFramePublished, videoJobEndedError, videoModelDefaults, videoModelInfo, videoModelLimits, videoPackError, videoPackFiles, videoRenderSize, videoSupportLevel, videoSupportPlatform, videoTakesStartImage, videoTinyDecoder, videoVaeFilename, webSearchKeyName, webSearchNeeds, withMediaStyle, withModelThinking };
