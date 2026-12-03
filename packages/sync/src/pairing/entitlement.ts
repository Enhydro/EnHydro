import { generateMessageId } from "../crypto";
import {
  PersonalMeshEntitlementError,
  resolvePairingEntitlement,
  type PairingEntitlementClaim,
  type PersonalMeshRegistrationInput,
} from "../personal-mesh-entitlement";
import type {
  PairEntitlementMessage,
  PairingEntitlementCredential,
  PairingEntitlementPayload,
} from "../types";

export const MAX_PAIRING_ENTITLEMENT_CREDENTIAL_BYTES = 64 * 1024;

export interface PreparedPairingEntitlementImport {
  id: string;
}

export interface PreparedPairingEntitlementExport {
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
export interface PairingEntitlementHostAdapter {
  inspect(): Promise<PairingEntitlementClaim>;
  prepareExport(
    registration: PersonalMeshRegistrationInput,
  ): Promise<PreparedPairingEntitlementExport>;
  commitExport(preparedId: string): Promise<void>;
  rollbackExport(preparedId: string): Promise<void>;
  finalizeExport(preparedId: string): Promise<void>;
  prepareImport(
    credential: PairingEntitlementCredential,
    registration: PersonalMeshRegistrationInput,
  ): Promise<PreparedPairingEntitlementImport>;
  commitImport(preparedId: string): Promise<void>;
  rollbackImport(preparedId: string): Promise<void>;
  finalizeImport(preparedId: string): Promise<void>;
}

export interface PairingEntitlementCoordinatorOptions {
  role: "initiator" | "responder";
  localRegistration: PersonalMeshRegistrationInput;
  remoteRegistration: PersonalMeshRegistrationInput;
  adapter: PairingEntitlementHostAdapter;
}

export interface PairingEntitlementTransition {
  outbound: PairEntitlementMessage[];
  readyForTrust: boolean;
}

/**
 * Symmetric, provider-neutral entitlement exchange that runs only inside the domain-separated
 * pairing channel. The initiator owns the commit barrier so both peers agree before trust is saved.
 */
export class PairingEntitlementCoordinator {
  private localClaim?: PairingEntitlementClaim;
  private remoteClaim?: PairingEntitlementClaim;
  private preparedImportId?: string;
  private preparedExportId?: string;
  private entitlementId?: string;
  private claimSent = false;
  private credentialSent = false;
  private readySent = false;
  private localReady = false;
  private remoteReady = false;
  private commitSent = false;
  private committed = false;
  private readyForTrust = false;
  private failed = false;

  constructor(private readonly options: PairingEntitlementCoordinatorOptions) {}

  async start(): Promise<PairingEntitlementTransition> {
    const outbound = await this.ensureClaim();
    return { outbound, readyForTrust: false };
  }

  async receive(
    payload: PairingEntitlementPayload,
  ): Promise<PairingEntitlementTransition> {
    if (this.failed) {
      return { outbound: [], readyForTrust: false };
    }
    const outbound = await this.ensureClaim();
    try {
      switch (payload.kind) {
        case "claim":
          this.remoteClaim = admitClaim(payload.claim);
          outbound.push(...(await this.resolveClaims()));
          break;
        case "credential":
          outbound.push(...(await this.receiveCredential(payload)));
          break;
        case "ready":
          this.requireEntitlementId(payload.entitlementId);
          this.remoteReady = true;
          outbound.push(...(await this.maybeCommit()));
          break;
        case "commit":
          this.requireEntitlementId(payload.entitlementId);
          if (
            this.options.role !== "responder" ||
            !this.localReady ||
            !this.remoteReady
          ) {
            throw new PersonalMeshEntitlementError("registration_failed");
          }
          await this.commitPrepared();
          this.readyForTrust = true;
          outbound.push(
            message({ kind: "ack", entitlementId: payload.entitlementId }),
          );
          break;
        case "ack":
          this.requireEntitlementId(payload.entitlementId);
          if (this.options.role !== "initiator" || !this.commitSent) {
            throw new PersonalMeshEntitlementError("registration_failed");
          }
          this.readyForTrust = true;
          break;
        case "reject":
          throw new PersonalMeshEntitlementError(payload.code);
      }
      return { outbound, readyForTrust: this.readyForTrust };
    } catch (cause) {
      this.failed = true;
      try {
        await this.rollback();
      } catch (rollbackCause) {
        throw new AggregateError(
          [cause, rollbackCause],
          "Pairing entitlement failed and rollback was incomplete.",
        );
      }
      throw cause;
    }
  }

