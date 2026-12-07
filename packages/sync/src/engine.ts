// SyncEngine: ties pairing and encrypted messaging together over a
// TransportBridge. Host-agnostic - give it a transport and a local device and
// it manages the handshake and routes application messages to paired peers.

import type {
  DeviceInfo,
  MembershipAckMessage,
  MembershipRevokeMessage,
  PairedDevice,
  PairEntitlementMessage,
  PairRejectMessage,
  PairRequestMessage,
  Message,
  MessageType,
} from "./types";
import {
  createPairingState,
  handlePairingMessage,
  createPairRequest,
  createPairConfirm,
  createPairedDevice,
  codeAuthenticator,
  derivePairingEntitlementChannelKey,
  PairingEntitlementCoordinator,
  type PairingAuthenticator,
  type PairingEntitlementHostAdapter,
  type PairingState,
} from "./pairing";
import {
  FrameBuffer,
  encodePlaintextFrame,
  encodeEncryptedFrame,
  encodePairingEntitlementFrame,
  type DecodedFrame,
} from "./wire";
import {
  createAppMessage,
  createHello,
  createPingMessage,
  createPongMessage,
} from "./protocol";
import { isProtocolMessage } from "./protocol/validation";
import type { SyncConnection, TransportBridge } from "./transport";
import { pairingAllowed, type DeviceCap } from "./cap";
import { createPairReject } from "./pairing";
import {
  DEFAULT_PAIRING_TIMEOUT_MS,
  PairingAttemptError,
  normalizePairingFailure,
  projectPairingAttemptActions,
  projectPairingAttemptCopy,
  type PairingConfirmationContext,
  type PairingAttemptSnapshot,
  type PairingAttemptStage,
  type PairingFailure,
  type PairingPersistence,
} from "./pairing/attempt";

function pairingPersistenceFailure(cause: unknown): PairingFailure {
  if (cause instanceof PairingAttemptError) {
    return { code: cause.code };
  }
  return {
    code: "persistence_failed",
    detail: cause instanceof Error ? cause.message : String(cause),
  };
}
import {
  deriveLegacyMembershipId,
  deriveMembershipRevocationSecret,
  generateMessageId,
} from "./crypto";
import {
  MembershipRevocationCoordinator,
  type MembershipRevocationPersistence,
  type MembershipRevocationSnapshot,
  type PendingMembershipRevocation,
} from "./membership-revocation";
import {
  PersonalMeshEntitlementError,
  type PersonalMeshRegistrationInput,
} from "./personal-mesh-entitlement";

const PAIRING_TYPES: ReadonlySet<MessageType> = new Set<MessageType>([
  "pair_request",
  "pair_challenge",
  "pair_response",
  "pair_confirm",
  "pair_complete",
  "pair_ack",
  "pair_reject",
]);
const TERMINAL_PAIRING_TYPES: ReadonlySet<MessageType> = new Set<MessageType>([
  "pair_confirm",
  "pair_complete",
  "pair_ack",
]);
const DEFAULT_HEARTBEAT_INTERVAL_MS = 10_000;
const DEFAULT_HEARTBEAT_TIMEOUT_MS = 30_000;

/**
 * Why a session ended.
 *
 * `lost` is the link failing underneath us - the peer restarted, the network moved, the heartbeat
 * went unanswered - and it is the case worth healing automatically. `requested` is this device
 * closing the session on purpose, which must be left alone.
 */
export type DisconnectReason = "lost" | "requested";

interface PairingAttemptRecord {
  snapshot: PairingAttemptSnapshot;
  result: Promise<PairedDevice>;
  resolve(device: PairedDevice): void;
  reject(error: PairingAttemptError): void;
  timer: ReturnType<typeof setTimeout>;
  session?: PeerSession;
  authenticator?: PairingAuthenticator;
  /**
   * Nobody asked for this attempt, so nobody should be told when it fails.
   *
   * A silent join is best-effort against a peer that may not support it at all - an older build, an
   * unlicensed device - and a failure there must leave the device exactly as it was, still offering
   * Pair. Surfacing it burned the pairing attempt and dead-ended the UI on a code path the user
   * could otherwise have used.
   */
  background?: boolean;
  abortController: AbortController;
  settled: boolean;
}

function terminalPairingStage(stage: PairingAttemptStage): boolean {
  return (
    stage === "paired" ||
    stage === "failed" ||
    stage === "cancelled" ||
    stage === "timed_out"
  );
}

function entitlementPairingFailure(cause: unknown): PairingFailure {
  if (cause instanceof PersonalMeshEntitlementError) {
    return { code: cause.code, detail: cause.message };
  }
  if (
    cause instanceof AggregateError &&
    cause.errors.some(
      error =>
        error instanceof PersonalMeshEntitlementError &&
        error.code === "rollback_incomplete",
    )
  ) {
    return {
      code: "rollback_incomplete",
      detail: cause.errors
        .map(error => (error instanceof Error ? error.message : String(error)))
        .join("; "),
    };
  }
  return {
    code: "registration_failed",
    detail: cause instanceof Error ? cause.message : String(cause),
  };
}

export interface SyncEngineOptions {
  localDevice: DeviceInfo;
  /** Re-read mutable address facts when a connection starts; identity remains localDevice.id. */
  describeLocalDevice?: () => DeviceInfo;
  transport: TransportBridge;
  /** Supply the passphrase for an incoming pairing (e.g. a UI prompt). Return
   * null/undefined to refuse. Not needed on the side that calls connect(). */
  getPassphrase?: (
    remote: DeviceInfo,
    context: PairingConfirmationContext,
  ) => Promise<string | null | undefined> | string | null | undefined;
  /**
   * Admit a device that is already on this licence, with no code and no prompt.
   *
   * Return the mesh authenticator to admit, or undefined to fall through to the code prompt. The
   * host answers because only it can: `decideMeshAdmission` needs the roster, the tombstones and the
   * reconciliation freshness, and the secret is derived from a licence credential that must never
   * cross into this package. Sync keeps the handshake; the host keeps the provider.
   */
  resolveMeshAdmission?: (
    remote: DeviceInfo,
  ) => Promise<PairingAuthenticator | undefined>;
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
  onMembershipRevocationChanged?: (
    snapshot: MembershipRevocationSnapshot,
  ) => void;
  onMembershipRevoked?: (
    deviceId: string,
    membershipId: string,
    direction: "local" | "remote",
  ) => void;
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
class PeerSession {
  private buffer = new FrameBuffer();
  private pairing: PairingState;
  private sharedSecret?: string;
  private authenticator?: PairingAuthenticator;
  private resumeSecret?: string;
  private helloSent = false;
  private queue: Promise<void> = Promise.resolve();
  private heartbeatTimer?: ReturnType<typeof setInterval>;
  private lastAuthenticatedAt = Date.now();
  private closed = false;
  private pairingAttemptId?: string;
  private trustPersisted = false;
  private trustCommitted = false;
  private pairingTransactionOwned = false;
  private pairingTrustBegin?: Promise<void>;
  private pairingTrustCommit?: Promise<void>;
  private pairingTrustRollback?: Promise<void>;
  private entitlement?: PairingEntitlementCoordinator;
  private entitlementSecret?: string;
  private entitlementTrustStarted = false;
  private ignorePairingFailure = false;
  private access: "active" | "revocation" = "active";
  private membershipId?: string;
  private readonly dialedDevice?: DeviceInfo;
  /** The identity selected by discovery/storage for an outbound session. Plaintext hello cannot change it. */
  private readonly expectedRemoteDevice?: DeviceInfo;
  private readonly expectedResumePurpose?: "active" | "revocation";
  private readonly expectedResumeMembershipId?: string;
  private awaitingResumeAuthentication = false;
  private resumeChallengeId?: string;
  private resumedDevice?: PairedDevice;
  private readyResolve!: () => void;
  private readyReject!: (cause: unknown) => void;
  readonly ready: Promise<void>;
  remoteDevice?: DeviceInfo;

