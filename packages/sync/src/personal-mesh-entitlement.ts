import { PERSONAL_MESH_DEVICE_CAP } from "./cap";
import type { DevicePlatform } from "./types";

export type PersonalMeshEntitlementErrorCode =
  | "license_conflict"
  | "mapping_required"
  | "network_unavailable"
  | "neither_licensed"
  | "registration_failed"
  | "replacement_failed"
  | "rollback_incomplete"
  | "secure_storage_unavailable";

export class PersonalMeshEntitlementError extends Error {
  readonly name = "PersonalMeshEntitlementError";

  constructor(
    readonly code: PersonalMeshEntitlementErrorCode,
    message = personalMeshEntitlementErrorMessage(code),
  ) {
    super(message);
  }
}

/**
 * Whether THIS install is admitted to the licensed-device roster.
 *
 * Three states, because "we have not heard from the roster yet" is not the same as "this device was
 * deactivated". Collapsing them into a boolean forces a choice between two bugs: default false and Pro
 * is revoked on every cold start and for anyone offline; default true and a deactivated device keeps
 * paid features forever.
 */
export type ProDeviceAdmission = "unknown" | "active" | "inactive";

/**
 * Does this install have Pro access right now?
 *
 * A credential is necessary but NOT sufficient: a device removed from the roster is no longer Pro, even
 * though its licence is still perfectly valid and still on disk. Mobile showed exactly that - a header
 * reading "Device Not Active" above a full "INCLUDED WITH PRO" list, with every paid feature working.
 *
 * Unknown admission grants access, deliberately. The credential is the durable fact and the roster is
 * the reachable one, so a cold start or an offline launch must not strip Pro from a device that has a
 * good credential. Only a roster that positively reports "inactive" does that.
 *
 * Shared rather than per-app so the rule has one home. The desktop reaches the same answer already,
 * by a different route: it folds admission into the cached licence itself, writing `isPro: false` when
 * the registry reports this fingerprint absent, so its single gate closes. Mobile keeps credential and
 * admission in separate store fields, which is why it needs the combination stated explicitly - and
 * why it went wrong: every gate read the credential and none read the admission.
 */
export function hasProAccess(input: {
  hasCredential: boolean;
  admission: ProDeviceAdmission;
}): boolean {
  return input.hasCredential && input.admission !== "inactive";
}

export interface PersonalMeshInstallation {
  /** Opaque identity supplied by the private entitlement-registry adapter. */
  installationId: string;
  syncDeviceId: string;
  deviceName: string;
  platform: DevicePlatform;
  /** Factual authenticated activity. Never substitute registration time for this value. */
  lastActiveAt: number;
  createdAt: number;
}

export interface PairingEntitlementClaim {
  /**
   * `licensed` means this local installation is present in the authoritative registry and may
   * sponsor pairing admission. A protected credential by itself is not pairing authority.
   */
  status: "unlicensed" | "licensed";
  /** Stable, non-secret identity used only to detect two different entitlements. */
  entitlementId?: string;
}

export type PairingEntitlementResolution =
  | { kind: "already_aligned"; entitlementId: string }
  | { kind: "bootstrap_local"; entitlementId: string }
  | { kind: "bootstrap_remote"; entitlementId: string }
  | { kind: "failed"; code: "neither_licensed" | "license_conflict" };

export interface PersonalMeshReplacementSelection {
  installation: PersonalMeshInstallation;
}

export interface PersonalMeshRegistrationInput {
  syncDeviceId: string;
  deviceName: string;
  platform: DevicePlatform;
}

export interface PersonalMeshRegistryAdapter {
  /** Total device seats granted by the active entitlement. */
  maxDevices?(): number;
  listInstallations(): Promise<PersonalMeshInstallation[]>;
  registerInstallation(
    input: PersonalMeshRegistrationInput,
  ): Promise<PersonalMeshInstallation>;
  deregisterInstallation(installationId: string): Promise<void>;
  restoreInstallation(
    installation: PersonalMeshInstallation,
  ): Promise<PersonalMeshInstallation>;
  /**
   * Persist current Sync identity on an existing provider installation without consuming a seat.
   *
   * Providers that already return current identity from `listInstallations` may omit this.
   */
  ensureInstallation?(
    installation: PersonalMeshInstallation,
    input: PersonalMeshRegistrationInput,
  ): Promise<PersonalMeshInstallation>;
  /**
   * Record factual authenticated activity only when the provider supports a compatible operation.
   *
   * Providers whose heartbeat API changes lease/monitoring semantics must return `unsupported`.
   * Shared Sync never substitutes registration time or silently starts a provider heartbeat.
   */
  recordActivity?(
    installationId: string,
    activeAt: number,
  ): Promise<
    { status: "recorded" } | { status: "unsupported"; reason: string }
  >;
}

/**
 * Restricted protected-storage boundary. The credential type stays opaque to shared Sync and must
 * only cross the authenticated pairing entitlement channel.
 */
export interface PairingEntitlementCredentialAdapter<
  TCredential,
  TPreparedImport,
> {
  inspect(): Promise<PairingEntitlementClaim>;
  exportCredential(): Promise<TCredential>;
  prepareImport(credential: TCredential): Promise<TPreparedImport>;
  commitImport(prepared: TPreparedImport): Promise<void>;
  rollbackImport(prepared: TPreparedImport): Promise<void>;
}

