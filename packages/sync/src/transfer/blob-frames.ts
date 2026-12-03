/**
 * How a payload is sealed on the fast channel: in frames, not as one long stream.
 *
 * The obvious design is a single AES-GCM stream over the whole file, and two of the three platforms
 * can do exactly that - Node and Android both expose a cipher you feed a block at a time. The iPhone
 * cannot. CryptoKit only seals a COMPLETE message, and the incremental GCM in CommonCrypto is private
 * to the system, so a single-stream format would mean holding an entire model in memory twice on the
 * one device least able to afford it. That is a crash, not a transfer.
 *
 * So the payload is cut into frames, each sealed on its own. Every platform can do that with the API
 * it already has, memory never holds more than one frame, and the format gains two properties a
 * single stream does not have:
 *
 *   - each frame is authenticated as it ARRIVES, so a corrupted payload fails early instead of after
 *     four gigabytes;
 *   - the last frame says that it is the last, so a truncated payload cannot pass as a whole one.
 *
 * The rules live here, once, and all three transports read them from here. A frame size or a nonce
 * that differs by one byte between platforms is a payload that arrives as noise.
 */

/**
 * One frame of payload.
 *
 * Big enough that the per-frame overhead is nothing - 16 bytes of tag per 4 MB is four parts in a
 * million - and small enough that a phone can hold one comfortably while it draws the screen.
 */
export const BLOB_FRAME_BYTES = 4 * 1024 * 1024;

/** AES-GCM's tag, appended to every frame. */
export const BLOB_TAG_BYTES = 16;

/** How many frames a payload of this size becomes. An empty payload is still one frame. */
export function blobFrameCount(fileSize: number): number {
  if (!Number.isInteger(fileSize) || fileSize < 0) {
    throw new Error("a payload size must be a whole number of bytes");
  }
  return Math.max(1, Math.ceil(fileSize / BLOB_FRAME_BYTES));
}

/** The size of the sealed body, which the sender declares before it sends a byte. */
export function blobSealedLength(fileSize: number): number {
  return fileSize + blobFrameCount(fileSize) * BLOB_TAG_BYTES;
}

/** How many payload bytes are in a given frame. Only the last one is short. */
export function blobFrameLength(fileSize: number, index: number): number {
  const count = blobFrameCount(fileSize);
  if (!Number.isInteger(index) || index < 0 || index >= count) {
    throw new Error("that frame is not part of this payload");
  }
  if (index < count - 1) return BLOB_FRAME_BYTES;
  return fileSize - BLOB_FRAME_BYTES * (count - 1);
}

/**
 * The nonce for one frame: the transfer's nonce with a counter in its last four bytes.
 *
 * A nonce may be used once per key. The transfer's nonce is random and belongs to this payload alone,
 * and the counter makes each frame within it distinct, so no two frames anywhere are ever sealed with
 * the same pair. The first eight bytes are left as they came, which is where the randomness is.
 */
export function blobFrameNonce(nonce: Uint8Array, index: number): Uint8Array {
  if (nonce.length !== BLOB_NONCE_BYTES) {
    throw new Error("a frame nonce needs the transfer's 12 byte nonce");
  }
  if (!Number.isInteger(index) || index < 0 || index > 0xffffffff) {
    throw new Error("that frame is not addressable");
  }
  const framed = new Uint8Array(nonce);
  // Big-endian, so the same four bytes mean the same frame on every platform.
  framed[8] = (index >>> 24) & 0xff;
  framed[9] = (index >>> 16) & 0xff;
  framed[10] = (index >>> 8) & 0xff;
  framed[11] = index & 0xff;
  return framed;
}

export const BLOB_NONCE_BYTES = 12;

/**
 * What each frame is authenticated AGAINST: its position, and whether the payload ends there.
 *
 * Without this a frame could be moved, dropped or replayed within the same payload and still verify -
 * and a payload could be cut short without anyone noticing, because every frame that did arrive would
 * be perfectly valid. Binding the index and the ending makes the ORDER and the LENGTH part of what the
 * tag protects, not just the bytes.
 */
export function blobFrameAad(index: number, last: boolean): Uint8Array {
  const aad = new Uint8Array(5);
  aad[0] = (index >>> 24) & 0xff;
  aad[1] = (index >>> 16) & 0xff;
  aad[2] = (index >>> 8) & 0xff;
  aad[3] = index & 0xff;
  aad[4] = last ? 1 : 0;
  return aad;
}
