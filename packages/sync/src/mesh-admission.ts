import { hkdf } from "@noble/hashes/hkdf";
import { sha256 } from "@noble/hashes/sha256";
import { pairingAllowed, PERSONAL_MESH_DEVICE_CAP, type DeviceCap } from "./cap";
import { decodeUTF8, encodeBase64 } from "./crypto";
import { meshAuthenticator, type PairingAuthenticator } from "./pairing/crypto-v2";
import type {
  PersonalMeshInstallation,
  PersonalMeshRegistryFreshness,
  PersonalMeshRegistrySnapshot,
} from "./personal-mesh-entitlement";
import type { DeviceInfo } from "./types";

/**
 * May this discovered peer join the mesh with no pairing code and no prompt?
 *
 * Decided by Mac, 2026-08-07 (`shared/ROADMAP.md`, "Decided - silent mesh admission"). Two devices on
 * the same licence pair automatically: the licence roster is ALREADY the source of truth for "these
 * devices are mine", so requiring a per-pair code for a fact the roster answers would be a second
 * source of truth for one fact. A device holding the licence key can already activate and join, so
 * silent admission grants it nothing it could not already take.
 *
 * This module decides ONLY that. It answers with no I/O so the rule can be read, reasoned about and
 * exercised on its own; the caller owns every lookup behind these inputs and every consequence of the
 * answer. It deliberately does not authenticate anything: proving the peer really holds the licence is
 * the handshake's job, and a decision made here is worthless without it.
 */

/**
 * How long a device waits for the licence service before it treats silence as a refusal.
 *
 * Measured, not guessed. A real reconciliation on a phone took 13.7 seconds end to end:
 *
 *   13:24:59.669  entitlement_reconcile_requested
 *   13:25:13.374  entitlement_reconcile_completed
 *
 * The first value here was 8 seconds, which is under that, so every admission needing a fresh
 * confirmation refused with roster_stale before Keygen had answered. Two phones connected only when
 * an earlier confirmation could be reused, and looked flaky the rest of the time.
 *
 * Set well above the observed cost. This bounds a stuck check, and a slow one is not a stuck one.
 */
export const DEFAULT_ADMISSION_CONFIRM_TIMEOUT_MS = 45_000;

const MESH_ADMISSION_CONTEXT = decodeUTF8("offgrid-mesh-admission-secret-v1");
/** 32 bytes -> 44 base64 chars, comfortably past meshAuthenticator's minimum. */
const MESH_ADMISSION_SECRET_BYTES = 32;

export type MeshAdmissionRefusal =
  /**
   * Not on the licence roster.
   *
   * A stranger, someone else's device, and a device you evicted are all THE SAME THING here, and
   * saying so is the point. Eviction deletes the machine at Keygen, so an evicted device is simply a
   * device that is not on the list. There was once a separate "revoked" answer, decided from a local
   * record kept after the deletion, and it existed only because this check used to read a CACHED
   * roster that might still list a device Keygen had already removed. The roster is now confirmed
   * with Keygen on every admission, so that hazard is gone and the second answer with it.
   */
  "not_on_roster"
  /** The roster could not be confirmed fresh, so membership is not currently knowable. */
  | "roster_stale"
  /** On the roster, but admitting it would exceed the personal-mesh cap. */
  | "at_capacity"
  /**
   * This device holds no mesh secret, so it cannot vouch for anyone - unlicensed, or a licence with
   * no usable key. Reported rather than returned silently: an unexplained absence of silent joins is
   * indistinguishable from the feature being broken, which is the whole reason every verdict is
   * observable.
   */
  | "no_mesh_secret";

export type MeshAdmissionDecision =
  | { admit: true }
  | { admit: false; refusal: MeshAdmissionRefusal };

export interface MeshAdmissionInput {
  peerDeviceId: string;
  /**
   * The authoritative registry view. `isRegistered` is roster membership and `pairingAllowed` is the
   * cap - both already owned by `cap.ts`, so neither is re-derived here. Absent means the caller
   * cannot see the registry at all, which is not a licence to admit: silent admission requires
   * POSITIVE proof of membership, so no registry means no silent admission.
   */
  cap: DeviceCap | undefined;
  /** From the reconciliation snapshot, never a bare cached read. */
  registryFreshness: PersonalMeshRegistryFreshness;
}

