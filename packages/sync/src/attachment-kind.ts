/**
 * What KIND of thing an attachment is - decided once, for every device.
 *
 * An attachment's kind is a property of the file that travelled, not of whichever renderer happens
 * to be drawing it. Both apps were deciding it for themselves and drifted: on 16 Aug 2026 a message
 * sent from an iPhone carrying a photo, a screenshot and `mobile.pdf` rendered correctly on Android
 * and arrived on desktop as a chip reading "mobile.pdf text" whose preview opened empty. Desktop's
 * rule was `image, else text`, so a PDF - having no image path - fell through to text and rendered
 * its (empty) text body. The same branch swallows voice notes: a .wav and a .pdf were the same bug.
 *
 * The facts needed are already on the wire - every FileTransfer carries `fileName` and `mimeType` -
 * so the only thing missing was one answer both sides agree on. That is this.
 *
 * Pure by design: no filesystem, no platform APIs, no host types. It takes what the wire already
 * carries and returns a kind, which makes it testable without a device and safe to call from a
 * renderer, a main process or a React Native screen.
 */

/** The kinds a chat attachment can be. `text` is the honest fallback, not a dumping ground. */
export type AttachmentKind =
  | "image"
  | "pdf"
  | "docx"
  | "audio"
  | "video"
  | "text";

export interface AttachmentKindInput {
  /** File name including extension, as carried by FileTransfer.fileName. */
  fileName?: string;
  /** MIME type as carried by FileTransfer.mimeType. Preferred when present and specific. */
  mimeType?: string;
}

/**
 * Extensions are the fallback, because `application/octet-stream` is what a sender reaches for when
 * it does not know - and it is exactly the case that used to land in `text`.
 */
const EXTENSION_KINDS: ReadonlyMap<string, AttachmentKind> = new Map<
  string,
  AttachmentKind
>([
  ["png", "image"],
  ["jpg", "image"],
  ["jpeg", "image"],
  ["gif", "image"],
  ["webp", "image"],
  ["heic", "image"],
  ["heif", "image"],
  ["bmp", "image"],
  ["tiff", "image"],
  ["pdf", "pdf"],
  ["docx", "docx"],
  ["doc", "docx"],
  ["m4a", "audio"],
  ["mp3", "audio"],
  ["wav", "audio"],
  ["aac", "audio"],
  ["ogg", "audio"],
  ["flac", "audio"],
  ["caf", "audio"],
  ["mp4", "video"],
  ["mov", "video"],
  ["m4v", "video"],
  ["webm", "video"],
  ["avi", "video"],
  ["mkv", "video"],
]);

const extensionOf = (fileName: string | undefined): string | undefined => {
  if (!fileName) return undefined;
  const at = fileName.lastIndexOf(".");
  if (at < 0 || at === fileName.length - 1) return undefined;
  return fileName.slice(at + 1).toLowerCase();
};

/** MIME first, then extension, then text. */
export const attachmentKindFor = ({
  fileName,
  mimeType,
}: AttachmentKindInput): AttachmentKind => {
  const mime = (mimeType ?? "").toLowerCase().trim();
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("video/")) return "video";
  if (mime === "application/pdf") return "pdf";
  if (
    mime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mime === "application/msword"
  ) {
    return "docx";
  }

  const byExtension = EXTENSION_KINDS.get(extensionOf(fileName) ?? "");
  if (byExtension) return byExtension;

  // Genuinely text, or unknown. Unknown is reported as text deliberately: it is the only kind whose
  // renderer degrades gracefully. What must NOT happen is a binary being called text, which is what
  // produced a labelled but blank preview.
  return "text";
};

/**
 * Does this kind render from a FILE PATH rather than from inline text?
 *
 * The desktop bug was not only mislabelling - it also wrote `code: a.text` for a binary, so there
 * was nothing to draw. Anything that is not text needs its bytes.
 */
export const attachmentRendersFromPath = (kind: AttachmentKind): boolean =>
  kind !== "text";

/**
 * Everything a UI needs to draw an attachment - decided HERE, not in the app.
 *
 * Returning only the kind still left every consumer writing its own `if (kind === 'pdf')` ladder,
 * which is how the two apps drifted in the first place. A renderer should ask one question and draw
 * the answer; it should not hold opinions about what a PDF is, or which kinds can be opened, or
 * where their bytes come from. Those are properties of the attachment, so they live with it.
 *
 * Consumers become a mapping from `renderer` to a component and nothing else.
 */
export interface AttachmentView {
  /** What this attachment is. */
  kind: AttachmentKind;
  /** The short word a chip shows beside the file name. Never a raw enum leaking into the UI. */
  badge: string;
  /** Whether opening it can show the user anything. A chip with nothing behind it must be inert. */
  viewable: boolean;
  /** Where the content must be read from. Binary kinds need their bytes; only text has a body. */
  source: "path" | "text";
  /** Which viewer to mount. The single switch a consumer is allowed to make. */
  renderer: "image" | "document" | "audio" | "video" | "text";
}

const BADGES: Readonly<Record<AttachmentKind, string>> = {
  image: "image",
  pdf: "PDF",
  docx: "document",
  audio: "audio",
  video: "video",
  text: "text",
};

const RENDERERS: Readonly<Record<AttachmentKind, AttachmentView["renderer"]>> = {
  image: "image",
  pdf: "document",
  docx: "document",
  audio: "audio",
  video: "video",
  text: "text",
};

export interface AttachmentViewInput extends AttachmentKindInput {
  /** Local path to the file's bytes, once it has been received. */
  path?: string;
  /** Inline body, for genuinely textual attachments. */
  text?: string;
  /** What the sender recorded it as. A recorded voice note is audio even in a .webm container,
   *  which on its own name reads as video. */
  recordedKind?: string;
}

export const describeAttachment = ({
  fileName,
  mimeType,
  path,
  text,
  recordedKind,
}: AttachmentViewInput): AttachmentView => {
  const kind: AttachmentKind = recordedKind === "audio" ? "audio" : attachmentKindFor({ fileName, mimeType });
  const source = attachmentRendersFromPath(kind) ? "path" : "text";
  // Viewable means "there is something behind this chip", which is not the same as "it arrived".
  // A PDF whose bytes have not landed yet must not offer a preview that opens empty - that blank
  // viewer is the defect this whole module exists to remove.
  const viewable = source === "path" ? Boolean(path) : Boolean(text);
  return { kind, badge: BADGES[kind], viewable, source, renderer: RENDERERS[kind] };
};
