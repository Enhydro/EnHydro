// What each paired device lets through, told to the other side.
//
// Every device knows its own switches. Without this, a page said "Vault sync is on" while the other
// device had Vault off, or its vault locked, and dropped everything in silence: a locked or
// switched-off receiver "takes nothing and says nothing" (vault-sync.ts), and a refused op is simply
// filtered out (receive-policy.ts). Neither side could say which device held it back.
//
// So each device sends every connected peer one small message: per optional category, whether it
// SENDS it and whether it TAKES it from that peer, and whether its vault is open. It carries no data,
// only switches. It is sent on connect and whenever a switch or the vault lock changes, and the last
// one per device is kept, so a device that went away is still described as it last was.
//
// The header projection turns these facts into the one line a page shows, with the step to fix it
// on the device that holds it back. Hosts render it; they do not decide it.

import {
  SYNC_RELEASE_WORKSPACE_CATEGORIES,
  type SyncWorkspaceCategoryId,
} from "./control-center-data";
import { VAULT_SYNC_CATEGORY_ID } from "./vault-sync";

export const PEER_SHARING_STATE_CHANNEL = "sharing_state";
const VERSION = 1;

/** The categories a person can turn off, so the only ones another device can hold back. */
export const PEER_SHARING_CATEGORY_IDS = SYNC_RELEASE_WORKSPACE_CATEGORIES.filter(
  (category) => category.send === "configurable",
).map((category) => category.id) as readonly PeerSharingCategoryId[];

export type PeerSharingCategoryId = Extract<
  SyncWorkspaceCategoryId,
  "notes" | "writing" | "model-settings" | "clipboard" | "vault"
>;

export interface PeerSharingCategoryState {
  /** This device sends the category (its own switch, and any master switch, on). */
  send: boolean;
  /** This device takes the category from the device the message is addressed to. */
  receive: boolean;
}

export interface PeerSharingState {
  v: typeof VERSION;
  categories: Partial<Record<PeerSharingCategoryId, PeerSharingCategoryState>>;
  /** The vault is unlocked on this device right now. */
  vaultOpen: boolean;
  /** When the sender wrote it (sender clock), for "as it last was". */
  at: number;
}

/** The host's own switches, read at send time. */
export interface PeerSharingFacts {
  sends(category: PeerSharingCategoryId): boolean;
  accepts(deviceId: string, category: PeerSharingCategoryId): boolean;
  vaultOpen(): boolean;
}

export function createPeerSharingState(
  facts: PeerSharingFacts,
  deviceId: string,
  now: number = Date.now(),
): PeerSharingState {
  const categories: PeerSharingState["categories"] = {};
  for (const id of PEER_SHARING_CATEGORY_IDS) {
    categories[id] = { send: facts.sends(id), receive: facts.accepts(deviceId, id) };
  }
  return { v: VERSION, categories, vaultOpen: facts.vaultOpen(), at: now };
}

const CATEGORY_IDS: ReadonlySet<string> = new Set(PEER_SHARING_CATEGORY_IDS);

/** A message from another device: anything malformed is ignored, an unknown category is dropped. */
export function parsePeerSharingState(data: unknown): PeerSharingState | null {
  if (!data || typeof data !== "object") return null;
  const raw = data as Record<string, unknown>;
  if (raw.v !== VERSION || typeof raw.vaultOpen !== "boolean") return null;
  if (typeof raw.at !== "number" || !Number.isFinite(raw.at)) return null;
  if (!raw.categories || typeof raw.categories !== "object") return null;
  const categories: PeerSharingState["categories"] = {};
  for (const [id, value] of Object.entries(raw.categories as Record<string, unknown>)) {
    if (!CATEGORY_IDS.has(id) || !value || typeof value !== "object") continue;
    const { send, receive } = value as Record<string, unknown>;
    if (typeof send !== "boolean" || typeof receive !== "boolean") continue;
    categories[id as PeerSharingCategoryId] = { send, receive };
  }
  return { v: VERSION, categories, vaultOpen: raw.vaultOpen, at: raw.at };
}

export interface PeerSharingPeers {
  connectedDeviceIds(): string[];
  /** Send on PEER_SHARING_STATE_CHANNEL of the paired session. */
  send(deviceId: string, state: PeerSharingState): boolean;
}

/**
 * Sends this device's state and keeps the last one each peer sent. One per host, owned by the
 * host's sync lifecycle.
 */