  async rollback(): Promise<void> {
    const importId = this.preparedImportId;
    const exportId = this.preparedExportId;
    this.preparedImportId = undefined;
    this.preparedExportId = undefined;
    const failures: unknown[] = [];
    if (importId) {
      await this.options.adapter
        .rollbackImport(importId)
        .catch((cause) => failures.push(cause));
    }
    if (exportId) {
      await this.options.adapter
        .rollbackExport(exportId)
        .catch((cause) => failures.push(cause));
    }
    if (failures.length > 0) {
      throw new PersonalMeshEntitlementError("rollback_incomplete");
    }
  }

  async finalize(): Promise<void> {
    const importId = this.preparedImportId;
    const exportId = this.preparedExportId;
    this.preparedImportId = undefined;
    this.preparedExportId = undefined;
    if (importId) {
      await this.options.adapter.finalizeImport(importId);
    }
    if (exportId) {
      await this.options.adapter.finalizeExport(exportId);
    }
  }

  private async ensureClaim(): Promise<PairEntitlementMessage[]> {
    if (!this.localClaim) {
      this.localClaim = admitClaim(await this.options.adapter.inspect());
    }
    if (this.claimSent) return [];
    this.claimSent = true;
    return [message({ kind: "claim", claim: this.localClaim })];
  }

  private async resolveClaims(): Promise<PairEntitlementMessage[]> {
    if (!this.localClaim || !this.remoteClaim) return [];
    const resolution = resolvePairingEntitlement(
      this.localClaim,
      this.remoteClaim,
    );
    if (resolution.kind === "failed") {
      this.failed = true;
      return [message({ kind: "reject", code: resolution.code })];
    }
    this.entitlementId = resolution.entitlementId;
    if (
      resolution.kind === "already_aligned" ||
      resolution.kind === "bootstrap_remote"
    ) {
      this.localReady = true;
    }
    const outbound: PairEntitlementMessage[] = [];
    if (resolution.kind === "bootstrap_remote" && !this.credentialSent) {
      const prepared = await this.options.adapter.prepareExport(
        this.options.remoteRegistration,
      );
      if (!prepared.id.trim()) {
        throw new PersonalMeshEntitlementError("replacement_failed");
      }
      const credential = admitPairingEntitlementCredential(
        prepared.credential,
      );
      this.preparedExportId = prepared.id;
      this.credentialSent = true;
      outbound.push(
        message({
          kind: "credential",
          entitlementId: resolution.entitlementId,
          credential,
        }),
      );
    }
    outbound.push(...this.maybeReady());
    outbound.push(...(await this.maybeCommit()));
    return outbound;
  }

  private async receiveCredential(
    payload: Extract<PairingEntitlementPayload, { kind: "credential" }>,
  ): Promise<PairEntitlementMessage[]> {
    if (!this.localClaim || !this.remoteClaim) {
      throw new PersonalMeshEntitlementError("registration_failed");
    }
    const resolution = resolvePairingEntitlement(
      this.localClaim,
      this.remoteClaim,
    );
    if (
      resolution.kind !== "bootstrap_local" ||
      resolution.entitlementId !== payload.entitlementId ||
      this.preparedImportId
    ) {
      throw new PersonalMeshEntitlementError("license_conflict");
    }
    const credential = admitPairingEntitlementCredential(payload.credential);
    const prepared = await this.options.adapter.prepareImport(
      credential,
      this.options.localRegistration,
    );
    if (!prepared.id.trim()) {
      throw new PersonalMeshEntitlementError("registration_failed");
    }
    this.preparedImportId = prepared.id;
    this.entitlementId = payload.entitlementId;
    this.localReady = true;
    const outbound = this.maybeReady();
    outbound.push(...(await this.maybeCommit()));
    return outbound;
  }