export function decideMeshAdmission(
  input: MeshAdmissionInput,
): MeshAdmissionDecision {
  const { peerDeviceId, cap } = input;

  // Existing local trust is deliberately NOT a refusal. Trust can be one-sided: this device may
  // still hold the old credential after the peer lost its pairing store. Refusing here strands the
  // peer because its fresh mesh-authenticated pairing is the secure recovery path. Once both
  // licence-derived proofs verify, pairing persistence replaces the stale generation on each side.

  // A cached roster is a roster from before the last eviction anyone performed. Refusing here costs
  // the user a code, once; admitting on a stale roster silently re-admits a device they removed.
  if (input.registryFreshness !== "fresh") {
    return { admit: false, refusal: "roster_stale" };
  }

  if (!cap?.isRegistered(peerDeviceId)) {
    return { admit: false, refusal: "not_on_roster" };
  }

  // Silent is not uncounted. The same gate every manual pairing passes through.
  if (!pairingAllowed(cap, peerDeviceId)) {
    return { admit: false, refusal: "at_capacity" };
  }

  return { admit: true };
}

/**
 * The cap, built from the authoritative registry. Stated here so every host asks the same object the
 * same question - a hand-built copy per app is two answers to "is this device mine, and is there
 * room", and the silent path is where a disagreement is invisible because nobody watches a prompt.
 */
export function personalMeshDeviceCap(
  /** Just the roster ids - the narrowest thing that answers both questions. */
  installations: () => readonly Pick<PersonalMeshInstallation, "syncDeviceId">[],
  /** Total devices granted by the active entitlement, including this install. */
  maxDevices: () => number = () => PERSONAL_MESH_DEVICE_CAP,
): DeviceCap {
  return {
    policy: { limit: () => Math.max(0, maxDevices() - 1) },
    installationCount: () => installations().length,
    isRegistered: (deviceId) =>
      installations().some(({ syncDeviceId }) => syncDeviceId === deviceId),
  };
}

export interface MeshAdmissionResolverDeps {
  /**
   * Confirm the roster with the licensing service NOW, and return what it said.
   *
   * Admission asks the authority, never a cache. A stored snapshot says only that SOME earlier check
   * succeeded; it carries no promise about the present. Undefined means the service could not be
   * reached, which refuses as `roster_stale` - a device the licence server cannot confirm does not
   * enter the mesh.
   */
  confirmRegistration: () => Promise<PersonalMeshRegistrySnapshot | undefined>;
  /**
   * Which network this device is on. The confirmation for one peer is reused while both stay here.
   *
   * Undefined means the host cannot tell, and then nothing is reused: correctness costs one call per
   * discovery event, and a wrong answer costs the user a device they did not admit.
   */
  networkKey?: () => string | undefined | Promise<string | undefined>;
  /**
   * The secret shared by every device on this licence, derived by the host's licensing layer from
   * the credential. Undefined turns silent admission off and pairing falls back to a code.
   */
  meshSecret: () => Promise<string | undefined>;
  /** How long to wait for the licence service before treating silence as no answer. */
  confirmTimeoutMs?: number;
  /** Every verdict, admitted or refused. Silent means unprompted, not unobservable. */
  onDecision?: (event: {
    remote: DeviceInfo;
    decision: MeshAdmissionDecision;
  }) => void;
}

/**
 * The name this device gives to the network it is on, taken from its own IPv4 address.
 *
 * Defined here, once, because desktop and mobile must agree on what "the same network" means. Each
 * host knows its address by a different route (`os.networkInterfaces()` versus the RN sync service),
 * but the rule that turns an address into a network must not be written twice.
 *
 * The /24 is an approximation, and a deliberate one: two different offices can both be 192.168.1.x,
 * so a device carried between them can reuse a confirmation it took elsewhere. That window is bounded
 * by everything else that drops confirmations - a restart, and any change to the roster itself.
 */
export function meshNetworkKey(
  address: string | undefined,
): string | undefined {
  if (!address) return undefined;
  const parts = address.split(".");
  if (parts.length !== 4) return undefined;
  const valid = parts.every(
    (part) => /^\d{1,3}$/.test(part) && Number(part) <= 255,
  );
  return valid ? parts.slice(0, 3).join(".") : undefined;
}

/** The roster's identity, so a changed roster drops every confirmation taken against the old one. */
function rosterIdentity(
  snapshot: PersonalMeshRegistrySnapshot | undefined,
): string {
  return (snapshot?.installations ?? [])
    .map(({ syncDeviceId }) => syncDeviceId)
    .sort()
    .join(",");
}

/**
 * Build the `resolveMeshAdmission` hook a SyncEngine takes.
 *
 * Lives here, not in each app, because only the LOOKUPS differ between desktop and mobile - SQLite
 * versus AsyncStorage, one licensing layer versus another. The composition around them (ask the rule,
 * report the verdict, turn a yes into an authenticator) is identical, and identical code written
 * twice is two behaviours waiting to diverge. Each host supplies its adapters and gets the same
 * admission behaviour for free.
 */
