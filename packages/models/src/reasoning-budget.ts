// Reasoning (thinking) budget - the ONE cross-platform contract for capping how many
// tokens a reasoning model spends thinking before it answers. Both hosts (OGAD via
// llama-server, OGAM via llama.rn) run llama.cpp, which accepts a per-request
// `reasoning_budget_tokens`: at the budget the engine closes the thinking block and
// the answer still streams. No model reload is needed.
//
// The apps are dumb layers over this module: the sentinel, the wire rule, the
// user-facing option list, and the option labels are all defined here ONCE. A host
// contributes only its storage (where the setting persists) and its rendering.
// Pure constants + functions, zero imports, zero IO.

/** Setting value meaning "no budget": when thinking is on, the model reasons for as
 *  long as it wants. Stored as 0 (a literal 0-token thinking cap is expressed by
 *  turning thinking off, not by a budget). */
export const REASONING_BUDGET_AUTO = 0;

/** The budgets the Settings UI offers, in tokens. Auto is prepended by the UI via
 *  REASONING_BUDGET_AUTO. */
export const REASONING_BUDGET_OPTIONS = [512, 1024, 2048, 4096, 8192] as const;

/** THE rule: the budget to send, or undefined for "send nothing". A budget applies
 *  only when thinking is ON (a budget on suppressed thinking is meaningless) and a
 *  positive budget is set; auto (<= 0) leaves the engine's unrestricted default (-1). */
export function resolveReasoningBudgetTokens(
  thinking: boolean,
  setting: number,
): number | undefined {
  return thinking && setting > 0 ? setting : undefined;
}

/** llama-server wire fragment (OGAD): the engine calls the field `reasoning_budget_tokens`. */
export function reasoningBudgetPayload(
  thinking: boolean,
  setting: number,
): { reasoning_budget_tokens?: number } {
  const tokens = resolveReasoningBudgetTokens(thinking, setting);
  return tokens === undefined ? {} : { reasoning_budget_tokens: tokens };
}

/** llama.rn wire fragment (OGAM): same engine rule, but the RN binding names the
 *  completion param `thinking_budget_tokens`. The wire key is the ONLY difference
 *  between the hosts; the decision above is shared. */
export function thinkingBudgetPayload(
  thinking: boolean,
  setting: number,
): { thinking_budget_tokens?: number } {
  const tokens = resolveReasoningBudgetTokens(thinking, setting);
  return tokens === undefined ? {} : { thinking_budget_tokens: tokens };
}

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
export function openRouterReasoningPayload(
  thinking: boolean,
  setting: number,
): { reasoning?: { max_tokens: number } | { effort: "medium" } } {
  if (!thinking) return {};
  const tokens = resolveReasoningBudgetTokens(thinking, setting);
  return tokens === undefined
    ? { reasoning: { effort: "medium" } }
    : { reasoning: { max_tokens: tokens } };
}

/** Label for one budget value, shared so both apps render identical options
 *  ("Auto (unrestricted)", "512 tokens", "2K tokens"). */
export function reasoningBudgetLabel(value: number): string {
  if (value <= REASONING_BUDGET_AUTO) return "Auto (unrestricted)";
  return `${value >= 1024 ? `${value / 1024}K` : value} tokens`;
}

/** How the active model takes thinking, read from what the host detected (its chat template, or a
 *  remote server's metadata), never from its name:
 *  - none: no thinking control at all
 *  - switch: on or off only (a template switch with no token cap)
 *  - effort: named levels (low / medium / high), as Ollama takes them
 *  - budget: on/off plus a token cap, as llama.cpp and OpenRouter take them
 *  `mandatory`: the provider refuses to turn reasoning off. */
export type ThinkingSupport = {
  kind: "none" | "switch" | "effort" | "budget";
  mandatory?: boolean;
};

/** The controls a host detects. Local llama-server reports its template dialect; a remote server
 *  reports its provider's control and whether it caps thinking by tokens. */
export type ThinkingControl =
  | "none"
  | "enable-thinking"
  | "reasoning-strength"
  | "openrouter"
  | "ollama"
  | "lmstudio";

export function thinkingSupportOf(
  control: ThinkingControl,
  facts: { tokenBudget: boolean; mandatory?: boolean; reasoningEffort?: boolean },
): ThinkingSupport {
  const mandatory = facts.mandatory === true ? { mandatory: true } : {};
  // A llama.cpp template with no enable_thinking can still read the standard reasoning_effort
  // (llama.cpp reports it): that turns thinking off, and the token budget caps it.
  if (control === "none")
    return facts.reasoningEffort && facts.tokenBudget ? { kind: "budget", ...mandatory } : { kind: "none" };
  if (control === "openrouter") return { kind: "budget", ...mandatory };
  if (control === "ollama") return { kind: "effort", ...mandatory };
  if (control === "enable-thinking" && facts.tokenBudget) return { kind: "budget", ...mandatory };
  return { kind: "switch", ...mandatory };
}

