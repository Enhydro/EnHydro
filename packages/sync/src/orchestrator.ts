// DiscoveryOrchestrator: ties a DiscoveryService to the SyncEngine. Advertises
// this device, browses for peers, and on finding one either auto-reconnects (if
// already paired, using the stored secret) and surfaces its live presence to the host.

import { PeerLinkService } from "./peer-link-service";
import type { PeerLinkServiceOptions } from "./peer-link-service";
import type { PeerLink, PeerLinkEvent } from "./peer-link";
import type { DisconnectReason } from "./engine";
import type { DeviceInfo, DiscoveredDevice } from "./types";
import { isDialableAddress } from "./discovery";
import type { DiscoveryService } from "./discovery";
import type { SyncDiscoveryHealthSnapshot } from "./discoverability-health";
import type { MembershipRevocationSnapshot } from "./membership-revocation";

export const DEFAULT_DISCOVERY_RESCAN_SETTLE_MS = 1_500;

/**
 * How long to wait before each attempt at healing a dropped session.
 *
 * Starts fast because most drops are a peer that restarted and is already back, and ends slow because
 * a peer that has been unreachable for a minute is usually asleep or off the network - and retrying a
 * sleeping laptop every second all day is how a background service becomes a battery complaint. The
 * last step repeats for as long as discovery still sees the device.
 */
export const DEFAULT_RECONNECT_BACKOFF_MS = [
  1_000, 2_000, 5_000, 15_000, 30_000,
] as const;

/**
 * The delay before attempt `attempt` (0-based), clamped to the final step.
 *
 * Pure and exported on purpose: the retry SCHEDULE is the part worth reasoning about, and keeping it
 * free of timers and sockets means it can be read - and tested - without standing up a mesh.
 */
export function reconnectDelayMs(
  attempt: number,
  schedule: readonly number[] = DEFAULT_RECONNECT_BACKOFF_MS,
): number {
  const last = schedule.length - 1;
  const index = Math.min(Math.max(Math.trunc(attempt), 0), last);
  return schedule[index] ?? schedule[last]!;
}

const sameEndpoint = (
  previous: DiscoveredDevice,
  next: DiscoveredDevice,
): boolean => previous.host === next.host && previous.port === next.port;

const sameRouteIds = (
  previous: readonly string[] | undefined,
  next: readonly string[] | undefined,
): boolean => {
  const left = previous ?? [];
  const right = next ?? [];
  return (
    left.length === right.length &&
    left.every((routeId) => right.includes(routeId))
  );
};

/** A new observation time is not a new device fact and must not invalidate every host screen. */
const samePublishedPresence = (
  previous: DiscoveredDevice,
  next: DiscoveredDevice,
): boolean =>
  previous.id === next.id &&
  previous.name === next.name &&
  previous.platform === next.platform &&
  previous.version === next.version &&
  sameEndpoint(previous, next) &&
  sameRouteIds(previous.routeIds, next.routeIds);

export interface DiscoveryScanSnapshot {
  state: "idle" | "scanning" | "settled" | "failed";
  startedAt?: number;
  finishedAt?: number;
  lastCompletedAt?: number;
  error?: string;
}

/** The slice of SyncEngine the orchestrator drives. */
export interface ReconnectingEngine {
  isPaired(deviceId: string): boolean;
  reconnect(
    device: DeviceInfo,
    sharedSecret: string,
    membershipId?: string,
  ): Promise<void>;
  retryMembershipRevocation?(device: DeviceInfo): Promise<boolean>;
  /**
   * Evictions this device has recorded and not yet delivered.
   *
   * Read only to seed the relationship machine, so a peer the user removed is never mistaken for a
   * stranger after a relaunch. A host may answer the same question itself with `owesEviction`.
   */
  listMembershipRevocations?(): readonly MembershipRevocationSnapshot[];
}