export function createMeshAdmissionResolver(
  deps: MeshAdmissionResolverDeps,
): (remote: DeviceInfo) => Promise<PairingAuthenticator | undefined> {
  const confirmTimeoutMs =
    deps.confirmTimeoutMs ?? DEFAULT_ADMISSION_CONFIRM_TIMEOUT_MS;
  /** Peer id -> the network its confirmation was taken on. */
  const confirmedOn = new Map<string, string>();
  let confirmedRoster = "";
  let lastConfirmed: PersonalMeshRegistrySnapshot | undefined;
  /** One confirmation in flight, shared by every caller. Discovery repeats; the licence server
   *  must not be asked once per repeat. A single log here held 248 admission decisions. */
  let inFlight: Promise<PersonalMeshRegistrySnapshot | undefined> | undefined;

  const confirm = async (): Promise<
    PersonalMeshRegistrySnapshot | undefined
  > => {
    inFlight ??= deps.confirmRegistration().finally(() => {
      inFlight = undefined;
    });
    // A reconciliation that never answers must not hold the decision open for ever. Seen on a phone
    // sitting on "checking your devices": the licence check had not finished, and an admission that
    // simply awaited it would wait as long as the app was open. No answer in time is not an answer,
    // so it refuses as roster_stale and the next appearance of the device asks again.
    let timeout: Parameters<typeof clearTimeout>[0] | undefined;
    let snapshot: PersonalMeshRegistrySnapshot | undefined;
    try {
      snapshot = await Promise.race([
        inFlight,
        new Promise<undefined>((resolve) => {
          timeout = setTimeout(resolve, confirmTimeoutMs);
        }),
      ]);
    } finally {
      if (timeout !== undefined) clearTimeout(timeout);
    }
    lastConfirmed = snapshot;
    const roster = rosterIdentity(snapshot);
    // A changed roster invalidates every confirmation taken against the old one. Without this, a
    // device removed from the licence keeps the seat it was granted before the removal.
    if (roster !== confirmedRoster) {
      confirmedOn.clear();
      confirmedRoster = roster;
    }
    return snapshot;
  };

  return async (remote) => {
    const secret = await deps.meshSecret();
    // Reported through the SAME channel as every other verdict. An early return here made "this
    // device cannot vouch" and "the resolver was never called" look identical from outside - both
    // produced no line at all, and no way to tell a refusal from a feature that never ran.
    if (!secret) {
      deps.onDecision?.({
        remote,
        decision: { admit: false, refusal: "no_mesh_secret" },
      });
      return undefined;
    }

    // Reuse skips the ROUND TRIP, never a rule. Every local check still runs on every verdict, so a
    // device revoked one second after it was confirmed is refused on its next appearance rather
    // than riding a confirmation it already earned.
    // Awaited because the hosts differ: desktop reads its interfaces synchronously, the phone asks
    // the OS. The contract takes both rather than forcing one host to keep a cache in step by hand.
    const network = await deps.networkKey?.();
    const reusable =
      network !== undefined && confirmedOn.get(remote.id) === network;
    const snapshot = reusable ? lastConfirmed : await confirm();
    const decision = decideMeshAdmission({
      peerDeviceId: remote.id,
      cap: personalMeshDeviceCap(
        () => snapshot?.installations ?? [],
        () => snapshot ? snapshot.maxDevices ?? PERSONAL_MESH_DEVICE_CAP : 0,
      ),
      registryFreshness: snapshot?.freshness ?? "unavailable",
    });

    if (decision.admit && network !== undefined) {
      confirmedOn.set(remote.id, network);
    }

    deps.onDecision?.({ remote, decision });

    return decision.admit ? meshAuthenticator(secret) : undefined;
  };
}

/**
 * The secret two devices on one licence share, derived from the credential they both hold.
 *
 * Derived HERE rather than in each app because the two sides must arrive at byte-identical material
 * or the handshake fails to authenticate - and a derivation written twice is the one thing guaranteed
 * to disagree eventually. Desktop and mobile call this with their own credential and get the same
 * secret, which is the entire premise of a codeless join.
 *
 * NOT the credential, and not reversible to it: this is an HKDF output under its own context, so a
 * device that learns the mesh secret learns nothing it could activate a licence with. It authenticates
 * ("we hold the same licence") and authorises nothing - the roster decides membership, which is why an
 * evicted device that kept its credential still cannot rejoin.
 *
 * `entitlementId` is the salt so two different licences can never derive the same secret even if a
 * key were somehow shared, and the caller passes the non-secret id it already uses to detect exactly
 * that conflict.
 */
export function deriveMeshAdmissionSecret(input: {
  /** The licence credential material. Never logged, never leaves the host's protected storage. */
  credential: string;
  /** Stable, non-secret identity of the entitlement. */
  entitlementId: string;
}): string | undefined {
  if (!input.credential.trim() || !input.entitlementId.trim()) return undefined;
  return encodeBase64(
    hkdf(
      sha256,
      decodeUTF8(input.credential),
      decodeUTF8(input.entitlementId),
      MESH_ADMISSION_CONTEXT,
      MESH_ADMISSION_SECRET_BYTES,
    ),
  );
}
