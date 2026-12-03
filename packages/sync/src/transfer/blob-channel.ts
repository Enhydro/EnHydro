import nacl from "tweetnacl";
import { decodeUTF8, deriveKey, encodeBase64 } from "../crypto";
import { BLOB_FRAME_BYTES, BLOB_NONCE_BYTES } from "./blob-frames";
import { MODEL_TRANSFER_MIME } from "./model";

const randomBytes = (count: number): Uint8Array => nacl.randomBytes(count);

/**
 * Moving the BYTES off the control channel.
 *
 * Every chunk of a file currently crosses JavaScript: read from disk, base64 encode, wrap in JSON,
 * write to the socket - and the mirror image on the far side. That cost is per BYTE, not per chunk,
 * so no chunk size fixes it: a multi-gigabyte model crawls and the app stutters while it runs,
 * because the work is on the same thread that draws the screen.
 *
 * A blob channel is the escape hatch: the control socket still negotiates, verifies and cancels -
 * small, ordered, already correct - while the payload streams natively, disk to disk, with
 * JavaScript seeing only progress. That is what a phone's platform is good at, and it is the shape
 * the transfer had before it was folded onto one socket.
 *
 * The rules live here so both hosts agree on them; each host supplies only the streaming itself.
 */

/** Where a receiver will accept the bytes of one transfer, and the one-time proof to use. */
export interface BlobEndpoint {
  /** Absolute URL the sender streams to, or streams from. */
  url: string;
  /** One transfer, one token. Presented as `Authorization: Bearer <token>`. */
  token: string;
  /** Which way the bytes flow: the receiver hosts an upload, the sender hosts a download. */
  mode: "upload" | "download";
  /**
   * The nonce for this payload, base64. Present when the channel encrypts, which it should.
   *
   * The KEY is never sent: both sides derive it from the pairing secret they already share. Only the
   * nonce travels, because a nonce must be unique per payload and only the encrypting side knows it.
   */
  nonce?: string;
  /**
   * Where the payload resumes, in payload bytes. Absent or zero means from the beginning.
   *
   * Always a whole number of frames, because a frame is the unit that is sealed and verified: half a
   * frame on disk is not something the next frame can be authenticated against. A transfer that died
   * at three and a half gigabytes therefore restarts at three, not at zero.
   */
  offset?: number;
}

/**
 * The key that protects one transfer's payload.
 *
 * Derived from the pairing secret the two devices already share, bound to this transfer's id - so
 * there is no second key exchange to get wrong, a captured payload is useless for any other
 * transfer, and neither host invents key material of its own. One derivation, defined once, obeyed
 * by every platform.
 */
export function deriveBlobKey(
  sharedSecret: string,
  requestId: string,
): Uint8Array {
  if (!sharedSecret || !requestId) {
    throw new Error("a blob key needs both the pairing secret and the transfer");
  }
  return deriveKey(
    `${sharedSecret}:blob:${requestId}`,
    decodeUTF8(BLOB_KEY_SALT),
    1,
  );
}

const BLOB_KEY_SALT = "offgrid-blob-channel-v1";

/** How AES-GCM is used here, in one place, because three platforms have to agree on it exactly. */
const BLOB_TOKEN_BYTES = 32;

/** Everything one transfer's channel needs, in the form a native module can be handed. */
export interface BlobMaterial {
  /** The payload key, base64. Derived, never sent, never stored. */
  keyBase64: string;
  /** Unique to this payload, base64. Travels with the endpoint. */
  nonceBase64: string;
  /** Proof that this connection is the transfer that was agreed. */
  token: string;
}

/**
 * The material for one transfer, minted once by the device that offers the endpoint.
 *
 * Every host calls this rather than reaching for its own random source and its own derivation: a
 * second place that mints key material is a second place that can get the nonce length, the salt or
 * the encoding subtly wrong, and the failure would be a payload that arrives as noise.
 */
export function createBlobMaterial(
  sharedSecret: string,
  requestId: string,
): BlobMaterial {
  return {
    keyBase64: blobKeyBase64(sharedSecret, requestId),
    nonceBase64: encodeBase64(randomBytes(BLOB_NONCE_BYTES)),
    token: base64Url(randomBytes(BLOB_TOKEN_BYTES)),
  };
}

/** The key for a transfer whose nonce the peer already chose, base64 for a native call. */
export function blobKeyBase64(sharedSecret: string, requestId: string): string {
  return encodeBase64(deriveBlobKey(sharedSecret, requestId));
}

const base64Url = (bytes: Uint8Array): string =>
  encodeBase64(bytes).replace(/[+/=]/g, (character) =>
    character === "+" ? "-" : character === "/" ? "_" : "",
  );

export const BLOB_AUTH_SCHEME = "Bearer";
export const BLOB_TOKEN_HEADER = "authorization";
/** A token is single-use and short-lived; a transfer that has not started by then is not coming. */
export const BLOB_TOKEN_TTL_MS = 5 * 60_000;

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;

export function isBlobToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

/**
 * Is this endpoint one we are willing to talk to?
 *
 * Only plain http on a private address: the channel exists to move bytes between two devices the
 * user owns, on their own network. A url pointing anywhere else is either a mistake or an attempt to
 * make this device fetch from - or push to - somewhere it should never reach.
 */
export function isDialableBlobUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  return isPrivateHost(url.hostname);
}

function isPrivateHost(hostname: string): boolean {
  if (hostname === "localhost" || hostname === "127.0.0.1") return true;
  const parts = hostname.split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) {
    return false;
  }
  const [a, b] = parts.map((part) => Number.parseInt(part, 10));
  if (a === undefined || b === undefined) return false;
  if (a === 10) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