export interface DiscoveryOrchestratorOptions {
  engine: ReconnectingEngine;
  discovery: DiscoveryService;
  localDevice: DeviceInfo;
  /**
   * Whether to advertise this device on start. Absent means yes, so a host that does not persist the
   * setting behaves exactly as before rather than starting silently invisible.
   */
  discoverable?: boolean;
  /** Whether to browse for peers on start. Absent means yes. */
  browsing?: boolean;
  /** Stored shared secret for a device, or undefined if not yet paired. */
  getSharedSecret: (deviceId: string) => string | undefined;
  /** Saved authenticated endpoints to try once when browsing starts. */
  listSavedDevices?: () => readonly DeviceInfo[];
  /**
   * Resolve the route to use for a stable device identity.
   *
   * Hosts can persist a private-network address, but route precedence belongs here so discovery,
   * manual reconnect, and automatic healing cannot make different choices for the same device.
   */
  resolveEndpoint?: (device: DeviceInfo) => DeviceInfo | Promise<DeviceInfo>;
  /**
   * Does STORAGE hold a credential for that peer? A lookup, never a judgement.
   *
   * Separate from `getSharedSecret` because a host once answered that question with a decision -
   * withholding a credential it did hold, to force a codeless re-join - and the relationship machine
   * then seeded itself from a lie. Whether a credential is USABLE is this module's to decide, not the
   * host's to imply by hiding it. Defaults to the presence of a secret, which is what it means.
   */
  hasCredential?: (deviceId: string) => boolean;
  /**
   * Does STORAGE hold an eviction this device owes that peer? A lookup, never a judgement.
   *
   * Defaults to the engine's own list of undelivered revocations, which is what it means. A host that
   * reads its pending row directly may answer instead - useful where the row outlives the coordinator.
   */
  owesEviction?: (deviceId: string) => boolean;
  /** Every change to what this device believes about a peer, for a host to project into its store. */
  onPeerLinkChanged?: (deviceId: string, link: PeerLink) => void;
  /** Every transition with its cause, for the log. A silent state machine is an unreadable one. */
  onPeerLinkTransition?: PeerLinkServiceOptions["onTransition"];
  /** Generation for the active credential, when known. */
  getMembershipId?: (deviceId: string) => string | undefined;
  /** Every nearby device, including saved devices that are about to auto-reconnect. */
  onDiscovered?: (device: DiscoveredDevice) => void;
  /**
   * An UNSAVED device was discovered. Pair it silently if it belongs to this licence, or do nothing.
   *
   * The host answers because the decision needs the roster, the tombstones and the reconciliation
   * freshness, and because the initiator must authenticate with the same mesh secret the responder
   * will. Absent means silent admission is off and a new device waits for someone to type a code.
   */
  admitSilently?: (device: DiscoveredDevice) => Promise<void>;
  /** A saved device was found but the TCP reconnect could not start. */
  onReconnectFailed?: (device: DiscoveredDevice, error: Error) => void;
  /** A previously discovered device went away. */
  onLost?: (deviceId: string) => void;
  /**
   * A silent join ended, and how.
   *
   * Reported because the alternative was proved worse: this outcome used to be swallowed whole, on
   * the reasoning that a peer refusing a codeless join is ordinary traffic rather than a fault. It
   * is - but so is a join that fails for a reason worth fixing, and the two were indistinguishable
   * because neither produced a line. A phone allowed a laptop 150 times and never connected to it,
   * and the log recording that showed the allow and then nothing at all.
   */
  onSilentJoinSettled?: (device: DiscoveredDevice, error?: unknown) => void;
  /** Retry schedule for healing a dropped session. Defaults to DEFAULT_RECONNECT_BACKOFF_MS. */
  reconnectBackoffMs?: readonly number[];
  /** One canonical scan lifecycle for renderer projection on every host. */
  onDiscoveryStateChanged?: (snapshot: DiscoveryScanSnapshot) => void;
  /** Bounds a refresh observation window. Defaults to 1.5 seconds. */
  rescanSettleMs?: number;
}

export class DiscoveryOrchestrator {
  private browsing: boolean;
  /**
   * What this device's relationship with each peer is - the ONE owner.
   *
   * This replaced two sets kept by hand here (`connecting` for a resume in flight, `admitting` for a
   * silent join) plus a stored "needs repair" flag and a "manually disconnected" set in each host.
   * Five writers for one fact, none of them able to see the others, which is how a peer came to sit
   * visible and saved and permanently unconnectable while every part was individually correct.
   *
   * In flight is a STATE here (`resuming`, `rejoining`), so "is something already happening" is asked
   * of the same thing that knows everything else.
   */
  private readonly peerLinks: PeerLinkService;
  /** Waiters for a specific device to turn up in a rescan, so a stale address can be replaced. */
  private awaitingResolution = new Map<
    string,
    (device: DiscoveredDevice) => void
  >();
  private scan?: {
    snapshot: DiscoveryScanSnapshot;
    completion: Promise<DiscoveryScanSnapshot>;
    resolve: (snapshot: DiscoveryScanSnapshot) => void;
    timer: ReturnType<typeof setTimeout>;
  };
  /**
   * The last address discovery gave us for each peer, kept so a dropped session has something to dial
   * again. Discovery only ANNOUNCES a device once; without this, a device that is still perfectly
   * visible has no address to retry with the moment its session goes.
   */
  private lastSeen = new Map<string, DiscoveredDevice>();
  /**
   * Where each peer was last reachable, which a lost sighting does NOT erase. mDNS says "lost" all the
   * time on real Wi-Fi (records expire, power-save drops multicast, some networks never carry it), and
   * erasing the address on it stopped every retry: paired devices could not find each other again
   * until mDNS happened to announce the peer once more ("connected, 20 min later they can't find each
   * other", OGAD#276). Presence stays lastSeen's; dialling uses this.
   */
  private addresses = new Map<string, DiscoveredDevice>();
  /**
   * Every private address a peer announced through the mesh: its Wi-Fi address, its Tailscale
   * address, a second network. One address is a single point of failure - a phone that leaves Wi-Fi
   * for 5G is gone from its LAN address but still there on Tailscale - so healing and joining try
   * each in turn rather than the one they last reached.
   */
  private routes = new Map<string, Array<{ host: string; port: number }>>();
  /** Peers that announced new routes while an attempt was in flight: their next retry is immediate. */
  private freshRoutes = new Set<string>();
  private joinRetries = new Map<string, number>();
  private joinRetryTimers = new Map<string, ReturnType<typeof setTimeout>>();
  /** Devices with a healing retry armed, so a flapping link cannot stack timers. */
  private healing = new Map<string, ReturnType<typeof setTimeout>>();
  private discoveryState: DiscoveryScanSnapshot = { state: "idle" };
  private lastCompletedAt?: number;
  private discoverable: boolean;

