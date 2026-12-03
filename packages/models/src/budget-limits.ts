// The nested generation budgets - the ONE cross-platform rule for how the three limits relate.
//
//   thinking budget  ⊆  max output  ⊆  context window
//
// Reasoning happens inside the response, and the response happens inside the context window. A
// thinking cap above the output cap, or an output cap above the window, is not a preference the
// user can hold - it is a setting the engine silently overrules.
//
// This is not theoretical. A real Web Use run had an unrestricted thinking budget inside a fixed
// output cap: on the one screenshot that mattered the model spent the whole budget reasoning,
// never emitted its action, and the run failed with "model returned no response".
//
// Both apps own all three settings (OGAD renders option pickers, OGAM renders sliders), so the
// RULE lives here and the RENDERING does not: the discrete ladders OGAD offers are its own
// business, and a slider host has no use for them.
//
// Pure functions, one sibling import, zero IO.

import { REASONING_BUDGET_AUTO } from "./reasoning-budget";

/** "No cap of mine." Max-output and thinking-budget both store 0 for auto, so one predicate
 *  covers both rather than each caller knowing which sentinel it holds. */
export const BUDGET_AUTO = REASONING_BUDGET_AUTO;

/** Is this stored value "auto"? Auto can never exceed a ceiling, so it is always allowed. */
export function isBudgetAuto(value: number): boolean {
  return value <= BUDGET_AUTO;
}

/**
 * Hold a budget at or below its ceiling.
 *
 * THE rule, in one place. Auto passes through untouched; a ceiling of 0 or less means "unknown"
 * and constrains nothing. Numeric, so a slider host and a picker host share it — a picker may then
 * snap the result onto whichever values it happens to offer, which is its own concern.
 */
export function clampToCeiling(value: number, ceiling: number): number {
  if (isBudgetAuto(value)) return BUDGET_AUTO;
  if (ceiling <= 0) return value;
  return Math.min(value, ceiling);
}

/** The offered values that fit inside `ceiling` — the same rule applied to a host's option list.
 *  A ceiling of 0 or less filters nothing. */
export function optionsWithinCeiling(
  options: readonly number[],
  ceiling: number,
): number[] {
  if (ceiling <= 0) return [...options];
  return options.filter((option) => option <= ceiling);
}

/**
 * Reconcile all three at once, outer to inner.
 *
 * One function so neither app re-derives the cascade: a host changes whichever value the user
 * touched and hands the trio here, instead of every screen remembering that output follows context
 * and thinking follows output.
 */
export function reconcileBudgets(input: {
  contextWindow: number;
  maxOutput: number;
  thinkingBudget: number;
}): { contextWindow: number; maxOutput: number; thinkingBudget: number } {
  const { contextWindow } = input;
  const maxOutput = clampToCeiling(input.maxOutput, contextWindow);
  // Thinking is bounded by the EFFECTIVE response length: an auto output cap is itself bounded by
  // the window, so thinking inherits the window rather than being left unbounded.
  const thinkingCeiling = isBudgetAuto(maxOutput) ? contextWindow : maxOutput;
  return {
    contextWindow,
    maxOutput,
    thinkingBudget: clampToCeiling(input.thinkingBudget, thinkingCeiling),
  };
}