  constructor(
    readonly conn: SyncConnection,
    private readonly engine: SyncEngine,
    private readonly opts: SyncEngineOptions,
    initiateWith?: { remote: DeviceInfo; authenticator: PairingAuthenticator },
    resumeWith?: {
      remote: DeviceInfo;
      sharedSecret: string;
      membershipId?: string;
      purpose?: "active" | "revocation";
    },
    pairingAttemptId?: string,
  ) {
    this.ready = new Promise<void>((resolve, reject) => {
      this.readyResolve = resolve;
      this.readyReject = reject;
    });
    this.ready.catch(() => {});
    this.pairingAttemptId = pairingAttemptId;
    this.membershipId = pairingAttemptId ?? resumeWith?.membershipId;
    this.expectedRemoteDevice = initiateWith?.remote ?? resumeWith?.remote;
    this.expectedResumePurpose = resumeWith
      ? (resumeWith.purpose ?? "active")
      : undefined;
    this.expectedResumeMembershipId = resumeWith?.membershipId;
    this.pairing = createPairingState(opts.localDevice, pairingAttemptId);
    if (initiateWith) {
      this.dialedDevice = initiateWith.remote;
      this.authenticator = initiateWith.authenticator;
      this.remoteDevice = initiateWith.remote;
      this.pairing = {
        ...this.pairing,
        remoteDevice: initiateWith.remote,
        authenticator: initiateWith.authenticator,
      };
    } else if (resumeWith) {
      this.remoteDevice = resumeWith.remote;
      this.resumeSecret = resumeWith.sharedSecret;
      this.access =
        resumeWith.purpose === "revocation" ? "revocation" : "active";
    }
    conn.onData((data) => this.onData(data));
    conn.onClose(() => this.close(false));
    if (initiateWith) {
      this.sendPlain(createPairRequest(this.pairing));
      this.engine._pairingWaiting(pairingAttemptId, this, initiateWith.remote);
    } else if (resumeWith) {
      // Reconnect: greet with a plaintext hello so the peer resumes with the
      // stored secret. The secret only goes "live" once hello round-trips.
      this.sendPlain(
        createHello(
          { ...(opts.describeLocalDevice?.() ?? opts.localDevice), id: opts.localDevice.id },
          resumeWith.membershipId
            ? {
                purpose: resumeWith.purpose ?? "active",
                membershipId: resumeWith.membershipId,
              }
            : undefined,
        ),
      );
      this.helloSent = true;
    }
  }