  constructor(private readonly opts: DiscoveryOrchestratorOptions) {
    this.browsing = opts.browsing ?? true;
    const settleMs = opts.rescanSettleMs ?? DEFAULT_DISCOVERY_RESCAN_SETTLE_MS;
    if (!Number.isSafeInteger(settleMs) || settleMs <= 0) {
      throw new Error("rescan settle time must be a positive integer");
    }
    this.discoverable = opts.discoverable ?? true;
    this.peerLinks = new PeerLinkService({
      hasCredential: (deviceId) =>
        opts.hasCredential?.(deviceId) ??
        opts.getSharedSecret(deviceId) !== undefined,
      ...(opts.onPeerLinkTransition
        ? { onTransition: opts.onPeerLinkTransition }
        : {}),
      onChanged: (deviceId, link) => opts.onPeerLinkChanged?.(deviceId, link),
    });
  }

  /**
   * Tell the owner something happened. The host reports FACTS through here and decides nothing.
   *
   * Public because the facts arrive at the host first: the engine authenticates a session, the user
   * taps Disconnect, a pairing is stored, Keygen answers again. Each is an event, and what it means
   * for the relationship is decided in one place rather than at each of those call sites.
   */
  notePeerLink(deviceId: string, event: PeerLinkEvent): void {
    this.peerLinks.handle(deviceId, event);
  }

  /**
   * Reconsider licence refusals after the authoritative personal-mesh roster changes.
   *
   * mDNS reports presence as an edge. A peer can stay visible while gossip refreshes the roster, so
   * waiting for another discovery event can leave it barred for the rest of the app session. Keep the
   * last discovery address and retry only relationships the reducer says the new roster invalidated.
   * A manual pause is not a licence refusal, so `roster_changed` leaves it untouched.
   */
  noteRosterChanged(): void {
    for (const [deviceId] of this.peerLinks.snapshot()) {
      const before = this.peerLinks.get(deviceId);
      const after = this.peerLinks.handle(deviceId, { type: "roster_changed" });
      if (after === before) continue;
      const device = this.addressFor(deviceId);
      if (device) this.connectPresent(device);
    }
  }

  /** What this device believes about one peer, for a host to render. */
  peerLink(deviceId: string): PeerLink {
    return this.peerLinks.get(deviceId);
  }

  /** Every peer there is an opinion about, for a host to project in one pass. */
  peerLinkSnapshot(): ReadonlyMap<string, PeerLink> {
    return this.peerLinks.snapshot();
  }

  /** Forget a peer entirely, when the user removes the device. */
  forgetPeerLink(deviceId: string): void {
    this.peerLinks.forget(deviceId);
  }

  async start(): Promise<void> {
    this.opts.discovery.onDeviceFound((d) => this.handleFound(d));
    this.opts.discovery.onDeviceLost((id) => {
      // Presence ended. What that means for an attempt in flight is the machine's to say.
      this.peerLinks.handle(id, { type: "lost" });
      // Losing SIGHT of a peer is not losing the peer: its address stays dialable and any healing
      // keeps its backoff. A peer that is really gone costs one refused dial per backoff step.
      this.lastSeen.delete(id);
      this.opts.onLost?.(id);
      if (this.scan) this.finishScan("settled");
    });
    await this.opts.discovery.start();
    if (!this.browsing) await this.opts.discovery.stopBrowsing?.();
    else {
      // A saved endpoint was authenticated when it was written. Give it one immediate chance while
      // discovery refreshes in parallel; the relationship owner prevents a discovery sighting from
      // starting a second resume, and a stale endpoint still falls through to the normal rescan path.
      for (const device of this.opts.listSavedDevices?.() ?? []) {
        if (!device.host || device.port <= 0) continue;
        this.connectPresent({ ...device, lastSeen: Date.now() });
      }
    }
    // Advertising and browsing are separate choices. A hidden device may still look for peers, and
    // a device that stops looking may still be found by devices that are browsing.
    if (this.discoverable) {
      await this.opts.discovery.advertise(this.opts.localDevice);
    }
    this.transition({ state: "settled", finishedAt: Date.now() });
  }

  /**
   * Turn advertising on or off while the service keeps running.
   *
   * Idempotent, because a screen can ask for the state it is already in (a re-render, a second tap)
   * and re-advertising would republish the record for no reason.
   */
  async setDiscoverable(next: boolean): Promise<void> {
    if (next === this.discoverable) return;
    if (next) await this.opts.discovery.advertise(this.opts.localDevice);
    else await this.opts.discovery.stopAdvertising();
    // The adapter owns radio truth. Commit the public state only after every route confirms the
    // transition, so a rejected stop cannot make the host claim it is hidden while it still advertises.
    this.discoverable = next;
  }