export interface PersonalMeshMembershipReplacementAdapter<TToken> {
  prepareEviction(installation: PersonalMeshInstallation): Promise<TToken>;
  /**
   * Durably mark the replacement as committed without notifying or deleting the old membership.
   * Rollback must remain possible until `finalizeEviction` succeeds.
   */
  commitEviction(token: TToken): Promise<void>;
  rollbackEviction(token: TToken): Promise<void>;
  /**
   * Convert the committed replacement into the normal bilateral membership-revocation lifecycle.
   * Delivery may continue asynchronously after this call returns.
   */
  finalizeEviction(token: TToken): Promise<void>;
}

export interface PersonalMeshReplacementRecoveryAdapter {
  /**
   * Resume every durably committed membership replacement left by an interrupted pairing.
   *
   * Storage and bilateral revocation remain host adapters. Shared reconciliation owns when this
   * recovery runs and how an incomplete replacement is projected.
   */
  resumeCommittedEvictions(): Promise<void>;
}

export type PersonalMeshRegistryFreshness = "fresh" | "cached" | "unavailable";

export interface PersonalMeshRegistrySnapshot {
  freshness: PersonalMeshRegistryFreshness;
  /** Last provider-verified device capacity. Zero means no valid capacity is available. */
  maxDevices?: number;
  installations: readonly PersonalMeshInstallation[];
  checkedAt?: number;
}

export interface PersonalMeshRegistryCacheAdapter {
  load(): Promise<PersonalMeshRegistrySnapshot | undefined>;
  save(snapshot: PersonalMeshRegistrySnapshot): Promise<void>;
}

export interface PersonalMeshMembershipReconciliationAdapter {
  /** Device ids with an active local bilateral Sync membership. */
  listActiveDeviceIds(): Promise<readonly string[]>;
  /**
   * Durably begin the normal bilateral revocation lifecycle for one retired installation.
   * Delivery may finish later when that device is reachable.
   */
  retireDevice(deviceId: string): Promise<void>;
}

export interface PreparedPersonalMeshRegistration<TToken> {
  id: string;
  installation: PersonalMeshInstallation;
  registrationCreated: boolean;
  replaced?: PersonalMeshReplacementSelection;
  membershipToken?: TToken;
  state: "prepared" | "committed" | "finalized" | "rolled_back";
}

export interface PersonalMeshRegistrationCoordinatorOptions<TToken> {
  registry: PersonalMeshRegistryAdapter;
  membership: PersonalMeshMembershipReplacementAdapter<TToken>;
  createTransactionId?: () => string;
}

export interface PreparedPersonalMeshCapacity<TToken> {
  id: string;
  replaced?: PersonalMeshReplacementSelection;
  membershipToken?: TToken;
  state: "prepared" | "committed" | "finalized" | "rolled_back";
}

export interface PersonalMeshCapacityCoordinatorOptions<TToken> {
  localDeviceId: string;
  registry: PersonalMeshRegistryAdapter;
  membership: PersonalMeshMembershipReplacementAdapter<TToken>;
  createTransactionId?: () => string;
}

export type PersonalMeshReconciliationReason =
  | "launch"
  | "foreground"
  | "network_recovered"
  | "peer_connected"
  /** A discovered device asked to join. The roster is confirmed before it is answered. */
  | "peer_admission"
  | "registry_changed"
  | "manual";

export type PersonalMeshReconciliationIssue =
  | "installation_limit_exceeded"
  | "local_registration_missing"
  | "mapping_required"
  | "replacement_incomplete";

export interface PersonalMeshReconciliationSnapshot {
  state: "idle" | "checking" | "ready" | "offline" | "action_required";
  reason?: PersonalMeshReconciliationReason;
  checkedAt?: number;
  installations: number;
  /** Authoritative provider roster, or its explicitly stale offline cache. */
  registry: PersonalMeshRegistrySnapshot;
  issue?: PersonalMeshReconciliationIssue;
  copy: {
    title: string;
    description: string;
  };
  actions: {
    retry: { visible: boolean; enabled: boolean };
  };
}

export interface PersonalMeshReconciliationCoordinatorOptions {
  localDeviceId: string;
  registry: Pick<PersonalMeshRegistryAdapter, "listInstallations" | "maxDevices">;
  registryCache?: PersonalMeshRegistryCacheAdapter;
  replacementRecovery?: PersonalMeshReplacementRecoveryAdapter;
  membershipReconciliation?: PersonalMeshMembershipReconciliationAdapter;
  now?: () => number;
  onChanged?: (snapshot: PersonalMeshReconciliationSnapshot) => void;
  /** How long one roster listing may take before it counts as offline. Defaults to 20 seconds. */
  listTimeoutMs?: number;
}

const DEFAULT_ROSTER_LIST_TIMEOUT_MS = 20_000;

/**
 * Shared launch/foreground/network reconciliation owner.
 *
 * A provider outage never changes cached Pro access or removes a Sync membership. When reachable,
 * this admits the licensed-device registry and its recoverable Sync mappings into one UI-ready state.
 */
export class PersonalMeshReconciliationCoordinator {
  private snapshot: PersonalMeshReconciliationSnapshot = reconciliationSnapshot(
    "idle",
    { freshness: "unavailable", maxDevices: 0, installations: [] },
  );
  private operation?: Promise<PersonalMeshReconciliationSnapshot>;

  constructor(
    private readonly options: PersonalMeshReconciliationCoordinatorOptions,
  ) {}

