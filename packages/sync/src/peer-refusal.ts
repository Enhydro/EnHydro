/**
 * Why a computer refuses a paired device's request (tools, task controls). The computer sends the
 * reason; every app shows the same line, naming the switch that blocks it and where it lives.
 */
export const PEER_REFUSAL_REASONS = [
  "remote_actions_off",
  "device_tools_off",
  "remote_tasks_off",
  "not_paired",
] as const;

export type PeerRefusalReason = (typeof PEER_REFUSAL_REASONS)[number];

export function parsePeerRefusalReason(
  value: unknown,
): PeerRefusalReason | undefined {
  return typeof value === "string" &&
    PEER_REFUSAL_REASONS.includes(value as PeerRefusalReason)
    ? (value as PeerRefusalReason)
    : undefined;
}

/** The checks a computer makes before it serves a paired device; first failure wins. */
export function peerRefusalReason(state: {
  paired: boolean;
  remoteActionsOn?: boolean;
  deviceToolsAllowed: boolean;
  remoteTasksAllowed?: boolean;
}): PeerRefusalReason | undefined {
  if (!state.paired) return "not_paired";
  if (state.remoteActionsOn === false) return "remote_actions_off";
  if (!state.deviceToolsAllowed) return "device_tools_off";
  if (state.remoteTasksAllowed === false) return "remote_tasks_off";
  return undefined;
}

/** One line for the device that was refused. `computerName` is the refusing computer. */
export function peerRefusalLine(
  reason: PeerRefusalReason,
  computerName: string,
): string {
  const name = computerName.trim() || "the computer";
  switch (reason) {
    case "remote_actions_off":
      return `Turned off on ${name}. Turn on Remote actions in Devices there.`;
    case "device_tools_off":
      return `${name} no longer shares its tools with this device. Turn on Desktop tools in Pro tools.`;
    case "remote_tasks_off":
      return `Tasks from this device are turned off on ${name}.`;
    case "not_paired":
      return `This device is no longer paired with ${name}. Pair again in Sync.`;
  }
}

/** What a computer sends when it stops serving its tools to a device. */
export interface ToolRevokeMessage {
  url?: string;
  reason?: PeerRefusalReason;
  deviceName?: string;
}

export function parseToolRevokeMessage(data: unknown): ToolRevokeMessage {
  const fields =
    typeof data === "object" && data !== null && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : {};
  const url = typeof fields.url === "string" ? fields.url : undefined;
  const reason = parsePeerRefusalReason(fields.reason);
  const deviceName =
    typeof fields.deviceName === "string" && fields.deviceName.length <= 256
      ? fields.deviceName
      : undefined;
  return {
    ...(url ? { url } : {}),
    ...(reason ? { reason } : {}),
    ...(deviceName ? { deviceName } : {}),
  };
}
