import type { SyncControlAction } from "./control-center";
import { sharedFileKindShowsInActivity } from "./receive-policy";
import type { SharedFileKind } from "./transfer/shared-file";

const SYNC_NOTIFICATION_NAMESPACE = "offgrid.sync";

export interface SyncFileNotificationTarget {
  namespace: typeof SYNC_NOTIFICATION_NAMESPACE;
  kind: "file";
  syncId: string;
}

export interface SyncFileCompletionNotificationFact {
  syncId: string;
  direction: "send" | "receive";
  deviceId: string;
  deviceName: string;
  name: string;
  kind: SharedFileKind;
  completedAt: number;
  available: boolean;
}

export interface SyncFileCompletionNotificationItem extends SyncFileCompletionNotificationFact {
  id: string;
  target: SyncFileNotificationTarget;
  title: "File sent" | "File received";
  message: string;
  read: boolean;
  actions: {
    open: SyncControlAction & { label: "Open" };
    view: SyncControlAction & { label: "View in Files" };
  };
}

export interface SyncFileNotificationsProjection {
  unreadCount: number;
  items: SyncFileCompletionNotificationItem[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const nonEmpty = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= 1024;

export function createSyncFileNotificationTarget(
  syncId: string,
): SyncFileNotificationTarget {
  if (!nonEmpty(syncId))
    throw new RangeError("sync file notification requires a sync id");
  return {
    namespace: SYNC_NOTIFICATION_NAMESPACE,
    kind: "file",
    syncId,
  };
}

export function parseSyncFileNotificationTarget(
  value: unknown,
): SyncFileNotificationTarget | null {
  if (
    !isRecord(value) ||
    value.namespace !== SYNC_NOTIFICATION_NAMESPACE ||
    value.kind !== "file" ||
    !nonEmpty(value.syncId)
  ) {
    return null;
  }
  return createSyncFileNotificationTarget(value.syncId);
}

export const syncFileCompletionNotificationId = (
  fact: Pick<
    SyncFileCompletionNotificationFact,
    "syncId" | "direction" | "deviceId"
  >,
): string => JSON.stringify([fact.syncId, fact.direction, fact.deviceId]);

export function projectSyncFileNotifications(input: {
  completions: readonly SyncFileCompletionNotificationFact[];
  readIds?: readonly string[];
  dismissedIds?: readonly string[];
}): SyncFileNotificationsProjection {
  const readIds = new Set(input.readIds ?? []);
  const dismissedIds = new Set(input.dismissedIds ?? []);
  const admitted = new Map<string, SyncFileCompletionNotificationFact>();
  for (const fact of input.completions) {
    if (!validCompletion(fact)) continue;
    const id = syncFileCompletionNotificationId(fact);
    if (!dismissedIds.has(id) && !admitted.has(id)) admitted.set(id, fact);
  }
  const items = [...admitted.entries()]
    .map(([id, fact]): SyncFileCompletionNotificationItem => {
      const received = fact.direction === "receive";
      return {
        ...fact,
        id,
        target: createSyncFileNotificationTarget(fact.syncId),
        title: received ? "File received" : "File sent",
        message: received
          ? `${fact.name} was received from ${fact.deviceName}.`
          : `${fact.name} was sent to ${fact.deviceName}.`,
        read: readIds.has(id),
        actions: {
          open: labelledAction("Open", received, received && fact.available),
          view: labelledAction("View in Files", true, true),
        },
      };
    })
    .sort(
      (a, b) =>
        b.completedAt - a.completedAt ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id),
    );
  return {
    unreadCount: items.filter(({ read }) => !read).length,
    items,
  };
}

const validCompletion = (fact: SyncFileCompletionNotificationFact): boolean =>
  sharedFileKindShowsInActivity(fact.kind) &&
  nonEmpty(fact.syncId) &&
  (fact.direction === "send" || fact.direction === "receive") &&
  nonEmpty(fact.deviceId) &&
  nonEmpty(fact.deviceName) &&
  nonEmpty(fact.name) &&
  Number.isSafeInteger(fact.completedAt) &&
  fact.completedAt >= 0 &&
  typeof fact.available === "boolean";

const labelledAction = <Label extends "Open" | "View in Files">(
  label: Label,
  visible: boolean,
  enabled: boolean,
): SyncControlAction & { label: Label } => ({
  label,
  visible,
  enabled,
  ...(visible && !enabled ? { disabledReason: "unavailable" as const } : {}),
});
