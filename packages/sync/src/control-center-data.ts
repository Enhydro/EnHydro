import { explainFailure } from "@offgrid/failures";
import {
  AMBIENT_SHARE_ANY_DESTINATION,
  resolveAmbientDocumentKinds,
  resolveAmbientShareRule,
  type AmbientDocumentKind,
  type AmbientShareMode,
  type AmbientSharePolicy,
} from "./ambient-share-policy";
import {
  SYNC_AMBIENT_SOURCE_DEFINITIONS,
  sharedFileKindShowsInLibrary,
} from "./sync-sharing-catalog";
import type { SyncControlAction } from "./control-center";
import {
  projectSharedFilePreview,
  SHARED_FILE_KINDS,
  type SharedFileKind,
  type SharedFilePreviewProjection,
} from "./transfer/shared-file";
import {
  fileActivitySyncId,
  sharedFileActivityId,
} from "./transfer/activity-id";
import { MODEL_TRANSFER_MIME } from "./transfer/model";
import { NOTE_FILE_ENTITY } from "./transfer/note-file";
import {
  WRITING_LEARNED_ENTITY,
  WRITING_PREFERENCE_ENTITY,
  WRITING_STYLE_GUIDE_ENTITY,
} from "./writing-sync";
import { VAULT_SYNC_CATEGORY_ID } from "./vault-sync";
import {
  TASK_CONTROL_ENTITY,
  TASK_RUN_ENTITY,
  TASK_VISUAL_STEP_ENTITY,
} from "./task-run";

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
export type SyncActivityVisibility = "transfer" | "hidden";

/** Shared settings copy. Both hosts render these rules, so the words have one owner too. */
export const SYNC_SHARING_SETTINGS_COPY = {
  settingsDescription: "Choose optional data to send or receive.",
  optionalSending: "Choose optional data to send to your paired devices.",
  optionalReceiving:
    "Refused optional data is never written to this device or passed to your other devices.",
  automaticFiles: "Ask before sending each item. Auto sends matching items.",
} as const;

/**
 * Scribe's row in Devices: what it learned, the style guides and its device-wide preferences. Style
 * guides are files but ride this row, not Notes: turning Notes off must not stop your writing style
 * syncing. Exported on its own too, for hosts that refer to its entities.
 */
export const SYNC_WRITING_WORKSPACE_CATEGORY = {
  id: "writing",
  label: "Writing",
  description: "Learned words, dismissed flags, style guides and Scribe preferences",
  entityIds: [WRITING_LEARNED_ENTITY, WRITING_PREFERENCE_ENTITY, WRITING_STYLE_GUIDE_ENTITY],
  preference: "entities",
  activity: "hidden",
  send: "configurable",
  receive: "configurable",
} as const;

export const SYNC_RELEASE_WORKSPACE_CATEGORIES = [
  {
    id: "chats",
    label: "Chats",
    description: "Conversation titles, project assignments and messages",
    entityIds: ["conversation", "message"],
    preference: "entities",
    activity: "hidden",
    send: "always",
    receive: "always",
  },
  {
    id: "actions",
    label: "Actions",
    description: "Requests, decisions and verified results",
    entityIds: [
      "action_approval",
      TASK_RUN_ENTITY,
      TASK_VISUAL_STEP_ENTITY,
      TASK_CONTROL_ENTITY,
    ],
    preference: "entities",
    activity: "hidden",
    send: "always",
    receive: "always",
  },
  {
    // Knowledge documents DO move bytes, so this is the one row that could sit in either column.
    // Hidden by decision, not by rule - recorded here so it does not read as an oversight.
    id: "projects",
    label: "Projects",
    description: "Project settings and knowledge documents",
    entityIds: ["project", "knowledge_document"],
    preference: "entities",
    activity: "hidden",
    send: "always",
    receive: "always",
  },
  {
    // Notes move bytes too; hidden for the same reason as knowledge documents.
    id: "notes",
    label: "Notes",
    description: "Notes and their attachments",
    entityIds: [NOTE_FILE_ENTITY],
    preference: "entities",
    activity: "hidden",
    send: "configurable",
    receive: "configurable",
  },
  SYNC_WRITING_WORKSPACE_CATEGORY,
  {
    id: "model-settings",
    label: "Model settings",
    description: "Inference and performance controls",
    entityIds: ["model_setting"],
    preference: "entities",
    activity: "hidden",
    send: "configurable",
    receive: "configurable",
  },
  {
    id: "clipboard",
    label: "Copied text",
    description: "Text copied after you turn this on",
    entityIds: [],
    preference: "clipboard",
    activity: "hidden",
    send: "configurable",
    receive: "configurable",
  },
  {
    // Passwords ride their own end-to-end encrypted channel (vault-sync.ts), never the op-log, and
    // move only while the vault is open on both ends. A password manager is opt-in: each host's
    // switch starts off.
    id: VAULT_SYNC_CATEGORY_ID,
    label: "Vault",
    description: "Passwords and secure items, while your vault is open on both devices",
    entityIds: [],
    preference: "vault",
    activity: "hidden",
    send: "configurable",
    receive: "configurable",
  },
] as const satisfies readonly {
  id: string;
  label: string;
  description: string;
  entityIds: readonly string[];
  preference: string;
  activity: SyncActivityVisibility;
  send: "always" | "configurable";
  receive: "always" | "configurable";
}[];

