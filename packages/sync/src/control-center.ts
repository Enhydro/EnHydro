import { effectiveDiscoverable, PERSONAL_MESH_DEVICE_CAP } from "./cap";
import type { MembershipRevocationSnapshot } from "./membership-revocation";
import {
  isUnclaimedSeat,
  personalMeshEvictionOrder,
  type PersonalMeshInstallation,
  type PersonalMeshRegistrySnapshot,
} from "./personal-mesh-entitlement";
import type { DeviceInfo } from "./types";
import {
  projectSyncDiscoverabilityHealth,
  type SyncDiscoverabilityHealthInput,
  type SyncDiscoverabilityHealthProjection,
} from "./discoverability-health";

export type SyncControlServiceState = "idle" | "starting" | "running" | "error";
export type SyncDiscoveryScanState = "idle" | "scanning" | "settled" | "failed";
export type SyncManagedDeviceState =
  "connected" | "available" | "offline" | "needs_repair" | "revocation_pending";
export type SyncDevicePendingAction =
  | "pair"
  | "reconnect"
  | "disconnect"
  | "rename"
  | "evict"
  | "retry_eviction"
  | "dismiss_eviction"
  | "send_model";
export type SyncActionDisabledReason =
  | "service_not_running"
  | "pairing_code_required"
  | "mesh_full"
  | "action_pending"
  | "unavailable"
  | "unsupported";
export type SyncRouteKind = "lan" | "private" | "nearby" | "unknown";

export interface SyncControlAction {
  visible: boolean;
  enabled: boolean;
  disabledReason?: SyncActionDisabledReason;
}

export interface SyncRouteDisplay {
  id?: string;
  kind: SyncRouteKind;
  label: "WiFi" | "Private network" | "Nearby" | "Unknown";
}