  isDiscoverable(): boolean {
    return this.discoverable;
  }

  async setBrowsing(next: boolean): Promise<void> {
    if (next === this.browsing) return;
    if (next) {
      await (this.opts.discovery.startBrowsing?.() ??
        this.opts.discovery.start());
    } else {
      if (!this.opts.discovery.stopBrowsing) {
        throw new Error("This discovery adapter cannot stop browsing.");
      }
      await this.opts.discovery.stopBrowsing();
      for (const deviceId of [...this.lastSeen.keys()]) {
        this.cancelHeal(deviceId);
        this.lastSeen.delete(deviceId);
        this.opts.onLost?.(deviceId);
      }
    }
    this.browsing = next;
  }

  isBrowsing(): boolean {
    return this.browsing;
  }

  async stop(): Promise<void> {
    this.finishScan("idle");
    for (const deviceId of [...this.healing.keys()]) this.cancelHeal(deviceId);
    for (const timer of this.joinRetryTimers.values()) clearTimeout(timer);
    this.joinRetryTimers.clear();
    this.joinRetries.clear();
    this.freshRoutes.clear();
    await this.opts.discovery.stop();
  }

  async rescan(): Promise<DiscoveryScanSnapshot> {
    if (!this.browsing) throw new Error("Nearby device discovery is off.");
    if (this.scan) return this.scan.completion;
    const startedAt = Date.now();
    let resolve!: (snapshot: DiscoveryScanSnapshot) => void;
    const completion = new Promise<DiscoveryScanSnapshot>((done) => {
      resolve = done;
    });
    const timer = setTimeout(
      () => this.finishScan("settled"),
      this.opts.rescanSettleMs ?? DEFAULT_DISCOVERY_RESCAN_SETTLE_MS,
    );
    this.scan = {
      snapshot: {
        state: "scanning",
        startedAt,
        ...(this.lastCompletedAt
          ? { lastCompletedAt: this.lastCompletedAt }
          : {}),
      },
      completion,
      resolve,
      timer,
    };
    this.transition(this.scan.snapshot);
    try {
      await this.opts.discovery.rescan();
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      this.finishScan("failed", error.message);
      throw error;
    }
    return completion;
  }

  getDiscoveryState(): DiscoveryScanSnapshot {
    return { ...this.discoveryState };
  }

  getDiscoveryHealthSnapshot(): SyncDiscoveryHealthSnapshot | undefined {
    return this.opts.discovery.getDiscoveryHealthSnapshot?.();
  }

  async refreshAdvertisement(): Promise<void> {
    await this.opts.discovery.stopAdvertising();
    // A hidden device stays hidden. This runs when the advertised record changes - a rename, most
    // often - and re-advertising unconditionally would put the device back on the network as a side
    // effect of editing its name, undoing a privacy choice without ever saying so.
    if (!this.discoverable) return;
    await this.opts.discovery.advertise(this.opts.localDevice);
  }

  /**
   * Connect a saved device, re-resolving it first if the address we hold no longer answers.
   *
   * A saved address goes stale on its own: a peer binds an ephemeral port, so restarting its app
   * moves it, and a DHCP lease can hand it a new IP. The address is a CACHE, not a fact - and the
   * fact is what discovery answers with. Until now the user was the retry mechanism: they had to
   * notice the failure, find Rescan, press it, and try again.
   */
  async connectSaved(input: {
    device: DeviceInfo;
    sharedSecret: string;
    membershipId?: string;
  }): Promise<void> {
    try {
      await this.opts.engine.reconnect(
        await this.resolveEndpoint(input.device),
        input.sharedSecret,
        input.membershipId,
      );
      return;
    } catch (staleAddress) {
      // The peer may simply be on another of its networks: try every route it announced before
      // rescanning, which only ever finds the local network.
      for (const alternate of this.alternatesFor(input.device)) {
        if (this.peerLinks.get(input.device.id).state === "paused") {
          throw staleAddress;
        }
        try {
          await this.opts.engine.reconnect(
            alternate,
            input.sharedSecret,
            input.membershipId,
          );
          this.addresses.set(alternate.id, { ...alternate, lastSeen: Date.now() });
          return;
        } catch {
          // Next route.
        }
      }
      const fresh = await this.resolveAgain(input.device.id);
      // Nothing answered, so the address was not the problem: report the original failure, which is
      // the one that describes what actually went wrong.
      if (!fresh) throw staleAddress;
      // The rescan is asynchronous. The user can press Disconnect while it waits. That newer choice
      // must stop this old attempt before it dials the fresh address, or Disconnect appears to work
      // and the same row reconnects a moment later.
      if (this.peerLinks.get(input.device.id).state === "paused") {
        throw staleAddress;
      }
      await this.opts.engine.reconnect(
        await this.resolveEndpoint(fresh),
        input.sharedSecret,
        input.membershipId,
      );
    }
  }