export type SyncWorkspaceCategoryId =
  (typeof SYNC_RELEASE_WORKSPACE_CATEGORIES)[number]["id"];

const WORKSPACE_ENTITY_SEND_MODE: ReadonlyMap<
  string,
  "always" | "configurable"
> = new Map(
  SYNC_RELEASE_WORKSPACE_CATEGORIES.flatMap((category) =>
    category.entityIds.map((entity) => [entity, category.send] as const),
  ),
);

/** The canonical send mode for a durable workspace entity. */
export function syncWorkspaceEntitySendMode(
  entity: string,
): "always" | "configurable" | undefined {
  return WORKSPACE_ENTITY_SEND_MODE.get(entity);
}

export interface SyncSharingSourceCapability {
  available: boolean;
  setupRequired?: boolean;
  issue?: string;
  setupAction?: SyncControlAction & { label: string };
  sourceActions?: {
    configure: SyncControlAction & { label: string };
    rescan: SyncControlAction & { label: string };
    remove: SyncControlAction & { label: string };
    /** Wider access this host can ask for, where the access it has cannot see everything. */
    upgrade?: SyncControlAction & { label: string };
  };
}

export interface SyncSharingProjectionInput {
  optionalEnabled: boolean;
  policy: AmbientSharePolicy;
  destinationId: string;
  workspaceEnabled: Readonly<Partial<Record<SyncWorkspaceCategoryId, boolean>>>;
  sourceCapabilities: Readonly<
    Record<
      Extract<
        (typeof SYNC_AMBIENT_SOURCE_DEFINITIONS)[number],
        { send: "configurable" }
      >["kind"],
      SyncSharingSourceCapability
    >
  >;
}

export interface SyncSharingProjection {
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
    setupAction?: SyncControlAction & { label: string };
    sourceActions?: SyncSharingSourceCapability["sourceActions"];
    active: boolean;
    auto: boolean;
  }>;
}

export interface SyncSharingApprovalFact {
  syncId: string;
  deviceId: string;
  deviceName: string;
  kind: SharedFileKind;
  name: string;
  mimeType: string;
  fileSize: number;
  createdAt?: string | number;
}

export interface SyncSharingApprovalItem extends SyncSharingApprovalFact {
  id: string;
  title: string;
  description: string;
  kindLabel: string;
  timestamp: number;
  actions: {
    approve: SyncControlAction & { label: "Share once" };
    reject: SyncControlAction & { label: "Not this one" };
  };
}

export interface SyncSharingApprovalsProjection {
  pendingCount: number;
  items: SyncSharingApprovalItem[];
}

export interface SyncExplicitFileShareDestination {
  id: string;
  name: string;
  connected: boolean;
}

export interface SyncExplicitFileShareProjection {
  destinationId: string;
  targetIds: string[];
  description: string;
  action: SyncControlAction & { label: "Share file" };
}

export function projectExplicitFileShare(input: {
  destinationId: string;
  destinations: readonly SyncExplicitFileShareDestination[];
}): SyncExplicitFileShareProjection {
  const targets =
    input.destinationId === AMBIENT_SHARE_ANY_DESTINATION
      ? [...input.destinations]
      : input.destinations.filter(({ id }) => id === input.destinationId);
  const connected = targets.filter((target) => target.connected).length;
  const offline = targets.length - connected;
  const selected = targets[0];
  const description =
    targets.length === 0
      ? "Pair a device before sharing a file."
      : input.destinationId !== AMBIENT_SHARE_ANY_DESTINATION && selected
        ? selected.connected
          ? `Share once with ${selected.name}. It receives the file now.`
          : `Share once with ${selected.name}. It receives the file after reconnecting.`
        : explicitAllDevicesDescription(targets.length, connected, offline);
  return {
    destinationId: input.destinationId,
    targetIds: targets.map(({ id }) => id),
    description,
    action: {
      ...simpleAction(true, targets.length > 0, "unavailable"),
      label: "Share file",
    },
  };
}

const explicitAllDevicesDescription = (
  total: number,
  connected: number,
  offline: number,
): string => {
  const scope = `Share once with all ${total} paired device${total === 1 ? "" : "s"}.`;
  if (connected === 0) {
    return `${scope} ${offline === 1 ? "It receives" : "They receive"} the file after reconnecting.`;
  }
  if (offline === 0) {
    return `${scope} ${connected === 1 ? "It receives" : "They receive"} the file now.`;
  }
  return `${scope} ${connected} receive now; ${offline} receive after reconnecting.`;
};