  get pairedSecret(): string | undefined {
    return this.sharedSecret;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  /** Send an application message to this peer (must be paired). */
  sendMessage(message: Message): boolean {
    if (
      this.access !== "active" ||
      !this.sharedSecret ||
      !isProtocolMessage(message) ||
      message.type === "pair_entitlement" ||
      !this.remoteDevice ||
      this.engine._applicationTrafficBlocked(
        this.remoteDevice.id,
        this.membershipId,
      )
    ) {
      return false;
    }
    this.conn.send(encodeEncryptedFrame(message, this.sharedSecret));
    return true;
  }

  sendMembership(
    message: MembershipRevokeMessage | MembershipAckMessage,
  ): boolean {
    if (!this.sharedSecret || !isProtocolMessage(message)) return false;
    this.conn.send(encodeEncryptedFrame(message, this.sharedSecret));
    return true;
  }

  hasMembership(deviceId: string, membershipId: string): boolean {
    return (
      this.remoteDevice?.id === deviceId && this.membershipId === membershipId
    );
  }

  private sendPlain(message: Message): void {
    this.conn.send(encodePlaintextFrame(message));
  }

  private sendPairingProtocol(message: Message): void {
    if (!TERMINAL_PAIRING_TYPES.has(message.type)) {
      this.sendPlain(message);
      return;
    }
    if (!this.sharedSecret) {
      throw new Error("terminal pairing message requires an authenticated key");
    }
    this.conn.send(encodeEncryptedFrame(message, this.sharedSecret));
  }

  async rejectPairing(reason: string): Promise<void> {
    await this.rollbackPairingTransaction();
    this.sendPlain(createPairReject(reason));
    setTimeout(() => {
      this.detachPairingAttempt();
      this.close();
    }, 0);
  }

  private onData(data: Uint8Array): void {
    this.buffer.append(data);
    this.drainAvailableFrames();
  }

  private drainAvailableFrames(): void {
    const frames = this.buffer.drain(this.sharedSecret, this.entitlementSecret);
    // Serialize handling so async passphrase prompts keep handshake order.
    for (const f of frames) {
      // A remote cancel/timeout must be able to abort an open confirmation prompt. Queuing this
      // terminal signal behind getPassphrase would leave both the prompt and socket stuck.
      if (f.kind === "plaintext" && f.message.type === "pair_reject") {
        void this.route(f);
        continue;
      }
      this.queue = this.queue.then(() => this.route(f));
    }
  }

  private async route(frame: DecodedFrame): Promise<void> {
    const { message } = frame;
    // Trust establishment is the only plaintext protocol. Once a peer is paired, application and
    // transfer traffic must authenticate through the encrypted frame kind.
    if (frame.kind === "plaintext" && message.type === "hello") {
      await this.handleHello(message);
      return;
    }
    // Who listens here: the id this device already publishes over mDNS, nothing more. Lets a
    // device that cannot use mDNS find the right peer before it sends a pairing code (OGAD#276).
    if (frame.kind === "plaintext" && message.type === "whois") {
      this.sendPlain({
        type: "whois_reply",
        id: message.id,
        timestamp: Date.now(),
        payload: { id: this.opts.localDevice.id },
      });
      setTimeout(() => this.close(), 0);
      return;
    }
    if (
      frame.kind === "plaintext" &&
      TERMINAL_PAIRING_TYPES.has(message.type)
    ) {
      await this.failPairingWith({
        code: "protocol_error",
        detail: "terminal pairing message was not authenticated",
      });
      return;
    }
    if (frame.kind === "plaintext" && PAIRING_TYPES.has(message.type)) {
      await this.handlePairing(message);
      return;
    }
    if (
      frame.kind === "pairing_entitlement" &&
      message.type === "pair_entitlement"
    ) {
      await this.handlePairingEntitlement(message as PairEntitlementMessage);
      return;
    }
    if (
      frame.kind === "encrypted" &&
      TERMINAL_PAIRING_TYPES.has(message.type) &&
      this.sharedSecret
    ) {
      await this.handlePairing(message);
      return;
    }
    if (
      frame.kind === "encrypted" &&
      !PAIRING_TYPES.has(message.type) &&
      message.type !== "pair_entitlement" &&
      message.type !== "hello" &&
      this.sharedSecret &&
      this.remoteDevice
    ) {
      if (message.type === "ping") {
        if (!this.awaitingResumeAuthentication) {
          this.lastAuthenticatedAt = Date.now();
        }
        this.sendResumeControl(createPongMessage(message.id));
        return;
      }
      if (message.type === "pong") {
        if (
          this.awaitingResumeAuthentication &&
          message.id === this.resumeChallengeId
        ) {
          this.lastAuthenticatedAt = Date.now();
          this.completeResumeAuthentication();
        } else if (!this.awaitingResumeAuthentication) {
          this.lastAuthenticatedAt = Date.now();
        }
        return;
      }
      // Until the peer answers this session's fresh challenge, even a decryptable replay from an old
      // session is not sufficient to publish this route or deliver application/revocation traffic.
      if (this.awaitingResumeAuthentication) return;
      this.lastAuthenticatedAt = Date.now();
      if (
        message.type === "membership_revoke" ||
        message.type === "membership_ack"
      ) {
        await this.engine._membershipMessage(
          this.remoteDevice.id,
          message as MembershipRevokeMessage | MembershipAckMessage,
          this,
        );
        return;
      }
      if (this.access !== "active") return;
      if (message.type === "app") {
        const p = message.payload as { channel: string; data: unknown };
        this.opts.onAppMessage?.(this.remoteDevice.id, p.channel, p.data);
      } else {
        this.opts.onMessage?.(this.remoteDevice.id, message);
      }
    }
  }

  /** Promote a resumed socket only after one frame has authenticated under the selected secret. */
  private completeResumeAuthentication(): void {
    if (!this.awaitingResumeAuthentication || !this.resumedDevice) return;
    this.awaitingResumeAuthentication = false;
    this.resumeChallengeId = undefined;
    const resumed = this.resumedDevice;
    if (this.access === "revocation" && this.membershipId) {
      this.engine._registerRevocation(resumed.id, this.membershipId, this);
      this.readyResolve();
      return;
    }
    this.engine._registerPaired(resumed.id, this);
    this.opts.onPaired?.(resumed);
    this.readyResolve();
  }

  private sendResumeControl(message: Message): void {
    if (!this.sharedSecret || !isProtocolMessage(message)) return;
    this.conn.send(encodeEncryptedFrame(message, this.sharedSecret));
  }

  /** Resume an already-paired device using the stored secret (no handshake). */
  private async handleHello(message: Message): Promise<void> {
    const payload = (
      message as {
        payload: {
          deviceInfo: DeviceInfo;
          purpose?: "active" | "revocation";
          membershipId?: string;
        };
      }
    ).payload;
    const remote = payload.deviceInfo;
    const purpose = payload.purpose ?? "active";
    // A new pairing replaces the credential for this peer. A resume with the old credential must not
    // cross that transaction and become the live route after the new trust commits.
    if (
      purpose === "active" &&
      this.engine._pairingOperationInProgress(remote.id, this)
    ) {
      this.sendPlain(createPairReject("pairing_in_progress"));
      this.opts.onPairingFailed?.(remote, "pairing_in_progress");
      this.readyReject(new Error("pairing_in_progress"));
      setTimeout(() => this.close(), 0);
      return;
    }
    const remoteIdentityMismatch =
      this.expectedRemoteDevice && remote.id !== this.expectedRemoteDevice.id;
    if (
      remoteIdentityMismatch ||
      (this.expectedResumePurpose && purpose !== this.expectedResumePurpose) ||
      (this.expectedRemoteDevice &&
        payload.membershipId !== this.expectedResumeMembershipId)
    ) {
      // Discovery chooses an endpoint, never the identity at that endpoint. A plaintext hello that
      // claims a different id must not move a stored bilateral secret onto another device record.
      this.sendPlain(createPairReject("protocol_error"));
      this.opts.onPairingFailed?.(this.expectedRemoteDevice, "protocol_error");
      this.readyReject(
        new Error(remoteIdentityMismatch ? "remote_identity_mismatch" : "protocol_error"),
      );
      this.conn.close();
      return;
    }
    const pinnedRemote = this.expectedRemoteDevice ?? remote;
    this.remoteDevice = pinnedRemote;
    this.access = purpose;
    this.membershipId = payload.membershipId ?? this.membershipId;
    let secret = this.resumeSecret;
    if (!secret && purpose === "revocation" && this.membershipId) {
      secret = await this.opts.membershipPersistence?.getRevocationSecret(
        remote.id,
        this.membershipId,
      );
      if (!secret) {
        const active = await this.opts.membershipPersistence?.getActive(
          remote.id,
        );
        const activeMembershipId = active
          ? (active.membershipId ??
            deriveLegacyMembershipId(
              active.sharedSecret,
              this.opts.localDevice.id,
              active.id,
            ))
          : undefined;
        if (active && activeMembershipId === this.membershipId) {
          secret = deriveMembershipRevocationSecret(
            active.sharedSecret,
            this.membershipId,
          );
        }
      }
    }
    if (!secret && purpose === "active") {
      secret = this.opts.getSharedSecret?.(remote.id);
    }
    if (!secret) {
      // Tell the stale peer why resume failed before closing. Without this signal, the peer keeps
      // retrying a credential this device no longer trusts and can never offer a repair action.
      this.sendPlain(createPairReject("unknown_device", this.opts.localDevice));
      this.opts.onPairingFailed?.(remote, "unknown_device");
      this.readyReject(new Error("unknown_device"));
      // Closed on the NEXT tick, exactly as rejectPairing does. A pair_reject is routed
      // asynchronously by the peer, so closing in this tick tears the socket down first and the
      // peer reports a dropped connection instead of a stale credential. It then keeps the record
      // this device just refused and retries the same resume for ever.
      setTimeout(() => this.close(), 0);
      return;
    }
    this.sharedSecret = secret;
    if (!this.helloSent) {
      this.sendPlain(
        createHello(
          { ...(this.opts.describeLocalDevice?.() ?? this.opts.localDevice), id: this.opts.localDevice.id },
          this.membershipId
            ? { purpose, membershipId: this.membershipId }
            : undefined,
        ),
      );
      this.helloSent = true;
    }
    // A revocation session is not a route. It carries one idempotent message, keyed by the
    // membership it retires, and it publishes nothing the user can see or send on. Holding it behind
    // the challenge stopped the one message that MUST arrive on a poor link: the answer to the
    // challenge is itself a frame that can be lost, and then the eviction is never delivered at all.
    if (purpose === "revocation" && this.membershipId) {
      this.engine._registerRevocation(pinnedRemote.id, this.membershipId, this);
      this.startHeartbeat();
      this.readyResolve();
      return;
    }
    this.resumedDevice = {
      ...pinnedRemote,
      sharedSecret: secret,
      ...(this.membershipId ? { membershipId: this.membershipId } : {}),
      pairedAt: Date.now(),
    };
    this.awaitingResumeAuthentication = true;
    // Hello is intentionally plaintext so the receiver can select a stored secret. Prove that both
    // endpoints actually hold that secret before exposing the route as connected: this encrypted ping
    // is the first frame a spoofed discovery endpoint cannot manufacture.
    this.startHeartbeat();
    const challenge = { ...createPingMessage(), id: generateMessageId() };
    this.resumeChallengeId = challenge.id;
    this.sendResumeControl(challenge);
  }

  private async handlePairing(message: Message): Promise<void> {
    if (message.type === "pair_reject" && this.expectedRemoteDevice) {
      const rejectedBy = (message as PairRejectMessage).payload.deviceInfo;
      if (rejectedBy && rejectedBy.id !== this.expectedRemoteDevice.id) {
        this.opts.onPairingFailed?.(
          this.expectedRemoteDevice,
          "protocol_error",
        );
        this.readyReject(new Error("remote_identity_mismatch"));
        this.close();
        return;
      }
    }
    // First inbound pair_request: enforce the device cap, then obtain the authenticator.
    if (message.type === "pair_request" && this.authenticator == null) {
      const remote = (message as { payload: { deviceInfo: DeviceInfo } })
        .payload.deviceInfo;
      const wantsMesh = (message as PairRequestMessage).payload.auth === "mesh";
      this.remoteDevice = remote;
      const incoming = this.engine._beginIncomingPairing(
        remote,
        this,
        wantsMesh,
      );
      this.pairingAttemptId = incoming?.attemptId;
      if (!incoming) {
        void this.rejectPairing("pairing_in_progress");
        return;
      }
      if (incoming.authenticator) this.authenticator = incoming.authenticator;
      if (
        !pairingAllowed(this.opts.cap, remote.id) &&
        !this.opts.pairingEntitlement
      ) {
        this.sendPlain(createPairReject("device_cap_reached"));
        this.engine._failPairing(this.pairingAttemptId, {
          code: "device_cap_reached",
        });
        setTimeout(() => this.close(), 0);
        return;
      }
      const context = this.engine._pairingConfirmationContext(
        this.pairingAttemptId,
      );
      // A device on our own licence joins with no code and no prompt. Asked BEFORE the prompt,
      // because prompting first and admitting afterwards is the prompt the decision removes.
      // The host owns the decision and the secret; this engine never sees a credential.
      //
      // ONLY when the initiator said it authenticated with the mesh secret. Deciding this side
      // unilaterally would derive under a different context from an initiator that used a code, so the
      // proofs could never verify and an ordinary coded pairing between two licensed devices - the
      // case that works today - would start failing. Both sides use the same kind or neither does.
      if (wantsMesh) {
        this.authenticator ??= await this.opts.resolveMeshAdmission?.(remote);
        // Declared mesh and we cannot answer in kind: REFUSE rather than prompt. The initiator will
        // authenticate with a mesh secret, so a human-typed code cannot produce a matching proof -
        // the prompt would ask someone to do something that cannot work, on a join they never
        // started. The far side treats the refusal as expected and leaves the device pairable.
        if (!this.authenticator) {
          this.sendPlain(createPairReject("pairing_refused"));
          this.engine._failPairing(this.pairingAttemptId, {
            code: "pairing_refused",
          });
          setTimeout(() => this.close(), 0);
          return;
        }
      }
      if (!this.authenticator) {
        const code = context
          ? await this.opts.getPassphrase?.(remote, context)
          : null;
        if (code == null) {
          this.sendPlain(createPairReject("pairing_refused"));
          this.engine._failPairing(this.pairingAttemptId, {
            code: "pairing_refused",
          });
          setTimeout(() => this.close(), 0);
          return;
        }
        this.authenticator = codeAuthenticator(code);
      }
    }

    const { newState, response, persistTrust } = handlePairingMessage(
      this.pairing,
      message,
      this.authenticator,
    );
    this.pairing = newState;
    if (newState.sharedSecret) this.sharedSecret = newState.sharedSecret;
    if (newState.remoteDevice) this.remoteDevice = newState.remoteDevice;
    if (newState.membershipId) this.membershipId = newState.membershipId;
    if (
      newState.sharedSecret &&
      newState.transcriptHash &&
      !this.entitlementSecret
    ) {
      this.entitlementSecret = derivePairingEntitlementChannelKey(
        newState.sharedSecret,
        newState.transcriptHash,
      );
    }
    if (
      newState.status !== "failed" &&
      (message.type === "pair_challenge" || message.type === "pair_response")
    ) {
      if (response) this.sendPairingProtocol(response);
      await this.startPairingEntitlement();
      return;
    }
    if (persistTrust) {
      const began = await this.beginPairingTrust();
      if (!began) {
        return;
      }
    }
    if (newState.status === "success") {
      const candidate = createPairedDevice(newState);
      const paired = candidate ? this.preserveDialedEndpoint(candidate) : null;
      if (paired) {
        try {
          const commit = Promise.resolve(
            this.opts.pairingPersistence?.commit(paired),
          );
          this.pairingTrustCommit = commit;
          await commit;
          this.trustCommitted = true;
          this.releasePairingTransaction();
          await this.entitlement?.finalize().catch(() => {});
          this.engine._supersedeMembershipRevocations(paired.id);
        } catch (cause) {
          await this.failPairingWith(pairingPersistenceFailure(cause));
          return;
        }
        // This session can lose a duplicate-pairing race while its host commit is in progress. The
        // durable commit still stands, but a closed socket is never published as the live route and
        // never settles the attempt now owned by the winning session.
        if (this.closed) return;
        this.engine._registerPaired(paired.id, this);
        this.startHeartbeat();
        // The peer must observe terminal pairing before host callbacks can emit encrypted app
        // traffic. Ordered transports preserve this frame before anything sent from onPaired.
        if (response) this.sendPairingProtocol(response);
        this.opts.onPaired?.(paired);
        this.engine._completePairing(this.pairingAttemptId, paired);
        this.readyResolve();
      }
    } else if (newState.status === "failed") {
      if (response) this.sendPairingProtocol(response);
      const failure = normalizePairingFailure(
        newState.error ?? "protocol_error",
      );
      await this.rollbackPairingTransaction();
      if (this.pairingAttemptId) {
        this.engine._failPairing(this.pairingAttemptId, failure);
      } else if (!this.ignorePairingFailure) {
        this.opts.onPairingFailed?.(this.remoteDevice, failure.code);
      }
      // The failure owns the reason, not the teardown that follows it. close() rejects `ready` with
      // a flat "connection_lost", so without this the caller cannot tell a credential this peer no
      // longer holds from a network blip - and a stale record is retried for ever instead of being
      // dropped and re-paired.
      this.readyReject(new Error(failure.code));
      if (response) {
        setTimeout(() => this.close(), 0);
      } else {
        this.close();
      }
    } else if (response) {
      this.sendPairingProtocol(response);
    }
  }

  private async startPairingEntitlement(): Promise<void> {
    if (this.entitlement) {
      this.drainAvailableFrames();
      return;
    }
    if (
      !this.opts.pairingEntitlement ||
      !this.entitlementSecret ||
      !this.remoteDevice ||
      !this.membershipId
    ) {
      await this.failPairingWith({ code: "entitlement_unavailable" });
      return;
    }
    this.entitlement = new PairingEntitlementCoordinator({
      role: this.dialedDevice ? "initiator" : "responder",
      localRegistration: this.pairingRegistration(this.opts.localDevice),
      remoteRegistration: this.pairingRegistration(this.remoteDevice),
      adapter: this.opts.pairingEntitlement,
    });
    try {
      const transition = await this.entitlement.start();
      for (const outbound of transition.outbound) {
        this.sendPairingEntitlement(outbound);
      }
      this.drainAvailableFrames();
    } catch (cause) {
      await this.failPairingWith(entitlementPairingFailure(cause));
    }
  }

  private async handlePairingEntitlement(
    message: PairEntitlementMessage,
  ): Promise<void> {
    if (!this.entitlement) {
      await this.startPairingEntitlement();
    }
    if (!this.entitlement) return;
    try {
      const transition = await this.entitlement.receive(message.payload);
      for (const outbound of transition.outbound) {
        this.sendPairingEntitlement(outbound);
      }
      const rejected = transition.outbound.find(
        (candidate) => candidate.payload.kind === "reject",
      );
      if (rejected?.payload.kind === "reject") {
        await this.failPairingWith({
          code: rejected.payload.code,
        });
        return;
      }
      if (
        transition.readyForTrust &&
        !this.dialedDevice &&
        !this.entitlementTrustStarted
      ) {
        this.entitlementTrustStarted = true;
        const began = await this.beginPairingTrust();
        if (!began) return;
        this.sendPairingProtocol(createPairConfirm(this.opts.localDevice));
      }
    } catch (cause) {
      await this.failPairingWith(entitlementPairingFailure(cause));
    }
  }

  private sendPairingEntitlement(message: PairEntitlementMessage): void {
    if (!this.entitlementSecret) {
      throw new Error("pairing entitlement channel is unavailable");
    }
    this.conn.send(
      encodePairingEntitlementFrame(message, this.entitlementSecret),
    );
  }

  private pairingRegistration(
    device: DeviceInfo,
  ): PersonalMeshRegistrationInput {
    return {
      syncDeviceId: device.id,
      deviceName: device.name,
      platform: device.platform,
    };
  }

  private async beginPairingTrust(): Promise<boolean> {
    if (this.trustPersisted) return true;
    const candidate = this.pairingCandidate();
    if (!candidate) {
      await this.failPairingWith({ code: "protocol_error" });
      return false;
    }
    try {
      await this.engine._acquirePairingTransaction(candidate.id, this);
      this.pairingTransactionOwned = true;
      if (this.closed) {
        this.releasePairingTransaction();
        return false;
      }
      const begin = Promise.resolve(
        this.opts.pairingPersistence?.begin(candidate),
      );
      this.pairingTrustBegin = begin;
      await begin;
      this.trustPersisted = true;
      if (this.closed) {
        await this.rollbackPairingTrust();
        return false;
      }
      // The staged replacement now has one owner. Retire old resume/live sessions before they can
      // authenticate with the credential this transaction is replacing.
      this.engine._supersedeSessionsForPairing(candidate.id, this);
      return true;
    } catch (cause) {
      await this.failPairingWith(pairingPersistenceFailure(cause));
      return false;
    }
  }

  detachPairingAttempt(): void {
    this.pairingAttemptId = undefined;
    this.ignorePairingFailure = true;
  }

  close(closeTransport = true): void {
    if (this.closed) return;
    this.closed = true;
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = undefined;
    if (closeTransport) this.conn.close();
    this.readyReject(new Error("connection_lost"));
    if (!this.trustCommitted) {
      void this.rollbackPairingTransaction().finally(() =>
        this.engine._pairingSessionClosed(this.pairingAttemptId),
      );
    } else {
      this.engine._pairingSessionClosed(this.pairingAttemptId);
    }
    this.engine._removeSession(this);
  }

  private pairingCandidate(): PairedDevice | undefined {
    if (!this.remoteDevice || !this.sharedSecret) return undefined;
    return this.preserveDialedEndpoint({
      ...this.remoteDevice,
      sharedSecret: this.sharedSecret,
      ...(this.membershipId ? { membershipId: this.membershipId } : {}),
      pairedAt: Date.now(),
    });
  }

  private preserveDialedEndpoint(device: PairedDevice): PairedDevice {
    if (!this.dialedDevice || this.dialedDevice.id !== device.id) return device;
    return {
      ...device,
      host: this.dialedDevice.host,
      port: this.dialedDevice.port,
    };
  }

  private async rollbackPairingTrust(): Promise<void> {
    if (this.pairingTrustRollback) return this.pairingTrustRollback;
    const rollback = (async () => {
      await this.pairingTrustBegin?.catch(() => undefined);
      await this.pairingTrustCommit?.catch(() => undefined);
      if (
        this.trustPersisted &&
        !this.trustCommitted &&
        this.remoteDevice
      ) {
        this.trustPersisted = false;
        await this.opts.pairingPersistence?.rollback(this.remoteDevice.id);
      }
      this.releasePairingTransaction();
    })();
    this.pairingTrustRollback = rollback;
    return rollback;
  }

  private releasePairingTransaction(): void {
    if (!this.pairingTransactionOwned || !this.remoteDevice) return;
    this.pairingTransactionOwned = false;
    this.engine._releasePairingTransaction(this.remoteDevice.id, this);
  }

  private async rollbackPairingTransaction(): Promise<void> {
    const rollbackEntitlement = async (): Promise<void> => {
      await this.entitlement?.rollback();
    };
    await Promise.allSettled([this.rollbackPairingTrust(), rollbackEntitlement()]);
  }

  private async failPairingWith(failure: PairingFailure): Promise<void> {
    await this.rollbackPairingTransaction();
    this.sendPlain(createPairReject(failure.code));
    this.engine._failPairing(this.pairingAttemptId, failure);
    setTimeout(() => this.close(), 0);
  }

  private startHeartbeat(): void {
    if (this.heartbeatTimer) return;
    this.lastAuthenticatedAt = Date.now();
    const intervalMs =
      this.opts.heartbeatIntervalMs ?? DEFAULT_HEARTBEAT_INTERVAL_MS;
    const timeoutMs =
      this.opts.heartbeatTimeoutMs ?? DEFAULT_HEARTBEAT_TIMEOUT_MS;
    this.heartbeatTimer = setInterval(() => {
      if (Date.now() - this.lastAuthenticatedAt >= timeoutMs) {
        this.close();
        return;
      }
      this.sendMessage(createPingMessage());
    }, intervalMs);
    this.heartbeatTimer.unref?.();
  }
}

export class SyncEngine {
  private sessions = new Set<PeerSession>();
  private paired = new Map<string, PeerSession>();
  /** Devices whose next close this device asked for, so it is not mistaken for a failure. */
  private deliberateCloses = new Set<string>();
  /** Set once stop() begins: every close from then on is deliberate. */
  private stopping = false;
  private pairingAttempts = new Map<string, PairingAttemptRecord>();
  private latestPairingAttemptByDevice = new Map<string, string>();
  /**
   * One host persistence transaction per remote device.
   *
   * Host stores stage by device id. Without the same ownership here, a losing duplicate session can
   * roll back the winning session's staged secret, or a late resume can publish the credential that
   * the transaction just replaced.
   */
  private pairingTransactionByDevice = new Map<
    string,
    {
      owner: PeerSession;
      released: Promise<void>;
      release: () => void;
    }
  >();
  private revocationSessions = new Map<string, PeerSession>();
  private inboundMembershipSessions = new Map<string, PeerSession>();
  private blockedMemberships = new Map<string, string>();
  private readonly membershipRevocation?: MembershipRevocationCoordinator;