  getSnapshot(): PersonalMeshReconciliationSnapshot {
    return this.snapshot;
  }

  reconcile(
    reason: PersonalMeshReconciliationReason,
  ): Promise<PersonalMeshReconciliationSnapshot> {
    if (this.operation) return this.operation;
    this.publish({
      ...reconciliationSnapshot(
        "checking",
        this.snapshot.registry,
        this.snapshot.installations,
      ),
      reason,
    });
    this.operation = this.run(reason).finally(() => {
      this.operation = undefined;
    });
    return this.operation;
  }

  private async run(
    reason: PersonalMeshReconciliationReason,
  ): Promise<PersonalMeshReconciliationSnapshot> {
    let replacementIncomplete = false;
    try {
      await this.options.replacementRecovery?.resumeCommittedEvictions();
    } catch {
      replacementIncomplete = true;
    }

    let installations: PersonalMeshInstallation[];
    try {
      installations = await this.listWithinTime();
    } catch (error) {
      const cached = await this.cachedRegistry();
      if (
        error instanceof PersonalMeshEntitlementError &&
        error.code !== "network_unavailable"
      ) {
        return this.publish({
          ...reconciliationSnapshot(
            "action_required",
            cached,
            this.snapshot.installations,
            reconciliationIssueForError(error.code),
          ),
          reason,
          checkedAt: this.now(),
        });
      }
      return this.publish({
        ...reconciliationSnapshot(
          "offline",
          cached,
          cached.installations.length,
        ),
        reason,
        checkedAt: this.now(),
      });
    }
    const checkedAt = this.now();
    const registry: PersonalMeshRegistrySnapshot = {
      freshness: "fresh",
      maxDevices: this.options.registry.maxDevices?.() ?? PERSONAL_MESH_DEVICE_CAP,
      installations: cloneInstallations(installations),
      checkedAt,
    };
    await this.options.registryCache?.save(registry).catch(() => undefined);

    let issue: PersonalMeshReconciliationIssue | undefined;
    if (replacementIncomplete) {
      issue = "replacement_incomplete";
    } else if (installations.length > (registry.maxDevices ?? PERSONAL_MESH_DEVICE_CAP)) {
      issue = "installation_limit_exceeded";
    } else if (
      !installations.some(
        (installation) =>
          installation.syncDeviceId === this.options.localDeviceId,
      )
    ) {
      issue = "local_registration_missing";
    }
    if (!issue && this.options.membershipReconciliation) {
      try {
        const registeredDeviceIds = new Set(
          installations.map((installation) => installation.syncDeviceId),
        );
        const activeDeviceIds =
          await this.options.membershipReconciliation.listActiveDeviceIds();
        for (const deviceId of activeDeviceIds) {
          if (
            deviceId !== this.options.localDeviceId &&
            !registeredDeviceIds.has(deviceId)
          ) {
            await this.options.membershipReconciliation.retireDevice(deviceId);
          }
        }
      } catch {
        issue = "replacement_incomplete";
      }
    }
    return this.publish({
      ...reconciliationSnapshot(
        issue ? "action_required" : "ready",
        registry,
        installations.length,
        issue,
      ),
      reason,
      checkedAt,
    });
  }

  private publish(
    snapshot: PersonalMeshReconciliationSnapshot,
  ): PersonalMeshReconciliationSnapshot {
    this.snapshot = snapshot;
    this.options.onChanged?.(snapshot);
    return snapshot;
  }

  /**
   * Every reconcile shares the one in flight, so a listing that never answers (a request started
   * while the OS had cut this app's network, say) used to hold every later reconcile forever: the
   * roster never refreshed and gossiped routes were never acted on. Past the limit it is offline,
   * exactly as a failed request is, and the cached roster stands.
   */
  private listWithinTime(): Promise<PersonalMeshInstallation[]> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const limit = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new PersonalMeshEntitlementError("network_unavailable")),
        this.options.listTimeoutMs ?? DEFAULT_ROSTER_LIST_TIMEOUT_MS,
      );
    });
    return Promise.race([
      listPersonalMeshInstallations(this.options.registry),
      limit,
    ]).finally(() => clearTimeout(timer));
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }

  private async cachedRegistry(): Promise<PersonalMeshRegistrySnapshot> {
    const previous = this.snapshot.registry;
    if (previous.installations.length > 0 || previous.freshness === "fresh") {
      const installations = admitCachedPersonalMeshInstallations(
        previous.installations,
      );
      if (!installations) {
        return unavailableRegistry();
      }
      return {
        ...previous,
        freshness: "cached",
        installations,
      };
    }
    const stored = await this.options.registryCache
      ?.load()
      .catch(() => undefined);
    if (!stored) return unavailableRegistry();
    const installations = admitCachedPersonalMeshInstallations(
      stored.installations,
    );
    return installations
      ? {
          ...stored,
          freshness: "cached",
          installations,
        }
      : unavailableRegistry();
  }
}