  private async resolveEndpoint(device: DeviceInfo): Promise<DeviceInfo> {
    return (await this.opts.resolveEndpoint?.(device)) ?? device;
  }

  /** Rescan and wait for this one device to answer, bounded by the settle window. */
  private async resolveAgain(
    deviceId: string,
  ): Promise<DiscoveredDevice | undefined> {
    const settled = new Promise<DiscoveredDevice | undefined>((resolve) => {
      this.awaitingResolution.set(deviceId, resolve);
      setTimeout(() => {
        if (this.awaitingResolution.get(deviceId) === resolve) {
          this.awaitingResolution.delete(deviceId);
          resolve(undefined);
        }
      }, this.opts.rescanSettleMs ?? DEFAULT_DISCOVERY_RESCAN_SETTLE_MS);
    });
    try {
      await this.rescan();
    } catch {
      // A discovery source that cannot even start a scan leaves the address as the best we have.
    }
    return settled;
  }

  /**
   * A live session with a saved device dropped. Get it back without asking the user to.
   *
   * This is the FALLING edge, and until now nothing listened to it. Auto-reconnect hung entirely off
   * `handleFound`, which fires when discovery ANNOUNCES a device - so a peer that was already in the
   * discovery set produced no new event, and a dropped session was never retried. The device sat in
   * the list, visible and saved and one tap from working, until a human pressed Reconnect. On both
   * screens at once, which is how it was found.
   *
   * Deliberately not `async`: the caller is the engine's disconnect notification, which is telling us
   * something happened rather than asking us to do it now. It should not wait on a socket dial.
   */
  handleDisconnected(
    deviceId: string,
    reason: DisconnectReason = "lost",
  ): void {
    // The user's own choice and a link that dropped are different facts, and only the machine should
    // turn either into a state. `paused` outranks every automatic recovery; a drop does not.
    this.peerLinks.handle(
      deviceId,
      reason === "requested"
        ? { type: "user_disconnect" }
        : { type: "disconnected" },
    );
    // A disconnect the user asked for is a decision, not a fault. Healing it would undo the tap and
    // make the Disconnect button look broken.
    if (reason === "requested") {
      this.cancelHeal(deviceId);
      return;
    }
    this.scheduleHeal(deviceId, 0);
  }

  /** Arm the next healing attempt, if there is anything to heal with. */
  private scheduleHeal(deviceId: string, attempt: number): void {
    if (this.healing.has(deviceId)) return; // one retry in flight is enough
    // A device with no stored secret cannot be reconnected to - it has to be paired, which is the
    // user's decision and not something to do behind their back.
    if (!this.opts.getSharedSecret(deviceId)) return;
    // And nothing is healed that the machine says to leave alone: a peer the user paused, one the
    // licence barred, one already being resumed or joined.
    if (this.peerLinks.actionFor(deviceId) !== "resume") return;
    // No address at all means it was never reached. handleFound will reconnect the moment it is.
    if (!this.addressFor(deviceId)) return;
    // New routes arrived while the last attempt ran: try them now, not after the backoff.
    const delay = this.freshRoutes.delete(deviceId)
      ? 0
      : reconnectDelayMs(attempt, this.opts.reconnectBackoffMs);
    const timer = setTimeout(
      () => {
        void this.heal(deviceId, attempt);
      },
      delay,
    );
    // A pending retry must never hold the process open. Node has unref; React Native's timers do not.
    (timer as { unref?: () => void }).unref?.();
    this.healing.set(deviceId, timer);
  }

  /** The address to dial: the last one reached, else the one saved with the pairing. */
  private addressFor(deviceId: string): DiscoveredDevice | undefined {
    const known = this.addresses.get(deviceId);
    if (known) return known;
    const saved = this.opts
      .listSavedDevices?.()
      .find((device) => device.id === deviceId);
    const route = this.routes.get(deviceId)?.[0];
    if (saved && (!saved.host || saved.port <= 0) && route) {
      return { ...saved, ...route, lastSeen: Date.now() };
    }
    if (!saved?.host || saved.port <= 0) return undefined;
    return { ...saved, lastSeen: Date.now() };
  }

  private cancelHeal(deviceId: string): void {
    const timer = this.healing.get(deviceId);
    if (timer === undefined) return;
    clearTimeout(timer);
    this.healing.delete(deviceId);
  }

