// The Vault across paired devices.
//
// No op-log and no file transfer: a vault item is a secret, and the op-log and the file staging
// area both keep what they carry on disk in the clear. Vault items only ever travel inside the
// paired, end-to-end encrypted session (its own app channel) and only ever rest inside each
// device's own sealed vault. Nothing here persists anything.
//
// The exchange, per connected peer:
// - A device whose vault is open (and whose Vault switch is on) sends a MANIFEST: one stamp per item
//   it knows, live or deleted ([id, modifiedAt, deleted]) and no secret.
// - A device that receives a manifest sends back every item it holds that is newer than the stamp it
//   saw (or that the sender lacks), and, when asked, its own manifest so the exchange runs both ways.
// - A device that receives items keeps, per item, whichever version wins (last writer wins by
//   modified time; a deletion is a tombstone and wins a tie), and writes the winners into its vault.
// A locked vault takes part in nothing. When it opens it announces itself, and anything it missed
// while locked arrives then: the "queue" is the peers' own vaults, never a copy of the secrets.
//
// An item marked "This device only" takes part in nothing either: it is never in a manifest or an
// items message, and no peer version ever replaces it. The mark is local and never travels. Turning
// it off makes the item an ordinary one again, so it syncs on the next announce.
import nacl from "tweetnacl";
import { decodeBase64, decodeUTF8, encodeBase64, encodeUTF8 } from "./crypto/nacl-util";

export const VAULT_CHANNEL = "vault";
/** The Devices row (and receive category) that governs vault items. */
export const VAULT_SYNC_CATEGORY_ID = "vault";

/** Largest single string (a secure note body is the largest legitimate value). */
export const VAULT_SYNC_MAX_STRING = 1_000_000;
/** Largest list (urls; records per message; stamps per manifest). */
export const VAULT_SYNC_MAX_LIST = 100_000;
/** Target size of one items message. One item larger than this travels alone. */
export const VAULT_SYNC_BATCH_BYTES = 512 * 1024;
/** A clock this far ahead is wrong, and its edits would win every conflict forever. */
export const VAULT_SYNC_MAX_FUTURE_SKEW_MS = 24 * 60 * 60 * 1000;

// ---- items -------------------------------------------------------------------------------------

/** The item kinds that travel. Desktop SSH keys and stored files stay on the device that has them. */
export const VAULT_SYNC_ITEM_KINDS = ["login", "note", "card", "identity", "authenticator"] as const;
export type VaultSyncItemKind = (typeof VAULT_SYNC_ITEM_KINDS)[number];

interface VaultSyncItemBase {
  title: string;
  /** Folder path, e.g. "Work/Email". Absent = no folder. */
  folder?: string;
  favorite?: boolean;
}

export interface VaultSyncLogin extends VaultSyncItemBase {
  kind: "login";
  urls: string[];
  username: string;
  password: string;
  /** Base32 TOTP secret or otpauth:// URI. */
  totpSecret?: string;
  notes?: string;
}

export interface VaultSyncNote extends VaultSyncItemBase {
  kind: "note";
  body: string;
}

export interface VaultSyncCard extends VaultSyncItemBase {
  kind: "card";
  cardholder: string;
  /** Digits only (may be empty or only the last four, as desktop allows). */
  number: string;
  expMonth: number;
  expYear: number;
  cvv: string;
  brand?: string;
}

export const VAULT_SYNC_IDENTITY_FIELDS = [
  "fullName",
  "email",
  "phone",
  "address1",
  "address2",
  "city",
  "region",
  "postalCode",
  "country",
] as const;

export interface VaultSyncIdentity extends VaultSyncItemBase {
  kind: "identity";
  fullName: string;
  email: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  company?: string;
}

export interface VaultSyncAuthenticator extends VaultSyncItemBase {
  kind: "authenticator";
  issuer: string;
  account: string;
  totpSecret: string;
  urls: string[];
}

