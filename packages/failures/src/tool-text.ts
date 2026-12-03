/**
 * Notes written for the model, read by a person.
 *
 * Web Use and Computer Use answer the model with launch notes ("Task reference: t-1. Web Use started.
 * Live progress and the final result will appear in this chat. Do not call web_use again for this
 * goal."). Those notes are saved as the tool result and, for a task started from chat, as the reply
 * itself, so they reach every device that shows the chat. A person needs only the outcome; the task
 * row links to the task by its reference.
 */

const TASK_REFERENCE = /(?:^|\s)Task reference:\s*([A-Za-z0-9_-]+)\.?/i;
const TASK_REFERENCES = /(?:^|\s)Task reference:\s*[A-Za-z0-9_-]+\.?/gi;

/** Sentences addressed to the model, never to the user. */
const MODEL_ONLY: readonly RegExp[] = [
  /\s*Do not call [\w-]+ again\b[^.]*\.?/gi,
  /\s*Tell the user\b[^.]*\.?/gi,
  /\s*Live progress and the final result (?:will )?appear in (?:this|the) chat\.?/gi,
  /\s*No duplicate was started\.?/gi,
];

const NOTICES: ReadonlyArray<readonly [RegExp, string]> = [
  [/Waiting for the user's approval in (?:Action Approval|Actions > Approvals)\b/i, "Waiting for your approval in Actions > Approvals, or on your phone."],
  [/^(?:Web|Computer) Use started\.?$/i, "Task started."],
  [/^A matching task is already in flight\.?$/i, "This task is already running."],
];

/** The task a tool result or launch note points at, if any. */
export function taskReferenceFromResult(text: string | undefined): string | undefined {
  return text?.match(TASK_REFERENCE)?.[1];
}

/** A tool result or a saved launch note as a person reads it. Plain text that is not a note is unchanged. */
export function visibleToolText(text: string | undefined): string {
  const original = text ?? "";
  let visible = original.replace(TASK_REFERENCES, "");
  for (const pattern of MODEL_ONLY) visible = visible.replace(pattern, "");
  const notice = NOTICES.find(([pattern]) => pattern.test(visible.trim()))?.[1];
  if (notice) return notice;
  // Untouched text keeps its own layout (indented lists, trailing lines) exactly.
  return visible === original ? original : visible.trim();
}