export interface SyncSharingApprovalResult {
  title: string;
  message: string;
}

export function projectSyncSharingApprovals(input: {
  approvals: readonly SyncSharingApprovalFact[];
  pendingIds?: readonly string[];
}): SyncSharingApprovalsProjection {
  const pendingIds = new Set(input.pendingIds ?? []);
  const items = input.approvals
    .map((approval): SyncSharingApprovalItem => {
      const id = `${approval.deviceId}:${approval.syncId}`;
      const pending = pendingIds.has(id);
      return {
        ...approval,
        id,
        title: `${approval.name} with ${approval.deviceName}`,
        description:
          "This file stays on this device until you approve it. Rejecting affects only this item.",
        kindLabel: sharedFileKindLabel(approval.kind),
        timestamp: portableTime(approval.createdAt ?? 0),
        actions: {
          approve: {
            ...pendingAction(!pending),
            label: "Share once",
          },
          reject: {
            ...pendingAction(!pending),
            label: "Not this one",
          },
        },
      };
    })
    .sort(
      (a, b) =>
        b.timestamp - a.timestamp ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id),
    );
  return { pendingCount: items.length, items };
}

export function projectSyncSharingApprovalResult(
  approval: SyncSharingApprovalFact,
  accepted: boolean,
): SyncSharingApprovalResult {
  return accepted
    ? {
        title: "Sharing started",
        message: `${approval.name} is sharing with ${approval.deviceName} in the background.`,
      }
    : {
        title: "File kept on this device",
        message: `${approval.name} was not shared with ${approval.deviceName}.`,
      };
}

export function projectSyncSharing(
  input: SyncSharingProjectionInput,
): SyncSharingProjection {
  const destinationOverride =
    input.destinationId !== AMBIENT_SHARE_ANY_DESTINATION;
  return {
    optionalEnabled: input.optionalEnabled,
    destinationId: input.destinationId,
    destinationOverride,
    offlineBehavior: input.policy.offlineBehavior,
    workspace: SYNC_RELEASE_WORKSPACE_CATEGORIES.filter(
      (category) => category.send === "configurable",
    ).map((category) => ({
      id: category.id,
      label: category.label,
      description: category.description,
      entityIds: category.entityIds,
      enabled:
        input.optionalEnabled && input.workspaceEnabled[category.id] === true,
    })),
    ambient: SYNC_AMBIENT_SOURCE_DEFINITIONS.filter(
      (definition) => definition.send === "configurable",
    ).map((definition) => {
      const exactRule = input.policy.rules.find(
        ({ source, destinationId }) =>
          source === definition.kind && destinationId === input.destinationId,
      );
      const rule = resolveAmbientShareRule(
        input.policy,
        definition.kind,
        input.destinationId,
      );
      const capability = input.sourceCapabilities[definition.kind];
      const configuredMode = rule?.mode ?? "off";
      const available = capability.available;
      const effectiveMode =
        input.optionalEnabled && available ? configuredMode : "off";
      return {
        kind: definition.kind,
        label: definition.label,
        description: definition.description,
        supportsDocumentFilter: definition.supportsDocumentFilter,
        configuredMode,
        effectiveMode,
        documentKinds: resolveAmbientDocumentKinds(rule?.documentKinds),
        hasDestinationOverride: destinationOverride && exactRule !== undefined,
        available,
        setupRequired: capability.setupRequired === true,
        issue: capability.issue,
        setupAction: capability.setupAction
          ? { ...capability.setupAction }
          : undefined,
        sourceActions: capability.sourceActions
          ? {
              configure: { ...capability.sourceActions.configure },
              rescan: { ...capability.sourceActions.rescan },
              remove: { ...capability.sourceActions.remove },
              ...(capability.sourceActions.upgrade
                ? { upgrade: { ...capability.sourceActions.upgrade } }
                : {}),
            }
          : undefined,
        active: effectiveMode !== "off",
        auto: effectiveMode === "auto",
      };
    }),
  };
}

export const SYNC_ACTIVITY_FILTERS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "in_progress", label: "In progress" },
  { id: "failed", label: "Failed" },
  { id: "completed", label: "Completed" },
] as const;

export type SyncActivityFilter = (typeof SYNC_ACTIVITY_FILTERS)[number]["id"];

/**
 * What KIND of content an activity row is moving, for the type filter.
 *
 * Only the kinds Activity can actually show: models (their own MIME) and the activity-visible
 * shared-file kinds. Catalogue-hidden kinds never reach the projection, so a chip for them could
 * only ever read zero.
 */
export const SYNC_ACTIVITY_TYPE_FILTERS = [
  { id: "all", label: "All types" },
  { id: "screenshot", label: "Screenshots" },
  { id: "download", label: "Downloads" },
  { id: "file", label: "Files" },
  { id: "model", label: "Models" },
] as const;

