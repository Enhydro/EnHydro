// An image request asks for a picture to be made: "draw a red fox in snow", "generate an image of a
// beach", "a lighthouse at dusk, oil painting". Pattern only, so every host can route it straight to
// the image model and the text model never loads for it. Moved from mobile's intent classifier; the
// image patterns run before the text patterns, as they did there.
//
// A question about pictures ("how do I make an image smaller?") stays text: a message that opens
// with a question word is never an image request.

export type ImageIntent = "image" | "text";

const QUESTION_OPENER =
  /^(?:how|what|what's|whats|why|when|where|who|which|is|are|does|do|did|should|explain|tell me)\b/i;

const IMAGE_PATTERNS = [
  // Direct generation requests with an explicit picture word.
  /\b(draw|paint|sketch|create|generate|make|design|render|produce|craft)\b.*\b(image|picture|art|illustration|portrait|landscape|scene|photo|artwork|graphic|visual)\b/i,
  /\b(image|picture|art|illustration|portrait|photo|graphic)\b.*\b(of|showing|depicting|with|featuring)\b/i,
  /\b(can you|could you|please|pls)\b.*\b(draw|paint|sketch)\b/i,

  // "Show me" for visuals.
  /\bshow me\b.*\b(image|picture|visual)\b/i,
  /\bshow me what\b.*\blooks? like\b/i,

  // Visualization verbs ("describe" is text).
  /\b(visualize|illustrate|depict)\b.*\b(a|an|the)\b/i,

  // Give/gimme with a picture word.
  /\b(give|gimme|get)\b.*\b(me|us)\b.*\b(image|picture|pic|photo|art|illustration|drawing)\b/i,

  /\b(pic|img|artwork)\b\s+(of|showing)\b/i,

  // Formats that are almost always pictures.
  /\b(wallpaper|avatar|logo|icon|banner|poster|thumbnail)\b.*\b(of|for|with|featuring)\b/i,
  /\b(create|make|generate|design)\b.*\b(wallpaper|avatar|logo|icon|banner|poster|thumbnail)\b/i,

  /\b(35mm|50mm|85mm|wide angle|telephoto|macro)\b.*\b(shot|photo)\b/i,

  // Art styles.
  /\b(digital art|oil painting|watercolor|pencil drawing|charcoal sketch)\b/i,
  /\b(anime style|cartoon style)\b.*\b(of|image|picture|drawing)\b/i,
  /\bin the style of\b.*\b(artist|painter|art)\b/i,

  /\b(4k|8k|hd|high resolution|ultra detailed)\b.*\b(image|picture|art|render)\b/i,
  /\b(photorealistic|hyperrealistic)\b.*\b(image|render|of)\b/i,

  // A prompt with a trailing medium tag: "a red fox in fresh snow at dawn, photo".
  /\S+\s+\S+.*,\s*(?:a\s+)?(?:photo|photograph|photography|photorealistic|illustration|painting|digital art|3d render|cinematic|watercolor|oil painting|concept art|anime|4k|8k)\s*$/i,

  // Image tools and prompt vocabulary.
  /\bstable diffusion\b/i,
  /\bdall-?e\b/i,
  /\bmidjourney\b/i,
  /\bsd prompt\b/i,
  /\b(masterpiece|best quality)\b.*\b(highly detailed|ultra detailed)\b/i,
  /\bconcept art of\b/i,
  /\bnegative prompt\b/i,
  /\b(full body|half body|portrait shot|wide shot)\b.*\b(of|image|picture|drawing)\b/i,

  // "draw/paint/sketch a …", except the figurative "draw a conclusion / the line / a comparison".
  /\bdraw\s+(me\s+)?(a|an|the)\s+(?!conclusion|conclusions|line|lines|comparison|comparisons|distinction|distinctions|parallel|parallels|analogy|analogies|attention|blank|card|cards|straw)/i,
  /\bpaint\s+(me\s+)?(a|an|the)\b/i,
  /\bsketch\s+(me\s+)?(a|an|the)\b/i,

  // A bare visual verb that opens the message: "draw dog", "can you sketch mountains". Anchored to
  // the start so "explain how artists draw portraits" stays text. make/create/generate are left out:
  // they head text requests too ("create a function", "make a decision").
  /^(?:(?:can|could|would|will)\s+you\s+|please\s+|pls\s+|hey\s+|ok\s+|okay\s+)*(draw|paint|sketch|illustrate|render)\s+(?:me\s+)?(?:(?:a|an|the|some)\s+)?(?!conclusion|conclusions|line|lines|comparison|comparisons|distinction|distinctions|parallel|parallels|analogy|analogies|attention|blank|breath|straw|card|cards|a\b|an\b|the\b|some\b)[a-z]+\b/i,
];

const TEXT_PATTERNS = [
  // Questions and explanations.
  /\b(explain|tell me|describe|what is|what are|what does|what's|whats)\b/i,
  /\b(how do|how does|how to|how can|how would|how should)\b/i,
  /\b(why is|why does|why do|why are|why would)\b/i,
  /\b(when is|when does|when did|when will|when was)\b/i,
  /\b(where is|where does|where do|where can|where are)\b/i,
  /\b(who is|who are|who was|who does|who can)\b/i,
  /\b(which is|which are|which one|which should)\b/i,

  // Help.
  /\b(help me|assist|can you help|could you help|please help)\b/i,
  /\b(i need help|i'm stuck|having trouble)\b/i,

  // Analysis.
  /\b(analyze|summarize|translate|paraphrase|rephrase|rewrite)\b/i,
  /\b(review|evaluate|assess|compare|contrast)\b/i,

  // Writing.
  /\b(write me|write a|draft|compose)\b.*\b(email|letter|essay|story|poem|script|article|post|message|response)\b/i,
  /\b(write|create)\b.*\b(code|function|script|program|query|sql|regex)\b/i,

  // Code.
  /\b(code|coding|programming|debug|debugging|compile|build)\b/i,
  /\b(function|method|class|variable|array|object|loop|if statement)\b/i,
  /\b(javascript|typescript|python|java|kotlin|swift|c\+\+|rust|go|ruby)\b/i,
  /\b(fix|debug|refactor|optimize)\b.*\b(code|bug|error|issue)\b/i,
  /\b(import|export|return|const|let|var|def|fn)\b/i,
  /\berror:\s/i,
  /\bexception\b/i,

  // Maths.
  /\b(calculate|compute|solve|evaluate)\b/i,
  /^\d+\s*[+\-*/^%]/,
  /\b\d+\s*(plus|minus|times|divided by|multiplied)\s*\d+\b/i,
  /\b(sum|average|mean|median|percentage|percent)\b/i,

  // Facts.
  /\b(define|definition|meaning of)\b/i,
  /\b(list|enumerate|name all|give me a list)\b/i,
  /\b(difference between|differences between)\b/i,
  /\b(pros and cons|advantages|disadvantages)\b/i,

  // Conversation.
  /^(hi|hello|hey|yo|sup|greetings)\b/i,
  /^(thanks|thank you|thx|ty)\b/i,
  /^(yes|no|yeah|nope|yep|ok|okay|sure)\b/i,
  /\b(what do you think|your opinion|your thoughts)\b/i,
  /\b(do you know|are you able|can you)\b.*\?/i,
  /\b(tell|show)\b.*\b(me|us)\b.*\b(how|what|why|about|the)\b/i,
  /\?$/,
  /^[?!]/,

  // Guidance.
  /\b(step by step|tutorial|guide|instructions|how-to)\b/i,
  /\b(teach me|learn|understand|example|examples)\b/i,

  // Time.
  /\b(schedule|calendar|appointment|meeting|deadline|due date)\b/i,
  /\b(today|tomorrow|yesterday|next week|last week)\b/i,
];

/**
 * Image or text by pattern, or null when the patterns cannot tell (a host may then ask a model).
 * Image patterns run first.
 */
export function classifyImageIntent(message: string): ImageIntent | null {
  const text = message.trim();
  if (QUESTION_OPENER.test(text)) return "text";
  if (IMAGE_PATTERNS.some((pattern) => pattern.test(text))) return "image";
  if (TEXT_PATTERNS.some((pattern) => pattern.test(text))) return "text";
  if (text.length < 10) return "text";
  const sentences = (text.match(/[.!?]+/g) ?? []).length;
  if (sentences >= 2 && text.length > 100) return "text";
  return null;
}

/** Whether the person is asking for a picture to be made. Pattern only: no model call. */
export function isImageRequest(message: string): boolean {
  return classifyImageIntent(message) === "image";
}