/** The same item shape the browser extension and the desktop bridge already speak. */
export type VaultSyncItem =
  | VaultSyncLogin
  | VaultSyncNote
  | VaultSyncCard
  | VaultSyncIdentity
  | VaultSyncAuthenticator;

type Obj = Record<string, unknown>;

const asObject = (v: unknown): Obj | null =>
  typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Obj) : null;
const isString = (v: unknown): v is string => typeof v === "string" && v.length <= VAULT_SYNC_MAX_STRING;
const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

/** undefined when absent, null when present but wrong. */
function optionalString(o: Obj, key: string): string | undefined | null {
  const v = o[key];
  if (v === undefined) return undefined;
  return isString(v) ? v : null;
}

function strings(o: Obj, keys: readonly string[]): Record<string, string> | null {
  const out: Record<string, string> = {};
  for (const key of keys) {
    const v = o[key];
    if (!isString(v)) return null;
    out[key] = v;
  }
  return out;
}

function urlList(v: unknown): string[] | null {
  if (!Array.isArray(v) || v.length > 1_000) return null;
  return v.every(isString) ? [...v] : null;
}

const opt = <K extends string, V>(key: K, v: V | undefined): { [P in K]?: V } =>
  (v === undefined ? {} : { [key]: v }) as { [P in K]?: V };

function parseBase(o: Obj): VaultSyncItemBase | null {
  const folder = optionalString(o, "folder");
  const favorite = o.favorite;
  if (!isString(o.title) || folder === null) return null;
  if (favorite !== undefined && typeof favorite !== "boolean") return null;
  return { title: o.title, ...opt("folder", folder), ...opt("favorite", favorite) };
}

const ITEM_PARSERS: { [K in VaultSyncItemKind]: (o: Obj, base: VaultSyncItemBase) => VaultSyncItem | null } = {
  login(o, base) {
    const urls = urlList(o.urls);
    const s = strings(o, ["username", "password"]);
    const totpSecret = optionalString(o, "totpSecret");
    const notes = optionalString(o, "notes");
    if (!urls || !s || totpSecret === null || notes === null) return null;
    return {
      kind: "login",
      ...base,
      urls,
      username: s.username!,
      password: s.password!,
      ...opt("totpSecret", totpSecret),
      ...opt("notes", notes),
    };
  },
  note(o, base) {
    return isString(o.body) ? { kind: "note", ...base, body: o.body } : null;
  },
  card(o, base) {
    const s = strings(o, ["cardholder", "number", "cvv"]);
    const brand = optionalString(o, "brand");
    if (!s || brand === null) return null;
    if (!/^\d{0,19}$/.test(s.number!) || !/^\d{0,4}$/.test(s.cvv!)) return null;
    if (!isInt(o.expMonth, 1, 12) || !isInt(o.expYear, 1900, 9999)) return null;
    return {
      kind: "card",
      ...base,
      cardholder: s.cardholder!,
      number: s.number!,
      expMonth: o.expMonth,
      expYear: o.expYear,
      cvv: s.cvv!,
      ...opt("brand", brand),
    };
  },
  identity(o, base) {
    const s = strings(o, VAULT_SYNC_IDENTITY_FIELDS);
    const company = optionalString(o, "company");
    if (!s || company === null) return null;
    return {
      kind: "identity",
      ...base,
      fullName: s.fullName!,
      email: s.email!,
      phone: s.phone!,
      address1: s.address1!,
      address2: s.address2!,
      city: s.city!,
      region: s.region!,
      postalCode: s.postalCode!,
      country: s.country!,
      ...opt("company", company),
    };
  },
  authenticator(o, base) {
    const urls = urlList(o.urls);
    const s = strings(o, ["issuer", "account", "totpSecret"]);
    if (!urls || !s || !s.totpSecret!.trim()) return null;
    return {
      kind: "authenticator",
      ...base,
      issuer: s.issuer!,
      account: s.account!,
      totpSecret: s.totpSecret!,
      urls,
    };
  },
};

