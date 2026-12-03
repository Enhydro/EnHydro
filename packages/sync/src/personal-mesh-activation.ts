import type { PersonalMeshEntitlementErrorCode } from "./personal-mesh-entitlement";

export const PERSONAL_MESH_ENTITLEMENT_REVALIDATION_INTERVAL_MS = 5 * 60 * 1000;

export type PersonalMeshActivationFailureCode =
  | "capacity_full"
  | "expired"
  | "invalid_credential"
  | "network_unavailable"
  | "registration_failed"
  | "replacement_failed"
  | "secure_storage_unavailable"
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

export type PersonalMeshActivationResult =
  { ok: true } | { ok: false; reason: PersonalMeshActivationFailureCode };

export interface PersonalMeshActivationFailureProjection {
  code: PersonalMeshActivationFailureCode;
  title: string;
  description: string;
  retryable: boolean;
}

export function projectPersonalMeshActivationFailure(
  code: PersonalMeshActivationFailureCode,
): PersonalMeshActivationFailureProjection {
  switch (code) {
    case "capacity_full":
      return {
        code,
        title: "Device limit reached",
        description: "This license has no available device slots.",
        retryable: false,
      };
    case "expired":
      return {
        code,
        title: "License expired",
        description: "This license has expired.",
        retryable: false,
      };
    case "invalid_credential":
      return {
        code,
        title: "License not accepted",
        description: "That license key is invalid or revoked.",
        retryable: false,
      };
    case "service_timeout":
      return {
        code,
        title: "License service is slow to respond",
        description:
          "The license service did not answer in time. Your connection looks fine - try again.",
        retryable: true,
      };
    case "activation_unavailable":
      return {
        code,
        title: "Activation is not ready yet",
        description:
          "This device could not start the activation. Give it a moment after launch and try again, or restart the app.",
        retryable: true,
      };
    case "network_unavailable":
      return {
        code,
        title: "License service unavailable",
        description:
          "Could not reach the license service. Check your connection and try again.",
        retryable: true,
      };
    case "registration_failed":
      return {
        code,
        title: "Device registration failed",
        description:
          "This license is valid, but this device could not be registered.",
        retryable: true,
      };
    case "replacement_failed":
      return {
        code,
        title: "Device replacement failed",
        description:
          "The oldest licensed installation could not be replaced safely.",
        retryable: true,
      };
    case "unidentified_installation":
      return {
        code,
        title: "License has an unrecognized device",
        description:
          "One device on this license cannot be identified, so no seat could be freed. Remove it from your devices and try again.",
        retryable: true,
      };
    case "secure_storage_unavailable":
      return {
        code,
        title: "License could not be saved",
        description:
          "This license is valid, but this device's keyring is locked or missing, so it could not be saved. Unlock your keyring (on Linux, GNOME Keyring or KWallet) and try again.",
        retryable: true,
      };
  }
}

export function activationFailureFromEntitlementError(
  code: PersonalMeshEntitlementErrorCode,
): PersonalMeshActivationFailureCode {
  switch (code) {
    case "network_unavailable":
      return "network_unavailable";
    case "secure_storage_unavailable":
      return "secure_storage_unavailable";
    case "registration_failed":
      return "registration_failed";
    // A mapping fault is NOT a failed replacement, and saying so cost real debugging time.
    case "mapping_required":
      return "unidentified_installation";
    case "replacement_failed":
    case "rollback_incomplete":
      return "replacement_failed";
    case "license_conflict":
    case "neither_licensed":
      return "invalid_credential";
  }
}
