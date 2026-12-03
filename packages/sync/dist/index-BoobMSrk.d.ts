type DevicePlatform = "macos" | "windows" | "linux" | "android" | "ios";
/**
 * What platform a Node/Electron process is running on, in the mesh's vocabulary.
 *
 * Shared because every desktop answers it about ITSELF and then advertises the answer to the whole
 * mesh - and when one of them answered "macos" unconditionally, every peer in the mesh listed the
 * Windows machine as a Mac. One mapping, so a new platform cannot be right in one app and wrong in
 * the next.
 */
declare function devicePlatformFromNode(nodePlatform: string): DevicePlatform;
interface DeviceCapabilities {
    /** This host has a model package receive sink and can register verified model files. */
    modelTransfer?: boolean;
}
interface DeviceInfo {
    id: string;
    name: string;
    platform: DevicePlatform;
    version: string;
    host: string;
    port: number;
    /** Live model gateway port, when the paired Desktop advertises it. */
    gatewayPort?: number;
    /** Authenticated private-network host for the same device. */
    privateHost?: string;
    capabilities?: DeviceCapabilities;
}
interface DiscoveredDevice extends DeviceInfo {
    lastSeen: number;
    /** Discovery routes currently reporting this device. Composite discovery owns this presence. */
    routeIds?: string[];
}
interface PairedDevice extends DeviceInfo {
    sharedSecret: string;
    /** Random generation for this exact trust relationship. A later explicit re-pair gets a new id. */
    membershipId?: string;
    pairedAt: number;
    lastConnected?: number;
}
interface PairingChallenge {
    version: 3;
    publicKey: string;
    nonce: string;
    proof: string;
    timestamp: number;
}
interface PairingResponse {
    version: 3;
    proof: string;
    deviceInfo: DeviceInfo;
}
type PairingStatus = "idle" | "waiting" | "verifying" | "success" | "failed";
type TransferType = "text" | "file" | "files";
interface TransferMetadata {
    id: string;
    type: TransferType;
    timestamp: number;
    direction: "send" | "receive";
    deviceId: string;
    deviceName: string;
}
interface TextTransfer extends TransferMetadata {
    type: "text";
    content: string;
}
interface FileTransfer extends TransferMetadata {
    type: "file";
    fileName: string;
    fileSize: number;
    mimeType: string;
    filePath?: string;
    durationMs?: number;
    speedBytesPerSec?: number;
}
interface FilesTransfer extends TransferMetadata {
    type: "files";
    files: Array<{
        fileName: string;
        fileSize: number;
        mimeType: string;
        filePath?: string;
    }>;
    totalSize: number;
}
type Transfer = TextTransfer | FileTransfer | FilesTransfer;
interface TransferProgress {
    transferId: string;
    bytesTransferred: number;
    totalBytes: number;
    percentage: number;
    currentFile?: string;
    speedBytesPerSec?: number;
    etaSeconds?: number;
    elapsedMs?: number;
}
interface TransferQueueItem {
    id: string;
    fileName: string;
    fileSize: number;
    status: "pending" | "transferring" | "completed" | "failed";
    progress: number;
    direction: "send" | "receive";
}
type MessageType = "ping" | "pong" | "pair_request" | "pair_challenge" | "pair_response" | "pair_confirm" | "pair_complete" | "pair_ack" | "pair_reject" | "pair_entitlement" | "hello" | "whois" | "whois_reply" | "membership_revoke" | "membership_ack" | "text" | "file_request" | "file_accept" | "file_reject" | "file_chunk" | "file_complete" | "file_ack" | "app" | "error";
interface Message {
    type: MessageType;
    id: string;
    timestamp: number;
    payload?: unknown;
}
/** Generic encrypted application message: a channel name + arbitrary payload.
 * Lets features (memory sync, clipboard sync, ...) ride the paired channel
 * without each needing its own protocol message type. */
interface AppMessage extends Message {
    type: "app";
    payload: {
        channel: string;
        data: unknown;
    };
}
/** Reconnect greeting: identifies the device so an already-paired peer can
 * resume with the stored shared secret, skipping the pairing handshake. */
interface HelloMessage extends Message {
    type: "hello";
    payload: {
        deviceInfo: DeviceInfo;
        purpose?: "active" | "revocation";
        membershipId?: string;
    };
}
interface PingMessage extends Message {
    type: "ping";
}
interface PongMessage extends Message {
    type: "pong";
}
interface PairRequestMessage extends Message {
    type: "pair_request";
    payload: {
        version: 3;
        deviceInfo: DeviceInfo;
        membershipId: string;
        publicKey: string;
        nonce: string;
        /**
         * Which secret the initiator authenticated this transcript with.
         *
         * Absent means the human code, so every existing peer keeps working unchanged. Both sides MUST
         * derive under the same kind or the proofs cannot verify - the responder cannot simply decide to
         * go silent on its own, which would break an ordinary coded pairing between two licensed devices.
         *
         * Not security-critical to trust: claiming "mesh" only makes the responder derive with a secret
         * the caller must already hold, and claiming "code" only makes it ask its owner for one.
         */
        auth?: "mesh";
    };
}
interface MembershipRevokeMessage extends Message {
    type: "membership_revoke";
    payload: {
        membershipId: string;
        revocationId: string;
        requestedAt: number;
    };
}
interface MembershipAckMessage extends Message {
    type: "membership_ack";
    payload: {
        membershipId: string;
        revocationId: string;
        outcome: "applied" | "duplicate" | "stale";
    };
}
interface PairChallengeMessage extends Message {
    type: "pair_challenge";
    payload: PairingChallenge;
}
interface PairResponseMessage extends Message {
    type: "pair_response";
    payload: PairingResponse;
}
interface PairConfirmMessage extends Message {
    type: "pair_confirm";
    payload: {
        deviceInfo: DeviceInfo;
    };
}
interface PairCompleteMessage extends Message {
    type: "pair_complete";
    payload: {
        deviceInfo: DeviceInfo;
    };
}
interface PairAckMessage extends Message {
    type: "pair_ack";
    payload: {
        deviceInfo: DeviceInfo;
    };
}
interface PairRejectMessage extends Message {
    type: "pair_reject";
    payload: {
        reason: string;
        /** Untrusted route identity hint. Pairing or the saved secret still proves the device. */
        deviceInfo?: DeviceInfo;
    };
}
/**
 * Provider-neutral credential carried only inside the restricted encrypted pairing channel.
 *
 * Shared Sync owns this wire contract. Private Pro host adapters map `secret` and
 * `entitlementId` to their licensing provider and protected storage.
 */
interface PairingEntitlementCredential {
    version: 1;
    entitlementId: string;
    secret: string;
    expiresAt: string | null;
    maxDevices?: number;
    verifiedAt: number;
}
type PairingEntitlementPayload = {
    kind: "claim";
    claim: PairingEntitlementClaimPayload;
} | {
    kind: "credential";
    entitlementId: string;
    credential: PairingEntitlementCredential;
} | {
    kind: "ready";
    entitlementId: string;
} | {
    kind: "commit";
    entitlementId: string;
} | {
    kind: "ack";
    entitlementId: string;
} | {
    kind: "reject";
    code: "license_conflict" | "neither_licensed" | "registration_failed";
};
interface PairingEntitlementClaimPayload {
    status: "unlicensed" | "licensed";
    entitlementId?: string;
}
interface PairEntitlementMessage extends Message {
    type: "pair_entitlement";
    payload: PairingEntitlementPayload;
}
interface TextMessage extends Message {
    type: "text";
    payload: {
        content: string;
    };
}
interface FileRequestMessage extends Message {
    type: "file_request";
    payload: {
        fileName: string;
        fileSize: number;
        mimeType: string;
        checksum: string;
        httpUrl?: string;
        /** Small host-owned manifest used to admit/register the received file. */
        metadata?: unknown;
    };
}
interface FileAcceptMessage extends Message {
    type: "file_accept";
    payload: {
        requestId: string;
        uploadUrl?: string;
        /** One-time proof for that endpoint, so only this transfer can use it. */
        uploadToken?: string;
        /**
         * The nonce for this payload, base64, when the endpoint expects an encrypted stream.
         *
         * The KEY never travels: both devices derive it from the pairing secret they already share. The
         * nonce must, because it is unique per payload and only the side that offered the endpoint knows
         * it. An endpoint offered without one is an endpoint in the clear.
         */
        uploadNonce?: string;
        /**
         * Where the endpoint expects the payload to resume, in payload bytes.
         *
         * Absent means from the beginning. A receiver that already holds part of a payload says so here,
         * so a transfer that died most of the way through does not start again from nothing.
         */
        uploadOffset?: number;
        /** Byte offset already durably staged by the receiver. Must align to the protocol chunk size. */
        resumeOffset?: number;
    };
}
interface FileRejectMessage extends Message {
    type: "file_reject";
    payload: {
        requestId: string;
        reason: string;
        /** True when the user stopped the transfer, rather than the transport failing. */
        cancelled?: boolean;
    };
}
interface FileChunkMessage extends Message {
    type: "file_chunk";
    payload: {
        requestId: string;
        chunkIndex: number;
        totalChunks: number;
        data: string;
    };
}
interface FileCompleteMessage extends Message {
    type: "file_complete";
    payload: {
        requestId: string;
        checksum: string;
    };
}
interface FileAckMessage extends Message {
    type: "file_ack";
    payload: {
        requestId: string;
        success: boolean;
        /** Receiver progress for bounded-window flow control. */
        bytesReceived?: number;
        /** True only after the sink verifies, commits, and registers the file. */
        complete?: boolean;
        error?: string;
        /** True when the user stopped the transfer, rather than the transport failing. */
        cancelled?: boolean;
    };
}
interface ErrorMessage extends Message {
    type: "error";
    payload: {
        code: string;
        message: string;
        originalMessageId?: string;
    };
}
type ConnectionStatus = "disconnected" | "connecting" | "connected" | "pairing";
type PairingStep = "idle" | "connecting" | "sending_request" | "waiting_for_passphrase" | "deriving_key" | "sending_challenge" | "waiting_for_challenge" | "responding_to_challenge" | "verifying_response" | "confirming" | "success" | "failed";
interface ConnectionState {
    status: ConnectionStatus;
    device?: DeviceInfo;
    error?: string;
    /** Verbose status message for UI display */
    statusMessage?: string;
    /** Current step in the pairing process */
    pairingStep?: PairingStep;
}
interface AppSettings {
    deviceName: string;
    deviceId: string;
    autoAcceptFromPaired: boolean;
    saveDirectory: string;
    notificationsEnabled: boolean;
}
interface StoredData {
    settings: AppSettings;
    pairedDevices: PairedDevice[];
    transferHistory: Transfer[];
}

declare const DEFAULT_MEMBERSHIP_REVOCATION_TIMEOUT_MS = 10000;
type MembershipRevocationOutcome = "applied" | "duplicate" | "stale";
interface PendingMembershipRevocation {
    device: DeviceInfo;
    membershipId: string;
    revocationId: string;
    revocationSecret: string;
    requestedAt: number;
    dismissedAt?: number;
}
interface MembershipRevocationTombstone {
    deviceId: string;
    membershipId: string;
    revocationId: string;
    revocationSecret: string;
    revokedAt: number;
}
/**
 * Last-mile durable storage. Each mutation must be atomic for one device. The shared coordinator
 * decides every state transition; hosts only map these records to SQLite, Keychain, or AsyncStorage.
 */
