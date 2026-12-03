/**
 * What this device's relationship with ONE peer is, and what to do about it next.
 *
 * Before this, that relationship was inferred from six places that each held part of it: a stored
 * pairing state, a "manually disconnected" set, a "connected" set, the screen's own device list, and
 * two in-flight sets inside discovery. Nothing owned it, so nothing could be reasoned about. The
 * failure that made it visible: a phone held a credential its peer had forgotten, so it resumed,
 * was refused, and resumed again - 248 times - while the screen said "Needs repair" and no path
 * existed that would repair it. Every part was individually correct.
 *
 * So this module owns the fact, and it is deliberately BORING:
 *
 * - Pure. No timers, no I/O, no promises. The same state and the same event always give the same
 *   result, which is the whole of what "not flaky" means here.
 * - Total. Every state answers every event. An event that changes nothing returns the same state
 *   rather than falling through a condition nobody wrote.
 * - Separate from doing. `reducePeerLink` decides what is TRUE; `peerLinkAction` decides what to DO.
 *   A caller that mixes them is how the in-flight sets appeared in the first place.
 *
 * The owning service keeps one of these per peer and is the only writer. Reactive stores project it
 * for rendering; they never hold it.
 */

import type { SyncManagedDeviceState } from "./control-center";
import type { MeshAdmissionRefusal } from "./mesh-admission";

export type PeerLinkState =
  /** No credential for this peer. A licensed device may still join silently. */
  | "unpaired"
  /** A credential this device believes in. Resume is the right move. */
  | "trusted"
  /** A resume is in flight. Nothing else may start one. */
  | "resuming"
  /**
   * The peer answered `unknown_device`: it does not hold the other half.
   *
   * The credential is NOT deleted. A peer still starting up answers the same way, and deleting would
   * cost the user their pairing code for a peer that was merely slow. It is only unusable for RESUME,
   * which is what lets the silent join run and replace it.
   */
  | "disowned"
  /** A silent join is in flight. Nothing else may start one. */
  | "rejoining"
  /** A live session that has proved it holds the secret. */
  | "connected"
  /** The user switched this peer off here. Their choice outranks every automatic recovery. */
  | "paused"
  /** The licence refused it. Recorded with the refusal, because the three reasons read differently. */
  | "barred";

export type PeerLinkEvent =
  | { type: "discovered" }
  | { type: "lost" }
  | { type: "resume_started" }
  /** `reason` is the peer's own word, e.g. `unknown_device`, or the transport's when it failed. */
  | { type: "resume_failed"; reason: string }
  | { type: "join_started" }
  | { type: "join_refused"; refusal: MeshAdmissionRefusal }
  /**
   * A join could not be carried out - the dial failed, the socket dropped, the peer never answered.
   *
   * Separate from `join_refused`, which is a VERDICT: the peer or the licence said no. A network that
   * failed says nothing about whether this peer would have us, so it must leave the relationship
   * exactly where it was and let the next sighting try again. Folding the two together is how a
   * refused connection came to be treated as a refusal, which is a durable answer to a temporary
   * problem.
   */
  | { type: "join_failed"; reason: string }
  /** A frame arrived that only the holder of the secret could have sent. */
  | { type: "authenticated" }
  | { type: "disconnected" }
  | { type: "revoked" }
  | { type: "user_connect" }
  | { type: "user_disconnect" }
  /** A pairing was committed to storage - the credential is new, so any past verdict is void. */
  | { type: "credential_stored" }
  | { type: "credential_forgotten" }
  /**
   * Keygen answered, and the roster is not what it was.
   *
   * The reason every refusal here is temporary. Keygen's machines are the only durable authority on
   * membership, so a local "no" that outlived Keygen changing its mind would be a second authority -
   * and the device it kept out would never be retried, because a barred peer asks for nothing.
   */
  | { type: "roster_changed" };

export interface PeerLink {
  state: PeerLinkState;
  /** Why it is in this state, in the words that caused it. For the log and the screen. */
  reason?: string;
}

/** What the owning service should do next. Read from the state; never decided beside it. */
export type PeerLinkAction =
  /** Dial and resume with the stored credential. */
  | "resume"
  /** Dial and pair with no code, through mesh admission. */
  | "join"
  /** Something is already in flight, or the peer is not here. Do nothing. */
  | "wait";

export const initialPeerLink = (hasCredential: boolean): PeerLink => ({
  state: hasCredential ? "trusted" : "unpaired",
});

/**
 * The whole machine.
 *
 * Written as one switch over the EVENT rather than over the state, because the events that mean the
 * same thing everywhere - the user's choice, a revocation, a fresh credential - are then stated once
 * instead of repeated in every state's branch, which is exactly the duplication that made the old
 * conditions disagree with each other.
 */
