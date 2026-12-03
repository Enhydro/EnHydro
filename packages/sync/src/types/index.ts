// Device and Discovery Types
export type DevicePlatform = "macos" | "windows" | "linux" | "android" | "ios";

/**
 * What platform a Node/Electron process is running on, in the mesh's vocabulary.
 *
 * Shared because every desktop answers it about ITSELF and then advertises the answer to the whole
 * mesh - and when one of them answered "macos" unconditionally, every peer in the mesh listed the
 * Windows machine as a Mac. One mapping, so a new platform cannot be right in one app and wrong in
 * the next.
 */
export function devicePlatformFromNode(nodePlatform: string): DevicePlatform {
  if (nodePlatform === "win32") return "windows";
  if (nodePlatform === "darwin") return "macos";
  return "linux";
}

export interface DeviceCapabilities {
  /** This host has a model package receive sink and can register verified model files. */
  modelTransfer?: boolean;
}

export interface DeviceInfo {
  id: string;
  name: string;
  platform: DevicePlatform;
  version: string;
  host: string;
  port: number;
  /** Live model gateway port, when the paired Desktop advertises it. */
  gatewayPort?: number;
  /** Authenticated private-network host for the same device. */
  privateHost?: string;
  capabilities?: DeviceCapabilities;
}

export interface DiscoveredDevice extends DeviceInfo {
  lastSeen: number;
  /** Discovery routes currently reporting this device. Composite discovery owns this presence. */
  routeIds?: string[];
}

export interface PairedDevice extends DeviceInfo {
  sharedSecret: string; // Base64 encoded
  /** Random generation for this exact trust relationship. A later explicit re-pair gets a new id. */
  membershipId?: string;
  pairedAt: number;
  lastConnected?: number;
}

// Pairing Types
export interface PairingChallenge {
  version: 3;
  publicKey: string;
  nonce: string;
  proof: string;
  timestamp: number;
}

export interface PairingResponse {
  version: 3;
  proof: string;
  deviceInfo: DeviceInfo;
}

export type PairingStatus =
  "idle" | "waiting" | "verifying" | "success" | "failed";

// Transfer Types
export type TransferType = "text" | "file" | "files";

export interface TransferMetadata {
  id: string;
  type: TransferType;
  timestamp: number;
  direction: "send" | "receive";
  deviceId: string;
  deviceName: string;
}

export interface TextTransfer extends TransferMetadata {
  type: "text";
  content: string;
}

export interface FileTransfer extends TransferMetadata {
  type: "file";
  fileName: string;
  fileSize: number;
  mimeType: string;
  filePath?: string; // Local path after receiving
  durationMs?: number; // Transfer duration in milliseconds
  speedBytesPerSec?: number; // Transfer speed in bytes per second
}

export interface FilesTransfer extends TransferMetadata {
  type: "files";
  files: Array<{
    fileName: string;
    fileSize: number;
    mimeType: string;
    filePath?: string;
  }>;
  totalSize: number;
}

export type Transfer = TextTransfer | FileTransfer | FilesTransfer;

export interface TransferProgress {
  transferId: string;
  bytesTransferred: number;
  totalBytes: number;
  percentage: number;
  currentFile?: string;
  speedBytesPerSec?: number;
  etaSeconds?: number;
  elapsedMs?: number;
}

export interface TransferQueueItem {
  id: string;
  fileName: string;
  fileSize: number;
  status: "pending" | "transferring" | "completed" | "failed";
  progress: number;
  direction: "send" | "receive";
}

// Message Protocol Types
export type MessageType =
  | "ping"
  | "pong"
  | "pair_request"
  | "pair_challenge"
  | "pair_response"
  | "pair_confirm"
  | "pair_complete"
  | "pair_ack"
  | "pair_reject"
  | "pair_entitlement"
  | "hello"
  | "whois"
  | "whois_reply"
  | "membership_revoke"
  | "membership_ack"
  | "text"
  | "file_request"
  | "file_accept"
  | "file_reject"
  | "file_chunk"
  | "file_complete"
  | "file_ack"
  | "app"
  | "error";

