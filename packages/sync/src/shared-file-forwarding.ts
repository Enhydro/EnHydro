import { generateMessageId } from "./crypto";
import { asRecord, isUuid } from "./transfer/validation";

export const SHARED_FILE_FORWARDING_VERSION = 1;

export type SharedFileForwardingNeed = "control" | "bytes";

export type SharedFileForwardingMessage =
  | {
      type: "probe";
      version: 1;
      probeId: string;
      syncId: string;
      need: SharedFileForwardingNeed;
    }
  | {
      type: "availability";
      version: 1;
      probeId: string;
      syncId: string;
      available: boolean;
    };

type MaybePromise<T> = T | Promise<T>;
type ForwardingTimer = ReturnType<typeof setTimeout>;

const DEFAULT_AVAILABILITY_WAIT_MS = 2_000;
const MAX_PROBE_ID_LENGTH = 128;

interface PendingAvailabilityProbe {
  syncId: string;
  peers: Set<string>;
  resolve(deviceId: string | undefined): void;
  timer: ForwardingTimer;
}

export interface SharedFilePeerSelectorAdapter {
  /** True only when policy permits this requester and complete verified bytes are still present. */
  isAvailable(deviceId: string, syncId: string): MaybePromise<boolean>;
  sendMessage(
    deviceId: string,
    message: SharedFileForwardingMessage,
  ): MaybePromise<boolean>;
  availabilityWaitMs?: number;
  createProbeId?(): string;
}

const isProbeId = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length > 0 &&
  value.length <= MAX_PROBE_ID_LENGTH &&
  /^[A-Za-z0-9_-]+$/.test(value);

const parseForwardingMessage = (
  value: unknown,
): SharedFileForwardingMessage | null => {
  const record = asRecord(value);
  if (
    !record ||
    record.version !== SHARED_FILE_FORWARDING_VERSION ||
    !isUuid(record.syncId) ||
    !isProbeId(record.probeId)
  ) {
    return null;
  }
  if (record.type === "probe") {
    if (record.need !== "control" && record.need !== "bytes") return null;
    return {
      type: "probe",
      version: SHARED_FILE_FORWARDING_VERSION,
      probeId: record.probeId,
      syncId: record.syncId,
      need: record.need,
    };
  }
  if (record.type !== "availability" || typeof record.available !== "boolean") {
    return null;
  }
  return {
    type: "availability",
    version: SHARED_FILE_FORWARDING_VERSION,
    probeId: record.probeId,
    syncId: record.syncId,
    available: record.available,
  };
};

/**
 * Select one complete holder before the existing whole-file repair request is sent.
 *
 * A probe grants no access and starts no transfer. The holder answers only after it checks policy
 * and local verified-byte availability. The caller then asks one selected peer through its existing
 * repair and transfer owners, so two holders never split or duplicate one transfer.
 */
export class SharedFilePeerSelector {
  private readonly probes = new Map<string, PendingAvailabilityProbe>();

  constructor(private readonly adapter: SharedFilePeerSelectorAdapter) {}

  async select(
    deviceIds: readonly string[],
    syncId: string,
    need: SharedFileForwardingNeed,
  ): Promise<string | undefined> {
    if (!isUuid(syncId)) return undefined;
    const peers = [...new Set(deviceIds.filter(Boolean))];
    if (peers.length === 0) return undefined;

    const probeId = this.nextProbeId();
    let settle!: (deviceId: string | undefined) => void;
    const selected = new Promise<string | undefined>((resolve) => {
      settle = resolve;
    });
    const configuredWait =
      this.adapter.availabilityWaitMs ?? DEFAULT_AVAILABILITY_WAIT_MS;
    const timeoutMs =
      Number.isFinite(configuredWait) && configuredWait >= 0
        ? configuredWait
        : DEFAULT_AVAILABILITY_WAIT_MS;
    const timer = setTimeout(() => this.settle(probeId), timeoutMs);
    timer.unref?.();
    this.probes.set(probeId, {
      syncId,
      peers: new Set(peers),
      resolve: settle,
      timer,
    });

    for (const deviceId of peers) {
      void Promise.resolve(
        this.adapter.sendMessage(deviceId, {
          type: "probe",
          version: SHARED_FILE_FORWARDING_VERSION,
          probeId,
          syncId,
          need,
        }),
      ).then(
        (sent) => {
          if (!sent) this.noteUnavailable(probeId, deviceId);
        },
        () => this.noteUnavailable(probeId, deviceId),
      );
    }
    return selected;
  }

  async onMessage(deviceId: string, value: unknown): Promise<boolean> {
    const message = parseForwardingMessage(value);
    if (!message) return false;
    if (message.type === "probe") {
      let available = false;
      try {
        available = await this.adapter.isAvailable(deviceId, message.syncId);
      } catch {
        // A failed policy or byte-presence lookup must fail closed and let the requester try a peer.
      }
      await this.adapter.sendMessage(deviceId, {
        type: "availability",
        version: SHARED_FILE_FORWARDING_VERSION,
        probeId: message.probeId,
        syncId: message.syncId,
        available,
      });
      return true;
    }
    this.accept(deviceId, message);
    return true;
  }

  dispose(): void {
    for (const probeId of this.probes.keys()) this.settle(probeId);
  }

  private nextProbeId(): string {
    let probeId = this.adapter.createProbeId?.() ?? generateMessageId();
    while (!isProbeId(probeId) || this.probes.has(probeId)) {
      probeId = generateMessageId();
    }
    return probeId;
  }

  private accept(
    deviceId: string,
    message: Extract<SharedFileForwardingMessage, { type: "availability" }>,
  ): void {
    const probe = this.probes.get(message.probeId);
    if (
      !probe ||
      probe.syncId !== message.syncId ||
      !probe.peers.has(deviceId)
    ) {
      return;
    }
    if (message.available) {
      this.settle(message.probeId, deviceId);
      return;
    }
    this.noteUnavailable(message.probeId, deviceId);
  }

  private noteUnavailable(probeId: string, deviceId: string): void {
    const probe = this.probes.get(probeId);
    if (!probe) return;
    probe.peers.delete(deviceId);
    if (probe.peers.size === 0) this.settle(probeId);
  }

  private settle(probeId: string, deviceId?: string): void {
    const probe = this.probes.get(probeId);
    if (!probe) return;
    this.probes.delete(probeId);
    clearTimeout(probe.timer);
    probe.resolve(deviceId);
  }
}