export function parseBlobEndpoint(value: unknown): BlobEndpoint | null {
  if (!value || typeof value !== "object") return null;
  const endpoint = value as Partial<BlobEndpoint>;
  if (!isDialableBlobUrl(endpoint.url) || !isBlobToken(endpoint.token)) {
    return null;
  }
  if (endpoint.mode !== "upload" && endpoint.mode !== "download") return null;
  return {
    url: endpoint.url,
    token: endpoint.token,
    mode: endpoint.mode,
    // A nonce that did not survive the wire is worse than none: the sender would seal with material
    // the receiver cannot reproduce, and every byte would arrive as noise. Either it parses as a real
    // nonce or this endpoint is treated as one in the clear.
    ...(isBlobNonce(endpoint.nonce) ? { nonce: endpoint.nonce } : {}),
    // An offset that is not a whole number of frames is not an offset this format can resume from, so
    // it is dropped and the payload starts over - slower, and never wrong.
    ...(isBlobOffset(endpoint.offset) ? { offset: endpoint.offset } : {}),
  };
}

/** A resumable offset is a whole number of frames, and a real number of bytes. */
export function isBlobOffset(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value % BLOB_FRAME_BYTES === 0
  );
}

/** The largest whole number of frames within what a receiver already holds. */
export function blobResumeOffset(bytesOnDisk: number): number {
  if (!Number.isSafeInteger(bytesOnDisk) || bytesOnDisk <= 0) return 0;
  return Math.floor(bytesOnDisk / BLOB_FRAME_BYTES) * BLOB_FRAME_BYTES;
}

/** 12 bytes, base64: the size AES-GCM is defined for, so a wrong length is a wrong nonce. */
export function isBlobNonce(value: unknown): value is string {
  if (typeof value !== "string" || !/^[A-Za-z0-9+/]{16}$/.test(value)) {
    return false;
  }
  return true;
}

/**
 * Whether this transfer is worth a blob channel at all.
 *
 * Small files are cheaper on the socket that is already open and authenticated than they are as a
 * second connection with its own handshake. The threshold is where the per-byte cost of crossing
 * JavaScript starts to dominate that setup - a few megabytes.
 */
export const BLOB_CHANNEL_MIN_BYTES = 4 * 1024 * 1024;

/**
 * What may take the fast path, and why that depends on the channel rather than on the content.
 *
 * The fast channel should carry everything - it is the same bytes, moved the way the platform is good
 * at moving them. What decides whether it may is whether it is ENCRYPTED, because the control socket
 * is, and a payload must not become less private by travelling faster.
 *
 * So a host declares what its channel can do. An encrypted channel carries anything above the size
 * floor. A channel still in the clear carries model packages only: weights are public artifacts
 * downloaded from a public hub, so moving them across the user's own network in the clear trades
 * nothing away, while a screenshot or a document plainly would.
 *
 * Encryption is not the expensive part, which is why this is worth doing rather than accepting: AES
 * with hardware support runs at gigabytes per second, an order of magnitude faster than any LAN. It
 * is native code on each platform that the encrypted channel is waiting on, not headroom.
 */
export function shouldUseBlobChannel(input: {
  fileSize: number;
  mimeType?: string;
  /** Whether the channel protects the payload in transit. Declared by the host, never assumed. */
  encrypted?: boolean;
}): boolean {
  if (!Number.isFinite(input.fileSize)) return false;
  if (input.fileSize < BLOB_CHANNEL_MIN_BYTES) return false;
  if (input.encrypted) return true;
  return input.mimeType === undefined || input.mimeType === MODEL_TRANSFER_MIME;
}

/**
 * A host that can move bytes without JavaScript touching them.
 *
 * `serve` hands out an endpoint the peer can stream from or to, and resolves when the transfer
 * through it has finished. `stream` is the other half: it moves a local file to, or from, the
 * endpoint a peer offered. A host that cannot do either simply does not provide this, and the
 * transfer stays on the chunked path - slower, but identical in result.
 */
export interface BlobChannelHost {
  /**
   * Whether this channel protects the payload in transit.
   *
   * False - or absent - and only model weights take it, because nothing private may become less
   * private by being fast. A host that adds encryption sets this and everything else follows.
   */
  readonly encrypted?: boolean;
  /** Offer an endpoint for one transfer. Undefined when this device cannot host one. */
  serve?(request: {
    requestId: string;
    /** The peer, because the payload key comes from the pairing with it. */
    deviceId: string;
    /** Where the bytes should land, or be read from. */
    filePath: string;
    fileSize: number;
    /** Payload bytes already held, a whole number of frames. Zero starts from the beginning. */
    offset?: number;
    mode: BlobEndpoint["mode"];
    onProgress?: (bytes: number) => void;
  }): Promise<BlobEndpoint | undefined>;
  /** Move a local file through a peer's endpoint. Resolves once every byte has moved. */
  stream?(transfer: {
    endpoint: BlobEndpoint;
    /** The peer and the transfer: together they name the key both sides derive. */
    deviceId: string;
    requestId: string;
    filePath: string;
    fileSize: number;
    /** Where to begin, in payload bytes: what the receiver says it already holds. */
    offset?: number;
    onProgress?: (bytes: number) => void;
  }): Promise<void>;
  /** Stop serving an endpoint, whether it completed or not. */
  release?(requestId: string): void;
  /**
   * Stop streaming a payload that is still going out.
   *
   * Cancel has to reach the bytes. Without this, a cancelled transfer stops being watched while the
   * platform carries on sending a four gigabyte model to a peer that is no longer expecting it - the
   * user pressed cancel and nothing stopped.
   */
  abort?(requestId: string): void;
}