/**
 * Admit an item. Rebuilt field by field, so nothing unvalidated (and no unknown field) is ever kept;
 * null for an unknown kind or any malformed field.
 */
export function parseVaultSyncItem(value: unknown): VaultSyncItem | null {
  const o = asObject(value);
  if (!o) return null;
  const kind = VAULT_SYNC_ITEM_KINDS.find((k) => k === o.kind);
  const base = parseBase(o);
  if (!kind || !base) return null;
  return ITEM_PARSERS[kind](o, base);
}

/** One spelling per item (sorted keys), for equality and the tie-break. */
export function canonicalVaultSyncItem(item: VaultSyncItem): string {
  const entries = Object.entries(item as unknown as Obj)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return JSON.stringify(Object.fromEntries(entries));
}

// ---- ids and times -----------------------------------------------------------------------------

/**
 * An item id is a KDBX uuid as KeePass spells it: 16 bytes, base64. Desktop entries already have one,
 * so the same item has the same id on every device and the desktop keeps its own ids.
 */
export function isVaultSyncId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9+/]{21}[AQgw]==$/.test(value);
}

export function newVaultSyncId(): string {
  return encodeBase64(nacl.randomBytes(16));
}

/**
 * Item times travel in whole seconds: KDBX stores whole seconds, so a millisecond time would read
 * back older than it was sent and the same edit would look new on every exchange.
 */
export function vaultSyncTime(ms: number): number {
  return Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1000) * 1000 : 0;
}

const validTime = (v: unknown, now: number): v is number =>
  typeof v === "number" &&
  Number.isSafeInteger(v) &&
  v >= 0 &&
  v % 1000 === 0 &&
  v <= now + VAULT_SYNC_MAX_FUTURE_SKEW_MS;

// ---- records and the merge rule ----------------------------------------------------------------

export type VaultSyncRecord =
  | {
      id: string;
      modifiedAt: number;
      deleted: false;
      item: VaultSyncItem;
      /** "This device only": local, never sent, never replaced by a peer. Never on the wire. */
      deviceOnly?: true;
    }
  /**
   * A tombstone: the item was deleted at `modifiedAt`. A device-only one records a delete made here
   * only: never sent, and it keeps a copy another device still holds from coming back.
   */
  | { id: string; modifiedAt: number; deleted: true; deviceOnly?: true };

/** What this device knows about one item: no secret, only which version it holds. */
export interface VaultSyncStamp {
  id: string;
  modifiedAt: number;
  deleted: boolean;
  /** Kept on this device only: left out of every manifest, and never taken from a peer. */
  deviceOnly?: true;
}

export const vaultSyncStamp = (record: VaultSyncRecord): VaultSyncStamp => ({
  id: record.id,
  modifiedAt: record.modifiedAt,
  deleted: record.deleted,
  ...(isVaultSyncDeviceOnly(record) ? { deviceOnly: true as const } : {}),
});

/** True when the item (or its deletion) stays on this device and takes no part in sync. */
export const isVaultSyncDeviceOnly = (value: { deviceOnly?: unknown }): boolean => value.deviceOnly === true;

/** What a peer may know about: every stamp except the device-only ones. */
export const vaultSyncSharedStamps = (stamps: readonly VaultSyncStamp[]): VaultSyncStamp[] =>
  stamps.filter((stamp) => !isVaultSyncDeviceOnly(stamp));

function parseRecord(value: unknown, now: number, keepDeviceOnly: boolean): VaultSyncRecord | null {
  const o = asObject(value);
  if (!o || !isVaultSyncId(o.id) || !validTime(o.modifiedAt, now)) return null;
  const deviceOnly = keepDeviceOnly && o.deviceOnly === true ? { deviceOnly: true as const } : {};
  if (o.deleted === true) return { id: o.id, modifiedAt: o.modifiedAt, deleted: true, ...deviceOnly };
  if (o.deleted !== false) return null;
  const item = parseVaultSyncItem(o.item);
  if (!item) return null;
  return { id: o.id, modifiedAt: o.modifiedAt, deleted: false, item, ...deviceOnly };
}