export function reducePeerLink(
  link: PeerLink,
  event: PeerLinkEvent,
): PeerLink {
  switch (event.type) {
    // --- Facts that outrank whatever is in flight -------------------------------------------
    case "revoked":
      return { state: "barred", reason: "revoked" };

    case "user_disconnect":
      return { state: "paused", reason: "user_disconnect" };

    case "credential_forgotten":
      return { state: "unpaired" };

    // A pairing just succeeded and was stored, so every earlier verdict about the old credential is
    // about a credential that no longer exists.
    case "credential_stored":
      return { state: "trusted" };

    // Keygen has spoken again, so no local refusal may stand on the old answer. A device readmitted
    // to the licence must be retried, and it never would be while it sat barred. What the user chose
    // is not a licence verdict and survives.
    case "roster_changed":
      if (link.state === "barred") {
        return { state: "unpaired", reason: "roster_changed" };
      }
      // These refusals already leave the peer unpaired so that a later discovery can retry it. A
      // roster refresh must still create a transition: discovery is edge-triggered, and the peer can
      // remain visible without producing another edge. The orchestrator uses this transition to
      // reconsider the address it already has.
      if (
        link.state === "unpaired" &&
        (link.reason === "at_capacity" ||
          link.reason === "roster_stale" ||
          link.reason === "no_mesh_secret")
      ) {
        return { state: "unpaired", reason: "roster_changed" };
      }
      return link;

    case "authenticated":
      return { state: "connected" };

    // --- The user's hand ---------------------------------------------------------------------
    case "user_connect":
      // Asking for a device explicitly clears a pause and a bar alike: the roster is consulted again
      // on the attempt itself, so refusing here would refuse on a stale reason.
      return link.state === "connected"
        ? link
        : { state: link.state === "unpaired" ? "unpaired" : "trusted" };

    // --- Discovery ----------------------------------------------------------------------------
    case "discovered":
      // Discovery reports presence. It never revises a verdict, and it must never restart something
      // already running.
      return link;

    case "lost":
      // Presence ended. An in-flight attempt is over with it; a stored verdict survives, because
      // losing sight of a peer says nothing about whether its credential is good.
      if (link.state === "resuming") return { state: "trusted" };
      if (link.state === "rejoining") {
        return { state: "unpaired", reason: "lost" };
      }
      // A live session is the heartbeat's to end, not mDNS's: a lost sighting of a connected peer
      // marked it not-connected while it still synced.
      return link;

    // --- Attempts -----------------------------------------------------------------------------
    case "resume_started":
      return link.state === "trusted" ? { state: "resuming" } : link;

    case "join_started":
      return link.state === "unpaired" || link.state === "disowned"
        ? { state: "rejoining", reason: link.reason }
        : link;

    case "resume_failed":
      // The user can pause a saved row while its old resume is still settling. That late result is
      // about the attempt that the user just cancelled; it must not undo the newer user decision.
      if (link.state === "paused") return link;
      // The peer's own answer is the only one that condemns the credential. Anything else - a dropped
      // link, a refused connection - says the network failed, not that the pairing did, and throwing
      // a good credential away on that would cost the user their code every time a phone left the room.
      return event.reason === "unknown_device"
        ? { state: "disowned", reason: event.reason }
        : { state: "trusted", reason: event.reason };

    case "join_failed":
      // As above, a cancelled background join may report its transport failure after Disconnect.
      // Paused is the user's latest intent and outranks that stale completion.
      if (link.state === "paused") return link;
      // Back to where it started, ready for the next sighting. A join is only ever attempted from
      // `unpaired` or `disowned`, and which one it was still matters: a peer that disowned our
      // credential has not stopped having done so because the dial failed.
      return link.state === "rejoining"
        ? { state: link.reason === "unknown_device" ? "disowned" : "unpaired", reason: event.reason }
        : link;

    case "join_refused":
      // `at_capacity` and `roster_stale` are about this MOMENT, not about the peer: a freed seat or a
      // reachable licence server changes the answer, so they must not become a durable bar.
      return event.refusal === "at_capacity" ||
        event.refusal === "roster_stale" ||
        event.refusal === "no_mesh_secret"
        ? { state: "unpaired", reason: event.refusal }
        : { state: "barred", reason: event.refusal };

    case "disconnected":
      if (link.state === "paused") return link;
      return link.state === "connected"
        ? { state: "trusted" }
        : link.state === "resuming" || link.state === "rejoining"
          ? { state: "trusted", reason: "disconnected" }
          : link;
  }
}

/**
 * What to do about a peer that is present right now.
 *
 * Only ever asked about a peer discovery can see. A state that means "not now" answers `wait`, so a
 * caller needs no condition of its own - which is what stopped the in-flight bookkeeping leaking back
 * out into two more sets.
 */
export function peerLinkAction(link: PeerLink): PeerLinkAction {
  switch (link.state) {
    case "trusted":
      return "resume";
    case "unpaired":
    case "disowned":
      return "join";
    case "resuming":
    case "rejoining":
    case "connected":
    case "paused":
    case "barred":
      return "wait";
  }
}

/**
 * How a relationship reads on a screen, given whether the peer is present right now.
 *
 * A PROJECTION, and the only one. Each host derived this itself - mobile from a "manually
 * disconnected" set, desktop from a stored flag and a live-session lookup - so the same relationship
 * was described differently on each screen, and "Needs repair" appeared for a peer with nothing wrong
 * with its credential.
 *
 * Presence is a second input on purpose: the machine deliberately does not track it, because being out
 * of sight says nothing about whether a credential is good. Only the SCREEN needs to tell "away" from
 * "here and idle", so only the screen's projection asks.
 *
 * `paused` reads as available, not offline: the peer is reachable and the user simply switched it off
 * here, so offering "repair" for it would tell them to fix a choice they made.
 */
export function peerLinkStatus(
  link: PeerLink,
  present: boolean,
): SyncManagedDeviceState {
  switch (link.state) {
    case "connected":
      return "connected";
    case "barred":
      return link.reason === "revoked" ? "revocation_pending" : "needs_repair";
    case "disowned":
      // The peer threw its half away. This is the one state a repair actually repairs.
      return "needs_repair";
    case "paused":
      return "available";
    case "unpaired":
    case "trusted":
    case "resuming":
    case "rejoining":
      return present ? "available" : "offline";
  }
}