  /**
   * One healing attempt. On failure it schedules the next one rather than giving up, because the
   * common cause - a peer that is still finishing its restart - fixes itself given a few seconds.
   */
  private async heal(deviceId: string, attempt: number): Promise<void> {
    this.healing.delete(deviceId);
    if (this.opts.engine.isPaired(deviceId)) return; // already back
    // `wait` covers what the in-flight set covered, and three cases besides: handleFound already
    // resuming, a join running, the user having paused it, the licence having barred it.
    if (this.peerLinks.actionFor(deviceId) !== "resume") return;
    const device = this.addressFor(deviceId);
    const sharedSecret = this.opts.getSharedSecret(deviceId);
    if (!device || !sharedSecret) return;

    this.peerLinks.handle(deviceId, { type: "resume_started" });
    try {
      // Reuse connectSaved rather than engine.reconnect: it re-resolves an address that has gone
      // stale, which is exactly what a peer that restarted into a new ephemeral port needs.
      await this.connectSaved({
        device,
        sharedSecret,
        ...(this.opts.getMembershipId?.(deviceId) !== undefined
          ? { membershipId: this.opts.getMembershipId(deviceId) }
          : {}),
      });
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      this.peerLinks.handle(deviceId, {
        type: "resume_failed",
        reason: error.message,
      });
      this.opts.onReconnectFailed?.(device, error);
      this.scheduleHeal(deviceId, attempt + 1);
      return;
    }
    if (this.opts.engine.isPaired(deviceId)) {
      this.peerLinks.handle(deviceId, { type: "authenticated" });
    }
  }

  /**
   * Me, by either fact this device holds about itself.
   *
   * The id catches THIS install. The address catches every OTHER install on the same machine - a
   * packaged build beside a dev build, or a profile from an earlier run - because each carries its own
   * device id and so passed an id-only check. They advertise the one address this device advertises,
   * and a machine is not its own peer: two unnamed "Off Grid AI Desktop" cards offered themselves for
   * pairing, and every dial refused on a port this machine had already stopped listening on.
   *
   * A wildcard or a loopback address is not an address, so it never makes anything me.
   */
  private isSelf(device: DiscoveredDevice): boolean {
    if (device.id === this.opts.localDevice.id) return true;
    const mine = this.opts.localDevice.host;
    return isDialableAddress(mine) && device.host === mine;
  }

  /**
   * Does storage hold an eviction this device owes that peer?
   *
   * The engine already knows: an undelivered revocation IS the owed eviction, and it holds them. A
   * host that reads its own pending row answers instead. Either way it is a FACT, asked, never inferred.
   */
  private owesEviction(deviceId: string): boolean {
    if (this.opts.owesEviction) return this.opts.owesEviction(deviceId);
    return (this.opts.engine.listMembershipRevocations?.() ?? []).some(
      (revocation) =>
        revocation.device.id === deviceId &&
        revocation.stage !== "completed" &&
        revocation.dismissedAt === undefined,
    );
  }

  /**
   * A roster member's address learned from mesh gossip, not from mDNS. Acted on exactly as a
   * sighting: a saved peer resumes, an unpaired member of this licence joins silently. Networks that
   * drop multicast (offices, guest Wi-Fi) otherwise left two phones that had each paired the computer
   * unable to ever find each other.
   */
  noteAnnounced(device: DiscoveredDevice): void {
    this.handleFound(device);
  }

  /**
   * The private routes a peer announced. A paired peer that is not connected is healed straight away
   * across all of them, so a device that changed networks is back as soon as anyone hears where it is.
   */
  noteRoutes(
    deviceId: string,
    routes: readonly { host: string; port: number }[],
  ): void {
    if (deviceId === this.opts.localDevice.id) return;
    const next = routes
      .filter(({ host, port }) => host && port > 0)
      .map(({ host, port }) => ({ host, port }));
    if (next.length === 0) return;
    const previous = this.routes.get(deviceId);
    this.routes.set(deviceId, next);
    if (this.opts.engine.isPaired(deviceId)) return;
    if (!this.opts.getSharedSecret(deviceId)) return;
    if (JSON.stringify(previous) === JSON.stringify(next) && this.healing.has(deviceId)) return;
    this.cancelHeal(deviceId);
    this.freshRoutes.add(deviceId);
    this.scheduleHeal(deviceId, 0);
  }

  /** The other addresses to try once `primary` failed, in the order the peer announced them. */
  private alternatesFor(primary: DeviceInfo): DeviceInfo[] {
    const seen = new Set([`${primary.host}:${primary.port}`]);
    const known = this.addresses.get(primary.id);
    const candidates = [
      ...(known ? [{ host: known.host, port: known.port }] : []),
      ...(this.routes.get(primary.id) ?? []),
    ];
    const alternates: DeviceInfo[] = [];
    for (const { host, port } of candidates) {
      const key = `${host}:${port}`;
      if (seen.has(key)) continue;
      seen.add(key);
      alternates.push({ ...primary, host, port });
    }
    return alternates;
  }

  private handleFound(device: DiscoveredDevice): void {
    if (this.isSelf(device)) return; // ignore self
    const previous = this.lastSeen.get(device.id);
    const endpointChanged = previous ? !sameEndpoint(previous, device) : true;
    // Remember where it lives, so a later drop has an address to dial again.
    this.lastSeen.set(device.id, device);
    this.addresses.set(device.id, device);
    const waiting = this.awaitingResolution.get(device.id);
    if (waiting) {
      this.awaitingResolution.delete(device.id);
      waiting(device);
    }
    // Discovery adapters can report the same present peer many times per second. Refresh the
    // observation time internally, but publish only facts that changed so every host does not redraw
    // the same state on each heartbeat.
    if (!previous || !samePublishedPresence(previous, device)) {
      this.opts.onDiscovered?.(device);
    }
    if (this.scan) this.finishScan("settled");
    // Presence is a fact, so it is reported. It never revises a verdict and never starts anything.
    this.peerLinks.handle(device.id, { type: "discovered" });

    // A repeated sighting is not a retry instruction. The shared healing timer remains the single
    // owner of retry timing. Only a first sighting or a genuinely new dial target may connect now;
    // this keeps a stale port responsive without letting discovery heartbeats defeat backoff.
    if (previous && !endpointChanged) return;
    this.cancelHeal(device.id);
    this.connectPresent(device);
  }

