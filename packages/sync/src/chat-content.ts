/**
 * Portable rules for turning raw model output into chat content.
 *
 * Rendering stays platform-owned: React Native draws native Text and Electron draws HTML. The
 * grammar does not. Both hosts must agree about reasoning, tool protocol, visible answers and the
 * small Markdown repair applied before their renderer sees the text.
 */

export interface ParsedChatThinkingContent {
  thinking: string | null;
  response: string;
  isThinkingComplete: boolean;
  thinkingLabel?: string;
}

export interface ParsedChatModelOutput {
  reasoning: string | null;
  answer: string;
  isReasoningComplete: boolean;
  reasoningLabel?: string;
}

export interface ReasoningDelimiter {
  open: string;
  close: string;
}

/** Admit only external link schemes that chat messages may open. */
export function safeChatExternalUrl(value: string | null | undefined): string | null {
  const candidate = value?.trim();
  if (!candidate) return null;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" || url.protocol === "http:" || url.protocol === "mailto:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export const TOOL_CALL_OPENERS = [
  "<|tool_call>",
  "<tool_call:",
  "<tool_call>",
] as const;
export const TOOL_CALL_CLOSERS = ["<tool_call|>", "</tool_call>"] as const;
export const XML_TOOL_CALL_FUNCTION_MARKER = String.raw`<function=(\w+)>`;
export const XML_TOOL_CALL_PARAMETER_MARKER = String.raw`<parameter=(\w+)>`;

export const REASONING_DELIMITERS: readonly ReasoningDelimiter[] = [
  {
    open: "<|channel|>analysis<|message|>",
    close: "<|channel|>final<|message|>",
  },
  { open: "<|channel>thought", close: "<channel|>" },
  // K2 Horizon (MBZUAI IFM) spells the think tags with its own prefix.
  { open: "<ifm|think>", close: "</ifm|think>" },
  { open: "<think>", close: "</think>" },
];

/** A think tag in either spelling: `<think>` or K2 Horizon's `<ifm|think>`. */
const THINK_OPEN = String.raw`<(?:ifm\|)?think>`;
const THINK_CLOSE = String.raw`<\/(?:ifm\|)?think>`;
const THINK_TAG = String.raw`<\/?(?:ifm\|)?think>`;

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
const closers = TOOL_CALL_CLOSERS.map(escapeRegExp).join("|");
const toolCallBlocks = TOOL_CALL_OPENERS.map(
  (open) =>
    new RegExp(
      String.raw`${escapeRegExp(open)}[\s\S]*?(?:${closers})\s*`,
      "gi",
    ),
);
const unclosedToolCalls = TOOL_CALL_OPENERS.map(
  (open) => new RegExp(String.raw`${escapeRegExp(open)}[\s\S]*$`, "i"),
);
const xmlFunctionBlock = new RegExp(
  String.raw`${XML_TOOL_CALL_FUNCTION_MARKER}[\s\S]*?<\/function>\s*`,
  "gi",
);
const unclosedXmlFunction = new RegExp(
  String.raw`${XML_TOOL_CALL_FUNCTION_MARKER}[\s\S]*$`,
  "i",
);

const controlTokens: readonly RegExp[] = [
  /<\|im_start\|>\s*(?:system|assistant|user|tool)?\s*\n?/gi,
  /<\|im_end\|>\s*\n?/gi,
  /<\|end\|>/gi,
  /<\|eot_id\|>/gi,
  /<\/s>/gi,
  ...toolCallBlocks,
  xmlFunctionBlock,
  /<\|">/g,
];

/** Length of the longest suffix that can still become `tag` when the next chunk arrives. */
export function partialTagSuffix(text: string, tag: string): number {
  for (
    let length = Math.min(tag.length - 1, text.length);
    length > 0;
    length -= 1
  ) {
    if (text.endsWith(tag.slice(0, length))) return length;
  }
  return 0;
}

/** Longest partial suffix for any protocol tag. Used by native streaming adapters. */
export function maxPartialTagSuffix(
  text: string,
  tags: readonly string[],
): number {
  return tags.reduce(
    (maximum, tag) => Math.max(maximum, partialTagSuffix(text, tag)),
    0,
  );
}

function stripToolProtocol(content: string): string {
  let result = controlTokens.reduce(
    (current, pattern) => current.replace(pattern, ""),
    content,
  );
  result = result.replace(
    /<\/?(?:[\w:-]*(?:tool_call|invoke|function_call|parameters?)[\w:-]*)(?:\s[^>]*)?>[\s\S]*?(?=<\/?(?:[\w:-]*(?:tool_call|invoke|function_call|parameters?)[\w:-]*)(?:\s[^>]*)?>|$)/gi,
    "",
  );
  result = result.replace(
    /<([\w:-]*(?:tool_call|invoke|function_call)[\w:-]*)[\s\S]*?<\/\1>/gi,
    "",
  );
  result = result.replace(/^[\w]+:[\w_]+\s*$/gm, "");
  result = unclosedToolCalls.reduce(
    (current, pattern) => current.replace(pattern, ""),
    result,
  );
  return result.replace(unclosedXmlFunction, "");
}

/** Remove protocol from a separate reasoning channel without removing the reasoning itself. */
export function stripChatReasoningProtocol(content: string): string {
  return stripToolProtocol(content)
    .replace(/<\|channel\|>analysis<\|message\|>/gi, "")
    .replace(/<\|channel\|>final<\|message\|>/gi, "")
    .replace(/<\|channel>thought\n?/gi, "")
    .replace(/<channel\|>/gi, "")
    .replace(new RegExp(THINK_TAG, "gi"), "")
    .trim();
}

/** Remove reasoning and tool protocol from a finalized visible answer. */
export function stripChatControlTokens(content: string): string {
  let result = stripToolProtocol(content)
    .replace(/<\|channel\|>analysis<\|message\|>/gi, "")
    .replace(/<\|channel\|>final<\|message\|>/gi, "")
    .replace(/<\|channel>thought\n?/gi, "")
    .replace(/<channel\|>/gi, "");
  result = result.replace(new RegExp(String.raw`${THINK_OPEN}[\s\S]*?${THINK_CLOSE}`, "gi"), "");
  result = result.replace(new RegExp(String.raw`^[\s\S]*?${THINK_CLOSE}\s*`, "i"), "");
  return result.replace(new RegExp(THINK_TAG, "gi"), "").trim();
}

function parseGemmaThinking(content: string): ParsedChatThinkingContent | null {
  const open = /<\|channel>thought\n?/i.exec(content);
  if (!open) return null;
  const start = open.index + open[0].length;
  const close = /<channel\|>/i.exec(content.slice(start));
  if (!close) {
    return {
      thinking: stripChatReasoningProtocol(content.slice(start)),
      response: "",
      isThinkingComplete: false,
    };
  }
  const end = start + close.index;
  return {
    thinking: stripChatReasoningProtocol(content.slice(start, end)),
    response: content.slice(end + close[0].length).trim(),
    isThinkingComplete: true,
  };
}

function parseChannelThinking(
  content: string,
): ParsedChatThinkingContent | null {
  const analysis = /<\|channel\|>analysis<\|message\|>/i.exec(content);
  if (!analysis) return null;
  const start = analysis.index + analysis[0].length;
  const final = /<\|channel\|>final<\|message\|>/i.exec(content);
  if (!final || final.index < start) {
    return {
      thinking: stripChatReasoningProtocol(content.slice(start)),
      response: "",
      isThinkingComplete: false,
    };
  }
  return {
    thinking: stripChatReasoningProtocol(content.slice(start, final.index)),
    response: content.slice(final.index + final[0].length).trim(),
    isThinkingComplete: true,
  };
}

function parseThinkTags(content: string): ParsedChatThinkingContent {
  const open = new RegExp(THINK_OPEN, "i").exec(content);
  const close = new RegExp(THINK_CLOSE, "i").exec(content);
  if (!open) {
    if (close) {
      const thinking = stripChatReasoningProtocol(
        content.slice(0, close.index),
      );
      if (thinking) {
        return {
          thinking,
          response: content.slice(close.index + close[0].length).trim(),
          isThinkingComplete: true,
        };
      }
    }
    return { thinking: null, response: content, isThinkingComplete: true };
  }
  const start = open.index + open[0].length;
  if (!close || close.index < start) {
    const labelled = extractThinkingLabel(content.slice(start));
    return {
      thinking: stripChatReasoningProtocol(labelled.content),
      response: "",
      isThinkingComplete: false,
      ...(labelled.label ? { thinkingLabel: labelled.label } : {}),
    };
  }
  const labelled = extractThinkingLabel(content.slice(start, close.index));
  const thinking = stripChatReasoningProtocol(labelled.content);
  const response = content.slice(close.index + close[0].length).trim();
  return {
    thinking,
    response,
    isThinkingComplete: true,
    ...(labelled.label ? { thinkingLabel: labelled.label } : {}),
  };
}

function extractThinkingLabel(value: string): {
  content: string;
  label?: string;
} {
  const content = value.trim();
  const match = /^__LABEL:(.+?)__\n*/.exec(content);
  return match
    ? { content: content.slice(match[0].length), label: match[1] }
    : { content };
}

export function parseChatThinkingContent(
  content: string,
): ParsedChatThinkingContent {
  return (
    parseGemmaThinking(content) ??
    parseChannelThinking(content) ??
    parseThinkTags(content)
  );
}

/** One display parse for both apps. No raw model protocol survives either output field. */
export function parseChatModelOutput(
  content: string,
  reasoningContent?: string | null,
): ParsedChatModelOutput {
  const parsed = parseChatThinkingContent(content);
  if (reasoningContent && !parsed.thinkingLabel) {
    const answer = stripChatControlTokens(content);
    const reasoning = stripChatReasoningProtocol(reasoningContent);
    return {
      reasoning: reasoning || null,
      answer,
      isReasoningComplete: answer.length > 0,
    };
  }
  const answer = parsed.response ? stripChatControlTokens(parsed.response) : "";
  const reasoning = parsed.thinking
    ? stripChatReasoningProtocol(parsed.thinking)
    : null;
  return {
    reasoning: reasoning || null,
    answer,
    isReasoningComplete: parsed.isThinkingComplete,
    ...(parsed.thinkingLabel ? { reasoningLabel: parsed.thinkingLabel } : {}),
  };
}

/** Small Markdown repair applied before either platform parser builds its native tree. */
export function preprocessChatMarkdown(markdown: string): string {
  // A multiplication chain is prose, not emphasis. Escape only digit*digit so ordinary Markdown
  // emphasis keeps its meaning.
  return markdown.replace(/(\d)\*(?=\d)/g, String.raw`$1\*`);
}
