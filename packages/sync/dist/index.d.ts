import { P as PairingStatus, a as DeviceInfo, e as PairingAuthenticator, f as PairingEphemeralIdentity, g as PairAckMessage, h as PairChallengeMessage, i as PairCompleteMessage, j as PairConfirmMessage, k as PairRejectMessage, l as PairRequestMessage, m as PairResponseMessage, n as PairedDevice, M as Message, D as DiscoveryService, b as DiscoveredDevice, S as SyncDiscoveryHealthSnapshot, o as PersonalMeshEntitlementErrorCode, p as PersonalMeshReconciliationReason, q as PersonalMeshReconciliationSnapshot, F as FileRequestMessage, r as DevicePlatform, s as TransferProgress, t as TextMessage, u as FileAcceptMessage, v as FileAckMessage, w as FileChunkMessage, x as FileCompleteMessage, y as FileRejectMessage, z as FileTransfer, A as TextTransfer, T as TransportBridge, c as SyncConnection, d as SyncTransportHealthSnapshot, B as SyncControlAction } from './index-BoobMSrk.mjs';
export { C as AppMessage, E as AppSettings, G as ConnectionState, H as ConnectionStatus, I as DEFAULT_ADMISSION_CONFIRM_TIMEOUT_MS, J as DEFAULT_DISCOVERY_RESCAN_SETTLE_MS, K as DEFAULT_MEMBERSHIP_REVOCATION_TIMEOUT_MS, L as DEFAULT_PAIRING_TIMEOUT_MS, N as DEFAULT_RECONNECT_BACKOFF_MS, O as DeviceCap, Q as DeviceCapPolicy, R as DeviceCapabilities, U as DisconnectReason, V as DiscoveryOrchestrator, W as DiscoveryOrchestratorOptions, X as DiscoveryScanSnapshot, Y as ErrorMessage, Z as FilesTransfer, _ as HelloMessage, $ as MAX_PAIRING_ENTITLEMENT_CREDENTIAL_BYTES, a0 as MDNS_BARE_SERVICE_TYPE, a1 as MDNS_DOMAIN, a2 as MDNS_SERVICE_NAME, a3 as MDNS_SERVICE_TYPE, a4 as MembershipAckMessage, a5 as MembershipRevocationChannel, a6 as MembershipRevocationCoordinator, a7 as MembershipRevocationCoordinatorOptions, a8 as MembershipRevocationOutcome, a9 as MembershipRevocationPersistence, aa as MembershipRevocationSnapshot, ab as MembershipRevocationTombstone, ac as MembershipRevokeMessage, ad as MeshAdmissionDecision, ae as MeshAdmissionInput, af as MeshAdmissionRefusal, ag as MeshAdmissionResolverDeps, ah as MessageType, ai as PAIRING_PRIVACY_COPY, aj as PAIRING_PROTOCOL_VERSION, ak as PERSONAL_MESH_DEVICE_CAP, al as PairEntitlementMessage, am as PairingAttemptAction, an as PairingAttemptActions, ao as PairingAttemptCopy, ap as PairingAttemptError, aq as PairingAttemptSnapshot, ar as PairingAttemptStage, as as PairingAuthenticatorKind, at as PairingChallenge, au as PairingConfirmationContext, av as PairingEntitlementClaim, aw as PairingEntitlementClaimPayload, ax as PairingEntitlementCoordinator, ay as PairingEntitlementCoordinatorOptions, az as PairingEntitlementCredential, aA as PairingEntitlementCredentialAdapter, aB as PairingEntitlementHostAdapter, aC as PairingEntitlementPayload, aD as PairingEntitlementResolution, aE as PairingEntitlementTransition, aF as PairingFailure, aG as PairingFailureCode, aH as PairingPersistence, aI as PairingResponse, aJ as PairingStep, aK as PairingTranscriptRole, aL as PairingV2KeyMaterial, aM as PairingV2Transcript, aN as PeerLink, aO as PeerLinkAction, aP as PeerLinkEvent, aQ as PeerLinkService, aR as PeerLinkServiceOptions, aS as PeerLinkState, aT as PendingMembershipRevocation, aU as PersonalMeshCapacityCoordinator, aV as PersonalMeshCapacityCoordinatorOptions, aW as PersonalMeshDeviceEvictionCoordinator, aX as PersonalMeshDeviceEvictionCoordinatorOptions, aY as PersonalMeshEntitlementError, aZ as PersonalMeshInstallation, a_ as PersonalMeshMembershipReconciliationAdapter, a$ as PersonalMeshMembershipReplacementAdapter, b0 as PersonalMeshReconciliationCoordinator, b1 as PersonalMeshReconciliationCoordinatorOptions, b2 as PersonalMeshReconciliationIssue, b3 as PersonalMeshRegistrationCoordinator, b4 as PersonalMeshRegistrationCoordinatorOptions, b5 as PersonalMeshRegistrationInput, b6 as PersonalMeshRegistryAdapter, b7 as PersonalMeshRegistryCacheAdapter, b8 as PersonalMeshRegistryFreshness, b9 as PersonalMeshRegistrySnapshot, ba as PersonalMeshReplacementRecoveryAdapter, bb as PersonalMeshReplacementSelection, bc as PingMessage, bd as PongMessage, be as PreparedPairingEntitlementExport, bf as PreparedPairingEntitlementImport, bg as PreparedPersonalMeshCapacity, bh as PreparedPersonalMeshRegistration, bi as ProDeviceAdmission, bj as ReconnectingEngine, bk as StoredData, bl as SyncActionDisabledReason, bm as SyncControlCenterInput, bn as SyncControlCenterProjection, bo as SyncControlServiceState, bp as SyncDeviceCapabilities, bq as SyncDevicePendingAction, br as SyncDeviceSection, bs as SyncDiscoverabilityHealthInput, bt as SyncDiscoverabilityHealthProjection, bu as SyncDiscoverabilityRouteProjection, bv as SyncDiscoverabilityStatus, bw as SyncDiscoveredDeviceFact, bx as SyncDiscoveryRouteHealth, by as SyncDiscoveryScanState, bz as SyncEngine, bA as SyncEngineOptions, bB as SyncHealthFact, bC as SyncManagedDevice, bD as SyncManagedDeviceState, bE as SyncRouteDisplay, bF as SyncRouteKind, bG as SyncRuntimeHealthState, bH as SyncSavedDeviceFact, bI as SyncTransportRouteHealth, bJ as TXT_ADDRESS, bK as TXT_CAPABILITIES, bL as TXT_DEVICE_ID, bM as TXT_DEVICE_NAME, bN as TXT_PLATFORM, bO as TXT_VERSION, bP as Transfer, bQ as TransferMetadata, bR as TransferQueueItem, bS as TransferType, bT as admitPairingEntitlementCredential, bU as codeAuthenticator, bV as createDiscoveredDevice, bW as createMeshAdmissionResolver, bX as createPairingEphemeralIdentity, bY as createTxtRecord, bZ as decideMeshAdmission, b_ as deriveMeshAdmissionSecret, b$ as derivePairingEntitlementChannelKey, c0 as derivePairingV2KeyMaterial, c1 as devicePlatformFromNode, c2 as effectiveDiscoverable, c3 as effectivePeerLimit, c4 as filterStaleDevices, c5 as hasProAccess, c6 as initialPeerLink, c7 as isDeviceStale, c8 as isDialableAddress, c9 as isPairingAttemptActive, ca as isSyncDeviceReachable, cb as isUnclaimedSeat, cc as meshAuthenticator, cd as meshNetworkKey, ce as normalizePairingFailure, cf as pairingAllowed, cg as pairingFailureMessage, ch as parseTxtRecord, ci as peerLinkAction, cj as peerLinkStatus, ck as personalMeshDeviceCap, cl as personalMeshEntitlementErrorMessage, cm as personalMeshEvictionOrder, cn as personalMeshFallbackDeviceName, co as personalMeshPolicy, cp as projectMembershipEvictionConfirmation, cq as projectMembershipRevocationCopy, cr as projectPairingAttemptActions, cs as projectPairingAttemptCopy, ct as projectPairingEntitlementClaim, cu as projectSyncControlCenter, cv as projectSyncDiscoverabilityHealth, cw as reconnectDelayMs, cx as reducePeerLink, cy as removeDevice, cz as resolvePairingEntitlement, cA as selectOldestPersonalMeshInstallation, cB as sightingTxt, cC as syncRouteDisplay, cD as updateDeviceList, cE as verifyPairingV2Proof, cF as visiblePairingAttempt } from './index-BoobMSrk.mjs';
import { AutomationTaskControlIntent, AutomationTaskKind, AutomationTaskReadStatus } from '@offgrid/automation';
export { allowedAutomationTaskControls, automationTaskControlLabel, automationTaskKindBadgeLabel, automationTaskKindLabel, automationTaskStatusLabel, isAutomationTaskTerminal } from '@offgrid/automation';
export { D as DEFAULT_LOCAL_ADDRESS_POLL_MS, L as LocalAddressWatchHandle, a as LocalAddressWatchOptions, w as watchLocalAddress } from './local-address-watch-BBgYp1-c.mjs';
export { c as connectableHost } from './connectable-host-BXjbbE4b.mjs';

/**
 * Pairing state machine for managing the pairing handshake
 */
interface PairingState {
    status: PairingStatus;
    localDevice: DeviceInfo;
    remoteDevice?: DeviceInfo;
    /**
     * The peer identity authenticated by the v2 transcript.
     *
     * Discovery metadata and the repeated `deviceInfo` fields in terminal messages are routing/display
     * hints, not a second identity authority. Once the proof authenticates this id, every later message
     * must agree with it and none may replace it.
     */
    transcriptRemoteDeviceId?: string;
    authenticator?: PairingAuthenticator;
    sharedSecret?: string;
    membershipId?: string;
    ephemeral: PairingEphemeralIdentity;
    transcriptHash?: string;
    expectedRemoteProof?: string;
    error?: string;
}
/**
 * Create initial pairing state
 */
declare function createPairingState(localDevice: DeviceInfo, membershipId?: string): PairingState;
/**
 * Create a pair request message
 */
declare function createPairRequest(state: PairingState): PairRequestMessage;
/**
 * Create a pair challenge message
 */
declare function createPairChallenge(state: PairingState, proof: string): PairChallengeMessage;
/**
 * Create a pair response message
 */
declare function createPairResponse(proof: string, localDevice: DeviceInfo): PairResponseMessage;
/**
 * Create a pair confirm message
 */
declare function createPairConfirm(localDevice: DeviceInfo): PairConfirmMessage;
declare function createPairComplete(localDevice: DeviceInfo): PairCompleteMessage;
declare function createPairAck(localDevice: DeviceInfo): PairAckMessage;
/**
 * Create a pair reject message
 */
declare function createPairReject(reason: string, deviceInfo?: DeviceInfo): PairRejectMessage;
/**
 * Handle pairing state transitions
 */
declare function handlePairingMessage(state: PairingState, message: Message, authenticator?: PairingAuthenticator): {
    newState: PairingState;
    response?: Message;
    persistTrust?: boolean;
};
/**
 * Create a PairedDevice from successful pairing
 */
declare function createPairedDevice(state: PairingState): PairedDevice | null;
/**
 * Check if a device is already paired
 */
declare function isPaired(deviceId: string, pairedDevices: PairedDevice[]): boolean;
/**
 * Get a paired device by ID
 */
declare function getPairedDevice(deviceId: string, pairedDevices: PairedDevice[]): PairedDevice | undefined;
/**
 * Update last connected time for a paired device
 */
declare function updateLastConnected(deviceId: string, pairedDevices: PairedDevice[]): PairedDevice[];
/**
 * Remove a paired device
 */
declare function removePairedDevice(deviceId: string, pairedDevices: PairedDevice[]): PairedDevice[];

/** One address this device holds, as its platform reports it. */
interface LocalAddressCandidate {
    address: string;
    /** The interface it belongs to, when the platform names them. Apple and Node do; NetInfo does not. */
    interfaceName?: string;
    /** Loopback, or otherwise not a network any peer shares. */
    internal?: boolean;
}
/**
 * The address to PUBLISH as this device's own, or undefined when it has none worth advertising.
 *
 * The socket binds the wildcard so it accepts on every interface, but a wildcard is not something a
 * peer can dial. Bonjour's own answer is a hostname, which Apple resolves and Android cannot. So the
 * advertisement has to carry the address this device actually has - and the device is the only one
 * that knows it. A peer's resolver only knows what it cached, which is how a phone that moved from one
 * network to another kept being dialled at the address it used to have.
 *
 * IPv4 only, deliberately. The published address has to be dialable by the LEAST capable peer on the
 * mesh, and this one also has to be bindable by the hosts that listen on it. Revisit when a v6-only
 * network turns up; until then an IPv6 address here would be a route half the mesh cannot take.
 *
 * Order is preserved from the platform, because the platform already reports its interfaces in a
 * meaningful order - Wi-Fi and Ethernet come first on macOS (en0, en1, ...).
 */
declare function advertisableAddress(candidates: readonly LocalAddressCandidate[]): string | undefined;

/**
 * What KIND of thing an attachment is - decided once, for every device.
 *
 * An attachment's kind is a property of the file that travelled, not of whichever renderer happens
 * to be drawing it. Both apps were deciding it for themselves and drifted: on 16 Aug 2026 a message
 * sent from an iPhone carrying a photo, a screenshot and `mobile.pdf` rendered correctly on Android
 * and arrived on desktop as a chip reading "mobile.pdf text" whose preview opened empty. Desktop's
 * rule was `image, else text`, so a PDF - having no image path - fell through to text and rendered
 * its (empty) text body. The same branch swallows voice notes: a .wav and a .pdf were the same bug.
 *
 * The facts needed are already on the wire - every FileTransfer carries `fileName` and `mimeType` -
 * so the only thing missing was one answer both sides agree on. That is this.
 *
 * Pure by design: no filesystem, no platform APIs, no host types. It takes what the wire already
 * carries and returns a kind, which makes it testable without a device and safe to call from a
 * renderer, a main process or a React Native screen.
 */
/** The kinds a chat attachment can be. `text` is the honest fallback, not a dumping ground. */
type AttachmentKind = "image" | "pdf" | "docx" | "audio" | "video" | "text";
interface AttachmentKindInput {
    /** File name including extension, as carried by FileTransfer.fileName. */
    fileName?: string;
    /** MIME type as carried by FileTransfer.mimeType. Preferred when present and specific. */
    mimeType?: string;
}
/** MIME first, then extension, then text. */
declare const attachmentKindFor: ({ fileName, mimeType, }: AttachmentKindInput) => AttachmentKind;
/**
 * Does this kind render from a FILE PATH rather than from inline text?
 *
 * The desktop bug was not only mislabelling - it also wrote `code: a.text` for a binary, so there
 * was nothing to draw. Anything that is not text needs its bytes.
 */
declare const attachmentRendersFromPath: (kind: AttachmentKind) => boolean;
/**
 * Everything a UI needs to draw an attachment - decided HERE, not in the app.
 *
 * Returning only the kind still left every consumer writing its own `if (kind === 'pdf')` ladder,
 * which is how the two apps drifted in the first place. A renderer should ask one question and draw
 * the answer; it should not hold opinions about what a PDF is, or which kinds can be opened, or
 * where their bytes come from. Those are properties of the attachment, so they live with it.
 *
 * Consumers become a mapping from `renderer` to a component and nothing else.
 */
interface AttachmentView {
    /** What this attachment is. */
    kind: AttachmentKind;
    /** The short word a chip shows beside the file name. Never a raw enum leaking into the UI. */
    badge: string;
    /** Whether opening it can show the user anything. A chip with nothing behind it must be inert. */
    viewable: boolean;
    /** Where the content must be read from. Binary kinds need their bytes; only text has a body. */
    source: "path" | "text";
    /** Which viewer to mount. The single switch a consumer is allowed to make. */
    renderer: "image" | "document" | "audio" | "video" | "text";
}
interface AttachmentViewInput extends AttachmentKindInput {
    /** Local path to the file's bytes, once it has been received. */
    path?: string;
    /** Inline body, for genuinely textual attachments. */
    text?: string;
    /** What the sender recorded it as. A recorded voice note is audio even in a .webm container,
     *  which on its own name reads as video. */
    recordedKind?: string;
}
declare const describeAttachment: ({ fileName, mimeType, path, text, recordedKind, }: AttachmentViewInput) => AttachmentView;

/**
 * Stable module-format boundary for tweetnacl-util.
 *
 * The dependency publishes CommonJS only. A default import works from both the
 * ESM and CommonJS sync builds, while named imports fail in Node's ESM loader.
 * Keep this interop decision here so every sync codec uses the same adapter.
 */
declare const decodeBase64: (s: string) => Uint8Array;
declare const decodeUTF8: (s: string) => Uint8Array;
declare const encodeBase64: (arr: Uint8Array) => string;
declare const encodeUTF8: (arr: Uint8Array) => string;

/**
 * Generate a random device ID
 */
declare function generateDeviceId(): string;
/**
 * Generate a random message ID
 */
declare function generateMessageId(): string;
/**
 * Simple PBKDF2-like key derivation using iterated hashing
 * Note: This is a simplified implementation using NaCl primitives
 */
declare function deriveKey(passphrase: string, salt: Uint8Array, iterations?: number): Uint8Array;
/**
 * Derive a shared secret from a passphrase and two device IDs
 * This ensures both devices derive the same key
 */
declare function deriveSharedSecret(passphrase: string, deviceId1: string, deviceId2: string): string;
/**
 * Derive a credential that can authenticate only the restricted membership-revocation session.
 * Hosts persist this after deleting the active shared secret, so an offline Forget can still
 * converge without retaining a credential that can carry application traffic.
 */
declare function deriveMembershipRevocationSecret(sharedSecret: string, membershipId: string): string;
/** Stable generation for installed pairings created before membership ids existed. */
declare function deriveLegacyMembershipId(sharedSecret: string, localDeviceId: string, remoteDeviceId: string): string;
/**
 * Generate a random challenge for pairing verification
 */
declare function generateChallenge(): string;
/**
 * Create an HMAC-like response to a challenge using the shared secret
 */
declare function createChallengeResponse(challenge: string, sharedSecret: string): string;
/**
 * Verify a challenge response
 */
declare function verifyChallengeResponse(challenge: string, response: string, sharedSecret: string): boolean;
/**
 * Encrypt data using NaCl secretbox (XSalsa20-Poly1305)
 */
declare function encrypt(data: string | Uint8Array, secretKey: string): {
    encrypted: string;
    nonce: string;
};
/**
 * Decrypt data using NaCl secretbox
 */
declare function decrypt(encrypted: string, nonce: string, secretKey: string): Uint8Array | null;
/**
 * Decrypt data and return as string
 */
declare function decryptToString(encrypted: string, nonce: string, secretKey: string): string | null;
/**
 * Calculate a checksum for file integrity verification
 */
declare function calculateChecksum(data: Uint8Array): string;
/**
 * Verify a checksum
 */
declare function verifyChecksum(data: Uint8Array, checksum: string): boolean;
/**
 * Incremental/streaming checksum calculator using SHA-512.
 * Produces the same output format as calculateChecksum() (base64 of first 16 bytes of SHA-512)
 * but allows feeding data in chunks to avoid loading entire files into memory.
 */
/**
 * The transfer checksum for a file a PLATFORM already hashed for us.
 *
 * The format is the only thing that matters here - base64 of the first 16 bytes of the SHA-512
 * digest - and it is defined once, so a host that can hash a file natively produces exactly what a
 * host that streams it through `IncrementalChecksum` produces. That difference is not academic on a
 * phone: hashing a 4 GB model by reading it into JavaScript in chunks takes minutes and happens
 * BEFORE the transfer exists, which looks precisely like a hang.
 */
declare function checksumFromSha512Hex(hex: string): string;
declare class IncrementalChecksum {
    private hasher;
    constructor();
    /**
     * Feed a chunk of data into the hash
     */
    update(data: Uint8Array): void;
    /**
     * Finalize and return checksum in the same format as calculateChecksum()
     * (base64 of first 16 bytes of SHA-512 digest)
     */
    digest(): string;
}

interface DiscoverySource {
    id: string;
    service: DiscoveryService;
    /** A failed optional source does not prevent the remaining discovery paths from starting. */
    required?: boolean;
}
interface CompositeDiscoveryServiceOptions {
    /** Earlier sources have priority while they still report a device present. */
    sources: DiscoverySource[];
    onSourceError?(sourceId: string, error: Error): void;
}
/**
 * Combines LAN and proximity discovery without reporting a device lost while either source remains.
 */
declare class CompositeDiscoveryService implements DiscoveryService {
    private readonly options;
    private readonly activeSourceIds;
    private readonly presence;
    private readonly selectedSourceByDevice;
    private found?;
    private lost?;
    private started;
    private readonly browseHealth;
    private readonly advertiseHealth;
    constructor(options: CompositeDiscoveryServiceOptions);
    start(): Promise<void>;
    startBrowsing(): Promise<void>;
    stopBrowsing(): Promise<void>;
    advertise(device: DeviceInfo): Promise<void>;
    stopAdvertising(): Promise<void>;
    rescan(): Promise<void>;
    onDeviceFound(callback: (device: DiscoveredDevice) => void): void;
    onDeviceLost(callback: (deviceId: string) => void): void;
    stop(): Promise<void>;
    getDiscoveryHealthSnapshot(): SyncDiscoveryHealthSnapshot;
    private sourceFound;
    private peerCount;
    private sourceLost;
    private preferred;
    private activeSources;
    /** A rejected composite operation outranks a child that still reports its last ready state. */
    private advertiseRouteHealth;
    /** A composite must not report browsing off while one native route still browses. */
    private browsingSources;
    private withRoutes;
}

declare const PAIRING_CODE_LENGTH = 8;
declare const PAIRING_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
declare const PAIRING_CODE_COPY: {
    readonly label: "Pairing code";
    readonly description: "Enter this code on the device you are pairing.";
    readonly privacy: "The code is used only between these devices.";
    readonly rotateLabel: "Generate new code";
};
interface PairingCodePersistence {
    load(): string | null | Promise<string | null>;
    save(code: string): void | Promise<void>;
}
interface PairingCodeSnapshot {
    status: "idle" | "loading" | "ready" | "rotating" | "error";
    code?: string;
    displayCode?: string;
    copy: typeof PAIRING_CODE_COPY;
    actions: {
        rotate: {
            visible: true;
            enabled: boolean;
            label: typeof PAIRING_CODE_COPY.rotateLabel;
        };
    };
    error?: string;
}
interface PersistentPairingCodeOptions {
    persistence: PairingCodePersistence;
    randomBytes(length: number): Uint8Array;
}
declare class PersistentPairingCode {
    private readonly options;
    private snapshot;
    private listeners;
    private startPromise;
    constructor(options: PersistentPairingCodeOptions);
    getSnapshot(): PairingCodeSnapshot;
    onChanged(listener: (snapshot: PairingCodeSnapshot) => void): () => void;
    start(): Promise<PairingCodeSnapshot>;
    currentCode(): string;
    rotate(): Promise<PairingCodeSnapshot>;
    private loadOrCreate;
    private update;
}
declare function createPairingCode(randomBytes: (length: number) => Uint8Array): string;
declare function parsePairingCode(value: unknown): string | undefined;
declare function requirePairingCode(value: unknown): string;
declare function formatPairingCodeInput(value: unknown): string;
declare function formatPairingCode(code: string): string;

declare const PAIRING_QR_VERSION: 1;
declare const PAIRING_QR_MAX_ROUTES = 4;
/**
 * QR byte-mode capacity at error correction H is 1,273 bytes at version 40. Keep enough margin for
 * reliable camera focus and the protected logo area instead of producing the largest legal symbol.
 */
declare const PAIRING_QR_MAX_ENCODED_BYTES = 900;
declare const PAIRING_QR_VALIDITY_MS: number;
declare const PAIRING_QR_FUTURE_CLOCK_SKEW_MS: number;
type PairingQrRouteKind = "lan" | "tailscale";
interface PairingQrRoute {
    kind: PairingQrRouteKind;
    host: string;
    port: number;
}
interface PairingQrEndpointCandidate {
    host: unknown;
    port: unknown;
    /** Platform interface name, when available, so Shared Sync can reject virtual LAN routes. */
    interfaceName?: unknown;
}
type PairingQrDeviceIdentity = Pick<DeviceInfo, "id" | "name" | "platform" | "version">;
interface PairingQrPayload {
    version: typeof PAIRING_QR_VERSION;
    device: PairingQrDeviceIdentity;
    pairingCode: string;
    issuedAt: number;
    routes: PairingQrRoute[];
}
interface PairingQrEncodeInput {
    device: PairingQrDeviceIdentity;
    pairingCode: string;
    routes: readonly PairingQrRoute[];
}
interface PairingQrParseOptions {
    /** Deterministic clock input. Defaults to `Date.now()`. */
    now?: number;
    /** Use when a QR is expected to describe one device selected elsewhere in the UI. */
    expectedDeviceId?: string;
    /** Use on the showing device to reject a QR whose code was rotated. */
    expectedPairingCode?: string;
}
type PairingQrValidationFailure = "malformed" | "unsupported_version" | "stale" | "wrong_device";
type PairingQrValidationResult = {
    ok: true;
    payload: PairingQrPayload;
} | {
    ok: false;
    reason: PairingQrValidationFailure;
};
/**
 * Project raw local interface endpoints into the routes safe to publish.
 *
 * Interface discovery provides numeric addresses. DNS names, including `.ts.net`, must come from
 * an explicit configuration source and pass through `validatePairingQrRoute` instead.
 */
declare function projectPairingQrRoutes(candidates: readonly PairingQrEndpointCandidate[]): PairingQrRoute[];
/** Validate one route supplied by an explicit, authoritative host source. */
declare function validatePairingQrRoute(value: unknown): PairingQrRoute | undefined;
/** Encode only the public fields needed to start the existing pairing flow. */
declare function encodePairingQrPayload(input: PairingQrEncodeInput, now?: number): string;
/** Parse untrusted scanner input and retain a reason suitable for actionable UI copy. */
declare function validatePairingQrPayload(value: unknown, options?: PairingQrParseOptions): PairingQrValidationResult;
/** Payload-only convenience for callers that need one generic invalid-QR state. */
declare function parsePairingQrPayload(value: unknown, options?: PairingQrParseOptions): PairingQrPayload | undefined;

/**
 * Find Off Grid listeners on this device's own subnet when mDNS finds nothing.
 *
 * Many networks (offices, mesh routers, guest Wi-Fi) drop multicast while TCP between devices still
 * works, so a pairing code failed with "Device is not on this network" (OGAD#276). The code proves
 * who is at an address; this only finds addresses to try. Nothing leaves the local network.
 */
interface LocalNetworkAddress {
    /** This device's IPv4 address on the interface. */
    address: string;
    /** Prefix length of the interface's subnet, e.g. 24. */
    prefix: number;
}
interface SubnetSweepOptions {
    networks: readonly LocalNetworkAddress[];
    ports: readonly number[];
    /** True when something accepts a TCP connection at host:port. */
    probe: (host: string, port: number) => Promise<boolean>;
    /** Hosts per subnet at most; a /22 is 1022, larger subnets are cut to the hosts nearest this one. */
    maxHostsPerNetwork?: number;
    concurrency?: number;
    /** Stop once one endpoint answers: when the probe itself checks identity, one is all that is needed. */
    stopAtFirst?: boolean;
}
interface SweptEndpoint {
    host: string;
    port: number;
}
/** Every other host on a private IPv4 subnet, nearest to this device first, at most `max`. */
declare function subnetHosts(network: LocalNetworkAddress, max?: number): string[];
/** Every host:port on this device's subnets that accepts a connection. */
declare function sweepSubnets(options: SubnetSweepOptions): Promise<SweptEndpoint[]>;

/**
 * The ONE format a time takes on the wire, and the one place that reads any of the forms already
 * out there.
 *
 * State sync ships a row's timestamp columns straight across, and the two platforms wrote them
 * differently: SQLite's CURRENT_TIMESTAMP produces `2026-08-10 14:00:00`, which IS UTC but carries
 * no zone marker, while the phone wrote `toISOString()` with a trailing `Z`. A device then read the
 * other's value with a bare `new Date(...)`, and a space-separated string with no zone is parsed as
 * LOCAL time. In IST that put every desktop-written message five and a half hours in the past on the
 * phone, while phone-written ones were right - the same fact reading differently depending on which
 * device happened to write it.
 *
 * So: one emitter, one parser, no host reading these strings itself.
 *
 * - `toWireTimestamp` is STRICT. Everything leaving a device looks identical.
 * - `parseWireTimestamp` is TOLERANT, and deliberately so. Rows already exchanged carry the old
 *   ambiguous form, and refusing them would strand every message synced before this existed. It
 *   reads them as what they always were - UTC - which repairs them on the next read.
 *
 * Pure: no clock, no I/O, no platform. The same input gives the same answer on all four platforms,
 * which is the whole point.
 */
type WireTimestampInput = string | number | Date;
/**
 * Read a timestamp from any form this system has ever written, as a Date.
 *
 * Returns `undefined` for a value that cannot be a time at all. Callers decide what an unreadable
 * timestamp means; guessing `now` here would silently promote a corrupt row to the top of a list.
 */
declare function parseWireTimestamp(value: WireTimestampInput | null | undefined): Date | undefined;
/**
 * The form a timestamp takes when it leaves this device: ISO-8601, UTC, with the `Z`.
 *
 * Returns `undefined` for an unreadable input, so a caller cannot accidentally send "now" in place
 * of a value it failed to read.
 */
declare function toWireTimestamp(value: WireTimestampInput | null | undefined): string | undefined;
/** Epoch milliseconds, for sorting and for "how long ago". Undefined when unreadable. */
declare function wireTimestampMs(value: WireTimestampInput | null | undefined): number | undefined;
/**
 * The fields state sync treats as times.
 *
 * Declared here so a host cannot know about one and miss another. Both spellings, because the two
 * platforms name their columns differently and the wire carries whichever the writer used.
 */
declare const WIRE_TIMESTAMP_FIELDS: ReadonlySet<string>;
/**
 * Put every timestamp in a record into the wire form, and leave everything else exactly as it is.
 *
 * Applied at BOTH boundaries. On the way out it makes what this device sends unambiguous. On the way
 * in it rewrites the ambiguous form a peer may still be sending, so a row synced before this existed
 * is repaired by being read rather than left wrong for ever.
 *
 * STRINGS ONLY, deliberately. The fault this repairs is a string that states a time and omits its
 * zone, so the reader guesses. A number states an instant with no zone to guess at, so rewriting one
 * would be risk without benefit - and it is not this function's business to decide whether a small
 * integer means seconds, milliseconds, or something that was never a time at all.
 *
 * A string that cannot be read as a time is passed through untouched. Dropping it would lose data,
 * and substituting the current time would invent it.
 */
declare function normalizeWireTimestamps(fields: Record<string, unknown>): Record<string, unknown>;

declare const PERSONAL_MESH_ENTITLEMENT_REVALIDATION_INTERVAL_MS: number;
type PersonalMeshActivationFailureCode = "capacity_full" | "expired" | "invalid_credential" | "network_unavailable" | "registration_failed" | "replacement_failed" | "secure_storage_unavailable"
/**
 * A seat on the licence that this build cannot make sense of - not a replacement that went wrong.
 *
 * It had no code of its own and borrowed "replacement_failed", so a licence with one unreadable row
 * told the user "the oldest licensed installation could not be replaced safely" while no replacement
 * had been attempted at all. That sentence sent us looking at device limits and eviction for an hour;
 * the actual record was a machine with no display name.
 */
 | "unidentified_installation"
/**
 * The licence service answered too slowly, not "not at all".
 *
 * Split from network_unavailable because the two need OPPOSITE reactions: one says try again in a
 * moment, the other says fix your connection. Collapsing them sent someone to debug a network that
 * was answering in under a second.
 */
 | "service_timeout"
/**
 * Activation could not run LOCALLY - the transactional owner the sync layer registers was not
 * there. Nothing was ever sent, so this is not a network fault and must never be reported as one.
 */
 | "activation_unavailable";
type PersonalMeshActivationResult = {
    ok: true;
} | {
    ok: false;
    reason: PersonalMeshActivationFailureCode;
};
interface PersonalMeshActivationFailureProjection {
    code: PersonalMeshActivationFailureCode;
    title: string;
    description: string;
    retryable: boolean;
}
declare function projectPersonalMeshActivationFailure(code: PersonalMeshActivationFailureCode): PersonalMeshActivationFailureProjection;
declare function activationFailureFromEntitlementError(code: PersonalMeshEntitlementErrorCode): PersonalMeshActivationFailureCode;

declare const PERSONAL_MESH_GOSSIP_CHANNEL = "personal-mesh-registry-v1";
declare const PERSONAL_MESH_GOSSIP_VERSION = 1;
declare const PERSONAL_MESH_GOSSIP_DEDUPE_LIMIT = 256;
declare const PERSONAL_MESH_GOSSIP_DEDUPE_MS: number;
interface PersonalMeshRegistryChangedMessage {
    type: "registry_changed";
    version: 1;
    id: string;
    originDeviceId: string;
    createdAt: number;
}
interface PersonalMeshRoutesAnnouncedMessage {
    type: "routes_announced";
    version: 1;
    id: string;
    originDeviceId: string;
    createdAt: number;
    routes: PairingQrRoute[];
}
type PersonalMeshGossipMessage = PersonalMeshRegistryChangedMessage | PersonalMeshRoutesAnnouncedMessage;
interface PersonalMeshAdmittedRouteAnnouncement {
    originDeviceId: string;
    routes: readonly PairingQrRoute[];
}
interface PersonalMeshGossipSnapshot {
    eventId: string;
    originDeviceId: string;
    sourceDeviceId?: string;
    stage: "publishing" | "received" | "reconciling" | "relayed" | "settled";
    deliveredTo: string[];
    reconciliation?: Pick<PersonalMeshReconciliationSnapshot, "state" | "issue" | "installations">;
}
interface PersonalMeshGossipAdapter {
    localDeviceId: string;
    connectedDeviceIds(): readonly string[];
    sendMessage(deviceId: string, channel: string, data: unknown): boolean | Promise<boolean>;
    reconcile(reason: Extract<PersonalMeshReconciliationReason, "peer_connected" | "registry_changed">): Promise<PersonalMeshReconciliationSnapshot | undefined>;
    now?: () => number;
    createEventId?: () => string;
    onAdmittedRoutes?(announcement: PersonalMeshAdmittedRouteAnnouncement): void | Promise<void>;
    onChanged?(snapshot: PersonalMeshGossipSnapshot): void;
}
/**
 * Fast, authenticated invalidation for the authoritative personal-mesh registry.
 *
 * This never carries an eviction command or an entitlement credential. A receiving peer verifies
 * the authoritative registry through its private provider adapter before retiring local trust.
 * Offline peers converge through `peerConnected`, while online peers relay each admitted event
 * once to the rest of the connected mesh.
 */
declare class PersonalMeshGossipCoordinator {
    private readonly adapter;
    private readonly seen;
    constructor(adapter: PersonalMeshGossipAdapter);
    publishRegistryChanged(): Promise<PersonalMeshRegistryChangedMessage>;
    publishRoutes(values: readonly PairingQrRoute[]): Promise<PersonalMeshRoutesAnnouncedMessage>;
    onMessage(sourceDeviceId: string, value: unknown): Promise<boolean>;
    private onRoutesMessage;
    peerConnected(_deviceId: string): Promise<PersonalMeshReconciliationSnapshot | undefined>;
    private relay;
    private hasSeen;
    private remember;
    private prune;
    private publish;
    private now;
}
declare function admitPersonalMeshRoutesAnnouncedMessage(value: unknown, now?: number): PersonalMeshRoutesAnnouncedMessage | undefined;
declare function admitPersonalMeshRegistryChangedMessage(value: unknown): PersonalMeshRegistryChangedMessage | undefined;

/**
 * Moving the BYTES off the control channel.
 *
 * Every chunk of a file currently crosses JavaScript: read from disk, base64 encode, wrap in JSON,
 * write to the socket - and the mirror image on the far side. That cost is per BYTE, not per chunk,
 * so no chunk size fixes it: a multi-gigabyte model crawls and the app stutters while it runs,
 * because the work is on the same thread that draws the screen.
 *
 * A blob channel is the escape hatch: the control socket still negotiates, verifies and cancels -
 * small, ordered, already correct - while the payload streams natively, disk to disk, with
 * JavaScript seeing only progress. That is what a phone's platform is good at, and it is the shape
 * the transfer had before it was folded onto one socket.
 *
 * The rules live here so both hosts agree on them; each host supplies only the streaming itself.
 */
/** Where a receiver will accept the bytes of one transfer, and the one-time proof to use. */
interface BlobEndpoint {
    /** Absolute URL the sender streams to, or streams from. */
    url: string;
    /** One transfer, one token. Presented as `Authorization: Bearer <token>`. */
    token: string;
    /** Which way the bytes flow: the receiver hosts an upload, the sender hosts a download. */
    mode: "upload" | "download";
    /**
     * The nonce for this payload, base64. Present when the channel encrypts, which it should.
     *
     * The KEY is never sent: both sides derive it from the pairing secret they already share. Only the
     * nonce travels, because a nonce must be unique per payload and only the encrypting side knows it.
     */
    nonce?: string;
    /**
     * Where the payload resumes, in payload bytes. Absent or zero means from the beginning.
     *
     * Always a whole number of frames, because a frame is the unit that is sealed and verified: half a
     * frame on disk is not something the next frame can be authenticated against. A transfer that died
     * at three and a half gigabytes therefore restarts at three, not at zero.
     */
    offset?: number;
}
/**
 * The key that protects one transfer's payload.
 *
 * Derived from the pairing secret the two devices already share, bound to this transfer's id - so
 * there is no second key exchange to get wrong, a captured payload is useless for any other
 * transfer, and neither host invents key material of its own. One derivation, defined once, obeyed
 * by every platform.
 */
declare function deriveBlobKey(sharedSecret: string, requestId: string): Uint8Array;
/** Everything one transfer's channel needs, in the form a native module can be handed. */
interface BlobMaterial {
    /** The payload key, base64. Derived, never sent, never stored. */
    keyBase64: string;
    /** Unique to this payload, base64. Travels with the endpoint. */
    nonceBase64: string;
    /** Proof that this connection is the transfer that was agreed. */
    token: string;
}
/**
 * The material for one transfer, minted once by the device that offers the endpoint.
 *
 * Every host calls this rather than reaching for its own random source and its own derivation: a
 * second place that mints key material is a second place that can get the nonce length, the salt or
 * the encoding subtly wrong, and the failure would be a payload that arrives as noise.
 */
declare function createBlobMaterial(sharedSecret: string, requestId: string): BlobMaterial;
/** The key for a transfer whose nonce the peer already chose, base64 for a native call. */
declare function blobKeyBase64(sharedSecret: string, requestId: string): string;
declare const BLOB_AUTH_SCHEME = "Bearer";
declare const BLOB_TOKEN_HEADER = "authorization";
/** A token is single-use and short-lived; a transfer that has not started by then is not coming. */
declare const BLOB_TOKEN_TTL_MS: number;
declare function isBlobToken(value: unknown): value is string;
/**
 * Is this endpoint one we are willing to talk to?
 *
 * Only plain http on a private address: the channel exists to move bytes between two devices the
 * user owns, on their own network. A url pointing anywhere else is either a mistake or an attempt to
 * make this device fetch from - or push to - somewhere it should never reach.
 */
declare function isDialableBlobUrl(value: unknown): value is string;
declare function parseBlobEndpoint(value: unknown): BlobEndpoint | null;
/** A resumable offset is a whole number of frames, and a real number of bytes. */
declare function isBlobOffset(value: unknown): value is number;
/** The largest whole number of frames within what a receiver already holds. */
declare function blobResumeOffset(bytesOnDisk: number): number;
/** 12 bytes, base64: the size AES-GCM is defined for, so a wrong length is a wrong nonce. */
declare function isBlobNonce(value: unknown): value is string;
/**
 * Whether this transfer is worth a blob channel at all.
 *
 * Small files are cheaper on the socket that is already open and authenticated than they are as a
 * second connection with its own handshake. The threshold is where the per-byte cost of crossing
 * JavaScript starts to dominate that setup - a few megabytes.
 */
declare const BLOB_CHANNEL_MIN_BYTES: number;
/**
 * What may take the fast path, and why that depends on the channel rather than on the content.
 *
 * The fast channel should carry everything - it is the same bytes, moved the way the platform is good
 * at moving them. What decides whether it may is whether it is ENCRYPTED, because the control socket
 * is, and a payload must not become less private by travelling faster.
 *
 * So a host declares what its channel can do. An encrypted channel carries anything above the size
 * floor. A channel still in the clear carries model packages only: weights are public artifacts
 * downloaded from a public hub, so moving them across the user's own network in the clear trades
 * nothing away, while a screenshot or a document plainly would.
 *
 * Encryption is not the expensive part, which is why this is worth doing rather than accepting: AES
 * with hardware support runs at gigabytes per second, an order of magnitude faster than any LAN. It
 * is native code on each platform that the encrypted channel is waiting on, not headroom.
 */
declare function shouldUseBlobChannel(input: {
    fileSize: number;
    mimeType?: string;
    /** Whether the channel protects the payload in transit. Declared by the host, never assumed. */
    encrypted?: boolean;
}): boolean;
/**
 * A host that can move bytes without JavaScript touching them.
 *
 * `serve` hands out an endpoint the peer can stream from or to, and resolves when the transfer
 * through it has finished. `stream` is the other half: it moves a local file to, or from, the
 * endpoint a peer offered. A host that cannot do either simply does not provide this, and the
 * transfer stays on the chunked path - slower, but identical in result.
 */
interface BlobChannelHost {
    /**
     * Whether this channel protects the payload in transit.
     *
     * False - or absent - and only model weights take it, because nothing private may become less
     * private by being fast. A host that adds encryption sets this and everything else follows.
     */
    readonly encrypted?: boolean;
    /** Offer an endpoint for one transfer. Undefined when this device cannot host one. */
    serve?(request: {
        requestId: string;
        /** The peer, because the payload key comes from the pairing with it. */
        deviceId: string;
        /** Where the bytes should land, or be read from. */
        filePath: string;
        fileSize: number;
        /** Payload bytes already held, a whole number of frames. Zero starts from the beginning. */
        offset?: number;
        mode: BlobEndpoint["mode"];
        onProgress?: (bytes: number) => void;
    }): Promise<BlobEndpoint | undefined>;
    /** Move a local file through a peer's endpoint. Resolves once every byte has moved. */
    stream?(transfer: {
        endpoint: BlobEndpoint;
        /** The peer and the transfer: together they name the key both sides derive. */
        deviceId: string;
        requestId: string;
        filePath: string;
        fileSize: number;
        /** Where to begin, in payload bytes: what the receiver says it already holds. */
        offset?: number;
        onProgress?: (bytes: number) => void;
    }): Promise<void>;
    /** Stop serving an endpoint, whether it completed or not. */
    release?(requestId: string): void;
    /**
     * Stop streaming a payload that is still going out.
     *
     * Cancel has to reach the bytes. Without this, a cancelled transfer stops being watched while the
     * platform carries on sending a four gigabyte model to a peer that is no longer expecting it - the
     * user pressed cancel and nothing stopped.
     */
    abort?(requestId: string): void;
}

/**
 * How a payload is sealed on the fast channel: in frames, not as one long stream.
 *
 * The obvious design is a single AES-GCM stream over the whole file, and two of the three platforms
 * can do exactly that - Node and Android both expose a cipher you feed a block at a time. The iPhone
 * cannot. CryptoKit only seals a COMPLETE message, and the incremental GCM in CommonCrypto is private
 * to the system, so a single-stream format would mean holding an entire model in memory twice on the
 * one device least able to afford it. That is a crash, not a transfer.
 *
 * So the payload is cut into frames, each sealed on its own. Every platform can do that with the API
 * it already has, memory never holds more than one frame, and the format gains two properties a
 * single stream does not have:
 *
 *   - each frame is authenticated as it ARRIVES, so a corrupted payload fails early instead of after
 *     four gigabytes;
 *   - the last frame says that it is the last, so a truncated payload cannot pass as a whole one.
 *
 * The rules live here, once, and all three transports read them from here. A frame size or a nonce
 * that differs by one byte between platforms is a payload that arrives as noise.
 */
/**
 * One frame of payload.
 *
 * Big enough that the per-frame overhead is nothing - 16 bytes of tag per 4 MB is four parts in a
 * million - and small enough that a phone can hold one comfortably while it draws the screen.
 */
declare const BLOB_FRAME_BYTES: number;
/** AES-GCM's tag, appended to every frame. */
declare const BLOB_TAG_BYTES = 16;
/** How many frames a payload of this size becomes. An empty payload is still one frame. */
declare function blobFrameCount(fileSize: number): number;
/** The size of the sealed body, which the sender declares before it sends a byte. */
declare function blobSealedLength(fileSize: number): number;
/** How many payload bytes are in a given frame. Only the last one is short. */
declare function blobFrameLength(fileSize: number, index: number): number;
/**
 * The nonce for one frame: the transfer's nonce with a counter in its last four bytes.
 *
 * A nonce may be used once per key. The transfer's nonce is random and belongs to this payload alone,
 * and the counter makes each frame within it distinct, so no two frames anywhere are ever sealed with
 * the same pair. The first eight bytes are left as they came, which is where the randomness is.
 */
declare function blobFrameNonce(nonce: Uint8Array, index: number): Uint8Array;
declare const BLOB_NONCE_BYTES = 12;
/**
 * What each frame is authenticated AGAINST: its position, and whether the payload ends there.
 *
 * Without this a frame could be moved, dropped or replayed within the same payload and still verify -
 * and a payload could be cut short without anyone noticing, because every frame that did arrive would
 * be perfectly valid. Binding the index and the ending makes the ORDER and the LENGTH part of what the
 * tag protects, not just the bytes.
 */
declare function blobFrameAad(index: number, last: boolean): Uint8Array;

interface TransferFileSource {
    readonly fileName: string;
    readonly fileSize: number;
    readonly mimeType: string;
    /** Small host-owned manifest forwarded with the encrypted request. */
    readonly metadata?: unknown;
    checksum(): Promise<string>;
    read(offset: number, length: number): Promise<Uint8Array>;
    /**
     * The file on this device, for a source that is one.
     *
     * Present, the payload can be streamed natively instead of read into JavaScript chunk by chunk.
     * Absent - a source that generates its bytes, say - and the chunked path is the only way.
     */
    readonly filePath?: string;
}
interface TransferFileSink {
    /**
     * Prepare a hidden partial and return the durable byte offset already present.
     * The offset must align to CHUNK_SIZE unless the whole file is already staged.
     */
    prepare(request: FileRequestMessage): Promise<number>;
    write(offset: number, data: Uint8Array): Promise<void>;
    /**
     * Verify checksum + size, atomically promote, and register with the host.
     * A positive final ACK is sent only after this returns true.
     */
    finalize(request: FileRequestMessage): Promise<boolean>;
    /** Preserve a valid partial only for retryable transport interruption. */
    abort(reason: string, preservePartial: boolean): Promise<void>;
    /**
     * Where a natively streamed payload should land, for a sink that can accept one whole.
     *
     * A sink that only knows how to be fed chunks simply omits this, and the transfer stays on the
     * chunked path. Returning a path is a promise that `finalize` will verify and promote whatever
     * ends up there, exactly as it would after the last chunk.
     */
    blobDestination?(request: FileRequestMessage): Promise<string | undefined>;
}
/**
 * Every state a transfer can be in, in lifecycle order.
 *
 * A list rather than a bare union because anything that PERSISTS a status has to validate one read
 * back from disk, and a validator that restates the states is a second owner waiting to drift. The
 * type is derived from this, so adding a state here adds it everywhere.
 */
declare const FILE_TRANSFER_STATUSES: readonly ["queued", "offering", "transferring", "verifying", "completed", "failed", "cancelled"];
type FileTransferStatus = (typeof FILE_TRANSFER_STATUSES)[number];
interface FileTransferProgress {
    requestId: string;
    deviceId: string;
    direction: "send" | "receive";
    fileName: string;
    bytesTransferred: number;
    totalBytes: number;
    /** Average payload rate since this transfer started, excluding resumed bytes. */
    bytesPerSecond?: number;
    status: FileTransferStatus;
    error?: string;
    /**
     * What is moving, so activity can describe it without guessing from the file name.
     *
     * A model package and a shared screenshot travel the same channel; only the mime tells them apart,
     * and both ends need to say "sending a model" rather than showing a stray .gguf with no preview.
     */
    mimeType?: string;
    /** Canonical transfer category. Queue, history, policy and Activity all read this same value. */
    kind: string;
}
/** Statuses a transfer never leaves. Anything else is still moving. */
declare const FILE_TRANSFER_TERMINAL_STATUSES: readonly FileTransferStatus[];
/**
 * Whether a transfer is still working, which is what UI should gate on.
 *
 * Defined once because a host that tracks "busy" separately - a boolean flipped around an
 * await, say - drifts from the transfer's real status the moment a failure arrives by progress
 * event rather than by rejecting: the UI then shows FAILED and "Sending..." at the same time and
 * refuses to close. The transfer's own status is the only source of truth for this.
 */
declare function isFileTransferInFlight(progress: Pick<FileTransferProgress, "status"> | null | undefined): boolean;
/** What a trace line can carry. Small scalars only: this is read by a person, in a log. */
type FileTransferTraceFields = Readonly<Record<string, string | number | boolean | undefined>>;
/**
 * Where a transfer got to, step by step.
 *
 * A transfer that stalls records only its OUTCOME - failed, zero bytes - and the outcome is the same
 * whichever step stopped it: an offer that never arrived, a policy that declined, a sink that never
 * opened, an accept that was never written. Naming the step is the difference between reading a log
 * and guessing.
 *
 * Lifecycle only. A chunk is not a step, and a trace per chunk is a log nobody can read.
 */
type FileTransferTrace = (event: string, fields: FileTransferTraceFields) => void;
interface FileTransferManagerOptions {
    send(deviceId: string, message: Message): boolean;
    createSink(deviceId: string, request: FileRequestMessage): Promise<TransferFileSink | null>;
    /**
     * Receive-side consent, consulted BEFORE a sink is built.
     *
     * One gate for every channel, so no sink factory has to remember to check. The host resolves
     * "ask" itself (it owns the prompt and the queue for offers that arrive while the app is shut),
     * and returns accept or reject. Omitted means accept, which is the pre-policy behaviour.
     */
    admitIncoming?(deviceId: string, request: FileRequestMessage): Promise<"accept" | "reject"> | "accept" | "reject";
    onProgress?: (progress: FileTransferProgress) => void;
    chunkSize?: number;
    /**
     * Moves the payload without JavaScript touching it. Absent on a host that cannot, in which case
     * every transfer uses the chunked path - same result, slower.
     */
    blob?: BlobChannelHost;
    windowChunks?: number;
    /** Maximum accepted source size. Defaults to 64 GiB. */
    maxFileSize?: number;
    /** Maximum simultaneous sends or receives for one peer. Defaults to 4. */
    maxConcurrentTransfers?: number;
    /** Idle timeout, reset whenever the peer acknowledges or durably writes progress. */
    timeoutMs?: number;
    /** Where the step-by-step trace goes. Absent on a host that does not want one. */
    trace?: FileTransferTrace;
}
interface FileTransferResult {
    requestId: string;
    bytesTransferred: number;
}
interface FileTransferSendOptions {
    /**
     * Stable logical activity identity shared by queue, transport progress, retry, and history.
     * When supplied it is also the protocol request id, so both peers observe the same identity.
     */
    activityId?: string;
    /**
     * Feature-owned work that must happen only when this job reaches the front of the shared queue.
     * Shared-file control publication is the primary case. The queue owns WHEN; the feature owns WHAT.
     */
    beforeTransfer?: () => void | Promise<void>;
}
declare class FileTransferManager {
    private readonly options;
    private readonly chunkSize;
    private readonly windowChunks;
    private readonly maxFileSize;
    private readonly maxConcurrentTransfers;
    private readonly timeoutMs;
    private readonly outgoing;
    private readonly incoming;
    /** Every feature submits here; one owner prevents model, file and project lanes from overlapping. */
    private readonly outgoingQueue;
    private readonly outgoingJobs;
    private queueGeneration;
    constructor(options: FileTransferManagerOptions);
    sendFile(deviceId: string, source: TransferFileSource, options?: FileTransferSendOptions): Promise<FileTransferResult>;
    private throwIfJobCancelled;
    private sendFileNow;
    handleMessage(deviceId: string, message: Message): void;
    cancel(deviceId: string, requestId: string, reason?: string): void;
    /**
     * Let go of a transfer's channel, whichever end of it this device is.
     *
     * Both halves matter and both were missing. An endpoint left served keeps a port open and a token
     * live for a transfer that is over; a stream left running keeps sending a payload nobody is waiting
     * for. Cancel has to reach the bytes, not just stop watching them.
     */
    private releaseBlob;
    handleDisconnect(deviceId: string): Promise<void>;
    dispose(): Promise<void>;
    /**
     * Stream the payload through the endpoint the receiver offered, if there is one.
     *
     * Returning an offset means "continue there with chunks"; null means the native stream completed.
     * A channel that cannot be reached must never turn into a failed transfer, only a slower one. The
     * completion message is the same either way, so the receiver verifies and promotes exactly as it
     * always has.
     */
    private pumpThroughBlob;
    private pump;
    private waitForProgress;
    private acceptIncoming;
    /** A receive that never started, reported as what it is: failed, with the reason. */
    private emitRefusal;
    /**
     * An endpoint for this transfer's bytes, when everything involved can use one.
     *
     * A transfer that already has bytes on disk resumes from them: the offset is cut back to the last
     * whole frame, because a frame is what gets sealed and verified, and everything past that boundary
     * is dropped. Before this, a four gigabyte model that died at ninety percent started again at zero.
     */
    private offerBlobEndpoint;
    private handleAccept;
    private handleReject;
    private handleChunk;
    private handleComplete;
    private handleAck;
    private failOutgoing;
    private failIncoming;
    private cleanupOutgoing;
    private throwIfOutgoingFailed;
    private armOutgoingTimeout;
    private armIncomingTimeout;
    /**
     * Progress ACKs are cumulative and idempotent. Repeat the latest durable boundary while the
     * sender is waiting so a transient transport handoff or bridge write cannot strand a resumable
     * transfer until the full idle timeout.
     */
    private sendIncomingProgressAck;
    private validChunk;
    private failMalformedIncoming;
    private transferCount;
    private trace;
    /**
     * One event for every way a receiver says no, with WHICH way in `stage`.
     *
     * Each refusal reaches the sender as a sentence and nothing else, so the sender cannot tell a
     * policy decline from a malformed offer from a sink that would not open. The stage is the part
     * that is worth reading.
     */
    private traceRefusal;
    private emit;
}

type ControlledFileActivityKind = "knowledge_document" | "shared_file" | "note_file";
/**
 * One stable transfer identity for a portable record sent to one destination.
 *
 * Hosts must reuse this value for queue, retry, FileTransferManager, and completed history. Device
 * IDs are normally UUIDs; legacy IDs are reduced to a deterministic 64-bit token so the result
 * always satisfies the transfer protocol's 128-character ceiling.
 */
declare function controlledFileActivityId(kind: ControlledFileActivityKind, deviceId: string, syncId: string): string;
declare const knowledgeDocumentActivityId: (deviceId: string, syncId: string) => string;
declare const sharedFileActivityId: (deviceId: string, syncId: string) => string;
declare const noteFileActivityId: (deviceId: string, syncId: string) => string;
/**
 * The syncId inside an activity id, or undefined when the id is not one of ours.
 *
 * Lives beside the builder on purpose: the format is `<kind>:<deviceToken>:<syncId>`, and a reader kept
 * anywhere else is a second place that has to be right about it. Callers need this because an activity
 * FACT carries no syncId of its own - the transfer identity is the id - so recovering the file's own
 * identity means reading it back out.
 */
declare function fileActivitySyncId(activityId: string): string | undefined;

type TransferSinkFactory = (deviceId: string, request: FileRequestMessage) => Promise<TransferFileSink | null> | TransferFileSink | null;
/**
 * Routes one shared FileTransferManager to host-owned sinks without coupling
 * the transfer protocol to filesystem, admission, or application concerns.
 */
declare class TransferSinkRegistry {
    private readonly factories;
    /**
     * The latest registrant owns the type. Registering again is a HANDOVER, not an error.
     *
     * Throwing on a second registration assumed a registry only ever fills up, which a host that can
     * rebuild a service under a live registry does not obey - a development reload replaces the
     * service module while this one keeps its map, so the rebuilt service throws on its own type and
     * dies mid-start. Losing the throw costs a diagnostic nobody had; keeping it cost the entire
     * receive path, because the sink is registered before the message listener is attached, so the
     * device stopped answering file offers altogether while still cheerfully sending its own.
     *
     * The disposer still only removes ITS factory, so a displaced owner tearing down later cannot
     * unregister the one that replaced it.
     */
    register(mimeType: string, factory: TransferSinkFactory): () => void;
    createSink(deviceId: string, request: FileRequestMessage): Promise<TransferFileSink | null>;
}

declare const MODEL_TRANSFER_MIME = "application/vnd.offgrid.model";
declare const isModelTransferMime: (mimeType: string | undefined) => boolean;
interface TransferredModelFile {
    name: string;
    sizeBytes: number;
    role?: "primary" | "projector" | "aux";
}
interface TransferredModelManifest {
    /** Human/catalog family identity. It does not identify a quantized artifact. */
    id: string;
    name: string;
    kind: string;
    source: "catalog" | "downloaded" | "local";
    files: [TransferredModelFile, ...TransferredModelFile[]];
    /**
     * The runtime this package needs. Absent from older senders, which only ever sent GGUF and
     * Whisper, so an absent engine is read as one of those by the file rules below.
     */
    engine?: string;
    /** The device the package came from. Only meaningful for a runtime that is not portable. */
    platform?: DevicePlatform;
    /**
     * Where the SENDER got these files, when it knows.
     *
     * A model's own `id` is a display key, not a remote address. A receiving device that needed to
     * re-fetch part of a package - a vision model's projector, say - had nothing to go on but that
     * id, and rebuilding a repo path out of it produces a repository the host has never heard of.
     * Hugging Face answers an unknown repo with 401, so the receiver showed an auth error for a file
     * whose real source was simply never sent to it.
     *
     * Provenance travels with the package because only the sender still has it. Absent from older
     * senders, and legitimately absent for a model that was imported locally and has no upstream at
     * all, so a receiver must treat it as a bonus rather than a guarantee.
     */
    origin?: TransferredModelOrigin;
    /** Exact deterministic identity of this runnable package variant. */
    packageIdentity?: string;
}
/** A Hugging Face location, pinned to the revision the bytes actually came from. */
interface TransferredModelOrigin {
    repoId: string;
    revision: string;
    path: string;
}
/**
 * Runtimes that load the SAME FILE on every Off Grid AI device: llama.cpp GGUF and whisper.cpp.
 *
 * The test is not "do both devices have this feature" - it is "does one device's file load on the
 * other". Kokoro failed that and was listed here anyway: the Mac speaks through an ONNX runtime and
 * ships `kokoro-82m-v1.0.onnx`, while a phone speaks through ExecuTorch and gets its Kokoro from
 * react-native-executorch, which cannot load ONNX at all. So an 88 MB file was offered, sent in full,
 * and refused at the last step by the receiver - the worst possible order for finding out.
 *
 * Everything else is tied to the machine it was built for - an image model is a different runtime on a
 * Mac than on a phone, Parakeet exists only on the Mac, LiteRT only on Android - so those move between
 * two devices of the same platform and nowhere else.
 */
declare const PORTABLE_MODEL_ENGINES: readonly ["llama", "whisper", "sd-wan21"];
/**
 * Can this package run on the device receiving it?
 *
 * Asked of the sender before listing a model and of the receiver before admitting one, so a package
 * that would be unusable never leaves and cannot be forced in by calling send directly.
 */
declare function platformTransferBlocker(manifest: TransferredModelManifest, receiverPlatform?: DevicePlatform): string | null;
interface ModelTransferMetadataBase {
    type: "offgrid-model";
    manifest: TransferredModelManifest;
}
interface LegacyModelTransferMetadata extends ModelTransferMetadataBase {
    version: 1;
}
interface ModelPackageTransferMetadata extends ModelTransferMetadataBase {
    version: 2;
    /** Sender-generated identity shared by every file request in this package attempt. */
    packageId: string;
    /** The member of manifest.files carried by this file_request. */
    fileIndex: number;
}
type ModelTransferMetadata = LegacyModelTransferMetadata | ModelPackageTransferMetadata;
declare function modelTransferManifestFileError(value: unknown, requireRoles?: boolean): string | null;
/**
 * Exact package identity. A catalog/repository id is only a model family: its Q4_0 and Q4_K_M
 * artifacts are different installed variants. The primary artifact makes that distinction, while
 * the normalized projector signature keeps a model-scoped local rename explicitly compatible.
 */
declare function modelPackageIdentity(manifest: TransferredModelManifest): string;
/**
 * One compatibility policy shared by senders and receivers. Callers use it for both listing and
 * admission, so an unsupported runtime package cannot bypass the UI by invoking send directly.
 *
 * Two questions, in order: are the files the shape this kind of model needs, and can the receiving
 * device run this runtime at all. The second one is why `receiverPlatform` is worth passing - an
 * image model is portable weights with a per-platform runtime, and a Mac-only transcription model
 * would otherwise land on a phone that can never load it.
 */
declare function modelTransferBlocker(input: {
    manifest: TransferredModelManifest;
    receiverPlatform?: DevicePlatform;
}): string | null;
/** @deprecated Pass the receiving platform: use `modelTransferBlocker`. */
declare function ogamModelTransferBlocker(manifest: TransferredModelManifest): string | null;
declare function parseModelTransferMetadata(request: FileRequestMessage): ModelTransferMetadata;
/** The runtime every host uses for local video packs. */
declare const VIDEO_MODEL_ENGINE = "sd-wan21";
/**
 * The transfer manifest for a local video pack. Roles come from the file names, so the
 * sender's storage layout never changes the package identity a receiver verifies.
 */
declare function videoModelManifest(input: {
    id: string;
    name: string;
    source: TransferredModelManifest["source"];
    files: readonly {
        name: string;
        sizeBytes: number;
    }[];
    platform?: DevicePlatform;
}): TransferredModelManifest;

declare const KNOWLEDGE_DOCUMENT_ENTITY = "knowledge_document";
declare const KNOWLEDGE_DOCUMENT_MIME = "application/vnd.offgrid.knowledge-document";
/**
 * Knowledge-base files move in chunks written at offsets (never whole in memory) and are read page
 * by page on arrival, so they get the same ceiling as chat attachments (MAX_SHARED_FILE_BYTES).
 */
declare const MAX_KNOWLEDGE_DOCUMENT_BYTES: number;
interface KnowledgeDocumentDescriptor {
    syncId: string;
    projectId: string;
    name: string;
    createdAt: string;
    enabled: boolean;
}
interface KnowledgeDocumentTransferMetadata extends KnowledgeDocumentDescriptor {
    type: "offgrid-knowledge-document";
    version: 1;
}
interface KnowledgeDocumentStateFields extends Record<string, unknown> {
    project_id: string;
    name: string;
    created_at: string;
    enabled: 0 | 1;
}
type KnowledgeDocumentControl = KnowledgeDocumentDescriptor;
declare function createKnowledgeDocumentTransferMetadata(document: KnowledgeDocumentDescriptor): KnowledgeDocumentTransferMetadata;
declare function createKnowledgeDocumentStateFields(document: KnowledgeDocumentDescriptor): KnowledgeDocumentStateFields;
/** Admit one LWW knowledge-document record before a host coordinator observes it. */
declare function parseKnowledgeDocumentControl(syncId: string, fields: Record<string, unknown>): KnowledgeDocumentControl | null;
/**
 * Whether verified bytes describe the same immutable source as the winning state record.
 * `enabled` is excluded because a later LWW control update owns that mutable lifecycle flag.
 */
/**
 * Do these bytes ARE the document this record names?
 *
 * The sync id, and nothing else. A document's bytes are bound to the envelope that carried them by
 * two checks that happen elsewhere and are not relaxed here: the transfer layer verifies length and
 * checksum against the request, and `parseKnowledgeDocumentTransferMetadata` refuses an envelope
 * whose `name` disagrees with its own `payload.fileName`. What remains is the id, which is what ties
 * a verified file to the record that expects it.
 */
declare function knowledgeDocumentIdentityMismatches(metadata: KnowledgeDocumentTransferMetadata, control: KnowledgeDocumentControl): readonly string[];
/**
 * What may legitimately differ, and did. Reported, never enforced.
 *
 * A document is DESCRIBED after it exists: it gets renamed, moved to another project, switched off.
 * Any of those can happen while its bytes are in flight, and comparing them as proof of identity
 * deleted a file the receiver had already verified - the same fault that lost generated images,
 * with a narrower trigger. Every field here is taken from the CONTROL at import (`indexSyncedDocument`
 * reads `control.projectId` and `control.name`), so the newer description already wins.
 */
declare function knowledgeDocumentAssociationDrift(metadata: KnowledgeDocumentTransferMetadata, control: KnowledgeDocumentControl): readonly string[];
/** Every field that differs, identity first. For explaining a decision, not for making one. */
declare function knowledgeDocumentControlMismatches(metadata: KnowledgeDocumentTransferMetadata, control: KnowledgeDocumentControl): readonly string[];
/** Whether the staged bytes may be imported under this control. Identity only. */
declare function knowledgeDocumentMetadataMatchesControl(metadata: KnowledgeDocumentTransferMetadata, control: KnowledgeDocumentControl): boolean;
/**
 * Admit knowledge-document transfer metadata at the shared wire boundary.
 *
 * Source bytes are portable; local paths, database row ids, chunks, and embeddings are not. Each
 * host indexes the verified source through its own RAG owner under the stable sync/project UUIDs.
 */
declare function parseKnowledgeDocumentTransferMetadata(request: FileRequestMessage): KnowledgeDocumentTransferMetadata;

/**
 * Notes vaults over controlled file sync: Markdown notes and their attachments, by vault-relative
 * path.
 *
 * A record is one REVISION of one file, never "the file". Revisions are immutable, so the generic
 * controlled-file owner's rules (either arrival order, tombstones, verified bytes) apply unchanged,
 * and a file edited on two devices is two revisions - never one record overwritten by the other.
 * Each revision names the content it was edited from (`baseHash`); that is what tells a
 * fast-forward from a conflict on arrival (see `planNoteRevision`).
 *
 * Deleting a file is a revision too: `deleted`, with the content it deleted. A receiver deletes only
 * on such a tombstone, and only when its copy is still that content. Never because a file is
 * missing from a list.
 */
declare const NOTE_FILE_ENTITY = "note_file";
declare const NOTE_FILE_MIME = "application/vnd.offgrid.note-file";
/** Notes and attachments share the chat-attachment ceiling (MAX_SHARED_FILE_BYTES). */
declare const MAX_NOTE_FILE_BYTES: number;
interface NoteFileDescriptor {
    /** This revision's id (UUID). */
    syncId: string;
    /** The vault (UUID), so one device can sync several. */
    vaultId: string;
    /** Vault-relative POSIX path, e.g. `Projects/Alpha.md` or `Projects/attachments/a.png`. */
    path: string;
    /** sha256 hex of this revision's bytes; for a tombstone, of the bytes it deletes. */
    contentHash: string;
    /** sha256 hex of the revision this one was edited from; '' for a new file. */
    baseHash: string;
    size: number;
    modifiedAt: string;
    deleted: boolean;
}
interface NoteFileTransferMetadata extends NoteFileDescriptor {
    type: "offgrid-note-file";
    version: 1;
}
interface NoteFileStateFields extends Record<string, unknown> {
    vault_id: string;
    path: string;
    content_hash: string;
    base_hash: string;
    size: number;
    modified_at: string;
    deleted: 0 | 1;
}
type NoteFileControl = NoteFileDescriptor;
/**
 * A vault-relative path that can't escape the vault on any platform: no absolute or drive paths,
 * no `.`/`..` segments, no backslashes or NUL, no empty segments, each segment a portable file name.
 * `.obsidian/` and other dot-folders are allowed as paths; whether to sync them is the host's call.
 */
declare function isSafeVaultPath(value: unknown): value is string;
declare function createNoteFileTransferMetadata(file: NoteFileDescriptor): NoteFileTransferMetadata;
declare function createNoteFileStateFields(file: NoteFileDescriptor): NoteFileStateFields;
/** Admit one note-file revision record before a host coordinator observes it. */
declare function parseNoteFileControl(syncId: string, fields: Record<string, unknown>): NoteFileControl | null;
/**
 * Every field that differs. A revision is immutable, so unlike a knowledge document nothing may
 * drift: bytes that don't match the record exactly are not this revision.
 */
declare function noteFileControlMismatches(metadata: NoteFileTransferMetadata, control: NoteFileControl): readonly string[];
declare function noteFileMetadataMatchesControl(metadata: NoteFileTransferMetadata, control: NoteFileControl): boolean;
/** Admit note-file transfer metadata at the shared wire boundary. */
declare function parseNoteFileTransferMetadata(request: FileRequestMessage): NoteFileTransferMetadata;
/** The same admission for another kind that rides note-file revisions (style guides), by MIME. */
declare function parseNoteFileTransferMetadataFor(request: FileRequestMessage, mimeType: string): NoteFileTransferMetadata;

declare const SHARED_FILE_ENTITY = "shared_file";
declare const SHARED_FILE_MIME = "application/vnd.offgrid.shared-file";
declare const SHARED_FILE_METADATA_VERSION = 1;
declare const SHARED_FILE_MAX_METADATA_JSON_BYTES: number;
declare const MAX_SHARED_FILE_BYTES: number;
declare const SHARED_FILE_TEXT_PREVIEW_BYTES: number;
declare const SHARED_FILE_PREVIEW_WIDTH = 720;
declare const SHARED_FILE_PREVIEW_HEIGHT = 480;
declare const SHARED_FILE_KINDS: readonly ["screenshot", "download", "file", "generated_media", "message_attachment"];
type SharedFileKind = (typeof SHARED_FILE_KINDS)[number];
type SharedFilePreviewKind = "image" | "pdf" | "text" | "unsupported";
type SharedFilePreviewOrientation = "landscape" | "portrait" | "square" | "unknown";
interface SharedFilePreviewProjection {
    kind: SharedFilePreviewKind;
    status: "ready" | "unavailable" | "unsupported";
    maxTextBytes: number;
    thumbnail: {
        width: number;
        height: number;
        fit: "cover" | "contain";
        orientation: SharedFilePreviewOrientation;
    };
}
interface SharedFileDescriptor {
    syncId: string;
    kind: SharedFileKind;
    name: string;
    mimeType: string;
    fileSize: number;
    /**
     * sha256 of the file's bytes, hex, stamped ONCE where the file enters the library and carried on
     * the wire ever after. This is the file's identity for de-duplication: syncIds are re-minted by
     * identity churn and names collide, but the same bytes hash the same everywhere. Optional because
     * records that predate it (and peers not yet upgraded) cannot claim one - and a record with no
     * hash makes no duplicate claims either way.
     */
    contentHash?: string;
    createdAt: string;
    conversationId?: string;
    messageId?: string;
    width?: number;
    height?: number;
    durationSeconds?: number;
    metadataJson?: string;
}
interface SharedFileTransferMetadata extends SharedFileDescriptor {
    type: "offgrid-shared-file";
    version: 1;
}
interface SharedFileStateFields extends Record<string, unknown> {
    kind: SharedFileKind;
    name: string;
    mime_type: string;
    file_size: number;
    created_at: string;
    content_hash?: string;
    conversation_id?: string;
    message_id?: string;
    width?: number;
    height?: number;
    duration_seconds?: number;
    metadata_json?: string;
}
type SharedFileControl = SharedFileDescriptor;
declare function projectSharedFilePreview(input: {
    name: string;
    mimeType: string;
    available: boolean;
    width?: number;
    height?: number;
}): SharedFilePreviewProjection;
declare function canonicalSharedFileMetadataJson(value: unknown): string;
/**
 * What a host knows about a file, before the wire's rules are applied to it.
 *
 * The time is loose on purpose: a host holds whatever its own layer handed it, and normalising that
 * is this module's job, not the caller's.
 */
interface SharedFileDescriptorDraft extends Omit<SharedFileDescriptor, "createdAt"> {
    createdAt: string | number;
}
/**
 * The one way to build a descriptor.
 *
 * A descriptor that the receiver will refuse must not be constructible here. Before this, a host
 * assembled the object literal itself and the only thing that ever checked it was the far side: an
 * Android generated image was admitted, stored, published and offered, and the first device to
 * notice the record was malformed was the peer, which answered "invalid shared file transfer
 * metadata" and dropped the transfer. The sender had no idea why, because it had never asked.
 *
 * Validated by the SAME rules that read a descriptor off the wire, so building and parsing cannot
 * drift apart. Returns null when the draft cannot be made portable, which the caller must handle -
 * a file it cannot describe is a file it cannot share.
 */
declare function createSharedFileDescriptor(draft: SharedFileDescriptorDraft): SharedFileDescriptor | null;
/**
 * Whether a record this device already holds is one a peer can still read.
 *
 * Judged EXACTLY as it stands, with no normalising first. That distinction is the whole point and is
 * easy to lose: a check written as "can this be made portable" answers yes for every record the
 * builder would have fixed, including the ones already stored in the broken form, so nothing is ever
 * re-admitted and the repair reaches new files only.
 *
 * Pure and cheap enough to ask on every scan.
 */
declare function isPortableSharedFile(file: SharedFileDescriptor): boolean;
declare function createSharedFileStateFields(file: SharedFileDescriptor): SharedFileStateFields;
/**
 * Whether a durable file row already contains the winning state control.
 *
 * A host can add a content hash after it receives or indexes legacy bytes. That hash is safe local
 * enrichment when the older winning control did not have one; it must not make startup replay the
 * same file forever. Every field owned by the winner must still match exactly, and a winner that
 * does carry a hash must match that hash.
 */
declare function sharedFileStateIsMaterialized(file: SharedFileDescriptor, winningFields: Record<string, unknown>): boolean;
declare function createSharedFileTransferMetadata(file: SharedFileDescriptor): SharedFileTransferMetadata;
declare function parseSharedFileControl(syncId: string, fields: Record<string, unknown>): SharedFileControl | null;
declare function parseSharedFileTransferMetadata(request: FileRequestMessage): SharedFileTransferMetadata;
/**
 * Do these bytes ARE the file this record names? Only the fields that answer that question.
 *
 * The distinction this draws is the whole point. A shared file is described twice - once as a state
 * record, once as the envelope that carries its bytes - and the two are built at different MOMENTS.
 * Some of what they carry cannot change without the bytes changing: the id, the kind, the name, the
 * type, the length. The rest is association and description, and it is edited after the fact: a
 * generated image is written before the message that shows it exists, so its `messageId` is filled in
 * afterwards.
 *
 * Comparing all of it as one lump treated a late `messageId` as evidence of the wrong bytes, and the
 * receiver deleted a file it had already verified against the sender's checksum. The user saw a
 * generated image reach neither phone; the log said the transfer completed. A restart repaired it,
 * because by then both descriptions had settled - which is exactly what made it read as flaky.
 */
declare function sharedFileIdentityMismatches(metadata: SharedFileTransferMetadata, control: SharedFileControl): readonly string[];
/**
 * The fields that may legitimately differ, and did.
 *
 * Reported, never enforced. The CONTROL is authoritative for all of these - the record is built from
 * it, not from the envelope - so a difference here means the bytes arrived while the file was still
 * being described. Worth a line in the log, never a reason to destroy anything.
 */
declare function sharedFileAssociationDrift(metadata: SharedFileTransferMetadata, control: SharedFileControl): readonly string[];
/** Every field that differs, identity first. For explaining a decision, not for making one. */
declare function sharedFileMetadataControlMismatches(metadata: SharedFileTransferMetadata, control: SharedFileControl): readonly string[];
/**
 * Whether the staged bytes may be imported under this control.
 *
 * Identity only. The bytes have already been verified against the sender's own checksum and length by
 * the transfer layer; this is the last check that they are the file the record claims, and nothing
 * about who refers to it belongs in that answer.
 */
declare function sharedFileMetadataMatchesControl(metadata: SharedFileTransferMetadata, control: SharedFileControl): boolean;

/**
 * Bytes per chunk on the wire. BOTH ends must agree: the receiver validates a chunk against this
 * size and places it at `chunkIndex * CHUNK_SIZE`, so it is a protocol constant, not a tuning knob.
 *
 * 64 KB was costing a phone dearly. Every chunk is a native file read, a base64 encode, a JSON
 * message and a bridge crossing in each direction - so a 700 MB model meant about eleven thousand
 * of each, which is why a transfer crawled AND the whole app went sluggish while it ran: the work
 * was on the same JavaScript thread as the UI. At 256 KB that is four times less of everything, and
 * still an eighth of the 16 MB frame limit.
 */
declare const CHUNK_SIZE: number;
/**
 * How often a receiver acknowledges, in chunks. A PROTOCOL constant, not a tuning knob.
 *
 * It used to be the receiver's own window size, which is a sender-side choice - so two devices that
 * had chosen differently deadlocked: a sender with a window of 8 chunks stopped at 2 MB to wait for an
 * acknowledgement, and a receiver with a window of 16 was not going to send one until 4 MB. Neither
 * was wrong on its own terms and the transfer simply stopped, forever, at exactly 2 MB.
 *
 * Both sides read this instead. A sender's window must be at least this many chunks, which the manager
 * enforces, so the wait can always be ended by the next acknowledgement.
 */
declare const ACK_EVERY_CHUNKS = 4;
declare const MAX_TEXT_LENGTH: number;
/**
 * Create a text transfer record
 */
declare function createTextTransfer(content: string, device: DeviceInfo, direction: "send" | "receive"): TextTransfer;
/**
 * Create a file transfer record
 */
declare function createFileTransfer(fileName: string, fileSize: number, mimeType: string, device: DeviceInfo, direction: "send" | "receive", durationMs?: number): FileTransfer;
/**
 * Create a text message
 */
declare function createTextMessage(content: string): TextMessage;
/**
 * Create an encrypted text message
 */
declare function createEncryptedTextMessage(content: string, secretKey: string): {
    message: TextMessage;
    nonce: string;
};
/**
 * Decrypt a text message
 */
declare function decryptTextMessage(message: TextMessage, nonce: string, secretKey: string): string | null;
/**
 * Create a file request message
 */
declare function createFileRequest(fileName: string, fileSize: number, mimeType: string, fileData: Uint8Array): FileRequestMessage;
/**
 * Create a file request message with a pre-computed checksum (for streaming/large files).
 * Avoids needing the entire file in memory.
 */
declare function createFileRequestStreaming(fileName: string, fileSize: number, mimeType: string, checksum: string, metadata?: unknown, activityId?: string): FileRequestMessage;
/**
 * Create a file complete message with a pre-computed checksum (for streaming/large files).
 * Avoids needing the entire file in memory.
 */
declare function createFileCompleteStreaming(requestId: string, checksum: string): FileCompleteMessage;
/**
 * Create a file request message with an HTTP download URL (for large files sent via HTTP).
 */
declare function createFileRequestHttp(fileName: string, fileSize: number, mimeType: string, checksum: string, httpUrl: string): FileRequestMessage;
/**
 * Create a file accept message
 */
declare function createFileAccept(requestId: string, resumeOffset?: number): FileAcceptMessage;
/**
 * Accept a transfer by naming where its bytes should be streamed.
 *
 * The whole endpoint goes in as ONE value, so there is no way to send the url and forget the token,
 * or the token and forget the nonce - which is how an encrypted channel silently degrades into a
 * slow one. Whatever the endpoint carries, the peer receives.
 */
declare function createFileAcceptHttp(requestId: string, endpoint: BlobEndpoint): FileAcceptMessage;
/**
 * Create a file ack message (sent after HTTP transfer completes).
 */
declare function createFileAck(requestId: string, success: boolean, details?: {
    bytesReceived?: number;
    complete?: boolean;
    error?: string;
    cancelled?: boolean;
}): FileAckMessage;
/**
 * Create a file reject message
 */
declare function createFileReject(requestId: string, reason: string, cancelled?: boolean): FileRejectMessage;
/**
 * Create a file chunk message
 */
declare function createFileChunk(requestId: string, chunkIndex: number, totalChunks: number, data: Uint8Array): FileChunkMessage;
/**
 * Create a file chunk message from already-base64-encoded data.
 * Avoids the decode → re-encode roundtrip when data is read as base64 from disk.
 */
declare function createFileChunkFromBase64(requestId: string, chunkIndex: number, totalChunks: number, base64Data: string): FileChunkMessage;
/**
 * Create a file complete message
 */
declare function createFileComplete(requestId: string, fileData: Uint8Array): FileCompleteMessage;
/**
 * Split file data into chunks
 */
declare function chunkFile(data: Uint8Array, chunkSize?: number): Generator<{
    chunk: Uint8Array;
    index: number;
    total: number;
}>;
/**
 * Reassemble chunks into complete file data
 */
declare function reassembleChunks(chunks: Map<number, Uint8Array>, totalChunks: number): Uint8Array | null;
/**
 * Calculate transfer progress with optional speed/ETA computation
 */
declare function calculateProgress(transferId: string, bytesTransferred: number, totalBytes: number, currentFile?: string, startTime?: number): TransferProgress;
/**
 * Verify received file integrity
 */
declare function verifyFileIntegrity(data: Uint8Array, expectedChecksum: string): boolean;
/**
 * Format file size for display
 */
declare function formatFileSize(bytes: number): string;
/**
 * Format transfer speed for display
 */
declare function formatTransferSpeed(bytesPerSec: number): string;
/**
 * Format transfer duration for display
 */
declare function formatDuration(ms: number): string;
/**
 * Format ETA for display
 */
declare function formatEta(seconds: number): string;
/**
 * Format live transfer progress info string (speed · elapsed · ETA)
 */
declare function formatProgressInfo(progress: TransferProgress): string;
/**
 * Get MIME type from file extension
 */
declare function getMimeType(fileName: string): string;

declare const PROTOCOL_VERSION = "1.0.0";
declare const HEADER_LENGTH = 5;
declare const MAX_MESSAGE_SIZE: number;
declare const MESSAGE_TYPE_CODES: Record<string, number>;
/** Build a reconnect hello identifying the local device. */
declare function createHello(deviceInfo: unknown, membership?: {
    purpose: "active" | "revocation";
    membershipId: string;
}): Message;
/** Build a generic encrypted application message for a named channel. */
declare function createAppMessage(channel: string, data: unknown): Message;
declare const MESSAGE_CODE_TYPES: Record<number, string>;
/**
 * Serialize a message to a buffer for transmission
 */
declare function serializeMessage(message: Message): Uint8Array;
/**
 * Deserialize a message from a buffer
 */
declare function deserializeMessage(buffer: Uint8Array): Message | null;
/**
 * Get the expected message length from a header
 */
declare function getMessageLength(header: Uint8Array): number | null;
/**
 * Encrypt a message for transmission over an established connection
 */
declare function encryptMessage(message: Message, secretKey: string): {
    encrypted: Uint8Array;
    nonce: string;
};
/**
 * Decrypt a received encrypted message
 */
declare function decryptMessage(encrypted: Uint8Array, nonce: string, secretKey: string): Message | null;
/**
 * Message frame for encrypted transmission
 * Format: [nonce length (1 byte)] [nonce] [encrypted data]
 */
declare function createEncryptedFrame(encrypted: Uint8Array, nonce: string): Uint8Array;
/**
 * Parse an encrypted frame
 */
declare function parseEncryptedFrame(frame: Uint8Array): {
    encrypted: Uint8Array;
    nonce: string;
} | null;
/**
 * Buffer for accumulating incoming data and extracting complete messages
 */
declare class MessageBuffer {
    private buffer;
    /**
     * Add data to the buffer
     */
    append(data: Uint8Array): void;
    /**
     * Try to extract a complete message from the buffer
     */
    extractMessage(): Message | null;
    /**
     * Extract all complete messages from the buffer
     */
    extractAllMessages(): Message[];
    /**
     * Get current buffer size
     */
    get size(): number;
    /**
     * Clear the buffer
     */
    clear(): void;
}
/**
 * Create a ping message
 */
declare function createPingMessage(): Message;
/**
 * Create a pong message in response to a ping
 */
declare function createPongMessage(pingId: string): Message;
/**
 * Create an error message
 */
declare function createErrorMessage(code: string, errorMessage: string, originalMessageId?: string): Message;

declare const FRAME_HEADER_LENGTH = 4;
declare const MAX_FRAME_SIZE: number;
declare const FRAME_KIND_PLAINTEXT = 0;
declare const FRAME_KIND_ENCRYPTED = 1;
declare const FRAME_KIND_PAIRING_ENTITLEMENT = 2;
/** Encode a plaintext (unencrypted) message frame, used for pairing. */
declare function encodePlaintextFrame(message: Message): Uint8Array;
/** Encode an encrypted message frame using the per-pair shared secret. */
declare function encodeEncryptedFrame(message: Message, secretKey: string): Uint8Array;
/** Encode a pairing-only credential frame under its domain-separated channel key. */
declare function encodePairingEntitlementFrame(message: Message, secretKey: string): Uint8Array;
type DecodedFrame = {
    kind: "plaintext";
    message: Message;
} | {
    kind: "encrypted";
    message: Message;
} | {
    kind: "pairing_entitlement";
    message: Message;
};
/** Decode one frame body. Secret keys are required for their exact authenticated channels. */
declare function decodeFrameBody(body: Uint8Array, secretKey?: string, pairingEntitlementKey?: string): DecodedFrame | null;
/**
 * Accumulates incoming bytes and yields complete frame bodies. The shared
 * secret can be set once pairing succeeds so later encrypted frames decode.
 */
declare class FrameBuffer {
    private buffer;
    append(data: Uint8Array): void;
    /** Pull the next complete frame body, or null if none is fully buffered. */
    private nextBody;
    /** Decode all complete frames currently buffered. */
    drain(secretKey?: string, pairingEntitlementKey?: string): DecodedFrame[];
    private prependBody;
}

interface TransportRoute {
    id: string;
    bridge: TransportBridge;
    canConnect(remote: DeviceInfo): boolean;
    /** A failed optional listener does not prevent the other routes from starting. */
    required?: boolean;
    /** Bounds one dial. Defaults to 5 seconds. */
    connectTimeoutMs?: number;
}
interface MultiTransportBridgeOptions {
    /** First route supplies boundPort when the host advertises a TCP endpoint. */
    routes: TransportRoute[];
    /** Head start for each preferred route before the next fallback starts. Defaults to 300 ms. */
    fallbackDelayMs?: number;
    onRouteError?(routeId: string, error: Error): void;
}
/** Apple MultipeerConnectivity can route only between Apple hosts. */
declare const supportsAppleProximity: (remote: DeviceInfo) => boolean;
/**
 * Presents several reliable byte transports as one TransportBridge.
 *
 * Eligible routes are ordered by preference. Each fallback receives a short delayed start so a
 * healthy preferred route wins without making a dead LAN block a live proximity peer for its full
 * connection timeout. Late winners are closed. SyncEngine remains the single owner of pairing,
 * encryption, framing, and heartbeat above this selector.
 */
declare class MultiTransportBridge implements TransportBridge {
    private readonly options;
    private readonly activeRouteIds;
    private listener;
    private readonly routeHealth;
    constructor(options: MultiTransportBridgeOptions);
    get boundPort(): number | undefined;
    listen(port: number, onConnection: (connection: SyncConnection) => void): Promise<void>;
    connect(host: string, port: number, remote?: DeviceInfo): Promise<SyncConnection>;
    stop(): Promise<void>;
    getTransportHealthSnapshot(): SyncTransportHealthSnapshot;
    private connectWithTimeout;
}

/** Stable provenance carried by every portable record, independently of later edits. */
interface RecordProvenance {
    /** Stable Off Grid device identity. This is authoritative. */
    originDeviceId: string;
    /** Creation-time display snapshot, retained after rename or device eviction. */
    originDeviceName: string;
}
/** The common record header shared by StateSync entities and future portable record types. */
interface PortableRecordIdentity {
    entity: string;
    entityId: string;
    provenance: RecordProvenance;
}
/** Build immutable record provenance from the host's current device identity. */
declare function createRecordProvenance(device: Pick<DeviceInfo, 'id' | 'name'>): RecordProvenance;
/** Admit peer-controlled or persisted provenance without trusting arbitrary objects. */
declare function isRecordProvenance(value: unknown): value is RecordProvenance;

type OpKind = "put" | "delete";
interface Op {
    /** Globally-unique op id (uuid). The dedup key across devices. */
    opId: string;
    /** Logical record type, e.g. 'conversation' | 'message' | 'project'. */
    entity: string;
    /** Stable id of the record this op mutates (must be a UUID, not autoincrement). */
    entityId: string;
    kind: OpKind;
    /** Full record fields for a 'put' (whole-record LWW). Omitted for 'delete'. */
    fields?: Record<string, unknown>;
    /** Lamport logical clock. */
    lamport: number;
    /** Origin device id. */
    deviceId: string;
    /** Wall-clock ms (display / human tiebreak only — never used for ordering). */
    ts: number;
    /**
     * Immutable creation provenance for the logical record.
     *
     * Optional on the wire only for backwards compatibility with persisted ops created before
     * provenance existed. New local ops always carry it, including tombstones.
     */
    provenance?: RecordProvenance;
}
/**
 * Do two field sets say the same thing?
 *
 * Key order is not meaning, so it is normalised before comparing - two records built by different code
 * paths can carry the same facts in a different order. Values are compared as JSON because that is
 * exactly what travels on the wire and what gets persisted: if the serialised form is identical, no
 * peer and no table could tell the two apart.
 */
declare function sameStateFields(a: Record<string, unknown> | undefined, b: Record<string, unknown> | undefined): boolean;
/** Version vector: per-device highest lamport seen. */
type VersionVector = Record<string, number>;
/** Version vectors scoped by logical entity, so filtered categories do not create gaps. */
type EntityVersionVector = Record<string, VersionVector>;
interface StateSummaryCoordinate {
    readonly count: number;
    readonly digest: string;
    readonly buckets?: Record<string, {
        count: number;
        digest: string;
    }>;
}
type EntityStateSummary = Record<string, Record<string, StateSummaryCoordinate>>;
/** Stable placement only; each bucket's contents still use a cryptographic digest. */
declare function stateSummaryBucket(entityId: string): string;
/**
 * How the op-log writes materialized state into the host's real store.
 *
 * The final argument is the exact winning operation. An asynchronous external owner must retain
 * its op id with the durable result and present that id when it checkpoints completion.
 */
interface Materializer {
    put(entity: string, entityId: string, fields: Record<string, unknown>, provenance: RecordProvenance | undefined, winner: Op): void | boolean;
    remove(entity: string, entityId: string, provenance: RecordProvenance | undefined, winner: Op): void | boolean;
}
interface OpLogOptions {
    deviceId: string;
    /** Current display name. Snapshotted only when a logical record is first created. */
    deviceName?: string;
    /** Live name owner for hosts that support renaming without rebuilding the op-log. */
    getDeviceName?: () => string;
    materializer: Materializer;
    /** Persist an op; a returned Op can supply stored fields. Other return values are ignored. */
    persist?: (op: Op) => unknown;
    /** Generate a uuid (host injects: crypto.randomUUID on Node, a polyfill on RN). */
    uuid: () => string;
    /** Wall clock ms. Injected so the core stays free of Date.now (testable). */
    now: () => number;
    /** Ops already on disk, to rehydrate the log at startup. */
    persisted?: Op[];
    /** Durable receive position, including positions recovered from a legacy compacted store. */
    persistedEntityVersionVector?: EntityVersionVector;
    /**
     * Forget explicitly retired external control ops (e.g. DELETE FROM sync_ops WHERE op_id IN …).
     *
     * General operation history is never passed here. The external-control owner uses this only when
     * a remote control has no durable local materialization and its sender owns retry state.
     */
    forget?: (opIds: readonly string[]) => void;
    /** Host-local proof that this exact winning op already reached the materialized owner. */
    hasAppliedWinner?: (op: Op) => boolean;
    /** Persist host-local proof only after materialization succeeds. */
    markAppliedWinner?: (op: Op) => void;
    /**
     * A remote record the materializer could not write (a shape this build does not store). The op
     * stays in the log, not marked applied, so a later replay or a newer build still applies it; the
     * host reports it. Without this the throw escaped ingest and stopped every record after it.
     */
    onMaterializeError?: (op: Op, error: unknown) => void;
    /**
     * Entities whose deletes are absorbing. Defaults to REMOVE_WINS_ENTITIES.
     *
     * A default rather than a host setting on purpose: two hosts that answered this differently would
     * materialize different tables from the same log, which is the one thing this file exists to stop.
     */
    removeWinsEntities?: readonly string[];
}
/**
 * Records whose DELETE is absorbing: once removed, the record never comes back.
 *
 * Plain last-writer-wins is wrong for a chat message, because the two ops are routinely CONCURRENT.
 * A reply generated on one phone is a live preview on the other until its put op lands; pressing
 * resend in that window writes a tombstone on a device whose clock has not yet seen that put. The
 * put then ties on lamport (or leads it) and wins, so the reply the user just replaced reappears
 * beside its replacement. A message is never legitimately re-created under the same id, so a delete
 * here means "gone", not "gone as of my clock".
 *
 * Everything else keeps plain LWW: re-sharing a file or re-adding a document under a stable id is a
 * real thing a user does, and a permanent tombstone would make the second attempt do nothing.
 */
declare const REMOVE_WINS_ENTITIES: readonly string[];
declare class OpLog {
    private readonly opts;
    private ops;
    private readonly winnerByRecord;
    private clock;
    private readonly removeWins;
    private readonly seenByEntity;
    constructor(opts: OpLogOptions);
    /** Per-device highest lamport — what we tell a peer we already have. */
    versionVector(): VersionVector;
    /** Per-entity version vectors used when hosts filter categories for privacy. */
    entityVersionVector(): EntityVersionVector;
    /** Ops the peer (described by their version vector) hasn't seen yet. */
    opsSince(peerVV: VersionVector): Op[];
    /** Ops missing from entity-scoped watermarks. */
    opsSinceEntities(peerVV: EntityVersionVector): Op[];
    /** Whether this exact operation is already in the durable log. */
    has(opId: string): boolean;
    /** Whether this logical record has any persisted history, including a tombstone. */
    hasHistory(entity: string, entityId: string): boolean;
    /**
     * Every logical record this log holds for one entity.
     *
     * The durable answer to "which files does this device know about", which nothing in memory can give
     * after a restart. Exposed as ids only: the caller asks for the ones it cares about, so a sweep over
     * every record's fields is never the price of finding the two that are still waiting.
     */
    entityIds(entity: string): string[];
    /**
     * Does op A beat op B for their record?
     *
     * THE single answer, shared by winner selection and compaction. Compaction keeps exactly the
     * winner, so asking this question two different ways would let it drop a tombstone and keep the
     * put underneath it - resurrecting, on disk, the record the user deleted.
     */
    private beats;
    /** Current winning op for one logical record, used for exact destination-gated replay. */
    winningOp(entity: string, entityId: string): Op | undefined;
    /** The device that wrote one record's current winner, without reading its payload from disk. */
    winningOpDevice(entity: string, entityId: string): string | undefined;
    /** Current winners for selected entities, including tombstones. */
    winningOps(entities: ReadonlySet<string>): Op[];
    /** Opaque winner identities for pull-based catch-up, without copying record fields. */
    winningOpIdentities(include?: (op: Op) => boolean): Array<{
        entity: string;
        entityId: string;
        opId: string;
    }>;
    /** Mobile builds a large inventory without monopolizing its UI JavaScript thread. */
    winningOpIdentitiesYielding(include: (op: Op) => boolean, yieldToHost: () => Promise<void>): Promise<Array<{
        entity: string;
        entityId: string;
        opId: string;
    }>>;
    /** A compact inventory that can reveal a missing record below a version watermark. */
    entityStateSummary(entities: ReadonlySet<string>, include?: (op: Op) => boolean): EntityStateSummary;
    /** Same cryptographic summary as above, computed in frame-sized pieces on Mobile. */
    entityStateSummaryYielding(entities: ReadonlySet<string>, include: (op: Op) => boolean, yieldToHost: () => Promise<void>): Promise<EntityStateSummary>;
    /**
     * Replay the current winner for every persisted logical record.
     *
     * Hosts call this after their materializer dependencies are ready. Version vectors deliberately
     * retain persisted ops across restart, so replay must also come from this owner; otherwise an
     * ephemeral materializer cannot recover and peers correctly decline to resend already-seen ops.
     */
    rematerializeAll(): number;
    /**
     * WHICH records a replay would touch, without touching them.
     *
     * Exposed so a host can drive the replay itself - in batches, yielding between them - instead of
     * being handed one synchronous loop. On device that loop blocked the JS thread for 11 seconds over
     * 1,752 records and the app was killed mid-way through it: no frames, no timers, and the allocator
     * never got a chance to catch up.
     *
     * This owner still decides WHAT is replayed and in what order; the host decides WHEN to yield.
     */
    rematerializationPlan(): Array<[string, string]>;
    /** Replay ONE record. The unit a host batches; see rematerializationPlan. */
    rematerializeRecord(entity: string, entityId: string): boolean;
    /**
     * Checkpoint a winner after an external owner proves that its durable state is present.
     *
     * External materializers can finish asynchronously, so dispatching their callback is not proof.
     * The owner must retain the applied op id with its durable result and present that exact id here.
     */
    checkpointMaterializedRecord(entity: string, entityId: string, appliedOpId: string): boolean;
    /**
     * Record a LOCAL change. Returns the op (caller broadcasts it to peers).
     *
     * A put that says exactly what is already recorded is NOT a change, and writing one anyway is how
     * this log grew to 23,000 entries for a few hundred records - one image had 32 ops of which 2 said
     * anything different. Callers are allowed to be eager: re-announcing every shared file after a
     * preference is saved is a reasonable thing for a caller to want, and it stops manufacturing history
     * here rather than each caller having to remember not to.
     *
     * The already-recorded op is returned, so a caller that broadcasts it still helps any peer that has
     * not seen it - version vectors decide that, and peers drop what they already hold by op id.
     */
    record(entity: string, entityId: string, kind: OpKind, fields?: Record<string, unknown>): Op;
    /** Merge REMOTE ops. Returns those newly accepted (unseen), for chaining. */
    ingest(incoming: Op[]): Op[];
    private noteSeen;
    /**
     * A host's persist may hand back the stored op (payload read from disk on use): keep that in place
     * of the in-memory one. Existing callbacks can return a row count or a driver result, and only the
     * same operation may replace it; persistence never changes its identity.
     */
    private keepStored;
    private noteWinner;
    /** Recompute the winning op for one record and push it to the materializer. */
    private rematerialize;
    /**
     * Resolve immutable creation provenance independently of the latest LWW mutation.
     *
     * All new ops copy the first provenance. For a legacy record, fall back to the device that
     * authored its earliest retained op so a later editor is never silently relabelled as creator.
     */
    private provenanceFor;
    /** Total ops held (diagnostics). */
    size(): number;
    /**
     * Forget remote records that this host has not materialized.
     *
     * Some external entities use the op-log only as a destination-gated control plane. Their sender
     * owns retry state; a receiver owns a durable record only after it has the related bytes. Keeping a
     * control with no local materialization makes the receiver invent a second queue during startup
     * replay. The host supplies the ids it can actually materialize, while this owner supplies record
     * provenance and removes the complete history without duplicating either rule in a platform.
     */
    forgetUnmaterializedRemoteRecords(entity: string, materializedEntityIds: ReadonlySet<string>): {
        records: number;
        ops: number;
    };
}

/**
 * The op-log's storage: ONE schema, ONE set of statements, for every platform.
 *
 * This exists because the two hosts had drifted into different answers for the same question. Desktop
 * persisted ops as SQLite rows with an index. Mobile kept the entire log in a single AsyncStorage
 * value and rewrote all of it - JSON.stringify of every op - on every append. On device that log had
 * grown to 1,752 ops, and rebuilding state from it blocked the JS thread for eleven seconds and got
 * the app killed by iOS.
 *
 * Neither host was wrong about SQLite; only one of them had got round to it. So the schema and the
 * queries move HERE, and a host supplies nothing but a driver. Two hosts cannot drift on something
 * neither of them owns.
 *
 * Deliberately NOT an ORM and not a query builder: ops are an append-only table with one index, and
 * the value of writing it once is that the SQL is identical everywhere.
 */
/**
 * The smallest surface a host's SQLite binding must expose.
 *
 * Satisfied by better-sqlite3 (desktop, via a thin wrapper) and op-sqlite (mobile) alike. Sync rather
 * than async because both bindings are synchronous, and pretending otherwise would put a promise
 * between the op-log and its durability for no reason.
 */
interface OpStoreDriver {
    /** Run one or more statements with no result — schema work. */
    exec(sql: string): void;
    /** Run a parameterised statement with no result. */
    run(sql: string, params?: readonly unknown[]): void;
    /** Run a parameterised query and return its rows. */
    all<TRow>(sql: string, params?: readonly unknown[]): TRow[];
}
/** Create the table and index if they are not there. Safe to call on every launch. */
declare function migrateOpStore(driver: OpStoreDriver): void;
/**
 * Every op, oldest first.
 *
 * Ordered by lamport so a host replaying them applies causally-earlier changes first. The op-log
 * merges by last-writer-wins and does not depend on arrival order, but a stable order makes a
 * device's own log readable when something has gone wrong.
 */
declare function loadOps(driver: OpStoreDriver, options?: {
    lazyFields?: boolean;
}): Op[];
/**
 * Load only the current whole-record winners while retaining exact history on disk.
 *
 * Long-lived installations can hold many superseded whole-record snapshots. Parsing all of their
 * `fields` into a mobile JavaScript heap can exhaust Hermes before the in-memory log is usable. The
 * durable watermarks still preserve the exact receive position, and the untouched rows remain
 * available on disk; the runtime only needs each record's current winner.
 */
declare function loadWinningOps(driver: OpStoreDriver, options?: {
    lazyFields?: boolean;
}): Op[];
/**
 * Persist one op.
 *
 * INSERT OR IGNORE because an op id is globally unique and immutable: re-persisting one is a no-op,
 * not a conflict. This is what makes ingest idempotent when a peer resends what we already hold.
 */
declare function persistOp(driver: OpStoreDriver, op: Op, options: {
    lazyFields: true;
}): Op;
declare function persistOp(driver: OpStoreDriver, op: Op, options?: {
    lazyFields?: false;
}): void;
declare function persistOp(driver: OpStoreDriver, op: Op, options: {
    lazyFields?: boolean;
}): Op | void;
/** Durable per-entity receive position. This value must never move backwards. */
declare function loadOpWatermarks(driver: OpStoreDriver): EntityVersionVector;
interface AppliedWinnerCheckpointStore {
    /** True only when this exact winning operation was already applied on this host. */
    has(op: Pick<Op, "entity" | "entityId" | "opId">): boolean;
    /** Record a successful materialization. A later winner replaces the checkpoint atomically. */
    mark(op: Pick<Op, "entity" | "entityId" | "opId">): void;
}
/**
 * Durable, host-local proof that a specific winning operation reached its materialized owner.
 *
 * A timestamp cannot provide this proof: clocks can tie, move backwards, or describe a losing op.
 * The op id is the replication identity, scoped by the record identity that it won for. The cache
 * avoids one SQLite read per record during startup; every write is persisted before the cache moves.
 */
declare function createAppliedWinnerCheckpointStore(driver: OpStoreDriver): AppliedWinnerCheckpointStore;
/** Drop ops the log has compacted away, in chunks SQLite will accept. */
declare function forgetOps(driver: OpStoreDriver, opIds: readonly string[]): void;
/** How many ops are stored. For diagnostics, and to decide whether a migration has work to do. */
declare function countOps(driver: OpStoreDriver): number;

/**
 * Move an op-log out of a single blob and into the ops table, once.
 *
 * Mobile kept the whole log as one AsyncStorage value. That store rewrote every op on every append
 * and had to be parsed in full at launch, which is how a 1,752-op log came to block the JS thread for
 * eleven seconds and get the app killed. This carries those ops across.
 *
 * The rules that matter, because this runs against the durability spine of sync and a mistake here
 * loses history that no peer will resend (version vectors say the device already has it):
 *
 *  - IDEMPOTENT. Ops insert with INSERT OR IGNORE and op ids are immutable, so running twice is a
 *    no-op. A device that dies mid-migration finishes on the next launch.
 *  - NON-DESTRUCTIVE. The blob is not touched. The caller decides when to drop it, and only after a
 *    launch has proven the table works - a migration that deletes its own source cannot be retried.
 *  - ADDITIVE. If the table already holds ops, the blob is merged rather than replacing anything. Two
 *    sources for one log is exactly the situation being ended, so nothing is thrown away on a guess.
 *
 * Pure of platform: it takes the ops the host has already read and a driver. That makes it testable
 * without a device, which for a data migration is the difference between checked and hoped-for.
 */
interface OpStoreMigrationResult {
    /** Ops found in the legacy blob. */
    found: number;
    /** Ops in the table before this ran. */
    existing: number;
    /** Ops in the table after this ran. */
    total: number;
    /** True when the blob had ops the table did not. */
    migrated: boolean;
}
declare function migrateOpsIntoSqlite(driver: OpStoreDriver, legacyOps: readonly Op[]): OpStoreMigrationResult;

/** One state message may carry at most this many ops, on both send and receive. */
declare const MAX_STATE_OPS_PER_MESSAGE = 10000;
/**
 * Space kept for the encrypted app message around the state payload.
 *
 * StateSync is carried as `sendApp(deviceId, "state", message)`. The protocol's 10 MiB limit applies
 * to that complete app message, not only to `message`. Four KiB is more than the app envelope needs
 * and leaves this contract safe if its small fixed metadata grows later.
 */
declare const STATE_APP_ENVELOPE_RESERVE_BYTES: number;
/** Maximum UTF-8 JSON size of one StateSync message before the app envelope is added. */
declare const MAX_STATE_MESSAGE_BYTES: number;
/** Exact UTF-8 JSON size of one ops message, before its bounded app envelope is added. */
declare function stateOpsMessageEncodedBytes(ops: readonly unknown[]): number;

type StateMsg = {
    t: "have";
    vv: VersionVector;
    entityVv?: EntityVersionVector;
    stateSummary?: EntityStateSummary;
    exactRepair?: boolean;
    pullCatchup?: boolean;
    deferInventory?: string[];
} | {
    t: "sync_request";
} | {
    t: "ops";
    ops: Op[];
    progress?: StateSyncProgress;
} | {
    t: "ops_ack";
    opIds: string[];
} | {
    t: "repair_inventory";
    records: RepairRecord[];
} | {
    t: "repair_request";
    records: RepairRecord[];
};
interface RepairRecord {
    entity: string;
    entityId: string;
    opId: string;
}
interface StateSyncProgress {
    completed: number;
    total: number;
}
interface StateSyncOptions {
    oplog: OpLog;
    /** Parent-before-child entity order for catch-up and inbound materialization. */
    entityOrder?: readonly string[];
    /** Send a state message to one peer (host wires → sendApp(id,'state',msg)). */
    send: (deviceId: string, msg: StateMsg) => void;
    /**
     * Observation of the protocol, in COUNTS only - never records, never fields.
     *
     * Without it, "the peer never sent the ops" and "the ops arrived and were all already known"
     * look identical from the outside, which is exactly the state a stuck mesh presents. Defined here
     * so every host reports the same numbers rather than inventing its own.
     */
    log?: (message: string) => void;
    /** Admit an inbound op before it can be persisted, forwarded, or materialized. */
    acceptInboundOp?: (op: Op, currentWinner?: Op, winner?: (entity: string, entityId: string) => Op | undefined) => boolean;
    /** Maximum operations in one catch-up message. The receive ceiling remains protocol-wide. */
    backfillBatchSize?: number;
    /** Optional host scheduler used to yield between catch-up messages. */
    scheduleBackfill?: (send: () => void) => void;
    /** Current item progress for a bounded peer catch-up. Live single-record updates omit it. */
    onCatchupProgress?: (progress: StateSyncProgress | undefined) => void;
    /** Keep large optional records as identities until the host opens their owning surface. */
    shouldRequestRecord?: (record: RepairRecord) => boolean;
    /** Record types whose identities are requested only when their owning surface opens. */
    deferInventoryEntities?: readonly string[];
    /** Match the host's outbound record policy before advertising identities or summaries. */
    canAdvertiseRecord?: (deviceId: string, op: Op) => boolean;
    /** Yield between digest chunks so Mobile can service navigation and taps during catch-up. */
    yieldToHost?: () => Promise<void>;
}
declare class StateSync {
    private readonly opts;
    private readonly entityRank;
    private readonly pendingBackfill;
    private readonly scheduledBackfill;
    private readonly deferredInventory;
    private readonly pullPeers;
    /**
     * Exact delivery state for destination-gated record sends.
     *
     * Aggregate vectors cannot represent an intentionally withheld record followed by a later record
     * from the same entity and origin. This session-local map therefore tracks only `sendRecord`
     * deliveries, by logical record, and only after the receiver acknowledges the exact op id.
     */
    private readonly explicitDeliveries;
    constructor(opts: StateSyncOptions);
    /** A peer connected: advertise our version vector so it can backfill us; we
     *  backfill it when its own `have` arrives. */
    onConnect(deviceId: string): void;
    private advertise;
    private advertiseYielding;
    /** Ask an already-connected peer to advertise its current entity watermarks again. */
    requestSync(deviceId: string): void;
    supportsPullCatchup(deviceId: string): boolean;
    /** Fetch identities previously advertised by a peer when their owning surface needs them. */
    requestDeferredRecords(deviceId: string, wants: (record: RepairRecord) => boolean): void;
    /**
     * Replay one winning logical record without consulting aggregate version-vector watermarks.
     *
     * Per-destination consent can intentionally withhold one record while later records advance the
     * same entity vector. Exact replay closes that hole once the record becomes eligible.
     */
    sendRecord(deviceId: string, entity: string, entityId: string): boolean;
    /** Inbound message on the 'state' channel from a paired peer. */
    onMessage(deviceId: string, data: unknown): void;
    private summaryRepairWinners;
    private advertisedRecords;
    private advertisedRecordsYielding;
    private advertisedSummary;
    private advertisedSummaryYielding;
    private sendPullInventoryYielding;
    private sendRepairInventory;
    private sendBackfill;
    private scheduleNextBackfill;
    private orderOps;
}

type MaybePromise$5<T> = T | Promise<T>;
interface ControlledFileDescriptor {
    syncId: string;
}
interface StagedControlledFile<TMetadata extends ControlledFileDescriptor, TStaged> {
    metadata: TMetadata;
    value: TStaged;
}
interface ControlledFileSyncAdapter<TControl extends ControlledFileDescriptor, TMetadata extends ControlledFileDescriptor, TStaged, TExisting> {
    getRecord(syncId: string): MaybePromise$5<TExisting | undefined>;
    updateRecord(existing: TExisting, control: TControl): MaybePromise$5<void>;
    deleteRecord(syncId: string): MaybePromise$5<void>;
    dependencyReady(control: TControl): MaybePromise$5<boolean>;
    readStaged(syncId: string): MaybePromise$5<StagedControlledFile<TMetadata, TStaged> | undefined>;
    deleteStaged(syncId: string): MaybePromise$5<void>;
    importRecord(input: {
        control: TControl;
        metadata: TMetadata;
        staged: TStaged;
    }): MaybePromise$5<void>;
    /**
     * The cheap lookup before an arriving record becomes anything: does this device already hold the
     * same CONTENT under another record id? The record id is exactly what identity churn re-mints, so
     * a lookup keyed only on it cannot see an echo of a file coming home. Optional - a host that
     * cannot answer cheaply behaves exactly as before.
     */
    findDuplicateContent?(control: TControl): MaybePromise$5<TExisting | undefined>;
}
/**
 * Told where a file got to, every time this owner decides.
 *
 * The reason this exists: the states below were computed correctly and then thrown away. `controls`
 * and `tombstones` are in-memory, and the result was returned to whoever happened to call - so a
 * control that had arrived while its bytes had not was known to this object and to nothing else.
 * Restart the app and the fact that a file was expected at all was gone, which is why a transfer
 * that never completed left no trace and no loader to show for it.
 *
 * A port, not a store: this owner still decides, and the host still persists. Optional, so an
 * existing caller keeps working untouched.
 */
interface ControlledFileSyncObserver<TControl extends ControlledFileDescriptor> {
    settled(syncId: string, result: ControlledFileSyncResult, control: TControl | undefined): void;
}
/**
 * Why this owner decided what it decided, named at the moment it happens.
 *
 * Every branch below that calls `deleteStaged` destroys bytes the receiver has already accepted,
 * verified against the sender's checksum, and written to disk. Not one of them said so. The
 * consequence was a class of bug that cannot be investigated: the transfer log reads
 * `settled … completed`, the staging directory is empty, the file is nowhere, and no line anywhere
 * connects the three. Two platforms lost the same generated image that way and both reported success.
 *
 * `reason` is the branch, and `detail` is whatever makes it actionable - which fields disagreed, what
 * the existing record pointed at. A trace that only says "discarded" would repeat the original fault.
 */
interface ControlledFileSyncTrace {
    syncId: string;
    result: ControlledFileSyncResult;
    reason: "tombstoned" | "metadata_mismatch"
    /** A record already existed, so the arriving bytes were dropped rather than imported. */
     | "record_already_present"
    /** This device already holds identical content under another record, so nothing was imported.
     *  The branch that stops an echoed file from becoming "name (1a2b3c4d).ext" forever. */
     | "duplicate_content" | "control_missing"
    /** A control IS recorded and could not be read, so the file waits on something already present. */
     | "unparsable_control" | "bytes_missing" | "dependency_missing" | "superseded_during_import"
    /** The host could not write the file. The bytes are still staged; the caller sees the throw. */
     | "import_failed"
    /** Imported although the description had moved on. The control wins; the bytes are kept. */
     | "imported_with_drift" | "imported";
    /** Named so the reason can be acted on. Never the file's contents. */
    detail?: Record<string, unknown>;
    /** Whether this decision deleted staged bytes. The line that matters when a file vanishes. */
    deletedStaged: boolean;
}
/**
 * Did this decision LOSE something the user had?
 *
 * One rule, here, because both hosts and both subsystems ask it and they must agree. Deleting staged
 * bytes is ordinary on the way to an import - that is how the staging area is cleared - so the
 * question is not "were bytes deleted" but "were bytes deleted INSTEAD of being kept". A host reads
 * this to decide whether the line it writes is a warning or a note; nothing else may decide it.
 */
declare function isDestructiveFileDecision(event: ControlledFileSyncTrace): boolean;
/**
 * What the host's durable log knows about controls, asked at the moment it is needed.
 *
 * One port rather than two loose callbacks, because both questions have the same single answer - the
 * log - and a host that wired only one of them would fix half of the same bug. `controls` below is a
 * CACHE: it is written ONLY by an op that APPLIES, so an op already in the host's log leaves the map
 * empty, and the peer cannot help - it re-announces the same op, the receiver discards it by opId as
 * already-seen, and the file waits on a control the device has had all along. Observed on Android:
 * the bytes and the control were both present and the image stayed a spinner until a restart.
 */
interface DurableControlLog {
    /**
     * The recorded control fields for one file, or undefined when the log holds none.
     *
     * Raw fields rather than a parsed control so `parseControl` stays the ONLY parser; a host that read
     * the log and parsed it too would be the second source this exists to remove.
     */
    fields(syncId: string): MaybePromise$5<Record<string, unknown> | undefined>;
    /**
     * Files this device is still WAITING for - announced, or held behind a dependency, and not settled.
     *
     * Without it a retry can only revisit what this process happened to apply, which is nothing at all
     * after a restart: the file whose owning message arrives later is then never picked up, because the
     * cache that `retryWhere` walks is empty. Kept deliberately narrow - the unsettled rows the host
     * already persists, not every record in the log - so a retry stays cheap enough to run on every
     * arriving message.
     */
    pendingSyncIds?(): MaybePromise$5<readonly string[]>;
}
/**
 * The durable log for ONE kind of record, as any host can answer it.
 *
 * `fields` is the recorded control; `entityIds` is which records the log holds for this kind. Plain
 * reads with no policy in them - the rule that turns them into "what am I still waiting for" lives in
 * `durableControlLog` below, once, so no host writes it again.
 */
interface EntityControlLog {
    fields(syncId: string): MaybePromise$5<Record<string, unknown> | undefined>;
    entityIds(): MaybePromise$5<readonly string[]>;
}
/**
 * Build the `DurableControlLog` a coordinator wants, from the log plus "what do I already hold".
 *
 * ONE implementation for every host and every kind. All four coordinators - shared files and
 * knowledge documents, on the phone and on the Mac - need the same two answers and differ in exactly
 * one way: where the record of what they imported lives (an in-memory store on one, a SQL index on
 * another). Written per host it drifted immediately: one filtered the log itself, another passed a
 * `pendingSyncIds` that its injected object never had, so its retry silently returned nothing at all
 * and only half the restart bug was fixed.
 *
 * Both inputs are read at CALL time, never captured: the log is injected after the coordinator is
 * built, and the held set changes on every import.
 *
 * Cost, stated plainly because this runs per arriving message: `entityIds()` walks the log for this
 * kind. That is the price of an answer that survives a restart - the alternative is a cache, which is
 * empty after one and is the reason this exists. The held-set read is skipped entirely when the log
 * holds nothing for the kind.
 */
declare function durableControlLog(entityLog: () => EntityControlLog | undefined, heldSyncIds: () => MaybePromise$5<Iterable<string>>): DurableControlLog;
interface ControlledFileSyncOptions<TControl extends ControlledFileDescriptor, TMetadata extends ControlledFileDescriptor, TStaged, TExisting> {
    adapter: ControlledFileSyncAdapter<TControl, TMetadata, TStaged, TExisting>;
    parseControl(syncId: string, fields: Record<string, unknown>): TControl | null;
    /**
     * The durable log, for the two questions this owner cannot answer from memory.
     *
     * Optional: a host that does not supply it behaves exactly as before.
     */
    durableControls?: DurableControlLog;
    metadataMatchesControl(metadata: TMetadata, control: TControl): boolean;
    /**
     * WHICH fields disagreed, when the caller can say. Only ever read to explain a discard.
     *
     * Separate from `metadataMatchesControl` so the verdict stays one line and the explanation cannot
     * change it: a describer that throws or returns nothing still discards exactly as before.
     */
    describeMismatch?(metadata: TMetadata, control: TControl): readonly string[];
    /**
     * Differences this owner is RIGHT to ignore, named so they are still visible.
     *
     * A file may be re-described after its bytes are already moving. That is not a fault and must not
     * stop the import - but it is worth a line, because the same shape once destroyed the file.
     */
    noteToleratedDifference?(metadata: TMetadata, control: TControl): readonly string[] | undefined;
    observer?: ControlledFileSyncObserver<TControl>;
    /** Where the reasons go. Absent means silent, which is how this behaved before. */
    trace?(event: ControlledFileSyncTrace): void;
}
/**
 * Where a receiving file IS, in the vocabulary every other transfer already uses.
 *
 * Pure, and here rather than in a host, because "control arrived, bytes have not" is the loading
 * state the user sees - and two hosts deciding that separately is how one platform shows a spinner
 * and the other shows nothing at all.
 *
 * `null` means there is no row to write: nothing is known about the file yet, or the caller handed
 * over something this owner does not govern.
 */
declare function controlledFileSyncStatus(result: ControlledFileSyncResult): FileTransferStatus | "remove" | null;
type ControlledFileSyncResult = "ignored" | "waiting_for_control" | "waiting_for_file" | "waiting_for_dependency" | "imported" | "updated" | "deleted" | "discarded";
/**
 * Platform-neutral ordering state machine for a StateSync control plus verified file bytes.
 *
 * Hosts retain filesystem staging, dependency lookups, durable import, and local deletion. This
 * owner serializes one stable id, handles either arrival order, and re-reads winning state after
 * every slow host operation so a tombstone or newer put cannot be overwritten by stale work.
 */
declare class ControlledFileSync<TControl extends ControlledFileDescriptor, TMetadata extends ControlledFileDescriptor, TStaged, TExisting> {
    private readonly options;
    private readonly controls;
    private readonly tombstones;
    private readonly queues;
    constructor(options: ControlledFileSyncOptions<TControl, TMetadata, TStaged, TExisting>);
    applyControlPut(syncId: string, fields: Record<string, unknown>): Promise<ControlledFileSyncResult>;
    applyControlDelete(syncId: string): Promise<ControlledFileSyncResult>;
    staged(metadata: TMetadata): Promise<ControlledFileSyncResult>;
    /**
     * Reconsider every file this device is still owed, not merely the ones this process has seen.
     *
     * The cache is not the candidate list. A control that was applied in an EARLIER process is durable
     * and invisible here, so filtering `controls` alone made this a no-op after a restart - and this is
     * the path a late-arriving owner (the message a picture belongs to, the project a document belongs
     * to) takes. The host names the files it is still waiting for; their controls are then read through
     * to the log, so the predicate judges what is recorded rather than what happens to be in memory.
     */
    retryWhere(predicate?: (control: TControl) => boolean): Promise<void>;
    /** The host's unsettled files, or none when it cannot say. Never allowed to fail a retry. */
    private pendingSyncIds;
    /**
     * The control for this file, from the durable log when this object has not seen one.
     *
     * `controls` is a CACHE, not the answer. It is only ever written by an op that applied, so anything
     * already in the host's log is invisible to it - and because peers decline to resend an op the
     * receiver already holds, nothing re-warms it either. Reading through to the host closes that: the
     * log is the one source, and a restart stops being the only way out.
     *
     * A tombstone still wins, and the durable read is never allowed to resurrect one.
     */
    private currentControl;
    private reconcile;
    private discard;
    /**
     * Name the decision, then return it unchanged.
     *
     * Returning the result keeps every call site a single `return`, so a branch cannot be traced and
     * then accidentally answer something else - which is how the two descriptions of one file drifted
     * in the first place.
     */
    private traced;
    /** Differences that were ignored on purpose, when the caller names any. Never throws. */
    private toleratedDifference;
    /** The mismatched field names, when the caller supplied a describer. Never throws. */
    private mismatchedFields;
    /**
     * Every decision this owner makes leaves through here, so the observer cannot miss one.
     *
     * Reporting at each call site instead would mean four places to remember, and the one that got
     * forgotten would be a file that silently never appeared - the failure this whole change exists
     * to stop. An observer that throws is not allowed to break the transfer it is describing.
     */
    private enqueue;
}

type MaybePromise$4<T> = T | Promise<T>;
type StagedKnowledgeDocument<TStaged> = StagedControlledFile<KnowledgeDocumentTransferMetadata, TStaged>;
interface KnowledgeDocumentSyncAdapter<TStaged> {
    getDocument(syncId: string): MaybePromise$4<{
        enabled: boolean;
    } | undefined>;
    setDocumentEnabled(syncId: string, enabled: boolean): MaybePromise$4<void>;
    deleteDocument(syncId: string): MaybePromise$4<void>;
    projectExists(projectId: string): MaybePromise$4<boolean>;
    readStaged(syncId: string): MaybePromise$4<StagedKnowledgeDocument<TStaged> | undefined>;
    deleteStaged(syncId: string): MaybePromise$4<void>;
    importDocument(input: {
        control: KnowledgeDocumentControl;
        metadata: KnowledgeDocumentTransferMetadata;
        staged: TStaged;
    }): MaybePromise$4<void>;
}
type KnowledgeDocumentSyncResult = Exclude<ControlledFileSyncResult, "waiting_for_dependency"> | "waiting_for_project";
/**
 * Knowledge-document compatibility owner over the generic controlled-file ordering state machine.
 *
 * Hosts still inject only their filesystem, project lookup, and RAG owner. The shared generic
 * owner now also serves ambient files, so tombstone and either-order behavior cannot drift.
 */
declare class KnowledgeDocumentSync<TStaged> {
    private readonly controlled;
    constructor(adapter: KnowledgeDocumentSyncAdapter<TStaged>, 
    /**
     * Where each decision is recorded, so a document this device is expecting outlives the process.
     *
     * The same port shared files use, for the same reason: `projects` is a kind on the one queue,
     * even though Activity does not list it. Durability is not a display concern.
     */
    observer?: ControlledFileSyncObserver<KnowledgeDocumentControl>, 
    /**
     * Where the REASON goes, when a host wants it in its log.
     *
     * A document that is discarded leaves no row to show, which makes it exactly the case that needed
     * explaining: the bytes were verified, then deleted, and nothing said so.
     */
    trace?: (event: ControlledFileSyncTrace) => void, 
    /**
     * The host's durable `knowledge_document` log: the recorded control for one document, and which
     * documents this device is still waiting for.
     *
     * The same port shared files use, for the same reason: without it `controls` below is the ONLY
     * record that a document is expected, it is written only by an op that APPLIES, and an op already
     * in the log therefore leaves it empty. That gap is why startup had to replay the entire log -
     * 1,752 records and 13.5 seconds on device - to refill two in-memory maps.
     */
    durableControls?: DurableControlLog);
    applyControlPut(syncId: string, fields: Record<string, unknown>): Promise<KnowledgeDocumentSyncResult>;
    applyControlDelete(syncId: string): Promise<KnowledgeDocumentSyncResult>;
    staged(metadata: KnowledgeDocumentTransferMetadata): Promise<KnowledgeDocumentSyncResult>;
    projectAvailable(projectId: string): Promise<void>;
}

type MaybePromise$3<T> = T | Promise<T>;
type StagedNoteFile<TStaged> = StagedControlledFile<NoteFileTransferMetadata, TStaged>;
/** What this device has at a path, as the host reads it at decision time. */
interface LocalNoteFile {
    /** sha256 hex of the file on disk now. */
    contentHash: string;
    modifiedAt: string;
    /**
     * When the file still holds exactly the bytes sync last wrote from a paired device, and this device
     * has not changed it since: that revision's `modifiedAt`. Absent after a local edit, or when unknown.
     * Such a file has nothing of its own to keep, so a revision that skipped a step is no conflict.
     */
    settledAt?: string;
}
/**
 * What to do with an arriving revision. Pure; both devices reach the same answer, so a conflict
 * settles to the same files everywhere.
 */
type NoteRevisionPlan = 
/** This device already has that content there (or a later one): nothing to write. */
{
    action: "none";
    reason: "same_content" | "superseded" | "already_absent";
}
/** The local file is the revision's base, or there is none: write the revision at its path. */
 | {
    action: "write";
    path: string;
}
/** The local file is the base of a tombstone: delete it (to the trash, with a history version). */
 | {
    action: "delete";
    path: string;
}
/** A tombstone for content this device has since changed: the edit wins and the file stays. */
 | {
    action: "keep_local";
    reason: "edited_since_delete";
}
/**
 * Both sides changed the file. Keep both, never overwrite silently: the winner stays at `path`,
 * the loser goes to `conflictCopy`. `incomingWins` says which is which. The local text also goes to
 * history before anything is written.
 */
 | {
    action: "conflict";
    path: string;
    conflictCopy: string;
    incomingWins: boolean;
};
/**
 * `Note.md` → `Note (conflict 2026-10-30 2315).md`, numbered if taken. The same format as
 * `@offgrid/notes` `conflictCopyPath`; written here in UTC so both devices name the copy the same.
 */
declare function noteConflictCopyPath(path: string, modifiedAt: string, exists?: (path: string) => boolean): string;
/**
 * Decide one revision against what this device has. `seenHashes` holds every content hash this
 * device has had at the path (its history): a revision whose content is in it is old news.
 */
declare function planNoteRevision(input: {
    revision: NoteFileControl;
    local: LocalNoteFile | null;
    seenHashes: ReadonlySet<string>;
    exists?: (path: string) => boolean;
}): NoteRevisionPlan;
/**
 * A desktop tells each paired phone which vault its library is, on connect and whenever it changes.
 * The desktop is the vault authority; a phone follows it so both sides apply each other's revisions.
 */
declare const NOTE_VAULT_CHANNEL = "note-vault-v1";
interface NoteVaultNotice {
    v: 1;
    vaultId: string;
}
declare function createNoteVaultNotice(vaultId: string): NoteVaultNotice;
/** The announced vault id (lower case), or null for anything that is not a notice. */
declare function parseNoteVaultNotice(data: unknown): string | null;
/** The phone's vault: its id, whether a paired device holds it, and which desktop it follows. */
interface NoteVaultFollowState {
    vaultId: string;
    joined: boolean;
    /** The desktop whose vault this is. Absent before any desktop announced one. */
    authority?: string;
}
/**
 * What a phone does with a desktop's vault notice. Pure.
 * - `ignore`: not from a desktop, or from a second desktop while the phone's own desktop is paired
 *   (two desktops never make the phone flip between their vaults).
 * - `confirm`: already this vault; record the desktop as its authority.
 * - `adopt`: switch to the announced vault and offer every note again under it.
 */
declare function planNoteVaultFollow(state: NoteVaultFollowState, notice: {
    vaultId: string;
    deviceId: string;
    fromDesktop: boolean;
    /** Whether `state.authority` is still a paired device. */
    authorityPaired: boolean;
}): "ignore" | "confirm" | "adopt";
/**
 * What a desktop does with another desktop's vault id. Pure; the desktop's half of the rule
 * whose phone half is `planNoteVaultFollow`.
 * - `adopt`: this library holds no notes yet (a fresh install), so it joins the peer's vault.
 * - `ignore`: not from a desktop, already this vault, or this library holds notes. Two libraries
 *   that both hold notes never merge on their own: they may be different vaults (work and
 *   personal), so their revisions wait for that vault instead.
 * `libraryEmpty` is asked only when it decides, since it reads the disk.
 */
declare function planDesktopVaultJoin(state: {
    vaultId: string;
    libraryEmpty: () => boolean;
}, notice: {
    vaultId: string;
    fromDesktop: boolean;
}): "ignore" | "adopt";
interface NoteFileSyncAdapter<TStaged> {
    /** This device's file at a vault path, or null when absent. */
    readLocal(vaultId: string, path: string): MaybePromise$3<LocalNoteFile | null>;
    /** Content hashes this device has had at the path (from notes history). */
    seenHashes(vaultId: string, path: string): MaybePromise$3<ReadonlySet<string>>;
    /** Whether a vault path exists, for numbering conflict copies. */
    exists(vaultId: string, path: string): MaybePromise$3<boolean>;
    /** Whether this device holds the vault (a revision for an unknown vault waits). */
    vaultExists(vaultId: string): MaybePromise$3<boolean>;
    /** A revision already applied here (or settled as none), so a replay does nothing. */
    getRevision(syncId: string): MaybePromise$3<{
        applied: boolean;
    } | undefined>;
    /** Forget a revision record. Never deletes a vault file: only a tombstone revision does that. */
    forgetRevision(syncId: string): MaybePromise$3<void>;
    readStaged(syncId: string): MaybePromise$3<StagedNoteFile<TStaged> | undefined>;
    deleteStaged(syncId: string): MaybePromise$3<void>;
    /**
     * Carry out a plan. For `write`, `delete` and `conflict` the host first keeps the current local
     * text in notes history (`outside` / `trashed` / `conflict`), then writes. For `conflict` it writes
     * the winner at `path` and the loser at `conflictCopy`: the staged bytes are the incoming side.
     * Records the revision as applied.
     */
    apply(input: {
        plan: NoteRevisionPlan;
        revision: NoteFileControl;
        staged: TStaged | null;
    }): MaybePromise$3<void>;
}
type NoteFileSyncResult = Exclude<ControlledFileSyncResult, "waiting_for_dependency"> | "waiting_for_vault";
/**
 * Notes vault sync over the generic controlled-file owner. Revisions with bytes take the generic
 * path (either arrival order, verified bytes, record tombstones); a deletion is a revision without
 * bytes and is decided directly. Every decision for one vault path is serialized, so a delete and
 * an edit of the same file can't interleave.
 */
declare class NoteFileSync<TStaged> {
    private readonly adapter;
    private readonly controlled;
    private readonly paths;
    /** Tombstones that arrived before their vault. The durable log replays them after a restart. */
    private readonly waitingTombstones;
    private readonly onPlan?;
    constructor(adapter: NoteFileSyncAdapter<TStaged>, options?: {
        observer?: ControlledFileSyncObserver<NoteFileControl>;
        trace?: (event: ControlledFileSyncTrace) => void;
        durableControls?: DurableControlLog;
        /** Every plan carried out, for the host's log. A conflict is the line worth showing. */
        onPlan?: (plan: NoteRevisionPlan, revision: NoteFileControl) => void;
    });
    private decide;
    applyControlPut(syncId: string, fields: Record<string, unknown>): Promise<NoteFileSyncResult>;
    /** The revision RECORD is gone. The file stays: deleting a file takes a tombstone revision. */
    applyControlDelete(syncId: string): Promise<NoteFileSyncResult>;
    staged(metadata: NoteFileTransferMetadata): Promise<NoteFileSyncResult>;
    /** A vault arrived on this device: revisions waiting for it can apply now. */
    vaultAvailable(vaultId: string): Promise<void>;
}

declare const WRITING_LEARNED_ENTITY = "writing_learned";
type WritingLearned = 
/** Added to the dictionary, or "Wrong" on a spelling flag. */
{
    kind: "term";
    term: string;
}
/** "Wrong" on a rule: stop flagging this kind of thing. */
 | {
    kind: "rule-muted";
    ruleId: string;
};
interface WritingLearnedFields extends Record<string, unknown> {
    kind: WritingLearned["kind"];
    value: string;
    learned_at: number;
}
/** The record id: the same item on every device ("term:wednesday", "rule:passive-voice"). */
declare function writingLearnedEntityId(item: WritingLearned): string;
declare function createWritingLearnedFields(item: WritingLearned, learnedAt: number): WritingLearnedFields;
/** Admit a learned record on receive; null means drop it. */
declare function parseWritingLearned(entityId: string, fields: Record<string, unknown>): WritingLearned | null;
declare const WRITING_PREFERENCE_ENTITY = "writing_preference";
/** The @offgrid/writing actions behind Improve, Clearer, Shorter, Persuasive and Structure. */
declare const WRITING_SYNCED_REWRITE_MODES: readonly ["improve", "simplify", "shorten", "persuasive", "structure"];
type WritingSyncedRewriteMode = (typeof WRITING_SYNCED_REWRITE_MODES)[number];
interface WritingPreferenceValues {
    enabled: boolean;
    defaultRewriteMode: WritingSyncedRewriteMode;
    /** "Show changes" (WritingSettings.showDiff). */
    showChanges: boolean;
}
/**
 * The only preferences that leave the device. Per-device switches ("Other apps", "Browser", the
 * hotkey, pause, trigger) depend on the device and never sync.
 */
declare const WRITING_SYNCED_PREFERENCES: readonly ["enabled", "defaultRewriteMode", "showChanges"];
type WritingSyncedPreference = (typeof WRITING_SYNCED_PREFERENCES)[number];
type WritingPreference = {
    [K in WritingSyncedPreference]: {
        key: K;
        value: WritingPreferenceValues[K];
    };
}[WritingSyncedPreference];
/** The record id is the key. */
declare function createWritingPreferenceFields(preference: WritingPreference): Record<string, unknown>;
/** Admit a preference record on receive. An unknown or per-device key, or a bad value, is null. */
declare function parseWritingPreference(entityId: string, fields: Record<string, unknown>): WritingPreference | null;
declare const WRITING_STYLE_GUIDE_ENTITY = "writing_style_guide";
declare const WRITING_STYLE_GUIDE_MIME = "application/vnd.offgrid.writing-style-guide";
/** The style-guides folder, as one vault with the same id on every device. */
declare const WRITING_STYLE_GUIDE_VAULT_ID = "5c1b2e4a-7d3f-4e8a-9b61-0f2d8c7a3e15";
/** A style guide is a top-level Markdown file ("brand_voice.md"); nothing else syncs. */
declare function isWritingStyleGuidePath(path: unknown): path is string;
declare function createWritingStyleGuideStateFields(revision: NoteFileDescriptor): NoteFileStateFields;
declare function createWritingStyleGuideTransferMetadata(revision: NoteFileDescriptor): NoteFileTransferMetadata;
declare function parseWritingStyleGuideTransferMetadata(request: FileRequestMessage): NoteFileTransferMetadata;
/**
 * The style-guide owner: the Notes revision owner over the style-guides folder. Only the fixed
 * vault exists here, and a revision whose path is not a top-level `.md` settles as nothing to do,
 * so a malformed or foreign revision never writes a file.
 */
declare function createWritingStyleGuideSync<TStaged>(adapter: NoteFileSyncAdapter<TStaged>, options?: ConstructorParameters<typeof NoteFileSync<TStaged>>[1]): NoteFileSync<TStaged>;

declare const VAULT_CHANNEL = "vault";
/** The Devices row (and receive category) that governs vault items. */
declare const VAULT_SYNC_CATEGORY_ID = "vault";
/** Largest single string (a secure note body is the largest legitimate value). */
declare const VAULT_SYNC_MAX_STRING = 1000000;
/** Largest list (urls; records per message; stamps per manifest). */
declare const VAULT_SYNC_MAX_LIST = 100000;
/** Target size of one items message. One item larger than this travels alone. */
declare const VAULT_SYNC_BATCH_BYTES: number;
/** A clock this far ahead is wrong, and its edits would win every conflict forever. */
declare const VAULT_SYNC_MAX_FUTURE_SKEW_MS: number;
/** The item kinds that travel. Desktop SSH keys and stored files stay on the device that has them. */
declare const VAULT_SYNC_ITEM_KINDS: readonly ["login", "note", "card", "identity", "authenticator"];
type VaultSyncItemKind = (typeof VAULT_SYNC_ITEM_KINDS)[number];
interface VaultSyncItemBase {
    title: string;
    /** Folder path, e.g. "Work/Email". Absent = no folder. */
    folder?: string;
    favorite?: boolean;
}
interface VaultSyncLogin extends VaultSyncItemBase {
    kind: "login";
    urls: string[];
    username: string;
    password: string;
    /** Base32 TOTP secret or otpauth:// URI. */
    totpSecret?: string;
    notes?: string;
}
interface VaultSyncNote extends VaultSyncItemBase {
    kind: "note";
    body: string;
}
interface VaultSyncCard extends VaultSyncItemBase {
    kind: "card";
    cardholder: string;
    /** Digits only (may be empty or only the last four, as desktop allows). */
    number: string;
    expMonth: number;
    expYear: number;
    cvv: string;
    brand?: string;
}
declare const VAULT_SYNC_IDENTITY_FIELDS: readonly ["fullName", "email", "phone", "address1", "address2", "city", "region", "postalCode", "country"];
interface VaultSyncIdentity extends VaultSyncItemBase {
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
interface VaultSyncAuthenticator extends VaultSyncItemBase {
    kind: "authenticator";
    issuer: string;
    account: string;
    totpSecret: string;
    urls: string[];
}
/** The same item shape the browser extension and the desktop bridge already speak. */
type VaultSyncItem = VaultSyncLogin | VaultSyncNote | VaultSyncCard | VaultSyncIdentity | VaultSyncAuthenticator;
/**
 * Admit an item. Rebuilt field by field, so nothing unvalidated (and no unknown field) is ever kept;
 * null for an unknown kind or any malformed field.
 */
declare function parseVaultSyncItem(value: unknown): VaultSyncItem | null;
/** One spelling per item (sorted keys), for equality and the tie-break. */
declare function canonicalVaultSyncItem(item: VaultSyncItem): string;
/**
 * An item id is a KDBX uuid as KeePass spells it: 16 bytes, base64. Desktop entries already have one,
 * so the same item has the same id on every device and the desktop keeps its own ids.
 */
declare function isVaultSyncId(value: unknown): value is string;
declare function newVaultSyncId(): string;
/**
 * Item times travel in whole seconds: KDBX stores whole seconds, so a millisecond time would read
 * back older than it was sent and the same edit would look new on every exchange.
 */
declare function vaultSyncTime(ms: number): number;
type VaultSyncRecord = {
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
 | {
    id: string;
    modifiedAt: number;
    deleted: true;
    deviceOnly?: true;
};
/** What this device knows about one item: no secret, only which version it holds. */
interface VaultSyncStamp {
    id: string;
    modifiedAt: number;
    deleted: boolean;
    /** Kept on this device only: left out of every manifest, and never taken from a peer. */
    deviceOnly?: true;
}
declare const vaultSyncStamp: (record: VaultSyncRecord) => VaultSyncStamp;
/** True when the item (or its deletion) stays on this device and takes no part in sync. */
declare const isVaultSyncDeviceOnly: (value: {
    deviceOnly?: unknown;
}) => boolean;
/** What a peer may know about: every stamp except the device-only ones. */
declare const vaultSyncSharedStamps: (stamps: readonly VaultSyncStamp[]) => VaultSyncStamp[];
/**
 * Admit one record from a peer. `now` bounds how far ahead a sender's clock may be. A peer cannot
 * mark anything device-only here: the mark is dropped.
 */
declare function parseVaultSyncRecord(value: unknown, now?: number): VaultSyncRecord | null;
/**
 * Which of two versions of the same item wins, from the stamps alone: later wins; at the same second a
 * deletion wins. 0 means the stamps cannot tell them apart.
 */
declare function compareVaultSyncStamps(a: VaultSyncStamp, b: VaultSyncStamp): number;
/**
 * The whole rule. Positive when `a` wins. Two live versions saved in the same second compare by
 * content, so every device picks the same one and they converge; 0 means they are the same item.
 */
declare function compareVaultSyncRecords(a: VaultSyncRecord, b: VaultSyncRecord): number;
/** The ids a peer needs from us: everything it lacks, or holds in an older version. Never a device-only item. */
declare function vaultSyncIdsToSend(local: readonly VaultSyncStamp[], remote: readonly VaultSyncStamp[]): string[];
/**
 * Which received records to write: per id, the best received version, and only where it beats what
 * this device holds. A record equal to the local one changes nothing and is not written. A device-only
 * item here is never replaced, whatever the peer sends.
 */
declare function vaultSyncWinners(local: ReadonlyMap<string, VaultSyncRecord>, incoming: readonly VaultSyncRecord[]): VaultSyncRecord[];
/** Fold a peer's records into a record list (the phone's whole vault is such a list). */
declare function mergeVaultSyncRecords(current: readonly VaultSyncRecord[], incoming: readonly VaultSyncRecord[]): VaultSyncRecord[];
/**
 * Write edits made on this device into a record list. A local edit always lands (device-only marks
 * included); the merge rule is only for what peers send.
 */
declare function putVaultSyncRecords(current: readonly VaultSyncRecord[], changes: readonly VaultSyncRecord[]): VaultSyncRecord[];
/**
 * Mark an item "This device only", or make it ordinary again. The changes to write, in order.
 *
 * Turning it on with `removeElsewhere` also deletes the copies paired devices already hold: the item
 * keeps living here under a fresh id, and its old id becomes a tombstone that syncs as any deletion.
 * Without it, the other devices keep their copy, and nothing they do to it reaches this one.
 * Turning it off is an edit, so this version syncs again and wins.
 */
declare function setVaultSyncDeviceOnly(record: Extract<VaultSyncRecord, {
    deleted: false;
}>, deviceOnly: boolean, options?: {
    removeElsewhere?: boolean;
    now?: number;
    newId?: string;
}): VaultSyncRecord[];
interface VaultSyncManifestMessage {
    t: "manifest";
    v: 1;
    /** Ask the receiver for its own manifest, so items newer there come back too. */
    ask: boolean;
    /** [id, modifiedAt, 1 when deleted else 0] */
    stamps: Array<[string, number, 0 | 1]>;
}
interface VaultSyncItemsMessage {
    t: "items";
    v: 1;
    records: VaultSyncRecord[];
}
type VaultSyncMessage = VaultSyncManifestMessage | VaultSyncItemsMessage;
/** A manifest never lists a device-only item. */
declare function createVaultSyncManifest(stamps: readonly VaultSyncStamp[], ask: boolean): VaultSyncManifestMessage;
/** Records split into messages of about `budget` bytes each, in order. Device-only items are left out. */
declare function createVaultSyncItemsMessages(records: readonly VaultSyncRecord[], budget?: number): VaultSyncItemsMessage[];
/**
 * Admit a message from a peer. A malformed manifest is dropped whole; a malformed record is dropped
 * on its own, so one bad item does not hold back the rest.
 */
declare function parseVaultSyncMessage(value: unknown, now?: number): VaultSyncMessage | null;
declare const vaultSyncManifestStamps: (message: VaultSyncManifestMessage) => VaultSyncStamp[];
/** One device's vault, as the exchange sees it. Every call happens only while `active()` is true. */
interface VaultSyncStore {
    /** The Vault switch is on AND the vault is open on this device. */
    active(): boolean;
    stamps(): Promise<VaultSyncStamp[]>;
    /** The records this device holds for these ids (unknown ids are left out). */
    records(ids: readonly string[]): Promise<VaultSyncRecord[]>;
    /** Write winners into the vault. Each already beats what the device holds. */
    apply(records: readonly VaultSyncRecord[]): Promise<void>;
}
interface VaultSyncPeers {
    connectedDeviceIds(): string[];
    /** The receive rule for this device and the vault category. */
    accepts(deviceId: string): boolean;
    send(deviceId: string, message: VaultSyncMessage): boolean;
}
interface VaultSyncOutcome {
    /** Items written into this vault. */
    applied: number;
    /** Items sent to the peer. */
    sent: number;
}
/**
 * The exchange both hosts run. One message at a time, so an apply never interleaves with the
 * manifest it answers.
 */
declare class VaultSyncCoordinator {
    private readonly store;
    private readonly peers;
    private readonly options;
    private chain;
    constructor(store: VaultSyncStore, peers: VaultSyncPeers, options?: {
        now?: () => number;
        batchBytes?: number;
    });
    /**
     * Tell peers what this vault holds and ask for theirs: on unlock, on connect, after a local edit,
     * and when the switch turns on. With no device id, every connected peer.
     */
    announce(deviceId?: string): Promise<number>;
    onMessage(deviceId: string, data: unknown): Promise<VaultSyncOutcome>;
    private answer;
    private take;
    private now;
    private serial;
}
declare const VAULT_SNAPSHOT_KEY_BYTES: number;
/**
 * A fresh key for a sealed vault, base64. The host keeps it in hardware-backed secure storage
 * (Keychain / Keystore) behind the device's biometrics or passcode, never beside the file.
 */
declare function createVaultSnapshotKey(): string;
/** The whole vault (items and tombstones) sealed with XSalsa20-Poly1305 under the key. */
declare function sealVaultSnapshot(records: readonly VaultSyncRecord[], keyB64: string): string;
/** Open a sealed vault. Throws when the key is wrong or the file was changed. */
declare function openVaultSnapshot(sealed: string, keyB64: string): VaultSyncRecord[];

type VaultTotpAlgorithm = "SHA-1" | "SHA-256" | "SHA-512";
interface VaultTotpParams {
    algorithm: VaultTotpAlgorithm;
    digits: 6 | 7 | 8;
    period: number;
}
interface VaultTotpCode {
    code: string;
    /** Epoch ms at which this code stops being valid. */
    expiresAt: number;
    period: number;
}
/** RFC 4648 base32; spaces, dashes and padding ignored. Null on any other character. */
declare function vaultBase32Decode(input: string): Uint8Array | null;
/** The current code for a stored secret (a bare base32 secret or an otpauth:// URI); null if neither. */
declare function vaultTotpCode(input: string, nowMs: number): VaultTotpCode | null;

type Text = string | null | undefined;
/** What an item offers to search, grouped by how much a match there counts. */
interface VaultSearchFields {
    /** The entry's name. */
    title?: Text;
    /** Website addresses or domains; "https://accounts.google.com/x" is found by "google". */
    sites?: readonly Text[];
    /** Who you are on it: username, email, account, cardholder, full name. */
    people?: readonly Text[];
    /** Everything else worth finding by: folder, issuer, notes, address. */
    other?: readonly Text[];
}
/** The words of a query: split on spaces, lower case, empty ones dropped. */
declare function vaultQueryWords(query: string): string[];
/**
 * How well an item matches a query: null when any word is missing from every field, otherwise a
 * score where higher is a closer match. An empty query matches everything with score 0.
 */
declare function scoreVaultSearch(fields: VaultSearchFields, query: string): number | null;
/**
 * The items a query shows, best match first. Items that score the same keep their order, so a
 * caller that sorted favourites first keeps them first among equals. An empty query returns every
 * item in its original order.
 */
declare function searchVault<T>(items: readonly T[], query: string, fieldsOf: (item: T) => VaultSearchFields): T[];
/** What a synced vault item offers to search. */
declare function vaultSyncItemSearchFields(item: VaultSyncItem): VaultSearchFields;

declare const AMBIENT_SHARE_MODES: readonly ["off", "ask", "auto"];
type AmbientShareMode = (typeof AMBIENT_SHARE_MODES)[number];
declare const AMBIENT_SHARE_OFFLINE_BEHAVIORS: readonly ["skip", "queue"];
type AmbientShareOfflineBehavior = (typeof AMBIENT_SHARE_OFFLINE_BEHAVIORS)[number];
declare const AMBIENT_DOCUMENT_KINDS: readonly ["pdf", "text", "word_processing", "spreadsheet", "presentation", "archive", "image", "audio", "video", "other"];
type AmbientDocumentKind = (typeof AMBIENT_DOCUMENT_KINDS)[number];
declare const AMBIENT_AUTO_DOCUMENT_KINDS: readonly ["pdf", "text", "word_processing", "spreadsheet", "presentation", "image", "audio", "video"];
declare const DEFAULT_AMBIENT_DOCUMENT_KINDS: readonly ["pdf", "text", "word_processing", "spreadsheet", "presentation", "image", "audio", "video"];
declare const AMBIENT_DOCUMENT_KIND_DEFINITIONS: readonly [{
    readonly id: "pdf";
    readonly label: "PDF";
}, {
    readonly id: "text";
    readonly label: "Text";
}, {
    readonly id: "word_processing";
    readonly label: "Documents";
}, {
    readonly id: "spreadsheet";
    readonly label: "Spreadsheets";
}, {
    readonly id: "presentation";
    readonly label: "Presentations";
}, {
    readonly id: "image";
    readonly label: "Images";
}, {
    readonly id: "audio";
    readonly label: "Audio";
}, {
    readonly id: "video";
    readonly label: "Video";
}];
declare const AMBIENT_SHARE_ANY_DESTINATION = "*";
interface AmbientShareRule {
    source: SharedFileKind;
    /** A paired device id, or `*` for the default applied to every device. */
    destinationId: string;
    mode: AmbientShareMode;
    /**
     * Optional content admission for downloads and message attachments.
     * An omitted or empty list admits every user-selectable type.
     */
    documentKinds?: AmbientDocumentKind[];
}
interface AmbientSharePolicy {
    rules: AmbientShareRule[];
    offlineBehavior: AmbientShareOfflineBehavior;
}
interface AmbientShareDestination {
    deviceId: string;
    connected: boolean;
}
type AmbientShareAction = "send" | "prompt" | "queue" | "skip";
interface AmbientShareDecision {
    destinationId: string;
    action: AmbientShareAction;
    reason: "source_disabled" | "document_kind_filtered" | "destination_offline" | "destination_offline_queued" | "ask_when_reachable" | "auto_share" | "explicit_share"
    /** It is where the file came from. Sending it back is the one destination that gains nothing. */
     | "destination_is_origin";
}
declare function resolveAmbientDocumentKinds(values: readonly AmbientDocumentKind[] | undefined): AmbientDocumentKind[];
declare function classifyAmbientDocument(file: Pick<SharedFileDescriptor, "name" | "mimeType">): AmbientDocumentKind;
/**
 * The default is QUEUE, and it lives here so both platforms share one answer. A device that is
 * offline is not a reason to drop a file: it arrives when the device comes back. Desktop defaulted
 * to skip while mobile defaulted to queue, so whether a capture survived depended on which device
 * happened to take it - which no user can predict or check.
 */
declare function isAmbientShareOfflineBehavior(value: unknown): value is AmbientShareOfflineBehavior;
/**
 * What a stored offline behaviour means, including when it means nothing.
 *
 * Three cases, and they are NOT the same:
 * - absent: this install never chose. Take the shared default (queue) - an offline device is not a
 *   reason to drop a capture, it arrives when the device comes back.
 * - readable: the user's choice, kept exactly.
 * - present but unreadable: something wrote a value this build cannot honour. Fall back to the
 *   CONSERVATIVE one rather than queueing everything for a device that is away for a week - we cannot
 *   tell whether the unreadable value was consent to hold files.
 *
 * Here rather than per host because that split already cost us twice: desktop once defaulted to skip
 * while mobile defaulted to queue, so whether a capture survived depended on which device took it;
 * and desktop's own normaliser then read anything-not-skip as queue, which quietly turned the
 * unreadable case into consent.
 */
declare function normalizeAmbientOfflineBehavior(value: unknown): AmbientShareOfflineBehavior;
declare function emptyAmbientSharePolicy(offlineBehavior?: AmbientShareOfflineBehavior): AmbientSharePolicy;
declare function resolveAmbientShareRule(policy: AmbientSharePolicy, source: SharedFileKind, destinationId: string): AmbientShareRule | undefined;
declare function setAmbientShareRule(policy: AmbientSharePolicy, rule: AmbientShareRule): AmbientSharePolicy;
declare function decideAmbientShares(file: SharedFileDescriptor, policy: AmbientSharePolicy, destinations: AmbientShareDestination[], 
/**
 * The device this file came from, when it came from one.
 *
 * Passing it back to its origin is the only destination that can gain nothing, and doing it has a
 * cost: the origin takes its own file as an arrival, restores it under a received name, and offers it
 * on again. A Mac's own generated image came back around carrying its syncId twice, because every hop
 * added one. Onward propagation to a THIRD device is still wanted - it is how a phone reaches another
 * phone the long way - so only the origin is excluded, not every device that already holds it.
 */
originDeviceId?: string): AmbientShareDecision[];
declare function decideExplicitShare(destination: AmbientShareDestination): AmbientShareDecision;
/**
 * Deliveries owed to a device the mesh no longer knows.
 *
 * The delivery ledger is durable and the roster is not: a peer that re-registers arrives as a NEW
 * identity and takes fresh deliveries there, while the departed identity's rows can never settle -
 * on device, a send that had ALREADY completed to the Mac's new identity sat behind a forever-Pending
 * row to its old one. A SAVED but offline device is still known, so store-and-forward is untouched:
 * this names only deliveries whose destination the roster cannot produce at all.
 *
 * ONE rule, per-platform storage: mobile filters its in-memory ledger through this; desktop's
 * `purgeUnpairedDeviceRows` is the same rule spoken in SQL (`device_id NOT IN (roster)`), kept
 * native because the set difference belongs in the query there.
 */
declare function orphanedDeliveries<Delivery>(input: {
    deliveries: readonly Delivery[];
    destinationOf: (delivery: Delivery) => string;
    /** Every device the mesh still knows - connected or not. */
    knownDeviceIds: Iterable<string>;
}): Delivery[];
/**
 * Sender-side twin of `duplicate_content`: the same logical file placement this device has ALREADY
 * delivered there.
 *
 * The choke every send passes, so the same file cannot be offered to the same device twice under a
 * fresh identity - seven records of one Ollama.dmg, of which the receiver refused six and the sender
 * paid to offer every one. One rule, because the two hosts had answered it from different evidence:
 * the Mac from its completed send history, the phone from an in-memory GRANT. A grant is not a
 * delivery - it is the intention to make one - so the phone suppressed files whose bytes had never
 * left, and re-offered files whose bytes had.
 *
 * The evidence is therefore named here and supplied by the host: what it has FINISHED sending, where
 * that content belonged, and to whom. No hash, no suppression: a file whose identity is unknown is
 * never assumed to be a duplicate.
 */
interface SharedFileContentPlacement {
    contentHash?: string | null;
    conversationId?: string | null;
    messageId?: string | null;
}
/**
 * Whether two records describe both the same bytes and the same logical attachment placement.
 *
 * Content identity alone is enough for files with no message owner. Once either record belongs to
 * a message, its conversation + message UUIDs are part of the identity: the same PDF attached to a
 * later message reuses content, but it is not the same attachment and must still travel/materialise.
 */
declare function sameSharedFileContentPlacement(left: SharedFileContentPlacement, right: SharedFileContentPlacement): boolean;
declare function contentAlreadyDelivered(input: {
    contentHash: string | null | undefined;
    conversationId?: string | null;
    messageId?: string | null;
    destinationId: string;
    /** Completed sends: the destination each one went to, and the content that went. */
    completedSends: Iterable<{
        destinationId: string;
        contentHash?: string | null;
        conversationId?: string | null;
        messageId?: string | null;
    }>;
}): boolean;

/** One catalogue for shared-file policy, projections, persistence migration, and enforcement. */
declare const SYNC_AMBIENT_SOURCE_DEFINITIONS: readonly [{
    readonly kind: "screenshot";
    readonly label: "Screenshots";
    readonly description: "New screenshots saved after you turn this on";
    readonly supportsDocumentFilter: false;
    readonly activity: "transfer";
    readonly library: "listed";
    readonly send: "configurable";
    readonly receive: "configurable";
}, {
    readonly kind: "download";
    readonly label: "Downloads";
    readonly description: "New completed downloads saved after you turn this on";
    readonly supportsDocumentFilter: true;
    readonly activity: "transfer";
    readonly library: "listed";
    readonly send: "configurable";
    readonly receive: "configurable";
}, {
    readonly kind: "generated_media";
    readonly label: "Generated media";
    readonly description: "Images and videos generated in Off Grid AI";
    readonly supportsDocumentFilter: false;
    readonly activity: "hidden";
    readonly library: "hidden";
    readonly send: "always";
    readonly receive: "always";
}, {
    readonly kind: "message_attachment";
    readonly label: "Message attachments";
    readonly description: "Files attached to synced chat messages";
    readonly supportsDocumentFilter: true;
    readonly activity: "hidden";
    readonly library: "hidden";
    readonly send: "always";
    readonly receive: "always";
}];
declare function syncSharedFileSendMode(kind: SharedFileKind): "always" | "configurable" | undefined;
/**
 * Whether the synced-files library lists this kind.
 *
 * Read from the catalogue, like every other rule about a kind, so no surface keeps its own list.
 * A kind the catalogue does not declare - the direct "file" send - is listed: the library exists
 * for exactly those.
 */
declare function sharedFileKindShowsInLibrary(kind: SharedFileKind): boolean;

/**
 * Whether a kind is something the user TRACKS moving, or silent plumbing.
 *
 * Everything rides the same durable queue - that is what gives every kind one set of rules for
 * durability, retry and receive gates. What differs is whether a row belongs in a list whose job is
 * "where are my files". A row per copied clipboard entry or per chat op would bury the transfers.
 *
 * Declared on each definition rather than listed in the projection, so one owner answers it and
 * moving a kind between the two is a one-word edit with no projection change.
 */
type SyncActivityVisibility = "transfer" | "hidden";
/** Shared settings copy. Both hosts render these rules, so the words have one owner too. */
declare const SYNC_SHARING_SETTINGS_COPY: {
    readonly settingsDescription: "Choose optional data to send or receive.";
    readonly optionalSending: "Choose optional data to send to your paired devices.";
    readonly optionalReceiving: "Refused optional data is never written to this device or passed to your other devices.";
    readonly automaticFiles: "Ask before sending each item. Auto sends matching items.";
};
/**
 * Scribe's row in Devices: what it learned, the style guides and its device-wide preferences. Style
 * guides are files but ride this row, not Notes: turning Notes off must not stop your writing style
 * syncing. Exported on its own too, for hosts that refer to its entities.
 */
declare const SYNC_WRITING_WORKSPACE_CATEGORY: {
    readonly id: "writing";
    readonly label: "Writing";
    readonly description: "Learned words, dismissed flags, style guides and Scribe preferences";
    readonly entityIds: readonly ["writing_learned", "writing_preference", "writing_style_guide"];
    readonly preference: "entities";
    readonly activity: "hidden";
    readonly send: "configurable";
    readonly receive: "configurable";
};
declare const SYNC_RELEASE_WORKSPACE_CATEGORIES: readonly [{
    readonly id: "chats";
    readonly label: "Chats";
    readonly description: "Conversation titles, project assignments and messages";
    readonly entityIds: readonly ["conversation", "message"];
    readonly preference: "entities";
    readonly activity: "hidden";
    readonly send: "always";
    readonly receive: "always";
}, {
    readonly id: "actions";
    readonly label: "Actions";
    readonly description: "Requests, decisions and verified results";
    readonly entityIds: readonly ["action_approval", "task_run", "task_visual_step", "task_control"];
    readonly preference: "entities";
    readonly activity: "hidden";
    readonly send: "always";
    readonly receive: "always";
}, {
    readonly id: "projects";
    readonly label: "Projects";
    readonly description: "Project settings and knowledge documents";
    readonly entityIds: readonly ["project", "knowledge_document"];
    readonly preference: "entities";
    readonly activity: "hidden";
    readonly send: "always";
    readonly receive: "always";
}, {
    readonly id: "notes";
    readonly label: "Notes";
    readonly description: "Notes and their attachments";
    readonly entityIds: readonly ["note_file"];
    readonly preference: "entities";
    readonly activity: "hidden";
    readonly send: "configurable";
    readonly receive: "configurable";
}, {
    readonly id: "writing";
    readonly label: "Writing";
    readonly description: "Learned words, dismissed flags, style guides and Scribe preferences";
    readonly entityIds: readonly ["writing_learned", "writing_preference", "writing_style_guide"];
    readonly preference: "entities";
    readonly activity: "hidden";
    readonly send: "configurable";
    readonly receive: "configurable";
}, {
    readonly id: "model-settings";
    readonly label: "Model settings";
    readonly description: "Inference and performance controls";
    readonly entityIds: readonly ["model_setting"];
    readonly preference: "entities";
    readonly activity: "hidden";
    readonly send: "configurable";
    readonly receive: "configurable";
}, {
    readonly id: "clipboard";
    readonly label: "Copied text";
    readonly description: "Text copied after you turn this on";
    readonly entityIds: readonly [];
    readonly preference: "clipboard";
    readonly activity: "hidden";
    readonly send: "configurable";
    readonly receive: "configurable";
}, {
    readonly id: "vault";
    readonly label: "Vault";
    readonly description: "Passwords and secure items, while your vault is open on both devices";
    readonly entityIds: readonly [];
    readonly preference: "vault";
    readonly activity: "hidden";
    readonly send: "configurable";
    readonly receive: "configurable";
}];
type SyncWorkspaceCategoryId = (typeof SYNC_RELEASE_WORKSPACE_CATEGORIES)[number]["id"];
/** The canonical send mode for a durable workspace entity. */
declare function syncWorkspaceEntitySendMode(entity: string): "always" | "configurable" | undefined;
interface SyncSharingSourceCapability {
    available: boolean;
    setupRequired?: boolean;
    issue?: string;
    setupAction?: SyncControlAction & {
        label: string;
    };
    sourceActions?: {
        configure: SyncControlAction & {
            label: string;
        };
        rescan: SyncControlAction & {
            label: string;
        };
        remove: SyncControlAction & {
            label: string;
        };
        /** Wider access this host can ask for, where the access it has cannot see everything. */
        upgrade?: SyncControlAction & {
            label: string;
        };
    };
}
interface SyncSharingProjectionInput {
    optionalEnabled: boolean;
    policy: AmbientSharePolicy;
    destinationId: string;
    workspaceEnabled: Readonly<Partial<Record<SyncWorkspaceCategoryId, boolean>>>;
    sourceCapabilities: Readonly<Record<Extract<(typeof SYNC_AMBIENT_SOURCE_DEFINITIONS)[number], {
        send: "configurable";
    }>["kind"], SyncSharingSourceCapability>>;
}
interface SyncSharingProjection {
    optionalEnabled: boolean;
    destinationId: string;
    destinationOverride: boolean;
    offlineBehavior: AmbientSharePolicy["offlineBehavior"];
    workspace: Array<{
        id: SyncWorkspaceCategoryId;
        label: string;
        description: string;
        entityIds: readonly string[];
        enabled: boolean;
    }>;
    ambient: Array<{
        kind: SharedFileKind;
        label: string;
        description: string;
        supportsDocumentFilter: boolean;
        configuredMode: AmbientShareMode;
        effectiveMode: AmbientShareMode;
        documentKinds: AmbientDocumentKind[];
        hasDestinationOverride: boolean;
        available: boolean;
        setupRequired: boolean;
        issue?: string;
        setupAction?: SyncControlAction & {
            label: string;
        };
        sourceActions?: SyncSharingSourceCapability["sourceActions"];
        active: boolean;
        auto: boolean;
    }>;
}
interface SyncSharingApprovalFact {
    syncId: string;
    deviceId: string;
    deviceName: string;
    kind: SharedFileKind;
    name: string;
    mimeType: string;
    fileSize: number;
    createdAt?: string | number;
}
interface SyncSharingApprovalItem extends SyncSharingApprovalFact {
    id: string;
    title: string;
    description: string;
    kindLabel: string;
    timestamp: number;
    actions: {
        approve: SyncControlAction & {
            label: "Share once";
        };
        reject: SyncControlAction & {
            label: "Not this one";
        };
    };
}
interface SyncSharingApprovalsProjection {
    pendingCount: number;
    items: SyncSharingApprovalItem[];
}
interface SyncExplicitFileShareDestination {
    id: string;
    name: string;
    connected: boolean;
}
interface SyncExplicitFileShareProjection {
    destinationId: string;
    targetIds: string[];
    description: string;
    action: SyncControlAction & {
        label: "Share file";
    };
}
declare function projectExplicitFileShare(input: {
    destinationId: string;
    destinations: readonly SyncExplicitFileShareDestination[];
}): SyncExplicitFileShareProjection;
interface SyncSharingApprovalResult {
    title: string;
    message: string;
}
declare function projectSyncSharingApprovals(input: {
    approvals: readonly SyncSharingApprovalFact[];
    pendingIds?: readonly string[];
}): SyncSharingApprovalsProjection;
declare function projectSyncSharingApprovalResult(approval: SyncSharingApprovalFact, accepted: boolean): SyncSharingApprovalResult;
declare function projectSyncSharing(input: SyncSharingProjectionInput): SyncSharingProjection;
declare const SYNC_ACTIVITY_FILTERS: readonly [{
    readonly id: "all";
    readonly label: "All";
}, {
    readonly id: "pending";
    readonly label: "Pending";
}, {
    readonly id: "in_progress";
    readonly label: "In progress";
}, {
    readonly id: "failed";
    readonly label: "Failed";
}, {
    readonly id: "completed";
    readonly label: "Completed";
}];
type SyncActivityFilter = (typeof SYNC_ACTIVITY_FILTERS)[number]["id"];
/**
 * What KIND of content an activity row is moving, for the type filter.
 *
 * Only the kinds Activity can actually show: models (their own MIME) and the activity-visible
 * shared-file kinds. Catalogue-hidden kinds never reach the projection, so a chip for them could
 * only ever read zero.
 */
declare const SYNC_ACTIVITY_TYPE_FILTERS: readonly [{
    readonly id: "all";
    readonly label: "All types";
}, {
    readonly id: "screenshot";
    readonly label: "Screenshots";
}, {
    readonly id: "download";
    readonly label: "Downloads";
}, {
    readonly id: "file";
    readonly label: "Files";
}, {
    readonly id: "model";
    readonly label: "Models";
}];
type SyncActivityTypeFilter = (typeof SYNC_ACTIVITY_TYPE_FILTERS)[number]["id"];
type SyncActivityStatus = "queued" | "offering" | "transferring" | "verifying" | "failed" | "completed" | "cancelled";
/**
 * Whether an activity row has reached a state it will never leave.
 *
 * File transfers and model jobs use the same terminal vocabulary. This helper stays at the
 * combined activity boundary because not every activity fact comes from a transfer manager.
 */
declare const isTerminalActivityStatus: (status: SyncActivityStatus) => boolean;
interface SyncActivityFact {
    id: string;
    source: "transfer" | "delivery" | "history";
    /** What is moving. A model package and a shared file use the same channel and read differently. */
    mimeType?: string;
    deviceId: string;
    originDeviceId?: string;
    originDeviceName?: string;
    direction: "send" | "receive";
    name: string;
    status: SyncActivityStatus;
    bytesTransferred?: number;
    /** Average payload rate reported by the shared transfer manager. */
    bytesPerSecond?: number;
    totalBytes?: number;
    updatedAt?: number;
    error?: string;
    capabilities: {
        retry: boolean;
        cancel: boolean;
        dismiss: boolean;
    };
}
interface SyncActivityItem extends SyncActivityFact {
    peerName: string;
    phase: Exclude<SyncActivityFilter, "all"> | "cancelled";
    /** What is moving, for the type filter: a model, or the correlated shared file's kind. Absent
     *  when neither is known, which matches only the "all" type. */
    contentKind?: SharedFileKind | "model";
    percentage: number;
    showProgress: boolean;
    file: SyncActivityFilePresentation;
    actions: {
        retry: SyncActivityAction;
        cancel: SyncActivityAction;
        dismiss: SyncActivityAction;
    };
}
interface SyncActivityFilePresentation {
    syncId?: string;
    /** The correlated file's kind, so activity rows can be filtered by what they carry. */
    kind?: SharedFileKind;
    originDeviceId?: string;
    originDeviceName?: string;
    available: boolean;
    state: "available" | "pending" | "incomplete" | "unavailable";
    message?: string;
    preview: SharedFilePreviewProjection;
    destination?: SyncFileDestination;
    open: SyncControlAction;
}
interface SyncActivityAction extends SyncControlAction {
    sources: SyncActivityFact["source"][];
}
interface SyncActivityProjection {
    filter: SyncActivityFilter;
    typeFilter: SyncActivityTypeFilter;
    originDeviceId: string | null;
    originDevices: SyncOriginDeviceOption[];
    view: SyncFileViewMode;
    views: typeof SYNC_FILE_VIEW_MODES;
    filters: Array<{
        id: SyncActivityFilter;
        label: string;
        count: number;
    }>;
    typeFilters: Array<{
        id: SyncActivityTypeFilter;
        label: string;
        count: number;
    }>;
    counts: {
        all: number;
        pending: number;
        inProgress: number;
        failed: number;
        completed: number;
    };
    items: SyncActivityItem[];
}
/**
 * Does this row match what the user typed?
 *
 * By name and by the device it came from, because those are the two things a person remembers about a
 * transfer - "the Iliad pdf", "the one from my phone". Empty matches everything, so search costs
 * nothing until it is used. Trimmed and case-insensitive: nobody types a file name exactly.
 */
declare function matchesSyncQuery(query: string | undefined, ...fields: readonly (string | undefined)[]): boolean;
declare function projectSyncActivity(input: {
    items: readonly SyncActivityFact[];
    filter: SyncActivityFilter;
    /** What KIND of content to show. Absent reads as "all", so hosts adopt it at their own pace. */
    typeFilter?: SyncActivityTypeFilter;
    originDeviceId?: string | null;
    view?: SyncFileViewMode;
    files?: readonly SyncFileFact[];
    peerNameByDeviceId?: Readonly<Record<string, string | undefined>>;
    /** What the user typed. Counts follow it too, so a filter cannot promise rows the search hid. */
    query?: string;
}): SyncActivityProjection;
declare const SYNC_FILE_FILTERS: readonly [{
    readonly id: "all";
    readonly label: "All";
}, {
    readonly id: "screenshot";
    readonly label: "Screenshots";
}, {
    readonly id: "download";
    readonly label: "Downloads";
}, {
    readonly id: "file";
    readonly label: "Shared files";
}];
declare const SYNC_FILE_VIEW_MODES: readonly [{
    readonly id: "list";
    readonly label: "Grid";
}, {
    readonly id: "preview";
    readonly label: "Preview";
}];
declare const SYNC_FILE_DIRECTION_FILTERS: readonly [{
    readonly id: "all";
    readonly label: "All";
}, {
    readonly id: "sent";
    readonly label: "Sent";
}, {
    readonly id: "received";
    readonly label: "Received";
}];
declare const SYNC_FILES_LIBRARY_COPY = "Files you send and receive stay in Off Grid AI.";
type SyncFileFilter = (typeof SYNC_FILE_FILTERS)[number]["id"];
type SyncFileViewMode = (typeof SYNC_FILE_VIEW_MODES)[number]["id"];
/** One cross-platform initial and reset state for Activity and Files. */
declare const DEFAULT_SYNC_FILE_VIEW_MODE: SyncFileViewMode;
type SyncFileDirectionFilter = (typeof SYNC_FILE_DIRECTION_FILTERS)[number]["id"];
type SyncFileDestination = "native_file" | "gallery" | "chat";
interface SyncFileFact {
    syncId: string;
    kind: SharedFileKind;
    name: string;
    mimeType: string;
    fileSize: number;
    createdAt: string | number;
    completedAt?: string | number;
    direction: "send" | "receive";
    originDeviceId: string;
    originDeviceName: string;
    peerDeviceId?: string;
    peerDeviceName?: string;
    conversationId?: string;
    messageId?: string;
    width?: number;
    height?: number;
    available: boolean;
    capabilities: {
        open: boolean;
        reveal: boolean;
        saveAs: boolean;
        share: boolean;
        delete: boolean;
    };
}
interface SyncFileItem extends SyncFileFact {
    kindLabel: string;
    directionLabel: "Sent" | "Received";
    directionSummary: string;
    destination: SyncFileDestination;
    preview: SharedFilePreviewProjection;
    timestamp: number;
    completedDestinations: Array<{
        deviceId: string;
        deviceName: string;
        direction: "send" | "receive";
    }>;
    completedDestinationCount: number;
    sentDestinationCount: number;
    actions: {
        open: SyncControlAction;
        reveal: SyncControlAction;
        saveAs: SyncControlAction;
        share: SyncControlAction;
        delete: SyncControlAction;
    };
}
interface SyncFilesProjection {
    filter: SyncFileFilter;
    direction: SyncFileDirectionFilter;
    directions: Array<{
        id: SyncFileDirectionFilter;
        label: string;
        count: number;
    }>;
    originDeviceId: string | null;
    originDevices: SyncOriginDeviceOption[];
    view: SyncFileViewMode;
    views: typeof SYNC_FILE_VIEW_MODES;
    filters: Array<{
        id: SyncFileFilter;
        label: string;
        count: number;
    }>;
    items: SyncFileItem[];
}
declare function projectSyncFiles(input: {
    files: readonly SyncFileFact[];
    filter: SyncFileFilter;
    direction?: SyncFileDirectionFilter;
    originDeviceId?: string | null;
    view?: SyncFileViewMode;
    /** What the user typed. Counts follow it too, so a filter cannot promise rows the search hid. */
    query?: string;
}): SyncFilesProjection;
interface SyncOriginDeviceOption {
    id: string | null;
    label: string;
    count: number;
}
declare const sharedFileKindLabel: (kind: SharedFileKind) => string;
declare const SYNC_FILE_KINDS: readonly ["screenshot", "download", "file", "generated_media", "message_attachment"];

declare const PEER_SHARING_STATE_CHANNEL = "sharing_state";
declare const VERSION$1 = 1;
/** The categories a person can turn off, so the only ones another device can hold back. */
declare const PEER_SHARING_CATEGORY_IDS: readonly PeerSharingCategoryId[];
type PeerSharingCategoryId = Extract<SyncWorkspaceCategoryId, "notes" | "writing" | "model-settings" | "clipboard" | "vault">;
interface PeerSharingCategoryState {
    /** This device sends the category (its own switch, and any master switch, on). */
    send: boolean;
    /** This device takes the category from the device the message is addressed to. */
    receive: boolean;
}
interface PeerSharingState {
    v: typeof VERSION$1;
    categories: Partial<Record<PeerSharingCategoryId, PeerSharingCategoryState>>;
    /** The vault is unlocked on this device right now. */
    vaultOpen: boolean;
    /** When the sender wrote it (sender clock), for "as it last was". */
    at: number;
}
/** The host's own switches, read at send time. */
interface PeerSharingFacts {
    sends(category: PeerSharingCategoryId): boolean;
    accepts(deviceId: string, category: PeerSharingCategoryId): boolean;
    vaultOpen(): boolean;
}
declare function createPeerSharingState(facts: PeerSharingFacts, deviceId: string, now?: number): PeerSharingState;
/** A message from another device: anything malformed is ignored, an unknown category is dropped. */
declare function parsePeerSharingState(data: unknown): PeerSharingState | null;
interface PeerSharingPeers {
    connectedDeviceIds(): string[];
    /** Send on PEER_SHARING_STATE_CHANNEL of the paired session. */
    send(deviceId: string, state: PeerSharingState): boolean;
}
/**
 * Sends this device's state and keeps the last one each peer sent. One per host, owned by the
 * host's sync lifecycle.
 */
declare class PeerSharingStateExchange {
    private readonly facts;
    private readonly peers;
    private readonly now;
    private readonly states;
    private readonly listeners;
    constructor(facts: PeerSharingFacts, peers: PeerSharingPeers, now?: () => number);
    /** Tell one device, or every connected one, what this device lets through. */
    announce(deviceId?: string): number;
    /** True when the message was a sharing state (whether or not it parsed). */
    onMessage(deviceId: string, channel: string, data: unknown): boolean;
    stateOf(deviceId: string): PeerSharingState | undefined;
    snapshot(): Record<string, PeerSharingState>;
    /** A device that was removed: nothing more to say about it. */
    forget(deviceId: string): void;
    subscribe(listener: () => void): () => void;
    private emit;
}
interface SyncCategoryHeaderPeer {
    id: string;
    name: string;
    /** The last state this device sent; absent for a device that has not said (an older app). */
    state?: PeerSharingState;
    /** This device's own receive rule for that device and the category. */
    acceptedHere: boolean;
}
type SyncCategoryHeaderKind = 
/** Nothing paired: the step is to pair a device. */
"unpaired"
/** This device does not send it: the step is to turn it on here. */
 | "off_here"
/** This device refuses it from a paired device: the step is Receiving, here. */
 | "refused_here"
/** The other device does not send it, or does not take it from here: the step is there. */
 | "off_there"
/** Vault only: the other device's vault is locked. */
 | "locked_there" | "on";
interface SyncCategoryHeader {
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
interface SyncCategoryHeaderInput {
    category: PeerSharingCategoryId;
    /** This device sends the category (its own switch and any master switch). */
    sendsHere: boolean;
    peers: readonly SyncCategoryHeaderPeer[];
}
declare const peerSharingCategoryLabel: (category: PeerSharingCategoryId) => string;
/**
 * The line a page that syncs shows in its header. The first thing that holds the category back
 * wins: nothing paired, then this device, then the other device. Several devices: the first that
 * holds it back is named, since fixing that one is the next step either way.
 */
declare function projectSyncCategoryHeader(input: SyncCategoryHeaderInput): SyncCategoryHeader;

/**
 * Serializes asynchronous work for the same key while allowing different keys to run concurrently.
 * Rejected work never poisons the next task, and idle keys are removed after their tail settles.
 */
declare class KeyedSerialQueue<TKey> {
    private readonly tails;
    run<T>(key: TKey, task: () => Promise<T>): Promise<T>;
}

type KnowledgeDocumentTransferClaim = {
    role: "owner";
    finish(success: boolean): void;
} | {
    role: "follower";
    completion: Promise<boolean>;
};
/**
 * One write owner for a knowledge document, with idempotent followers for the same bytes.
 *
 * A full mesh can reconnect at once. Two peers can then offer the same replicated document to a
 * third peer. That is not a conflict. The first offer owns the staging path; matching offers wait
 * for its result and send no bytes. A different checksum under the same sync id remains a conflict.
 */
declare class KnowledgeDocumentTransferReservations {
    private readonly entries;
    claim(input: {
        syncId: string;
        fileSize: number;
        checksum: string;
    }): KnowledgeDocumentTransferClaim;
    clear(): void;
}
/**
 * A matching offer joins the active owner without opening the shared staging path.
 *
 * Returning the full size tells the sender that the bytes are already being supplied. Finalization
 * still waits for the owner, so a failed owner cannot make a follower report false success.
 */
declare function createKnowledgeDocumentFollowerSink(fileSize: number, completion: Promise<boolean>): TransferFileSink;

/**
 * WHICH subsystem made a controlled-file decision, from the one list both hosts read.
 *
 * A free string let the same decision be written as `shared file` on the Mac and `shared_file` on the
 * phone, so no single grep could follow a file across the mesh - which is the whole point of tracing
 * these at all. Two members, compile-enforced, because there are exactly two subsystems.
 */
declare const CONTROLLED_FILE_SUBJECTS: readonly ["shared_file", "knowledge_document", "note_file"];
type ControlledFileSubject = (typeof CONTROLLED_FILE_SUBJECTS)[number];
/**
 * One controlled-file decision, ready to be written down however a host writes things down.
 *
 * The host owns the SINK (a console on the Mac, the diagnostic log on a phone) and nothing else: the
 * name, the fields, the rendering, and whether this is loud are decided here, once. Written per host,
 * the two drifted in every one of those four ways, and the half that got forgotten was the transfer
 * nobody could explain.
 */
interface ControlledFileTraceLine {
    subject: ControlledFileSubject;
    /** Stable event name, so a filter can be set once: `shared_file_decided` / `…_discarded`. */
    name: string;
    /** Whether this decision LOST something the user had. `isDestructiveFileDecision` owns the rule. */
    destructive: boolean;
    /** Loggable scalars only - what a structured sink can carry without further thought. */
    fields: Record<string, string | number | boolean>;
    /** The same facts as one line, for a host whose log is text. */
    message: string;
}
declare function controlledFileTraceLine(subject: ControlledFileSubject, event: ControlledFileSyncTrace): ControlledFileTraceLine;
/**
 * One way to write down a controlled-file decision, for every subsystem that makes them.
 *
 * Shared files and knowledge documents run the same owner and reach the same verdicts, so they must
 * read the same way in every log - one grep, one set of field names, one rule for what counts as
 * loud. The severity is NOT decided by the host: `isDestructiveFileDecision` owns it, beside the
 * decisions themselves, so no platform can quietly disagree about what data loss is.
 */
declare function controlledFileTrace(subject: ControlledFileSubject, write: (line: ControlledFileTraceLine) => void): (event: ControlledFileSyncTrace) => void;
/**
 * A decision's detail, as values a log line can carry.
 *
 * The trace detail is deliberately open - a new reason should be able to explain itself without a
 * change here - so anything that is not already a loggable scalar or a list of names is rendered
 * rather than dropped. A reason that arrived unprintable would be the one worth reading.
 */
declare function flattenTraceDetail(detail: Record<string, unknown> | undefined): Record<string, string | number | boolean>;

/**
 * The content identity of a file that came from ANOTHER device, or null when it did not.
 *
 * One rule, here, because both hosts ask it and a disagreement is silent in both directions. Too
 * narrow and a received file saved into a watched folder is shared straight back to the device that
 * sent it, with a fresh syncId, as something new. Too wide and the device stops sharing its OWN
 * files: a record this device wrote, echoed back through the mesh, would be read as "received".
 *
 * The question is therefore never "does this record have an origin" but "is that origin someone
 * else" - which is exactly the half the phone was missing.
 */
interface ReceivedMeshFile {
    name: string;
    fileSize: number;
}
interface KnownSharedFileContent {
    contentHash?: string | null;
    originDeviceId?: string | null;
    available: boolean;
}
/**
 * True when a watched local file is the byte-identical copy of content received from the mesh.
 *
 * A watcher must not give that copy a new sync id and local origin. Forwarding keeps the original
 * record and provenance; re-admission creates a device loop. Hash identity survives file renames,
 * platform timestamps, restarts, and a copy moving between Downloads and Screenshots.
 */
declare function receivedMeshContentAlreadyKnown(input: {
    contentHash: string | undefined;
    localDeviceId: string | undefined;
    records: readonly KnownSharedFileContent[];
}): boolean;
declare function receivedMeshFile(input: {
    /** The control fields as they travel: `name`, `file_size`, `origin_device_id`. */
    fields: Record<string, unknown>;
    /** This device. A record from here is not a received file, however it arrived. */
    localDeviceId: string | undefined;
    /**
     * The origin as the ARRIVING op reports it, when the host has provenance to hand.
     *
     * Preferred over the record's own field because it describes this delivery rather than the record's
     * history; the field is the fallback for an op that predates provenance.
     */
    originDeviceId?: string;
}): ReceivedMeshFile | null;

type MaybePromise$2<T> = T | Promise<T>;
type StagedSharedFile<TStaged> = StagedControlledFile<SharedFileTransferMetadata, TStaged>;
interface SharedFileSyncAdapter<TStaged, TExisting> {
    getFile(syncId: string): MaybePromise$2<TExisting | undefined>;
    updateFile(existing: TExisting, control: SharedFileControl): MaybePromise$2<void>;
    deleteFile(syncId: string): MaybePromise$2<void>;
    dependencyReady(control: SharedFileControl): MaybePromise$2<boolean>;
    readStaged(syncId: string): MaybePromise$2<StagedSharedFile<TStaged> | undefined>;
    deleteStaged(syncId: string): MaybePromise$2<void>;
    importFile(input: {
        control: SharedFileControl;
        metadata: SharedFileTransferMetadata;
        staged: TStaged;
    }): MaybePromise$2<void>;
    /** Content-identity lookup for de-duplication; see ControlledFileSyncAdapter.findDuplicateContent. */
    findDuplicateContent?(control: SharedFileControl): MaybePromise$2<TExisting | undefined>;
}
interface SharedFileDeliveryAdapter {
    publishControl(deviceId: string, file: SharedFileDescriptor): MaybePromise$2<void>;
    sendBytes(deviceId: string, file: SharedFileDescriptor, options: {
        beforeTransfer(): MaybePromise$2<void>;
    }): Promise<void>;
}
interface SharedFileDeliveryLifecycle {
    started?(): MaybePromise$2<void>;
    completed?(): MaybePromise$2<void>;
    failed?(error: Error): MaybePromise$2<void>;
}
declare class SharedFileDelivery {
    private readonly adapter;
    /** Duplicate submissions share work. This map does not schedule; FileTransferManager does. */
    private readonly inFlight;
    private readonly activeControls;
    constructor(adapter: SharedFileDeliveryAdapter);
    announce(deviceId: string, file: SharedFileDescriptor): Promise<void>;
    /**
     * Publish one control while exposing only this exact destination + record to the host's StateSync
     * filter. The sender may keep thousands of durable queue rows, but anti-entropy must not announce
     * any of them before the delivery window reaches them.
     *
     * Repair uses this method too. That keeps normal delivery and repair behind one publication rule.
     */
    publishControl(deviceId: string, file: SharedFileDescriptor): Promise<void>;
    /** True only while the matching control frame is being published. */
    isControlActive(deviceId: string, syncId: string): boolean;
    deliver(deviceId: string, file: SharedFileDescriptor, started?: SharedFileDeliveryLifecycle["started"]): Promise<void>;
    schedule(deviceId: string, file: SharedFileDescriptor, lifecycle?: SharedFileDeliveryLifecycle): void;
}
/**
 * Portable ambient-file coordinator shared by Desktop and Mobile.
 *
 * StateSync carries the `shared_file` control and provenance; FileTransferManager carries verified
 * source bytes. Hosts supply only durable staging/storage, owner lookups, and richer local mapping.
 */
declare class SharedFileSync<TStaged, TExisting> {
    private readonly controlled;
    constructor(adapter: SharedFileSyncAdapter<TStaged, TExisting>, 
    /**
     * Where each decision is recorded, so an expected file outlives the process that expected it.
     *
     * Optional: a host that has not been wired to the durable queue yet behaves exactly as before.
     */
    observer?: ControlledFileSyncObserver<SharedFileControl>, 
    /**
     * Where the REASON goes, when a host wants it in its device log.
     *
     * Separate from the observer because they answer different questions: the observer records what
     * the user should see, this explains what the code did. A file that is discarded has no row to
     * show and is exactly the case that needed explaining.
     */
    trace?: (event: ControlledFileSyncTrace) => void, 
    /**
     * The host's durable `shared_file` log: the recorded control for one file, and which files this
     * device is still waiting for.
     *
     * Supplying it is what stops a staged file waiting on a control the device already holds, and
     * what lets a late-arriving message pick its picture up after a restart. See `DurableControlLog`
     * for the failures it removes.
     */
    durableControls?: DurableControlLog);
    applyControlPut(syncId: string, fields: Record<string, unknown>): Promise<ControlledFileSyncResult>;
    applyControlDelete(syncId: string): Promise<ControlledFileSyncResult>;
    staged(metadata: SharedFileTransferMetadata): Promise<ControlledFileSyncResult>;
    retryPending(predicate?: (control: SharedFileControl) => boolean): Promise<void>;
    ownerAvailable(conversationId: string, messageId?: string): Promise<void>;
}

declare const SHARED_FILE_FORWARDING_VERSION = 1;
type SharedFileForwardingNeed = "control" | "bytes";
type SharedFileForwardingMessage = {
    type: "probe";
    version: 1;
    probeId: string;
    syncId: string;
    need: SharedFileForwardingNeed;
} | {
    type: "availability";
    version: 1;
    probeId: string;
    syncId: string;
    available: boolean;
};
type MaybePromise$1<T> = T | Promise<T>;
interface SharedFilePeerSelectorAdapter {
    /** True only when policy permits this requester and complete verified bytes are still present. */
    isAvailable(deviceId: string, syncId: string): MaybePromise$1<boolean>;
    sendMessage(deviceId: string, message: SharedFileForwardingMessage): MaybePromise$1<boolean>;
    availabilityWaitMs?: number;
    createProbeId?(): string;
}
/**
 * Select one complete holder before the existing whole-file repair request is sent.
 *
 * A probe grants no access and starts no transfer. The holder answers only after it checks policy
 * and local verified-byte availability. The caller then asks one selected peer through its existing
 * repair and transfer owners, so two holders never split or duplicate one transfer.
 */
declare class SharedFilePeerSelector {
    private readonly adapter;
    private readonly probes;
    constructor(adapter: SharedFilePeerSelectorAdapter);
    select(deviceIds: readonly string[], syncId: string, need: SharedFileForwardingNeed): Promise<string | undefined>;
    onMessage(deviceId: string, value: unknown): Promise<boolean>;
    dispose(): void;
    private nextProbeId;
    private accept;
    private noteUnavailable;
    private settle;
}

declare const SHARED_FILE_REPAIR_CHANNEL = "shared-file-repair-v1";
declare const SHARED_FILE_REPAIR_VERSION = 1;
type SharedFileRepairStatus = "requested" | "delivering" | "delivered" | "unavailable" | "failed";
type SharedFileRepairNeed = "control" | "bytes";
interface SharedFileRepairSnapshot {
    deviceId: string;
    syncId: string;
    need: SharedFileRepairNeed;
    status: SharedFileRepairStatus;
    error?: string;
}
type SharedFileRepairMessage = {
    type: "request";
    version: 1;
    syncId: string;
    need: SharedFileRepairNeed;
} | {
    type: "result";
    version: 1;
    syncId: string;
    status: "delivered" | "unavailable" | "failed";
    error?: string;
};
type MaybePromise<T> = T | Promise<T>;
type RepairTimer = ReturnType<typeof setTimeout>;
interface SharedFileRepairSchedulerAdapter {
    request(deviceId: string, syncId: string, need: SharedFileRepairNeed): MaybePromise<boolean>;
    retryDelayMs?(attempt: number): number;
    schedule?(task: () => void, delayMs: number): RepairTimer;
    cancel?(timer: RepairTimer): void;
}
/**
 * Keep asking for one missing half of a shared file until local reconciliation settles it.
 *
 * A control can arrive before its source finishes starting, and a peer connection can become live
 * before the host has replayed that control. One request at either edge is therefore not recovery.
 * This scheduler owns that timing once for Mobile and Desktop. Hosts only report a missing half,
 * nudge the matching source after reconnect, and resolve the work when local state settles.
 */
declare class SharedFileRepairScheduler {
    private readonly adapter;
    private readonly pending;
    constructor(adapter: SharedFileRepairSchedulerAdapter);
    need(deviceId: string, syncId: string, need: SharedFileRepairNeed): void;
    peerConnected(deviceId: string): void;
    resolved(syncId: string): void;
    dispose(): void;
    private run;
    private schedule;
    private clear;
    private clearTimer;
}
interface SharedFileRepairAdapter extends SharedFileDeliveryAdapter {
    /**
     * Return a source only when this destination was already authorized to receive the record.
     * The host supplies persisted consent/source facts; shared owns repair ordering and delivery.
     */
    getRepairableFile(deviceId: string, syncId: string): MaybePromise<SharedFileDescriptor | undefined>;
    sendMessage(deviceId: string, channel: typeof SHARED_FILE_REPAIR_CHANNEL, message: SharedFileRepairMessage | SharedFileForwardingMessage): MaybePromise<boolean>;
    /** Override only for deterministic tests or a host-specific foreground wait budget. */
    availabilityWaitMs?: number;
    createProbeId?(): string;
    onChanged?(snapshot: SharedFileRepairSnapshot): void;
}
/**
 * Authenticated missing-file repair shared by every host.
 *
 * A receiver requests an exact stable record after factual local-byte loss. The prior sender
 * rechecks its durable authorization/source facts, republishes the StateSync control, then streams
 * the bytes through the existing resumable transfer manager. Duplicate requests for one
 * destination + record share one in-flight delivery.
 */
declare class SharedFileRepairCoordinator {
    private readonly adapter;
    private readonly delivery;
    private readonly peerSelector;
    /** Repeated repair requests share one operation; transfer ordering stays in FileTransferManager. */
    private readonly inFlight;
    private readonly snapshots;
    /** Concurrent local repair triggers for one exact item share the same holder selection. */
    private readonly peerRequests;
    constructor(adapter: SharedFileRepairAdapter);
    list(): SharedFileRepairSnapshot[];
    request(deviceId: string, syncId: string, need: SharedFileRepairNeed): Promise<boolean>;
    /**
     * Find one connected peer that is both allowed and able to resend this exact complete file.
     *
     * The probe carries no bytes and grants no access. Every peer rechecks the same durable policy and
     * local-byte facts used by an ordinary repair. Only one positive answer is selected, then the
     * existing repair request, control publication, resumable transfer and de-duplication path runs.
     */
    requestFromPeers(deviceIds: readonly string[], syncId: string, need: SharedFileRepairNeed): Promise<boolean>;
    onMessage(deviceId: string, value: unknown): Promise<boolean>;
    private requestSelectedPeer;
    private handleRequest;
    private sendResult;
    private set;
}

/**
 * Where a generated image is shown in the chat, when it is shown there as well as in the gallery.
 *
 * ONE definition. A phone and a desktop each had their own, with the same two fields, so the rule
 * that reads them could drift on one side without the other noticing - and it did.
 *
 * A synced message carries no attachments of its own, by design. So this travelling WITH the file is
 * the only way the far side can put the picture back under the message that produced it.
 */
interface ChatHome {
    conversationId: string;
    messageId: string;
}
/**
 * What a generated image was made from.
 *
 * `canonicalSharedFileMetadataJson` takes any object: it sorts keys and caps the size, and never
 * owned the SHAPE. So each end invented one, and they disagreed on the name of the model - a phone
 * wrote `modelId` and read `modelId`, a Mac wrote `model`, and every image made on the Mac arrived
 * on the phone with its model reading "synced" and its steps reading 0. The names live here now, so
 * one side cannot rename a field the other side reads.
 */
interface GeneratedImageMetadata {
    prompt: string;
    negativePrompt?: string;
    steps?: number;
    seed?: number;
    modelId?: string;
}
/** The metadata as it travels: the one writer of these key names. */
declare function generatedImageMetadataJson(metadata: GeneratedImageMetadata): string;
/**
 * Read the metadata off the wire, in either spelling.
 *
 * Tolerant on purpose, and only in the reader: records already crossed carrying `model` instead of
 * `modelId`, and they are not worth losing. Nothing new is written that way.
 */
declare function readGeneratedImageMetadata(metadataJson: string | undefined): GeneratedImageMetadata | undefined;
/**
 * Everything about a generated image except its bytes, gathered by whichever platform holds it.
 *
 * The platform reads these its own way - a sidecar beside a PNG on a Mac, a store record on a phone -
 * and the rule below does not care which. That split is the point: the I/O is per-platform, the
 * decision is not.
 */
interface GeneratedImageFacts {
    syncId: string;
    name: string;
    fileSize: number;
    createdAt: string | number;
    conversationId?: string;
    width?: number;
    height?: number;
    metadata?: GeneratedImageMetadata;
}
/**
 * Describe a generated image for the mesh. The ONE rule, for every device.
 *
 * This existed twice, once per platform, and the copies already disagreed about what the metadata
 * was called. Two implementations of one wire format is the bug, not the drift - the drift is only
 * how it shows up. A test against this function covers iOS, Android and desktop together, which is
 * the whole reason for a common layer.
 *
 * Returns null when the image cannot be described portably; the caller must say so out loud rather
 * than let a peer's refusal arrive as silence.
 */
declare function describeGeneratedImage(facts: GeneratedImageFacts, shownIn?: ChatHome): SharedFileDescriptor | null;

interface GeneratedVideoMetadata {
    prompt: string;
    negativePrompt?: string;
    steps: number;
    guidance: number;
    seed: number;
    modelId: string;
    fps: number;
    frames: number;
}
interface GeneratedVideoFacts {
    syncId: string;
    name: string;
    fileSize: number;
    createdAt: string | number;
    conversationId?: string;
    width: number;
    height: number;
    durationSeconds: number;
    metadata: GeneratedVideoMetadata;
}
declare function generatedVideoMetadataJson(value: GeneratedVideoMetadata): string;
declare function readGeneratedVideoMetadata(json: string | undefined): GeneratedVideoMetadata | undefined;
declare function describeGeneratedVideo(facts: GeneratedVideoFacts, shownIn?: ChatHome): SharedFileDescriptor | null;
/** A synced generated-media file is a video when its type says so, or its name when untyped. */
declare function isGeneratedVideoFile(file: {
    mimeType?: string | null;
    path?: string | null;
}): boolean;

/**
 * WHERE one file's delivery to one destination has got to.
 *
 * The one vocabulary, because both hosts persist this state and both hosts answer questions from it -
 * may this be cancelled, may it be retried, may this peer be served a repair. Written per host, those
 * answers drifted: the Mac spelled the states as ten free-form strings inside SQL and the phone kept
 * three of them plus a second field, so "already sent" and "may repair" meant different things on the
 * two ends of the same transfer. A status is not a display string; it is the state machine.
 *
 * Pure and free of storage: every value here is exactly what is already persisted on the Mac, so this
 * describes what is on disk rather than proposing a migration.
 */
declare const AMBIENT_DELIVERY_STATUSES: readonly ["pending_approval", "queued", "granted", "sending", "sent", "failed", "cancelled", "skipped", "dismissed"];
type AmbientDeliveryStatus = (typeof AMBIENT_DELIVERY_STATUSES)[number];
/** A persisted status, or undefined when the row predates this vocabulary or is corrupt. */
declare function parseAmbientDeliveryStatus(value: unknown): AmbientDeliveryStatus | undefined;
/**
 * States from which this device may serve a REPAIR - re-publish the control, re-send the bytes.
 *
 * Anything this device has already agreed to give that destination, whether or not the bytes made it.
 * `sent` and `failed` are the two that matter and the two a host is most likely to forget: the file
 * whose transfer finished is exactly the one a peer asks to repair when its own copy went missing, and
 * refusing it there is a file the receiver can never heal. Excluded, deliberately: `pending_approval`
 * (nobody has said yes), `queued` (not claimed yet), `cancelled` / `skipped` / `dismissed` (settled
 * against sending).
 */
declare function ambientDeliveryAllowsRepair(status: AmbientDeliveryStatus | undefined): boolean;
/** Only work that has not gone anywhere yet can be called off. */
declare function ambientDeliveryAllowsCancel(status: AmbientDeliveryStatus | undefined): boolean;
/** Only a failure can be retried; a cancellation is a decision, not a fault. */
declare function ambientDeliveryAllowsRetry(status: AmbientDeliveryStatus | undefined): boolean;
/** Only settled activity can be cleared away. */
declare function ambientDeliveryAllowsDismiss(status: AmbientDeliveryStatus | undefined): boolean;
/**
 * A state a later decision must not overwrite.
 *
 * The person's own choices, and policy's "no": re-deciding one of these is how a cancelled file
 * quietly starts sending again on the next reconnect.
 */
declare function ambientDeliverySettled(status: AmbientDeliveryStatus | undefined): boolean;

interface ReceiveCategoryDefinition {
    id: string;
    label: string;
    /** Phrased from the receiver's point of view: what arrives, not what leaves. */
    description: string;
    /** Entity names this category admits, for op-log traffic. Empty for file transfers. */
    entityIds: readonly string[];
    /** Shared-file kind this category admits, when it governs file transfers. */
    recordKind?: SharedFileKind;
    /**
     * Whether the Activity list shows this kind moving, or it travels unwatched.
     *
     * Not a second rule about what is allowed - every kind rides the same queue with the same
     * durability and the same gates. This only decides what the user is shown.
     */
    activity: SyncActivityVisibility;
    /** Required mesh records always arrive; only optional content gets a Receiving switch. */
    receive: "always" | "configurable";
}
/**
 * Everything a receiver can classify. The `receive` field says whether it is required mesh data or
 * an optional category that may appear in settings.
 *
 * Derived from the sharing catalogue rather than restated, so the two sides cannot drift apart.
 */
declare const SYNC_RECEIVE_CATEGORIES: readonly ReceiveCategoryDefinition[];
/** The only receive categories a host may render or persist as a refusal. */
declare const SYNC_CONFIGURABLE_RECEIVE_CATEGORIES: readonly ReceiveCategoryDefinition[];
/**
 * Whether Activity lists this category moving.
 *
 * Asked of the definition rather than matched against a list written in the projection, so adding a
 * kind cannot silently default into the file list. An id nothing defines is not shown: the queue
 * carries plenty the user never needs to watch, and inventing a row for something unrecognised is
 * how "where are my files" fills up with plumbing.
 */
declare function categoryShowsInActivity(categoryId: string | undefined): boolean;
/** Whether a shared-file kind belongs on Activity and in file-completion notifications. */
declare function sharedFileKindShowsInActivity(kind: SharedFileKind): boolean;
/** Rules for one paired device. Absent means "whatever the global rules say". */
interface DeviceReceiveRule {
    /** Take no optional content from this device. Required mesh records still arrive. */
    optionalEnabled?: boolean;
    /** Categories refused from this device specifically. */
    disabledCategories?: string[];
}
interface ReceivePolicy {
    /** Master switch for optional content. Required mesh records always arrive. */
    optionalEnabled: boolean;
    /** Categories refused from every device. */
    disabledCategories: string[];
    /** Per-device overrides, keyed by canonical installation id. */
    devices: Record<string, DeviceReceiveRule>;
}
/**
 * Accept what a paired device offers.
 *
 * Default-on because pairing already expressed the trust, and because the send side is what decides
 * whether sensitive categories (screenshots, downloads) leave in the first place - those default to
 * off there. A default-off receiver would instead mean sharing silently does nothing until the user
 * finds a second switch on the other device.
 */
declare const DEFAULT_RECEIVE_POLICY: ReceivePolicy;
/** The category an incoming op-log entity belongs to, or undefined when nothing governs it. */
declare function receiveCategoryForEntity(entity: string): string | undefined;
/** The category an incoming file belongs to, from the kind its sender declared. */
declare function receiveCategoryForSharedFileKind(kind: SharedFileKind | string | undefined): string | undefined;
/**
 * Does every declarable file kind have a category to be ruled by?
 *
 * Exported so a test can hold the line. The two callers used to paper over a gap with `?? "files"`, which
 * turned "this kind has no owner" into "this kind is a direct send" - silently, and wrongly. A total map
 * needs no fallback, and this is what keeps it total when someone adds the sixth kind.
 */
declare function receiveCategoriesCoverEveryFileKind(): readonly SharedFileKind[];
/**
 * Whether this device will take `categoryId` from `deviceId` right now.
 *
 * Required mesh records are admitted first. Optional-content precedence is then: global master,
 * device master, device category, and global category. A device rule can only be more restrictive in
 * practice because a globally disabled optional category stays off for every device.
 */
declare function acceptsIncoming(policy: ReceivePolicy, deviceId: string, categoryId: string | undefined): boolean;
/**
 * Which category an incoming transfer falls under, from what the sender declared.
 *
 * Classification lives here rather than in each host's sink factory: every platform receives the same
 * four kinds of transfer over the same protocol, and a host that classified a model as an ordinary
 * file would silently ignore the rule the user set.
 */
declare function receiveCategoryForTransfer(mimeType: string | undefined, metadata?: unknown): string;
interface SyncReceivingRow {
    id: string;
    label: string;
    description: string;
    /** Whether this category would be accepted in the scope being shown. */
    enabled: boolean;
}
interface SyncReceivingProjection {
    /** The optional-content switch at the top of the scope: global, or one peer. */
    optionalEnabled: boolean;
    /** Set when the projection is scoped to one peer. */
    deviceId?: string;
    categories: SyncReceivingRow[];
    /**
     * The count a user cannot get without counting switches, or EMPTY when there is nothing to add.
     *
     * All-on and all-off need no words: the switch already shows them, and "nothing is accepted" under
     * an off switch is the interface explaining itself. Hosts render this only when it is non-empty.
     */
    summary: string;
}
/**
 * What a receiving settings surface should draw, global or for one device.
 *
 * A projection rather than a list of booleans, so both platforms render the same rows in the same
 * order with the same copy - and so "is this on" is answered by the policy's precedence rules rather
 * than by each UI re-deriving them and getting the device-versus-global case subtly different.
 */
declare function projectSyncReceiving(policy: ReceivePolicy, deviceId?: string): SyncReceivingProjection;
interface InboundOpsAdmission {
    /** The message to apply, with refused records removed, or null when nothing survived. */
    message: unknown;
    refused: number;
    total: number;
}
/**
 * Filter an inbound op-log message against the receive policy, before anything is applied.
 *
 * This is the enforcement point for optional op-log records such as model settings. It belongs here
 * rather than in each host: an op that reaches an op-log is persisted AND replicated onward, so the
 * rule has to be identical on every platform or a refusal on one device is undone by another.
 *
 * Non-op traffic (sync_request, have) passes through untouched. Refusing it would strand the peer's
 * version vector and make it retry forever, instead of simply having nothing of its accepted.
 */
declare function admitInboundOps(policy: ReceivePolicy, deviceId: string, message: unknown): InboundOpsAdmission;
declare function withOptionalReceivingEnabled(policy: ReceivePolicy, enabled: boolean): ReceivePolicy;
declare function withReceiveCategory(policy: ReceivePolicy, categoryId: string, on: boolean): ReceivePolicy;
declare function withDeviceOptionalReceiving(policy: ReceivePolicy, deviceId: string, enabled: boolean): ReceivePolicy;
declare function withDeviceReceiveCategory(policy: ReceivePolicy, deviceId: string, categoryId: string, on: boolean): ReceivePolicy;
/** Drop a device's rules when it leaves the mesh, so a re-pair does not inherit an old refusal. */
declare function forgetDeviceReceiveRule(policy: ReceivePolicy, deviceId: string): ReceivePolicy;
/** Normalise anything read from disk or IPC. Never trust stored or renderer-supplied shape. */
declare function normalizeReceivePolicy(raw: unknown): ReceivePolicy;

declare const COMPLETED_TRANSFER_CONFIRMATION_MS = 5000;
declare const DEFAULT_COMPLETED_TRANSFER_HISTORY_LIMIT = 100;
declare const DEFAULT_LIVE_TRANSFER_ACTIVITY_LIMIT = 20;
interface CompletedTransferIdentity {
    requestId: string;
    deviceId: string;
    direction: "send" | "receive";
}
interface CompletedTransferRecord extends CompletedTransferIdentity {
    deviceName: string;
    fileName: string;
    bytesTransferred: number;
    totalBytes: number;
    /**
     * When this row reached a state it will never leave. Absent while it is still moving.
     *
     * Kept distinct from `updatedAt` because they answer different questions: this one is "when did it
     * finish", which only a terminal row can answer, and it is what the confirmation window counts from.
     */
    completedAt?: number;
    /** The last transition, terminal or not. Always set, and what the list is ordered by. */
    updatedAt: number;
    /** What it was, so a finished model transfer still reads as a model and not as a missing file. */
    mimeType?: string;
    /** Why it failed, carried so a retry can say what it is retrying. */
    error?: string;
    /**
     * What this row IS, as a receive-category id - the one taxonomy, not a second one.
     *
     * Deliberately supplied by the caller rather than derived from `mimeType` here. Every shared file
     * travels under one mime, so guessing from it would label a generated image as a plain file, which
     * is precisely the confusion `receiveCategoryForSharedFileKind` was written to end. Absent on rows
     * written before this field, and on paths not yet migrated.
     */
    kind?: string;
    /**
     * Where it is now. Absent means completed, because every row written before this existed was one.
     *
     * Failures used to be dropped on the floor here, and the consequence was not a missing log line: a
     * two-file vision model whose second file failed showed ONE completed file, no failure anywhere, and
     * a "0 failed" counter - so the transfer read as a success on the sending device while the receiver
     * called it interrupted. A failure that is not persisted stops existing the moment the view resets,
     * which is precisely when someone goes looking for it.
     *
     * The same argument applies to every state BEFORE the last one, which is why this is now the whole
     * lifecycle rather than the two terminal states. An item queued for a device that is switched off is
     * not "lost", it is "not yet" - but only if something durable is holding it. It was not: this store
     * refused every non-terminal status, so a restart erased the fact that anything was expected at all.
     */
    status?: CompletedTransferStatus;
}
/**
 * Where a transfer is, terminal or not.
 *
 * The SAME vocabulary the transfer manager already publishes, deliberately not a second list. A
 * separate enum here would need mapping at every boundary, and the two would drift the first time a
 * state was added to one of them. `FILE_TRANSFER_TERMINAL_STATUSES` stays the one owner of which of
 * these are final, so nothing below re-decides it.
 */
type CompletedTransferStatus = FileTransferStatus;
/** Whether a row has reached its last state. Retention and the confirmation window both ask this. */
declare const isTerminalTransferRecord: (record: Pick<CompletedTransferRecord, "status">) => boolean;
interface CompletedTransferHistoryAdapter {
    load(limit: number): Promise<readonly unknown[]>;
    upsert(record: CompletedTransferRecord): Promise<void>;
    delete(key: string): Promise<void>;
    prune(limit: number): Promise<void>;
}
interface CompletedTransferProjection {
    current: FileTransferProgress[];
    completed: CompletedTransferRecord[];
}
interface CompletedTransferHistoryOptions {
    adapter: CompletedTransferHistoryAdapter;
    maxItems?: number;
    confirmationMs?: number;
    now?: () => number;
}
declare const completedTransferKey: (identity: CompletedTransferIdentity) => string;
declare function parseCompletedTransferRecord(value: unknown): CompletedTransferRecord | null;
/**
 * Shared completed-transfer state machine.
 *
 * Hosts provide only persistence and live transport progress. This owner defines identity,
 * admission, deduplication, bounded retention, the five-second confirmation window, and the
 * live-versus-history projection.
 */
declare class CompletedTransferHistory {
    private readonly options;
    private readonly records;
    private readonly listeners;
    private readonly maxItems;
    private readonly confirmationMs;
    private readonly now;
    private loaded;
    private loadTask;
    private writeTask;
    private expiryTimer;
    constructor(options: CompletedTransferHistoryOptions);
    load(): Promise<void>;
    /**
     * Persist where a transfer is now, at ANY state.
     *
     * This used to accept only `completed` and `failed` and return early on everything else, which is
     * what made an in-flight transfer exist solely in memory. The consequence was not a cosmetic one:
     * an item queued for a device that was switched off left no trace, so a restart could not tell the
     * user it was still coming, and nothing was holding it to be retried.
     */
    record(progress: FileTransferProgress, deviceName: string): Promise<void>;
    /**
     * Write a row a caller has already built, through the same identity, trim and persist path.
     *
     * `record()` exists for callers holding a live `FileTransferProgress`. The queue also carries rows
     * that never were one - a file announced by its control while its bytes are still coming. Both go
     * through here so dedup, retention and the change notification cannot differ between them.
     */
    upsertRecord(candidate: CompletedTransferRecord): Promise<void>;
    /**
     * Give up on a row that has not finished, so the queue stops claiming the file is still owed.
     *
     * This exists because a durable row can OUTLIVE the transfer that made it. After a restart the
     * queue still says a file is coming, but the in-memory transfer it belonged to is gone - so the
     * host had nothing to cancel, and the Cancel button on the restored row reached nothing at all.
     * The row is durable, so the thing that ends it has to be durable too, and it belongs to whatever
     * owns the row rather than to a service that only remembers this session.
     *
     * Cancellation is a distinct shared terminal state, so every host presents the user's action as
     * Cancelled instead of reporting a transport failure.
     *
     * Returns false when there is nothing to end - no such row, or one that has already finished -
     * so a caller can fall through to whatever else owns the id rather than assume it acted.
     */
    cancel(identity: CompletedTransferIdentity): Promise<boolean>;
    /**
     * The history: rows that have finished.
     *
     * Deliberately unchanged in meaning. Before this store held non-terminal rows, every row was
     * terminal, so filtering here is what keeps every existing caller reading exactly what it read
     * before. Rows still moving are `pending()`.
     */
    list(): CompletedTransferRecord[];
    /** Rows that have not finished. The durable answer to "what is still coming". */
    pending(): CompletedTransferRecord[];
    project(liveProgress?: readonly FileTransferProgress[]): CompletedTransferProjection;
    dismiss(identity: CompletedTransferIdentity): Promise<boolean>;
    onChanged(listener: () => void): () => void;
    flush(): Promise<void>;
    dispose(): void;
    private loadFromAdapter;
    /**
     * Bound the history without ever dropping work that has not finished.
     *
     * The limit exists so a log does not grow forever, and a finished row is the only kind that is
     * safely forgettable. Trimming by recency alone would evict an item queued for a device that has
     * been offline a while - which is precisely the row the user is waiting on, deleted by the
     * mechanism meant to tidy up behind it.
     */
    private trimMemory;
    /**
     * Newest first, and deterministic when two rows share an instant.
     *
     * Three transfers finishing inside one millisecond is not a contrived case - a multi-file model
     * package does it every time. `updatedAt` alone leaves those tied, and a tied sort falls back to
     * whatever order the map happens to hold, so the list could reorder itself between two reads of
     * the same data. Reversing first makes the most recently WRITTEN row win a tie, which is the
     * order the user watched them happen in.
     */
    private sortedRecords;
    private queueWrite;
    private emitAndSchedule;
}
/**
 * Apply the retention limit to finished rows only, newest first.
 *
 * Exported so both the in-memory trim and a host's `prune` answer this the same way. A host that
 * wrote its own "delete all but the newest N" would delete queued work, and only on that platform.
 */
declare function keepWithinLimit(newestFirst: readonly CompletedTransferRecord[], maxItems: number): CompletedTransferRecord[];

/**
 * What the user may do to a row, decided from its state alone.
 *
 * One rule, in one place, because "can I retry this" is the kind of question a UI answers slightly
 * differently on each platform and then nobody can say which is right. A failed row can be retried;
 * a row still moving can be cancelled; a finished row can be cleared away. Nothing else.
 */
declare function queueItemCapabilities(record: Pick<CompletedTransferRecord, "status">): SyncActivityFact["capabilities"];
/**
 * What a host has actually WIRED for a row. Absent reads as "yes", because most rows support most
 * actions and only the exceptions are worth stating.
 *
 * Kept apart from the status rule because they answer different questions. The status says whether
 * the action makes SENSE - a finished transfer cannot be cancelled, whatever the host can do. The
 * wiring says whether pressing it reaches anything. Both must be true, and conflating them is what
 * produced buttons that threw: mobile advertised a retry it had no handler for, and both hosts
 * offered cancel on an ambient delivery whose bytes had already left.
 */
interface ActivityCapabilityWiring {
    retry?: boolean;
    cancel?: boolean;
    dismiss?: boolean;
}
/**
 * The ONE rule for what a user may do to anything on the activity list.
 *
 * A failed thing can be retried. A thing still moving can be cancelled. A finished thing can be
 * cleared away. Nothing else, and nowhere else - every surface that used to write its own version
 * of these three lines now calls this, so a seventh status or a changed rule lands everywhere at
 * once instead of in whichever copy someone remembered.
 */
declare function activityCapabilities(status: SyncActivityStatus, wiring?: ActivityCapabilityWiring): SyncActivityFact["capabilities"];
/**
 * What a user may do to an ambient delivery - a file this device offered to a peer.
 *
 * Cancel is narrower here than for a transfer, and that is a fact about deliveries rather than a
 * platform preference: once a delivery has been handed to the transport there is nothing left to
 * withdraw. Both hosts enforce exactly that and BOTH advertised something wider - desktop offered
 * dismiss on a delivery in flight (`Only completed queue activity can be dismissed.`), mobile
 * offered cancel on one already transferring, where `cancelPending` returns without acting. One
 * rule, read by both, so the buttons cannot promise more than the services below them do.
 */
declare const ambientDeliveryCapabilities: (status: SyncActivityStatus) => SyncActivityFact["capabilities"];
/**
 * Whether this row belongs in Activity at all.
 *
 * Everything rides the queue - copied text, chats, model settings - but Activity is the list for
 * things whose BYTES the user is waiting on. The answer comes from the category definition, so a
 * kind is never shown or hidden by a list maintained here.
 *
 * A row with no `kind` is from a path not yet migrated, or from a build before the field existed.
 * Those are shown, because every row this store held before this change WAS a file transfer -
 * hiding them would empty the user's history on upgrade.
 */
declare function queueItemShowsInActivity(record: Pick<CompletedTransferRecord, "kind" | "mimeType">): boolean;
interface QueueActivityInput {
    rows: readonly CompletedTransferRecord[];
    /** This device's own id, so a row it originated is attributed to it rather than to the peer. */
    localDeviceId?: string;
    /** Names for peers, so a row reads as a device rather than an id. */
    peerNameByDeviceId?: Readonly<Record<string, string | undefined>>;
}
/**
 * Turn durable queue rows into the facts the Activity projection already consumes.
 *
 * Deliberately produces `SyncActivityFact[]` rather than a new shape: the presentation rules -
 * phases, percentages, labels, the file card - are already written once in `projectSyncActivity`,
 * and a second projection beside it would be the same duplication in a new coat.
 */
declare function queueActivityFacts(input: QueueActivityInput): SyncActivityFact[];
/**
 * What a peer is called when its name cannot be resolved right now.
 *
 * Here rather than in each host because it is written INTO durable rows: desktop kept one constant,
 * mobile wrote the literal in two files, and the result was 87 stored rows reading "Paired device"
 * on one platform while the other had a real name for the same device. One spelling, one owner.
 */
declare const UNKNOWN_PAIRED_DEVICE_NAME = "Paired device";
/**
 * The durable rows, with live byte counts laid over the ones currently moving.
 *
 * Both are needed and neither is redundant. The row is the truth about WHETHER something is owed -
 * it survives a restart, which is the whole point. Live progress is the truth about HOW FAR it has
 * got right now, because a durable row is written on state changes, not on every chunk.
 *
 * The rule is one line and it lives here: while a transfer is in flight its live report wins; once
 * it is finished the durable row wins. Each host deciding that for itself is what produced two
 * screens that disagreed about the same transfer.
 */
declare function queueActivityFactsWithProgress(input: {
    rows: readonly CompletedTransferRecord[];
    live: readonly FileTransferProgress[];
    localDeviceId?: string;
    localDeviceName?: string;
    peerNameByDeviceId?: Readonly<Record<string, string | undefined>>;
    now: number;
    /**
     * Whether this host can re-run a LIVE transfer that failed. Capability, not preference.
     *
     * The two hosts genuinely differ: desktop's activity row can re-dispatch a failed transfer, and
     * mobile's cannot - it has a cancel and a dismiss for that source and nothing else. Advertising
     * retry where nothing can perform it produces a button that throws when pressed, which is how this
     * surfaced. Reported as data so the rule stays one rule, rather than a branch on the platform.
     */
    canRetryLiveTransfer?: boolean;
}): SyncActivityFact[];
/**
 * The minimum an item needs to be a row the user can read.
 *
 * Structural rather than tied to `SharedFileDescriptor`, because a knowledge document, a model
 * package and a shared file are all items on the same queue and only one of them is a shared file.
 * Size and mime are optional: a document control carries neither, and a row with no size is honest
 * about that rather than claiming zero.
 */
interface QueueItemDescriptor {
    syncId: string;
    name: string;
    mimeType?: string;
    fileSize?: number;
}
/**
 * The category a shared file belongs to, total by construction.
 *
 * `receiveCategoriesCoverEveryFileKind` already guarantees every kind has an owner, so the fallback
 * here is unreachable rather than a papering-over - it exists because the map returns `undefined`
 * for a string TypeScript cannot narrow, not because a kind is allowed to have no category.
 */
/**
 * The queue kind for the non-file item types, named once rather than spelled at each call site.
 *
 * They are ids from `SYNC_RECEIVE_CATEGORIES`, so a typo here would silently produce a row that no
 * category governs - shown or hidden by accident rather than by decision.
 */
declare const KNOWLEDGE_DOCUMENT_QUEUE_KIND = "projects";
declare const MODEL_QUEUE_KIND = "models";
declare const CLIPBOARD_QUEUE_KIND = "clipboard";
declare const CHAT_QUEUE_KIND = "chats";
declare const sharedFileQueueKind: (file: SharedFileDescriptor) => string;
interface IncomingFileQueueRowInput {
    item: QueueItemDescriptor;
    /** The portable record type used by the transfer protocol identity. */
    activityKind: ControlledFileActivityKind;
    /** Which receive category this is, from the one taxonomy. Never guessed from the mime. */
    kind: string;
    /** What this owner just decided about the file. */
    result: ControlledFileSyncResult;
    /** The peer this file is coming FROM, and what to call it on screen. */
    peerDeviceId: string;
    peerDeviceName: string;
    /** This device is the sender's destination, so both ends use it to derive the same request id. */
    receivingDeviceId: string;
    now: number;
    /** How much is durably on disk, when the host knows. Absent reads as none yet. */
    bytesTransferred?: number;
}
/**
 * The durable row for a file this device is expecting, or `null` when there is nothing to record.
 *
 * In shared rather than in each host because it decides three things a host must not decide for
 * itself: the row's identity, its state, and its kind. Two hosts answering those separately is how
 * the same transfer came to read as delivered on one device and missing on the other.
 *
 * `remove` is returned to the caller as `null` with the result still readable, so a host deletes the
 * row rather than writing a discarded one. That distinction is why this returns a row OR a removal
 * rather than an optional row.
 */
declare function incomingFileQueueRow(input: IncomingFileQueueRowInput): {
    action: "write";
    record: CompletedTransferRecord;
} | {
    action: "remove";
    identity: CompletedTransferIdentity;
} | null;
/**
 * The durable row for a file this device is SENDING.
 *
 * The mirror of `incomingFileQueueRow`, and the half that did not exist at all. A send lived in an
 * in-memory queue and a fire-and-forget promise, so a file offered to a device that was switched off
 * was not "not yet" - it was gone, with nothing left to retry from and nothing to show the user.
 *
 * Same identity rule as the receive side, so the two ends of one transfer are the same row id on
 * both machines. That is what lets a peer's report update the sender's row instead of duplicating it.
 */
declare function outgoingFileQueueRow(input: {
    item: QueueItemDescriptor;
    /** Which receive category this is, from the one taxonomy. */
    kind: string;
    peerDeviceId: string;
    peerDeviceName: string;
    status: FileTransferStatus;
    now: number;
    bytesTransferred?: number;
    error?: string;
}): CompletedTransferRecord;
/**
 * How many rows are still owed to a peer, so a device row can say "3 waiting" without counting.
 *
 * Reads the same terminal rule as everything else rather than testing for two status strings, which
 * is the kind of copy that survives a seventh state being added and quietly starts lying.
 */
declare function queuedCountByDevice(rows: readonly CompletedTransferRecord[]): Map<string, number>;

declare const CHAT_STREAM_CHANNEL = "chat-stream";
/** Frames larger than this are dropped rather than trusted. */
declare const MAX_CHAT_STREAM_CONTENT_BYTES: number;
/** Tool state is bounded independently from answer text before it crosses the mesh. */
declare const MAX_CHAT_STREAM_TOOLS = 16;
declare const MAX_CHAT_STREAM_TOOL_NAME_BYTES = 128;
declare const MAX_CHAT_STREAM_TOOL_RESULT_BYTES: number;
/** A preview with no new frame for this long is treated as abandoned. */
declare const CHAT_STREAM_STALE_MS = 20000;
/** Refresh an open preview before the receiver can mistake a slow model pass for a dead sender. */
declare const CHAT_STREAM_KEEPALIVE_MS = 10000;
/**
 * How long a finished preview keeps rendering while its durable op is still in flight.
 *
 * The op normally lands within milliseconds. This only bounds the case where it never arrives at all
 * (chat sync off on this device, peer dropped after the last frame), so the preview does not sit
 * there forever pretending to be a message.
 */
declare const CHAT_STREAM_SETTLE_MS = 10000;
/** What a terminal frame means for the live preview already shown on another device. */
type ChatStreamCompletion = "record_pending" | "discarded";
/**
 * The one portable lifecycle for a reply that is forming now.
 *
 * Hosts report their local state through these phases and render received previews from the same
 * values. The transfer queue is deliberately not involved: this state is ephemeral and belongs to
 * the live chat turn, while the completed message still converges through the durable op-log.
 */
type ChatStreamPhase = "waiting" | "thinking" | "answering"
/**
 * The TEXT model is being loaded before a word can be generated.
 *
 * Its image counterpart existed from the start; this one did not, so a phone loading a 2B model
 * had no phase to send and fell through to `waiting`. Every paired device therefore showed
 * "Preparing reply..." for the tens of seconds the phone spent saying "Loading Qwen3.5 2B" - the
 * one part of a slow reply the user most needs explained.
 */
 | "loading_model" | "loading_image_model" | "generating_image" | "loading_video_model" | "generating_video";
interface ChatStreamProgress {
    current: number;
    total: number;
}
/** One tool in the live reply. The durable message remains the long-term owner. */
interface ChatStreamTool {
    name: string;
    status: "running" | "completed" | "failed" | "pending";
    result?: string;
}
type ChatStreamToolResultStatus = Exclude<ChatStreamTool["status"], "running">;
/** Start a tool without waiting for its result. Pure so every host follows the same lifecycle. */
declare function startChatStreamTool(tools: readonly ChatStreamTool[] | undefined, name: string): ChatStreamTool[];
/** Complete the newest matching live tool, or append it when its start frame was missed. */
declare function completeChatStreamTool(tools: readonly ChatStreamTool[] | undefined, name: string, result: string, status?: ChatStreamToolResultStatus): ChatStreamTool[];
/** Shared copy for a phase that has no answer text of its own. */
declare function chatStreamPhaseLabel(phase: ChatStreamPhase, progress?: ChatStreamProgress): string | null;
/**
 * What a device is doing, in the only terms the mesh needs.
 *
 * Hosts report FACTS; this file decides what they mean. Both callers used to decide for themselves,
 * inline and separately, which is why the text path could ship without a loading phase while the
 * image path had had one from the start: nothing put the two answers side by side.
 */
type ChatStreamWork = {
    kind: "image";
    stage: "enhancing" | "loading" | "generating";
} | {
    kind: "video";
    stage: "enhancing" | "loading" | "generating";
} | {
    kind: "text";
    modelLoading: boolean;
    reasoning?: string;
    content: string;
    thinking: boolean;
};
/**
 * The one place a phase is decided.
 *
 * Adding a phase is now a change to this function and the vocabulary above it - not a hunt through
 * every host for the branch that happens to produce frames.
 */
declare function chatStreamPhaseFor(work: ChatStreamWork): ChatStreamPhase;
/**
 * Is this phase MACHINERY the user is waiting on, rather than a reply being written?
 *
 * These render as a status line beside whatever text has arrived - never instead of it, which is why
 * `waiting` is NOT one of them: waiting has no text by definition and draws its own loader.
 *
 * One question, asked instead of listed. Every surface kept its own copy of these names - the phone
 * did it three times in a single function - so adding `loading_model` meant finding each list, and
 * missing one drew an empty bubble where a status line belonged.
 */
declare function chatStreamPhaseIsStatus(phase: ChatStreamPhase): boolean;
interface ChatStreamFrame {
    conversationId: string;
    messageId: string;
    /**
     * Monotonic per message, so a late or duplicated frame cannot rewind the text.
     *
     * Transport delivers in order today, but a preview that flickers backwards is worse than one
     * that misses an intermediate frame, so ordering is enforced here rather than assumed.
     */
    seq: number;
    /** The answer so far, cumulative - not a delta, so a dropped frame self-heals. */
    content: string;
    /** Reasoning so far, for models that stream it on a separate channel. */
    reasoning?: string;
    /** Current lifecycle phase. Optional on the wire so older mesh builds remain admissible. */
    phase?: ChatStreamPhase;
    /** Optional bounded progress for long-running phases. */
    progress?: ChatStreamProgress;
    /** Tool calls completed or still running in this reply, in display order. */
    tools?: ChatStreamTool[];
    /**
     * Final frame for this reply, carrying the complete text.
     *
     * It carries content like any other frame rather than being an empty marker, so the last tokens
     * can never be stranded by the send throttle: whatever the receiver missed, this frame supplies.
     */
    done: boolean;
    /**
     * A completed reply keeps rendering until its durable record arrives. Cancelled or failed work
     * has no record coming, so receivers remove it as soon as this frame arrives.
     * Missing means `record_pending` for an older sender.
     */
    completion?: ChatStreamCompletion;
}
interface ChatStreamPreview {
    conversationId: string;
    messageId: string;
    content: string;
    reasoning?: string;
    /** Optional only for in-memory snapshots created by older hosts; coordinators always set it. */
    phase?: ChatStreamPhase;
    progress?: ChatStreamProgress;
    tools?: ChatStreamTool[];
    seq: number;
    /** Which device is generating, so the UI can attribute it. */
    deviceId: string;
    updatedAt: number;
    /**
     * The sender finished. The text is final and the durable op is on its way.
     *
     * The preview deliberately keeps rendering until that op lands (see `noteDurableRecord`). Deleting
     * it here would withdraw a finished answer from the screen and put it back seconds later, which
     * reads as the message being lost.
     */
    complete: boolean;
    /** A discarded preview remains internally as an ordering tombstone, but is not rendered. */
    completion?: ChatStreamCompletion;
}
/**
 * Whether a live preview contains a message body that a chat surface should render.
 *
 * Image lifecycle frames often contain only a phase and progress. They still need a status row,
 * but rendering an assistant bubble for their empty content creates a blank message on receivers.
 */
declare function chatStreamPreviewHasMessageBody(preview: Pick<ChatStreamPreview, "content" | "reasoning">): boolean;
/**
 * One row to append to a conversation for a peer's live reply.
 *
 * The rule for turning previews into rows lives here rather than in each app: which previews belong
 * to the open conversation, in what order, and under what stable id. Two platforms inventing that
 * separately is how they end up disagreeing about whether a reply is visible.
 */
interface ChatStreamPreviewRow {
    /** Stable across frames, so the row updates in place instead of remounting per token. */
    id: string;
    messageId: string;
    content: string;
    reasoning?: string;
    phase: ChatStreamPhase;
    progress?: ChatStreamProgress;
    tools?: ChatStreamTool[];
    /** Which device is generating it, for attribution. */
    deviceId: string;
}
/** Has this preview outlived the time it is allowed to stand in for a message? */
declare function chatStreamPreviewExpired(preview: ChatStreamPreview, now: number): boolean;
declare function chatStreamPreviewRows(previews: readonly ChatStreamPreview[] | undefined, conversationId: string | null | undefined, 
/**
 * When the rows are being built, so a preview that has outlived its hold is not drawn.
 *
 * Expiry used to be applied only when a preview was PUBLISHED, and publishing only happens when a
 * frame arrives - so a stream that went quiet left its last preview in place forever, rendering
 * beside the durable message that replaced it. The same answer, twice, until the app restarted.
 */
now?: number): ChatStreamPreviewRow[];
/** Admit a peer-controlled frame without trusting its shape. */
declare function isChatStreamFrame(value: unknown): value is ChatStreamFrame;
interface ChatStreamCoordinatorOptions {
    now: () => number;
    /** Notified whenever the visible set of previews changes. */
    onChange?: (previews: readonly ChatStreamPreview[]) => void;
    staleMs?: number;
    settleMs?: number;
}
/**
 * Tracks the live previews arriving from peers.
 *
 * Owns exactly one thing: which in-progress replies a peer is currently showing us, and what text
 * each has so far. It never touches durable chat state - the host renders these alongside its real
 * messages and drops them when the op arrives.
 */
declare class ChatStreamCoordinator {
    private readonly options;
    private readonly previews;
    private readonly staleMs;
    private readonly settleMs;
    constructor(options: ChatStreamCoordinatorOptions);
    /**
     * Apply a frame from a peer. Returns true when the visible previews changed.
     *
     * A `done` frame does NOT retire the preview - it finalises its text and marks it complete. The
     * preview is only dropped once the durable record actually exists (`noteDurableRecord`), because
     * the op arrives strictly after the frame: retiring on `done` would blank the answer and then
     * re-show it, which is exactly what "the message disappeared" looks like.
     */
    accept(deviceId: string, frame: unknown): boolean;
    /**
     * A durable message landed for this conversation: retire any finished preview it replaces.
     *
     * Scoped two ways. Finished previews only - a peer still generating keeps its live preview, since
     * the arriving op is not that reply's record. And, when the record's origin device is known, only
     * that device's previews: another peer's finished reply is waiting for its own op, and dropping it
     * here would blank a message that has not arrived yet.
     */
    noteDurableRecord(conversationId: string, deviceId?: string, messageId?: string): boolean;
    /**
     * A local resend/regenerate replaced this conversation's reply, so drop every preview it holds now.
     *
     * Unlike noteDurableRecord (which waits for the op and only retires the reply it replaces), this is
     * the explicit user action "redo this turn": the reply on screen is being superseded, so it must go
     * immediately whether or not its durable op has landed. The caller also tombstones each preview's
     * record, so the origin's op cannot re-materialise the reply after it is gone.
     */
    discardConversation(conversationId: string): boolean;
    /** Previews for one conversation, excluding any that went quiet. */
    forConversation(conversationId: string): readonly ChatStreamPreview[];
    /** Drop previews whose sender stopped mid-reply. Returns true when something was removed. */
    expireStale(): boolean;
    /** Forget everything from a device that disconnected or lost trust. */
    forgetDevice(deviceId: string): boolean;
    private active;
    /**
     * A finished preview is held only long enough for its op to arrive; a live one is held for as long
     * as a slow model might plausibly still be thinking.
     */
    private expired;
    private key;
    private publish;
}
interface ChatStreamSenderOptions {
    /** Cumulative text is resent, so frames can be coalesced; ~10/s reads as smooth. */
    minIntervalMs?: number;
    now: () => number;
    send: (frame: ChatStreamFrame) => void;
}
/**
 * Throttles outgoing frames for one generating reply.
 *
 * A token-per-frame stream would put thousands of tiny messages on the socket and compete with
 * real transfers for the same connection. Because frames carry cumulative text, dropping the
 * intermediate ones costs nothing: the next frame is still correct on its own.
 */
declare class ChatStreamSender {
    private readonly conversationId;
    private readonly messageId;
    private readonly options;
    private seq;
    private lastSentAt;
    private flushTimer;
    private pending;
    private latest;
    private readonly minIntervalMs;
    constructor(conversationId: string, messageId: string, options: ChatStreamSenderOptions);
    /** Offer the latest cumulative text. Sends now, or holds it for the next window. */
    push(content: string, reasoning: string | undefined, phase: ChatStreamPhase, progress?: ChatStreamProgress, tools?: ChatStreamTool[]): void;
    /** Whether any frame has been sent for this reply. */
    started(): boolean;
    /** Send whatever is held. Hosts call this on a timer so a final partial frame is not stranded. */
    flush(): void;
    /** Resend the current state while a model or tool is working without producing new output. */
    keepAlive(): void;
    /**
     * Close the stream, handing the peer the final text.
     *
     * Carries `latest` rather than nothing: the throttle may have swallowed the last push, and this is
     * the frame that guarantees the receiver ends up with the whole reply. Always sent, even when
     * nothing was streamed, otherwise a peer that saw frames would hold a preview until it went stale.
     */
    complete(completion?: ChatStreamCompletion): void;
}

/**
 * What this device is generating right now, or null when it is generating nothing.
 *
 * ONE input, deliberately. Hosts route every path that changes streaming state - first token,
 * reasoning token, a tool call resetting the buffer, completion, cancellation, error - through this
 * single call, so a path cannot be "forgotten" and quietly stop streaming half way. If a host had to
 * remember to call `begin`/`update`/`end` separately, the tool-using path would be wrong again.
 */
interface ChatStreamLocalSnapshot {
    conversationId: string;
    /** The reply so far, cumulative. */
    content: string;
    reasoning?: string;
    /** Current lifecycle phase. Older hosts may omit it; the orchestrator derives a safe fallback. */
    phase?: ChatStreamPhase;
    /** Optional progress keeps a long-running phase fresh without putting status copy in content. */
    progress?: ChatStreamProgress;
    /** Tool calls already started in this reply. The durable message remains authoritative. */
    tools?: ChatStreamTool[];
    /**
     * The durable id this reply will be stored under, when the host can already name it.
     *
     * This is what lets the RECEIVER retire its preview the instant the record lands. The frame id used
     * to be minted per generation, so it could never equal the id the durable op arrived under - the
     * exact-match retirement was dead code, and a preview was only dropped once it had been marked
     * complete. When the op beat the final frame (they travel on different channels) nothing retired it,
     * and the same answer stood on screen twice until the settle window expired.
     *
     * Optional because not every stream becomes a record: a cancelled or failed turn never inserts a
     * row, so there is genuinely no id to give. Hosts that CAN name it must, and the orchestrator says
     * so in the log when they do not, rather than quietly falling back to the racy path.
     */
    messageId?: string;
}
/** One explicit end for one local stream. Null remains the legacy "complete every open stream". */
interface ChatStreamLocalTerminal {
    conversationId: string;
    completion: ChatStreamCompletion;
}
type ChatStreamLocalState = ChatStreamLocalSnapshot | ChatStreamLocalTerminal | null;
/** Everything the orchestrator needs from its host. Nothing else is platform-specific. */
interface ChatStreamHost {
    now(): number;
    /** Ids for one generation's frames. Never persisted, so any unique string will do. */
    uuid(): string;
    /** Deliver one frame. Returns whether the transport took it. */
    send(deviceId: string, frame: ChatStreamFrame): boolean;
    connectedDeviceIds(): readonly string[];
    /**
     * May live chat text leave this device at all?
     *
     * The same preference that gates durable chat sync. A live preview IS chat content, so a user who
     * stopped sharing chats must not have it leak out anyway through the faster channel.
     */
    canSend(): boolean;
    /** May a live preview from this peer be shown? The receive-side rule for chats. */
    canReceive(deviceId: string): boolean;
    onPreviewsChanged(previews: readonly ChatStreamPreview[]): void;
    /** Counts and lengths only - never the text being streamed. */
    log?(message: string): void;
}
declare class ChatStreamOrchestrator {
    private readonly host;
    private readonly coordinator;
    private readonly senders;
    private readonly lastObserved;
    private previewList;
    private loggedSendBlocked;
    constructor(host: ChatStreamHost);
    /** The previews currently worth drawing. */
    previews(): readonly ChatStreamPreview[];
    /**
     * Report this device's streaming state. Safe to call on every token and every state change.
     *
     * Idempotent by construction: pushing the same cumulative text twice sends at most one extra
     * frame, and `null` twice completes once.
     */
    observeLocalStream(state: ChatStreamLocalState): void;
    /** A frame arrived from a peer. Returns whether the visible previews changed. */
    acceptFrame(deviceId: string, frame: unknown): boolean;
    /**
     * The durable message for a conversation landed, so any finished preview it replaces can go.
     *
     * Hosts call this from wherever chat records are applied, passing the record's origin device when
     * they know it. Until it fires, a finished preview keeps rendering - which is why the answer no
     * longer blinks out on completion and back in when the op arrives.
     */
    noteDurableRecord(conversationId: string, deviceId?: string, messageId?: string): void;
    /**
     * A local resend/regenerate for this conversation replaced its reply: drop every live preview it
     * holds. The record layer tombstones the durable message separately, so the reply cannot return.
     */
    discardConversation(conversationId: string): boolean;
    /** A peer went away: drop its half-written replies rather than leave them frozen on screen. */
    forgetDevice(deviceId: string): void;
    /** Drop previews whose sender went quiet. Hosts may call this on a timer; optional. */
    expireStale(): void;
    /** Keep a valid live preview visible while the model is busy but produces no new stream chunk. */
    keepAlive(): void;
    /** Close every open stream. Called on shutdown so peers do not hold previews until they rot. */
    stop(): void;
    private completeAll;
    private complete;
    private senderFor;
    private broadcast;
    private publish;
}

/**
 * The content identity of a file that arrived from the mesh, so no watcher shares it back.
 *
 * Name and size, because that is all both sides can agree on: the file the Mac saves out of Off Grid
 * is a COPY - different inode, different SAF id, different mtime - so the per-source key cannot
 * recognise it. Without this, saving a received file into a watched folder set to Auto sends it back
 * with a fresh syncId, and the device that sent it gets its own file returned as something new.
 */
declare function ambientDirectoryContentKey(input: {
    name: string;
    fileSize: number;
}): string;
declare function ambientDirectorySourceKey(input: {
    kind: AmbientDirectorySourceKind;
    sourceId: string;
    fileSize: number;
    modifiedAt: number;
}): string;
declare function admitAmbientDirectoryCandidate(kind: AmbientDirectorySourceKind, candidate: Pick<AmbientDirectoryCandidate<unknown>, "name" | "sourceId" | "fileSize" | "modifiedAt" | "arrivalAt">): boolean;

type AmbientDirectorySourceKind = Extract<SharedFileDescriptor["kind"], "screenshot" | "download">;
type AmbientDirectoryScanReason = "start" | "foreground" | "manual" | "watch";
type AmbientDirectorySourceState = "unsupported" | "unconfigured" | "idle" | "scanning" | "failed";
interface AmbientDirectoryCandidate<TValue> {
    /**
     * Stable identity inside the selected directory, such as a relative path or
     * platform document identifier. The shared owner combines this with the
     * factual size and modification time before deduping.
     */
    sourceId: string;
    name: string;
    mimeType: string;
    fileSize: number;
    createdAt: string;
    /**
     * When this directory entry arrived on this device.
     *
     * A copied or downloaded file can preserve an old modification date. Hosts that can observe the
     * local entry change supply this separately so the opt-in watermark still recognises it as new.
     */
    arrivalAt?: number;
    modifiedAt: number;
    value: TValue;
    width?: number;
    height?: number;
    durationSeconds?: number;
    metadataJson?: string;
}
interface AmbientDirectorySeenRecord {
    sourceKey: string;
    syncId: string;
    ingestedAt: number;
}
/**
 * How THIS host gets at the folder, in the user's words.
 *
 * A folder grant is the assumption everywhere else, and where it holds none of this is needed. But
 * Android cannot grant the Download directory at all, so there the same source is read through a
 * media permission: no picker appears, and a button that says "Choose folder" is a lie - the user
 * taps it, no folder is ever chosen, and the source silently reports itself configured.
 *
 * So access is DATA the adapter reports, not a platform check in the UI, and the words follow it.
 */
interface AmbientDirectoryAccessCopy {
    /** What the configure action is about to ask for. Defaults to choosing a folder. */
    configureLabel?: string;
    /** What is watched once access is held. */
    description?: string;
    /** What this access CANNOT see, said plainly rather than appearing to share everything. */
    limitation?: string;
    /** A further grant that removes that limitation, when the host can ask for one. */
    upgrade?: {
        label: string;
        description?: string;
    };
}
interface AmbientDirectorySourceAdapter<TGrant, TValue, TStaged> {
    supported: boolean;
    loadGrant(): Promise<TGrant | undefined>;
    saveGrant(grant: TGrant): Promise<void>;
    clearGrant(): Promise<void>;
    authorize(): Promise<TGrant | undefined>;
    /** Read on every snapshot, because a grant the user just gave changes what these words should say. */
    access?(): AmbientDirectoryAccessCopy | undefined;
    /** Ask for the wider access named in `access().upgrade`. */
    upgrade?(): Promise<void>;
    enumerate(grant: TGrant): Promise<readonly AmbientDirectoryCandidate<TValue>[]>;
    stage(grant: TGrant, candidate: AmbientDirectoryCandidate<TValue>): Promise<TStaged>;
    observe?(grant: TGrant, onChanged: () => void): (() => void) | Promise<() => void>;
    unsupportedIssue?: string;
}
interface AmbientDirectorySeenPersistence {
    load(): Promise<unknown[]>;
    save(records: readonly AmbientDirectorySeenRecord[]): Promise<void>;
    /**
     * The moment sharing was turned on, if this host can remember one.
     *
     * Per-file records alone cannot express "everything before now is old news" on a folder with
     * thousands of files in it: the history is capped, so the oldest records fall off the end and the
     * files they stood for come back as new. A watermark is one number and cannot be evicted, so a
     * folder with ten years of downloads in it stays quiet.
     */
    loadWatermark?(): Promise<number | undefined>;
    saveWatermark?(value: number): Promise<void>;
}
interface AmbientDirectorySourceSnapshot {
    kind: AmbientDirectorySourceKind;
    state: AmbientDirectorySourceState;
    supported: boolean;
    configured: boolean;
    lastScanReason?: AmbientDirectoryScanReason;
    lastScannedAt?: number;
    /**
     * A problem with the SOURCE itself: no access, or the folder could not be read. Never a single
     * file's problem - one unusable file is counted in `skipped`, because a source that reports itself
     * broken because of one empty download reads as broken when it is working.
     */
    issue?: string;
    /** Items the last scan could not take, so the count is visible without pretending the source failed. */
    skipped?: number;
    copy: {
        title: "Downloads folder" | "Screenshots folder";
        description: string;
        /** What the access this host holds cannot see. Shown once configured, so it is never a surprise. */
        limitation?: string;
    };
    actions: {
        /** The label follows the access the host reports: a folder to pick, or a permission to give. */
        configure: SyncControlAction & {
            label: string;
        };
        rescan: SyncControlAction & {
            label: "Scan now";
        };
        remove: SyncControlAction & {
            label: "Stop watching";
        };
        /** Present only where the host has wider access to offer. */
        upgrade?: SyncControlAction & {
            label: string;
        };
    };
}
interface AmbientDirectorySourceOptions<TGrant, TValue, TStaged> {
    kind: AmbientDirectorySourceKind;
    adapter: AmbientDirectorySourceAdapter<TGrant, TValue, TStaged>;
    persistence: AmbientDirectorySeenPersistence;
    generateId(): string;
    ingest(descriptor: SharedFileDescriptor, staged: TStaged): Promise<void>;
    onChanged?(snapshot: AmbientDirectorySourceSnapshot): void;
    now?: () => number;
    completedFileSettleMs?: number;
    historyLimit?: number;
}
declare class AmbientDirectorySource<TGrant, TValue, TStaged> {
    private readonly options;
    private readonly now;
    private readonly completedFileSettleMs;
    private readonly historyLimit;
    private grant?;
    private state;
    private issue?;
    /** Items the last scan could not take. Reset when a scan starts, so it describes that scan. */
    private skipped;
    /** Content keys of files this device received FROM the mesh, which must never be shared back. */
    private readonly fromMesh;
    private lastScanReason?;
    private lastScannedAt?;
    private seen;
    /** Nothing modified at or before this moment is an arrival. Set when watching starts. */
    private since?;
    /** True only between drawing the opt-in line and the first scan after it. See timestampTolerance. */
    private atOptInBoundary;
    private initialized;
    private scanPromise?;
    private queuedReason?;
    private stopObserving?;
    private settleTimer?;
    constructor(options: AmbientDirectorySourceOptions<TGrant, TValue, TStaged>);
    snapshot(): AmbientDirectorySourceSnapshot;
    /**
     * Take the wider access the host offered, then look again with it.
     *
     * The scan matters: the whole point of asking is that the folder holds files the narrower access
     * could not see, and they should appear without the user hunting for a Scan now button.
     */
    upgrade(): Promise<AmbientDirectorySourceSnapshot>;
    start(): Promise<AmbientDirectorySourceSnapshot>;
    configure(): Promise<AmbientDirectorySourceSnapshot>;
    remove(): Promise<AmbientDirectorySourceSnapshot>;
    foreground(): Promise<AmbientDirectorySourceSnapshot>;
    rescan(): Promise<AmbientDirectorySourceSnapshot>;
    /** A new sharing choice starts at this moment, without revisiting files from the old choice. */
    beginFromNow(): Promise<AmbientDirectorySourceSnapshot>;
    scan(reason: AmbientDirectoryScanReason): Promise<AmbientDirectorySourceSnapshot>;
    private drainScans;
    stop(): void;
    /**
     * A file this device received from a paired device.
     *
     * Told to the source rather than inferred, because only the host knows a file came off the mesh.
     * From then on a watcher that meets the same name and size treats it as already handled, so saving
     * a received file into a watched folder cannot bounce it back to the device that sent it.
     */
    noteReceivedFromMesh(file: {
        name: string;
        fileSize: number;
    }): void;
    private performScan;
    /**
     * How far behind the line a file may be stamped and still count as an arrival.
     *
     * Only at the opt-in boundary. The tolerance exists because a file created moments AFTER the user
     * turned sharing on can be stamped a little before it - Linux ctime and Android MediaStore round
     * behind Date.now() - and the baseline's own source keys are what stop it re-taking files that were
     * genuinely already there.
     *
     * Those keys are bounded and evict; the watermark is one number and does not. So on a later launch
     * the tolerance would be the ONLY gate, and it would hand back every file stamped within two
     * seconds of the line, every time the app opened. A file that old is history, not a rounding
     * artefact: past the boundary the line is exact.
     */
    private timestampTolerance;
    private baseline;
    private bindObserver;
    private clearObserver;
    private scheduleSettleScan;
    private persistSeen;
    private publish;
}

/**
 * Sending a model, as a thing that exists.
 *
 * It used to be a function call: you tapped Send, bytes moved, and nothing anywhere owned the fact
 * that a transfer was happening. So every surface guessed - the sheet inferred progress from
 * whatever was in flight to that device, the receiving phone showed nothing at all until the file
 * landed, and closing the app lost the transfer with no record that it had ever started.
 *
 * A job is that missing noun. It is created the moment the user asks, it is the only thing any
 * surface reads, and it ends in a state a person can act on. The rules live here because they are
 * the same on every platform; hosts supply storage and the bytes.
 */
type ModelTransferPhase = "queued" | "preparing" | "offering" | "transferring" | "verifying" | "installing" | "completed" | "failed" | "cancelled";
interface ModelTransferJob {
    id: string;
    direction: "send" | "receive";
    /** The other device. */
    peerDeviceId: string;
    peerName?: string;
    peerPlatform?: DevicePlatform;
    /** The model as a person names it, plus the id that installs it. */
    modelId: string;
    /** The id selected in the sender UI, before package preparation resolves an exact variant id. */
    requestedModelId?: string;
    modelName: string;
    /** Every file of the package, so a vision model is ONE job rather than two transfers. */
    fileCount: number;
    bytesTotal: number;
    bytesTransferred: number;
    phase: ModelTransferPhase;
    error?: string;
    startedAt: number;
    /** First moment bytes started moving. Set once by the job owner. */
    transferStartedAt?: number;
    /** Bytes already present when this attempt started or resumed. */
    transferStartedBytes?: number;
    updatedAt: number;
    /** Ties the job to the transfers carrying it, so progress can be matched back. */
    packageId?: string;
    requestIds: string[];
}
interface ModelTransferJobPersistence {
    load(): Promise<readonly unknown[]>;
    save(jobs: readonly ModelTransferJob[]): Promise<void>;
}
interface ModelTransferJobStoreOptions {
    persistence: ModelTransferJobPersistence;
    generateId(): string;
    now?: () => number;
    /** Finished jobs kept for the activity list. */
    historyLimit?: number;
    onChanged?(jobs: readonly ModelTransferJob[]): void;
}
/** Whether this job is still going. The one definition, so no surface invents its own. */
declare function isModelTransferActive(job: ModelTransferJob): boolean;
declare function modelTransferPercent(job: ModelTransferJob): number;
declare function modelTransferStatusLine(job: ModelTransferJob): string;
interface ModelTransferAction {
    visible: boolean;
    enabled: boolean;
}
interface ModelTransferRow extends ModelTransferJob {
    percent: number;
    statusLine: string;
    active: boolean;
    actions: {
        cancel: ModelTransferAction;
        retry: ModelTransferAction;
        dismiss: ModelTransferAction;
    };
}
/**
 * The rows every surface renders: the sheet's model row, the activity list, the notification.
 *
 * Cancel while it is moving, retry only what failed on THIS device's initiative, dismiss only what
 * has finished. A receiver cannot retry a transfer it did not start, which is why retry is a
 * send-side action.
 */
declare function projectModelTransfers(jobs: readonly ModelTransferJob[]): ModelTransferRow[];
/** Match a durable package job back to the model row that started it. */
declare function modelTransferMatchesModel(job: Pick<ModelTransferJob, "modelId" | "requestedModelId">, modelId: string): boolean;
/**
 * The owner. Every change to a transfer goes through here, and every surface reads from here.
 *
 * A job that was interrupted by the app closing is loaded back as FAILED rather than pretending it
 * is still running: the bytes are not moving, and a row that claims otherwise is a lie the user
 * cannot act on.
 */
declare class ModelTransferJobStore {
    private readonly options;
    private jobs;
    private loaded;
    constructor(options: ModelTransferJobStoreOptions);
    load(): Promise<void>;
    list(): ModelTransferJob[];
    /** The job moving this model to this peer, if one is live. */
    activeFor(peerDeviceId: string, modelId?: string): ModelTransferJob | undefined;
    start(input: {
        direction: ModelTransferJob["direction"];
        peerDeviceId: string;
        peerName?: string;
        peerPlatform?: DevicePlatform;
        modelId: string;
        requestedModelId?: string;
        modelName: string;
        fileCount: number;
        bytesTotal: number;
        packageId?: string;
    }): ModelTransferJob;
    update(jobId: string, change: Partial<Pick<ModelTransferJob, "phase" | "bytesTransferred" | "bytesTotal" | "error" | "packageId" | "modelName" | "fileCount">> & {
        requestId?: string;
    }): ModelTransferJob | undefined;
    dismiss(jobId: string): void;
    private trim;
    private publish;
    private now;
}

declare const MODEL_TRANSFER_CATEGORIES: readonly ["text", "image", "video", "voice", "transcription"];
type ModelTransferCategory = (typeof MODEL_TRANSFER_CATEGORIES)[number];
type ModelTransferCategoryFilter = "all" | ModelTransferCategory;
declare const MODEL_TRANSFER_CATEGORY_LABELS: Readonly<Record<ModelTransferCategory, string>>;
interface ModelTransferPickerItem {
    kind: string;
}
interface ModelTransferSection<T extends ModelTransferPickerItem> {
    category: ModelTransferCategory;
    label: string;
    items: T[];
}
/** One model taxonomy for every transfer picker. Vision is a capability of a text model. */
declare function modelTransferCategory(kind: string): ModelTransferCategory | null;
/** Ordered, non-empty sections. Filtering never changes the order inside a section. */
declare function groupModelTransferItems<T extends ModelTransferPickerItem>(items: readonly T[], filter?: ModelTransferCategoryFilter): ModelTransferSection<T>[];

/**
 * What a model PACKAGE's state is, derived from its files. One definition, both apps.
 *
 * A model is not always one file. A vision model is a GGUF plus its projector, and the two travel
 * together or the thing that lands is not the model the user asked for. Every bug this module exists to
 * prevent came from a surface deciding "done" for itself, from information about ONE file:
 *
 *   - the macOS Activity list showed `Qwen3.5-0.8B-Q4_K_M.gguf COMPLETED` and `0 failed` for a transfer
 *     whose second file never left, because it reports per file and has no idea a package exists
 *   - the mobile sender marked its job `completed` when its send loop returned, overwriting a `failed`
 *     the receiver had already reported
 *   - the receiver registered the arrived primary as a working text model, so a half-delivered vision
 *     package became a model that loads and cannot see
 *
 * Three surfaces, three answers, none of them "this vision model did not fully arrive". So the rule
 * lives here and nowhere else: a package is delivered when EVERY file is, and failed the moment ANY
 * file is. Pure and total - no timers, no sockets, no storage - so both apps can hold the same opinion
 * and a test can pin it without standing up a mesh.
 */
/** What one file of a package is doing. The terminal states are `completed` and `failed`. */
type ModelPackageFileState = "queued" | "transferring" | "verifying" | "completed" | "failed";
interface ModelPackageFileProgress {
    name: string;
    sizeBytes: number;
    state: ModelPackageFileState;
    bytesTransferred?: number;
    error?: string;
}
/** The package's state. Same vocabulary as a file's, so a surface renders one thing either way. */
type ModelPackagePhase = ModelPackageFileState;
/**
 * The package's state, from its files.
 *
 * `failed` WINS. It outranks every other state, including a later completion of a different file,
 * because a package missing one file is not a package - and the alternative is what shipped: a loop
 * that finished its work reporting success over a failure the peer had already reported.
 *
 * An empty file list is `queued`, not `completed`. Nothing has arrived, and answering "completed" for
 * "nothing to do" is how a manifest that failed to build reads as a delivery.
 */
declare function modelPackagePhase(files: readonly ModelPackageFileProgress[]): ModelPackagePhase;
/**
 * Bytes across the whole package, so progress is the package's and not the current file's.
 *
 * `total` is the manifest's sum and is known before a single byte moves - which is what lets a surface
 * say "1 of 2 files, 508 MB of 706 MB" instead of showing a file at 100% and calling the model sent.
 * A completed file counts its full size even if nothing reported its last chunk.
 */
declare function modelPackageBytes(files: readonly ModelPackageFileProgress[]): {
    transferred: number;
    total: number;
};
/**
 * The first file that is not finished, which is where a resume has to start.
 *
 * Named rather than derived at each call site, because "where do we pick this up" is the question a
 * retry asks, and every surface asking it differently is how a retry restarts a 706 MB package to
 * re-send a file that already arrived.
 */
declare function nextUnfinishedFile(files: readonly ModelPackageFileProgress[]): ModelPackageFileProgress | undefined;
/** Did every file arrive? The one question "is this model usable" should be asked through. */
declare function modelPackageIsComplete(files: readonly ModelPackageFileProgress[]): boolean;

/** One immutable identity for every file sent by a single package attempt. */
interface ModelPackageSendAttempt {
    packageId: string;
    manifest: TransferredModelManifest;
}
interface ModelPackageSendFileContext extends ModelPackageSendAttempt {
    file: TransferredModelFile;
    fileIndex: number;
}
/** Transport I/O supplied by a host. Package policy and sequencing stay in this package. */
interface ModelPackageSendPort {
    sendFile(context: ModelPackageSendFileContext): Promise<FileTransferResult>;
}
interface ModelPackageSendSnapshot extends ModelPackageSendAttempt {
    activeFileIndex?: number;
    files: readonly ModelPackageFileProgress[];
    phase: ModelPackagePhase;
    requestIds: readonly string[];
    bytesTransferred: number;
    bytesTotal: number;
}
interface ModelPackageSendObserver {
    onStateChanged(snapshot: ModelPackageSendSnapshot): void | Promise<void>;
}
interface ModelPackageSendResult extends ModelPackageSendAttempt {
    /** The last request id, retained for callers whose public API predates packages. */
    requestId: string;
    requestIds: readonly string[];
    bytesTransferred: number;
}
interface ModelPackageSendCoordinatorOptions {
    /** Injectable only for deterministic hosts/tests; production defaults to a fresh attempt id. */
    createPackageId?: () => string;
}
/**
 * The sender-side package transaction.
 *
 * Shared sync owns compatibility, attempt identity, manifest order, package progress and terminal
 * state. A platform adapter performs exactly one operation: send the file named by the context.
 */
declare class ModelPackageSendCoordinator {
    private readonly createPackageId;
    constructor(options?: ModelPackageSendCoordinatorOptions);
    send(input: {
        manifest: TransferredModelManifest;
        receiverPlatform?: DevicePlatform;
    }, port: ModelPackageSendPort, observer?: ModelPackageSendObserver): Promise<ModelPackageSendResult>;
}
/** The shared identity used to resume one receive attempt, including legacy single-file senders. */
declare function modelPackageAttemptId(request: FileRequestMessage, metadata: ModelTransferMetadata): string;
interface ModelPackageReceiveContext {
    deviceId: string;
    request: FileRequestMessage;
    metadata: ModelTransferMetadata;
    manifest: TransferredModelManifest;
    packageId: string;
    file: TransferredModelFile;
    fileIndex: number;
}
/** One platform-resolved member of the install plan. */
interface ModelPackageInstallFile {
    originalName: string;
    resolvedName: string;
    alreadyPresent: boolean;
}
interface ModelPackageInstallPlan {
    files: readonly ModelPackageInstallFile[];
    /** The manifest with the names the receiving runtime will actually load. */
    manifest: TransferredModelManifest;
}
/**
 * Host mechanisms used by the shared receive transaction.
 *
 * `commitPackage` is the single commit point and must make registration atomic from the caller's
 * perspective. Shared sync decides when it may run. The host decides how its filesystem and model
 * registry implement each primitive.
 */
interface ModelPackageReceivePort {
    planInstall(context: ModelPackageReceiveContext): Promise<ModelPackageInstallPlan>;
    /**
     * Whether the resolved package already has an authoritative registry entry. A host that can
     * distinguish "files exist" from "package installed" uses this to repair a missing projection
     * instead of refusing the transfer before checksums are verified.
     */
    hasInstalledPackage?(context: ModelPackageReceiveContext, manifest: TransferredModelManifest): Promise<boolean>;
    prepareFile(context: ModelPackageReceiveContext): Promise<number>;
    blobDestination?(context: ModelPackageReceiveContext): Promise<string | undefined>;
    writeFile(context: ModelPackageReceiveContext, offset: number, data: Uint8Array): Promise<void>;
    validateAndStageFile(context: ModelPackageReceiveContext): Promise<boolean>;
    hasStagedFile(context: ModelPackageReceiveContext, file: TransferredModelFile): Promise<boolean>;
    promoteFile(context: ModelPackageReceiveContext, file: ModelPackageInstallFile): Promise<void>;
    commitPackage(context: ModelPackageReceiveContext, manifest: TransferredModelManifest): Promise<void>;
    rollbackPromotedFiles(context: ModelPackageReceiveContext, files: readonly ModelPackageInstallFile[]): Promise<void>;
    closeFile(context: ModelPackageReceiveContext): Promise<void>;
    cleanupAttempt(context: ModelPackageReceiveContext): Promise<void>;
}
interface ModelPackageReceiveSinkOptions {
    deviceId: string;
    request: FileRequestMessage;
    receiverPlatform?: DevicePlatform;
    port: ModelPackageReceivePort;
    releaseReservation: () => void;
    /** Post-commit notification. Its failure can never roll back an installed package. */
    onInstalled?: () => void | Promise<void>;
}
interface ModelPackageReceiveTransactionOptions {
    context: ModelPackageReceiveContext;
    port: ModelPackageReceivePort;
    releaseReservation: () => void;
    /** Post-commit notification. Its failure can never roll back an installed package. */
    onInstalled?: () => void | Promise<void>;
}
/**
 * Admit already-decoded metadata into the shared transaction.
 *
 * Production wire callers should use `ModelPackageReceiveSink`, which parses and validates the
 * request first. This lower seam exists for host-level sinks and tests that already hold metadata;
 * compatibility and package membership are still decided here rather than by a platform adapter.
 */
declare function modelPackageReceiveContext(input: {
    deviceId: string;
    request: FileRequestMessage;
    metadata: ModelTransferMetadata;
    receiverPlatform?: DevicePlatform;
}): ModelPackageReceiveContext;
/**
 * The receive-side package transaction and its atomicity policy.
 *
 * Every member is first validated into hidden staging. Only a complete package may be promoted.
 * Registration is the commit point; failures before it trigger compensating rollback of every file
 * promoted by this attempt. Retryable interruptions retain valid staging, while terminal failures
 * discard the attempt. Stage cleanup and UI notification happen after commit and cannot turn an
 * installed model back into a failed transfer.
 */
declare class ModelPackageReceiveTransaction implements TransferFileSink {
    private readonly options;
    private released;
    constructor(options: ModelPackageReceiveTransactionOptions);
    get context(): ModelPackageReceiveContext;
    prepare(): Promise<number>;
    blobDestination(): Promise<string | undefined>;
    write(offset: number, data: Uint8Array): Promise<void>;
    finalize(): Promise<boolean>;
    abort(_reason: string, preservePartial: boolean): Promise<void>;
    private release;
}
/** Production receive sink: strict wire parsing followed by the shared package transaction. */
declare class ModelPackageReceiveSink extends ModelPackageReceiveTransaction {
    constructor(options: ModelPackageReceiveSinkOptions);
}

declare const CLIPBOARD_CHANNEL = "clipboard";
declare const MAX_CLIPBOARD_TEXT_BYTES: number;
declare const DEFAULT_CLIPBOARD_ECHO_WINDOW_MS = 10000;
declare const MIN_CLIPBOARD_UNIX_TIMESTAMP_MS: number;
declare const MAX_CLIPBOARD_FUTURE_SKEW_MS: number;
interface LegacyClipboardTextMessage {
    t: "text";
    text: string;
    ts: number;
}
interface PortableClipboardTextMessage extends LegacyClipboardTextMessage {
    v: 2;
    id: string;
    provenance: RecordProvenance;
}
interface ClipboardAckMessage {
    t: "ack";
    v: 1;
    id: string;
}
type ClipboardTextMessage = LegacyClipboardTextMessage | PortableClipboardTextMessage;
type ClipboardSyncMessage = ClipboardTextMessage | ClipboardAckMessage;
interface ClipboardNativeTextEvent {
    text: string;
    timestamp: number;
}
declare const clipboardTextByteLength: (text: string) => number;
declare const isClipboardRecordId: (value: unknown) => value is string;
declare const createClipboardTextMessage: (text: string, timestamp?: number) => ClipboardTextMessage | null;
declare const isClipboardTextMessage: (value: unknown) => value is ClipboardTextMessage;
declare const isClipboardAckMessage: (value: unknown) => value is ClipboardAckMessage;
declare const isClipboardSyncMessage: (value: unknown) => value is ClipboardSyncMessage;
declare const isClipboardUnixTimestamp: (timestamp: unknown, now?: number) => timestamp is number;

declare const DEFAULT_CLIPBOARD_HISTORY_LIMIT = 100;
declare const MAX_CLIPBOARD_HISTORY_BYTES: number;
interface ClipboardHistoryRecord {
    id: string;
    text: string;
    copiedAt: number;
    provenance: RecordProvenance;
}
interface ClipboardHistoryItem extends ClipboardHistoryRecord {
    isLocal: boolean;
}
/** Storage-neutral shape used by both hosts before immutable provenance was introduced. */
interface LegacyClipboardHistoryRecord {
    id: string;
    text: string;
    copiedAt: number;
    source: "local" | "remote";
    sourceDeviceId?: string;
    sourceDeviceName?: string;
}
interface ClipboardHistoryPersistence {
    load(): Promise<readonly unknown[]> | readonly unknown[];
    upsert(record: ClipboardHistoryRecord): Promise<void> | void;
    remove(id: string): Promise<void> | void;
}
interface ClipboardPendingDelivery {
    recordId: string;
    deviceId: string;
}
interface ClipboardDeliveryPersistence {
    load(): Promise<readonly unknown[]> | readonly unknown[];
    upsert(delivery: ClipboardPendingDelivery): Promise<void> | void;
    remove(recordId: string, deviceId: string): Promise<void> | void;
    removeRecord(recordId: string): Promise<void> | void;
}
declare const isClipboardPendingDelivery: (value: unknown) => value is ClipboardPendingDelivery;
declare const copyClipboardHistoryRecord: (record: ClipboardHistoryRecord) => ClipboardHistoryRecord;
declare const isClipboardHistoryRecord: (value: unknown) => value is ClipboardHistoryRecord;
declare const admitClipboardHistoryRecord: (value: unknown, localDevice: Pick<DeviceInfo, "id" | "name">) => ClipboardHistoryRecord | null;
declare const projectClipboardHistory: (records: readonly ClipboardHistoryRecord[], localDeviceId: string) => ClipboardHistoryItem[];
declare const stableClipboardTextHash: (text: string) => string;

interface ClipboardSyncCoordinatorOptions {
    localDevice: () => Pick<DeviceInfo, "id" | "name">;
    resolveRemoteDevice: (deviceId: string) => Pick<DeviceInfo, "id" | "name"> | undefined;
    enabled: () => boolean;
    pairedDeviceIds: () => readonly string[];
    connectedDeviceIds: () => readonly string[];
    send: (deviceId: string, channel: string, message: ClipboardSyncMessage) => boolean;
    writeNativeText: (text: string) => Promise<void> | void;
    persistence: ClipboardHistoryPersistence;
    deliveryPersistence: ClipboardDeliveryPersistence;
    now?: () => number;
    generateId?: () => string;
    echoWindowMs?: number;
    historyLimit?: number;
    historyBytes?: number;
    onHistoryChanged?: (records: readonly ClipboardHistoryRecord[]) => void;
}
/**
 * One platform-neutral owner for copied-text identity, admission, provenance, routing, echo
 * suppression, and retained history. Hosts provide only native clipboard and persistence ports.
 */
declare class ClipboardSyncCoordinator {
    private readonly opts;
    private readonly records;
    private readonly pendingDeliveries;
    private readonly echoUntilByText;
    private mutationTail;
    private initialized;
    constructor(opts: ClipboardSyncCoordinatorOptions);
    initialize(): Promise<void>;
    listHistory(): ClipboardHistoryRecord[];
    projectHistory(): ClipboardHistoryItem[];
    restore(id: string): Promise<boolean>;
    remove(id: string): Promise<boolean>;
    clear(): Promise<number>;
    flush(): Promise<void>;
    onNativeText(event: ClipboardNativeTextEvent): Promise<boolean>;
    onRemoteMessage(data: unknown, sourceDeviceId: string): Promise<boolean>;
    peerConnected(deviceId: string): Promise<number>;
    private ensureInitialized;
    private loadPendingDeliveries;
    private loadPersistedHistory;
    private remoteRecord;
    private retain;
    private selectRetained;
    private isSameClipboardEvent;
    private prune;
    private addPendingDelivery;
    private acknowledge;
    private removePendingRecord;
    private sendPendingRecord;
    private sendAck;
    private deliveryKey;
    private notify;
    private expireEchoTokens;
    private echoWindowMs;
    private isAdmittedText;
    private now;
    private enqueue;
}

/**
 * Durable Action approval state shared by every paired Off Grid AI device.
 *
 * The origin device owns execution. Any paired device may write one decision into the same
 * StateSync record. The origin claims that decision through its canonical approval row, executes
 * once, and writes the resulting status back to this record. Whole-record LWW is safe here because
 * every later origin update is recorded after it ingests the decision and therefore has a higher
 * Lamport clock.
 */
declare const ACTION_APPROVAL_ENTITY = "action_approval";
declare const ACTION_APPROVAL_STATUSES: readonly ["pending", "approved", "running", "executed", "failed", "rejected"];
type SyncedActionApprovalStatus = (typeof ACTION_APPROVAL_STATUSES)[number];
type SyncedActionApprovalDecision = "approve" | "reject";
interface SyncedActionApproval {
    version: 1;
    actionId: string;
    executionChatId: string;
    title: string;
    detail?: string;
    args: Record<string, unknown>;
    risk: string;
    status: SyncedActionApprovalStatus;
    result?: string;
    createdAt: number;
    updatedAt: number;
    decision?: {
        kind: SyncedActionApprovalDecision;
        deviceId: string;
        decidedAt: number;
    };
}
/** Admit a peer-controlled approval projection fail-closed. */
declare function parseSyncedActionApproval(value: unknown): SyncedActionApproval | null;
/** One paired device answers a still-pending request. Repeated answers keep the first decision. */
declare function decideSyncedActionApproval(approval: SyncedActionApproval, kind: SyncedActionApprovalDecision, deviceId: string, decidedAt: number): SyncedActionApproval;
/** The origin advances status after it has claimed or completed the canonical Action. */
declare function advanceSyncedActionApproval(approval: SyncedActionApproval, nextStatus: Exclude<SyncedActionApprovalStatus, "pending">, updatedAt: number, result?: string): SyncedActionApproval;

type SyncedMessageRole = "user" | "assistant" | "system" | "tool";
type SyncedTurnStatus = "pending" | "running" | "completed" | "failed" | "cancelled";
interface SyncedToolArtifact {
    id?: string;
    name: string;
    arguments?: string;
    result: string;
    status?: SyncedTurnStatus;
    startedAt?: number;
    completedAt?: number;
    durationMs?: number;
    error?: string;
}
/** Ordered reasoning and tool events within one completed assistant turn. */
type SyncedAssistantTimelineEntry = {
    kind: "thinking";
    text: string;
} | {
    kind: "tool";
    toolIndex: number;
};
/** Metadata for a standalone `role: "tool"` result message. */
interface SyncedToolResultContext {
    callId?: string;
    name?: string;
    status?: SyncedTurnStatus;
    startedAt?: number;
    completedAt?: number;
    durationMs?: number;
    error?: string;
}
/** A retrieval result shown beneath the answer that used it. */
interface SyncedRetrievalSource {
    name: string;
    score: number;
    position?: number;
}
interface SyncedGenerationMetrics {
    computeBackend?: string;
    modelName?: string;
    timeToFirstTokenSeconds?: number;
    totalSeconds?: number;
    decodeTokensPerSecond?: number;
    prefillTokensPerSecond?: number;
    promptTokens?: number;
    completionTokens?: number;
    contextWindowTokens?: number;
    estimatedPromptTokens?: number;
}
interface SyncedMessageContext {
    turnKind?: "text" | "image" | "video";
    /** Durable approval state for an Action execution chat. */
    actionApproval?: SyncedActionApproval;
    reasoning?: string;
    /** Retrieval evidence is durable display state, just like completed tool results. */
    sources?: SyncedRetrievalSource[];
    /**
     * The tools that were OFFERED to the model for this turn, which is not the same as the tools it
     * called (`toolCalls`). A turn where the model was given three tools and used none is a different
     * fact from a turn where it had none - and it is the origin device's fact, so it has to travel or
     * the same message reads differently on the device that received it.
     */
    toolsOffered?: string[];
    /** Measured generation details from the device that produced this reply. */
    metrics?: SyncedGenerationMetrics;
    toolCalls?: SyncedToolArtifact[];
    /** Preserves the order in which reasoning and tool calls occurred. */
    timeline?: SyncedAssistantTimelineEntry[];
    tool?: SyncedToolResultContext;
    /**
     * This turn is the app telling you something ("Model loaded: Qwen3.5 0.8B"), not the model
     * speaking. Hosts render a notice quietly - centred, muted, no bubble - because a runtime note
     * drawn as a reply reads as somebody talking.
     *
     * It has to travel for the same reason `toolsOffered` does: only the device that wrote the notice
     * knows it is one. Without it on the wire the receiving device sees a plain assistant turn and
     * draws a bubble, so the same conversation reads differently on each device.
     */
    notice?: boolean;
    status?: SyncedTurnStatus;
    startedAt?: number;
    completedAt?: number;
    durationMs?: number;
    /**
     * The message this one follows (its uuid). Messages that follow the same one are versions of
     * each other: a retried answer, an edited question. See chat-thread.ts. It travels so every device
     * draws the same thread and its versions, instead of a retry on one device deleting answers.
     */
    parent?: string;
    /** When this version was last chosen (epoch ms). The latest-chosen version is the one shown. */
    selectedAt?: number;
    /** A film this message stands for (a Video Studio story id). Hosts draw it as a film card. */
    videoStoryId?: string;
}
interface SyncedMessageTurnInput {
    id: unknown;
    role: unknown;
    content: unknown;
    context?: unknown;
    createdAt: unknown;
    provenance?: unknown;
}
interface RuntimeOnlyMessageInput {
    role: unknown;
    content: unknown;
    context?: unknown;
    /** Host-owned runtime classification before the message has a serialized context. */
    notice?: unknown;
}
interface ProjectedSyncedTool {
    id?: string;
    name: string;
    arguments?: string;
    result: string;
    status: SyncedTurnStatus;
    startedAt?: number;
    completedAt?: number;
    durationMs?: number;
    error?: string;
}
/**
 * Canonical data consumed by both chat renderers.
 *
 * Hosts choose visual components, but do not reinterpret roles, ordering, completion state,
 * timing, or immutable origin attribution.
 */
interface SyncedMessageTurnProjection {
    id: string;
    role: SyncedMessageRole;
    content: string;
    answer?: string;
    reasoning?: string;
    timeline?: SyncedAssistantTimelineEntry[];
    sources?: SyncedRetrievalSource[];
    tools: ProjectedSyncedTool[];
    /** Tools offered to the model for this turn, whether or not it called any. */
    toolsOffered?: string[];
    metrics?: SyncedGenerationMetrics;
    /** The app said this, not the model - render it as a quiet marker, never as a bubble. */
    notice?: boolean;
    /** What the reasoning block is called, when it named itself: "Enhanced prompt", not thinking. */
    reasoningLabel?: string;
    turnKind?: "text" | "image" | "video";
    status: SyncedTurnStatus;
    createdAt: number;
    startedAt?: number;
    completedAt?: number;
    durationMs?: number;
    provenance?: RecordProvenance;
    actionApproval?: SyncedActionApproval;
}
/** Portable names for the image-prompt enhancement lifecycle. */
declare const PROMPT_ENHANCEMENT_STATUS = "Enhancing your prompt...";
declare const PROMPT_ENHANCEMENT_REASONING_LABEL = "Enhanced prompt";
/** True only for the temporary assistant row that prompt enhancement later replaces. */
declare function isPromptEnhancementStatus(value: unknown): value is string;
/** True only for the reasoning label on a completed enhanced prompt. */
declare function isPromptEnhancementReasoningLabel(value: unknown): value is string;
/**
 * Runtime status belongs to the device that produced it, not to the shared conversation.
 *
 * `notice` is the current host-side classification. The portable context covers records already
 * serialized by a host. The content check admits old rows written before the classification was
 * carried, so an upgrade does not keep showing "Model loaded" as an assistant answer forever.
 */
declare function isRuntimeOnlyMessage(input: RuntimeOnlyMessageInput): boolean;
/**
 * Admit the portable part of a persisted chat-message context.
 *
 * UI state, local file paths, images, and attachments stay host-owned. Reasoning, tool structure,
 * status, and timing are portable display data that both hosts render without re-running tools.
 */
declare function parseSyncedMessageContext(value: unknown): SyncedMessageContext | null;
/**
 * A message's text, from either wire shape of `content`.
 *
 * Builds from September 2026 sent `content` as a list of parts: text parts beside image parts that
 * name a picture in the sender's own gallery. Their ops are still in peers' logs and are replayed on
 * every launch, so a host that stores only a string threw on each one and never wrote the message.
 * That form reads as its text parts in order; the picture stays on the device that made it.
 */
declare function syncedMessageContentText(value: unknown): string | undefined;
/** Serialize only the admitted cross-host message context, or null when there is none. */
declare function serializeSyncedMessageContext(value: unknown): string | null;
/**
 * Every key the wire is allowed to carry, and therefore allowed to replace.
 *
 * Listed once, and a missing entry is a COMPILE error rather than a silently lost field: the check
 * below fails to typecheck if `SyncedMessageContext` gains a key this list does not name. A comment
 * saying "keep these in step" would have been a bug waiting for a witness.
 */
declare const PORTABLE_MESSAGE_CONTEXT_KEYS: readonly ["actionApproval", "reasoning", "sources", "toolsOffered", "metrics", "toolCalls", "timeline", "tool", "notice", "turnKind", "status", "startedAt", "completedAt", "durationMs", "parent", "selectedAt", "videoStoryId"];
/**
 * Combine an incoming message context with the one this device already holds.
 *
 * The op log stores the WIRE form of a message, which is the portable subset and nothing else. That
 * same log is replayed into the local table on restart, so a plain column overwrite made this device
 * destroy its own data: an image path, its dimensions, the attachments, all dropped by the projection
 * and then erased by the replay of this device's own op. A generated picture disappeared from the chat
 * on the next launch while the file sat untouched in the gallery.
 *
 * So the wire owns what it carries, and only that. Keys it was never allowed to carry are kept.
 *
 * A null or absent incoming context means "nothing portable here", NOT "erase everything" - that is
 * the exact case that lost the images, because a context of only an image path projects to null.
 */
declare function mergeSyncedMessageContext(local: unknown, incoming: unknown): string | null;
/** Project one persisted or received message into the common renderer data contract. */
declare function projectSyncedMessageTurn(input: SyncedMessageTurnInput): SyncedMessageTurnProjection | null;
/**
 * Split a model's inline reasoning out of the answer it is buried in.
 *
 * Some models put their thinking in a separate channel, which arrives in the context as
 * `reasoning`. Others write it into the reply itself, wrapped in <think> tags, and then the tags
 * ride along inside `content` - across the wire and onto every other device.
 *
 * That has to be settled ONCE, here, for the same reason roles and ordering are: a host that
 * reinterprets a turn for itself will disagree with the host that wrote it. Off Grid Mobile shows
 * an enhanced image prompt as a message and splits it in its renderer, so its Mac showed the raw
 * "<think>LABEL:Enhanced prompt ... </think>" instead - not because the Mac lacks the feature (it
 * enhances prompts too) but because it strips them where it BUILDS a prompt, and so never had a
 * reader that expected one.
 *
 * Deliberately narrow: only a closed <think> block, and only when the turn carries no reasoning of
 * its own. An unclosed tag means the reply is still streaming, and the host that is streaming it
 * owns that frame.
 */
declare function splitInlineReasoning(content: string): {
    answer: string;
    reasoning?: string;
    reasoningLabel?: string;
};
/**
 * Supporting context explains a reply but is not a reply by itself.
 *
 * Reasoning-only records, including enhanced prompts and completed thought-process blocks, must not
 * own message actions or metadata. The following answer or generated artifact owns those controls.
 */
declare function isSupportingChatContext(input: {
    answer?: string | null;
    reasoning?: string | null;
    reasoningLabel?: string | null;
}): boolean;
/** How long a chat-list preview may be before it is cut. One line on a phone, one line on a Mac. */
declare const CHAT_PREVIEW_MAX_CHARS = 140;
/** Convert rich chat content into the plain sentence shown by conversation lists. */
declare function chatPreviewPlainText(content: string): string;
/**
 * The one-line preview of a conversation's last message, for a chat list.
 *
 * Defined once because both apps list chats and the line has to read the same on each: the phone had
 * it inline in its list screen and the Mac had nothing at all, so a synced conversation looked empty
 * on the Mac while the phone showed what was said.
 *
 * Whitespace is collapsed because a code block or a pasted document would otherwise blow the row's
 * height apart, and "You: " marks your own turn so a list of replies is readable at a glance.
 */
declare function chatListPreviewLine(role: string | null | undefined, content: string | null | undefined): string;

/**
 * Portable rules for turning raw model output into chat content.
 *
 * Rendering stays platform-owned: React Native draws native Text and Electron draws HTML. The
 * grammar does not. Both hosts must agree about reasoning, tool protocol, visible answers and the
 * small Markdown repair applied before their renderer sees the text.
 */
interface ParsedChatThinkingContent {
    thinking: string | null;
    response: string;
    isThinkingComplete: boolean;
    thinkingLabel?: string;
}
interface ParsedChatModelOutput {
    reasoning: string | null;
    answer: string;
    isReasoningComplete: boolean;
    reasoningLabel?: string;
}
interface ReasoningDelimiter {
    open: string;
    close: string;
}
/** Admit only external link schemes that chat messages may open. */
declare function safeChatExternalUrl(value: string | null | undefined): string | null;
declare const TOOL_CALL_OPENERS: readonly ["<|tool_call>", "<tool_call:", "<tool_call>"];
declare const TOOL_CALL_CLOSERS: readonly ["<tool_call|>", "</tool_call>"];
declare const XML_TOOL_CALL_FUNCTION_MARKER: string;
declare const XML_TOOL_CALL_PARAMETER_MARKER: string;
declare const REASONING_DELIMITERS: readonly ReasoningDelimiter[];
/** Length of the longest suffix that can still become `tag` when the next chunk arrives. */
declare function partialTagSuffix(text: string, tag: string): number;
/** Longest partial suffix for any protocol tag. Used by native streaming adapters. */
declare function maxPartialTagSuffix(text: string, tags: readonly string[]): number;
/** Remove protocol from a separate reasoning channel without removing the reasoning itself. */
declare function stripChatReasoningProtocol(content: string): string;
/** Remove reasoning and tool protocol from a finalized visible answer. */
declare function stripChatControlTokens(content: string): string;
declare function parseChatThinkingContent(content: string): ParsedChatThinkingContent;
/** One display parse for both apps. No raw model protocol survives either output field. */
declare function parseChatModelOutput(content: string, reasoningContent?: string | null): ParsedChatModelOutput;
/** Small Markdown repair applied before either platform parser builds its native tree. */
declare function preprocessChatMarkdown(markdown: string): string;

/** The `parent` of a message that starts the chat: a version of the first message is one too. */
declare const THREAD_ROOT = "^";
interface ThreadMessage {
    readonly uuid: string;
    /** The message this one follows, THREAD_ROOT for the first, or absent in older chats.
     *  An unknown uuid falls back to storage order. */
    readonly parent?: string | null;
    /** When this version was last chosen (epoch ms). */
    readonly selectedAt?: number;
}
/** Where a shown message sits among its versions. `index` is 0-based. */
interface ThreadVersions {
    readonly index: number;
    readonly count: number;
    /** All versions, oldest first, by uuid. */
    readonly uuids: readonly string[];
}
interface ChatThread<T extends ThreadMessage> {
    /** The messages to show and to send as history, in order. */
    readonly messages: T[];
    /** Version groups of the shown messages that have more than one version, by shown uuid. */
    readonly versions: ReadonlyMap<string, ThreadVersions>;
}
/**
 * The message each message follows, by uuid. `rows` are in storage order (oldest first).
 * A message without a known parent follows the end of the thread shown when it was stored: the
 * message before it in an older chat, and never a version a later retry replaced (a message from a
 * build that does not know versions yet).
 */
declare function threadParents<T extends ThreadMessage>(rows: readonly T[]): Map<string, string | null>;
/** The shown thread: from the first message, always the latest-chosen version, to the end. */
declare function chatThread<T extends ThreadMessage>(rows: readonly T[]): ChatThread<T>;
/** The parent to store on a message added at the end of the shown thread. */
declare function parentForNext<T extends ThreadMessage>(rows: readonly T[]): string;
/**
 * What a message appended at the end stores. A chat without versions stays a plain list in
 * storage order, so nothing is stored and a turn another device made earlier, synced late, still
 * takes its place by time. Once the chat has versions, a new message names the message it follows,
 * so it stays on the version it was written under whichever version is shown later.
 */
declare function appendPlace<T extends ThreadMessage>(rows: readonly T[]): {
    parent?: string;
};
/** The parent to store on a new version of `uuid`: the message `uuid` follows. */
declare function parentOfVersion<T extends ThreadMessage>(rows: readonly T[], uuid: string): string | undefined;
/**
 * The version `direction` steps from the shown version `uuid` (-1 older, +1 newer), or undefined
 * when there is none that way.
 */
declare function neighbourVersion<T extends ThreadMessage>(rows: readonly T[], uuid: string, direction: number): string | undefined;
/** The shown messages up to, not including, `uuid`: what the model saw before that turn. */
declare function threadBefore<T extends ThreadMessage>(rows: readonly T[], uuid: string): T[];

/**
 * Messages written while a reply runs wait in a queue. Pure rules, shared by every chat surface.
 *
 * - A message marked send now goes first and on its own; the reply it interrupted stops.
 * - Otherwise everything queued for one conversation goes together as one turn, in the order written.
 * - After a Stop the queue holds, except a send-now message. After an error or a lost connection it
 *   holds completely until the user acts. A finished reply releases it.
 */
type ChatQueueHold = 'failure' | 'stop' | undefined;
type ChatQueueSignal = 'done' | 'error' | 'stop' | 'resume';
/** What the queue needs to know about one waiting message. */
interface ChatQueueEntry {
    readonly conversationId: string;
    /** The user asked for it to go at once. */
    readonly now?: boolean;
}
/** How the queue stands after a reply ends, or after the user releases it. */
declare function chatQueueHoldAfter(signal: ChatQueueSignal): ChatQueueHold;
/** A Stop holds the rest, never a send-now message. A failure holds everything. */
declare function chatQueueHeld(hold: ChatQueueHold, queue: readonly ChatQueueEntry[]): boolean;
/**
 * The next turn to send: a send-now message alone, or every message of the first waiting
 * conversation together. `rest` stays queued, in order.
 */
declare function takeNextQueued<T extends ChatQueueEntry>(queue: readonly T[]): {
    batch: T[];
    rest: T[];
};
/** Mark one message send now and move it to the front. Only one message is urgent at a time. */
declare function markQueuedSendNow<T extends ChatQueueEntry & {
    readonly id: string;
}>(queue: readonly T[], id: string): T[];

/**
 * Portable, chat-owned Web Use and Computer Use contracts.
 *
 * The execution device is the only writer of `task_run`. Other devices render that projection and
 * send immutable `task_control` intents. This avoids a second task state machine on a remote device.
 */

declare const TASK_RUN_ENTITY: "task_run";
declare const TASK_LAUNCH_ENTITY: "task_launch";
declare const TASK_CONTROL_ENTITY: "task_control";
declare const TASK_VISUAL_STEP_ENTITY: "task_visual_step";
/** MCP request metadata that binds a remote tool call to its originating chat. */
declare const TASK_ORIGIN_META_KEY: "ai.offgrid/taskOrigin";
declare const TASK_RUN_KINDS: readonly ["web_use", "computer_use"];
type SyncedTaskRunKind = AutomationTaskKind;
/** Canonical MCP wire name for each portable task kind. */
declare const TASK_TOOL_NAME_BY_KIND: {
    readonly web_use: "web_use";
    readonly computer_use: "computer_use";
};
type SyncedTaskToolName = (typeof TASK_TOOL_NAME_BY_KIND)[SyncedTaskRunKind];
declare function isSyncedTaskToolName(name: string): name is SyncedTaskToolName;
/** Read a task tool through its canonical wire identity. */
declare function taskRunKindForToolName(name: string): SyncedTaskRunKind | undefined;
declare const TASK_RUN_STATUSES: readonly ["running", "paused", "waiting", "reconnecting", "done", "failed", "stopped"];
type SyncedTaskRunStatus = AutomationTaskReadStatus;
declare const TASK_RUN_PHASES: readonly ["preparing", "observing", "thinking", "acting", "checking", "waiting", "paused", "complete", "failed", "stopped"];
type SyncedTaskRunPhase = (typeof TASK_RUN_PHASES)[number];
declare const TASK_CONTROL_KINDS: readonly ["pause", "resume", "stop", "takeover"];
type SyncedTaskControlKind = AutomationTaskControlIntent;
declare const TASK_FRAME_MIME_TYPES: readonly ["image/jpeg", "image/webp"];
type SyncedTaskFrameMimeType = (typeof TASK_FRAME_MIME_TYPES)[number];
/** A complete audit trail remains on its execution device. The portable chat projection is bounded. */
declare const MAX_SYNCED_TASK_PROGRESS_ENTRIES = 50;
declare const MAX_SYNCED_TASK_VISUAL_STEPS = 250;
declare const MAX_SYNCED_TASK_FRAME_BYTES: number;
declare const MAX_SYNCED_TASK_FRAME_DIMENSION = 2048;
interface TaskOriginMetadata {
    conversationId: string;
    /** Immutable launch identity created by the requesting device before MCP execution. */
    launchId: string;
    deviceId?: string;
    deviceName?: string;
    /** Canonical execution target selected by the originating device. */
    executionDeviceId?: string;
}
/** Authenticated intent written by the device that starts a task from chat. */
interface SyncedTaskLaunch {
    version: 1;
    launchId: string;
    conversationId: string;
    kind: SyncedTaskRunKind;
    requestingDeviceId: string;
    executionDeviceId: string;
    requestedAt: number;
}
interface SyncedTaskExecutionDevice {
    id: string;
    name: string;
}
interface SyncedTaskProgressEntry {
    /** Monotonic within one task. */
    sequence: number;
    label: string;
    at: number;
}
interface SyncedTaskPlanPhase {
    id: string;
    title: string;
}
/** Bounded, user-visible execution plan from the device that owns the task. */
interface SyncedTaskPlan {
    phases: SyncedTaskPlanPhase[];
    activePhaseIndex: number;
}
/** A small latest-frame projection. The execution device must resize, compress and throttle it. */
interface SyncedTaskFrame {
    /** Monotonic within one task. */
    sequence: number;
    mimeType: SyncedTaskFrameMimeType;
    /** Raw standard Base64. Data-URL prefixes are not allowed. */
    payloadBase64: string;
    width: number;
    height: number;
    capturedAt: number;
}
/** Cursor coordinates use the portable frame's pixel coordinate space. */
interface SyncedTaskCursor {
    x: number;
    y: number;
}
declare const TASK_VISUAL_STEP_RESULT_STATUSES: readonly ["complete", "failed"];
type SyncedTaskVisualStepResultStatus = (typeof TASK_VISUAL_STEP_RESULT_STATUSES)[number];
interface SyncedTaskVisualStepResult {
    status: SyncedTaskVisualStepResultStatus;
    message?: string;
}
/**
 * One immutable visual decision from the execution owner's existing task audit.
 *
 * Hosts project the saved step image once. Peers render this read-only record; they never recapture
 * the screen or append their own history. `task_run.frame` remains the mutable latest live view.
 */
interface SyncedTaskVisualStep {
    version: 1;
    /** Stable entity identity assigned once by the execution owner. */
    visualStepId: string;
    taskId: string;
    conversationId: string;
    /** Stable, monotonic order within one task. */
    sequence: number;
    executionDevice: SyncedTaskExecutionDevice;
    frame: SyncedTaskFrame;
    phase?: SyncedTaskRunPhase;
    actionLabel?: string;
    cursor?: SyncedTaskCursor;
    result?: SyncedTaskVisualStepResult;
}
declare const TASK_FAILURE_RECOVERY_ACTIONS: readonly ["retry", "reconnect", "takeover", "open_execution_device"];
type SyncedTaskFailureRecoveryAction = (typeof TASK_FAILURE_RECOVERY_ACTIONS)[number];
interface SyncedTaskFailure {
    code: string;
    message: string;
    recoverable: boolean;
    recoveryAction?: SyncedTaskFailureRecoveryAction;
}
declare const TASK_CONTROL_OUTCOMES: readonly ["applied", "rejected"];
type SyncedTaskControlOutcome = (typeof TASK_CONTROL_OUTCOMES)[number];
/** Latest execution-owner answer to one immutable task control intent. */
interface SyncedTaskControlResult {
    controlId: string;
    kind: SyncedTaskControlKind;
    outcome: SyncedTaskControlOutcome;
    message?: string;
    respondedAt: number;
}
/** Read-only task state written by the device that owns execution. */
interface SyncedTaskRun {
    version: 1;
    taskId: string;
    /** Links this execution projection to the authenticated chat intent. */
    launchId: string;
    requestingDeviceId: string;
    conversationId: string;
    kind: SyncedTaskRunKind;
    executionDevice: SyncedTaskExecutionDevice;
    /** The user-visible task goal. */
    title: string;
    status: SyncedTaskRunStatus;
    progress: SyncedTaskProgressEntry[];
    startedAt: number;
    updatedAt: number;
    finishedAt?: number;
    phase?: SyncedTaskRunPhase;
    plan?: SyncedTaskPlan;
    currentStep?: number;
    currentAction?: string;
    summary?: string;
    frame?: SyncedTaskFrame;
    cursor?: SyncedTaskCursor;
    failure?: SyncedTaskFailure;
    latestControlResult?: SyncedTaskControlResult;
}
/** Immutable intent sent to the execution owner. It does not copy or mutate task state. */
interface SyncedTaskControl {
    version: 1;
    controlId: string;
    taskId: string;
    conversationId: string;
    executionDeviceId: string;
    requestingDeviceId: string;
    /** Monotonic for one requesting device and task. */
    sequence: number;
    kind: SyncedTaskControlKind;
    requestedAt: number;
}
/** One canonical entity identity for an immutable visual step. */
declare function taskVisualStepId(taskId: string, sequence: number): string;
/** Admit an action-token-authenticated MCP task origin fail-closed. */
declare function parseTaskOriginMetadata(value: unknown): TaskOriginMetadata | null;
/** Admit one immutable task launch intent fail-closed. */
declare function parseSyncedTaskLaunch(value: unknown): SyncedTaskLaunch | null;
/** Read the canonical Off Grid task origin from an MCP request `_meta` object. */
declare function taskOriginFromRequestMeta(meta: unknown): TaskOriginMetadata | null;
/** Admit an execution-owner task projection fail-closed. */
declare function parseSyncedTaskRun(value: unknown): SyncedTaskRun | null;
/** A paired peer may write task state only for the execution device it names. */
declare function acceptsSyncedTaskRunOrigin(entityId: string, fields: Record<string, unknown>, provenance?: RecordProvenance): boolean;
/** Admit one immutable, execution-owned visual audit step fail-closed. */
/**
 * Which task a synced visual step belongs to and which device ran it, without reading its frame.
 * Retention only needs these two; parsing the whole step validates the base64 frame, which is the
 * costly part, and retention runs on every task update.
 */
declare function syncedTaskVisualStepOwner(value: unknown): {
    taskId: string;
    executionDeviceId: string;
} | null;
declare function parseSyncedTaskVisualStep(value: unknown): SyncedTaskVisualStep | null;
/** A paired peer may write visual evidence only for the execution device it names. */
declare function acceptsSyncedTaskVisualStepOrigin(entityId: string, fields: Record<string, unknown>, provenance?: RecordProvenance): boolean;
type TaskStateWinner = (entity: string, entityId: string) => Op | undefined;
/**
 * The single inbound ownership rule for execution-owned task state.
 *
 * Puts bind the payload, immutable creation provenance, and op author to the same execution device.
 * Tombstones are admitted only when that same owner already owns the local winning put. This keeps a
 * peer from deleting another device's task by inventing provenance on a new tombstone.
 */
declare function acceptsSyncedTaskStateOp(op: Op, currentWinner?: Op, winner?: TaskStateWinner): boolean;
/** Admit one remote control intent fail-closed. */
declare function parseSyncedTaskControl(value: unknown): SyncedTaskControl | null;

/** Ephemeral, authenticated guidance for a live Web Use or Computer Use task. */
declare const TASK_GUIDANCE_CHANNEL: "offgrid.task-guidance.v1";
declare const MAX_TASK_GUIDANCE_CHARS = 2000;
interface TaskGuidanceRequest {
    version: 1;
    type: "guidance_request";
    guidanceId: string;
    taskId: string;
    conversationId: string;
    executionDeviceId: string;
    requestingDeviceId: string;
    text: string;
    sentAt: number;
}
interface TaskGuidanceResult {
    version: 1;
    type: "guidance_result";
    guidanceId: string;
    taskId: string;
    outcome: "accepted" | "rejected";
    message?: string;
    respondedAt: number;
}
declare function parseTaskGuidanceRequest(value: unknown): TaskGuidanceRequest | null;
declare function parseTaskGuidanceResult(value: unknown): TaskGuidanceResult | null;

declare const SYNC_NOTIFICATION_NAMESPACE = "offgrid.sync";
interface SyncFileNotificationTarget {
    namespace: typeof SYNC_NOTIFICATION_NAMESPACE;
    kind: "file";
    syncId: string;
}
interface SyncFileCompletionNotificationFact {
    syncId: string;
    direction: "send" | "receive";
    deviceId: string;
    deviceName: string;
    name: string;
    kind: SharedFileKind;
    completedAt: number;
    available: boolean;
}
interface SyncFileCompletionNotificationItem extends SyncFileCompletionNotificationFact {
    id: string;
    target: SyncFileNotificationTarget;
    title: "File sent" | "File received";
    message: string;
    read: boolean;
    actions: {
        open: SyncControlAction & {
            label: "Open";
        };
        view: SyncControlAction & {
            label: "View in Files";
        };
    };
}
interface SyncFileNotificationsProjection {
    unreadCount: number;
    items: SyncFileCompletionNotificationItem[];
}
declare function createSyncFileNotificationTarget(syncId: string): SyncFileNotificationTarget;
declare function parseSyncFileNotificationTarget(value: unknown): SyncFileNotificationTarget | null;
declare const syncFileCompletionNotificationId: (fact: Pick<SyncFileCompletionNotificationFact, "syncId" | "direction" | "deviceId">) => string;
declare function projectSyncFileNotifications(input: {
    completions: readonly SyncFileCompletionNotificationFact[];
    readIds?: readonly string[];
    dismissedIds?: readonly string[];
}): SyncFileNotificationsProjection;

/**
 * The default TCP port for Off Grid Sync.
 *
 * Hosts can expose a port setting, but every platform starts from this one value.
 */
declare const OFFGRID_SYNC_PORT = 37878;
declare function parseSyncPort(value: unknown): number | undefined;
/** One exact private-network IPv4 address or DNS/machine name. */
declare function parsePrivateNetworkHost(value: unknown): string | undefined;
/** A peer must advertise an address another device can dial, not a local bind address. */
declare function isDialableRemoteHost(value: unknown): value is string;
/** An authenticated placeholder must not erase the last usable route facts. */
declare function mergeAuthenticatedEndpointFacts(previous: DeviceInfo, current: DeviceInfo): DeviceInfo;
/** Replace only the route for one known device. Identity never changes, so one device stays one row. */
declare function withPrivateNetworkEndpoint(device: DeviceInfo, hostInput: unknown, portInput: unknown): DeviceInfo;
/** Replace low-level transport details with one useful private-network recovery step. */
declare function privateNetworkConnectionFailureMessage(error: unknown, deviceName: string): string | undefined;

/** The app channel a computer sends a phone's gateway access on. */
declare const GATEWAY_ACCESS_CHANNEL = "gateway-access";
/** The field of the gateway's `/health` answer that carries the computer's Sync device id. */
declare const GATEWAY_HEALTH_COMPUTER_ID = "computer_id";
/** The computer's gateway, ready to use with this key. */
interface GatewayAccessGrant {
    version: 1;
    /** The computer's Sync device id: the identity the phone matches its server entry by. */
    computerId: string;
    name: string;
    /** The gateway's current base address, e.g. `http://192.168.1.20:7878`. */
    endpoint: string;
    key: string;
}
/** The computer could not give this phone a key. `error` is one line the phone can show. */
interface GatewayAccessFailure {
    version: 1;
    computerId: string;
    name: string;
    error: string;
}
type GatewayAccessMessage = GatewayAccessGrant | GatewayAccessFailure;
/** The one line a phone shows when the computer it paired with cannot lend its gateway. */
declare const GATEWAY_ACCESS_REVOKED = "This computer's key for this phone was revoked. Pair again.";
/** Reads a gateway-access app message. Anything malformed is `undefined`, never a partial grant. */
declare function parseGatewayAccessMessage(data: unknown): GatewayAccessMessage | undefined;
declare function isGatewayAccessGrant(message: GatewayAccessMessage): message is GatewayAccessGrant;
/** The Sync device id a gateway's `/health` answer names, when it is an Off Grid computer. */
declare function readGatewayComputerId(health: unknown): string | undefined;
/** The name a computer gives the gateway key it issues to a paired device. */
declare function gatewayDeviceKeyName(deviceName: string): string;

/**
 * Why a computer refuses a paired device's request (tools, task controls). The computer sends the
 * reason; every app shows the same line, naming the switch that blocks it and where it lives.
 */
declare const PEER_REFUSAL_REASONS: readonly ["remote_actions_off", "device_tools_off", "remote_tasks_off", "not_paired"];
type PeerRefusalReason = (typeof PEER_REFUSAL_REASONS)[number];
declare function parsePeerRefusalReason(value: unknown): PeerRefusalReason | undefined;
/** The checks a computer makes before it serves a paired device; first failure wins. */
declare function peerRefusalReason(state: {
    paired: boolean;
    remoteActionsOn?: boolean;
    deviceToolsAllowed: boolean;
    remoteTasksAllowed?: boolean;
}): PeerRefusalReason | undefined;
/** One line for the device that was refused. `computerName` is the refusing computer. */
declare function peerRefusalLine(reason: PeerRefusalReason, computerName: string): string;
/** What a computer sends when it stops serving its tools to a device. */
interface ToolRevokeMessage {
    url?: string;
    reason?: PeerRefusalReason;
    deviceName?: string;
}
declare function parseToolRevokeMessage(data: unknown): ToolRevokeMessage;

declare const VERSION = "0.0.1";
declare const APP_NAME = "Off Grid Sync";

export { ACK_EVERY_CHUNKS, ACTION_APPROVAL_ENTITY, ACTION_APPROVAL_STATUSES, AMBIENT_AUTO_DOCUMENT_KINDS, AMBIENT_DELIVERY_STATUSES, AMBIENT_DOCUMENT_KINDS, AMBIENT_DOCUMENT_KIND_DEFINITIONS, AMBIENT_SHARE_ANY_DESTINATION, AMBIENT_SHARE_MODES, AMBIENT_SHARE_OFFLINE_BEHAVIORS, APP_NAME, type ActivityCapabilityWiring, type AmbientDeliveryStatus, type AmbientDirectoryAccessCopy, type AmbientDirectoryCandidate, type AmbientDirectoryScanReason, type AmbientDirectorySeenPersistence, type AmbientDirectorySeenRecord, AmbientDirectorySource, type AmbientDirectorySourceAdapter, type AmbientDirectorySourceKind, type AmbientDirectorySourceOptions, type AmbientDirectorySourceSnapshot, type AmbientDirectorySourceState, type AmbientDocumentKind, type AmbientShareAction, type AmbientShareDecision, type AmbientShareDestination, type AmbientShareMode, type AmbientShareOfflineBehavior, type AmbientSharePolicy, type AmbientShareRule, type AppliedWinnerCheckpointStore, type AttachmentKind, type AttachmentKindInput, type AttachmentView, type AttachmentViewInput, BLOB_AUTH_SCHEME, BLOB_CHANNEL_MIN_BYTES, BLOB_FRAME_BYTES, BLOB_NONCE_BYTES, BLOB_TAG_BYTES, BLOB_TOKEN_HEADER, BLOB_TOKEN_TTL_MS, type BlobChannelHost, type BlobEndpoint, type BlobMaterial, CHAT_PREVIEW_MAX_CHARS, CHAT_QUEUE_KIND, CHAT_STREAM_CHANNEL, CHAT_STREAM_KEEPALIVE_MS, CHAT_STREAM_SETTLE_MS, CHAT_STREAM_STALE_MS, CHUNK_SIZE, CLIPBOARD_CHANNEL, CLIPBOARD_QUEUE_KIND, COMPLETED_TRANSFER_CONFIRMATION_MS, CONTROLLED_FILE_SUBJECTS, type ChatHome, type ChatQueueEntry, type ChatQueueHold, type ChatQueueSignal, type ChatStreamCompletion, ChatStreamCoordinator, type ChatStreamCoordinatorOptions, type ChatStreamFrame, type ChatStreamHost, type ChatStreamLocalSnapshot, type ChatStreamLocalState, type ChatStreamLocalTerminal, ChatStreamOrchestrator, type ChatStreamPhase, type ChatStreamPreview, type ChatStreamPreviewRow, type ChatStreamProgress, ChatStreamSender, type ChatStreamSenderOptions, type ChatStreamTool, type ChatStreamToolResultStatus, type ChatStreamWork, type ChatThread, type ClipboardAckMessage, type ClipboardDeliveryPersistence, type ClipboardHistoryItem, type ClipboardHistoryPersistence, type ClipboardHistoryRecord, type ClipboardNativeTextEvent, type ClipboardPendingDelivery, ClipboardSyncCoordinator, type ClipboardSyncCoordinatorOptions, type ClipboardSyncMessage, type ClipboardTextMessage, CompletedTransferHistory, type CompletedTransferHistoryAdapter, type CompletedTransferHistoryOptions, type CompletedTransferIdentity, type CompletedTransferProjection, type CompletedTransferRecord, type CompletedTransferStatus, CompositeDiscoveryService, type CompositeDiscoveryServiceOptions, type ControlledFileActivityKind, type ControlledFileDescriptor, type ControlledFileSubject, ControlledFileSync, type ControlledFileSyncAdapter, type ControlledFileSyncObserver, type ControlledFileSyncOptions, type ControlledFileSyncResult, type ControlledFileSyncTrace, type ControlledFileTraceLine, DEFAULT_AMBIENT_DOCUMENT_KINDS, DEFAULT_CLIPBOARD_ECHO_WINDOW_MS, DEFAULT_CLIPBOARD_HISTORY_LIMIT, DEFAULT_COMPLETED_TRANSFER_HISTORY_LIMIT, DEFAULT_LIVE_TRANSFER_ACTIVITY_LIMIT, DEFAULT_RECEIVE_POLICY, DEFAULT_SYNC_FILE_VIEW_MODE, type DecodedFrame, DeviceInfo, DevicePlatform, type DeviceReceiveRule, DiscoveredDevice, DiscoveryService, type DiscoverySource, type DurableControlLog, type EntityControlLog, type EntityStateSummary, type EntityVersionVector, FILE_TRANSFER_STATUSES, FILE_TRANSFER_TERMINAL_STATUSES, FRAME_HEADER_LENGTH, FRAME_KIND_ENCRYPTED, FRAME_KIND_PAIRING_ENTITLEMENT, FRAME_KIND_PLAINTEXT, FileAcceptMessage, FileAckMessage, FileChunkMessage, FileCompleteMessage, FileRejectMessage, FileRequestMessage, FileTransfer, FileTransferManager, type FileTransferManagerOptions, type FileTransferProgress, type FileTransferResult, type FileTransferSendOptions, type FileTransferStatus, type FileTransferTrace, type FileTransferTraceFields, FrameBuffer, GATEWAY_ACCESS_CHANNEL, GATEWAY_ACCESS_REVOKED, GATEWAY_HEALTH_COMPUTER_ID, type GatewayAccessFailure, type GatewayAccessGrant, type GatewayAccessMessage, type GeneratedImageFacts, type GeneratedImageMetadata, type GeneratedVideoFacts, type GeneratedVideoMetadata, HEADER_LENGTH, type InboundOpsAdmission, type IncomingFileQueueRowInput, IncrementalChecksum, KNOWLEDGE_DOCUMENT_ENTITY, KNOWLEDGE_DOCUMENT_MIME, KNOWLEDGE_DOCUMENT_QUEUE_KIND, KeyedSerialQueue, type KnowledgeDocumentControl, type KnowledgeDocumentDescriptor, type KnowledgeDocumentStateFields, KnowledgeDocumentSync, type KnowledgeDocumentSyncAdapter, type KnowledgeDocumentSyncResult, type KnowledgeDocumentTransferClaim, type KnowledgeDocumentTransferMetadata, KnowledgeDocumentTransferReservations, type KnownSharedFileContent, type LegacyClipboardHistoryRecord, type LegacyClipboardTextMessage, type LegacyModelTransferMetadata, type LocalAddressCandidate, type LocalNetworkAddress, type LocalNoteFile, MAX_CHAT_STREAM_CONTENT_BYTES, MAX_CHAT_STREAM_TOOLS, MAX_CHAT_STREAM_TOOL_NAME_BYTES, MAX_CHAT_STREAM_TOOL_RESULT_BYTES, MAX_CLIPBOARD_FUTURE_SKEW_MS, MAX_CLIPBOARD_HISTORY_BYTES, MAX_CLIPBOARD_TEXT_BYTES, MAX_FRAME_SIZE, MAX_KNOWLEDGE_DOCUMENT_BYTES, MAX_MESSAGE_SIZE, MAX_NOTE_FILE_BYTES, MAX_SHARED_FILE_BYTES, MAX_STATE_MESSAGE_BYTES, MAX_STATE_OPS_PER_MESSAGE, MAX_SYNCED_TASK_FRAME_BYTES, MAX_SYNCED_TASK_FRAME_DIMENSION, MAX_SYNCED_TASK_PROGRESS_ENTRIES, MAX_SYNCED_TASK_VISUAL_STEPS, MAX_TASK_GUIDANCE_CHARS, MAX_TEXT_LENGTH, MESSAGE_CODE_TYPES, MESSAGE_TYPE_CODES, MIN_CLIPBOARD_UNIX_TIMESTAMP_MS, MODEL_QUEUE_KIND, MODEL_TRANSFER_CATEGORIES, MODEL_TRANSFER_CATEGORY_LABELS, MODEL_TRANSFER_MIME, type Materializer, Message, MessageBuffer, type ModelPackageFileProgress, type ModelPackageFileState, type ModelPackageInstallFile, type ModelPackageInstallPlan, type ModelPackagePhase, type ModelPackageReceiveContext, type ModelPackageReceivePort, ModelPackageReceiveSink, type ModelPackageReceiveSinkOptions, ModelPackageReceiveTransaction, type ModelPackageReceiveTransactionOptions, type ModelPackageSendAttempt, ModelPackageSendCoordinator, type ModelPackageSendCoordinatorOptions, type ModelPackageSendFileContext, type ModelPackageSendObserver, type ModelPackageSendPort, type ModelPackageSendResult, type ModelPackageSendSnapshot, type ModelPackageTransferMetadata, type ModelTransferAction, type ModelTransferCategory, type ModelTransferCategoryFilter, type ModelTransferJob, type ModelTransferJobPersistence, ModelTransferJobStore, type ModelTransferJobStoreOptions, type ModelTransferMetadata, type ModelTransferPhase, type ModelTransferPickerItem, type ModelTransferRow, type ModelTransferSection, MultiTransportBridge, type MultiTransportBridgeOptions, NOTE_FILE_ENTITY, NOTE_FILE_MIME, NOTE_VAULT_CHANNEL, type NoteFileControl, type NoteFileDescriptor, type NoteFileStateFields, NoteFileSync, type NoteFileSyncAdapter, type NoteFileSyncResult, type NoteFileTransferMetadata, type NoteRevisionPlan, type NoteVaultFollowState, type NoteVaultNotice, OFFGRID_SYNC_PORT, type Op, type OpKind, OpLog, type OpLogOptions, type OpStoreDriver, type OpStoreMigrationResult, PAIRING_CODE_ALPHABET, PAIRING_CODE_COPY, PAIRING_CODE_LENGTH, PAIRING_QR_FUTURE_CLOCK_SKEW_MS, PAIRING_QR_MAX_ENCODED_BYTES, PAIRING_QR_MAX_ROUTES, PAIRING_QR_VALIDITY_MS, PAIRING_QR_VERSION, PEER_REFUSAL_REASONS, PEER_SHARING_CATEGORY_IDS, PEER_SHARING_STATE_CHANNEL, PERSONAL_MESH_ENTITLEMENT_REVALIDATION_INTERVAL_MS, PERSONAL_MESH_GOSSIP_CHANNEL, PERSONAL_MESH_GOSSIP_DEDUPE_LIMIT, PERSONAL_MESH_GOSSIP_DEDUPE_MS, PERSONAL_MESH_GOSSIP_VERSION, PORTABLE_MESSAGE_CONTEXT_KEYS, PORTABLE_MODEL_ENGINES, PROMPT_ENHANCEMENT_REASONING_LABEL, PROMPT_ENHANCEMENT_STATUS, PROTOCOL_VERSION, PairAckMessage, PairChallengeMessage, PairCompleteMessage, PairConfirmMessage, PairRejectMessage, PairRequestMessage, PairResponseMessage, PairedDevice, PairingAuthenticator, type PairingCodePersistence, type PairingCodeSnapshot, PairingEphemeralIdentity, type PairingQrDeviceIdentity, type PairingQrEncodeInput, type PairingQrEndpointCandidate, type PairingQrParseOptions, type PairingQrPayload, type PairingQrRoute, type PairingQrRouteKind, type PairingQrValidationFailure, type PairingQrValidationResult, type PairingState, PairingStatus, type ParsedChatModelOutput, type ParsedChatThinkingContent, type PeerRefusalReason, type PeerSharingCategoryId, type PeerSharingCategoryState, type PeerSharingFacts, type PeerSharingPeers, type PeerSharingState, PeerSharingStateExchange, PersistentPairingCode, type PersistentPairingCodeOptions, type PersonalMeshActivationFailureCode, type PersonalMeshActivationFailureProjection, type PersonalMeshActivationResult, type PersonalMeshAdmittedRouteAnnouncement, PersonalMeshEntitlementErrorCode, type PersonalMeshGossipAdapter, PersonalMeshGossipCoordinator, type PersonalMeshGossipMessage, type PersonalMeshGossipSnapshot, PersonalMeshReconciliationReason, PersonalMeshReconciliationSnapshot, type PersonalMeshRegistryChangedMessage, type PersonalMeshRoutesAnnouncedMessage, type PortableClipboardTextMessage, type PortableRecordIdentity, type ProjectedSyncedTool, type QueueActivityInput, type QueueItemDescriptor, REASONING_DELIMITERS, REMOVE_WINS_ENTITIES, type ReasoningDelimiter, type ReceiveCategoryDefinition, type ReceivePolicy, type ReceivedMeshFile, type RecordProvenance, type RuntimeOnlyMessageInput, SHARED_FILE_ENTITY, SHARED_FILE_FORWARDING_VERSION, SHARED_FILE_KINDS, SHARED_FILE_MAX_METADATA_JSON_BYTES, SHARED_FILE_METADATA_VERSION, SHARED_FILE_MIME, SHARED_FILE_PREVIEW_HEIGHT, SHARED_FILE_PREVIEW_WIDTH, SHARED_FILE_REPAIR_CHANNEL, SHARED_FILE_REPAIR_VERSION, SHARED_FILE_TEXT_PREVIEW_BYTES, STATE_APP_ENVELOPE_RESERVE_BYTES, SYNC_ACTIVITY_FILTERS, SYNC_ACTIVITY_TYPE_FILTERS, SYNC_AMBIENT_SOURCE_DEFINITIONS, SYNC_CONFIGURABLE_RECEIVE_CATEGORIES, SYNC_FILES_LIBRARY_COPY, SYNC_FILE_DIRECTION_FILTERS, SYNC_FILE_FILTERS, SYNC_FILE_KINDS, SYNC_FILE_VIEW_MODES, SYNC_RECEIVE_CATEGORIES, SYNC_RELEASE_WORKSPACE_CATEGORIES, SYNC_SHARING_SETTINGS_COPY, SYNC_WRITING_WORKSPACE_CATEGORY, type SharedFileContentPlacement, type SharedFileControl, SharedFileDelivery, type SharedFileDeliveryAdapter, type SharedFileDeliveryLifecycle, type SharedFileDescriptor, type SharedFileDescriptorDraft, type SharedFileForwardingMessage, type SharedFileForwardingNeed, type SharedFileKind, SharedFilePeerSelector, type SharedFilePeerSelectorAdapter, type SharedFilePreviewKind, type SharedFilePreviewOrientation, type SharedFilePreviewProjection, type SharedFileRepairAdapter, SharedFileRepairCoordinator, type SharedFileRepairNeed, SharedFileRepairScheduler, type SharedFileRepairSchedulerAdapter, type SharedFileRepairSnapshot, type SharedFileRepairStatus, type SharedFileStateFields, SharedFileSync, type SharedFileSyncAdapter, type SharedFileTransferMetadata, type StagedControlledFile, type StagedKnowledgeDocument, type StagedNoteFile, type StagedSharedFile, type StateMsg, type StateSummaryCoordinate, StateSync, type StateSyncOptions, type StateSyncProgress, type SubnetSweepOptions, type SweptEndpoint, type SyncActivityAction, type SyncActivityFact, type SyncActivityFilePresentation, type SyncActivityFilter, type SyncActivityItem, type SyncActivityProjection, type SyncActivityStatus, type SyncActivityTypeFilter, type SyncActivityVisibility, type SyncCategoryHeader, type SyncCategoryHeaderInput, type SyncCategoryHeaderKind, type SyncCategoryHeaderPeer, SyncConnection, SyncControlAction, SyncDiscoveryHealthSnapshot, type SyncExplicitFileShareDestination, type SyncExplicitFileShareProjection, type SyncFileCompletionNotificationFact, type SyncFileCompletionNotificationItem, type SyncFileDestination, type SyncFileDirectionFilter, type SyncFileFact, type SyncFileFilter, type SyncFileItem, type SyncFileNotificationTarget, type SyncFileNotificationsProjection, type SyncFileViewMode, type SyncFilesProjection, type SyncOriginDeviceOption, type SyncReceivingProjection, type SyncReceivingRow, type SyncSharingApprovalFact, type SyncSharingApprovalItem, type SyncSharingApprovalResult, type SyncSharingApprovalsProjection, type SyncSharingProjection, type SyncSharingProjectionInput, type SyncSharingSourceCapability, SyncTransportHealthSnapshot, type SyncWorkspaceCategoryId, type SyncedActionApproval, type SyncedActionApprovalDecision, type SyncedActionApprovalStatus, type SyncedAssistantTimelineEntry, type SyncedGenerationMetrics, type SyncedMessageContext, type SyncedMessageRole, type SyncedMessageTurnInput, type SyncedMessageTurnProjection, type SyncedRetrievalSource, type SyncedTaskControl, type SyncedTaskControlKind, type SyncedTaskControlOutcome, type SyncedTaskControlResult, type SyncedTaskCursor, type SyncedTaskExecutionDevice, type SyncedTaskFailure, type SyncedTaskFailureRecoveryAction, type SyncedTaskFrame, type SyncedTaskFrameMimeType, type SyncedTaskLaunch, type SyncedTaskPlan, type SyncedTaskPlanPhase, type SyncedTaskProgressEntry, type SyncedTaskRun, type SyncedTaskRunKind, type SyncedTaskRunPhase, type SyncedTaskRunStatus, type SyncedTaskToolName, type SyncedTaskVisualStep, type SyncedTaskVisualStepResult, type SyncedTaskVisualStepResultStatus, type SyncedToolArtifact, type SyncedToolResultContext, type SyncedTurnStatus, TASK_CONTROL_ENTITY, TASK_CONTROL_KINDS, TASK_CONTROL_OUTCOMES, TASK_FAILURE_RECOVERY_ACTIONS, TASK_FRAME_MIME_TYPES, TASK_GUIDANCE_CHANNEL, TASK_LAUNCH_ENTITY, TASK_ORIGIN_META_KEY, TASK_RUN_ENTITY, TASK_RUN_KINDS, TASK_RUN_PHASES, TASK_RUN_STATUSES, TASK_TOOL_NAME_BY_KIND, TASK_VISUAL_STEP_ENTITY, TASK_VISUAL_STEP_RESULT_STATUSES, THREAD_ROOT, TOOL_CALL_CLOSERS, TOOL_CALL_OPENERS, type TaskGuidanceRequest, type TaskGuidanceResult, type TaskOriginMetadata, type TaskStateWinner, TextMessage, TextTransfer, type ThreadMessage, type ThreadVersions, type ToolRevokeMessage, type TransferFileSink, type TransferFileSource, TransferProgress, type TransferSinkFactory, TransferSinkRegistry, type TransferredModelFile, type TransferredModelManifest, type TransferredModelOrigin, TransportBridge, type TransportRoute, UNKNOWN_PAIRED_DEVICE_NAME, VAULT_CHANNEL, VAULT_SNAPSHOT_KEY_BYTES, VAULT_SYNC_BATCH_BYTES, VAULT_SYNC_CATEGORY_ID, VAULT_SYNC_IDENTITY_FIELDS, VAULT_SYNC_ITEM_KINDS, VAULT_SYNC_MAX_FUTURE_SKEW_MS, VAULT_SYNC_MAX_LIST, VAULT_SYNC_MAX_STRING, VERSION, VIDEO_MODEL_ENGINE, type VaultSearchFields, type VaultSyncAuthenticator, type VaultSyncCard, VaultSyncCoordinator, type VaultSyncIdentity, type VaultSyncItem, type VaultSyncItemKind, type VaultSyncItemsMessage, type VaultSyncLogin, type VaultSyncManifestMessage, type VaultSyncMessage, type VaultSyncNote, type VaultSyncOutcome, type VaultSyncPeers, type VaultSyncRecord, type VaultSyncStamp, type VaultSyncStore, type VaultTotpAlgorithm, type VaultTotpCode, type VaultTotpParams, type VersionVector, WIRE_TIMESTAMP_FIELDS, WRITING_LEARNED_ENTITY, WRITING_PREFERENCE_ENTITY, WRITING_STYLE_GUIDE_ENTITY, WRITING_STYLE_GUIDE_MIME, WRITING_STYLE_GUIDE_VAULT_ID, WRITING_SYNCED_PREFERENCES, WRITING_SYNCED_REWRITE_MODES, type WireTimestampInput, type WritingLearned, type WritingLearnedFields, type WritingPreference, type WritingPreferenceValues, type WritingSyncedPreference, type WritingSyncedRewriteMode, XML_TOOL_CALL_FUNCTION_MARKER, XML_TOOL_CALL_PARAMETER_MARKER, acceptsIncoming, acceptsSyncedTaskRunOrigin, acceptsSyncedTaskStateOp, acceptsSyncedTaskVisualStepOrigin, activationFailureFromEntitlementError, activityCapabilities, admitAmbientDirectoryCandidate, admitClipboardHistoryRecord, admitInboundOps, admitPersonalMeshRegistryChangedMessage, admitPersonalMeshRoutesAnnouncedMessage, advanceSyncedActionApproval, advertisableAddress, ambientDeliveryAllowsCancel, ambientDeliveryAllowsDismiss, ambientDeliveryAllowsRepair, ambientDeliveryAllowsRetry, ambientDeliveryCapabilities, ambientDeliverySettled, ambientDirectoryContentKey, ambientDirectorySourceKey, appendPlace, attachmentKindFor, attachmentRendersFromPath, blobFrameAad, blobFrameCount, blobFrameLength, blobFrameNonce, blobKeyBase64, blobResumeOffset, blobSealedLength, calculateChecksum, calculateProgress, canonicalSharedFileMetadataJson, canonicalVaultSyncItem, categoryShowsInActivity, chatListPreviewLine, chatPreviewPlainText, chatQueueHeld, chatQueueHoldAfter, chatStreamPhaseFor, chatStreamPhaseIsStatus, chatStreamPhaseLabel, chatStreamPreviewExpired, chatStreamPreviewHasMessageBody, chatStreamPreviewRows, chatThread, checksumFromSha512Hex, chunkFile, classifyAmbientDocument, clipboardTextByteLength, compareVaultSyncRecords, compareVaultSyncStamps, completeChatStreamTool, completedTransferKey, contentAlreadyDelivered, controlledFileActivityId, controlledFileSyncStatus, controlledFileTrace, controlledFileTraceLine, copyClipboardHistoryRecord, countOps, createAppMessage, createAppliedWinnerCheckpointStore, createBlobMaterial, createChallengeResponse, createClipboardTextMessage, createEncryptedFrame, createEncryptedTextMessage, createErrorMessage, createFileAccept, createFileAcceptHttp, createFileAck, createFileChunk, createFileChunkFromBase64, createFileComplete, createFileCompleteStreaming, createFileReject, createFileRequest, createFileRequestHttp, createFileRequestStreaming, createFileTransfer, createHello, createKnowledgeDocumentFollowerSink, createKnowledgeDocumentStateFields, createKnowledgeDocumentTransferMetadata, createNoteFileStateFields, createNoteFileTransferMetadata, createNoteVaultNotice, createPairAck, createPairChallenge, createPairComplete, createPairConfirm, createPairReject, createPairRequest, createPairResponse, createPairedDevice, createPairingCode, createPairingState, createPeerSharingState, createPingMessage, createPongMessage, createRecordProvenance, createSharedFileDescriptor, createSharedFileStateFields, createSharedFileTransferMetadata, createSyncFileNotificationTarget, createTextMessage, createTextTransfer, createVaultSnapshotKey, createVaultSyncItemsMessages, createVaultSyncManifest, createWritingLearnedFields, createWritingPreferenceFields, createWritingStyleGuideStateFields, createWritingStyleGuideSync, createWritingStyleGuideTransferMetadata, decideAmbientShares, decideExplicitShare, decideSyncedActionApproval, decodeBase64, decodeFrameBody, decodeUTF8, decrypt, decryptMessage, decryptTextMessage, decryptToString, deriveBlobKey, deriveKey, deriveLegacyMembershipId, deriveMembershipRevocationSecret, deriveSharedSecret, describeAttachment, describeGeneratedImage, describeGeneratedVideo, deserializeMessage, durableControlLog, emptyAmbientSharePolicy, encodeBase64, encodeEncryptedFrame, encodePairingEntitlementFrame, encodePairingQrPayload, encodePlaintextFrame, encodeUTF8, encrypt, encryptMessage, fileActivitySyncId, flattenTraceDetail, forgetDeviceReceiveRule, forgetOps, formatDuration, formatEta, formatFileSize, formatPairingCode, formatPairingCodeInput, formatProgressInfo, formatTransferSpeed, gatewayDeviceKeyName, generateChallenge, generateDeviceId, generateMessageId, generatedImageMetadataJson, generatedVideoMetadataJson, getMessageLength, getMimeType, getPairedDevice, groupModelTransferItems, handlePairingMessage, incomingFileQueueRow, isAmbientShareOfflineBehavior, isBlobNonce, isBlobOffset, isBlobToken, isChatStreamFrame, isClipboardAckMessage, isClipboardHistoryRecord, isClipboardPendingDelivery, isClipboardRecordId, isClipboardSyncMessage, isClipboardTextMessage, isClipboardUnixTimestamp, isDestructiveFileDecision, isDialableBlobUrl, isDialableRemoteHost, isFileTransferInFlight, isGatewayAccessGrant, isGeneratedVideoFile, isModelTransferActive, isModelTransferMime, isPaired, isPortableSharedFile, isPromptEnhancementReasoningLabel, isPromptEnhancementStatus, isRecordProvenance, isRuntimeOnlyMessage, isSafeVaultPath, isSupportingChatContext, isSyncedTaskToolName, isTerminalActivityStatus, isTerminalTransferRecord, isVaultSyncDeviceOnly, isVaultSyncId, isWritingStyleGuidePath, keepWithinLimit, knowledgeDocumentActivityId, knowledgeDocumentAssociationDrift, knowledgeDocumentControlMismatches, knowledgeDocumentIdentityMismatches, knowledgeDocumentMetadataMatchesControl, loadOpWatermarks, loadOps, loadWinningOps, markQueuedSendNow, matchesSyncQuery, maxPartialTagSuffix, mergeAuthenticatedEndpointFacts, mergeSyncedMessageContext, mergeVaultSyncRecords, migrateOpStore, migrateOpsIntoSqlite, modelPackageAttemptId, modelPackageBytes, modelPackageIdentity, modelPackageIsComplete, modelPackagePhase, modelPackageReceiveContext, modelTransferBlocker, modelTransferCategory, modelTransferManifestFileError, modelTransferMatchesModel, modelTransferPercent, modelTransferStatusLine, neighbourVersion, newVaultSyncId, nextUnfinishedFile, normalizeAmbientOfflineBehavior, normalizeReceivePolicy, normalizeWireTimestamps, noteConflictCopyPath, noteFileActivityId, noteFileControlMismatches, noteFileMetadataMatchesControl, ogamModelTransferBlocker, openVaultSnapshot, orphanedDeliveries, outgoingFileQueueRow, parentForNext, parentOfVersion, parseAmbientDeliveryStatus, parseBlobEndpoint, parseChatModelOutput, parseChatThinkingContent, parseCompletedTransferRecord, parseEncryptedFrame, parseGatewayAccessMessage, parseKnowledgeDocumentControl, parseKnowledgeDocumentTransferMetadata, parseModelTransferMetadata, parseNoteFileControl, parseNoteFileTransferMetadata, parseNoteFileTransferMetadataFor, parseNoteVaultNotice, parsePairingCode, parsePairingQrPayload, parsePeerRefusalReason, parsePeerSharingState, parsePrivateNetworkHost, parseSharedFileControl, parseSharedFileTransferMetadata, parseSyncFileNotificationTarget, parseSyncPort, parseSyncedActionApproval, parseSyncedMessageContext, parseSyncedTaskControl, parseSyncedTaskLaunch, parseSyncedTaskRun, parseSyncedTaskVisualStep, parseTaskGuidanceRequest, parseTaskGuidanceResult, parseTaskOriginMetadata, parseToolRevokeMessage, parseVaultSyncItem, parseVaultSyncMessage, parseVaultSyncRecord, parseWireTimestamp, parseWritingLearned, parseWritingPreference, parseWritingStyleGuideTransferMetadata, partialTagSuffix, peerRefusalLine, peerRefusalReason, peerSharingCategoryLabel, persistOp, planDesktopVaultJoin, planNoteRevision, planNoteVaultFollow, platformTransferBlocker, preprocessChatMarkdown, privateNetworkConnectionFailureMessage, projectClipboardHistory, projectExplicitFileShare, projectModelTransfers, projectPairingQrRoutes, projectPersonalMeshActivationFailure, projectSharedFilePreview, projectSyncActivity, projectSyncCategoryHeader, projectSyncFileNotifications, projectSyncFiles, projectSyncReceiving, projectSyncSharing, projectSyncSharingApprovalResult, projectSyncSharingApprovals, projectSyncedMessageTurn, putVaultSyncRecords, queueActivityFacts, queueActivityFactsWithProgress, queueItemCapabilities, queueItemShowsInActivity, queuedCountByDevice, readGatewayComputerId, readGeneratedImageMetadata, readGeneratedVideoMetadata, reassembleChunks, receiveCategoriesCoverEveryFileKind, receiveCategoryForEntity, receiveCategoryForSharedFileKind, receiveCategoryForTransfer, receivedMeshContentAlreadyKnown, receivedMeshFile, removePairedDevice, requirePairingCode, resolveAmbientDocumentKinds, resolveAmbientShareRule, safeChatExternalUrl, sameSharedFileContentPlacement, sameStateFields, scoreVaultSearch, sealVaultSnapshot, searchVault, serializeMessage, serializeSyncedMessageContext, setAmbientShareRule, setVaultSyncDeviceOnly, sharedFileActivityId, sharedFileAssociationDrift, sharedFileIdentityMismatches, sharedFileKindLabel, sharedFileKindShowsInActivity, sharedFileKindShowsInLibrary, sharedFileMetadataControlMismatches, sharedFileMetadataMatchesControl, sharedFileQueueKind, sharedFileStateIsMaterialized, shouldUseBlobChannel, splitInlineReasoning, stableClipboardTextHash, startChatStreamTool, stateOpsMessageEncodedBytes, stateSummaryBucket, stripChatControlTokens, stripChatReasoningProtocol, subnetHosts, supportsAppleProximity, sweepSubnets, syncFileCompletionNotificationId, syncSharedFileSendMode, syncWorkspaceEntitySendMode, syncedMessageContentText, syncedTaskVisualStepOwner, takeNextQueued, taskOriginFromRequestMeta, taskRunKindForToolName, taskVisualStepId, threadBefore, threadParents, toWireTimestamp, updateLastConnected, validatePairingQrPayload, validatePairingQrRoute, vaultBase32Decode, vaultQueryWords, vaultSyncIdsToSend, vaultSyncItemSearchFields, vaultSyncManifestStamps, vaultSyncSharedStamps, vaultSyncStamp, vaultSyncTime, vaultSyncWinners, vaultTotpCode, verifyChallengeResponse, verifyChecksum, verifyFileIntegrity, videoModelManifest, wireTimestampMs, withDeviceOptionalReceiving, withDeviceReceiveCategory, withOptionalReceivingEnabled, withPrivateNetworkEndpoint, withReceiveCategory, writingLearnedEntityId };