export type SyncActivityTypeFilter =
  (typeof SYNC_ACTIVITY_TYPE_FILTERS)[number]["id"];
export type SyncActivityStatus =
  | "queued"
  | "offering"
  | "transferring"
  | "verifying"
  | "failed"
  | "completed"
  | "cancelled";

/**
 * Whether an activity row has reached a state it will never leave.
 *
 * File transfers and model jobs use the same terminal vocabulary. This helper stays at the
 * combined activity boundary because not every activity fact comes from a transfer manager.
 */
export const isTerminalActivityStatus = (status: SyncActivityStatus): boolean =>
  status === "completed" || status === "failed" || status === "cancelled";

export interface SyncActivityFact {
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

export interface SyncActivityItem extends SyncActivityFact {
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

export interface SyncActivityFilePresentation {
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

export interface SyncActivityAction extends SyncControlAction {
  sources: SyncActivityFact["source"][];
}

export interface SyncActivityProjection {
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
export function matchesSyncQuery(
  query: string | undefined,
  ...fields: readonly (string | undefined)[]
): boolean {
  const needle = query?.trim().toLowerCase();
  if (!needle) return true;
  return fields.some((field) => field?.toLowerCase().includes(needle));
}

export function projectSyncActivity(input: {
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
}): SyncActivityProjection {
  const files = activityFilePresentations(input.files ?? []);
  const correlatedItems = new Map<string, SyncActivityFact[]>();
  for (const item of input.items) {
    const existing = correlatedItems.get(item.id);
    if (existing) existing.push(item);
    else correlatedItems.set(item.id, [item]);
  }
  const indexed = [...correlatedItems.values()].map((facts, index) => {
    const item = facts.slice(1).reduce(mergeActivityFacts, facts[0]);
    return {
      item: activityItem(
        item,
        input.peerNameByDeviceId?.[item.deviceId],
        facts,
        fileForActivity(files, item.id),
      ),
      index,
    };
  });
  // What is happening NOW comes first, then the most recent.
  //
  // Ordering by time alone put every live transfer at the BOTTOM, because a transfer in flight has no
  // completion time to be ordered by - so a model arriving right now sat underneath twenty completed
  // screenshots, and looked like it was not there at all. Being in flight is the strongest recency
  // there is, and it does not depend on a host having supplied a timestamp.
  const liveFirst = (item: SyncActivityItem): number =>
    item.phase === "pending" || item.phase === "in_progress" ? 0 : 1;
  indexed.sort(
    (a, b) =>
      liveFirst(a.item) - liveFirst(b.item) ||
      (b.item.updatedAt ?? Number.NEGATIVE_INFINITY) -
        (a.item.updatedAt ?? Number.NEGATIVE_INFINITY) ||
      a.index - b.index,
  );
  const matchesSearch = (item: SyncActivityItem): boolean =>
    matchesSyncQuery(input.query, item.name, item.originDeviceName);
  const all = indexed.map(({ item }) => item).filter(matchesSearch);
  const originDeviceId = input.originDeviceId ?? null;
  const matchesOrigin = (item: SyncActivityItem): boolean =>
    originDeviceId === null || item.originDeviceId === originDeviceId;
  const typeFilter = input.typeFilter ?? "all";
  const matchesType = (item: SyncActivityItem): boolean =>
    typeFilter === "all" || item.contentKind === typeFilter;
  const originFiltered = all.filter(matchesOrigin);
  // Each chip row counts under the OTHER filters - the Files screen's convention - so a chip
  // promises exactly the rows tapping it will show.
  const typeNarrowed = originFiltered.filter(matchesType);
  const statusNarrowed = originFiltered.filter(
    (item) => input.filter === "all" || item.phase === input.filter,
  );
  const count = (filter: SyncActivityFilter): number =>
    filter === "all"
      ? typeNarrowed.length
      : typeNarrowed.filter((item) => item.phase === filter).length;
  const filters = SYNC_ACTIVITY_FILTERS.map(({ id, label }) => ({
    id,
    label,
    count: count(id),
  }));
  const typeFilters = SYNC_ACTIVITY_TYPE_FILTERS.map(({ id, label }) => ({
    id,
    label,
    count:
      id === "all"
        ? statusNarrowed.length
        : statusNarrowed.filter((item) => item.contentKind === id).length,
  }));
  const statusFiltered =
    input.filter === "all"
      ? all
      : all.filter((item) => item.phase === input.filter);
  return {
    filter: input.filter,
    typeFilter,
    originDeviceId,
    originDevices: projectOriginDeviceOptions(statusFiltered),
    view: input.view ?? DEFAULT_SYNC_FILE_VIEW_MODE,
    views: SYNC_FILE_VIEW_MODES,
    filters,
    typeFilters,
    counts: {
      all: typeNarrowed.length,
      pending: count("pending"),
      inProgress: count("in_progress"),
      failed: count("failed"),
      completed: count("completed"),
    },
    items: statusFiltered.filter(matchesOrigin).filter(matchesType),
  };
}

const mergeActivityFacts = (
  primary: SyncActivityFact,
  correlated: SyncActivityFact,
): SyncActivityFact => ({
  ...primary,
  ...(primary.bytesPerSecond === undefined && correlated.bytesPerSecond !== undefined
    ? { bytesPerSecond: correlated.bytesPerSecond }
    : {}),
  ...(primary.error === undefined && correlated.error !== undefined
    ? { error: correlated.error }
    : {}),
  ...(primary.updatedAt === undefined && correlated.updatedAt !== undefined
    ? { updatedAt: correlated.updatedAt }
    : primary.updatedAt !== undefined &&
        correlated.updatedAt !== undefined &&
        correlated.updatedAt > primary.updatedAt
      ? { updatedAt: correlated.updatedAt }
      : {}),
  capabilities: {
    retry: primary.capabilities.retry || correlated.capabilities.retry,
    cancel: primary.capabilities.cancel || correlated.capabilities.cancel,
    dismiss: primary.capabilities.dismiss || correlated.capabilities.dismiss,
  },
});

/**
 * An activity row with no shared-file record behind it.
 *
 * A model package is the case that matters: it travels the same channel as a shared file but is never
 * a file you open - it is installed into Models - so saying "this activity no longer has a local file"
 * about a 3 GB model that arrived perfectly is a lie. It says what it is and what happened to it.
 */
const modelActivityMessage = (
  direction: SyncActivityFact["direction"],
  inFlight: boolean,
  failed: boolean,
): string => {
  if (inFlight) {
    return direction === "send"
      ? "Sending a model. The other device verifies it before adding it to Models."
      : "Receiving a model. It is verified before it appears in Models.";
  }
  if (failed) return "This model transfer did not complete.";
  return direction === "send" ? "Model sent." : "Model added to Models.";
};

const fileActivityMessage = (inFlight: boolean, failed: boolean): string => {
  if (inFlight) return "Preview available after the file completes.";
  if (failed) return "This transfer did not complete.";
  return "This activity no longer has a local file.";
};

const unrecordedActivityPresentation = (
  fact: SyncActivityFact,
  phase: SyncActivityItem["phase"],
): SyncActivityFilePresentation => {
  const inFlight = phase === "pending" || phase === "in_progress";
  const failed = phase === "failed" || phase === "cancelled";
  return {
    available: false,
    state: inFlight ? "pending" : failed ? "incomplete" : "unavailable",
    message:
      fact.mimeType === MODEL_TRANSFER_MIME
        ? modelActivityMessage(fact.direction, inFlight, failed)
        : fileActivityMessage(inFlight, failed),
    preview: projectSharedFilePreview({
      name: fact.name,
      mimeType: fact.mimeType ?? "",
      available: false,
    }),
    open: simpleAction(false, false),
  };
};

/**
 * The file behind an activity: by transfer identity first, then by the file's own id.
 *
 * One function so every caller resolves it the same way, and so the fallback cannot be added to one
 * surface and forgotten on another.
 */
const fileForActivity = (
  files: {
    byActivityId: Map<string, SyncActivityFilePresentation>;
    bySyncId: Map<string, SyncActivityFilePresentation>;
  },
  activityId: string,
): SyncActivityFilePresentation | undefined => {
  const exact = files.byActivityId.get(activityId);
  if (exact) return exact;
  const syncId = fileActivitySyncId(activityId);
  return syncId ? files.bySyncId.get(syncId) : undefined;
};

const activityItem = (
  fact: SyncActivityFact,
  peerName: string | undefined,
  correlated: readonly SyncActivityFact[],
  file: SyncActivityFilePresentation | undefined,
): SyncActivityItem => {
  const phase = activityPhase(fact.status);
  const active = phase === "pending" || phase === "in_progress";
  const terminal = isTerminalActivityStatus(fact.status);
  const isModel = fact.mimeType === MODEL_TRANSFER_MIME;
  return {
    ...fact,
    // The engine's reason ("declined by receiver") becomes one line the user can act on, naming the
    // device and what was being sent. Both apps render this field unchanged.
    ...(fact.error
      ? {
          error: explainFailure(fact.error, {
            device: peerName,
            kind: isModel ? "models" : file?.kind ? sharedFileKindWords(file.kind) : undefined,
          }).line,
        }
      : {}),
    originDeviceId: file?.originDeviceId ?? fact.originDeviceId,
    originDeviceName: file?.originDeviceName ?? fact.originDeviceName,
    peerName: peerName ?? fact.deviceId,
    contentKind: isModel ? "model" : file?.kind,
    phase,
    showProgress: phase !== "completed" && fact.totalBytes !== undefined,
    percentage:
      fact.totalBytes && fact.totalBytes > 0
        ? Math.min(
            100,
            Math.round(((fact.bytesTransferred ?? 0) / fact.totalBytes) * 100),
          )
        : phase === "completed"
          ? 100
          : 0,
    file: file ?? unrecordedActivityPresentation(fact, phase),
    actions: {
      retry: activityAction(
        phase === "failed",
        phase === "failed" ? capabilitySources(correlated, "retry") : [],
      ),
      cancel: activityAction(
        active,
        active ? capabilitySources(correlated, "cancel") : [],
      ),
      dismiss: activityAction(
        terminal,
        terminal ? capabilitySources(correlated, "dismiss") : [],
      ),
    },
  };
};

/**
 * Every way an activity may find the file behind it: by transfer identity, and by the file's own id.
 *
 * Two keys because the hosts do not agree on the first one, and cannot. An activity id pairs a PEER
 * with a syncId, and each host answers "which peer" from what it has: desktop from the row the bytes
 * travelled on, mobile - for a received file - from the sender recorded in the file's provenance. Those
 * are the same device right up until the sender re-registers under a new id, and then the activity is
 * keyed by the peer it is talking to now while the record still names the peer it was then. Nothing
 * matches, and the row says "This activity no longer has a local file" about a file sitting on disk.
 *
 * The `syncId` is the one identity both sides always agree on - it IS the file, it is a UUID the
 * receiver keeps, and it is what the transfer protocol carries. So it is the fallback, and the peer
 * remains the preferred key because it is the more specific of the two.
 */
const activityFilePresentations = (
  files: readonly SyncFileFact[],
): {
  byActivityId: Map<string, SyncActivityFilePresentation>;
  bySyncId: Map<string, SyncActivityFilePresentation>;
} => {
  const result = new Map<
    string,
    { timestamp: number; presentation: SyncActivityFilePresentation }
  >();
  const bySyncId = new Map<
    string,
    { timestamp: number; presentation: SyncActivityFilePresentation }
  >();
  for (const fact of files) {
    const item = fileItem(fact);
    const timestamp = portableTime(fact.completedAt ?? fact.createdAt);
    const presentation: SyncActivityFilePresentation = {
      syncId: item.syncId,
      kind: item.kind,
      originDeviceId: item.originDeviceId,
      originDeviceName: item.originDeviceName,
      available: item.available,
      state: item.available ? "available" : "unavailable",
      ...(item.available
        ? {}
        : { message: "The local file is no longer available." }),
      preview: item.preview,
      destination: item.destination,
      open: item.actions.open,
    };
    // The newest record wins for a syncId, because a file re-sent or re-received is the same file and
    // the latest is the one on disk now.
    const currentBySyncId = bySyncId.get(fact.syncId);
    if (!currentBySyncId || currentBySyncId.timestamp <= timestamp) {
      bySyncId.set(fact.syncId, { timestamp, presentation });
    }
    // A record with no peer still knows its own file. Only the transfer-keyed index needs one.
    if (!fact.peerDeviceId) continue;
    const id = sharedFileActivityId(fact.peerDeviceId, fact.syncId);
    const current = result.get(id);
    if (current && current.timestamp > timestamp) continue;
    result.set(id, { timestamp, presentation });
  }
  return {
    byActivityId: new Map(
      [...result.entries()].map(([id, { presentation }]) => [id, presentation]),
    ),
    bySyncId: new Map(
      [...bySyncId.entries()].map(([id, { presentation }]) => [
        id,
        presentation,
      ]),
    ),
  };
};

const capabilitySources = (
  facts: readonly SyncActivityFact[],
  capability: keyof SyncActivityFact["capabilities"],
): SyncActivityFact["source"][] => [
  ...new Set(
    facts
      .filter((fact) => fact.capabilities[capability])
      .map(({ source }) => source),
  ),
];

const activityAction = (
  visible: boolean,
  sources: SyncActivityFact["source"][],
): SyncActivityAction => {
  const wired = visible && sources.length > 0;
  return {
    // An action with no owner is not a disabled promise. It is not an action on this row.
    ...simpleAction(wired, wired),
    sources,
  };
};

const activityPhase = (
  status: SyncActivityStatus,
): SyncActivityItem["phase"] => {
  if (status === "queued") return "pending";
  if (
    status === "offering" ||
    status === "transferring" ||
    status === "verifying"
  ) {
    return "in_progress";
  }
  return status;
};

// Chips exist only for library-LISTED kinds: message attachments live in their chat bubbles and
// generated media in the chat/gallery that made it, so the catalogue hides both from the library -
// and a chip whose kind the projection excludes could only ever count zero.
export const SYNC_FILE_FILTERS = [
  { id: "all", label: "All" },
  { id: "screenshot", label: "Screenshots" },
  { id: "download", label: "Downloads" },
  { id: "file", label: "Shared files" },
] as const;
export const SYNC_FILE_VIEW_MODES = [
  { id: "list", label: "Grid" },
  { id: "preview", label: "Preview" },
] as const;
export const SYNC_FILE_DIRECTION_FILTERS = [
  { id: "all", label: "All" },
  { id: "sent", label: "Sent" },
  { id: "received", label: "Received" },
] as const;
export const SYNC_FILES_LIBRARY_COPY =
  "Files you send and receive stay in Off Grid AI.";

export type SyncFileFilter = (typeof SYNC_FILE_FILTERS)[number]["id"];
export type SyncFileViewMode = (typeof SYNC_FILE_VIEW_MODES)[number]["id"];
/** One cross-platform initial and reset state for Activity and Files. */
export const DEFAULT_SYNC_FILE_VIEW_MODE: SyncFileViewMode = "list";
export type SyncFileDirectionFilter =
  (typeof SYNC_FILE_DIRECTION_FILTERS)[number]["id"];
export type SyncFileDestination = "native_file" | "gallery" | "chat";

export interface SyncFileFact {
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

export interface SyncFileItem extends SyncFileFact {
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

export interface SyncFilesProjection {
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

export function projectSyncFiles(input: {
  files: readonly SyncFileFact[];
  filter: SyncFileFilter;
  direction?: SyncFileDirectionFilter;
  originDeviceId?: string | null;
  view?: SyncFileViewMode;
  /** What the user typed. Counts follow it too, so a filter cannot promise rows the search hid. */
  query?: string;
}): SyncFilesProjection {
  const grouped = new Map<string, SyncFileFact[]>();
  // Gated here, in the one projector both platforms feed, so a host cannot re-list a kind the
  // catalogue keeps out of the library. Before grouping and counting, or every chip would promise
  // rows the list refuses to show.
  for (const file of input.files) {
    if (!sharedFileKindShowsInLibrary(file.kind)) continue;
    const existing = grouped.get(file.syncId);
    if (existing) existing.push(file);
    else grouped.set(file.syncId, [file]);
  }
  const all = [...grouped.values()]
    .map(fileGroupItem)
    .filter((item) =>
      matchesSyncQuery(input.query, item.name, item.originDeviceName),
    )
    .sort(
      (a, b) =>
        b.timestamp - a.timestamp ||
        a.name.localeCompare(b.name) ||
        a.syncId.localeCompare(b.syncId),
    );
  const direction = input.direction ?? "all";
  const originDeviceId = input.originDeviceId ?? null;
  const matchesKind = (item: SyncFileItem): boolean =>
    input.filter === "all" || item.kind === input.filter;
  const matchesDirection = (item: SyncFileItem): boolean =>
    direction === "all" ||
    (direction === "sent" && item.direction === "send") ||
    (direction === "received" && item.direction === "receive");
  const matchesOrigin = (item: SyncFileItem): boolean =>
    originDeviceId === null || item.originDeviceId === originDeviceId;
  const originFiltered = all.filter(matchesDirection).filter(matchesOrigin);
  const filters = SYNC_FILE_FILTERS.map(({ id, label }) => ({
    id,
    label,
    count:
      id === "all"
        ? originFiltered.length
        : originFiltered.filter(({ kind }) => kind === id).length,
  }));
  const kindFiltered =
    input.filter === "all"
      ? all
      : all.filter(({ kind }) => kind === input.filter);
  const directionFiltered = kindFiltered.filter(matchesDirection);
  const directionCounts = all.filter(matchesKind).filter(matchesOrigin);
  return {
    filter: input.filter,
    direction,
    directions: SYNC_FILE_DIRECTION_FILTERS.map(({ id, label }) => ({
      id,
      label,
      count:
        id === "all"
          ? directionCounts.length
          : directionCounts.filter(({ direction: itemDirection }) =>
              id === "sent"
                ? itemDirection === "send"
                : itemDirection === "receive",
            ).length,
    })),
    originDeviceId,
    originDevices: projectOriginDeviceOptions(directionFiltered),
    view: input.view ?? DEFAULT_SYNC_FILE_VIEW_MODE,
    views: SYNC_FILE_VIEW_MODES,
    filters,
    items: directionFiltered.filter(matchesOrigin),
  };
}

export interface SyncOriginDeviceOption {
  id: string | null;
  label: string;
  count: number;
}

const projectOriginDeviceOptions = (
  items: readonly {
    originDeviceId?: string;
    originDeviceName?: string;
  }[],
): SyncOriginDeviceOption[] => {
  const devices = new Map<string, { label: string; count: number }>();
  for (const item of items) {
    if (!item.originDeviceId) continue;
    const current = devices.get(item.originDeviceId);
    devices.set(item.originDeviceId, {
      label:
        item.originDeviceName?.trim() || current?.label || item.originDeviceId,
      count: (current?.count ?? 0) + 1,
    });
  }
  return [
    { id: null, label: "All devices", count: items.length },
    ...[...devices.entries()]
      .map(([id, { label, count }]) => ({ id, label, count }))
      .sort(
        (a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id),
      ),
  ];
};

const fileGroupItem = (facts: SyncFileFact[]): SyncFileItem => {
  const ordered = [...facts].sort(
    (a, b) =>
      portableTime(b.completedAt ?? b.createdAt) -
      portableTime(a.completedAt ?? a.createdAt),
  );
  const item = fileItem(ordered[0]);
  const destinations = new Map<
    string,
    SyncFileItem["completedDestinations"][number]
  >();
  for (const fact of ordered) {
    if (!fact.peerDeviceId || !fact.peerDeviceName) continue;
    const key = `${fact.direction}:${fact.peerDeviceId}`;
    if (!destinations.has(key)) {
      destinations.set(key, {
        deviceId: fact.peerDeviceId,
        deviceName: fact.peerDeviceName,
        direction: fact.direction,
      });
    }
  }
  item.completedDestinations = [...destinations.values()].sort(
    (a, b) =>
      a.deviceName.localeCompare(b.deviceName) ||
      a.deviceId.localeCompare(b.deviceId) ||
      a.direction.localeCompare(b.direction),
  );
  item.completedDestinationCount = item.completedDestinations.length;
  item.sentDestinationCount = item.completedDestinations.filter(
    ({ direction }) => direction === "send",
  ).length;
  item.directionSummary = fileDirectionSummary(item);
  return item;
};

const fileDirectionSummary = (
  item: Pick<
    SyncFileItem,
    "direction" | "originDeviceName" | "peerDeviceName" | "sentDestinationCount"
  >,
): string => {
  if (item.direction === "receive") {
    return `Received from ${item.originDeviceName}`;
  }
  if (item.sentDestinationCount > 1) {
    return `Sent to ${item.sentDestinationCount} devices`;
  }
  return item.peerDeviceName ? `Sent to ${item.peerDeviceName}` : "Sent";
};

const fileItem = (fact: SyncFileFact): SyncFileItem => {
  const destination: SyncFileDestination =
    fact.kind === "generated_media"
      ? "gallery"
      : fact.kind === "message_attachment"
        ? "chat"
        : "native_file";
  const canDelete =
    (fact.kind === "screenshot" ||
      fact.kind === "download" ||
      fact.kind === "file") &&
    fact.capabilities.delete;
  return {
    ...fact,
    kindLabel: sharedFileKindLabel(fact.kind),
    directionLabel: fact.direction === "send" ? "Sent" : "Received",
    directionSummary:
      fact.direction === "receive"
        ? `Received from ${fact.originDeviceName}`
        : fact.peerDeviceName
          ? `Sent to ${fact.peerDeviceName}`
          : "Sent",
    destination,
    preview: projectSharedFilePreview(fact),
    timestamp: portableTime(fact.completedAt ?? fact.createdAt),
    completedDestinations: [],
    completedDestinationCount: 0,
    sentDestinationCount: 0,
    actions: {
      open: availableAction(fact.capabilities.open, fact.available),
      reveal: availableAction(fact.capabilities.reveal, fact.available),
      saveAs: availableAction(fact.capabilities.saveAs, fact.available),
      share: availableAction(fact.capabilities.share, fact.available),
      delete: availableAction(canDelete, fact.available),
    },
  };
};

/** A kind as words inside a sentence ("Pixel has screenshots receiving off"). */
const sharedFileKindWords = (kind: SharedFileKind): string => {
  if (kind === "screenshot") return "screenshots";
  if (kind === "download") return "downloads";
  if (kind === "file") return "shared files";
  if (kind === "generated_media") return "generated media";
  return "attachments";
};

export const sharedFileKindLabel = (kind: SharedFileKind): string => {
  if (kind === "screenshot") return "Screenshot";
  if (kind === "download") return "Download";
  if (kind === "file") return "Shared file";
  if (kind === "generated_media") return "Generated media";
  return "Attachment";
};

const availableAction = (
  visible: boolean,
  available: boolean,
): SyncControlAction =>
  simpleAction(
    visible,
    visible && available,
    available ? undefined : "unavailable",
  );

const simpleAction = (
  visible: boolean,
  enabled: boolean,
  disabledReason: "unavailable" | "unsupported" = "unsupported",
): SyncControlAction => ({
  visible,
  enabled,
  ...(visible && !enabled ? { disabledReason } : {}),
});

const pendingAction = (enabled: boolean): SyncControlAction => ({
  visible: true,
  enabled,
  ...(enabled ? {} : { disabledReason: "action_pending" }),
});

const portableTime = (value: string | number): number => {
  const timestamp = typeof value === "number" ? value : Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : 0;
};

export const SYNC_FILE_KINDS = SHARED_FILE_KINDS;