export interface Message {
  type: MessageType;
  id: string;
  timestamp: number;
  payload?: unknown;
}

/** Generic encrypted application message: a channel name + arbitrary payload.
 * Lets features (memory sync, clipboard sync, ...) ride the paired channel
 * without each needing its own protocol message type. */
export interface AppMessage extends Message {
  type: "app";
  payload: {
    channel: string;
    data: unknown;
  };
}

/** Reconnect greeting: identifies the device so an already-paired peer can
 * resume with the stored shared secret, skipping the pairing handshake. */
export interface HelloMessage extends Message {
  type: "hello";
  payload: {
    deviceInfo: DeviceInfo;
    purpose?: "active" | "revocation";
    membershipId?: string;
  };
}

export interface PingMessage extends Message {
  type: "ping";
}

export interface PongMessage extends Message {
  type: "pong";
}

export interface PairRequestMessage extends Message {
  type: "pair_request";
  payload: {
    version: 3;
    deviceInfo: DeviceInfo;
    membershipId: string;
    publicKey: string;
    nonce: string;
    /**
     * Which secret the initiator authenticated this transcript with.
     *
     * Absent means the human code, so every existing peer keeps working unchanged. Both sides MUST
     * derive under the same kind or the proofs cannot verify - the responder cannot simply decide to
     * go silent on its own, which would break an ordinary coded pairing between two licensed devices.
     *
     * Not security-critical to trust: claiming "mesh" only makes the responder derive with a secret
     * the caller must already hold, and claiming "code" only makes it ask its owner for one.
     */
    auth?: "mesh";
  };
}

export interface MembershipRevokeMessage extends Message {
  type: "membership_revoke";
  payload: {
    membershipId: string;
    revocationId: string;
    requestedAt: number;
  };
}

export interface MembershipAckMessage extends Message {
  type: "membership_ack";
  payload: {
    membershipId: string;
    revocationId: string;
    outcome: "applied" | "duplicate" | "stale";
  };
}

export interface PairChallengeMessage extends Message {
  type: "pair_challenge";
  payload: PairingChallenge;
}

export interface PairResponseMessage extends Message {
  type: "pair_response";
  payload: PairingResponse;
}

export interface PairConfirmMessage extends Message {
  type: "pair_confirm";
  payload: {
    deviceInfo: DeviceInfo;
  };
}

export interface PairCompleteMessage extends Message {
  type: "pair_complete";
  payload: {
    deviceInfo: DeviceInfo;
  };
}

export interface PairAckMessage extends Message {
  type: "pair_ack";
  payload: {
    deviceInfo: DeviceInfo;
  };
}

export interface PairRejectMessage extends Message {
  type: "pair_reject";
  payload: {
    reason: string;
    /** Untrusted route identity hint. Pairing or the saved secret still proves the device. */
    deviceInfo?: DeviceInfo;
  };
}

/**
 * Provider-neutral credential carried only inside the restricted encrypted pairing channel.
 *
 * Shared Sync owns this wire contract. Private Pro host adapters map `secret` and
 * `entitlementId` to their licensing provider and protected storage.
 */
export interface PairingEntitlementCredential {
  version: 1;
  entitlementId: string;
  secret: string;
  expiresAt: string | null;
  maxDevices?: number;
  verifiedAt: number;
}

export type PairingEntitlementPayload =
  | { kind: "claim"; claim: PairingEntitlementClaimPayload }
  | {
      kind: "credential";
      entitlementId: string;
      credential: PairingEntitlementCredential;
    }
  | { kind: "ready"; entitlementId: string }
  | { kind: "commit"; entitlementId: string }
  | { kind: "ack"; entitlementId: string }
  | {
      kind: "reject";
      code: "license_conflict" | "neither_licensed" | "registration_failed";
    };

