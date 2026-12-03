// Device cap.
//
// Sync is a Pro feature. An unlicensed install has no mesh - there is no reduced
// allowance, so there is one limit here and no tier ladder.
//
// The COUNT CHECK lives in the open core (auditable); the ENTITLEMENT is injected
// by the host's private pro layer via DeviceCapPolicy.limit(). This package never
// verifies billing.

/** Legacy default for credentials issued before the provider limit was saved. */
export const PERSONAL_MESH_DEVICE_CAP = 5;

export interface DeviceCapPolicy {
  /** Maximum distinct paired peers granted by the active entitlement. */
  limit(): number;
}

/**
 * The personal-mesh policy. Sync is Pro-only, so there is one limit, not a tier ladder.
 *
 * The entitlement supplies the peer limit; the shared policy admits only a finite value.
 */
export function personalMeshPolicy(
  peerLimit: number = PERSONAL_MESH_DEVICE_CAP - 1,
): DeviceCapPolicy {
  return { limit: () => peerLimit };
}

/** Admit only a finite, non-negative peer limit from the entitlement boundary. */
export function effectivePeerLimit(policy: DeviceCapPolicy): number {
  const requested = policy.limit();
  if (!Number.isFinite(requested)) return 0;
  return Math.max(0, Math.floor(requested));
}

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
export function effectiveDiscoverable(
  stored: boolean | undefined,
  licensed: boolean,
): boolean {
  return licensed && (stored ?? true);
}

export interface DeviceCap {
  policy: DeviceCapPolicy;
  /** Total installations in the authoritative entitlement registry, including this install. */
  installationCount: () => number;
  /** Whether the authoritative registry already contains this Sync device id. */
  isRegistered: (deviceId: string) => boolean;
}

/** True if pairing with `deviceId` is allowed under the cap. */
export function pairingAllowed(
  cap: DeviceCap | undefined,
  deviceId: string,
): boolean {
  if (!cap) return true;
  if (cap.isRegistered(deviceId)) return true;
  return cap.installationCount() < effectivePeerLimit(cap.policy) + 1;
}