/**
 * Admit one record from a peer. `now` bounds how far ahead a sender's clock may be. A peer cannot
 * mark anything device-only here: the mark is dropped.
 */
export function parseVaultSyncRecord(value: unknown, now = Date.now()): VaultSyncRecord | null {
  return parseRecord(value, now, false);
}

/** The record as it may leave this device: device-only items never do. */
function wireRecord(record: VaultSyncRecord): VaultSyncRecord | null {
  if (isVaultSyncDeviceOnly(record)) return null;
  if (record.deleted) return { id: record.id, modifiedAt: record.modifiedAt, deleted: true };
  return { id: record.id, modifiedAt: record.modifiedAt, deleted: false, item: record.item };
}

/**
 * Which of two versions of the same item wins, from the stamps alone: later wins; at the same second a
 * deletion wins. 0 means the stamps cannot tell them apart.
 */
export function compareVaultSyncStamps(a: VaultSyncStamp, b: VaultSyncStamp): number {
  if (a.modifiedAt !== b.modifiedAt) return a.modifiedAt - b.modifiedAt;
  if (a.deleted !== b.deleted) return a.deleted ? 1 : -1;
  return 0;
}

/**
 * The whole rule. Positive when `a` wins. Two live versions saved in the same second compare by
 * content, so every device picks the same one and they converge; 0 means they are the same item.
 */
export function compareVaultSyncRecords(a: VaultSyncRecord, b: VaultSyncRecord): number {
  const byStamp = compareVaultSyncStamps(a, b);
  if (byStamp !== 0 || a.deleted || b.deleted) return byStamp;
  const ca = canonicalVaultSyncItem(a.item);
  const cb = canonicalVaultSyncItem(b.item);
  return ca === cb ? 0 : ca > cb ? 1 : -1;
}

/** The ids a peer needs from us: everything it lacks, or holds in an older version. Never a device-only item. */
export function vaultSyncIdsToSend(
  local: readonly VaultSyncStamp[],
  remote: readonly VaultSyncStamp[],
): string[] {
  const theirs = new Map(remote.map((stamp) => [stamp.id, stamp] as const));
  return vaultSyncSharedStamps(local)
    .filter((stamp) => {
      const their = theirs.get(stamp.id);
      return !their || compareVaultSyncStamps(stamp, their) > 0;
    })
    .map(({ id }) => id);
}

/**
 * Which received records to write: per id, the best received version, and only where it beats what
 * this device holds. A record equal to the local one changes nothing and is not written. A device-only
 * item here is never replaced, whatever the peer sends.
 */
export function vaultSyncWinners(
  local: ReadonlyMap<string, VaultSyncRecord>,
  incoming: readonly VaultSyncRecord[],
): VaultSyncRecord[] {
  const best = new Map<string, VaultSyncRecord>();
  for (const record of incoming) {
    const seen = best.get(record.id);
    if (!seen || compareVaultSyncRecords(record, seen) > 0) best.set(record.id, record);
  }
  return [...best.values()].filter((record) => {
    const mine = local.get(record.id);
    if (mine && isVaultSyncDeviceOnly(mine)) return false;
    return !mine || compareVaultSyncRecords(record, mine) > 0;
  });
}

/** Fold a peer's records into a record list (the phone's whole vault is such a list). */
export function mergeVaultSyncRecords(
  current: readonly VaultSyncRecord[],
  incoming: readonly VaultSyncRecord[],
): VaultSyncRecord[] {
  const byId = new Map(current.map((record) => [record.id, record] as const));
  for (const winner of vaultSyncWinners(byId, incoming)) byId.set(winner.id, winner);
  return [...byId.values()];
}