export interface SyncSavedDeviceFact extends DeviceInfo {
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

export interface SyncDiscoveredDeviceFact extends DeviceInfo {
  lastSeenAt?: number;
  availableRouteIds?: readonly string[];
}

type SyncManagedDeviceFact = SyncDiscoveredDeviceFact &
  Partial<SyncSavedDeviceFact> & {
    installationId?: string;
  };

export interface SyncDeviceCapabilities {
  canReceiveModels: boolean;
}

export interface SyncControlCenterInput {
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
  capabilityByDeviceId?: Readonly<
    Record<string, SyncDeviceCapabilities | undefined>
  >;
  pairingCodeReady: boolean;
  discoveryState: SyncDiscoveryScanState;
  discoveryError?: string;
  localRenamePending?: boolean;
  pendingActionByDeviceId?: Readonly<
    Record<string, SyncDevicePendingAction | undefined>
  >;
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

export interface SyncManagedDevice extends DeviceInfo {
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

export interface SyncControlCenterProjection {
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
export interface SyncDeviceSection {
  id: "available" | "saved";
  label: string;
  description?: string;
  emptyMessage: string;
  devices: SyncManagedDevice[];
}

/**
 * The identity of one managed-device row, composed ONCE.
 *
 * Both row builders - the registry roster and the discovered devices the registry does not list -
 * describe the same kind of thing, and they must describe it the same way. They did not: the second
 * passed the raw discovered fact straight through, so a device you had RENAMED reverted to its
 * advertised name the moment it fell outside the roster, which an empty or stale registry snapshot
 * makes every device. Same class of bug as the hardcoded state beside it.
 */
function composeManagedDeviceFacts(
  deviceId: string,
  paired: SyncSavedDeviceFact | undefined,
  discovered: SyncDiscoveredDeviceFact | undefined,
  installation?: PersonalMeshInstallation,
): SyncManagedDeviceFact {
  return {
    id: deviceId,
    // Non-null because every caller supplies at least one of `discovered` or `installation`, and a
    // DeviceInfo always carries a platform. There is no "unknown" platform to fall back to.
    platform: (paired?.platform ??
      discovered?.platform ??
      installation?.platform)!,
    version: paired?.version ?? discovered?.version ?? "",
    host: paired?.host ?? discovered?.host ?? "",
    port: paired?.port ?? discovered?.port ?? 0,
    // What the device is advertising RIGHT NOW wins for everything it can tell us better than we
    // remember - above all its address, which goes stale the moment DHCP moves it.
    ...discovered,
    capabilities: discovered?.capabilities ?? paired?.capabilities,
    // Except what it is called. A name you chose is not something the device knows better; before
    // this line sat below the spread, a renamed device reverted to its advertised name as soon as
    // it appeared on the network, and your name for it came back only once it went away.
    name: paired?.alias ?? discovered?.name ?? installation?.deviceName ?? "",
    installationId: installation?.installationId,
    pairedAt: paired?.pairedAt,
    // No local pairing AT ALL means no credential - that much is certain, and saying so is what
    // makes the repair offer pairing rather than promise a reconnection with nothing to reconnect
    // with.
    hasCredential: paired ? paired.hasCredential : false,
    lastSeenAt:
      Math.max(
        installation?.lastActiveAt ?? 0,
        paired?.lastSeenAt ?? 0,
        discovered?.lastSeenAt ?? 0,
      ) || undefined,
  };
}

export function projectSyncControlCenter(
  input: SyncControlCenterInput,
): SyncControlCenterProjection {
  const max = normalizedDeviceCap(input.maxDevices, input.registry.maxDevices);
  const pairedById = uniqueById(input.paired);
  const discoveredById = uniqueById(input.discovered);
  const revocationByDevice = new Map(
    (input.membershipRevocations ?? [])
      .filter(({ stage }) => stage !== "completed")
      .map((revocation) => [revocation.device.id, revocation]),
  );
  const installations = uniqueInstallations(input.registry.installations);
  const used = Math.min(max, installations.size);
  // An unknown cap (0, before the licence roster loads) is not a full mesh: nothing is in use yet.
  const full = max > 0 && used >= max;
  const reclaim = meshReclaim(
    [...installations.values()],
    max,
    input.localDevice?.id,
  );
  const notice = meshNotice(full, reclaim);
  const mesh = {
    used,
    remaining: Math.max(0, max - used),
    max,
    full,
    ...(reclaim ? { reclaim } : {}),
    ...(notice ? { notice } : {}),
    registry: registryProjection(input.registry),
  };
  const connectedIds = new Set(input.connectedIds);
  const repairIds = new Set(input.repairDeviceIds ?? []);

  const roster = [...installations.values()]
    .filter(
      (installation) =>
        installation.syncDeviceId !== input.localDevice?.id &&
        // A device being evicted belongs in ONE list, and it is not this one. Its own row below carries
        // the eviction's state and the actions for finishing or abandoning it; a second row here would
        // show the same device twice and offer to repair a membership that is on its way out.
        !revocationByDevice.has(installation.syncDeviceId),
    )
    .map((installation) => {
      const deviceId = installation.syncDeviceId;
      const paired = pairedById.get(deviceId);
      const discovered = discoveredById.get(deviceId);
      const connected = connectedIds.has(deviceId);
      // Trust and presence are different facts. A reachable peer can still need repair, and that
      // repair state decides its actions. `onNetwork` below decides which section owns the row.
      // Combining the two facts put a phone that was advertising now under Saved only because its
      // previous authentication failed.
      const state: SyncManagedDeviceState = connected
        ? "connected"
        : !paired || repairIds.has(deviceId)
          ? "needs_repair"
          : discovered
            ? "available"
            : "offline";
      return managedDevice(
        input,
        mesh,
        composeManagedDeviceFacts(deviceId, paired, discovered, installation),
        true,
        state,
        // The host owns the live discovery set and removes a peer when discovery reports it lost.
        // A past connection or authentication issue cannot turn a peer that is present now into an
        // absent one; it only changes the row state and actions.
        connected || Boolean(discovered),
      );
    });

  // No roster to read (freshness "unavailable": no provider answer yet, and none cached) lists nobody.
  // The devices this install holds a pairing for are still its devices - a computer whose tools are
  // granted here and working over the LAN is the case that made it matter - so they are listed from
  // the pairing until the roster answers, marked as such. A fresh or cached roster stays the sole
  // authority, which keeps a reinstalled computer's old identities out.
  const unverified =
    input.registry.freshness === "unavailable"
      ? [...pairedById.values()]
          .filter(
            (paired) =>
              paired.id !== input.localDevice?.id &&
              paired.hasCredential !== false &&
              !revocationByDevice.has(paired.id),
          )
          .map((paired): SyncManagedDevice => {
            const discovered = discoveredById.get(paired.id);
            const connected = connectedIds.has(paired.id);
            const state: SyncManagedDeviceState = connected
              ? "connected"
              : repairIds.has(paired.id)
                ? "needs_repair"
                : discovered
                  ? "available"
                  : "offline";
            return {
              ...managedDevice(
                input,
                mesh,
                composeManagedDeviceFacts(paired.id, paired, discovered),
                true,
                state,
                connected || Boolean(discovered),
              ),
              rosterUnverified: true,
            };
          })
      : [];
  roster.push(...unverified);

  const authoritativeDeviceIds = new Set(
    [
      ...[...installations.values()].map(({ syncDeviceId }) => syncDeviceId),
      ...unverified.map(({ id }) => id),
    ]
      .map((id) => id.trim())
      .filter(Boolean),
  );
  const available = [...discoveredById.values()]
    .filter((device) => !authoritativeDeviceIds.has(device.id))
    // A device being evicted is never "available". It is on its way OUT of the mesh, and offering it
    // beside devices you can connect to is what made a half-finished removal read as a new peer.
    .filter((device) => !revocationByDevice.has(device.id))
    // Connected is connected. This row used to hardcode "available" while the roster forty lines up
    // computed the same field from `connectedIds` - two builders answering one question, and the
    // literal lost. It is not only the harness: these rows are the ones for devices the REGISTRY does
    // not list, which is what an empty or stale snapshot makes every device, so a peer with a live
    // authenticated session read as merely available for as long as the roster was unreachable -
    // precisely when the user is most likely to be looking.
    .map((device) =>
      managedDevice(
        input,
        mesh,
        composeManagedDeviceFacts(device.id, pairedById.get(device.id), device),
        false,
        connectedIds.has(device.id) ? "connected" : "available",
        true,
      ),
    );
  // A device this install has removed is GONE from its lists. Not under available, not under saved.
  // Eviction frees the seat immediately; what can still be outstanding is clearing the other device's
  // saved credential, and that is queued and retried without a row here. Showing the removed device
  // back on the screen that removed it is the confusing part - the removal looked like it failed.
  roster.sort(compareManagedDevices);
  available.sort(compareAvailableDevices);
  // The split the person actually reads: what I can use now, and what I have but is away.
  const paired = roster.filter(isSyncDeviceReachable);
  const saved = roster.filter((device) => !isSyncDeviceReachable(device));
  // A device being evicted is deliberately excluded - it is on its way out of the mesh, and offering
  // it as something to use would contradict its own row.

  // Computed here, from the same installations map the roster came from, so the sections cannot disagree
  // with the licence count shown beside them.
  const licensedOnly = licensedRemainder(
    installations,
    [...paired, ...saved, ...available],
    input,
    mesh,
  );

  const serviceEnabled = input.serviceState === "running";
  const health = input.runtimeHealth
    ? projectSyncDiscoverabilityHealth(input.runtimeHealth)
    : undefined;
  // Unset defers to entitlement: licensed devices advertise as before, unlicensed ones stay hidden
  // until asked. An explicit stored choice always wins, in both directions.
  const discoverable = effectiveDiscoverable(
    input.discoverable,
    input.licensed ?? true,
  );
  return {
    local: {
      // Asking to be hidden WINS over the not_discoverable health fault. When you turned advertising
      // off, "we cannot advertise" is no longer a problem to report - it is the state you asked for,
      // and showing it as an error would send you to fix a network that is working.
      state: !discoverable
        ? localState(input.serviceState, discoverable)
        : health?.status === "not_discoverable"
          ? "error"
          : localState(input.serviceState, discoverable),
      device: input.localDevice ? { ...input.localDevice } : undefined,
      routes: uniqueRoutes(input.availableRouteIds ?? []),
      error: input.serviceState === "error" ? input.serviceError : undefined,
      discovery: {
        state: input.discoveryState,
        ...(input.discoveryState === "failed" && input.discoveryError
          ? { error: input.discoveryError }
          : {}),
      },
      rename: action(
        Boolean(input.localDevice),
        Boolean(input.localDevice) && !input.localRenamePending,
        input.localRenamePending ? "action_pending" : undefined,
      ),
      scan: action(
        true,
        serviceEnabled && input.discoveryState !== "scanning",
        !serviceEnabled
          ? "service_not_running"
          : input.discoveryState === "scanning"
            ? "action_pending"
            : undefined,
      ),
      discoverable,
      setDiscoverable: action(
        true,
        serviceEnabled && !input.discoverabilityPending,
        !serviceEnabled
          ? "service_not_running"
          : input.discoverabilityPending
            ? "action_pending"
            : undefined,
      ),
      ...(discoverabilityNotice(serviceEnabled, discoverable)
        ? {
            discoverabilityNotice: discoverabilityNotice(
              serviceEnabled,
              discoverable,
            ),
          }
        : {}),
      ...(health ? { health } : {}),
    },
    mesh,
    available,
    paired,
    saved,
    reachable: [...paired, ...available].sort(compareManagedDevices),
    allDevices: [...paired, ...saved, ...available].sort(compareManagedDevices),
    sections: deviceSections(available, paired, saved, licensedOnly),
  };
}

/**
 * The licensed installations a screen would otherwise never show.
 *
 * The roster deliberately excludes THIS device - it is not a peer, and offering to connect to it is
 * nonsense - and the discovered list only holds machines currently on the network. So a seat the licence
 * holds for a device that is neither is invisible, which is how the licence count and the only control
 * that frees a seat came to live in a side panel instead of on the screen.
 *
 * This is the remainder, and it is a FACT about the licence rather than about the network: every
 * installation the registry lists that no other section is already showing.
 */
const licensedRemainder = (
  installations: ReadonlyMap<string, PersonalMeshInstallation>,
  shown: readonly SyncManagedDevice[],
  input: SyncControlCenterInput,
  mesh: SyncControlCenterProjection["mesh"],
): SyncManagedDevice[] => {
  const already = new Set(shown.map(({ id }) => id));
  return (
    [...installations.values()]
      .filter(({ syncDeviceId }) => !already.has(syncDeviceId))
      // Not this device. It holds a seat, but it is not a peer and cannot be evicted from its own screen -
      // releasing your own seat is a licence action, not a roster one - and every surface already names it
      // separately. Listing it here would caption a section with something the user cannot act on.
      .filter(({ syncDeviceId }) => syncDeviceId !== input.localDevice?.id)
      .map((installation) =>
        managedDevice(
          input,
          mesh,
          composeManagedDeviceFacts(
            installation.syncDeviceId,
            undefined,
            undefined,
            installation,
          ),
          true,
          installation.syncDeviceId === input.localDevice?.id
            ? "connected"
            : "offline",
          installation.syncDeviceId === input.localDevice?.id,
        ),
      )
      .sort(compareManagedDevices)
  );
};

/**
 * One place that decides how the roster is divided, ordered and named.
 *
 * Order is deliberate: what you can use now, then what you have but is away, then what holds a seat.
 * Each section keeps its empty message, because a section that disappears when empty reads as one that
 * failed to load - and "no devices are away" is worth saying.
 */
const deviceSections = (
  available: readonly SyncManagedDevice[],
  paired: readonly SyncManagedDevice[],
  saved: readonly SyncManagedDevice[],
  licensed: readonly SyncManagedDevice[],
): SyncDeviceSection[] => [
  {
    id: "available",
    label: "Available",
    description: "On your network now, paired or not",
    emptyMessage: "No devices are on your network right now.",
    devices: [...paired, ...available].sort(compareManagedDevices),
  },
  {
    id: "saved",
    label: "Saved",
    // Every seat the licence holds that is not on the network right now, including this device - so the
    // roster and the control that frees a seat are on the screen, not behind a panel.
    description: "Licensed devices that are not on your network right now",
    emptyMessage: "Every licensed device is on your network.",
    devices: [...saved, ...licensed].sort(compareManagedDevices),
  },
];

/**
 * Can this device be acted on right now?
 *
 * Exported because a surface that moves reachable devices into its "available" section has to remove
 * exactly those from its saved section, and the two must agree. Re-testing `state` by hand in a screen
 * is the same rule written twice, and the failure it produces - a device in both lists, or neither -
 * is the kind nobody notices in review.
 */
export function isSyncDeviceReachable(device: SyncManagedDevice): boolean {
  return device.onNetwork;
}

export function syncRouteDisplay(
  routeId: string | undefined,
): SyncRouteDisplay {
  if (routeId === "lan") return { id: routeId, kind: "lan", label: "WiFi" };
  if (routeId === "private")
    return { id: routeId, kind: "private", label: "Private network" };
  if (routeId === "proximity")
    return { id: routeId, kind: "nearby", label: "Nearby" };
  return {
    ...(routeId ? { id: routeId } : {}),
    kind: "unknown",
    label: "Unknown",
  };
}

const managedDevice = (
  input: SyncControlCenterInput,
  mesh: SyncControlCenterProjection["mesh"],
  device: SyncManagedDeviceFact,
  saved: boolean,
  state: SyncManagedDeviceState,
  onNetwork: boolean,
  membershipRevocation?: MembershipRevocationSnapshot,
  revocationPeerDiscovered = false,
): SyncManagedDevice => {
  const pendingAction = input.pendingActionByDeviceId?.[device.id];
  const pending = pendingAction !== undefined;
  const running = input.serviceState === "running";
  // A full mesh only blocks pairing when nothing can be reclaimed. When a seat CAN be reclaimed the
  // entitlement layer frees it during the handshake, so disabling the button here would refuse a
  // pairing the product supports - and would leave the person with no way to add a device at all,
  // because the seats they were told to "forget" are not all visible to them.
  const pairReason = actionReason(
    running,
    pending,
    input.pairingCodeReady,
    !saved && mesh.full && !mesh.reclaim,
  );
  const ordinaryReason = !running
    ? "service_not_running"
    : pending
      ? "action_pending"
      : undefined;
  const canReceiveModels =
    input.capabilityByDeviceId?.[device.id]?.canReceiveModels ??
    (device.capabilities?.modelTransfer ?? (saved && state === "connected"));
  // Reconnect is for a device that is simply not connected. A device the peer did not recognise gets
  // the repair action instead - which tries the stored credential FIRST and only then asks for a
  // code, so the two are different actions rather than the same one wearing two icons.
  const canReconnect = saved && (state === "available" || state === "offline");
  const connected = state === "connected";
  // An authenticated session is the newest and strongest fact we have. A failed
  // dial or pairing attempt from before that session must not keep the device in
  // a contradictory connected + repair/error presentation.
  const issue = connected ? undefined : input.issueByDeviceId?.[device.id];
  const revoking = state === "revocation_pending";
  // An offline saved device has two distinct recovery paths. Reconnect tries the saved credential;
  // Pair again lets the user replace it with the code the peer shows now. Disconnect has no socket
  // to close in this state, so showing it as an X is a dead action.
  const canRepairPairing =
    saved && (state === "needs_repair" || state === "offline");
  // A saved device whose credential this device no longer holds cannot be reconnected to at all: there
  // is nothing left to prove. Absent is treated as present, so a host that does not report this says
  // nothing new rather than accusing every device of having lost its pairing.
  const credentialLost = saved && device.hasCredential === false;
  const canRepairRevocation =
    revoking &&
    membershipRevocation?.stage === "failed" &&
    revocationPeerDiscovered;
  const availableRoutes = uniqueRoutes(device.availableRouteIds ?? []);

  return {
    id: device.id,
    name: device.name,
    platform: device.platform,
    version: device.version,
    host: device.host,
    port: device.port,
    capabilities: device.capabilities,
    installationId: device.installationId,
    saved,
    state,
    onNetwork,
    pairedAt: device.pairedAt,
    lastSeenAt: device.lastSeenAt,
    route: syncRouteDisplay(input.routeByDeviceId?.[device.id]),
    issue,
    pendingAction,
    membershipRevocation,
    ...(canRepairPairing || canRepairRevocation
      ? {
          membershipRepair: {
            kind:
              canRepairRevocation || state === "offline"
                ? ("pair_again" as const)
                : credentialLost
                  ? ("pair" as const)
                  : ("reconnect" as const),
            title:
              canRepairRevocation || state === "offline"
                ? `Pair with ${device.name} again`
                : credentialLost
                  ? `${device.name} needs pairing again`
                  : `Reconnect to ${device.name}`,
            // Three different situations were all being described as one. Whether this device still
            // HOLDS the credential decides which it is, and it is knowledge we already have: without
            // it there is nothing to reconnect with and the code is genuinely required, while with it
            // the other side simply did not recognise us and another handshake may be all it takes.
            description: canRepairRevocation
              ? "A new pairing replaces the unfinished eviction and creates a new trusted membership."
              : state === "offline"
                ? "Enter the code this device is showing to replace the saved pairing. The old pairing stays until the new one succeeds."
                : credentialLost
                  ? "This device no longer holds the pairing for it - most likely it was reinstalled. Enter the code it is showing to pair again."
                  : "The other device did not recognise this one. Trying the saved pairing again may be enough; if it is not, its code will be asked for.",
            actionLabel:
              credentialLost && !canRepairRevocation && state !== "offline"
                ? "Pair"
                : "Pair again",
          },
        }
      : {}),
    availableRoutes,
    // `connected` (an authenticated session) is the only reachability fact strong enough to
    // promise the target's credential will actually be cleared during this eviction.
    evictionConfirmation: projectMembershipEvictionConfirmation(
      device.name,
      connected,
    ),
    actions: {
      pair: action(
        !saved && !revoking,
        !saved && !revoking && pairReason === undefined,
        !saved && !revoking ? pairReason : undefined,
      ),
      // Repair. It carries `hasCredential` so the host can try the saved credential before asking
      // the user for anything.
      pairAgain: action(
        canRepairPairing || canRepairRevocation,
        (canRepairPairing || canRepairRevocation) && pairReason === undefined,
        canRepairPairing || canRepairRevocation ? pairReason : undefined,
      ),
      reconnect: action(
        canReconnect,
        canReconnect && ordinaryReason === undefined,
        canReconnect ? ordinaryReason : undefined,
      ),
      disconnect: action(
        saved && !revoking && (connected || state === "available"),
        saved &&
          !revoking &&
          (connected || state === "available") &&
          ordinaryReason === undefined,
        saved && !revoking && (connected || state === "available")
          ? ordinaryReason
          : undefined,
      ),
      // A device owns its advertised name. Remote aliases made one peer appear under different
      // names across the mesh and put a pencil on every remote card. Rename belongs to `local.rename`.
      rename: action(false, false),
      evict: action(
        saved,
        saved && !pending,
        saved && pending ? "action_pending" : undefined,
      ),
      retryEviction: action(
        revoking && membershipRevocation?.actions.retry.visible === true,
        revoking &&
          membershipRevocation?.actions.retry.enabled === true &&
          !pending,
        revoking &&
          membershipRevocation?.actions.retry.visible === true &&
          pending
          ? "action_pending"
          : undefined,
      ),
      dismissEviction: action(
        revoking && membershipRevocation?.actions.dismiss.visible === true,
        revoking &&
          membershipRevocation?.actions.dismiss.enabled === true &&
          !pending,
        revoking &&
          membershipRevocation?.actions.dismiss.visible === true &&
          pending
          ? "action_pending"
          : undefined,
      ),
      sendModel: action(
        connected,
        connected && ordinaryReason === undefined && canReceiveModels,
        connected
          ? (ordinaryReason ?? (canReceiveModels ? undefined : "unsupported"))
          : undefined,
      ),
    },
  };
};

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
export function projectMembershipEvictionConfirmation(
  deviceName: string,
  reachable: boolean,
): SyncManagedDevice["evictionConfirmation"] {
  const credentialOutcome = reachable
    ? `Because ${deviceName} is reachable now, Off Grid AI will also remove its saved licence.`
    : `${deviceName} is offline, so removing its saved licence stays queued until it next connects.`;
  return {
    title: `Evict ${deviceName}?`,
    description:
      `This removes ${deviceName} from your licensed devices, frees its seat and ends its Sync trust. ` +
      `${credentialOutcome} Either device must pair again before Sync can reconnect.`,
    confirmLabel: "Evict device",
  };
}

/**
 * The seat that pairing another device would reclaim, or undefined if pairing would truly be refused.
 *
 * This deliberately mirrors `PersonalMeshEntitlement.prepare()`: the same
 * `installations.length >= max` trigger and the same `personalMeshEvictionOrder`
 * ranking, so the button cannot promise a reclaim the handshake would not perform, nor disable itself
 * over a reclaim that would have succeeded. That second case is the bug this fixes: the roster being
 * full disabled Pair outright, so the replacement the entitlement layer already implements ("Never a
 * refusal over the shape of the roster") could never run.
 *
 * The entitlement grants the capacity. When it is full, pairing reclaims the same candidate that the
 * registration coordinator will replace.
 */
const meshReclaim = (
  installations: readonly PersonalMeshInstallation[],
  max: number,
  localDeviceId: string | undefined,
): SyncControlCenterProjection["mesh"]["reclaim"] => {
  if (max <= 0 || installations.length < max) return undefined;
  const candidate = personalMeshEvictionOrder(installations, {
    syncDeviceId: "",
    localDeviceId,
  })[0];
  if (!candidate) return undefined;
  return {
    installationId: candidate.installationId,
    deviceName: candidate.deviceName,
    unclaimed: isUnclaimedSeat(candidate),
  };
};

/**
 * The single sentence about capacity, so all three platforms say it identically.
 *
 * A reclaim is stated as what it will cost, naming the device, because "pairing will free a seat" hides
 * the part that matters: something the person owns is about to leave the mesh.
 */
const meshNotice = (
  full: boolean,
  reclaim: SyncControlCenterProjection["mesh"]["reclaim"],
): string | undefined => {
  if (!full) return undefined;
  if (!reclaim) {
    return "All slots are in use. Forget a saved device before pairing another.";
  }
  if (reclaim.unclaimed) {
    return "All slots are in use. Pairing another device will reclaim a seat no device is using.";
  }
  return `All slots are in use. Pairing another device will remove ${reclaim.deviceName}, the one away longest.`;
};

const actionReason = (
  running: boolean,
  pending: boolean,
  pairingCodeReady: boolean,
  meshFull: boolean,
): SyncActionDisabledReason | undefined => {
  if (!running) return "service_not_running";
  if (pending) return "action_pending";
  if (!pairingCodeReady) return "pairing_code_required";
  if (meshFull) return "mesh_full";
  return undefined;
};

const action = (
  visible: boolean,
  enabled: boolean,
  disabledReason?: SyncActionDisabledReason,
): SyncControlAction => ({
  visible,
  enabled,
  ...(visible && !enabled && disabledReason ? { disabledReason } : {}),
});

const localState = (
  state: SyncControlServiceState,
  discoverable: boolean,
): SyncControlCenterProjection["local"]["state"] => {
  if (state === "running") return discoverable ? "discoverable" : "hidden";
  if (state === "starting") return "starting";
  if (state === "error") return "error";
  return "off";
};

/**
 * What being hidden costs, in one sentence, only while it is costing something.
 *
 * Hidden stops this device ADVERTISING; it does not stop it listening, and it does not stop it
 * browsing. So devices already paired still reach it and it can still find others - but a device
 * that has never paired with it cannot see it to start. Saying only "not discoverable" would read as
 * sync being off, which is the wrong mental model and the reason people turn a setting back on.
 */
const discoverabilityNotice = (
  running: boolean,
  discoverable: boolean,
): string | undefined => {
  if (!running || discoverable) return undefined;
  return (
    "Hidden from new devices. Devices you have already paired can still connect, and you can still " +
    "find them."
  );
};

const uniqueRoutes = (routeIds: readonly string[]): SyncRouteDisplay[] => {
  const routes = [...new Set(routeIds)].map(syncRouteDisplay);
  return routes.sort(
    (a, b) =>
      ["lan", "nearby", "unknown"].indexOf(a.kind) -
        ["lan", "nearby", "unknown"].indexOf(b.kind) ||
      (a.id ?? "").localeCompare(b.id ?? ""),
  );
};

const uniqueById = <T extends { id: string }>(
  devices: readonly T[],
): Map<string, T> => {
  const result = new Map<string, T>();
  for (const device of devices) result.set(device.id, device);
  return result;
};

const uniqueInstallations = (
  installations: readonly PersonalMeshInstallation[],
): Map<string, PersonalMeshInstallation> => {
  const result = new Map<string, PersonalMeshInstallation>();
  for (const installation of installations) {
    if (installation.installationId.trim()) {
      result.set(installation.installationId, installation);
    }
  }
  return result;
};

const registryProjection = (
  registry: PersonalMeshRegistrySnapshot,
): SyncControlCenterProjection["mesh"]["registry"] => {
  const count = registry.installations.length;
  if (registry.freshness === "fresh") {
    return {
      freshness: "fresh",
      stale: false,
      label: "Licensed devices current",
      description: `${count} of ${registry.maxDevices ?? PERSONAL_MESH_DEVICE_CAP} licensed devices.`,
      ...(registry.checkedAt !== undefined
        ? { checkedAt: registry.checkedAt }
        : {}),
    };
  }
  if (registry.freshness === "cached") {
    return {
      freshness: "cached",
      stale: true,
      label: "Showing cached licensed devices",
      description:
        "The device roster will refresh when an internet connection is available.",
      ...(registry.checkedAt !== undefined
        ? { checkedAt: registry.checkedAt }
        : {}),
    };
  }
  return {
    freshness: "unavailable",
    stale: true,
    label: "Licensed devices unavailable",
    description:
      "Connect to the internet to load the authoritative device roster.",
  };
};

const compareManagedDevices = (
  a: SyncManagedDevice,
  b: SyncManagedDevice,
): number => {
  const stateRank: Record<SyncManagedDeviceState, number> = {
    connected: 0,
    needs_repair: 1,
    revocation_pending: 2,
    available: 3,
    offline: 4,
  };
  return (
    stateRank[a.state] - stateRank[b.state] ||
    (b.lastSeenAt ?? 0) - (a.lastSeenAt ?? 0) ||
    (b.pairedAt ?? 0) - (a.pairedAt ?? 0) ||
    a.name.localeCompare(b.name) ||
    a.id.localeCompare(b.id)
  );
};

const compareAvailableDevices = (
  a: SyncManagedDevice,
  b: SyncManagedDevice,
): number =>
  (b.lastSeenAt ?? 0) - (a.lastSeenAt ?? 0) ||
  a.name.localeCompare(b.name) ||
  a.id.localeCompare(b.id);

const normalizedDeviceCap = (
  override: number | undefined,
  licensed: number | undefined,
): number => {
  const value = override ?? licensed ?? PERSONAL_MESH_DEVICE_CAP;
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
};