/** Thinking effort: the thinking switch and the budget said in plain words, for a person who wants
 *  "think less" without counting tokens. Not a setting of its own: each level is one (thinking,
 *  budget) pair, and the level is read back from those two, so every picker agrees. Light, Standard
 *  and Deep are also exactly the low / medium / high an effort-level model is sent. */
export type ThinkingEffort = "off" | "on" | "light" | "standard" | "deep" | "unlimited";

export type ThinkingEffortLevel = {
  effort: ThinkingEffort;
  label: string;
  thinking: boolean;
  /** The budget the level stores; null keeps whatever budget is stored. */
  budget: number | null;
};

const OFF: ThinkingEffortLevel = { effort: "off", label: "Off", thinking: false, budget: null };
const ON: ThinkingEffortLevel = { effort: "on", label: "On", thinking: true, budget: null };
const LIGHT: ThinkingEffortLevel = { effort: "light", label: "Light", thinking: true, budget: 1024 };
const STANDARD: ThinkingEffortLevel = {
  effort: "standard",
  label: "Standard",
  thinking: true,
  budget: 4096,
};
const DEEP: ThinkingEffortLevel = { effort: "deep", label: "Deep", thinking: true, budget: 8192 };
const UNLIMITED: ThinkingEffortLevel = {
  effort: "unlimited",
  label: "Unlimited",
  thinking: true,
  budget: REASONING_BUDGET_AUTO,
};

/** What each level does, said after the model's name ("Qwen3.8 thinks briefly, then answers.").
 *  One wording for every app's thinking picker. */
export const THINKING_EFFORT_HINTS: Readonly<Record<ThinkingEffort, string>> = {
  off: "answers straight away, with no thinking first.",
  on: "thinks before answering, for as long as it chooses.",
  light: "thinks briefly, then answers.",
  standard: "thinks through most questions before answering.",
  deep: "thinks at length on hard questions.",
  unlimited: "thinks for as long as it wants. It can use the whole reply thinking.",
};

/** The levels this model takes. `allowedBudgets` is the budget picker's own list (Auto plus the
 *  budgets under the reply's ceiling), so both pickers apply one rule. */
export function thinkingEffortsFor(
  support: ThinkingSupport,
  allowedBudgets: readonly number[],
): readonly ThinkingEffortLevel[] {
  const levels =
    support.kind === "none"
      ? []
      : support.kind === "switch"
        ? [OFF, ON]
        : support.kind === "effort"
          ? [OFF, LIGHT, STANDARD, DEEP]
          : [OFF, LIGHT, STANDARD, DEEP, UNLIMITED].filter(
              (level) => level.budget === null || allowedBudgets.includes(level.budget),
            );
  return support.mandatory ? levels.filter((level) => level.thinking) : levels;
}

/** The level the two settings describe among `levels`, or null for a budget no level names (set in
 *  the token picker). With thinking off the stored budget is kept for next time. */
export function thinkingEffortOf(
  levels: readonly ThinkingEffortLevel[],
  thinking: boolean,
  budget: number,
): ThinkingEffort | null {
  if (!thinking) return levels.some((level) => level.effort === "off") ? "off" : null;
  const normalized = budget > 0 ? budget : REASONING_BUDGET_AUTO;
  return (
    levels.find(
      (level) => level.thinking && (level.budget === null || level.budget === normalized),
    )?.effort ?? null
  );
}

/** One model's own thinking choice: the switch and the budget. A field left out falls back. */
export type ModelThinking = { thinking?: boolean; budget?: number };
export type ModelThinkingMap = Readonly<Record<string, ModelThinking>>;

/** The live thinking values for the model `key`: its own choice where it made one, else the
 *  fallback (the values from before choices were kept per model). With no active model, the
 *  fallback. Another model's choice never applies. */
export function modelThinkingOf(
  map: ModelThinkingMap,
  key: string | null,
  fallback: { thinking?: boolean; budget: number },
): { thinking?: boolean; budget: number } {
  const own = key ? map[key] : undefined;
  return {
    ...fallback,
    ...(own?.thinking === undefined ? {} : { thinking: own.thinking }),
    ...(own?.budget === undefined ? {} : { budget: own.budget }),
  };
}

/** Record a thinking choice for the model `key` only. With no active model there is nothing to
 *  record it against, so the map is unchanged. */
export function withModelThinking(
  map: ModelThinkingMap,
  key: string | null,
  patch: ModelThinking,
): ModelThinkingMap {
  if (!key) return map;
  return { ...map, [key]: { ...map[key], ...patch } };
}
