import {
  initialPeerLink,
  peerLinkAction,
  reducePeerLink,
  type PeerLink,
  type PeerLinkAction,
  type PeerLinkEvent,
} from "./peer-link";

/**
 * The ONE owner of "what is my relationship with each peer".
 *
 * Every app consumes this. Nothing else is allowed to hold the answer: not a set in a discovery
 * loop, not a flag on a stored pairing, not a reactive store. Those were the six writers that
 * disagreed, and a disagreement in this subsystem is invisible - there is no prompt for anyone to
 * notice going missing, so the first symptom is a device that quietly never connects.
 *
 * The service is thin on purpose. The decisions live in the pure reducer next door; this holds the
 * map, enforces the single writer, and tells the host when something changed. It performs no I/O and
 * starts no timers, so it cannot be the source of a race.
 *
 * The host still owns DOING: dialling, storing credentials, drawing rows. It asks `actionFor` what
 * is wanted and reports back what happened, as an event. It never decides.
 */
export interface PeerLinkServiceOptions {
  /** Does this device hold a credential for that peer? Asked once, when a peer is first seen. */
  hasCredential: (deviceId: string) => boolean;
  /**
   * Every transition, with the event that caused it. Silent subsystems are unobservable ones: this
   * is how a wrong state is read rather than guessed at.
   */
  onTransition?: (change: {
    deviceId: string;
    from: PeerLink;
    to: PeerLink;
    event: PeerLinkEvent;
  }) => void;
  /** Called only when the state actually changed, so a host can project it for rendering. */
  onChanged?: (deviceId: string, link: PeerLink) => void;
}

export class PeerLinkService {
  private readonly links = new Map<string, PeerLink>();

  constructor(private readonly options: PeerLinkServiceOptions) {}

  /**
   * What this device believes about one peer.
   *
   * Seeded from storage the first time it is asked, so a relaunch resumes what it knew instead of
   * treating every saved device as a stranger.
   */
  get(deviceId: string): PeerLink {
    const existing = this.links.get(deviceId);
    if (existing) return existing;
    const seeded = initialPeerLink(this.options.hasCredential(deviceId));
    this.links.set(deviceId, seeded);
    return seeded;
  }

  /** The only way any state changes. */
  handle(deviceId: string, event: PeerLinkEvent): PeerLink {
    const from = this.get(deviceId);
    const to = reducePeerLink(from, event);
    this.options.onTransition?.({ deviceId, from, to, event });
    if (to.state === from.state && to.reason === from.reason) return from;
    this.links.set(deviceId, to);
    this.options.onChanged?.(deviceId, to);
    return to;
  }

  /**
   * What the host should do about a peer it can currently see.
   *
   * Asked on every sighting. A repeat sighting of something already in flight answers `wait`, which
   * is what replaced the two in-flight sets discovery used to keep by hand.
   */
  actionFor(deviceId: string): PeerLinkAction {
    return peerLinkAction(this.get(deviceId));
  }

  /** Every peer this service has an opinion about. For projection into a host's store. */
  snapshot(): ReadonlyMap<string, PeerLink> {
    return new Map(this.links);
  }

  /** Drop what is remembered about a peer, e.g. when the user forgets the device entirely. */
  forget(deviceId: string): void {
    this.links.delete(deviceId);
  }
}
