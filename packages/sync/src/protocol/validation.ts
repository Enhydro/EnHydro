import type { DeviceInfo, Message, MessageType } from "../types";

const MESSAGE_TYPES = new Set<MessageType>([
  "ping",
  "pong",
  "pair_request",
  "pair_challenge",
  "pair_response",
  "pair_confirm",
  "pair_complete",
  "pair_ack",
  "pair_reject",
  "pair_entitlement",
  "hello",
  "whois",
  "whois_reply",
  "membership_revoke",
  "membership_ack",
  "text",
  "file_request",
  "file_accept",
  "file_reject",
  "file_chunk",
  "file_complete",
  "file_ack",
  "app",
  "error",
]);
const DEVICE_PLATFORMS = new Set<DeviceInfo["platform"]>([
  "macos",
  "windows",
  "linux",
  "android",
  "ios",
]);

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function boundedText(
  value: unknown,
  maximum: number,
  allowEmpty = false,
): value is string {
  return (
    typeof value === "string" &&
    value.length <= maximum &&
    (allowEmpty || value.length > 0)
  );
}

function safeTimestamp(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function base64(value: unknown, maximum = 512): value is string {
  return (
    boundedText(value, maximum) &&
    value.length % 4 === 0 &&
    /^[A-Za-z0-9+/]*={0,2}$/.test(value)
  );
}

function validDeviceCapabilities(value: unknown): boolean {
  if (value === undefined) return true;
  const capabilities = record(value);
  return Boolean(
    capabilities &&
      Object.keys(capabilities).every((key) => key === 'modelTransfer') &&
      (capabilities.modelTransfer === undefined ||
        typeof capabilities.modelTransfer === 'boolean'),
  );
}

function isDeviceInfo(value: unknown): value is DeviceInfo {
  const device = record(value);
  return (
    !!device &&
    boundedText(device.id, 256) &&
    boundedText(device.name, 256) &&
    typeof device.platform === "string" &&
    DEVICE_PLATFORMS.has(device.platform as DeviceInfo["platform"]) &&
    boundedText(device.version, 128, true) &&
    boundedText(device.host, 1024, true) &&
    typeof device.port === "number" &&
    Number.isInteger(device.port) &&
    device.port >= 0 &&
    device.port <= 65_535 &&
    validDeviceCapabilities(device.capabilities)
  );
}

function validPairingMessage(
  message: Record<string, unknown>,
  type: MessageType,
): boolean {
  const payload = record(message.payload);
  if (!payload) return false;
  if (
    type === "pair_confirm" ||
    type === "pair_complete" ||
    type === "pair_ack"
  ) {
    return isDeviceInfo(payload.deviceInfo);
  }
  if (type === "pair_request") {
    return (
      payload.version === 3 &&
      isDeviceInfo(payload.deviceInfo) &&
      boundedText(payload.membershipId, 128) &&
      base64(payload.publicKey, 128) &&
      base64(payload.nonce, 128) &&
      (payload.auth === undefined || payload.auth === "mesh")
    );
  }
  if (type === "hello") {
    const validPurpose =
      payload.purpose === undefined ||
      payload.purpose === "active" ||
      payload.purpose === "revocation";
    return (
      isDeviceInfo(payload.deviceInfo) &&
      validPurpose &&
      (payload.membershipId === undefined ||
        boundedText(payload.membershipId, 128)) &&
      (payload.purpose !== "revocation" ||
        boundedText(payload.membershipId, 128))
    );
  }
  if (type === "pair_challenge") {
    return (
      payload.version === 3 &&
      base64(payload.publicKey, 128) &&
      base64(payload.nonce, 128) &&
      base64(payload.proof, 128) &&
      safeTimestamp(payload.timestamp)
    );
  }
  if (type === "pair_response") {
    return (
      payload.version === 3 &&
      base64(payload.proof, 128) &&
      isDeviceInfo(payload.deviceInfo)
    );
  }
  return (
    type === "pair_reject" &&
    boundedText(payload.reason, 1024) &&
    (payload.deviceInfo === undefined || isDeviceInfo(payload.deviceInfo))
  );
}

function validMembershipMessage(
  message: Record<string, unknown>,
  type: MessageType,
): boolean {
  const payload = record(message.payload);
  if (
    !payload ||
    !boundedText(payload.membershipId, 128) ||
    !boundedText(payload.revocationId, 128)
  ) {
    return false;
  }
  if (type === "membership_revoke") return safeTimestamp(payload.requestedAt);
  return (
    type === "membership_ack" &&
    (payload.outcome === "applied" ||
      payload.outcome === "duplicate" ||
      payload.outcome === "stale")
  );
}

function validPairingEntitlementMessage(
  message: Record<string, unknown>,
): boolean {
  const payload = record(message.payload);
  if (!payload || typeof payload.kind !== "string") return false;
  if (payload.kind === "claim") {
    const claim = record(payload.claim);
    return (
      !!claim &&
      (claim.status === "unlicensed" ||
        (claim.status === "licensed" && boundedText(claim.entitlementId, 256)))
    );
  }
  if (payload.kind === "credential") {
    if (!boundedText(payload.entitlementId, 256)) return false;
    try {
      return (
        new TextEncoder().encode(JSON.stringify(payload.credential)).length <=
        64 * 1024
      );
    } catch {
      return false;
    }
  }
  if (
    payload.kind === "ready" ||
    payload.kind === "commit" ||
    payload.kind === "ack"
  ) {
    return boundedText(payload.entitlementId, 256);
  }
  return (
    payload.kind === "reject" &&
    (payload.code === "license_conflict" ||
      payload.code === "neither_licensed" ||
      payload.code === "registration_failed")
  );
}

function validAppMessage(message: Record<string, unknown>): boolean {
  const payload = record(message.payload);
  return !!payload && boundedText(payload.channel, 128);
}

function validErrorMessage(message: Record<string, unknown>): boolean {
  const payload = record(message.payload);
  return (
    !!payload &&
    boundedText(payload.code, 128) &&
    boundedText(payload.message, 4096) &&
    (payload.originalMessageId === undefined ||
      boundedText(payload.originalMessageId, 128))
  );
}

/**
 * The one wire-envelope admission boundary used by both desktop and mobile.
 *
 * Feature owners still validate their own payload contracts (state ops, clipboard, model transfer),
 * while this rejects malformed identities, pairing messages, and app routing before any host
 * callback or trust decision can observe them.
 */
export function isProtocolMessage(value: unknown): value is Message {
  const message = record(value);
  if (
    !message ||
    typeof message.type !== "string" ||
    !MESSAGE_TYPES.has(message.type as MessageType) ||
    !boundedText(message.id, 128) ||
    !safeTimestamp(message.timestamp)
  ) {
    return false;
  }

  const type = message.type as MessageType;
  if (type === "whois") return true;
  if (type === "whois_reply") {
    return boundedText(record(message.payload)?.id, 128);
  }
  if (
    type === "pair_request" ||
    type === "pair_challenge" ||
    type === "pair_response" ||
    type === "pair_confirm" ||
    type === "pair_complete" ||
    type === "pair_ack" ||
    type === "pair_reject" ||
    type === "hello"
  ) {
    return validPairingMessage(message, type);
  }
  if (type === "membership_revoke" || type === "membership_ack") {
    return validMembershipMessage(message, type);
  }
  if (type === "pair_entitlement") {
    return validPairingEntitlementMessage(message);
  }
  if (type === "app") return validAppMessage(message);
  if (type === "text") {
    const payload = record(message.payload);
    return !!payload && boundedText(payload.content, 1024 * 1024, true);
  }
  if (type === "error") return validErrorMessage(message);
  if (type === "ping" || type === "pong") return true;

  // The transfer manager owns detailed file payload admission, including configured size and
  // concurrency limits. Requiring an object here prevents primitive/cast confusion before it runs.
  return record(message.payload) !== null;
}