interface MembershipRevocationPersistence {
    getActive(deviceId: string): Promise<PairedDevice | undefined> | PairedDevice | undefined;
    beginLocal(active: PairedDevice, pending: PendingMembershipRevocation): Promise<boolean> | boolean;
    listPending(): Promise<PendingMembershipRevocation[]> | PendingMembershipRevocation[];
    getPending(deviceId: string): Promise<PendingMembershipRevocation | undefined> | PendingMembershipRevocation | undefined;
    getTombstone(deviceId: string, membershipId: string): Promise<MembershipRevocationTombstone | undefined> | MembershipRevocationTombstone | undefined;
    applyRemote(expectedActive: PairedDevice, tombstone: MembershipRevocationTombstone): Promise<boolean> | boolean;
    completeLocal(pending: PendingMembershipRevocation, tombstone: MembershipRevocationTombstone): Promise<boolean> | boolean;
    setPendingDismissed(deviceId: string, revocationId: string, dismissedAt?: number): Promise<boolean> | boolean;
    getRevocationSecret(deviceId: string, membershipId: string): Promise<string | undefined> | string | undefined;
}
interface MembershipRevocationSnapshot {
    device: DeviceInfo;
    membershipId: string;
    revocationId: string;
    stage: "pending" | "delivering" | "completed" | "failed";
    requestedAt: number;
    updatedAt: number;
    dismissedAt?: number;
    error?: string;
    copy: {
        title: string;
        description: string;
    };
    actions: {
        retry: {
            visible: boolean;
            enabled: boolean;
            label: string;
        };
        dismiss: {
            visible: boolean;
            enabled: boolean;
            label: string;
        };
    };
}
interface MembershipRevocationChannel {
    blockApplicationTraffic(deviceId: string, membershipId: string): void;
    sendOnActiveSession(deviceId: string, message: MembershipRevokeMessage): boolean;
    connectRestricted(pending: PendingMembershipRevocation): Promise<void>;
    sendOnRestrictedSession(deviceId: string, membershipId: string, message: MembershipRevokeMessage): boolean;
    sendAcknowledgement(deviceId: string, membershipId: string, message: MembershipAckMessage): boolean;
    closeMembershipSession(deviceId: string, membershipId: string): void;
}
interface MembershipRevocationCoordinatorOptions {
    localDeviceId: string;
    persistence: MembershipRevocationPersistence;
    channel: MembershipRevocationChannel;
    onChanged?: (snapshot: MembershipRevocationSnapshot) => void;
    onRevoked?: (deviceId: string, membershipId: string, direction: "local" | "remote") => void;
}
declare class MembershipRevocationCoordinator {
    private readonly options;
    private snapshots;
    private deliveries;
    constructor(options: MembershipRevocationCoordinatorOptions);
    start(): Promise<void>;
    list(): MembershipRevocationSnapshot[];
    /** An explicit new membership generation supersedes every older revocation for the device. */
    supersede(deviceId: string): void;
    forget(deviceId: string, expectedMembershipId?: string): Promise<MembershipRevocationSnapshot | undefined>;
    retry(device: DeviceInfo): Promise<boolean>;
    dismiss(revocationId: string): Promise<boolean>;
    receive(deviceId: string, message: MembershipRevokeMessage | MembershipAckMessage): Promise<void>;
    private deliver;
    private deliverOnce;
    private isCurrent;
    private receiveRevocation;
    private receiveAcknowledgement;
    private project;
}
declare function projectMembershipRevocationCopy(stage: MembershipRevocationSnapshot["stage"], deviceName: string, error?: string): MembershipRevocationSnapshot["copy"];

type PersonalMeshEntitlementErrorCode = "license_conflict" | "mapping_required" | "network_unavailable" | "neither_licensed" | "registration_failed" | "replacement_failed" | "rollback_incomplete" | "secure_storage_unavailable";
declare class PersonalMeshEntitlementError extends Error {
    readonly code: PersonalMeshEntitlementErrorCode;
    readonly name = "PersonalMeshEntitlementError";
    constructor(code: PersonalMeshEntitlementErrorCode, message?: string);
}
/**
 * Whether THIS install is admitted to the licensed-device roster.
 *
 * Three states, because "we have not heard from the roster yet" is not the same as "this device was
 * deactivated". Collapsing them into a boolean forces a choice between two bugs: default false and Pro
 * is revoked on every cold start and for anyone offline; default true and a deactivated device keeps
 * paid features forever.
 */
type ProDeviceAdmission = "unknown" | "active" | "inactive";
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
declare function hasProAccess(input: {
    hasCredential: boolean;
    admission: ProDeviceAdmission;
}): boolean;
interface PersonalMeshInstallation {
    /** Opaque identity supplied by the private entitlement-registry adapter. */
    installationId: string;
    syncDeviceId: string;
    deviceName: string;
    platform: DevicePlatform;
    /** Factual authenticated activity. Never substitute registration time for this value. */
    lastActiveAt: number;
    createdAt: number;
}
interface PairingEntitlementClaim {
    /**
     * `licensed` means this local installation is present in the authoritative registry and may
     * sponsor pairing admission. A protected credential by itself is not pairing authority.
     */
    status: "unlicensed" | "licensed";
    /** Stable, non-secret identity used only to detect two different entitlements. */
    entitlementId?: string;
}
type PairingEntitlementResolution = {
    kind: "already_aligned";
    entitlementId: string;
} | {
    kind: "bootstrap_local";
    entitlementId: string;
} | {
    kind: "bootstrap_remote";
    entitlementId: string;
} | {
    kind: "failed";
    code: "neither_licensed" | "license_conflict";
};
interface PersonalMeshReplacementSelection {
    installation: PersonalMeshInstallation;
}
interface PersonalMeshRegistrationInput {
    syncDeviceId: string;
    deviceName: string;
    platform: DevicePlatform;
}
interface PersonalMeshRegistryAdapter {
    /** Total device seats granted by the active entitlement. */
    maxDevices?(): number;
    listInstallations(): Promise<PersonalMeshInstallation[]>;
    registerInstallation(input: PersonalMeshRegistrationInput): Promise<PersonalMeshInstallation>;
    deregisterInstallation(installationId: string): Promise<void>;
    restoreInstallation(installation: PersonalMeshInstallation): Promise<PersonalMeshInstallation>;
    /**
     * Persist current Sync identity on an existing provider installation without consuming a seat.
     *
     * Providers that already return current identity from `listInstallations` may omit this.
     */
    ensureInstallation?(installation: PersonalMeshInstallation, input: PersonalMeshRegistrationInput): Promise<PersonalMeshInstallation>;
    /**
     * Record factual authenticated activity only when the provider supports a compatible operation.
     *
     * Providers whose heartbeat API changes lease/monitoring semantics must return `unsupported`.
     * Shared Sync never substitutes registration time or silently starts a provider heartbeat.
     */
    recordActivity?(installationId: string, activeAt: number): Promise<{
        status: "recorded";
    } | {
        status: "unsupported";
        reason: string;
    }>;
}
/**
 * Restricted protected-storage boundary. The credential type stays opaque to shared Sync and must
 * only cross the authenticated pairing entitlement channel.
 */
