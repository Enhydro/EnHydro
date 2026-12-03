// A video request leads with a making verb and names a moving picture: "create a video of a
// lighthouse", "animate a fox running", "make a short clip of waves". The verb must open the message
// (optionally after "please"/"can you"), so a question about video ("how do I make a video?") or a
// task on one ("summarize this video") stays text. Every host routes these straight to video, so the
// text model never loads for them.
const POLITE = String.raw`^(?:(?:please|pls|can you|could you|would you|will you|hey)[\s,]+)*`;
const VIDEO_REQUEST_PATTERNS = [
  new RegExp(String.raw`${POLITE}(?:create|generate|make|render|produce|film|shoot|show me)\b.{0,40}\b(?:video|clip|animation|movie|film|footage)s?(?:\s+(?:of|showing|where|with|about|in which|that)\b|\s*[:.!]?\s*$)`, "i"),
  new RegExp(String.raw`${POLITE}animate\b`, "i"),
  /^(?:a |an )?(?:short |quick |little |\d+[- ]?s(?:ec(?:ond)?)? )?(?:video|clip|animation)\s+(?:of|showing|where|with)\b/i,
];

/** Whether the person is asking for a video to be made. Pattern only: no model call. */
export function isVideoRequest(message: string): boolean {
  const text = message.trim();
  return VIDEO_REQUEST_PATTERNS.some((pattern) => pattern.test(text));
}