  /** Act on the current relationship for a peer whose address is already known. */
  private connectPresent(device: DiscoveredDevice): void {
    // A live session is the engine's fact, not the machine's, and it arrives here before any event
    // could. Told once, so `connected` is what the rest of this reads.
    if (this.opts.engine.isPaired(device.id)) {
      this.peerLinks.handle(device.id, { type: "authenticated" });
      return;
    }

    // The ONE decision, and it is not made here. `wait` covers a resume already in flight, a join
    // already in flight, a peer the user paused, and one the licence barred - four conditions that
    // used to be four separate guards, two of them sets maintained by this class.
    // An eviction this device owes outranks the relationship entirely, and it is STORAGE that says so -
    // asked here, never remembered, because a delivery or a re-pair can settle it at any moment and a
    // remembered "owed" would then outlive the row it came from.
    //
    // It must be asked BEFORE the relationship is consulted: forgetting a peer deletes the credential,
    // so an owed eviction reads as `unpaired`, answers `join`, and the mesh silently re-admits the very
    // device the user removed while the eviction it owes is never delivered.
    if (this.owesEviction(device.id)) {
      this.settleEviction(device);
      return;
    }

    switch (this.peerLinks.actionFor(device.id)) {
      case "wait":
        return;
      case "join":
        this.joinSilently(device);
        return;
      case "resume":
        this.resumeSaved(device);
        return;
    }
  }

  /**
   * Finish a removal the user already made: tell the peer, at the address discovery just reported.
   *
   * The eviction is dialled HERE and nowhere else, because the sighting is the only moment this device
   * knows where the peer lives. The pending row keeps the address the peer had when it was removed, and
   * a peer that has restarted since is on a new port - so retrying from the row alone refused on a
   * socket nobody was listening to, forever. `retry` takes the device it is handed, which is this one.
   */
  private settleEviction(device: DiscoveredDevice): void {
    const retry = this.opts.engine.retryMembershipRevocation;
    if (!retry) return; // this host does not carry evictions; the row simply waits
    void Promise.resolve(retry.call(this.opts.engine, device))
      // Nothing is recorded here. Whether the eviction is still owed is the row's to say, and the next
      // sighting asks it again - so a delivery that half-succeeded cannot leave a stale verdict behind.
      .then(() => undefined)
      .catch((cause: unknown) => {
        const error =
          cause instanceof Error
            ? cause
            : new Error(String(cause ?? "unknown"));
        // A failed delivery is the network's answer, not the user's. The eviction stays owed.
        this.opts.onReconnectFailed?.(device, error);
      });
  }

  /** Dial a peer this device holds a believable credential for. */
  private resumeSaved(device: DiscoveredDevice): void {
    const secret = this.opts.getSharedSecret(device.id);
    const membershipId = this.opts.getMembershipId?.(device.id);
    // `trusted` says storage holds one. If it cannot be read now, that is a fact about storage, and
    // the machine must hear it rather than this method quietly doing nothing.
    if (!secret) {
      this.peerLinks.handle(device.id, {
        type: "resume_failed",
        reason: "no_stored_credential",
      });
      return;
    }
    this.peerLinks.handle(device.id, { type: "resume_started" });
    // No eviction is delivered from here. An owed one makes the relationship `evicted`, which answers
    // `settle` and never reaches this method - one owner for finishing a removal, which is what stopped
    // a resume and an eviction racing for the same socket.
    // Called inside the chain, never eagerly: a host whose reconnect throws SYNCHRONOUSLY would throw
    // straight out of this method, past the catch below, and land as an unhandled rejection.
    Promise.resolve()
      .then(() =>
        this.connectSaved({
          device,
          sharedSecret: secret,
          ...(membershipId !== undefined ? { membershipId } : {}),
        }),
      )
      .then(() => {
        // The engine's own authentication notification is the truth here; this only covers the hosts
        // that have not wired it yet, and a second `authenticated` changes nothing.
        if (this.opts.engine.isPaired(device.id)) {
          this.joinRetries.delete(device.id);
          this.peerLinks.handle(device.id, { type: "authenticated" });
        }
      })
      .catch((cause) => {
        const error = cause instanceof Error ? cause : new Error(String(cause));
        // The peer's own word is what condemns a credential. A refused dial is the network failing,
        // and it leaves the credential trusted so the next sighting resumes again - which is the whole
        // difference between a pair that heals itself and one that never tries.
        this.peerLinks.handle(device.id, {
          type: "resume_failed",
          reason: error.message,
        });
        this.opts.onReconnectFailed?.(device, error);
        // A cold-start resume has no earlier authenticated session, so no disconnect falling edge can
        // arm healing for it. Keep retry ownership here after a network or stale-route failure. A peer
        // that explicitly disowned the credential transitions to `disowned`; join it now because the
        // discovery event that started this attempt has already been consumed.
        if (this.peerLinks.actionFor(device.id) === "join") {
          this.joinSilently(this.lastSeen.get(device.id) ?? device);
        } else {
          this.scheduleHeal(device.id, 1);
        }
      });
  }

