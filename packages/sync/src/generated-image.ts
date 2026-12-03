import {
  canonicalSharedFileMetadataJson,
  createSharedFileDescriptor,
} from "./transfer/shared-file";
import type { SharedFileDescriptor } from "./transfer/shared-file";

/**
 * Where a generated image is shown in the chat, when it is shown there as well as in the gallery.
 *
 * ONE definition. A phone and a desktop each had their own, with the same two fields, so the rule
 * that reads them could drift on one side without the other noticing - and it did.
 *
 * A synced message carries no attachments of its own, by design. So this travelling WITH the file is
 * the only way the far side can put the picture back under the message that produced it.
 */
export interface ChatHome {
  conversationId: string;
  messageId: string;
}

/**
 * What a generated image was made from.
 *
 * `canonicalSharedFileMetadataJson` takes any object: it sorts keys and caps the size, and never
 * owned the SHAPE. So each end invented one, and they disagreed on the name of the model - a phone
 * wrote `modelId` and read `modelId`, a Mac wrote `model`, and every image made on the Mac arrived
 * on the phone with its model reading "synced" and its steps reading 0. The names live here now, so
 * one side cannot rename a field the other side reads.
 */
export interface GeneratedImageMetadata {
  prompt: string;
  negativePrompt?: string;
  steps?: number;
  seed?: number;
  modelId?: string;
}

/** The metadata as it travels: the one writer of these key names. */
export function generatedImageMetadataJson(
  metadata: GeneratedImageMetadata,
): string {
  return canonicalSharedFileMetadataJson({
    prompt: metadata.prompt,
    ...(metadata.negativePrompt === undefined
      ? {}
      : { negativePrompt: metadata.negativePrompt }),
    ...(metadata.steps === undefined ? {} : { steps: metadata.steps }),
    ...(metadata.seed === undefined ? {} : { seed: metadata.seed }),
    ...(metadata.modelId === undefined ? {} : { modelId: metadata.modelId }),
  });
}

/**
 * Read the metadata off the wire, in either spelling.
 *
 * Tolerant on purpose, and only in the reader: records already crossed carrying `model` instead of
 * `modelId`, and they are not worth losing. Nothing new is written that way.
 */
export function readGeneratedImageMetadata(
  metadataJson: string | undefined,
): GeneratedImageMetadata | undefined {
  if (!metadataJson) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(metadataJson);
  } catch {
    return undefined;
  }
  if (!parsed || typeof parsed !== "object") return undefined;
  const record = parsed as Record<string, unknown>;
  // The legacy spelling, accepted only on the way in.
  const modelId =
    typeof record.modelId === "string"
      ? record.modelId
      : typeof record.model === "string"
        ? record.model
        : undefined;
  return {
    prompt: typeof record.prompt === "string" ? record.prompt : "",
    ...(typeof record.negativePrompt === "string"
      ? { negativePrompt: record.negativePrompt }
      : {}),
    ...(typeof record.steps === "number" ? { steps: record.steps } : {}),
    ...(typeof record.seed === "number" ? { seed: record.seed } : {}),
    ...(modelId === undefined ? {} : { modelId }),
  };
}

/**
 * Everything about a generated image except its bytes, gathered by whichever platform holds it.
 *
 * The platform reads these its own way - a sidecar beside a PNG on a Mac, a store record on a phone -
 * and the rule below does not care which. That split is the point: the I/O is per-platform, the
 * decision is not.
 */
export interface GeneratedImageFacts {
  syncId: string;
  name: string;
  fileSize: number;
  createdAt: string | number;
  conversationId?: string;
  width?: number;
  height?: number;
  metadata?: GeneratedImageMetadata;
}

/**
 * Describe a generated image for the mesh. The ONE rule, for every device.
 *
 * This existed twice, once per platform, and the copies already disagreed about what the metadata
 * was called. Two implementations of one wire format is the bug, not the drift - the drift is only
 * how it shows up. A test against this function covers iOS, Android and desktop together, which is
 * the whole reason for a common layer.
 *
 * Returns null when the image cannot be described portably; the caller must say so out loud rather
 * than let a peer's refusal arrive as silence.
 */
export function describeGeneratedImage(
  facts: GeneratedImageFacts,
  shownIn?: ChatHome,
): SharedFileDescriptor | null {
  const conversationId = shownIn?.conversationId ?? facts.conversationId;
  return createSharedFileDescriptor({
    syncId: facts.syncId,
    kind: "generated_media",
    name: facts.name,
    mimeType: "image/png",
    fileSize: facts.fileSize,
    createdAt: facts.createdAt,
    // The message it hangs under travels WITH the file. Without it the far side files the picture in
    // the gallery and the chat draws a hole where the image should be.
    ...(shownIn ? { messageId: shownIn.messageId } : {}),
    ...(conversationId ? { conversationId } : {}),
    ...(facts.width === undefined ? {} : { width: facts.width }),
    ...(facts.height === undefined ? {} : { height: facts.height }),
    ...(facts.metadata === undefined
      ? {}
      : { metadataJson: generatedImageMetadataJson(facts.metadata) }),
  });
}
