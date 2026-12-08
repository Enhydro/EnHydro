/** What differs about a turn a routine runs (God): the renderer may ask for it, and the model is
 *  told its actions may wait. */

export const ROUTINE_APPROVAL_PROMPT =
  "In this conversation, actions that send, create, change, delete or drive the browser or computer may wait for the user's approval. Only say something was done when its tool result says so."

/** The renderer may only ask for the stricter 'routine'; any other action source is dropped. */
export function rendererActionSource<T extends { actionSource?: unknown }>(
  opts: T
): Omit<T, 'actionSource'> & { actionSource?: 'routine' } {
  const { actionSource, ...rest } = opts
  return actionSource === 'routine' ? { ...rest, actionSource } : rest
}
