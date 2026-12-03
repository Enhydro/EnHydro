// What a model's own documentation says it can do.
//
// The chat template is not always enough. LFM3-Omni-2B ships a template with an `enable_thinking`
// switch, yet its model card says "This is a non-reasoning model. `enable_thinking=True` is not
// supported": every answer opens with an empty <think></think>. Reading the template alone shows a
// Thinking toggle that does nothing. The model card is where the maker says so, so the hosts read
// it (from the model's Hugging Face repo) and this rule decides.

/** Statements a maker uses to say the model does not reason. Each is a plain claim about the model,
 *  never a usage hint like `--reasoning off`, which reasoning models document too. */
const DENIES_REASONING: readonly RegExp[] = [
  /\bnon[- ]?reasoning model\b/i,
  /\benable_thinking\s*=\s*true`?\s+is not supported\b/i,
  /\b(?:this|the) model does not (?:support )?(?:reason|think)/i,
  /\bdoes not support (?:thinking|reasoning)\b/i
]

/** True when the model card says the model does not reason. An empty or missing card proves
 *  nothing, so it returns false and the chat template decides as before. */
export function modelCardDeniesReasoning(card: string | null | undefined): boolean {
  if (!card) return false
  return DENIES_REASONING.some((pattern) => pattern.test(card))
}

/** Where a Hugging Face repo's model card lives, at the revision the files came from. */
export function modelCardUrl(repoId: string, revision = 'main'): string {
  return `https://huggingface.co/${repoId}/raw/${encodeURIComponent(revision)}/README.md`
}