  constructor(private readonly opts: SyncEngineOptions) {
    const intervalMs =
      opts.heartbeatIntervalMs ?? DEFAULT_HEARTBEAT_INTERVAL_MS;
    const timeoutMs = opts.heartbeatTimeoutMs ?? DEFAULT_HEARTBEAT_TIMEOUT_MS;
    const pairingTimeoutMs =
      opts.pairingTimeoutMs ?? DEFAULT_PAIRING_TIMEOUT_MS;
    if (
      !Number.isSafeInteger(intervalMs) ||
      intervalMs <= 0 ||
      !Number.isSafeInteger(timeoutMs) ||
      timeoutMs <= intervalMs ||
      !Number.isSafeInteger(pairingTimeoutMs) ||
      pairingTimeoutMs <= 0
    ) {
      throw new Error(
        "heartbeat and pairing timeouts must be positive, with heartbeat timeout greater than its interval",
      );
    }
    if (opts.membershipPersistence) {
      this.membershipRevocation = new MembershipRevocationCoordinator({
        localDeviceId: opts.localDevice.id,
        persistence: opts.membershipPersistence,
        channel: {
          blockApplicationTraffic: (deviceId, membershipId) => {
            this.blockedMemberships.set(deviceId, membershipId);
          },
          sendOnActiveSession: (deviceId, message) =>
            this.paired.get(deviceId)?.sendMembership(message) ?? false,
          connectRestricted: (pending) => this.connectRevocation(pending),
          sendOnRestrictedSession: (deviceId, membershipId, message) =>
            this.revocationSessions
              .get(this.revocationKey(deviceId, membershipId))
              ?.sendMembership(message) ?? false,
          sendAcknowledgement: (deviceId, membershipId, message) =>
            this.inboundMembershipSessions
              .get(message.payload.revocationId)
              ?.sendMembership(message) ??
            this.sessionForMembership(deviceId, membershipId)?.sendMembership(
              message,
            ) ??
            false,
          closeMembershipSession: (deviceId, membershipId) => {
            this.sessionForMembership(deviceId, membershipId)?.close();
          },
        },
        onChanged: opts.onMembershipRevocationChanged,
        onRevoked: opts.onMembershipRevoked,
      });
    }
  }

