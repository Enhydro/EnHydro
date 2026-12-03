// src/sanitize.ts
function sanitizePromptExcerpt(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll(/^([ \t]*(?:user|assistant|system|tool|human|ai)[ \t]*:)/gim, "> $1").replaceAll(/^([ \t]*\[(?:source|S?\d+|C\d+)\b)/gim, "> $1");
}

export {
  sanitizePromptExcerpt
};
