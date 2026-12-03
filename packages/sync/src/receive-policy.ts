// The receive half of sharing - PURE, platform-agnostic.
//
// Sharing has two ends and they are separate decisions. The send side says what this device is
// willing to offer (sync preferences, ambient-share-policy). This side says what it is willing to
// take as optional ambient content. Required mesh records and direct sends always arrive because
// pairing is the trust boundary.
//
// It is deliberately the SAME catalogue as sharing, read the other way: the categories, labels and
// descriptions come from the one sharing catalogue, so a category added to sharing
// receives one explicit admission mode instead of being forgotten there. The only difference is
// direction. Two extra categories exist for things you can only ever receive as a direct send
// (a file or a model someone sends you deliberately - the sender's side of that is a one-off action,
// not a preference). Direct sends are always accepted from paired devices.
//
// There is no "ask" mode. Pairing is the consent for direct sends.

import {
  SYNC_RELEASE_WORKSPACE_CATEGORIES,
  SYNC_WRITING_WORKSPACE_CATEGORY,
  type SyncActivityVisibility,
} from "./control-center-data";
import { SYNC_AMBIENT_SOURCE_DEFINITIONS } from "./sync-sharing-catalog";
import { KNOWLEDGE_DOCUMENT_MIME } from "./transfer/knowledge";
import { isModelTransferMime } from "./transfer/model";
import { NOTE_FILE_MIME } from "./transfer/note-file";
import { WRITING_STYLE_GUIDE_MIME } from "./writing-sync";
import {
  SHARED_FILE_KINDS,
  SHARED_FILE_MIME,
  type SharedFileKind,
} from "./transfer/shared-file";