  /** Start accepting inbound connections on `port`. */
  async start(port: number): Promise<void> {
    await this.opts.transport.listen(port, (conn) => {
      this.sessions.add(new PeerSession(conn, this, this.opts));
    });
    await this.membershipRevocation?.start();
  }

  /** Dial a discovered device and begin pairing with `passphrase`.
   *
   * A legacy host without the entitlement transaction is refused at the cap. Entitlement-aware
   * hosts continue into the restricted handshake because that transaction owns deterministic
   * oldest-installation replacement before the new trust can commit.
   */
  async pair(device: DeviceInfo, passphrase: string): Promise<PairedDevice> {
    return this.pairWith(device, codeAuthenticator(passphrase));
  }

  /**
   * Pair using an authenticator that is not a typed code - today, the mesh secret behind a silent
   * join. Everything past this point is the SAME handshake: one path to trust, so the silent join
   * cannot quietly skip a step the coded one performs.
   */
  async pairWith(
    device: DeviceInfo,
    authenticator: PairingAuthenticator,
  ): Promise<PairedDevice> {
    // A silent attempt's rejection is expected traffic, not a fault: the peer may simply not support
    // codeless admission. The caller still gets the rejection; this only stops an unobserved one
    // from crashing the host.
    const existing = this.activePairingAttempt(device.id);
    if (existing) {
      // A DELIBERATE pairing supersedes a silent one already in flight. Joining it instead meant the
      // user's tap returned a background attempt that raises no UI, so the screen sat there showing
      // nothing while an invisible attempt ran - the code path looked broken because a silent join
      // the user never asked for had got there first.
      if (existing.background && authenticator.kind !== "mesh") {
        existing.session?.close();
        this.failPairing(existing, { code: "cancelled" });
      } else {
        return existing.result;
      }
    }
    const attempt = this.createPairingAttempt(
      device,
      "outgoing",
      "connecting",
      authenticator,
    );
    if (
      !pairingAllowed(this.opts.cap, device.id) &&
      !this.opts.pairingEntitlement
    ) {
      this.failPairing(attempt, { code: "device_cap_reached" });
      return attempt.result;
    }
    const connect = this.opts.transport.connect(
      device.host,
      device.port,
      device,
    );
    connect
      .then((conn) => {
        if (attempt.settled) conn.close();
      })
      .catch(() => {});
    let conn: SyncConnection;
    try {
      conn = await Promise.race([
        connect,
        attempt.result.then(
          () => Promise.reject(new PairingAttemptError("protocol_error")),
          (error) => Promise.reject(error),
        ),
      ]);
    } catch (cause) {
      if (!attempt.settled) {
        this.failPairing(attempt, {
          code: "transport_unavailable",
          detail: cause instanceof Error ? cause.message : String(cause),
        });
      }
      return attempt.result;
    }
    if (attempt.settled) {
      conn.close();
      return attempt.result;
    }
    const session = new PeerSession(
      conn,
      this,
      this.opts,
      { remote: device, authenticator },
      undefined,
      attempt.snapshot.id,
    );
    attempt.session = session;
    this.sessions.add(session);
    return attempt.result;
  }