export interface PersonalMeshDeviceEvictionCoordinatorOptions<TToken> {
  localDeviceId: string;
  registry: PersonalMeshRegistryAdapter;
  membership: PersonalMeshMembershipReplacementAdapter<TToken>;
  /**
   * Drop local trust for a device the registry has no installation for.
   *
   * Removing a device from your own mesh is a LOCAL decision. Bookkeeping on the licence that no longer
   * matches anything must not veto it: a device that reinstalled comes back with a new identity, so the
   * old row points at an installation the provider cannot match, and without this the row could never be
   * removed at all - a device you are stuck with, and one more of them after every reinstall.
   *
   * A host that does not supply this keeps the old behaviour and reports that the mapping is required.
   */
  revokeUnregistered?(syncDeviceId: string): void | Promise<void>;
  onRegistryChanged?(
    installation: PersonalMeshInstallation,
  ): void | Promise<void>;
}

/**
 * Shared direct-eviction transaction.
 *
 * The authoritative installation is removed from the entitlement registry and its local Sync
 * membership is converted into the normal bilateral revocation lifecycle. Hosts only translate
 * provider calls and persist the opaque membership token.
 */
export class PersonalMeshDeviceEvictionCoordinator<TToken> {
  constructor(
    private readonly options: PersonalMeshDeviceEvictionCoordinatorOptions<TToken>,
  ) {}

  /**
   * Remove a device from the mesh. Answers the installation that was released, or nothing when the
   * registry had none to release.
   */
  async evict(
    syncDeviceId: string,
  ): Promise<PersonalMeshInstallation | undefined> {
    if (!syncDeviceId.trim() || syncDeviceId === this.options.localDeviceId) {
      throw new PersonalMeshEntitlementError("mapping_required");
    }
    const installations = await listPersonalMeshInstallations(
      this.options.registry,
    );
    const installation = installations.find(
      (candidate) => candidate.syncDeviceId === syncDeviceId,
    );
    if (!installation) {
      // Nothing registered for it means the licence is already where this was trying to get to, so the
      // only thing left is the local trust - and forgetting that is what the user asked for.
      if (!this.options.revokeUnregistered) {
        throw new PersonalMeshEntitlementError(
          "mapping_required",
          "The licensed installation could not be matched to this Sync device.",
        );
      }
      await this.options.revokeUnregistered(syncDeviceId);
      return undefined;
    }

    const token = await this.options.membership.prepareEviction(installation);
    try {
      await this.options.registry.deregisterInstallation(
        installation.installationId,
      );
    } catch (cause) {
      await this.options.membership
        .rollbackEviction(token)
        .catch(() => undefined);
      throw entitlementCause("replacement_failed", cause);
    }

    try {
      await this.options.membership.commitEviction(token);
    } catch (cause) {
      const failures: unknown[] = [cause];
      await this.options.registry
        .restoreInstallation(installation)
        .catch((restoreCause) => failures.push(restoreCause));
      await this.options.membership
        .rollbackEviction(token)
        .catch((rollbackCause) => failures.push(rollbackCause));
      throw new PersonalMeshEntitlementError(
        failures.length === 1 ? "replacement_failed" : "rollback_incomplete",
        failureMessages(failures),
      );
    }

    await this.options.onRegistryChanged?.(installation);
    try {
      await this.options.membership.finalizeEviction(token);
    } catch (cause) {
      throw entitlementCause("replacement_failed", cause);
    }
    return { ...installation };
  }
}

export function resolvePairingEntitlement(
  local: PairingEntitlementClaim,
  remote: PairingEntitlementClaim,
): PairingEntitlementResolution {
  if (local.status === "unlicensed" && remote.status === "unlicensed") {
    return { kind: "failed", code: "neither_licensed" };
  }
  if (local.status === "licensed" && remote.status === "licensed") {
    if (
      !validIdentity(local.entitlementId) ||
      !validIdentity(remote.entitlementId) ||
      local.entitlementId !== remote.entitlementId
    ) {
      return { kind: "failed", code: "license_conflict" };
    }
    return { kind: "already_aligned", entitlementId: local.entitlementId };
  }
  const licensed = local.status === "licensed" ? local : remote;
  if (!validIdentity(licensed.entitlementId)) {
    return { kind: "failed", code: "license_conflict" };
  }
  return local.status === "licensed"
    ? { kind: "bootstrap_remote", entitlementId: licensed.entitlementId }
    : { kind: "bootstrap_local", entitlementId: licensed.entitlementId };
}

/**
 * Project protected credential state into the authoritative claim used by pairing.
 *
 * An evicted installation may retain its protected credential for an explicit reactivation, but it
 * cannot vouch for Sync admission until its canonical device id is present in the registry. When
 * paired with an admitted installation, the normal bootstrap transaction registers it again.
 */
export function projectPairingEntitlementClaim(
  credentialClaim: PairingEntitlementClaim,
  localDeviceId: string,
  installations: readonly Pick<PersonalMeshInstallation, "syncDeviceId">[],
): PairingEntitlementClaim {
  if (
    credentialClaim.status !== "licensed" ||
    !installations.some(
      (installation) => installation.syncDeviceId === localDeviceId,
    )
  ) {
    return { status: "unlicensed" };
  }
  return { ...credentialClaim };
}