/**
 * Write edits made on this device into a record list. A local edit always lands (device-only marks
 * included); the merge rule is only for what peers send.
 */
export function putVaultSyncRecords(
  current: readonly VaultSyncRecord[],
  changes: readonly VaultSyncRecord[],
): VaultSyncRecord[] {
  const byId = new Map(current.map((record) => [record.id, record] as const));
  for (const change of changes) byId.set(change.id, change);
  return [...byId.values()];
}

/**
 * Mark an item "This device only", or make it ordinary again. The changes to write, in order.
 *
 * Turning it on with `removeElsewhere` also deletes the copies paired devices already hold: the item
 * keeps living here under a fresh id, and its old id becomes a tombstone that syncs as any deletion.
 * Without it, the other devices keep their copy, and nothing they do to it reaches this one.
 * Turning it off is an edit, so this version syncs again and wins.
 */
export function setVaultSyncDeviceOnly(
  record: Extract<VaultSyncRecord, { deleted: false }>,
  deviceOnly: boolean,
  options: { removeElsewhere?: boolean; now?: number; newId?: string } = {},
): VaultSyncRecord[] {
  const at = vaultSyncTime(options.now ?? Date.now());
  const modifiedAt = record.modifiedAt >= at ? record.modifiedAt + 1000 : at;
  const base = { id: record.id, modifiedAt, deleted: false as const, item: record.item };
  if (!deviceOnly) return [base];
  if (!options.removeElsewhere) return [{ ...base, deviceOnly: true }];
  const id = options.newId ?? newVaultSyncId();
  return [
    { ...base, id, deviceOnly: true },
    { id: record.id, modifiedAt, deleted: true },
  ];
}

// ---- wire --------------------------------------------------------------------------------------

export interface VaultSyncManifestMessage {
  t: "manifest";
  v: 1;
  /** Ask the receiver for its own manifest, so items newer there come back too. */
  ask: boolean;
  /** [id, modifiedAt, 1 when deleted else 0] */
  stamps: Array<[string, number, 0 | 1]>;
}

export interface VaultSyncItemsMessage {
  t: "items";
  v: 1;
  records: VaultSyncRecord[];
}

export type VaultSyncMessage = VaultSyncManifestMessage | VaultSyncItemsMessage;

/** A manifest never lists a device-only item. */
export function createVaultSyncManifest(stamps: readonly VaultSyncStamp[], ask: boolean): VaultSyncManifestMessage {
  return {
    t: "manifest",
    v: 1,
    ask,
    stamps: vaultSyncSharedStamps(stamps).map((s) => [s.id, s.modifiedAt, s.deleted ? 1 : 0]),
  };
}

const byteLength = (value: unknown): number => decodeUTF8(JSON.stringify(value)).byteLength;

/** Records split into messages of about `budget` bytes each, in order. Device-only items are left out. */
export function createVaultSyncItemsMessages(
  records: readonly VaultSyncRecord[],
  budget = VAULT_SYNC_BATCH_BYTES,
): VaultSyncItemsMessage[] {
  const messages: VaultSyncItemsMessage[] = [];
  let batch: VaultSyncRecord[] = [];
  let size = 0;
  for (const record of records.map(wireRecord).filter((r): r is VaultSyncRecord => r !== null)) {
    const recordSize = byteLength(record);
    if (batch.length > 0 && size + recordSize > budget) {
      messages.push({ t: "items", v: 1, records: batch });
      batch = [];
      size = 0;
    }
    batch.push(record);
    size += recordSize;
  }
  if (batch.length > 0) messages.push({ t: "items", v: 1, records: batch });
  return messages;
}

/**
 * Admit a message from a peer. A malformed manifest is dropped whole; a malformed record is dropped
 * on its own, so one bad item does not hold back the rest.
 */