  /** Cancel the exact active handshake for a device. Terminal attempts remain visible until retry
   * replaces them or the host dismisses them. */
  async cancelPairing(deviceId: string): Promise<boolean> {
    const attempt = this.activePairingAttempt(deviceId);
    if (!attempt) return false;
    await attempt.session?.rejectPairing("cancelled");
    this.transitionPairingAttempt(attempt, "cancelled", { code: "cancelled" });
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    return true;
  }

  listPairingAttempts(): PairingAttemptSnapshot[] {
    return [...this.pairingAttempts.values()]
      .map(({ snapshot }) => snapshot)
      .sort((left, right) => left.startedAt - right.startedAt);
  }

  dismissPairingAttempt(attemptId: string): boolean {
    const attempt = this.pairingAttempts.get(attemptId);
    if (!attempt || !terminalPairingStage(attempt.snapshot.stage)) return false;
    this.pairingAttempts.delete(attemptId);
    if (
      this.latestPairingAttemptByDevice.get(attempt.snapshot.device.id) ===
      attemptId
    ) {
      this.latestPairingAttemptByDevice.delete(attempt.snapshot.device.id);
    }
    return true;
  }

  /** Reconnect to an already-paired device using its stored shared secret,
   * skipping the pairing handshake. Used for auto-reconnect on discovery. */
  /**
   * The device id listening at host:port, or undefined when nothing answers in time (an older app
   * or not Off Grid at all). Sends no credential and starts no pairing.
   */
  async identify(
    host: string,
    port: number,
    timeoutMs = 1_500,
  ): Promise<string | undefined> {
    let conn: SyncConnection;
    const started = Date.now();
    try {
      // The deadline covers the dial too: an address with nobody behind it can take seconds to fail.
      const connecting = this.opts.transport.connect(host, port);
      let deadline: ReturnType<typeof setTimeout> | undefined;
      try {
        conn = await Promise.race([
          connecting,
          new Promise<never>((_, reject) => {
            deadline = setTimeout(() => {
              // A dial that lands after the deadline is closed, not left open on both ends.
              connecting.then(
                (late) => late.close(),
                () => undefined,
              );
              reject(new Error("timeout"));
            }, timeoutMs);
          }),
        ]);
      } finally {
        clearTimeout(deadline);
      }
    } catch {
      return undefined;
    }
    timeoutMs = Math.max(timeoutMs - (Date.now() - started), 1);
    const frames = new FrameBuffer();
    return new Promise<string | undefined>((resolve) => {
      let done = false;
      const finish = (id: string | undefined): void => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(id);
        conn.close();
      };
      const timer = setTimeout(() => finish(undefined), timeoutMs);
      conn.onData((data) => {
        frames.append(data);
        for (const frame of frames.drain()) {
          if (frame.kind === "plaintext" && frame.message.type === "whois_reply") {
            finish((frame.message.payload as { id: string }).id);
            return;
          }
        }
      });
      conn.onClose(() => finish(undefined));
      conn.send(
        encodePlaintextFrame({
          type: "whois",
          id: Math.random().toString(36).slice(2, 10),
          timestamp: Date.now(),
        }),
      );
    });
  }