function safeTimestamp(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function reconciliationIssueForError(
  code: PersonalMeshEntitlementErrorCode,
): PersonalMeshReconciliationIssue {
  if (code === "mapping_required") return "mapping_required";
  return "replacement_incomplete";
}

function validIdentity(value: string | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Select the exact installation that the product's fixed sixth-device rule replaces.
 *
 * Factual last activity wins. The opaque installation id makes equal timestamps deterministic on
 * every host. Missing activity is a reconciliation error because guessing could evict the wrong
 * device.
 */
/**
 * The order seats are given up in: the ones we cannot attribute to a device first, then the device that
 * has been away longest.
 *
 * Adding a device must always be possible. A seat we cannot attribute to any mesh device is therefore
 * not a reason to refuse - it is the FIRST thing to release, because it holds no membership to revoke,
 * has no peer to notify, and cannot be the device asking. Only when every seat belongs to a device we
 * can identify does a real one give up its place, and then it is the one away longest.
 */
export function personalMeshEvictionOrder(
  installations: readonly PersonalMeshInstallation[],
  input: Pick<PersonalMeshRegistrationInput, "syncDeviceId"> & {
    localDeviceId?: string;
  },
): PersonalMeshInstallation[] {
  return installations
    .filter(
      (installation) =>
        installation.installationId.trim().length > 0 &&
        (isUnclaimedSeat(installation) ||
          (installation.syncDeviceId !== input.syncDeviceId &&
            installation.syncDeviceId !== input.localDeviceId)),
    )
    .sort(
      (left, right) =>
        Number(isUnclaimedSeat(right)) - Number(isUnclaimedSeat(left)) ||
        left.lastActiveAt - right.lastActiveAt ||
        left.installationId.localeCompare(right.installationId),
    );
}

export function selectOldestPersonalMeshInstallation(
  installations: readonly PersonalMeshInstallation[],
  input: Pick<PersonalMeshRegistrationInput, "syncDeviceId">,
): PersonalMeshReplacementSelection | undefined {
  const candidate = personalMeshEvictionOrder(installations, input)[0];
  return candidate ? { installation: candidate } : undefined;
}

/**
 * Shared owner for freeing one registry slot on the already licensed peer.
 *
 * The exporting peer is the only side that can safely stage removal of an existing mesh member.
 * The receiving peer registers its own installation after the slot is prepared. Pairing commits or
 * rolls back both sides through the restricted entitlement channel.
 */
export class PersonalMeshCapacityCoordinator<TToken> {
  private readonly prepared = new Map<
    string,
    PreparedPersonalMeshCapacity<TToken>
  >();

  constructor(
    private readonly options: PersonalMeshCapacityCoordinatorOptions<TToken>,
  ) {}

  async prepare(
    input: PersonalMeshRegistrationInput,
  ): Promise<PreparedPersonalMeshCapacity<TToken>> {
    const seats = await listPersonalMeshInstallations(this.options.registry);
    const members = seats.filter((seat) => !isUnclaimedSeat(seat));
    const existing = members.some(
      (installation) => installation.syncDeviceId === input.syncDeviceId,
    );
    // Every seat counts against the cap, claimed or not - an unclaimed one is still sold.
    if (existing || seats.length < (this.options.registry.maxDevices?.() ?? PERSONAL_MESH_DEVICE_CAP)) {
      return this.recordPrepared();
    }

    // Adding a device is never refused because of the shape of the roster. Seats we cannot attribute to
    // a device come first (nothing to revoke, no peer to notify, cannot be the device asking), then the
    // device away longest.
    const candidate = personalMeshEvictionOrder(seats, {
      ...input,
      localDeviceId: this.options.localDeviceId,
    })[0];
    if (!candidate) {
      throw new PersonalMeshEntitlementError("replacement_failed");
    }
    if (isUnclaimedSeat(candidate)) {
      try {
        await this.options.registry.deregisterInstallation(
          candidate.installationId,
        );
      } catch (cause) {
        throw entitlementCause("replacement_failed", cause);
      }
      // Recorded as the replacement with no membership token, so a rollback restores the seat through
      // the same compensation path and nothing special-cases this branch.
      return this.recordPrepared({ installation: candidate });
    }
    const replacement: PersonalMeshReplacementSelection = {
      installation: candidate,
    };
    // Retiring the old device's local membership is BEST-EFFORT: it needs that peer, and a peer that is
    // off or away must not stop the user adding the device in their hand. The membership is reconciled by
    // the normal bilateral revocation lifecycle afterwards; without a token there is nothing for this
    // transaction to roll back.
    //
    // A PersonalMeshEntitlementError is different, and must still stop this. Hosts use it to REFUSE on
    // purpose - a device being sponsored into a mesh answers that way, because it does not hold the
    // licence and has no business choosing which of the user's devices loses its place. Swallowing that
    // let a joining phone evict a Mac it had never been given authority over.
    let membershipToken: TToken | undefined;
    try {
      membershipToken = await this.options.membership.prepareEviction(
        replacement.installation,
      );
    } catch (cause) {
      if (cause instanceof PersonalMeshEntitlementError) throw cause;
      membershipToken = undefined;
    }
    try {
      await this.options.registry.deregisterInstallation(
        replacement.installation.installationId,
      );
    } catch (cause) {
      // Releasing the SEAT failing is different: there is now no room, and pretending otherwise would
      // register a device the licence does not admit.
      if (membershipToken !== undefined) {
        await this.options.membership
          .rollbackEviction(membershipToken)
          .catch(() => {});
      }
      throw entitlementCause("replacement_failed", cause);
    }
    return this.recordPrepared(replacement, membershipToken);
  }

  async commit(transactionId: string): Promise<void> {
    const transaction = this.requirePrepared(transactionId);
    if (transaction.state === "committed") return;
    if (transaction.state === "rolled_back") {
      throw new PersonalMeshEntitlementError("replacement_failed");
    }
    if (transaction.membershipToken !== undefined) {
      try {
        await this.options.membership.commitEviction(
          transaction.membershipToken,
        );
      } catch (cause) {
        await this.rollback(transactionId);
        throw entitlementCause("replacement_failed", cause);
      }
    }
    transaction.state = "committed";
  }

  async rollback(transactionId: string): Promise<void> {
    const transaction = this.requirePrepared(transactionId);
    if (transaction.state === "rolled_back") return;
    if (transaction.state === "finalized") {
      throw new PersonalMeshEntitlementError("rollback_incomplete");
    }
    const failures: unknown[] = [];
    await compensateReplacement(
      this.options,
      transaction.replaced,
      transaction.membershipToken,
      failures,
    );
    transaction.state = "rolled_back";
    if (failures.length > 0) {
      throw new PersonalMeshEntitlementError(
        "rollback_incomplete",
        failureMessages(failures),
      );
    }
  }

  async finalize(transactionId: string): Promise<void> {
    const transaction = this.requirePrepared(transactionId);
    if (transaction.state === "finalized") return;
    if (transaction.state !== "committed") {
      throw new PersonalMeshEntitlementError("replacement_failed");
    }
    if (transaction.membershipToken !== undefined) {
      try {
        await this.options.membership.finalizeEviction(
          transaction.membershipToken,
        );
      } catch (cause) {
        throw entitlementCause("replacement_failed", cause);
      }
    }
    transaction.state = "finalized";
    this.prepared.delete(transactionId);
  }

  private recordPrepared(
    replaced?: PersonalMeshReplacementSelection,
    membershipToken?: TToken,
  ): PreparedPersonalMeshCapacity<TToken> {
    const id =
      this.options.createTransactionId?.() ??
      `mesh-capacity-${replaced?.installation.installationId ?? "available"}-${Date.now()}`;
    const transaction: PreparedPersonalMeshCapacity<TToken> = {
      id,
      replaced,
      membershipToken,
      state: "prepared",
    };
    this.prepared.set(id, transaction);
    return transaction;
  }

  private requirePrepared(
    transactionId: string,
  ): PreparedPersonalMeshCapacity<TToken> {
    const transaction = this.prepared.get(transactionId);
    if (!transaction) {
      throw new PersonalMeshEntitlementError("replacement_failed");
    }
    return transaction;
  }
}

/**
 * Shared owner for an entitlement-registry seat replacement.
 *
 * The host adapter performs only provider/storage operations. This coordinator decides which
 * installation is replaced, requires a recoverable Sync mapping, stages membership eviction before
 * freeing the registry seat, and compensates both sides when registration or commit fails.
 */
export class PersonalMeshRegistrationCoordinator<TToken> {
  private readonly prepared = new Map<
    string,
    PreparedPersonalMeshRegistration<TToken>
  >();

  constructor(
    private readonly options: PersonalMeshRegistrationCoordinatorOptions<TToken>,
  ) {}

  async prepare(
    input: PersonalMeshRegistrationInput,
  ): Promise<PreparedPersonalMeshRegistration<TToken>> {
    const installations = await listPersonalMeshInstallations(
      this.options.registry,
    );

    const existing = installations.find(
      (installation) => installation.syncDeviceId === input.syncDeviceId,
    );
    if (existing) {
      let ensured: PersonalMeshInstallation;
      try {
        ensured =
          (await this.options.registry.ensureInstallation?.(existing, input)) ??
          existing;
      } catch (cause) {
        throw entitlementCause("registration_failed", cause);
      }
      const prepared = this.recordPrepared(ensured, false);
      return prepared;
    }

    let replacement: PersonalMeshReplacementSelection | undefined;
    let membershipToken: TToken | undefined;
    if (installations.length >= (this.options.registry.maxDevices?.() ?? PERSONAL_MESH_DEVICE_CAP)) {
      // Same order as the capacity coordinator: a seat we cannot attribute to a device goes first, then
      // the device away longest. Never a refusal over the shape of the roster.
      const candidate = personalMeshEvictionOrder(installations, input)[0];
      if (!candidate) {
        throw new PersonalMeshEntitlementError("replacement_failed");
      }
      replacement = { installation: candidate };
      if (!isUnclaimedSeat(candidate)) {
        // Best-effort for incidental failures, but a deliberate refusal still stands - see the capacity
        // coordinator: a sponsored device must not evict anything, and says so this way.
        try {
          membershipToken =
            await this.options.membership.prepareEviction(candidate);
        } catch (cause) {
          if (cause instanceof PersonalMeshEntitlementError) throw cause;
          membershipToken = undefined;
        }
      }
      try {
        await this.options.registry.deregisterInstallation(
          candidate.installationId,
        );
      } catch (cause) {
        if (membershipToken !== undefined) {
          await this.options.membership
            .rollbackEviction(membershipToken)
            .catch(() => {});
        }
        throw entitlementCause("replacement_failed", cause);
      }
    }

    try {
      const installation =
        await this.options.registry.registerInstallation(input);
      const prepared = this.recordPrepared(
        installation,
        true,
        replacement,
        membershipToken,
      );
      return prepared;
    } catch (cause) {
      await compensateReplacement(this.options, replacement, membershipToken);
      throw entitlementCause("registration_failed", cause);
    }
  }

  async commit(transactionId: string): Promise<void> {
    const transaction = this.requirePrepared(transactionId);
    if (transaction.state === "committed") return;
    if (transaction.state === "rolled_back") {
      throw new PersonalMeshEntitlementError("replacement_failed");
    }
    if (transaction.membershipToken !== undefined) {
      try {
        await this.options.membership.commitEviction(
          transaction.membershipToken,
        );
      } catch (cause) {
        await this.rollback(transactionId);
        throw entitlementCause("replacement_failed", cause);
      }
    }
    transaction.state = "committed";
  }

  async rollback(transactionId: string): Promise<void> {
    const transaction = this.requirePrepared(transactionId);
    if (transaction.state === "rolled_back") return;
    if (transaction.state === "finalized") {
      throw new PersonalMeshEntitlementError("rollback_incomplete");
    }

    const failures: unknown[] = [];
    if (transaction.registrationCreated) {
      await this.options.registry
        .deregisterInstallation(transaction.installation.installationId)
        .catch((cause) => failures.push(cause));
    }
    await compensateReplacement(
      this.options,
      transaction.replaced,
      transaction.membershipToken,
      failures,
    );
    transaction.state = "rolled_back";
    if (failures.length > 0) {
      throw new PersonalMeshEntitlementError(
        "rollback_incomplete",
        failureMessages(failures),
      );
    }
  }

  async finalize(transactionId: string): Promise<void> {
    const transaction = this.requirePrepared(transactionId);
    if (transaction.state === "finalized") return;
    if (transaction.state !== "committed") {
      throw new PersonalMeshEntitlementError("registration_failed");
    }
    if (transaction.membershipToken !== undefined) {
      try {
        await this.options.membership.finalizeEviction(
          transaction.membershipToken,
        );
      } catch (cause) {
        throw entitlementCause("replacement_failed", cause);
      }
    }
    transaction.state = "finalized";
    this.prepared.delete(transactionId);
  }

  get(
    transactionId: string,
  ): PreparedPersonalMeshRegistration<TToken> | undefined {
    return this.prepared.get(transactionId);
  }

  private recordPrepared(
    installation: PersonalMeshInstallation,
    registrationCreated: boolean,
    replaced?: PersonalMeshReplacementSelection,
    membershipToken?: TToken,
  ): PreparedPersonalMeshRegistration<TToken> {
    const id =
      this.options.createTransactionId?.() ??
      `mesh-registration-${installation.installationId}-${Date.now()}`;
    const transaction: PreparedPersonalMeshRegistration<TToken> = {
      id,
      installation,
      registrationCreated,
      replaced,
      membershipToken,
      state: "prepared",
    };
    this.prepared.set(id, transaction);
    return transaction;
  }

  private requirePrepared(
    transactionId: string,
  ): PreparedPersonalMeshRegistration<TToken> {
    const transaction = this.prepared.get(transactionId);
    if (!transaction) {
      throw new PersonalMeshEntitlementError("registration_failed");
    }
    return transaction;
  }
}

async function listPersonalMeshInstallations(
  registry: Pick<PersonalMeshRegistryAdapter, "listInstallations">,
): Promise<PersonalMeshInstallation[]> {
  let installations: PersonalMeshInstallation[];
  try {
    installations = await registry.listInstallations();
  } catch (cause) {
    if (cause instanceof PersonalMeshEntitlementError) throw cause;
    throw entitlementCause("network_unavailable", cause);
  }
  if (!personalMeshInstallationsAreValid(installations)) {
    throw new PersonalMeshEntitlementError(
      "mapping_required",
      "A licensed installation is missing required Sync identity metadata.",
    );
  }
  return installations;
}

function admitCachedPersonalMeshInstallations(
  installations: readonly PersonalMeshInstallation[],
): PersonalMeshInstallation[] | undefined {
  return personalMeshInstallationsAreValid(installations)
    ? cloneInstallations(installations)
    : undefined;
}

/**
 * Whether the provider's rows can be REASONED about at all - which is a lower bar than being a usable
 * mesh installation, deliberately.
 *
 * This used to require a non-empty syncDeviceId AND a non-empty deviceName from every row, and threw
 * for the whole licence when one row missed either. A single machine registered without a display name
 * therefore made activation fail on EVERY device on that licence, with the message "the oldest licensed
 * installation could not be replaced safely" - about a replacement nothing had attempted. There is no
 * in-app way out of that state.
 *
 * A name is cosmetic: it is for a human reading a device list, and one can be derived. An empty
 * syncDeviceId is meaningful but not fatal either - it says the seat belongs to no mesh device, which
 * makes it the SAFEST thing to reclaim, not a reason to refuse. What genuinely cannot be reasoned about
 * is a row with no identity of its own, an unknown platform, or nonsense timestamps: those could be a
 * live device whose record this build cannot parse, and guessing would evict someone real.
 */
function personalMeshInstallationsAreValid(
  installations: readonly PersonalMeshInstallation[],
): boolean {
  return installations.every(
    (installation) =>
      typeof installation.installationId === "string" &&
      installation.installationId.trim().length > 0 &&
      typeof installation.syncDeviceId === "string" &&
      typeof installation.deviceName === "string" &&
      isDevicePlatform(installation.platform) &&
      safeTimestamp(installation.lastActiveAt) &&
      safeTimestamp(installation.createdAt),
  );
}


function isDevicePlatform(value: unknown): value is DevicePlatform {
  return (
    value === "macos" ||
    value === "windows" ||
    value === "linux" ||
    value === "android" ||
    value === "ios"
  );
}

/**
 * A display name for a seat whose provider record carries none.
 *
 * Defined here rather than in each host registry so the Mac and the phones name the same seat the same
 * way; a name that differs per platform reads as two devices in one device list.
 */
export function personalMeshFallbackDeviceName(
  platform: DevicePlatform,
  syncDeviceId: string,
): string {
  const fingerprint = syncDeviceId.trim().slice(0, 8);
  return fingerprint ? `${platform} device (${fingerprint})` : `${platform} device`;
}

/** A seat the provider holds for no mesh device: membership is keyed by syncDeviceId, so it has none.
 *
 * Exported because the control-center projection has to describe the seat pairing will reclaim, and
 * "unclaimed" must mean the same thing there as it does in the eviction order below. Re-deriving it
 * from syncDeviceId in the projection would be the same rule written twice, free to drift.
 */
export const isUnclaimedSeat = (
  installation: PersonalMeshInstallation,
): boolean => installation.syncDeviceId.trim().length === 0;


async function compensateReplacement<TToken>(
  options: Pick<
    PersonalMeshCapacityCoordinatorOptions<TToken>,
    "registry" | "membership"
  >,
  replacement: PersonalMeshReplacementSelection | undefined,
  membershipToken: TToken | undefined,
  failures: unknown[] = [],
): Promise<void> {
  if (replacement) {
    await options.registry
      .restoreInstallation(replacement.installation)
      .catch((cause) => failures.push(cause));
  }
  if (membershipToken !== undefined) {
    await options.membership
      .rollbackEviction(membershipToken)
      .catch((cause) => failures.push(cause));
  }
}

function failureMessages(failures: readonly unknown[]): string {
  return failures
    .map((failure) =>
      failure instanceof Error ? failure.message : String(failure),
    )
    .join("; ");
}

export function personalMeshEntitlementErrorMessage(
  code: PersonalMeshEntitlementErrorCode,
): string {
  switch (code) {
    case "license_conflict":
      return "These devices use different Pro licenses.";
    case "mapping_required":
      return "The oldest licensed installation cannot be matched to a Sync device.";
    case "network_unavailable":
      return "The license service could not be reached. Existing offline access is unchanged.";
    case "neither_licensed":
      return "At least one device must have an active Pro license.";
    case "registration_failed":
      return "The new device could not be registered.";
    case "replacement_failed":
      return "The oldest installation could not be replaced safely.";
    case "rollback_incomplete":
      return "The device registry needs reconciliation before pairing can continue.";
    case "secure_storage_unavailable":
      return "The license could not be saved in protected storage.";
  }
}

function reconciliationSnapshot(
  state: PersonalMeshReconciliationSnapshot["state"],
  registry: PersonalMeshRegistrySnapshot,
  installations = registry.installations.length,
  issue?: PersonalMeshReconciliationIssue,
): PersonalMeshReconciliationSnapshot {
  const actionRequired = state === "action_required";
  const copy =
    state === "idle"
      ? {
          title: "License status",
          description: "License installations have not been checked yet.",
        }
      : state === "checking"
        ? {
            title: "Checking license installations",
            description:
              "Existing offline access stays active while this is checked.",
          }
        : state === "offline"
          ? {
              title: "License service unavailable",
              description:
                "Existing offline access is unchanged. Retry when the network returns.",
            }
          : issue === "replacement_incomplete"
            ? {
                title: "Device replacement needs attention",
                description:
                  "The oldest Sync membership could not be removed. Retry to finish the device replacement.",
              }
            : issue === "mapping_required"
              ? {
                  title: "Device mapping needs repair",
                  description:
                    "A licensed installation cannot be matched to its Sync membership.",
                }
              : issue === "installation_limit_exceeded"
                ? {
                    title: "Too many licensed installations",
                    description:
                      "The licensed-device registry needs reconciliation before another device can pair.",
                  }
                : issue === "local_registration_missing"
                  ? {
                      title: "This device is not registered",
                      description:
                        "Reconnect to the license service before changing the personal mesh.",
                    }
                  : {
                      title: "License installations ready",
                      description: `${installations} of ${registry.maxDevices ?? PERSONAL_MESH_DEVICE_CAP} installations registered.`,
                    };
  return {
    state,
    installations,
    registry: cloneRegistry(registry),
    ...(issue ? { issue } : {}),
    copy,
    actions: {
      retry: {
        visible: state === "offline" || actionRequired,
        enabled: state === "offline" || actionRequired,
      },
    },
  };
}

function cloneInstallations(
  installations: readonly PersonalMeshInstallation[],
): PersonalMeshInstallation[] {
  return installations.map((installation) => ({ ...installation }));
}

function cloneRegistry(
  registry: PersonalMeshRegistrySnapshot,
): PersonalMeshRegistrySnapshot {
  return { ...registry, installations: cloneInstallations(registry.installations) };
}

const unavailableRegistry = (): PersonalMeshRegistrySnapshot => ({ freshness: "unavailable", maxDevices: 0, installations: [] });

function entitlementCause(
  code: PersonalMeshEntitlementErrorCode,
  cause: unknown,
): PersonalMeshEntitlementError {
  if (cause instanceof PersonalMeshEntitlementError) return cause;
  return new PersonalMeshEntitlementError(
    code,
    cause instanceof Error ? cause.message : String(cause),
  );
}