export interface ReceiveCategoryDefinition {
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
 * Direct files and models have no standing send-side preference and always arrive, so they are named only here. Every
 * ambient shared-file kind comes from `SYNC_AMBIENT_SOURCE_DEFINITIONS`; repeating one here would
 * create a second switch and a second policy id for the same transfer kind.
 *
 * `receiveCategoriesCoverEveryFileKind` keeps the combined catalogue total, so a new kind cannot be added
 * without one owner.
 */
const DIRECT_RECEIVE_CATEGORIES: readonly ReceiveCategoryDefinition[] = [
  {
    id: "files",
    label: "Shared files",
    description: "Files another device sends you directly",
    entityIds: [],
    recordKind: "file",
    activity: "transfer",
    receive: "always",
  },
  {
    id: "models",
    label: "Models",
    description: "Model files another device sends you directly",
    entityIds: [],
    activity: "transfer",
    receive: "always",
  },
];

/**
 * Everything a receiver can classify. The `receive` field says whether it is required mesh data or
 * an optional category that may appear in settings.
 *
 * Derived from the sharing catalogue rather than restated, so the two sides cannot drift apart.
 */
export const SYNC_RECEIVE_CATEGORIES: readonly ReceiveCategoryDefinition[] = [
  ...SYNC_RELEASE_WORKSPACE_CATEGORIES.map((category) => ({
    id: category.id,
    label: category.label,
    description: category.description,
    entityIds: [...category.entityIds],
    activity: category.activity as SyncActivityVisibility,
    receive: category.receive,
  })),
  ...SYNC_AMBIENT_SOURCE_DEFINITIONS.map((source) => ({
    id: source.kind as string,
    label: source.label,
    description: source.description,
    entityIds: [] as readonly string[],
    recordKind: source.kind as SharedFileKind,
    activity: source.activity as SyncActivityVisibility,
    receive: source.receive,
  })),
  ...DIRECT_RECEIVE_CATEGORIES,
];

const RECEIVE_CATEGORY_IDS: ReadonlySet<string> = new Set(
  SYNC_RECEIVE_CATEGORIES.filter(
    (category) => category.receive === "configurable",
  ).map((category) => category.id),
);

/** The only receive categories a host may render or persist as a refusal. */
export const SYNC_CONFIGURABLE_RECEIVE_CATEGORIES: readonly ReceiveCategoryDefinition[] =
  SYNC_RECEIVE_CATEGORIES.filter(
    (category) => category.receive === "configurable",
  );

const ENTITY_TO_CATEGORY: ReadonlyMap<string, string> = new Map(
  SYNC_RECEIVE_CATEGORIES.flatMap((category) =>
    category.entityIds.map((entity) => [entity, category.id] as const),
  ),
);

const KIND_TO_CATEGORY: ReadonlyMap<string, string> = new Map(
  SYNC_RECEIVE_CATEGORIES.filter((category) => category.recordKind).map(
    (category) => [category.recordKind as string, category.id] as const,
  ),
);

const CATEGORY_ACTIVITY: ReadonlyMap<string, SyncActivityVisibility> = new Map(
  SYNC_RECEIVE_CATEGORIES.map(
    (category) => [category.id, category.activity] as const,
  ),
);

const CATEGORY_RECEIVE_MODE: ReadonlyMap<
  string,
  ReceiveCategoryDefinition["receive"]
> = new Map(
  SYNC_RECEIVE_CATEGORIES.map(
    (category) => [category.id, category.receive] as const,
  ),
);

/**
 * Whether Activity lists this category moving.
 *
 * Asked of the definition rather than matched against a list written in the projection, so adding a
 * kind cannot silently default into the file list. An id nothing defines is not shown: the queue
 * carries plenty the user never needs to watch, and inventing a row for something unrecognised is
 * how "where are my files" fills up with plumbing.
 */
export function categoryShowsInActivity(
  categoryId: string | undefined,
): boolean {
  return categoryId ? CATEGORY_ACTIVITY.get(categoryId) === "transfer" : false;
}

/** Whether a shared-file kind belongs on Activity and in file-completion notifications. */
export function sharedFileKindShowsInActivity(kind: SharedFileKind): boolean {
  return categoryShowsInActivity(receiveCategoryForSharedFileKind(kind));
}

/** Rules for one paired device. Absent means "whatever the global rules say". */
export interface DeviceReceiveRule {
  /** Take no optional content from this device. Required mesh records still arrive. */
  optionalEnabled?: boolean;
  /** Categories refused from this device specifically. */
  disabledCategories?: string[];
}

export interface ReceivePolicy {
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
export const DEFAULT_RECEIVE_POLICY: ReceivePolicy = {
  optionalEnabled: true,
  disabledCategories: [],
  devices: {},
};

/** The category an incoming op-log entity belongs to, or undefined when nothing governs it. */
export function receiveCategoryForEntity(entity: string): string | undefined {
  return ENTITY_TO_CATEGORY.get(entity);
}

/** The category an incoming file belongs to, from the kind its sender declared. */
export function receiveCategoryForSharedFileKind(
  kind: SharedFileKind | string | undefined,
): string | undefined {
  return kind ? KIND_TO_CATEGORY.get(kind) : undefined;
}

/**
 * Does every declarable file kind have a category to be ruled by?
 *
 * Exported so a test can hold the line. The two callers used to paper over a gap with `?? "files"`, which
 * turned "this kind has no owner" into "this kind is a direct send" - silently, and wrongly. A total map
 * needs no fallback, and this is what keeps it total when someone adds the sixth kind.
 */
export function receiveCategoriesCoverEveryFileKind(): readonly SharedFileKind[] {
  return SHARED_FILE_KINDS.filter((kind) => !KIND_TO_CATEGORY.has(kind));
}

/**
 * Whether this device will take `categoryId` from `deviceId` right now.
 *
 * Required mesh records are admitted first. Optional-content precedence is then: global master,
 * device master, device category, and global category. A device rule can only be more restrictive in
 * practice because a globally disabled optional category stays off for every device.
 */
export function acceptsIncoming(
  policy: ReceivePolicy,
  deviceId: string,
  categoryId: string | undefined,
): boolean {
  // Required mesh records and unknown future records cannot be refused. This is the admission source
  // of truth; the settings projection below uses the same category mode and therefore cannot expose a
  // switch that enforcement ignores.
  if (!categoryId || CATEGORY_RECEIVE_MODE.get(categoryId) !== "configurable") {
    return true;
  }
  if (!policy.optionalEnabled) return false;
  const device = policy.devices[deviceId];
  if (device?.optionalEnabled === false) return false;
  if (device?.disabledCategories?.includes(categoryId)) return false;
  return !policy.disabledCategories.includes(categoryId);
}

/**
 * Which category an incoming transfer falls under, from what the sender declared.
 *
 * Classification lives here rather than in each host's sink factory: every platform receives the same
 * four kinds of transfer over the same protocol, and a host that classified a model as an ordinary
 * file would silently ignore the rule the user set.
 */
export function receiveCategoryForTransfer(
  mimeType: string | undefined,
  metadata?: unknown,
): string {
  if (isModelTransferMime(mimeType)) return "models";
  if (mimeType === KNOWLEDGE_DOCUMENT_MIME) return "projects";
  // Notes and style guides move bytes, but they are workspace data with their own switch, not a
  // direct send: Notes off stops note files, and "files" (always on) must not carry them past it.
  if (mimeType === NOTE_FILE_MIME) return "notes";
  if (mimeType === WRITING_STYLE_GUIDE_MIME) return SYNC_WRITING_WORKSPACE_CATEGORY.id;
  if (mimeType === SHARED_FILE_MIME) {
    const kind =
      metadata && typeof metadata === "object"
        ? (metadata as { kind?: unknown }).kind
        : undefined;
    // No fallback: every kind has a category, and inventing one here is what hid the missing owners.
    // An unrecognisable kind is a direct send, which is the only thing left that it can be.
    return (
      receiveCategoryForSharedFileKind(
        typeof kind === "string" ? kind : undefined,
      ) ?? "files"
    );
  }
  // A plain send. The user asked for it on one device and is receiving it on another.
  return "files";
}

export interface SyncReceivingRow {
  id: string;
  label: string;
  description: string;
  /** Whether this category would be accepted in the scope being shown. */
  enabled: boolean;
}

export interface SyncReceivingProjection {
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
export function projectSyncReceiving(
  policy: ReceivePolicy,
  deviceId?: string,
): SyncReceivingProjection {
  const optionalEnabled = deviceId
    ? policy.optionalEnabled &&
      policy.devices[deviceId]?.optionalEnabled !== false
    : policy.optionalEnabled;
  const categories = SYNC_CONFIGURABLE_RECEIVE_CATEGORIES.map((category) => ({
    id: category.id,
    label: category.label,
    description: category.description,
    enabled: acceptsIncoming(policy, deviceId ?? "", category.id),
  }));
  const onCount = categories.filter((category) => category.enabled).length;
  return {
    optionalEnabled,
    ...(deviceId ? { deviceId } : {}),
    categories,
    summary:
      optionalEnabled && onCount > 0 && onCount < categories.length
        ? `${onCount} of ${categories.length} kinds`
        : "",
  };
}

export interface InboundOpsAdmission {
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
export function admitInboundOps(
  policy: ReceivePolicy,
  deviceId: string,
  message: unknown,
): InboundOpsAdmission {
  if (
    !message ||
    typeof message !== "object" ||
    (message as { t?: unknown }).t !== "ops"
  ) {
    return { message, refused: 0, total: 0 };
  }
  const ops = (message as { ops?: unknown }).ops;
  if (!Array.isArray(ops)) return { message, refused: 0, total: 0 };
  const admitted = ops.filter((op) => {
    const entity = (op as { entity?: unknown } | null)?.entity;
    // An op whose entity is unreadable is left to the op-log's own validation to reject; the receive
    // policy only rules on records it can classify.
    if (typeof entity !== "string") return true;
    return acceptsIncoming(policy, deviceId, receiveCategoryForEntity(entity));
  });
  return {
    message:
      admitted.length === ops.length
        ? message
        : admitted.length > 0
          ? { ...(message as object), ops: admitted }
          : null,
    refused: ops.length - admitted.length,
    total: ops.length,
  };
}

export function withOptionalReceivingEnabled(
  policy: ReceivePolicy,
  enabled: boolean,
): ReceivePolicy {
  return { ...normalizeReceivePolicy(policy), optionalEnabled: enabled };
}

export function withReceiveCategory(
  policy: ReceivePolicy,
  categoryId: string,
  on: boolean,
): ReceivePolicy {
  policy = normalizeReceivePolicy(policy);
  if (!RECEIVE_CATEGORY_IDS.has(categoryId)) return policy;
  const disabled = new Set(policy.disabledCategories);
  if (on) disabled.delete(categoryId);
  else disabled.add(categoryId);
  return { ...policy, disabledCategories: [...disabled] };
}

export function withDeviceOptionalReceiving(
  policy: ReceivePolicy,
  deviceId: string,
  enabled: boolean,
): ReceivePolicy {
  policy = normalizeReceivePolicy(policy);
  return {
    ...policy,
    devices: {
      ...policy.devices,
      [deviceId]: { ...policy.devices[deviceId], optionalEnabled: enabled },
    },
  };
}

export function withDeviceReceiveCategory(
  policy: ReceivePolicy,
  deviceId: string,
  categoryId: string,
  on: boolean,
): ReceivePolicy {
  policy = normalizeReceivePolicy(policy);
  if (!RECEIVE_CATEGORY_IDS.has(categoryId)) return policy;
  const rule = policy.devices[deviceId] ?? {};
  const disabled = new Set(rule.disabledCategories ?? []);
  if (on) disabled.delete(categoryId);
  else disabled.add(categoryId);
  return {
    ...policy,
    devices: {
      ...policy.devices,
      [deviceId]: { ...rule, disabledCategories: [...disabled] },
    },
  };
}

/** Drop a device's rules when it leaves the mesh, so a re-pair does not inherit an old refusal. */
export function forgetDeviceReceiveRule(
  policy: ReceivePolicy,
  deviceId: string,
): ReceivePolicy {
  if (!(deviceId in policy.devices)) return policy;
  const devices = { ...policy.devices };
  delete devices[deviceId];
  return { ...policy, devices };
}

function normalizeCategoryIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  // Unknown ids are dropped: a stale or hand-edited id would otherwise look like a rule that is
  // silently governing nothing.
  return [
    ...new Set(
      value.filter(
        (id): id is string =>
          typeof id === "string" && RECEIVE_CATEGORY_IDS.has(id),
      ),
    ),
  ];
}

/** Normalise anything read from disk or IPC. Never trust stored or renderer-supplied shape. */
export function normalizeReceivePolicy(raw: unknown): ReceivePolicy {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_RECEIVE_POLICY };
  }
  const candidate = raw as Record<string, unknown>;
  const devices: Record<string, DeviceReceiveRule> = {};
  const rawDevices = candidate.devices;
  if (
    rawDevices &&
    typeof rawDevices === "object" &&
    !Array.isArray(rawDevices)
  ) {
    for (const [deviceId, value] of Object.entries(
      rawDevices as Record<string, unknown>,
    )) {
      if (
        deviceId.length === 0 ||
        deviceId.length > 256 ||
        !value ||
        typeof value !== "object" ||
        Array.isArray(value)
      ) {
        continue;
      }
      const rule = value as Record<string, unknown>;
      const disabledCategories = normalizeCategoryIds(rule.disabledCategories);
      const normalized: DeviceReceiveRule = {};
      // `enabled` is the v1 field. It governed everything; after this migration it governs optional
      // content only because required mesh records can no longer be disabled.
      if (typeof rule.optionalEnabled === "boolean") {
        normalized.optionalEnabled = rule.optionalEnabled;
      } else if (rule.enabled === false) {
        normalized.optionalEnabled = false;
      }
      if (disabledCategories.length > 0) {
        normalized.disabledCategories = disabledCategories;
      }
      if (
        normalized.optionalEnabled !== undefined ||
        normalized.disabledCategories
      ) {
        devices[deviceId] = normalized;
      }
    }
  }
  return {
    optionalEnabled:
      typeof candidate.optionalEnabled === "boolean"
        ? candidate.optionalEnabled
        : candidate.enabled !== false,
    disabledCategories: normalizeCategoryIds(candidate.disabledCategories),
    devices,
  };
}