  async reconnect(
    device: DeviceInfo,
    sharedSecret: string,
    membershipId?: string,
  ): Promise<void> {
    if (this._pairingOperationInProgress(device.id)) {
      throw new PairingAttemptError("pairing_in_progress");
    }
    const conn = await this.opts.transport.connect(
      device.host,
      device.port,
      device,
    );
    const session = new PeerSession(conn, this, this.opts, undefined, {
      remote: device,
      sharedSecret,
      membershipId,
      purpose: "active",
    });
    this.sessions.add(session);
    // Reconnect is complete only when the peer answers this session's fresh encrypted challenge.
    // Callers can therefore distinguish a TCP socket from an authenticated resumed route.
    await session.ready;
  }

  /** Send an application message to an already-paired device. */
  send(deviceId: string, message: Message): boolean {
    return this.paired.get(deviceId)?.sendMessage(message) ?? false;
  }

  /** Send a generic app-channel message (encrypted) to a paired device. */
  sendApp(deviceId: string, channel: string, data: unknown): boolean {
    return this.send(deviceId, createAppMessage(channel, data));
  }

  isPaired(deviceId: string): boolean {
    const session = this.paired.get(deviceId);
    return (
      session !== undefined &&
      !this._applicationTrafficBlocked(
        deviceId,
        this.blockedMemberships.get(deviceId),
      )
    );
  }

  async forget(
    deviceId: string,
    expectedMembershipId?: string,
  ): Promise<MembershipRevocationSnapshot | undefined> {
    if (!this.membershipRevocation) {
      throw new Error("Membership revocation persistence is not configured.");
    }
    return this.membershipRevocation.forget(deviceId, expectedMembershipId);
  }

  async retryMembershipRevocation(device: DeviceInfo): Promise<boolean> {
    return (await this.membershipRevocation?.retry(device)) ?? false;
  }

  async dismissMembershipRevocation(revocationId: string): Promise<boolean> {
    return (await this.membershipRevocation?.dismiss(revocationId)) ?? false;
  }

  listMembershipRevocations(): MembershipRevocationSnapshot[] {
    return this.membershipRevocation?.list() ?? [];
  }

  /**
   * Close every transport session owned by a device. Pairing callers use this when the user
   * cancels or the confirmation window expires so a retry starts on a fresh socket.
   */
  disconnect(deviceId: string): boolean {
    const matches = [...this.sessions].filter(
      (session) => session.remoteDevice?.id === deviceId,
    );
    // Record the intent BEFORE closing: close() runs _removeSession synchronously, so a flag set
    // afterwards would arrive too late and the drop would be reported as a failure.
    if (matches.length > 0) this.deliberateCloses.add(deviceId);
    for (const session of matches) {
      session.close();
    }
    return matches.length > 0;
  }

  async stop(): Promise<void> {
    // Everything closed from here down is deliberate. Shutting the engine down must not look like a
    // mesh full of failed links and set something retrying them on the way out.
    this.stopping = true;
    for (const attempt of this.pairingAttempts.values()) {
      if (!attempt.settled) {
        this.transitionPairingAttempt(attempt, "cancelled", {
          code: "cancelled",
        });
      }
    }
    for (const s of [...this.sessions]) s.close();
    this.sessions.clear();
    this.paired.clear();
    this.revocationSessions.clear();
    this.blockedMemberships.clear();
    await this.opts.transport.stop();
  }

  /** @internal */
  _registerPaired(deviceId: string, session: PeerSession): void {
    this.paired.set(deviceId, session);
    this.blockedMemberships.delete(deviceId);
    this.opts.onRouteChanged?.(deviceId, session.conn.routeId);
  }

  /** @internal Acquire the only host trust transaction for this remote device. */
  async _acquirePairingTransaction(
    deviceId: string,
    session: PeerSession,
  ): Promise<void> {
    for (;;) {
      const current = this.pairingTransactionByDevice.get(deviceId);
      if (current?.owner === session) return;
      if (current) {
        await current.released;
        if (session.isClosed) throw new Error("connection_lost");
        continue;
      }
      let release!: () => void;
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      this.pairingTransactionByDevice.set(deviceId, {
        owner: session,
        released,
        release,
      });
      return;
    }
  }

  /** @internal Release only the transaction owned by this exact session. */
  _releasePairingTransaction(deviceId: string, session: PeerSession): void {
    const current = this.pairingTransactionByDevice.get(deviceId);
    if (current?.owner !== session) return;
    this.pairingTransactionByDevice.delete(deviceId);
    current.release();
  }

  /** @internal A pairing operation blocks old-credential resume in either direction. */
  _pairingOperationInProgress(
    deviceId: string,
    except?: PeerSession,
  ): boolean {
    const attempt = this.activePairingAttempt(deviceId);
    if (attempt && attempt.session !== except) return true;
    const transaction = this.pairingTransactionByDevice.get(deviceId);
    return transaction !== undefined && transaction.owner !== except;
  }

  /** @internal The staged replacement supersedes every old route for this remote device. */
  _supersedeSessionsForPairing(
    deviceId: string,
    owner: PeerSession,
  ): void {
    for (const session of [...this.sessions]) {
      if (session !== owner && session.remoteDevice?.id === deviceId) {
        session.close();
      }
    }
  }

  /** @internal */
  _supersedeMembershipRevocations(deviceId: string): void {
    this.membershipRevocation?.supersede(deviceId);
  }

  /** @internal */
  _removeSession(session: PeerSession): void {
    this.sessions.delete(session);
    for (const [id, s] of this.paired) {
      if (s === session) {
        this.paired.delete(id);
        this.opts.onRouteChanged?.(id, undefined);
        // Consumed, not merely read: the intent covers this one close. A later drop of the same
        // device is a genuine failure and must be reported as one.
        const requested = this.stopping || this.deliberateCloses.delete(id);
        this.opts.onDisconnected?.(id, requested ? "requested" : "lost");
      }
    }
    for (const [key, candidate] of this.revocationSessions) {
      if (candidate === session) this.revocationSessions.delete(key);
    }
  }

  /** @internal */
  _registerRevocation(
    deviceId: string,
    membershipId: string,
    session: PeerSession,
  ): void {
    this.revocationSessions.set(
      this.revocationKey(deviceId, membershipId),
      session,
    );
  }

  /** @internal */
  async _membershipMessage(
    deviceId: string,
    message: MembershipRevokeMessage | MembershipAckMessage,
    session?: PeerSession,
  ): Promise<void> {
    if (session) {
      this.inboundMembershipSessions.set(message.payload.revocationId, session);
    }
    try {
      await this.membershipRevocation?.receive(deviceId, message);
    } finally {
      this.inboundMembershipSessions.delete(message.payload.revocationId);
    }
  }

  /** @internal */
  _applicationTrafficBlocked(deviceId: string, membershipId?: string): boolean {
    const blocked = this.blockedMemberships.get(deviceId);
    return (
      blocked !== undefined &&
      (membershipId === undefined || blocked === membershipId)
    );
  }

  /** @internal */
  _pairingWaiting(
    attemptId: string | undefined,
    session: PeerSession,
    _remote: DeviceInfo,
  ): void {
    const attempt = attemptId ? this.pairingAttempts.get(attemptId) : undefined;
    if (!attempt || attempt.settled) return;
    attempt.session = session;
    this.transitionPairingAttempt(attempt, "waiting_for_confirmation");
  }