  private maybeReady(): PairEntitlementMessage[] {
    if (!this.localReady || this.readySent || !this.entitlementId) return [];
    this.readySent = true;
    return [message({ kind: "ready", entitlementId: this.entitlementId })];
  }

  private async maybeCommit(): Promise<PairEntitlementMessage[]> {
    if (
      this.options.role !== "initiator" ||
      !this.localReady ||
      !this.remoteReady ||
      this.commitSent ||
      !this.entitlementId
    ) {
      return [];
    }
    await this.commitPrepared();
    this.commitSent = true;
    return [message({ kind: "commit", entitlementId: this.entitlementId })];
  }

  private async commitPrepared(): Promise<void> {
    if (this.committed) return;
    if (this.preparedImportId) {
      await this.options.adapter.commitImport(this.preparedImportId);
    }
    if (this.preparedExportId) {
      await this.options.adapter.commitExport(this.preparedExportId);
    }
    this.committed = true;
  }

  private requireEntitlementId(value: string): void {
    if (!this.entitlementId || value !== this.entitlementId) {
      throw new PersonalMeshEntitlementError("license_conflict");
    }
  }
}

function message(payload: PairingEntitlementPayload): PairEntitlementMessage {
  return {
    type: "pair_entitlement",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload,
  };
}

function admitClaim(claim: PairingEntitlementClaim): PairingEntitlementClaim {
  if (claim.status === "unlicensed") return { status: "unlicensed" };
  if (
    claim.status !== "licensed" ||
    typeof claim.entitlementId !== "string" ||
    !claim.entitlementId.trim() ||
    claim.entitlementId.length > 256
  ) {
    throw new PersonalMeshEntitlementError("license_conflict");
  }
  return { status: "licensed", entitlementId: claim.entitlementId };
}

export function admitPairingEntitlementCredential(
  credential: unknown,
): PairingEntitlementCredential {
  if (!credential || typeof credential !== "object") {
    throw new PersonalMeshEntitlementError("registration_failed");
  }
  const record = credential as Record<string, unknown>;
  const entitlementId =
    typeof record.entitlementId === "string"
      ? record.entitlementId.trim()
      : "";
  const secret = typeof record.secret === "string" ? record.secret : "";
  const expiresAt =
    record.expiresAt === null || typeof record.expiresAt === "string"
      ? record.expiresAt
      : undefined;
  const maxDevices = record.maxDevices === undefined ? 5 : record.maxDevices;
  if (
    !validPairingCredentialIdentity(record.version, entitlementId, secret) ||
    !validPairingCredentialExpiry(expiresAt) ||
    !validPositiveInteger(maxDevices) ||
    !validTimestamp(record.verifiedAt)
  ) {
    throw new PersonalMeshEntitlementError("registration_failed");
  }

  const admitted: PairingEntitlementCredential = {
    version: 1,
    entitlementId,
    secret,
    expiresAt,
    maxDevices,
    verifiedAt: record.verifiedAt,
  };
  let encoded: string;
  try {
    encoded = JSON.stringify(admitted);
  } catch {
    throw new PersonalMeshEntitlementError("secure_storage_unavailable");
  }
  if (
    encoded === undefined ||
    new TextEncoder().encode(encoded).length >
      MAX_PAIRING_ENTITLEMENT_CREDENTIAL_BYTES
  ) {
    throw new PersonalMeshEntitlementError("secure_storage_unavailable");
  }
  return admitted;
}

function validPairingCredentialIdentity(
  version: unknown,
  entitlementId: string,
  secret: string,
): boolean {
  return version === 1 && Boolean(entitlementId) && entitlementId.length <= 256 && Boolean(secret.trim());
}

function validPairingCredentialExpiry(value: unknown): value is string | null {
  return value === null || (typeof value === "string" && value.length <= 512);
}

function validPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function validTimestamp(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}