export function parseVaultSyncMessage(value: unknown, now = Date.now()): VaultSyncMessage | null {
  const o = asObject(value);
  if (!o || o.v !== 1) return null;
  if (o.t === "manifest") {
    if (typeof o.ask !== "boolean" || !Array.isArray(o.stamps) || o.stamps.length > VAULT_SYNC_MAX_LIST) {
      return null;
    }
    const stamps: Array<[string, number, 0 | 1]> = [];
    for (const raw of o.stamps) {
      if (!Array.isArray(raw) || raw.length !== 3) return null;
      const [id, modifiedAt, deleted] = raw as unknown[];
      if (!isVaultSyncId(id) || !validTime(modifiedAt, now) || (deleted !== 0 && deleted !== 1)) return null;
      stamps.push([id, modifiedAt, deleted]);
    }
    return { t: "manifest", v: 1, ask: o.ask, stamps };
  }
  if (o.t === "items") {
    if (!Array.isArray(o.records) || o.records.length > VAULT_SYNC_MAX_LIST) return null;
    const records = o.records
      .map((record) => parseVaultSyncRecord(record, now))
      .filter((record): record is VaultSyncRecord => record !== null);
    return { t: "items", v: 1, records };
  }
  return null;
}

export const vaultSyncManifestStamps = (message: VaultSyncManifestMessage): VaultSyncStamp[] =>
  message.stamps.map(([id, modifiedAt, deleted]) => ({ id, modifiedAt, deleted: deleted === 1 }));

// ---- the exchange ------------------------------------------------------------------------------

/** One device's vault, as the exchange sees it. Every call happens only while `active()` is true. */
export interface VaultSyncStore {
  /** The Vault switch is on AND the vault is open on this device. */
  active(): boolean;
  stamps(): Promise<VaultSyncStamp[]>;
  /** The records this device holds for these ids (unknown ids are left out). */
  records(ids: readonly string[]): Promise<VaultSyncRecord[]>;
  /** Write winners into the vault. Each already beats what the device holds. */
  apply(records: readonly VaultSyncRecord[]): Promise<void>;
}

export interface VaultSyncPeers {
  connectedDeviceIds(): string[];
  /** The receive rule for this device and the vault category. */
  accepts(deviceId: string): boolean;
  send(deviceId: string, message: VaultSyncMessage): boolean;
}

export interface VaultSyncOutcome {
  /** Items written into this vault. */
  applied: number;
  /** Items sent to the peer. */
  sent: number;
}

const NOTHING: VaultSyncOutcome = { applied: 0, sent: 0 };

/**
 * The exchange both hosts run. One message at a time, so an apply never interleaves with the
 * manifest it answers.
 */