export class PeerSharingStateExchange {
  private readonly states = new Map<string, PeerSharingState>();
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly facts: PeerSharingFacts,
    private readonly peers: PeerSharingPeers,
    private readonly now: () => number = Date.now,
  ) {}

  /** Tell one device, or every connected one, what this device lets through. */
  announce(deviceId?: string): number {
    const targets = deviceId ? [deviceId] : this.peers.connectedDeviceIds();
    let sent = 0;
    for (const id of targets) {
      if (this.peers.send(id, createPeerSharingState(this.facts, id, this.now()))) sent += 1;
    }
    // The local switches changed (or a peer connected): pages re-read the projection either way.
    this.emit();
    return sent;
  }

  /** True when the message was a sharing state (whether or not it parsed). */
  onMessage(deviceId: string, channel: string, data: unknown): boolean {
    if (channel !== PEER_SHARING_STATE_CHANNEL) return false;
    const state = parsePeerSharingState(data);
    if (!state) return true;
    this.states.set(deviceId, state);
    this.emit();
    return true;
  }

  stateOf(deviceId: string): PeerSharingState | undefined {
    return this.states.get(deviceId);
  }

  snapshot(): Record<string, PeerSharingState> {
    return Object.fromEntries(this.states);
  }

  /** A device that was removed: nothing more to say about it. */
  forget(deviceId: string): void {
    if (this.states.delete(deviceId)) this.emit();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}

// ---- the page header --------------------------------------------------------------------------

export interface SyncCategoryHeaderPeer {
  id: string;
  name: string;
  /** The last state this device sent; absent for a device that has not said (an older app). */
  state?: PeerSharingState;
  /** This device's own receive rule for that device and the category. */
  acceptedHere: boolean;
}

export type SyncCategoryHeaderKind =
  /** Nothing paired: the step is to pair a device. */
  | "unpaired"
  /** This device does not send it: the step is to turn it on here. */
  | "off_here"
  /** This device refuses it from a paired device: the step is Receiving, here. */
  | "refused_here"
  /** The other device does not send it, or does not take it from here: the step is there. */
  | "off_there"
  /** Vault only: the other device's vault is locked. */
  | "locked_there"
  | "on";

export interface SyncCategoryHeader {
  kind: SyncCategoryHeaderKind;
  /** The one line, for the button's name and tooltip. */
  label: string;
  /** The same in two or three words, for a header that shows text. */
  short: string;
  /** The step, when it is not obvious from the label. */
  hint?: string;
  /** The device the line is about, when it is about one. */
  deviceId?: string;
}

export interface SyncCategoryHeaderInput {
  category: PeerSharingCategoryId;
  /** This device sends the category (its own switch and any master switch). */
  sendsHere: boolean;
  peers: readonly SyncCategoryHeaderPeer[];
}

const CATEGORY_LABEL = new Map<string, string>(
  SYNC_RELEASE_WORKSPACE_CATEGORIES.map((category) => [category.id, category.label]),
);

export const peerSharingCategoryLabel = (category: PeerSharingCategoryId): string =>
  CATEGORY_LABEL.get(category) ?? category;

/**
 * The line a page that syncs shows in its header. The first thing that holds the category back
 * wins: nothing paired, then this device, then the other device. Several devices: the first that
 * holds it back is named, since fixing that one is the next step either way.
 */
export function projectSyncCategoryHeader(input: SyncCategoryHeaderInput): SyncCategoryHeader {
  const label = peerSharingCategoryLabel(input.category);
  const lower = label.toLowerCase();
  if (input.peers.length === 0) {
    return { kind: "unpaired", label: `Pair a device to sync ${lower}`, short: "Pair a device" };
  }
  if (!input.sendsHere) {
    return {
      kind: "off_here",
      label: `${label} sync is off on this device`,
      short: "Turn on sync",
      hint: `Turn it on to sync ${lower} with ${namesOf(input.peers)}.`,
    };
  }
  for (const peer of input.peers) {
    if (!peer.acceptedHere) {
      return {
        kind: "refused_here",
        label: `${label} from ${peer.name} is off here`,
        short: `Off from ${peer.name}`,
        hint: `Allow ${lower} from ${peer.name} in Sync sharing, Receiving.`,
        deviceId: peer.id,
      };
    }
    const there = peer.state?.categories[input.category];
    if (there && (!there.send || !there.receive)) {
      return {
        kind: "off_there",
        label: `${label} sync is off on ${peer.name}`,
        short: `Off on ${peer.name}`,
        hint: there.send
          ? `On ${peer.name}, allow ${lower} from this device in Sync sharing, Receiving.`
          : `On ${peer.name}, turn on ${label} in Sync sharing.`,
        deviceId: peer.id,
      };
    }
    if (input.category === VAULT_SYNC_CATEGORY_ID && peer.state && !peer.state.vaultOpen) {
      return {
        kind: "locked_there",
        label: `Open your vault on ${peer.name} to sync`,
        short: `Locked on ${peer.name}`,
        hint: "Vault items move while the vault is open on both devices.",
        deviceId: peer.id,
      };
    }
  }
  return {
    kind: "on",
    label: `${label} sync is on`,
    short: "Sync on",
    hint: `Syncs with ${namesOf(input.peers)}.`,
  };
}

const namesOf = (peers: readonly SyncCategoryHeaderPeer[]): string =>
  peers.length === 1
    ? peers[0].name
    : peers.length === 2
      ? `${peers[0].name} and ${peers[1].name}`
      : `${peers[0].name} and ${peers.length - 1} other devices`;
