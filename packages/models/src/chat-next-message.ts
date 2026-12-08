// The suggested next message after a reply, for every chat surface (desktop, phone, browser).
// Pure: the request that asks a model for it, and the cleanup that decides whether its reply is
// usable. Each app runs the request on its own engine and shows the result its own way.

export type NextMessageSurface = "browser" | "desktop" | "mobile";

type SuggestionMessage = { role: "system" | "user"; content: string };

/** A suggestion longer than this is not one instruction. */
const MAX_SUGGESTION_CHARS = 90;

/** What each surface's assistant is asked to do next. */
const ASKING: Record<NextMessageSurface, string> = {
  browser: "a browser assistant to do on the page they are on",
  desktop: "their assistant to do next in this conversation",
  mobile: "their assistant to do next in this conversation",
};

/** The request: what was asked, how it was answered, and for the browser the page the user is on.
 *  Text only, no tools; ask for it with thinking off and a small reply cap. */
export function suggestionMessages(s: {
  readonly asked: string;
  readonly answer: string;
  readonly pageTitle?: string;
  readonly surface?: NextMessageSurface;
}): SuggestionMessage[] {
  const page = s.pageTitle ? `\nThe user is on: ${s.pageTitle.slice(0, 120)}` : "";
  return [
    {
      role: "system",
      content:
        `You suggest the next thing the user might ask ${ASKING[s.surface ?? "browser"]}. ` +
        "Reply with one short instruction in the imperative, under 12 words, with no quotes, no " +
        "preamble and no punctuation at the end. If nothing useful follows, reply with NONE.",
    },
    {
      role: "user",
      content: `The user asked: ${s.asked.slice(0, 400)}\nThe assistant answered: ${s.answer.slice(0, 600)}${page}\nWhat should they ask next?`,
    },
  ];
}

/** Strip closed <think>…</think> blocks, any trailing unclosed <think>…, and stray </think> tags. */
function stripThinkTags(raw: string): string {
  const openTag = "<think>";
  const closeTag = "</think>";
  const lower = raw.toLowerCase();
  let result = "";
  let cursor = 0;
  while (cursor < raw.length) {
    const open = lower.indexOf(openTag, cursor);
    if (open === -1) {
      result += raw.slice(cursor);
      break;
    }
    result += raw.slice(cursor, open);
    const close = lower.indexOf(closeTag, open + openTag.length);
    if (close === -1) {
      // Unclosed <think>: discard the rest of the reply.
      break;
    }
    cursor = close + closeTag.length;
  }
  return result.replace(/<\/think>/gi, "");
}

/** The model's reply as one usable instruction, or null when it is not one. */
export function cleanSuggestion(raw: string): string | null {
  const line =
    stripThinkTags(raw)
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l.length > 0) ?? "";
  const text = line
    .replace(/^(next( step)?|suggestion|try)\s*[:-]\s*/i, "")
    .replace(/^["'`*\-\s]+|["'`*\s]+$/g, "")
    .replace(/[.!]+$/, "")
    .trim();
  if (text.length < 3 || text.length > MAX_SUGGESTION_CHARS || /^none\b/i.test(text)) {
    return null;
  }
  return text;
}

/** The reasoning in a reply, closed or cut off; '' when the model went straight to its answer. */
export function thoughtOf(raw: string): string {
  return /<think>([\s\S]*?)(?:<\/think>|$)/i.exec(raw)?.[1]?.trim() ?? "";
}

/** The request again, with the model's own reasoning closed off as the start of its reply. Some
 *  models (LFM3 1.7B) reason even with thinking off; given their thought as finished, they answer
 *  next instead of reasoning again. Runs where the server continues a last assistant message. */
export function suggestionAfterThought(
  messages: readonly SuggestionMessage[],
  thought: string,
): { role: "system" | "user" | "assistant"; content: string }[] {
  return [...messages, { role: "assistant", content: `<think>${thought}</think>\n\n` }];
}

/** The reply cap for the request. A model that answers straight away stops after one short line;
 *  a remote model that reasons even with thinking off (a server with no switch we can send) spends
 *  its reasoning inside this cap first, and at 40 it ran out before the line, so no suggestion
 *  ever showed. */
export const NEXT_MESSAGE_MAX_TOKENS = 512;