export class VaultSyncCoordinator {
  private chain: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly store: VaultSyncStore,
    private readonly peers: VaultSyncPeers,
    private readonly options: { now?: () => number; batchBytes?: number } = {},
  ) {}

  /**
   * Tell peers what this vault holds and ask for theirs: on unlock, on connect, after a local edit,
   * and when the switch turns on. With no device id, every connected peer.
   */
  announce(deviceId?: string): Promise<number> {
    return this.serial(async () => {
      if (!this.store.active()) return 0;
      const targets = (deviceId ? [deviceId] : this.peers.connectedDeviceIds()).filter((id) =>
        this.peers.accepts(id),
      );
      if (targets.length === 0) return 0;
      const manifest = createVaultSyncManifest(await this.store.stamps(), true);
      return targets.filter((id) => this.peers.send(id, manifest)).length;
    });
  }

  onMessage(deviceId: string, data: unknown): Promise<VaultSyncOutcome> {
    return this.serial(async () => {
      // A locked vault, or a switched-off one, takes nothing and says nothing. It announces itself
      // when it opens, and gets then whatever it missed.
      if (!this.store.active() || !this.peers.accepts(deviceId)) return NOTHING;
      const message = parseVaultSyncMessage(data, this.now());
      if (!message) return NOTHING;
      if (message.t === "manifest") return this.answer(deviceId, message);
      return { applied: await this.take(message.records), sent: 0 };
    });
  }

  private async answer(deviceId: string, manifest: VaultSyncManifestMessage): Promise<VaultSyncOutcome> {
    const local = await this.store.stamps();
    const ids = vaultSyncIdsToSend(local, vaultSyncManifestStamps(manifest));
    let sent = 0;
    if (ids.length > 0) {
      const records = await this.store.records(ids);
      for (const message of createVaultSyncItemsMessages(records, this.options.batchBytes)) {
        if (!this.peers.send(deviceId, message)) break;
        sent += message.records.length;
      }
    }
    if (manifest.ask) this.peers.send(deviceId, createVaultSyncManifest(local, false));
    return { applied: 0, sent };
  }

  private async take(incoming: readonly VaultSyncRecord[]): Promise<number> {
    if (incoming.length === 0) return 0;
    const ids = [...new Set(incoming.map(({ id }) => id))];
    const local = new Map((await this.store.records(ids)).map((record) => [record.id, record] as const));
    const winners = vaultSyncWinners(local, incoming);
    if (winners.length > 0) await this.store.apply(winners);
    return winners.length;
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }

  private serial<T>(work: () => Promise<T>): Promise<T> {
    const result = this.chain.then(work);
    this.chain = result.catch(() => undefined);
    return result;
  }
}

// ---- sealed at rest (a device with no KDBX of its own: the phone) -------------------------------

export const VAULT_SNAPSHOT_KEY_BYTES = nacl.secretbox.keyLength;

/**
 * A fresh key for a sealed vault, base64. The host keeps it in hardware-backed secure storage
 * (Keychain / Keystore) behind the device's biometrics or passcode, never beside the file.
 */
export function createVaultSnapshotKey(): string {
  return encodeBase64(nacl.randomBytes(VAULT_SNAPSHOT_KEY_BYTES));
}

function snapshotKey(keyB64: string): Uint8Array {
  const key = decodeBase64(keyB64);
  if (key.byteLength !== VAULT_SNAPSHOT_KEY_BYTES) throw new Error("vault key has the wrong length");
  return key;
}

/** The whole vault (items and tombstones) sealed with XSalsa20-Poly1305 under the key. */
export function sealVaultSnapshot(records: readonly VaultSyncRecord[], keyB64: string): string {
  const key = snapshotKey(keyB64);
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const box = nacl.secretbox(decodeUTF8(JSON.stringify({ v: 1, records })), nonce, key);
  return JSON.stringify({ v: 1, nonce: encodeBase64(nonce), box: encodeBase64(box) });
}

/** Open a sealed vault. Throws when the key is wrong or the file was changed. */
export function openVaultSnapshot(sealed: string, keyB64: string): VaultSyncRecord[] {
  const key = snapshotKey(keyB64);
  const envelope = asObject(JSON.parse(sealed));
  if (!envelope || envelope.v !== 1 || typeof envelope.nonce !== "string" || typeof envelope.box !== "string") {
    throw new Error("not a sealed vault");
  }
  const opened = nacl.secretbox.open(decodeBase64(envelope.box), decodeBase64(envelope.nonce), key);
  if (!opened) throw new Error("the vault could not be opened with this key");
  const body = asObject(JSON.parse(encodeUTF8(opened)));
  if (!body || body.v !== 1 || !Array.isArray(body.records)) throw new Error("sealed vault is malformed");
  // A record this device wrote is trusted for its clock and its device-only mark; both are for peers.
  return body.records
    .map((record) => parseRecord(record, Number.MAX_SAFE_INTEGER - VAULT_SYNC_MAX_FUTURE_SKEW_MS, true))
    .filter((record): record is VaultSyncRecord => record !== null);
}