export interface PairingEntitlementClaimPayload {
  status: "unlicensed" | "licensed";
  entitlementId?: string;
}

export interface PairEntitlementMessage extends Message {
  type: "pair_entitlement";
  payload: PairingEntitlementPayload;
}

export interface TextMessage extends Message {
  type: "text";
  payload: {
    content: string;
  };
}

export interface FileRequestMessage extends Message {
  type: "file_request";
  payload: {
    fileName: string;
    fileSize: number;
    mimeType: string;
    checksum: string;
    httpUrl?: string;
    /** Small host-owned manifest used to admit/register the received file. */
    metadata?: unknown;
  };
}

export interface FileAcceptMessage extends Message {
  type: "file_accept";
  payload: {
    requestId: string;
    uploadUrl?: string;
    /** One-time proof for that endpoint, so only this transfer can use it. */
    uploadToken?: string;
    /**
     * The nonce for this payload, base64, when the endpoint expects an encrypted stream.
     *
     * The KEY never travels: both devices derive it from the pairing secret they already share. The
     * nonce must, because it is unique per payload and only the side that offered the endpoint knows
     * it. An endpoint offered without one is an endpoint in the clear.
     */
    uploadNonce?: string;
    /**
     * Where the endpoint expects the payload to resume, in payload bytes.
     *
     * Absent means from the beginning. A receiver that already holds part of a payload says so here,
     * so a transfer that died most of the way through does not start again from nothing.
     */
    uploadOffset?: number;
    /** Byte offset already durably staged by the receiver. Must align to the protocol chunk size. */
    resumeOffset?: number;
  };
}

export interface FileRejectMessage extends Message {
  type: "file_reject";
  payload: {
    requestId: string;
    reason: string;
    /** True when the user stopped the transfer, rather than the transport failing. */
    cancelled?: boolean;
  };
}

export interface FileChunkMessage extends Message {
  type: "file_chunk";
  payload: {
    requestId: string;
    chunkIndex: number;
    totalChunks: number;
    data: string; // Base64 encoded
  };
}

export interface FileCompleteMessage extends Message {
  type: "file_complete";
  payload: {
    requestId: string;
    checksum: string;
  };
}

export interface FileAckMessage extends Message {
  type: "file_ack";
  payload: {
    requestId: string;
    success: boolean;
    /** Receiver progress for bounded-window flow control. */
    bytesReceived?: number;
    /** True only after the sink verifies, commits, and registers the file. */
    complete?: boolean;
    error?: string;
    /** True when the user stopped the transfer, rather than the transport failing. */
    cancelled?: boolean;
  };
}

export interface ErrorMessage extends Message {
  type: "error";
  payload: {
    code: string;
    message: string;
    originalMessageId?: string;
  };
}

// Connection Types
export type ConnectionStatus =
  "disconnected" | "connecting" | "connected" | "pairing";

export type PairingStep =
  | "idle"
  | "connecting"
  | "sending_request"
  | "waiting_for_passphrase"
  | "deriving_key"
  | "sending_challenge"
  | "waiting_for_challenge"
  | "responding_to_challenge"
  | "verifying_response"
  | "confirming"
  | "success"
  | "failed";

export interface ConnectionState {
  status: ConnectionStatus;
  device?: DeviceInfo;
  error?: string;
  /** Verbose status message for UI display */
  statusMessage?: string;
  /** Current step in the pairing process */
  pairingStep?: PairingStep;
}

// Storage Types
export interface AppSettings {
  deviceName: string;
  deviceId: string;
  autoAcceptFromPaired: boolean;
  saveDirectory: string;
  notificationsEnabled: boolean;
}

export interface StoredData {
  settings: AppSettings;
  pairedDevices: PairedDevice[];
  transferHistory: Transfer[];
}