  /** @internal */
  _beginIncomingPairing(
    remote: DeviceInfo,
    session: PeerSession,
    background = false,
  ): { attemptId: string; authenticator?: PairingAuthenticator } | undefined {
    const existing = this.activePairingAttempt(remote.id);
    if (existing) {
      if (
        existing.snapshot.direction !== "outgoing" ||
        this.opts.localDevice.id < remote.id
      ) {
        return undefined;
      }
      existing.session?.detachPairingAttempt();
      existing.session?.close();
      existing.session = session;
      this.transitionPairingAttempt(existing, "waiting_for_confirmation");
      return {
        attemptId: existing.snapshot.id,
        ...(existing.authenticator
          ? { authenticator: existing.authenticator }
          : {}),
      };
    }
    const attempt = this.createPairingAttempt(
      remote,
      "incoming",
      "waiting_for_confirmation",
      undefined,
      background,
    );
    attempt.session = session;
    return { attemptId: attempt.snapshot.id };
  }

  /** @internal */
  _completePairing(attemptId: string | undefined, paired: PairedDevice): void {
    const attempt = attemptId ? this.pairingAttempts.get(attemptId) : undefined;
    if (!attempt || attempt.settled) return;
    this.transitionPairingAttempt(attempt, "paired", undefined, paired);
  }

  /** @internal */
  _pairingConfirmationContext(
    attemptId: string | undefined,
  ): PairingConfirmationContext | undefined {
    const attempt = attemptId ? this.pairingAttempts.get(attemptId) : undefined;
    return attempt
      ? {
          attemptId: attempt.snapshot.id,
          signal: attempt.abortController.signal,
        }
      : undefined;
  }

  /** @internal */
  _failPairing(attemptId: string | undefined, failure: PairingFailure): void {
    const attempt = attemptId ? this.pairingAttempts.get(attemptId) : undefined;
    if (!attempt) return;
    if (failure.code === "cancelled") {
      this.transitionPairingAttempt(attempt, "cancelled", failure);
      return;
    }
    if (failure.code === "timed_out") {
      this.transitionPairingAttempt(attempt, "timed_out", failure);
      return;
    }
    this.failPairing(attempt, failure);
  }

  /** @internal */
  _pairingSessionClosed(attemptId: string | undefined): void {
    const attempt = attemptId ? this.pairingAttempts.get(attemptId) : undefined;
    if (attempt && !attempt.settled) {
      this.failPairing(attempt, { code: "connection_lost" });
    }
  }

  private activePairingAttempt(
    deviceId: string,
  ): PairingAttemptRecord | undefined {
    const id = this.latestPairingAttemptByDevice.get(deviceId);
    const attempt = id ? this.pairingAttempts.get(id) : undefined;
    return attempt && !attempt.settled ? attempt : undefined;
  }

  private createPairingAttempt(
    device: DeviceInfo,
    direction: "incoming" | "outgoing",
    stage: PairingAttemptStage,
    authenticator?: PairingAuthenticator,
    background = authenticator?.kind === "mesh",
  ): PairingAttemptRecord {
    const previousId = this.latestPairingAttemptByDevice.get(device.id);
    if (previousId) this.dismissPairingAttempt(previousId);
    const now = Date.now();
    const id = generateMessageId();
    let resolve!: (device: PairedDevice) => void;
    let reject!: (error: PairingAttemptError) => void;
    const result = new Promise<PairedDevice>((resolveResult, rejectResult) => {
      resolve = resolveResult;
      reject = rejectResult;
    });
    result.catch(() => {});
    const snapshot: PairingAttemptSnapshot = {
      id,
      device,
      direction,
      stage,
      startedAt: now,
      updatedAt: now,
      copy: projectPairingAttemptCopy(stage, device.name),
      actions: projectPairingAttemptActions(stage),
    };
    const record: PairingAttemptRecord = {
      snapshot,
      result,
      resolve,
      reject,
      timer: setTimeout(() => {}, 0),
      authenticator,
      background,
      abortController: new AbortController(),
      settled: false,
    };
    clearTimeout(record.timer);
    record.timer = setTimeout(() => {
      if (record.settled) return;
      // SETTLE FIRST, then tidy up. The other order let cleanup defeat the timeout: telling the peer
      // sends a frame, and writing to a socket the OS has already discarded throws, so the throw
      // escaped this callback and the line that ends the attempt was never reached. The attempt then
      // stayed pending for ever - no success, no failure, no timeout - and because the caller's guard
      // clears only when the promise settles, that device was never tried again. Measured: a phone
      // admitted another phone into the mesh and then sat there, with no line in any log to say why.
      this.transitionPairingAttempt(record, "timed_out", { code: "timed_out" });
      void Promise.resolve(record.session?.rejectPairing("timed_out")).catch(
        () => undefined,
      );
    }, this.opts.pairingTimeoutMs ?? DEFAULT_PAIRING_TIMEOUT_MS);
    record.timer.unref?.();
    this.pairingAttempts.set(id, record);
    this.latestPairingAttemptByDevice.set(device.id, id);
    if (!record.background) this.opts.onPairingAttemptChanged?.(snapshot);
    return record;
  }

  private failPairing(
    attempt: PairingAttemptRecord,
    failure: PairingFailure,
  ): void {
    this.transitionPairingAttempt(attempt, "failed", failure);
  }

  private transitionPairingAttempt(
    attempt: PairingAttemptRecord,
    stage: PairingAttemptStage,
    failure?: PairingFailure,
    paired?: PairedDevice,
  ): void {
    if (attempt.settled) return;
    const terminal = terminalPairingStage(stage);
    attempt.snapshot = {
      ...attempt.snapshot,
      stage,
      updatedAt: Date.now(),
      ...(failure ? { failure } : {}),
      copy: projectPairingAttemptCopy(
        stage,
        attempt.snapshot.device.name,
        failure,
      ),
      actions: projectPairingAttemptActions(stage, failure),
    };
    if (terminal) {
      attempt.settled = true;
      clearTimeout(attempt.timer);
      attempt.abortController.abort();
    }
    if (!attempt.background) this.opts.onPairingAttemptChanged?.(attempt.snapshot);
    if (stage === "paired" && paired) {
      attempt.resolve(paired);
      return;
    }
    // Every terminal stage settles the promise, including "paired" with no device. That case is a
    // bug in the caller rather than an outcome, but leaving it unsettled turns a caller's bug into a
    // handshake that hangs for ever - the attempt is already marked settled and its timer cleared, so
    // nothing else will ever end it. Fail it loudly instead.
    if (terminal) {
      const code =
        failure?.code ??
        (stage === "paired"
          ? "protocol_error"
          : (stage as "cancelled" | "timed_out"));
      const error = new PairingAttemptError(code, failure?.detail);
      attempt.reject(error);
      if (!attempt.background) {
        this.opts.onPairingFailed?.(attempt.snapshot.device, code);
      }
    }
  }

  private async connectRevocation(
    pending: PendingMembershipRevocation,
  ): Promise<void> {
    const existing = this.revocationSessions.get(
      this.revocationKey(pending.device.id, pending.membershipId),
    );
    if (existing) return existing.ready;
    const conn = await this.opts.transport.connect(
      pending.device.host,
      pending.device.port,
      pending.device,
    );
    const session = new PeerSession(conn, this, this.opts, undefined, {
      remote: pending.device,
      sharedSecret: pending.revocationSecret,
      membershipId: pending.membershipId,
      purpose: "revocation",
    });
    this.sessions.add(session);
    await session.ready;
  }

  private sessionForMembership(
    deviceId: string,
    membershipId: string,
  ): PeerSession | undefined {
    const active = this.paired.get(deviceId);
    if (active?.hasMembership(deviceId, membershipId)) return active;
    return this.revocationSessions.get(
      this.revocationKey(deviceId, membershipId),
    );
  }

  private revocationKey(deviceId: string, membershipId: string): string {
    return `${deviceId}\u0000${membershipId}`;
  }
}