  /** Pair with no code, for a peer this device has no usable credential for. */
  private joinSilently(device: DiscoveredDevice): void {
    const admit = this.opts.admitSilently;
    if (!admit) return; // codeless admission is off; the coded path is still there
    this.peerLinks.handle(device.id, { type: "join_started" });
    void Promise.resolve(admit(device))
      .then(() => {
        if (this.opts.engine.isPaired(device.id)) {
          this.peerLinks.handle(device.id, { type: "authenticated" });
          this.opts.onSilentJoinSettled?.(device);
          return;
        }
        // A resolver can refuse admission by returning no authenticator. That is a settled attempt,
        // not a successful join. Hosts report the typed refusal through `join_refused`; this fallback
        // also prevents an older host from leaving the peer in `rejoining` for the rest of the session.
        const link = this.peerLinks.get(device.id);
        const reason = link.reason ?? "silent_join_not_authenticated";
        this.peerLinks.handle(device.id, {
          type: "join_failed",
          reason,
        });
        this.opts.onSilentJoinSettled?.(device, new Error(reason));
      })
      // Still not a fault - the peer may not support codeless admission at all, and the device is
      // left exactly as it was, still offering the ordinary coded path. But it is REPORTED now.
      // Discarding it made a refusal and a broken join look identical from outside: both produced
      // no line, so the only evidence was a device that never connected and no reason anywhere.
      .catch((cause: unknown) => {
        const error =
          cause instanceof Error
            ? cause
            : new Error(String(cause ?? "unknown"));
        this.peerLinks.handle(device.id, {
          type: "join_failed",
          reason: error.message,
        });
        this.opts.onSilentJoinSettled?.(device, cause ?? error);
        this.retryJoin(device.id);
      });
  }

  /**
   * A join that failed on the network is tried again on the heal schedule. Without this one timeout
   * (the other device still starting, a phone waking) left two licensed devices apart until something
   * announced the address again, which on a network with no mDNS might be never. A refusal does not
   * come here: the resolver returning no authenticator settles in the success branch.
   */
  private retryJoin(deviceId: string): void {
    if (this.joinRetryTimers.has(deviceId)) return;
    const attempt = this.joinRetries.get(deviceId) ?? 0;
    // No give-up point: a peer that was asleep or in another app for a minute must still be met when
    // it comes back. Past the schedule, retries stay at its slowest step, as healing does.
    this.joinRetries.set(deviceId, attempt + 1);
    const timer = setTimeout(() => {
      this.joinRetryTimers.delete(deviceId);
      const known = this.addresses.get(deviceId);
      if (!known || this.opts.engine.isPaired(deviceId)) {
        this.joinRetries.delete(deviceId);
        return;
      }
      // Each retry takes the next announced route, so a join is not stuck on an address that
      // cannot be reached from here.
      const candidates = [known, ...this.alternatesFor(known)];
      const target = candidates[attempt % candidates.length];
      const device = { ...known, host: target.host, port: target.port };
      // The same one decision a sighting makes: a peer the user removed while this retry waited is
      // owed its eviction, not a silent re-admission.
      if (this.owesEviction(deviceId)) this.joinRetries.delete(deviceId);
      this.connectPresent(device);
    }, reconnectDelayMs(attempt, this.opts.reconnectBackoffMs));
    (timer as { unref?: () => void }).unref?.();
    this.joinRetryTimers.set(deviceId, timer);
  }

  private finishScan(
    state: "idle" | "settled" | "failed",
    error?: string,
  ): DiscoveryScanSnapshot {
    const active = this.scan;
    const snapshot: DiscoveryScanSnapshot = {
      state,
      ...(active?.snapshot.startedAt
        ? { startedAt: active.snapshot.startedAt }
        : {}),
      finishedAt: Date.now(),
      ...(error ? { error } : {}),
    };
    if (state === "settled" || state === "failed") {
      this.lastCompletedAt = snapshot.finishedAt;
      snapshot.lastCompletedAt = this.lastCompletedAt;
    } else if (this.lastCompletedAt) {
      snapshot.lastCompletedAt = this.lastCompletedAt;
    }
    if (active) {
      clearTimeout(active.timer);
      this.scan = undefined;
      active.resolve(snapshot);
    }
    this.transition(snapshot);
    return snapshot;
  }

  private transition(snapshot: DiscoveryScanSnapshot): void {
    this.discoveryState = snapshot;
    this.opts.onDiscoveryStateChanged?.({ ...snapshot });
  }
}