interface PairingEntitlementCredentialAdapter<TCredential, TPreparedImport> {
    inspect(): Promise<PairingEntitlementClaim>;
    exportCredential(): Promise<TCredential>;
    prepareImport(credential: TCredential): Promise<TPreparedImport>;
    commitImport(prepared: TPreparedImport): Promise<void>;
    rollbackImport(prepared: TPreparedImport): Promise<void>;
}
interface PersonalMeshMembershipReplacementAdapter<TToken> {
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
interface PersonalMeshReplacementRecoveryAdapter {
    /**
     * Resume every durably committed membership replacement left by an interrupted pairing.
     *
     * Storage and bilateral revocation remain host adapters. Shared reconciliation owns when this
     * recovery runs and how an incomplete replacement is projected.
     */
    resumeCommittedEvictions(): Promise<void>;
}
type PersonalMeshRegistryFreshness = "fresh" | "cached" | "unavailable";
interface PersonalMeshRegistrySnapshot {
    freshness: PersonalMeshRegistryFreshness;
    /** Last provider-verified device capacity. Zero means no valid capacity is available. */
    maxDevices?: number;
    installations: readonly PersonalMeshInstallation[];
    checkedAt?: number;
}
interface PersonalMeshRegistryCacheAdapter {
    load(): Promise<PersonalMeshRegistrySnapshot | undefined>;
    save(snapshot: PersonalMeshRegistrySnapshot): Promise<void>;
}
interface PersonalMeshMembershipReconciliationAdapter {
    /** Device ids with an active local bilateral Sync membership. */
    listActiveDeviceIds(): Promise<readonly string[]>;
    /**
     * Durably begin the normal bilateral revocation lifecycle for one retired installation.
     * Delivery may finish later when that device is reachable.
     */
    retireDevice(deviceId: string): Promise<void>;
}
interface PreparedPersonalMeshRegistration<TToken> {
    id: string;
    installation: PersonalMeshInstallation;
    registrationCreated: boolean;
    replaced?: PersonalMeshReplacementSelection;
    membershipToken?: TToken;
    state: "prepared" | "committed" | "finalized" | "rolled_back";
}
interface PersonalMeshRegistrationCoordinatorOptions<TToken> {
    registry: PersonalMeshRegistryAdapter;
    membership: PersonalMeshMembershipReplacementAdapter<TToken>;
    createTransactionId?: () => string;
}
interface PreparedPersonalMeshCapacity<TToken> {
    id: string;
    replaced?: PersonalMeshReplacementSelection;
    membershipToken?: TToken;
    state: "prepared" | "committed" | "finalized" | "rolled_back";
}
interface PersonalMeshCapacityCoordinatorOptions<TToken> {
    localDeviceId: string;
    registry: PersonalMeshRegistryAdapter;
    membership: PersonalMeshMembershipReplacementAdapter<TToken>;
    createTransactionId?: () => string;
}
type PersonalMeshReconciliationReason = "launch" | "foreground" | "network_recovered" | "peer_connected"
/** A discovered device asked to join. The roster is confirmed before it is answered. */
 | "peer_admission" | "registry_changed" | "manual";
type PersonalMeshReconciliationIssue = "installation_limit_exceeded" | "local_registration_missing" | "mapping_required" | "replacement_incomplete";
interface PersonalMeshReconciliationSnapshot {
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
        retry: {
            visible: boolean;
            enabled: boolean;
        };
    };
}
interface PersonalMeshReconciliationCoordinatorOptions {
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
/**
 * Shared launch/foreground/network reconciliation owner.
 *
 * A provider outage never changes cached Pro access or removes a Sync membership. When reachable,
 * this admits the licensed-device registry and its recoverable Sync mappings into one UI-ready state.
 */
declare class PersonalMeshReconciliationCoordinator {
    private readonly options;
    private snapshot;
    private operation?;
    constructor(options: PersonalMeshReconciliationCoordinatorOptions);
    getSnapshot(): PersonalMeshReconciliationSnapshot;
    reconcile(reason: PersonalMeshReconciliationReason): Promise<PersonalMeshReconciliationSnapshot>;
    private run;
    private publish;
    /**
     * Every reconcile shares the one in flight, so a listing that never answers (a request started
     * while the OS had cut this app's network, say) used to hold every later reconcile forever: the
     * roster never refreshed and gossiped routes were never acted on. Past the limit it is offline,
     * exactly as a failed request is, and the cached roster stands.
     */
    private listWithinTime;
    private now;
    private cachedRegistry;
}
interface PersonalMeshDeviceEvictionCoordinatorOptions<TToken> {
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
    onRegistryChanged?(installation: PersonalMeshInstallation): void | Promise<void>;
}
/**
 * Shared direct-eviction transaction.
 *
 * The authoritative installation is removed from the entitlement registry and its local Sync
 * membership is converted into the normal bilateral revocation lifecycle. Hosts only translate
 * provider calls and persist the opaque membership token.
 */
declare class PersonalMeshDeviceEvictionCoordinator<TToken> {
    private readonly options;
    constructor(options: PersonalMeshDeviceEvictionCoordinatorOptions<TToken>);
    /**
     * Remove a device from the mesh. Answers the installation that was released, or nothing when the
     * registry had none to release.
     */
    evict(syncDeviceId: string): Promise<PersonalMeshInstallation | undefined>;
}
declare function resolvePairingEntitlement(local: PairingEntitlementClaim, remote: PairingEntitlementClaim): PairingEntitlementResolution;
/**
 * Project protected credential state into the authoritative claim used by pairing.
 *
 * An evicted installation may retain its protected credential for an explicit reactivation, but it
 * cannot vouch for Sync admission until its canonical device id is present in the registry. When
 * paired with an admitted installation, the normal bootstrap transaction registers it again.
 */
declare function projectPairingEntitlementClaim(credentialClaim: PairingEntitlementClaim, localDeviceId: string, installations: readonly Pick<PersonalMeshInstallation, "syncDeviceId">[]): PairingEntitlementClaim;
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
declare function personalMeshEvictionOrder(installations: readonly PersonalMeshInstallation[], input: Pick<PersonalMeshRegistrationInput, "syncDeviceId"> & {
    localDeviceId?: string;
}): PersonalMeshInstallation[];
declare function selectOldestPersonalMeshInstallation(installations: readonly PersonalMeshInstallation[], input: Pick<PersonalMeshRegistrationInput, "syncDeviceId">): PersonalMeshReplacementSelection | undefined;
/**
 * Shared owner for freeing one registry slot on the already licensed peer.
 *
 * The exporting peer is the only side that can safely stage removal of an existing mesh member.
 * The receiving peer registers its own installation after the slot is prepared. Pairing commits or
 * rolls back both sides through the restricted entitlement channel.
 */
declare class PersonalMeshCapacityCoordinator<TToken> {
    private readonly options;
    private readonly prepared;
    constructor(options: PersonalMeshCapacityCoordinatorOptions<TToken>);
    prepare(input: PersonalMeshRegistrationInput): Promise<PreparedPersonalMeshCapacity<TToken>>;
    commit(transactionId: string): Promise<void>;
    rollback(transactionId: string): Promise<void>;
    finalize(transactionId: string): Promise<void>;
    private recordPrepared;
    private requirePrepared;
}
/**
 * Shared owner for an entitlement-registry seat replacement.
 *
 * The host adapter performs only provider/storage operations. This coordinator decides which
 * installation is replaced, requires a recoverable Sync mapping, stages membership eviction before
 * freeing the registry seat, and compensates both sides when registration or commit fails.
 */
declare class PersonalMeshRegistrationCoordinator<TToken> {
    private readonly options;
    private readonly prepared;
    constructor(options: PersonalMeshRegistrationCoordinatorOptions<TToken>);
    prepare(input: PersonalMeshRegistrationInput): Promise<PreparedPersonalMeshRegistration<TToken>>;
    commit(transactionId: string): Promise<void>;
    rollback(transactionId: string): Promise<void>;
    finalize(transactionId: string): Promise<void>;
    get(transactionId: string): PreparedPersonalMeshRegistration<TToken> | undefined;
    private recordPrepared;
    private requirePrepared;
}
/**
 * A display name for a seat whose provider record carries none.
 *
 * Defined here rather than in each host registry so the Mac and the phones name the same seat the same
 * way; a name that differs per platform reads as two devices in one device list.
 */
declare function personalMeshFallbackDeviceName(platform: DevicePlatform, syncDeviceId: string): string;
/** A seat the provider holds for no mesh device: membership is keyed by syncDeviceId, so it has none.
 *
 * Exported because the control-center projection has to describe the seat pairing will reclaim, and
 * "unclaimed" must mean the same thing there as it does in the eviction order below. Re-deriving it
 * from syncDeviceId in the projection would be the same rule written twice, free to drift.
 */
declare const isUnclaimedSeat: (installation: PersonalMeshInstallation) => boolean;
declare function personalMeshEntitlementErrorMessage(code: PersonalMeshEntitlementErrorCode): string;

type SyncControlServiceState = "idle" | "starting" | "running" | "error";
type SyncDiscoveryScanState = "idle" | "scanning" | "settled" | "failed";
type SyncManagedDeviceState = "connected" | "available" | "offline" | "needs_repair" | "revocation_pending";
type SyncDevicePendingAction = "pair" | "reconnect" | "disconnect" | "rename" | "evict" | "retry_eviction" | "dismiss_eviction" | "send_model";
type SyncActionDisabledReason = "service_not_running" | "pairing_code_required" | "mesh_full" | "action_pending" | "unavailable" | "unsupported";
type SyncRouteKind = "lan" | "private" | "nearby" | "unknown";
interface SyncControlAction {
    visible: boolean;
    enabled: boolean;
    disabledReason?: SyncActionDisabledReason;
}
interface SyncRouteDisplay {
    id?: string;
    kind: SyncRouteKind;
    label: "WiFi" | "Private network" | "Nearby" | "Unknown";
}
interface SyncSavedDeviceFact extends DeviceInfo {
    alias?: string;
    pairedAt: number;
    lastSeenAt?: number;
    /**
     * Whether this device still holds the credential for that pairing.
     *
     * Reported as data because only the host knows. It decides whether a device the peer did not
     * recognise can simply be reconnected - the user already proved possession of the code once - or
     * whether the code genuinely has to be entered again.
     */
    hasCredential?: boolean;
}
interface SyncDiscoveredDeviceFact extends DeviceInfo {
    lastSeenAt?: number;
    availableRouteIds?: readonly string[];
}
interface SyncDeviceCapabilities {
    canReceiveModels: boolean;
}
interface SyncControlCenterInput {
    serviceState: SyncControlServiceState;
    serviceError?: string;
    localDevice?: DeviceInfo;
    /** Sole device-roster authority. Paired rows only enrich these installations. */
    registry: PersonalMeshRegistrySnapshot;
    availableRouteIds?: readonly string[];
    paired: readonly SyncSavedDeviceFact[];
    discovered: readonly SyncDiscoveredDeviceFact[];
    connectedIds: readonly string[];
    repairDeviceIds?: readonly string[];
    routeByDeviceId?: Readonly<Record<string, string | undefined>>;
    issueByDeviceId?: Readonly<Record<string, string | undefined>>;
    capabilityByDeviceId?: Readonly<Record<string, SyncDeviceCapabilities | undefined>>;
    pairingCodeReady: boolean;
    discoveryState: SyncDiscoveryScanState;
    discoveryError?: string;
    localRenamePending?: boolean;
    pendingActionByDeviceId?: Readonly<Record<string, SyncDevicePendingAction | undefined>>;
    membershipRevocations?: readonly MembershipRevocationSnapshot[];
    runtimeHealth?: SyncDiscoverabilityHealthInput;
    maxDevices?: number;
    /**
     * The STORED discoverability choice, or absent if the person has never made one.
     *
     * Absent is resolved against `licensed` rather than defaulting to on: an unlicensed device should
     * not offer itself to strangers on the network until asked. See effectiveDiscoverable.
     */
    discoverable?: boolean;
    /** Whether this device holds a licensed mesh seat. Absent is treated as licensed, which keeps an
     * existing install's behaviour unchanged until its host passes the flag. */
    licensed?: boolean;
    /** A toggle in flight, so the switch can be held rather than flicking back under the finger. */
    discoverabilityPending?: boolean;
}
interface SyncManagedDevice extends DeviceInfo {
    installationId?: string;
    saved: boolean;
    state: SyncManagedDeviceState;
    /**
     * Is this device on the network right now?
     *
     * Separate from `state` because state resolution is a priority list, not a set: `needs_repair` wins
     * over `available`, so a discovered device that has lost its credential reports needs_repair and its
     * presence disappears from the projection. That device is the MOST actionable thing on screen - it is
     * right there and one code away from working - and inferring presence from state filed it next to
     * devices that had been off for hours.
     */
    onNetwork: boolean;
    /**
     * Listed from this install's own pairing because there is no licence roster to read: no answer
     * from the provider yet, and none cached. The roster is still the authority; this says the row is
     * the device this install is paired with, not yet confirmed on the licence.
     */
    rosterUnverified?: true;
    pairedAt?: number;
    lastSeenAt?: number;
    route: SyncRouteDisplay;
    availableRoutes: SyncRouteDisplay[];
    issue?: string;
    pendingAction?: SyncDevicePendingAction;
    actions: {
        pair: SyncControlAction;
        pairAgain: SyncControlAction;
        reconnect: SyncControlAction;
        disconnect: SyncControlAction;
        rename: SyncControlAction;
        evict: SyncControlAction;
        retryEviction: SyncControlAction;
        dismissEviction: SyncControlAction;
        sendModel: SyncControlAction;
    };
    membershipRevocation?: MembershipRevocationSnapshot;
    membershipRepair?: {
        /**
         * Which situation this is, so a surface can choose its words and its icon without inspecting
         * anything or comparing labels.
         *
         * `reconnect` - the credential is here and the peer simply did not recognise us; another handshake
         * may be all it takes. `pair` - the credential is gone, so there is nothing to reconnect with and
         * the peer's code is genuinely required. `pair_again` - an unfinished eviction has to be replaced
         * by a new pairing.
         */
        kind: "reconnect" | "pair" | "pair_again";
        title: string;
        description: string;
        actionLabel: string;
    };
    evictionConfirmation: {
        title: string;
        description: string;
        confirmLabel: string;
    };
}
interface SyncControlCenterProjection {
    local: {
        /**
         * `hidden` is the service running with advertising deliberately off - a CHOICE, not a fault.
         *
         * It is a separate state from `error` on purpose. A device that cannot be found because mDNS is
         * broken and a device that cannot be found because you asked for that are the same symptom and
         * opposite problems, and one of them must not be reported as something to fix.
         */
        state: "off" | "starting" | "discoverable" | "hidden" | "error";
        device?: DeviceInfo;
        routes: SyncRouteDisplay[];
        error?: string;
        discovery: {
            state: SyncDiscoveryScanState;
            error?: string;
        };
        rename: SyncControlAction;
        scan: SyncControlAction;
        /** Whether this device is advertising itself for new devices to find. */
        discoverable: boolean;
        /** Turn advertising on or off. Disabled when the service is not running to toggle. */
        setDiscoverable: SyncControlAction;
        /** What being hidden does and does not affect, so no screen has to write this itself. */
        discoverabilityNotice?: string;
        health?: SyncDiscoverabilityHealthProjection;
    };
    mesh: {
        used: number;
        remaining: number;
        max: number;
        full: boolean;
        /**
         * What pairing ANOTHER device will do when the roster is already at the licensed ceiling.
         *
         * Present only when the entitlement layer would reclaim a seat instead of refusing, and it names
         * the seat it would take. Absent means a full mesh really is a dead end for pairing - which is
         * a host that asked for a smaller mesh, where refusing beats evicting a device silently.
         */
        reclaim?: {
            installationId: string;
            deviceName: string;
            /** A seat the provider holds for no device at all. Reclaimed before any real device. */
            unclaimed: boolean;
        };
        /**
         * The one sentence to show about capacity, or nothing when there is nothing to say.
         *
         * Projected here rather than written in each app so macOS, iOS and Android state the same fact in
         * the same words - the mobile summary previously hardcoded its own copy and drifted.
         */
        notice?: string;
        registry: {
            freshness: PersonalMeshRegistrySnapshot["freshness"];
            stale: boolean;
            label: string;
            description: string;
            checkedAt?: number;
        };
    };
    /**
     * Three groups, from two facts: is this device on my roster, and is it on the network now.
     *
     *   available - NOT saved, on the network      (a device you could pair with)
     *   paired    - saved, on the network          (a device you can use right now)
     *   saved     - saved, NOT on the network      (a device you have, currently away)
     *
     * The fourth combination does not exist: a device that is neither saved nor present is not a device
     * this install knows about, which is exactly why an evicted machine that has gone quiet disappears
     * instead of lingering in a list.
     */
    available: SyncManagedDevice[];
    paired: SyncManagedDevice[];
    saved: SyncManagedDevice[];
    /** Everything on the network, saved or not: `available` + `paired`. */
    reachable: SyncManagedDevice[];
    /**
     * EVERY device on this mesh, present or away: `paired` + `saved` + `available`.
     *
     * The list for any surface that asks "which devices exist", as opposed to "which can I reach". A
     * per-device receive rule and an ambient-sharing destination are both that question, and both were
     * handed `saved` - the split that exists so the roster can show present and absent devices apart.
     * The destination picker then offered a Windows machine that was offline, omitted the two phones
     * reading "Connected now" directly above it, and counted "all 1 paired device" with two connected.
     *
     * Composed here rather than in each screen, because a list assembled per surface is a list each
     * surface can assemble differently - which is what happened.
     */
    allDevices: SyncManagedDevice[];
    /**
     * The device list already divided and labelled, in the order a screen shows it.
     *
     * Here because BOTH hosts were deciding it, and a decision made twice is made differently. Desktop
     * rendered SAVED and AVAILABLE on the screen and pushed the licensed roster into a side panel of its
     * own; the licence count and the eviction control for a device that was merely licensed lived only
     * there. So "which devices exist" had one answer on the main screen and another behind a panel, and
     * the local device appeared in neither list it belonged to.
     *
     * A host renders `label`, `description` and `devices`. It chooses nothing: not the order, not the
     * headings, not which device belongs where. That is what keeps desktop and mobile showing one roster.
     *
     * Two sections, not three. A device that holds a seat and is not on the network right now IS a saved
     * device - that is what the word means to the person reading it - so the licence roster fills `saved`
     * rather than earning a section of its own. The alternative put the same machine in two places
     * depending on whether this install happened to hold a credential for it.
     *
     * An empty section is still returned, with its `emptyMessage`, because "you have no devices away" is
     * a fact worth stating and a section that vanishes reads as one that failed to load.
     */
    sections: SyncDeviceSection[];
}
/** One labelled group of devices, ready to render. */
interface SyncDeviceSection {
    id: "available" | "saved";
    label: string;
    description?: string;
    emptyMessage: string;
    devices: SyncManagedDevice[];
}
declare function projectSyncControlCenter(input: SyncControlCenterInput): SyncControlCenterProjection;
/**
 * Can this device be acted on right now?
 *
 * Exported because a surface that moves reachable devices into its "available" section has to remove
 * exactly those from its saved section, and the two must agree. Re-testing `state` by hand in a screen
 * is the same rule written twice, and the failure it produces - a device in both lists, or neither -
 * is the kind nobody notices in review.
 */
declare function isSyncDeviceReachable(device: SyncManagedDevice): boolean;
declare function syncRouteDisplay(routeId: string | undefined): SyncRouteDisplay;
/**
 * What eviction actually does, stated before the user commits to it.
 *
 * Provider eviction does not need the target online: the seat frees immediately either way. What
 * DOES depend on reachability is clearing the target's saved credential, so the copy must not
 * promise that a device we cannot reach has already been cleaned up. Saying "removed" for an offline
 * device would be a claim we cannot support.
 *
 * One projection, so macOS, iOS and Android state the same facts in the same words.
 */
declare function projectMembershipEvictionConfirmation(deviceName: string, reachable: boolean): SyncManagedDevice["evictionConfirmation"];

/** Legacy default for credentials issued before the provider limit was saved. */
declare const PERSONAL_MESH_DEVICE_CAP = 5;
interface DeviceCapPolicy {
    /** Maximum distinct paired peers granted by the active entitlement. */
    limit(): number;
}
/**
 * The personal-mesh policy. Sync is Pro-only, so there is one limit, not a tier ladder.
 *
 * The entitlement supplies the peer limit; the shared policy admits only a finite value.
 */
declare function personalMeshPolicy(peerLimit?: number): DeviceCapPolicy;
/** Admit only a finite, non-negative peer limit from the entitlement boundary. */
declare function effectivePeerLimit(policy: DeviceCapPolicy): number;
/**
 * Whether a device should be advertising, given what it stored and whether it is licensed.
 *
 * An UNLICENSED device never advertises, whatever it stored. Advertising offers this device to
 * everyone on the network, and a device with no licence has nothing to offer them: it cannot pass a
 * mesh handshake, so every answer it provokes is a refusal. This is the case that matters after an
 * eviction. The machine is deleted at Keygen, the device becomes unlicensed at its next check, and
 * it must go quiet - a stored "discoverable: true" from when it WAS licensed used to keep it calling
 * out to a mesh it had been removed from.
 *
 * A licensed device follows what the user stored, and defaults to visible when they have not chosen,
 * so an existing install does not vanish from its own mesh on the update that introduces the setting.
 */
declare function effectiveDiscoverable(stored: boolean | undefined, licensed: boolean): boolean;
interface DeviceCap {
    policy: DeviceCapPolicy;
    /** Total installations in the authoritative entitlement registry, including this install. */
    installationCount: () => number;
    /** Whether the authoritative registry already contains this Sync device id. */
    isRegistered: (deviceId: string) => boolean;
}
/** True if pairing with `deviceId` is allowed under the cap. */
declare function pairingAllowed(cap: DeviceCap | undefined, deviceId: string): boolean;

declare const PAIRING_PROTOCOL_VERSION: 3;
type PairingTranscriptRole = "initiator" | "responder";
interface PairingEphemeralIdentity {
    publicKey: string;
    secretKey: string;
    nonce: string;
}
interface PairingV2Transcript {
    version: typeof PAIRING_PROTOCOL_VERSION;
    membershipId: string;
    initiatorDeviceId: string;
    responderDeviceId: string;
    initiatorPublicKey: string;
    responderPublicKey: string;
    initiatorNonce: string;
    responderNonce: string;
}
/**
 * What authenticates a pairing transcript: a code a human typed, or the mesh secret two devices on
 * one licence already share.
 *
 * The kind is part of the value, never a second field travelling alongside the secret - two fields
 * that must agree are kept in step by hand, and this pair going out of step would authenticate a
 * silent join with a human code's guessability.
 *
 * The kinds are domain-separated in HKDF, so a proof produced under one can never verify under the
 * other. An attacker who learns an 8-character code cannot replay it as a mesh secret.
 */
type PairingAuthenticatorKind = "code" | "mesh";
interface PairingAuthenticator {
    kind: PairingAuthenticatorKind;
    secret: string;
}
/** The human-typed path. Validated by the pairing-code rules, which own that format. */
declare function codeAuthenticator(code: string): PairingAuthenticator;
/**
 * The silent path: a secret derived by the Pro host from the licence credential both devices hold.
 * Opaque here on purpose - shared Sync must not learn the provider, the credential or its format.
 */
declare function meshAuthenticator(secret: string): PairingAuthenticator;
interface PairingV2KeyMaterial {
    sharedSecret: string;
    transcriptHash: string;
    localProof: string;
    expectedRemoteProof: string;
}
declare function createPairingEphemeralIdentity(): PairingEphemeralIdentity;
/**
 * Derive a forward-secret session key from ephemeral X25519 and authenticate the exact transcript
 * with the shared secret both sides already hold.
 *
 * The authenticator is not an encryption key. A recorded transcript plus a later guessed secret
 * cannot derive the X25519 session key or decrypt the restricted entitlement channel.
 *
 * ONE derivation for both kinds of pairing. A human code and a mesh secret differ only in where the
 * secret came from and in the HKDF context that separates them; the transcript binding, the proof
 * construction and the session key are identical, because the property they buy - this exact
 * transcript, with this exact peer - is identical. Writing the silent path as a second derivation
 * would be two implementations of one security property, and the weaker of the two would be the one
 * nobody re-read.
 */
declare function derivePairingV2KeyMaterial(input: {
    authenticator: PairingAuthenticator;
    transcript: PairingV2Transcript;
    localRole: PairingTranscriptRole;
    localSecretKey: string;
    remotePublicKey: string;
}): PairingV2KeyMaterial;
declare function verifyPairingV2Proof(expected: string, actual: string): boolean;
/** Domain-separated key used only by the encrypted entitlement exchange during pairing. */
declare function derivePairingEntitlementChannelKey(sharedSecret: string, transcriptHash: string): string;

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
declare const DEFAULT_ADMISSION_CONFIRM_TIMEOUT_MS = 45000;
type MeshAdmissionRefusal = 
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
type MeshAdmissionDecision = {
    admit: true;
} | {
    admit: false;
    refusal: MeshAdmissionRefusal;
};
interface MeshAdmissionInput {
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
declare function decideMeshAdmission(input: MeshAdmissionInput): MeshAdmissionDecision;
/**
 * The cap, built from the authoritative registry. Stated here so every host asks the same object the
 * same question - a hand-built copy per app is two answers to "is this device mine, and is there
 * room", and the silent path is where a disagreement is invisible because nobody watches a prompt.
 */
declare function personalMeshDeviceCap(
/** Just the roster ids - the narrowest thing that answers both questions. */
installations: () => readonly Pick<PersonalMeshInstallation, "syncDeviceId">[], 
/** Total devices granted by the active entitlement, including this install. */
maxDevices?: () => number): DeviceCap;
interface MeshAdmissionResolverDeps {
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
declare function meshNetworkKey(address: string | undefined): string | undefined;
/**
 * Build the `resolveMeshAdmission` hook a SyncEngine takes.
 *
 * Lives here, not in each app, because only the LOOKUPS differ between desktop and mobile - SQLite
 * versus AsyncStorage, one licensing layer versus another. The composition around them (ask the rule,
 * report the verdict, turn a yes into an authenticator) is identical, and identical code written
 * twice is two behaviours waiting to diverge. Each host supplies its adapters and gets the same
 * admission behaviour for free.
 */
declare function createMeshAdmissionResolver(deps: MeshAdmissionResolverDeps): (remote: DeviceInfo) => Promise<PairingAuthenticator | undefined>;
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
declare function deriveMeshAdmissionSecret(input: {
    /** The licence credential material. Never logged, never leaves the host's protected storage. */
    credential: string;
    /** Stable, non-secret identity of the entitlement. */
    entitlementId: string;
}): string | undefined;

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

type PeerLinkState = 
/** No credential for this peer. A licensed device may still join silently. */
"unpaired"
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
type PeerLinkEvent = {
    type: "discovered";
} | {
    type: "lost";
} | {
    type: "resume_started";
}
/** `reason` is the peer's own word, e.g. `unknown_device`, or the transport's when it failed. */
 | {
    type: "resume_failed";
    reason: string;
} | {
    type: "join_started";
} | {
    type: "join_refused";
    refusal: MeshAdmissionRefusal;
}
/**
 * A join could not be carried out - the dial failed, the socket dropped, the peer never answered.
 *
 * Separate from `join_refused`, which is a VERDICT: the peer or the licence said no. A network that
 * failed says nothing about whether this peer would have us, so it must leave the relationship
 * exactly where it was and let the next sighting try again. Folding the two together is how a
 * refused connection came to be treated as a refusal, which is a durable answer to a temporary
 * problem.
 */
 | {
    type: "join_failed";
    reason: string;
}
/** A frame arrived that only the holder of the secret could have sent. */
 | {
    type: "authenticated";
} | {
    type: "disconnected";
} | {
    type: "revoked";
} | {
    type: "user_connect";
} | {
    type: "user_disconnect";
}
/** A pairing was committed to storage - the credential is new, so any past verdict is void. */
 | {
    type: "credential_stored";
} | {
    type: "credential_forgotten";
}
/**
 * Keygen answered, and the roster is not what it was.
 *
 * The reason every refusal here is temporary. Keygen's machines are the only durable authority on
 * membership, so a local "no" that outlived Keygen changing its mind would be a second authority -
 * and the device it kept out would never be retried, because a barred peer asks for nothing.
 */
 | {
    type: "roster_changed";
};
interface PeerLink {
    state: PeerLinkState;
    /** Why it is in this state, in the words that caused it. For the log and the screen. */
    reason?: string;
}
/** What the owning service should do next. Read from the state; never decided beside it. */
type PeerLinkAction = 
/** Dial and resume with the stored credential. */
"resume"
/** Dial and pair with no code, through mesh admission. */
 | "join"
/** Something is already in flight, or the peer is not here. Do nothing. */
 | "wait";
declare const initialPeerLink: (hasCredential: boolean) => PeerLink;
/**
 * The whole machine.
 *
 * Written as one switch over the EVENT rather than over the state, because the events that mean the
 * same thing everywhere - the user's choice, a revocation, a fresh credential - are then stated once
 * instead of repeated in every state's branch, which is exactly the duplication that made the old
 * conditions disagree with each other.
 */
declare function reducePeerLink(link: PeerLink, event: PeerLinkEvent): PeerLink;
/**
 * What to do about a peer that is present right now.
 *
 * Only ever asked about a peer discovery can see. A state that means "not now" answers `wait`, so a
 * caller needs no condition of its own - which is what stopped the in-flight bookkeeping leaking back
 * out into two more sets.
 */
declare function peerLinkAction(link: PeerLink): PeerLinkAction;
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
declare function peerLinkStatus(link: PeerLink, present: boolean): SyncManagedDeviceState;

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
interface PeerLinkServiceOptions {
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
declare class PeerLinkService {
    private readonly options;
    private readonly links;
    constructor(options: PeerLinkServiceOptions);
    /**
     * What this device believes about one peer.
     *
     * Seeded from storage the first time it is asked, so a relaunch resumes what it knew instead of
     * treating every saved device as a stranger.
     */
    get(deviceId: string): PeerLink;
    /** The only way any state changes. */
    handle(deviceId: string, event: PeerLinkEvent): PeerLink;
    /**
     * What the host should do about a peer it can currently see.
     *
     * Asked on every sighting. A repeat sighting of something already in flight answers `wait`, which
     * is what replaced the two in-flight sets discovery used to keep by hand.
     */
    actionFor(deviceId: string): PeerLinkAction;
    /** Every peer this service has an opinion about. For projection into a host's store. */
    snapshot(): ReadonlyMap<string, PeerLink>;
    /** Drop what is remembered about a peer, e.g. when the user forgets the device entirely. */
    forget(deviceId: string): void;
}

declare const DEFAULT_PAIRING_TIMEOUT_MS = 60000;
declare const PAIRING_PRIVACY_COPY = "The code is used only between these devices.";
type PairingAttemptStage = "connecting" | "waiting_for_confirmation" | "paired" | "failed" | "cancelled" | "timed_out";
type PairingFailureCode = "cancelled" | "code_mismatch" | "connection_lost" | "device_cap_reached" | "entitlement_unavailable" | "license_conflict" | "mapping_required" | "neither_licensed" | "network_unavailable" | "pairing_in_progress" | "pairing_refused" | "persistence_failed" | "protocol_error" | "registration_failed" | "replacement_failed" | "rollback_incomplete" | "secure_storage_unavailable" | "timed_out" | "transport_unavailable" | "unknown_device";
interface PairingFailure {
    code: PairingFailureCode;
    detail?: string;
}
interface PairingAttemptAction {
    visible: boolean;
    enabled: boolean;
}
interface PairingAttemptActions {
    cancel: PairingAttemptAction;
    retry: PairingAttemptAction;
    dismiss: PairingAttemptAction;
}
interface PairingAttemptSnapshot {
    id: string;
    device: DeviceInfo;
    direction: "incoming" | "outgoing";
    stage: PairingAttemptStage;
    startedAt: number;
    updatedAt: number;
    failure?: PairingFailure;
    copy: PairingAttemptCopy;
    actions: PairingAttemptActions;
}
interface PairingConfirmationContext {
    attemptId: string;
    signal: AbortSignal;
}
/**
 * Host secure-store boundary for one durable pairing transaction.
 *
 * `begin` stages the new credential without replacing the active membership or its revocation
 * records. `commit` atomically promotes that credential and supersedes every older membership
 * generation for the device, including pending revocations and tombstones. `rollback` removes the
 * staged credential and restores the exact state that existed before `begin`.
 */
interface PairingPersistence {
    begin(device: PairedDevice): Promise<void> | void;
    commit(device: PairedDevice): Promise<void> | void;
    rollback(deviceId: string): Promise<void> | void;
}
interface PairingAttemptCopy {
    title: string;
    description: string;
}
declare function projectPairingAttemptActions(stage: PairingAttemptStage, failure?: PairingFailure): PairingAttemptActions;
declare function projectPairingAttemptCopy(stage: PairingAttemptStage, deviceName: string, failure?: PairingFailure): PairingAttemptCopy;
declare class PairingAttemptError extends Error {
    readonly code: PairingFailureCode;
    readonly name = "PairingAttemptError";
    constructor(code: PairingFailureCode, message?: string);
}
/** What went wrong and the step that fixes it, in one line: every pairing screen shows this. */
declare function pairingFailureMessage(code: PairingFailureCode): string;
declare function normalizePairingFailure(reason: string): PairingFailure;
/**
 * The attempt a surface should be showing, or none.
 *
 * Asked here because both hosts asked it themselves and answered differently: mobile showed the newest
 * attempt at any stage but `paired`, desktop enumerated five stages by hand. Mobile's version is why a
 * cancelled attempt stayed on screen until the app restarted - the user pressed Cancel, the stage became
 * `cancelled`, and "not paired" was still true, so the sheet kept saying "pairing…" over the next try.
 *
 * The rule, stated once:
 *
 * - An ACTIVE attempt is shown. It is what is happening.
 * - A terminal attempt - `failed`, `cancelled`, `timed_out` - is shown, because each needs a word: a
 *   wrong code has to say so, and a cancel is confirmed rather than leaving the user guessing whether it
 *   took. `deviceManagement.integration.test.tsx` drives exactly that: cancel, read "Pairing cancelled",
 *   retry, and pair.
 * - `paired` is not shown. Success is the roster, not a dialog.
 *
 * An earlier cut of this withheld `cancelled`, on the theory that the stuck sheet was the app reporting
 * the user's own action back to them. The mobile integration journey disproved it: retry after cancel
 * already worked, and hiding the confirmation removed a message the design wants.
 *
 * Newest first, so a fresh attempt always supersedes whatever came before it.
 */
declare function visiblePairingAttempt<T extends Pick<PairingAttemptSnapshot, "id" | "stage">>(attempts: readonly T[]): T | undefined;
/** Is this attempt still running? One answer, so no surface has to list the stages itself. */
declare function isPairingAttemptActive(stage: PairingAttemptStage): boolean;

declare const MAX_PAIRING_ENTITLEMENT_CREDENTIAL_BYTES: number;
interface PreparedPairingEntitlementImport {
    id: string;
}
interface PreparedPairingEntitlementExport {
    id: string;
    credential: PairingEntitlementCredential;
}
/**
 * Private-host boundary for the restricted entitlement transaction.
 *
 * Implementations live in the Pro host and may combine protected credential storage, provider
 * registration, and oldest-installation replacement behind this opaque transaction id. Shared
 * Sync owns the provider-neutral credential envelope while remaining unaware of the provider,
 * storage mechanism, and provider response.
 */
interface PairingEntitlementHostAdapter {
    inspect(): Promise<PairingEntitlementClaim>;
    prepareExport(registration: PersonalMeshRegistrationInput): Promise<PreparedPairingEntitlementExport>;
    commitExport(preparedId: string): Promise<void>;
    rollbackExport(preparedId: string): Promise<void>;
    finalizeExport(preparedId: string): Promise<void>;
    prepareImport(credential: PairingEntitlementCredential, registration: PersonalMeshRegistrationInput): Promise<PreparedPairingEntitlementImport>;
    commitImport(preparedId: string): Promise<void>;
    rollbackImport(preparedId: string): Promise<void>;
    finalizeImport(preparedId: string): Promise<void>;
}
interface PairingEntitlementCoordinatorOptions {
    role: "initiator" | "responder";
    localRegistration: PersonalMeshRegistrationInput;
    remoteRegistration: PersonalMeshRegistrationInput;
    adapter: PairingEntitlementHostAdapter;
}
interface PairingEntitlementTransition {
    outbound: PairEntitlementMessage[];
    readyForTrust: boolean;
}
/**
 * Symmetric, provider-neutral entitlement exchange that runs only inside the domain-separated
 * pairing channel. The initiator owns the commit barrier so both peers agree before trust is saved.
 */
declare class PairingEntitlementCoordinator {
    private readonly options;
    private localClaim?;
    private remoteClaim?;
    private preparedImportId?;
    private preparedExportId?;
    private entitlementId?;
    private claimSent;
    private credentialSent;
    private readySent;
    private localReady;
    private remoteReady;
    private commitSent;
    private committed;
    private readyForTrust;
    private failed;
    constructor(options: PairingEntitlementCoordinatorOptions);
    start(): Promise<PairingEntitlementTransition>;
    receive(payload: PairingEntitlementPayload): Promise<PairingEntitlementTransition>;
    rollback(): Promise<void>;
    finalize(): Promise<void>;
    private ensureClaim;
    private resolveClaims;
    private receiveCredential;
    private maybeReady;
    private maybeCommit;
    private commitPrepared;
    private requireEntitlementId;
}
declare function admitPairingEntitlementCredential(credential: unknown): PairingEntitlementCredential;

/** A duplex, ordered, reliable byte stream to one remote peer. */
interface SyncConnection {
    /** Stable id for this connection (host:port or a socket id). */
    readonly id: string;
    /** Selected transport route when a multi-transport bridge owns this connection. */
    readonly routeId?: string;
    /** Remote host/address, when the transport knows it. */
    readonly remoteHost?: string;
    send(data: Uint8Array): void;
    onData(cb: (data: Uint8Array) => void): void;
    onClose(cb: () => void): void;
    close(): void;
}
/** Listens for inbound connections and dials outbound ones. */
interface TransportBridge {
    /** Start accepting inbound connections on `port`. */
    listen(port: number, onConnection: (conn: SyncConnection) => void): Promise<void>;
    /** Dial a remote peer and resolve once the byte stream is open. */
    connect(host: string, port: number, remote?: DeviceInfo): Promise<SyncConnection>;
    /** Stop listening and release resources. */
    stop(): Promise<void>;
    /** Factual listener health when the adapter can report it. */
    getTransportHealthSnapshot?(): SyncTransportHealthSnapshot;
}

/**
 * Why a session ended.
 *
 * `lost` is the link failing underneath us - the peer restarted, the network moved, the heartbeat
 * went unanswered - and it is the case worth healing automatically. `requested` is this device
 * closing the session on purpose, which must be left alone.
 */
type DisconnectReason = "lost" | "requested";
interface SyncEngineOptions {
    localDevice: DeviceInfo;
    /** Re-read mutable address facts when a connection starts; identity remains localDevice.id. */
    describeLocalDevice?: () => DeviceInfo;
    transport: TransportBridge;
    /** Supply the passphrase for an incoming pairing (e.g. a UI prompt). Return
     * null/undefined to refuse. Not needed on the side that calls connect(). */
    getPassphrase?: (remote: DeviceInfo, context: PairingConfirmationContext) => Promise<string | null | undefined> | string | null | undefined;
    /**
     * Admit a device that is already on this licence, with no code and no prompt.
     *
     * Return the mesh authenticator to admit, or undefined to fall through to the code prompt. The
     * host answers because only it can: `decideMeshAdmission` needs the roster, the tombstones and the
     * reconciliation freshness, and the secret is derived from a licence credential that must never
     * cross into this package. Sync keeps the handshake; the host keeps the provider.
     */
    resolveMeshAdmission?: (remote: DeviceInfo) => Promise<PairingAuthenticator | undefined>;
    /** Application message from a paired peer (pairing traffic is handled internally). */
    onMessage?: (deviceId: string, message: Message) => void;
    /** Generic app-channel message from a paired peer (type 'app'). Used by
     * features like memory/clipboard sync that ride the paired channel. */
    onAppMessage?: (deviceId: string, channel: string, data: unknown) => void;
    /** Look up the stored shared secret for an already-paired device, so an
     * inbound reconnect (hello) can resume without re-running the handshake. */
    getSharedSecret?: (deviceId: string) => string | undefined;
    /** A pairing handshake completed. */
    onPaired?: (device: PairedDevice) => void;
    /** Awaited secure-store boundary. Both devices save before either attempt becomes paired. */
    pairingPersistence?: PairingPersistence;
    /**
     * Private Pro adapter for license bootstrap and installation registration. The credential travels
     * only through the restricted pairing channel and is never exposed as application traffic.
     */
    pairingEntitlement?: PairingEntitlementHostAdapter;
    /** Durable membership records used by bilateral Forget/Evict. */
    membershipPersistence?: MembershipRevocationPersistence;
    onMembershipRevocationChanged?: (snapshot: MembershipRevocationSnapshot) => void;
    onMembershipRevoked?: (deviceId: string, membershipId: string, direction: "local" | "remote") => void;
    /** A pairing attempt failed. */
    onPairingFailed?: (remote: DeviceInfo | undefined, error: string) => void;
    /** Canonical pairing lifecycle for initiator and receiver UI. */
    onPairingAttemptChanged?: (attempt: PairingAttemptSnapshot) => void;
    /** Bounds pairing from initial connect through confirmation. Defaults to 60 seconds. */
    pairingTimeoutMs?: number;
    /**
     * A paired peer's transport closed and no replacement session owns that device id.
     *
     * `reason` separates a link that FAILED from one this device deliberately closed, and the caller
     * must respect it: something that heals dropped links has to stay away from a disconnect the user
     * asked for, or the Disconnect button reconnects instantly and appears to do nothing.
     */
    onDisconnected?: (deviceId: string, reason: DisconnectReason) => void;
    /** The authenticated route currently carrying a peer. Undefined clears it on disconnect. */
    onRouteChanged?: (deviceId: string, routeId: string | undefined) => void;
    /** Authenticated liveness probe cadence. Defaults to 10 seconds. */
    heartbeatIntervalMs?: number;
    /** Close a half-open session after this long without authenticated traffic. Defaults to 30 seconds. */
    heartbeatTimeoutMs?: number;
    /** Optional device cap. When set, pairing a new peer beyond the entitlement
     * limit granted by the active entitlement is refused on both sides. */
    cap?: DeviceCap;
}
/** One peer connection: owns its frame buffer, pairing state, and shared secret. */
declare class PeerSession {
    readonly conn: SyncConnection;
    private readonly engine;
    private readonly opts;
    private buffer;
    private pairing;
    private sharedSecret?;
    private authenticator?;
    private resumeSecret?;
    private helloSent;
    private queue;
    private heartbeatTimer?;
    private lastAuthenticatedAt;
    private closed;
    private pairingAttemptId?;
    private trustPersisted;
    private trustCommitted;
    private pairingTransactionOwned;
    private pairingTrustBegin?;
    private pairingTrustCommit?;
    private pairingTrustRollback?;
    private entitlement?;
    private entitlementSecret?;
    private entitlementTrustStarted;
    private ignorePairingFailure;
    private access;
    private membershipId?;
    private readonly dialedDevice?;
    /** The identity selected by discovery/storage for an outbound session. Plaintext hello cannot change it. */
    private readonly expectedRemoteDevice?;
    private readonly expectedResumePurpose?;
    private readonly expectedResumeMembershipId?;
    private awaitingResumeAuthentication;
    private resumeChallengeId?;
    private resumedDevice?;
    private readyResolve;
    private readyReject;
    readonly ready: Promise<void>;
    remoteDevice?: DeviceInfo;
    constructor(conn: SyncConnection, engine: SyncEngine, opts: SyncEngineOptions, initiateWith?: {
        remote: DeviceInfo;
        authenticator: PairingAuthenticator;
    }, resumeWith?: {
        remote: DeviceInfo;
        sharedSecret: string;
        membershipId?: string;
        purpose?: "active" | "revocation";
    }, pairingAttemptId?: string);
    get pairedSecret(): string | undefined;
    get isClosed(): boolean;
    /** Send an application message to this peer (must be paired). */
    sendMessage(message: Message): boolean;
    sendMembership(message: MembershipRevokeMessage | MembershipAckMessage): boolean;
    hasMembership(deviceId: string, membershipId: string): boolean;
    private sendPlain;
    private sendPairingProtocol;
    rejectPairing(reason: string): Promise<void>;
    private onData;
    private drainAvailableFrames;
    private route;
    /** Promote a resumed socket only after one frame has authenticated under the selected secret. */
    private completeResumeAuthentication;
    private sendResumeControl;
    /** Resume an already-paired device using the stored secret (no handshake). */
    private handleHello;
    private handlePairing;
    private startPairingEntitlement;
    private handlePairingEntitlement;
    private sendPairingEntitlement;
    private pairingRegistration;
    private beginPairingTrust;
    detachPairingAttempt(): void;
    close(closeTransport?: boolean): void;
    private pairingCandidate;
    private preserveDialedEndpoint;
    private rollbackPairingTrust;
    private releasePairingTransaction;
    private rollbackPairingTransaction;
    private failPairingWith;
    private startHeartbeat;
}
declare class SyncEngine {
    private readonly opts;
    private sessions;
    private paired;
    /** Devices whose next close this device asked for, so it is not mistaken for a failure. */
    private deliberateCloses;
    /** Set once stop() begins: every close from then on is deliberate. */
    private stopping;
    private pairingAttempts;
    private latestPairingAttemptByDevice;
    /**
     * One host persistence transaction per remote device.
     *
     * Host stores stage by device id. Without the same ownership here, a losing duplicate session can
     * roll back the winning session's staged secret, or a late resume can publish the credential that
     * the transaction just replaced.
     */
    private pairingTransactionByDevice;
    private revocationSessions;
    private inboundMembershipSessions;
    private blockedMemberships;
    private readonly membershipRevocation?;
    constructor(opts: SyncEngineOptions);
    /** Start accepting inbound connections on `port`. */
    start(port: number): Promise<void>;
    /** Dial a discovered device and begin pairing with `passphrase`.
     *
     * A legacy host without the entitlement transaction is refused at the cap. Entitlement-aware
     * hosts continue into the restricted handshake because that transaction owns deterministic
     * oldest-installation replacement before the new trust can commit.
     */
    pair(device: DeviceInfo, passphrase: string): Promise<PairedDevice>;
    /**
     * Pair using an authenticator that is not a typed code - today, the mesh secret behind a silent
     * join. Everything past this point is the SAME handshake: one path to trust, so the silent join
     * cannot quietly skip a step the coded one performs.
     */
    pairWith(device: DeviceInfo, authenticator: PairingAuthenticator): Promise<PairedDevice>;
    /** Cancel the exact active handshake for a device. Terminal attempts remain visible until retry
     * replaces them or the host dismisses them. */
    cancelPairing(deviceId: string): Promise<boolean>;
    listPairingAttempts(): PairingAttemptSnapshot[];
    dismissPairingAttempt(attemptId: string): boolean;
    /** Reconnect to an already-paired device using its stored shared secret,
     * skipping the pairing handshake. Used for auto-reconnect on discovery. */
    /**
     * The device id listening at host:port, or undefined when nothing answers in time (an older app
     * or not Off Grid at all). Sends no credential and starts no pairing.
     */
    identify(host: string, port: number, timeoutMs?: number): Promise<string | undefined>;
    reconnect(device: DeviceInfo, sharedSecret: string, membershipId?: string): Promise<void>;
    /** Send an application message to an already-paired device. */
    send(deviceId: string, message: Message): boolean;
    /** Send a generic app-channel message (encrypted) to a paired device. */
    sendApp(deviceId: string, channel: string, data: unknown): boolean;
    isPaired(deviceId: string): boolean;
    forget(deviceId: string, expectedMembershipId?: string): Promise<MembershipRevocationSnapshot | undefined>;
    retryMembershipRevocation(device: DeviceInfo): Promise<boolean>;
    dismissMembershipRevocation(revocationId: string): Promise<boolean>;
    listMembershipRevocations(): MembershipRevocationSnapshot[];
    /**
     * Close every transport session owned by a device. Pairing callers use this when the user
     * cancels or the confirmation window expires so a retry starts on a fresh socket.
     */
    disconnect(deviceId: string): boolean;
    stop(): Promise<void>;
    /** @internal */
    _registerPaired(deviceId: string, session: PeerSession): void;
    /** @internal Acquire the only host trust transaction for this remote device. */
    _acquirePairingTransaction(deviceId: string, session: PeerSession): Promise<void>;
    /** @internal Release only the transaction owned by this exact session. */
    _releasePairingTransaction(deviceId: string, session: PeerSession): void;
    /** @internal A pairing operation blocks old-credential resume in either direction. */
    _pairingOperationInProgress(deviceId: string, except?: PeerSession): boolean;
    /** @internal The staged replacement supersedes every old route for this remote device. */
    _supersedeSessionsForPairing(deviceId: string, owner: PeerSession): void;
    /** @internal */
    _supersedeMembershipRevocations(deviceId: string): void;
    /** @internal */
    _removeSession(session: PeerSession): void;
    /** @internal */
    _registerRevocation(deviceId: string, membershipId: string, session: PeerSession): void;
    /** @internal */
    _membershipMessage(deviceId: string, message: MembershipRevokeMessage | MembershipAckMessage, session?: PeerSession): Promise<void>;
    /** @internal */
    _applicationTrafficBlocked(deviceId: string, membershipId?: string): boolean;
    /** @internal */
    _pairingWaiting(attemptId: string | undefined, session: PeerSession, _remote: DeviceInfo): void;
    /** @internal */
    _beginIncomingPairing(remote: DeviceInfo, session: PeerSession, background?: boolean): {
        attemptId: string;
        authenticator?: PairingAuthenticator;
    } | undefined;
    /** @internal */
    _completePairing(attemptId: string | undefined, paired: PairedDevice): void;
    /** @internal */
    _pairingConfirmationContext(attemptId: string | undefined): PairingConfirmationContext | undefined;
    /** @internal */
    _failPairing(attemptId: string | undefined, failure: PairingFailure): void;
    /** @internal */
    _pairingSessionClosed(attemptId: string | undefined): void;
    private activePairingAttempt;
    private createPairingAttempt;
    private failPairing;
    private transitionPairingAttempt;
    private connectRevocation;
    private sessionForMembership;
    private revocationKey;
}

declare const DEFAULT_DISCOVERY_RESCAN_SETTLE_MS = 1500;
/**
 * How long to wait before each attempt at healing a dropped session.
 *
 * Starts fast because most drops are a peer that restarted and is already back, and ends slow because
 * a peer that has been unreachable for a minute is usually asleep or off the network - and retrying a
 * sleeping laptop every second all day is how a background service becomes a battery complaint. The
 * last step repeats for as long as discovery still sees the device.
 */
declare const DEFAULT_RECONNECT_BACKOFF_MS: readonly [1000, 2000, 5000, 15000, 30000];
/**
 * The delay before attempt `attempt` (0-based), clamped to the final step.
 *
 * Pure and exported on purpose: the retry SCHEDULE is the part worth reasoning about, and keeping it
 * free of timers and sockets means it can be read - and tested - without standing up a mesh.
 */
declare function reconnectDelayMs(attempt: number, schedule?: readonly number[]): number;
interface DiscoveryScanSnapshot {
    state: "idle" | "scanning" | "settled" | "failed";
    startedAt?: number;
    finishedAt?: number;
    lastCompletedAt?: number;
    error?: string;
}
/** The slice of SyncEngine the orchestrator drives. */
interface ReconnectingEngine {
    isPaired(deviceId: string): boolean;
    reconnect(device: DeviceInfo, sharedSecret: string, membershipId?: string): Promise<void>;
    retryMembershipRevocation?(device: DeviceInfo): Promise<boolean>;
    /**
     * Evictions this device has recorded and not yet delivered.
     *
     * Read only to seed the relationship machine, so a peer the user removed is never mistaken for a
     * stranger after a relaunch. A host may answer the same question itself with `owesEviction`.
     */
    listMembershipRevocations?(): readonly MembershipRevocationSnapshot[];
}
interface DiscoveryOrchestratorOptions {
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
declare class DiscoveryOrchestrator {
    private readonly opts;
    private browsing;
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
    private readonly peerLinks;
    /** Waiters for a specific device to turn up in a rescan, so a stale address can be replaced. */
    private awaitingResolution;
    private scan?;
    /**
     * The last address discovery gave us for each peer, kept so a dropped session has something to dial
     * again. Discovery only ANNOUNCES a device once; without this, a device that is still perfectly
     * visible has no address to retry with the moment its session goes.
     */
    private lastSeen;
    /**
     * Where each peer was last reachable, which a lost sighting does NOT erase. mDNS says "lost" all the
     * time on real Wi-Fi (records expire, power-save drops multicast, some networks never carry it), and
     * erasing the address on it stopped every retry: paired devices could not find each other again
     * until mDNS happened to announce the peer once more ("connected, 20 min later they can't find each
     * other", OGAD#276). Presence stays lastSeen's; dialling uses this.
     */
    private addresses;
    /**
     * Every private address a peer announced through the mesh: its Wi-Fi address, its Tailscale
     * address, a second network. One address is a single point of failure - a phone that leaves Wi-Fi
     * for 5G is gone from its LAN address but still there on Tailscale - so healing and joining try
     * each in turn rather than the one they last reached.
     */
    private routes;
    /** Peers that announced new routes while an attempt was in flight: their next retry is immediate. */
    private freshRoutes;
    private joinRetries;
    private joinRetryTimers;
    /** Devices with a healing retry armed, so a flapping link cannot stack timers. */
    private healing;
    private discoveryState;
    private lastCompletedAt?;
    private discoverable;
    constructor(opts: DiscoveryOrchestratorOptions);
    /**
     * Tell the owner something happened. The host reports FACTS through here and decides nothing.
     *
     * Public because the facts arrive at the host first: the engine authenticates a session, the user
     * taps Disconnect, a pairing is stored, Keygen answers again. Each is an event, and what it means
     * for the relationship is decided in one place rather than at each of those call sites.
     */
    notePeerLink(deviceId: string, event: PeerLinkEvent): void;
    /**
     * Reconsider licence refusals after the authoritative personal-mesh roster changes.
     *
     * mDNS reports presence as an edge. A peer can stay visible while gossip refreshes the roster, so
     * waiting for another discovery event can leave it barred for the rest of the app session. Keep the
     * last discovery address and retry only relationships the reducer says the new roster invalidated.
     * A manual pause is not a licence refusal, so `roster_changed` leaves it untouched.
     */
    noteRosterChanged(): void;
    /** What this device believes about one peer, for a host to render. */
    peerLink(deviceId: string): PeerLink;
    /** Every peer there is an opinion about, for a host to project in one pass. */
    peerLinkSnapshot(): ReadonlyMap<string, PeerLink>;
    /** Forget a peer entirely, when the user removes the device. */
    forgetPeerLink(deviceId: string): void;
    start(): Promise<void>;
    /**
     * Turn advertising on or off while the service keeps running.
     *
     * Idempotent, because a screen can ask for the state it is already in (a re-render, a second tap)
     * and re-advertising would republish the record for no reason.
     */
    setDiscoverable(next: boolean): Promise<void>;
    isDiscoverable(): boolean;
    setBrowsing(next: boolean): Promise<void>;
    isBrowsing(): boolean;
    stop(): Promise<void>;
    rescan(): Promise<DiscoveryScanSnapshot>;
    getDiscoveryState(): DiscoveryScanSnapshot;
    getDiscoveryHealthSnapshot(): SyncDiscoveryHealthSnapshot | undefined;
    refreshAdvertisement(): Promise<void>;
    /**
     * Connect a saved device, re-resolving it first if the address we hold no longer answers.
     *
     * A saved address goes stale on its own: a peer binds an ephemeral port, so restarting its app
     * moves it, and a DHCP lease can hand it a new IP. The address is a CACHE, not a fact - and the
     * fact is what discovery answers with. Until now the user was the retry mechanism: they had to
     * notice the failure, find Rescan, press it, and try again.
     */
    connectSaved(input: {
        device: DeviceInfo;
        sharedSecret: string;
        membershipId?: string;
    }): Promise<void>;
    private resolveEndpoint;
    /** Rescan and wait for this one device to answer, bounded by the settle window. */
    private resolveAgain;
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
    handleDisconnected(deviceId: string, reason?: DisconnectReason): void;
    /** Arm the next healing attempt, if there is anything to heal with. */
    private scheduleHeal;
    /** The address to dial: the last one reached, else the one saved with the pairing. */
    private addressFor;
    private cancelHeal;
    /**
     * One healing attempt. On failure it schedules the next one rather than giving up, because the
     * common cause - a peer that is still finishing its restart - fixes itself given a few seconds.
     */
    private heal;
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
    private isSelf;
    /**
     * Does storage hold an eviction this device owes that peer?
     *
     * The engine already knows: an undelivered revocation IS the owed eviction, and it holds them. A
     * host that reads its own pending row answers instead. Either way it is a FACT, asked, never inferred.
     */
    private owesEviction;
    /**
     * A roster member's address learned from mesh gossip, not from mDNS. Acted on exactly as a
     * sighting: a saved peer resumes, an unpaired member of this licence joins silently. Networks that
     * drop multicast (offices, guest Wi-Fi) otherwise left two phones that had each paired the computer
     * unable to ever find each other.
     */
    noteAnnounced(device: DiscoveredDevice): void;
    /**
     * The private routes a peer announced. A paired peer that is not connected is healed straight away
     * across all of them, so a device that changed networks is back as soon as anyone hears where it is.
     */
    noteRoutes(deviceId: string, routes: readonly {
        host: string;
        port: number;
    }[]): void;
    /** The other addresses to try once `primary` failed, in the order the peer announced them. */
    private alternatesFor;
    private handleFound;
    /** Act on the current relationship for a peer whose address is already known. */
    private connectPresent;
    /**
     * Finish a removal the user already made: tell the peer, at the address discovery just reported.
     *
     * The eviction is dialled HERE and nowhere else, because the sighting is the only moment this device
     * knows where the peer lives. The pending row keeps the address the peer had when it was removed, and
     * a peer that has restarted since is on a new port - so retrying from the row alone refused on a
     * socket nobody was listening to, forever. `retry` takes the device it is handed, which is this one.
     */
    private settleEviction;
    /** Dial a peer this device holds a believable credential for. */
    private resumeSaved;
    /** Pair with no code, for a peer this device has no usable credential for. */
    private joinSilently;
    /**
     * A join that failed on the network is tried again on the heal schedule. Without this one timeout
     * (the other device still starting, a phone waking) left two licensed devices apart until something
     * announced the address again, which on a network with no mDNS might be never. A refusal does not
     * come here: the resolver returning no authenticator settles in the success branch.
     */
    private retryJoin;
    private finishScan;
    private transition;
}

type SyncRuntimeHealthState = 'idle' | 'starting' | 'ready' | 'failed' | 'stopped';
interface SyncHealthFact {
    state: SyncRuntimeHealthState;
    error?: string;
    updatedAt?: number;
}
interface SyncTransportRouteHealth extends SyncHealthFact {
    id: string;
}
interface SyncTransportHealthSnapshot {
    listener: SyncHealthFact;
    routes: readonly SyncTransportRouteHealth[];
}
interface SyncDiscoveryRouteHealth {
    id: string;
    browse: SyncHealthFact;
    advertise: SyncHealthFact;
    peerCount: number;
}
interface SyncDiscoveryHealthSnapshot {
    routes: readonly SyncDiscoveryRouteHealth[];
}
interface SyncDiscoverabilityHealthInput {
    transport?: SyncTransportHealthSnapshot;
    discovery?: SyncDiscoveryHealthSnapshot;
    scan: DiscoveryScanSnapshot;
    peerCount: number;
}
type SyncDiscoverabilityStatus = 'discoverable' | 'partially_available' | 'not_discoverable';
interface SyncDiscoverabilityRouteProjection {
    id: string;
    listen: SyncHealthFact;
    advertise: SyncHealthFact;
    browse: SyncHealthFact;
    peerCount: number;
    operational: boolean;
    errors: string[];
}
interface SyncDiscoverabilityHealthProjection {
    status: SyncDiscoverabilityStatus;
    title: 'Discoverable' | 'Partially available' | 'Not discoverable';
    description: string;
    listener: SyncHealthFact;
    routes: SyncDiscoverabilityRouteProjection[];
    discovery: {
        state: DiscoveryScanSnapshot['state'];
        startedAt?: number;
        lastCompletedAt?: number;
        error?: string;
        peerCount: number;
    };
    errors: string[];
}
declare function projectSyncDiscoverabilityHealth(input: SyncDiscoverabilityHealthInput): SyncDiscoverabilityHealthProjection;

declare const MDNS_BARE_SERVICE_TYPE = "offgrid";
declare const MDNS_SERVICE_TYPE = "_offgrid._tcp";
declare const MDNS_SERVICE_NAME = "Off Grid";
declare const MDNS_DOMAIN = "local";
declare const TXT_DEVICE_ID = "id";
declare const TXT_DEVICE_NAME = "name";
declare const TXT_PLATFORM = "platform";
declare const TXT_VERSION = "version";
declare const TXT_CAPABILITIES = "caps";
/**
 * The advertiser's own numeric address, so a peer never has to resolve an mDNS hostname.
 *
 * Bonjour names the host - the Mac announces `Users-MacBook-Pro.local` - and resolving that name is
 * the platform's business. Android's resolver does not do it (`ping Users-MacBook-Pro.local` answers
 * "unknown host" on Android 16), so a phone that only learns the name cannot dial the Mac at all: the
 * LAN route reports itself available and then fails with "host unreachable". Carrying the address we
 * already know removes the dependency on somebody else's resolver.
 */
declare const TXT_ADDRESS = "addr";
/**
 * Create TXT record data for mDNS advertisement
 */
declare function createTxtRecord(device: DeviceInfo): Record<string, string>;
/** A numeric address a peer can connect to, as opposed to a hostname or a wildcard bind. */
declare function isDialableAddress(host: string | undefined): host is string;
/**
 * The TXT record to read a re-sighting from, which is the NEW one whenever it identifies the peer.
 *
 * mDNS reports a peer whose name it already knows through an UPDATE rather than a fresh discovery,
 * and an update may carry only the record that changed - an SRV-only announcement has no TXT at all.
 * `parseTxtRecord` drops a sighting with no device id, so a bare port change would be lost, which is
 * the exact failure this exists to end: a phone that restarts keeps its service name and takes a new
 * ephemeral port, and a desktop that ignored the update went on dialling the port the phone left.
 *
 * The previous record therefore supplies IDENTITY only. Its address is deliberately not carried
 * over: an advertised address beats a resolved one in `parseTxtRecord`, and a remembered address is
 * precisely the stale answer being replaced.
 *
 * Lives here, not in an adapter, because both mDNS adapters need the same answer and a rule written
 * twice is a rule that will disagree with itself.
 */
declare function sightingTxt(txt: Record<string, string> | undefined, previousTxt: Record<string, string> | undefined): Record<string, string>;
/**
 * Parse TXT record data from mDNS discovery
 */
declare function parseTxtRecord(txt: Record<string, string>, host: string, port: number): DeviceInfo | null;
/**
 * Create a DiscoveredDevice from DeviceInfo
 */
declare function createDiscoveredDevice(device: DeviceInfo): DiscoveredDevice;
/**
 * Check if a discovered device is stale (not seen recently)
 */
declare function isDeviceStale(device: DiscoveredDevice, maxAgeMs?: number): boolean;
/**
 * Filter out stale devices from a list
 */
declare function filterStaleDevices(devices: DiscoveredDevice[], maxAgeMs?: number): DiscoveredDevice[];
/**
 * Update or add a device to a list of discovered devices
 */
declare function updateDeviceList(devices: DiscoveredDevice[], newDevice: DiscoveredDevice): DiscoveredDevice[];
/**
 * Remove a device from the list by ID
 */
declare function removeDevice(devices: DiscoveredDevice[], deviceId: string): DiscoveredDevice[];
interface DiscoveryService {
    start(): Promise<void>;
    /** Start or resume browsing without changing this device's advertisement. */
    startBrowsing?(): Promise<void>;
    /** Stop browsing without changing this device's advertisement or active Sync sessions. */
    stopBrowsing?(): Promise<void>;
    /** Refresh nearby results without removing listeners, advertisements, or remembered presence. */
    rescan(): Promise<void>;
    stop(): Promise<void>;
    advertise(device: DeviceInfo): Promise<void>;
    stopAdvertising(): Promise<void>;
    onDeviceFound(callback: (device: DiscoveredDevice) => void): void;
    onDeviceLost(callback: (deviceId: string) => void): void;
    /** Factual browse/advertise health when the adapter can report it. */
    getDiscoveryHealthSnapshot?(): SyncDiscoveryHealthSnapshot;
}

export { MAX_PAIRING_ENTITLEMENT_CREDENTIAL_BYTES as $, type TextTransfer as A, type SyncControlAction as B, type AppMessage as C, type DiscoveryService as D, type AppSettings as E, type FileRequestMessage as F, type ConnectionState as G, type ConnectionStatus as H, DEFAULT_ADMISSION_CONFIRM_TIMEOUT_MS as I, DEFAULT_DISCOVERY_RESCAN_SETTLE_MS as J, DEFAULT_MEMBERSHIP_REVOCATION_TIMEOUT_MS as K, DEFAULT_PAIRING_TIMEOUT_MS as L, type Message as M, DEFAULT_RECONNECT_BACKOFF_MS as N, type DeviceCap as O, type PairingStatus as P, type DeviceCapPolicy as Q, type DeviceCapabilities as R, type SyncDiscoveryHealthSnapshot as S, type TransportBridge as T, type DisconnectReason as U, DiscoveryOrchestrator as V, type DiscoveryOrchestratorOptions as W, type DiscoveryScanSnapshot as X, type ErrorMessage as Y, type FilesTransfer as Z, type HelloMessage as _, type DeviceInfo as a, type PersonalMeshMembershipReplacementAdapter as a$, MDNS_BARE_SERVICE_TYPE as a0, MDNS_DOMAIN as a1, MDNS_SERVICE_NAME as a2, MDNS_SERVICE_TYPE as a3, type MembershipAckMessage as a4, type MembershipRevocationChannel as a5, MembershipRevocationCoordinator as a6, type MembershipRevocationCoordinatorOptions as a7, type MembershipRevocationOutcome as a8, type MembershipRevocationPersistence as a9, type PairingEntitlementCredentialAdapter as aA, type PairingEntitlementHostAdapter as aB, type PairingEntitlementPayload as aC, type PairingEntitlementResolution as aD, type PairingEntitlementTransition as aE, type PairingFailure as aF, type PairingFailureCode as aG, type PairingPersistence as aH, type PairingResponse as aI, type PairingStep as aJ, type PairingTranscriptRole as aK, type PairingV2KeyMaterial as aL, type PairingV2Transcript as aM, type PeerLink as aN, type PeerLinkAction as aO, type PeerLinkEvent as aP, PeerLinkService as aQ, type PeerLinkServiceOptions as aR, type PeerLinkState as aS, type PendingMembershipRevocation as aT, PersonalMeshCapacityCoordinator as aU, type PersonalMeshCapacityCoordinatorOptions as aV, PersonalMeshDeviceEvictionCoordinator as aW, type PersonalMeshDeviceEvictionCoordinatorOptions as aX, PersonalMeshEntitlementError as aY, type PersonalMeshInstallation as aZ, type PersonalMeshMembershipReconciliationAdapter as a_, type MembershipRevocationSnapshot as aa, type MembershipRevocationTombstone as ab, type MembershipRevokeMessage as ac, type MeshAdmissionDecision as ad, type MeshAdmissionInput as ae, type MeshAdmissionRefusal as af, type MeshAdmissionResolverDeps as ag, type MessageType as ah, PAIRING_PRIVACY_COPY as ai, PAIRING_PROTOCOL_VERSION as aj, PERSONAL_MESH_DEVICE_CAP as ak, type PairEntitlementMessage as al, type PairingAttemptAction as am, type PairingAttemptActions as an, type PairingAttemptCopy as ao, PairingAttemptError as ap, type PairingAttemptSnapshot as aq, type PairingAttemptStage as ar, type PairingAuthenticatorKind as as, type PairingChallenge as at, type PairingConfirmationContext as au, type PairingEntitlementClaim as av, type PairingEntitlementClaimPayload as aw, PairingEntitlementCoordinator as ax, type PairingEntitlementCoordinatorOptions as ay, type PairingEntitlementCredential as az, type DiscoveredDevice as b, derivePairingEntitlementChannelKey as b$, PersonalMeshReconciliationCoordinator as b0, type PersonalMeshReconciliationCoordinatorOptions as b1, type PersonalMeshReconciliationIssue as b2, PersonalMeshRegistrationCoordinator as b3, type PersonalMeshRegistrationCoordinatorOptions as b4, type PersonalMeshRegistrationInput as b5, type PersonalMeshRegistryAdapter as b6, type PersonalMeshRegistryCacheAdapter as b7, type PersonalMeshRegistryFreshness as b8, type PersonalMeshRegistrySnapshot as b9, type SyncEngineOptions as bA, type SyncHealthFact as bB, type SyncManagedDevice as bC, type SyncManagedDeviceState as bD, type SyncRouteDisplay as bE, type SyncRouteKind as bF, type SyncRuntimeHealthState as bG, type SyncSavedDeviceFact as bH, type SyncTransportRouteHealth as bI, TXT_ADDRESS as bJ, TXT_CAPABILITIES as bK, TXT_DEVICE_ID as bL, TXT_DEVICE_NAME as bM, TXT_PLATFORM as bN, TXT_VERSION as bO, type Transfer as bP, type TransferMetadata as bQ, type TransferQueueItem as bR, type TransferType as bS, admitPairingEntitlementCredential as bT, codeAuthenticator as bU, createDiscoveredDevice as bV, createMeshAdmissionResolver as bW, createPairingEphemeralIdentity as bX, createTxtRecord as bY, decideMeshAdmission as bZ, deriveMeshAdmissionSecret as b_, type PersonalMeshReplacementRecoveryAdapter as ba, type PersonalMeshReplacementSelection as bb, type PingMessage as bc, type PongMessage as bd, type PreparedPairingEntitlementExport as be, type PreparedPairingEntitlementImport as bf, type PreparedPersonalMeshCapacity as bg, type PreparedPersonalMeshRegistration as bh, type ProDeviceAdmission as bi, type ReconnectingEngine as bj, type StoredData as bk, type SyncActionDisabledReason as bl, type SyncControlCenterInput as bm, type SyncControlCenterProjection as bn, type SyncControlServiceState as bo, type SyncDeviceCapabilities as bp, type SyncDevicePendingAction as bq, type SyncDeviceSection as br, type SyncDiscoverabilityHealthInput as bs, type SyncDiscoverabilityHealthProjection as bt, type SyncDiscoverabilityRouteProjection as bu, type SyncDiscoverabilityStatus as bv, type SyncDiscoveredDeviceFact as bw, type SyncDiscoveryRouteHealth as bx, type SyncDiscoveryScanState as by, SyncEngine as bz, type SyncConnection as c, derivePairingV2KeyMaterial as c0, devicePlatformFromNode as c1, effectiveDiscoverable as c2, effectivePeerLimit as c3, filterStaleDevices as c4, hasProAccess as c5, initialPeerLink as c6, isDeviceStale as c7, isDialableAddress as c8, isPairingAttemptActive as c9, selectOldestPersonalMeshInstallation as cA, sightingTxt as cB, syncRouteDisplay as cC, updateDeviceList as cD, verifyPairingV2Proof as cE, visiblePairingAttempt as cF, isSyncDeviceReachable as ca, isUnclaimedSeat as cb, meshAuthenticator as cc, meshNetworkKey as cd, normalizePairingFailure as ce, pairingAllowed as cf, pairingFailureMessage as cg, parseTxtRecord as ch, peerLinkAction as ci, peerLinkStatus as cj, personalMeshDeviceCap as ck, personalMeshEntitlementErrorMessage as cl, personalMeshEvictionOrder as cm, personalMeshFallbackDeviceName as cn, personalMeshPolicy as co, projectMembershipEvictionConfirmation as cp, projectMembershipRevocationCopy as cq, projectPairingAttemptActions as cr, projectPairingAttemptCopy as cs, projectPairingEntitlementClaim as ct, projectSyncControlCenter as cu, projectSyncDiscoverabilityHealth as cv, reconnectDelayMs as cw, reducePeerLink as cx, removeDevice as cy, resolvePairingEntitlement as cz, type SyncTransportHealthSnapshot as d, type PairingAuthenticator as e, type PairingEphemeralIdentity as f, type PairAckMessage as g, type PairChallengeMessage as h, type PairCompleteMessage as i, type PairConfirmMessage as j, type PairRejectMessage as k, type PairRequestMessage as l, type PairResponseMessage as m, type PairedDevice as n, type PersonalMeshEntitlementErrorCode as o, type PersonalMeshReconciliationReason as p, type PersonalMeshReconciliationSnapshot as q, type DevicePlatform as r, type TransferProgress as s, type TextMessage as t, type FileAcceptMessage as u, type FileAckMessage as v, type FileChunkMessage as w, type FileCompleteMessage as x, type FileRejectMessage as y, type FileTransfer as z };
