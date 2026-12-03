import type {
  AmbientDirectoryAccessCopy,
  AmbientDirectoryCandidate,
  AmbientDirectorySeenRecord,
  AmbientDirectorySourceKind,
  AmbientDirectorySourceSnapshot,
} from "./ambient-directory-source";

const incompleteFilePattern = /\.(?:crdownload|download|part|partial|tmp)$/i;
const screenshotNamePattern = /^(?:screenshot|screen shot)\b/i;
const screenshotExtensionPattern = /\.(?:png|jpe?g|heic|webp)$/i;

export const validSeenRecord = (
  value: unknown,
): value is AmbientDirectorySeenRecord => {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.sourceKey === "string" &&
    record.sourceKey.length > 0 &&
    typeof record.syncId === "string" &&
    record.syncId.length > 0 &&
    typeof record.ingestedAt === "number" &&
    Number.isFinite(record.ingestedAt) &&
    record.ingestedAt >= 0
  );
};

/**
 * The content identity of a file that arrived from the mesh, so no watcher shares it back.
 *
 * Name and size, because that is all both sides can agree on: the file the Mac saves out of Off Grid
 * is a COPY - different inode, different SAF id, different mtime - so the per-source key cannot
 * recognise it. Without this, saving a received file into a watched folder set to Auto sends it back
 * with a fresh syncId, and the device that sent it gets its own file returned as something new.
 */
export function ambientDirectoryContentKey(input: {
  name: string;
  fileSize: number;
}): string {
  return JSON.stringify([input.name.trim().toLowerCase(), input.fileSize]);
}

export function ambientDirectorySourceKey(input: {
  kind: AmbientDirectorySourceKind;
  sourceId: string;
  fileSize: number;
  modifiedAt: number;
}): string {
  if (!input.sourceId || !Number.isFinite(input.fileSize)) {
    throw new Error("ambient directory candidate identity is invalid");
  }
  if (!Number.isFinite(input.modifiedAt) || input.modifiedAt < 0) {
    throw new Error("ambient directory candidate modification time is invalid");
  }
  return JSON.stringify([
    input.kind,
    input.sourceId,
    input.fileSize,
    input.modifiedAt,
  ]);
}

export function admitAmbientDirectoryCandidate(
  kind: AmbientDirectorySourceKind,
  candidate: Pick<
    AmbientDirectoryCandidate<unknown>,
    "name" | "sourceId" | "fileSize" | "modifiedAt" | "arrivalAt"
  >,
): boolean {
  const leaf = candidate.name.trim();
  if (
    !leaf ||
    !candidate.sourceId ||
    leaf.startsWith(".") ||
    incompleteFilePattern.test(leaf) ||
    !Number.isFinite(candidate.fileSize) ||
    candidate.fileSize <= 0 ||
    !Number.isFinite(candidate.modifiedAt) ||
    candidate.modifiedAt < 0 ||
    (candidate.arrivalAt !== undefined &&
      (!Number.isFinite(candidate.arrivalAt) || candidate.arrivalAt < 0))
  ) {
    return false;
  }
  return (
    kind !== "screenshot" ||
    (screenshotNamePattern.test(leaf) && screenshotExtensionPattern.test(leaf))
  );
}

const defaultSourceCopy = (
  kind: AmbientDirectorySourceKind,
): AmbientDirectorySourceSnapshot["copy"] =>
  kind === "download"
    ? {
        title: "Downloads folder",
        description:
          "Choose a Files folder. Off Grid AI scans new completed files while the app is open.",
      }
    : {
        title: "Screenshots folder",
        description:
          "Choose a screenshots folder. Off Grid AI scans new images while the app is open.",
      };

/** The default words, overridden by whatever the host's own access makes true. */
export const sourceCopy = (
  kind: AmbientDirectorySourceKind,
  access: AmbientDirectoryAccessCopy | undefined,
): AmbientDirectorySourceSnapshot["copy"] => ({
  ...defaultSourceCopy(kind),
  ...(access?.description ? { description: access.description } : {}),
  ...(access?.limitation ? { limitation: access.limitation } : {}),
});

export const sourceActions = (
  availability: {
    supported: boolean;
    configured: boolean;
    busy: boolean;
    upgradable: boolean;
  },
  access: AmbientDirectoryAccessCopy | undefined,
): AmbientDirectorySourceSnapshot["actions"] => {
  const { supported, configured, busy, upgradable } = availability;
  const offerUpgrade = upgradable && access?.upgrade !== undefined;
  return {
    configure: {
      visible: supported && !configured,
      enabled: supported && !configured && !busy,
      label: access?.configureLabel ?? "Choose folder",
    },
    rescan: {
      visible: configured,
      enabled: configured && !busy,
      label: "Scan now",
    },
    remove: {
      visible: configured,
      enabled: configured && !busy,
      label: "Stop watching",
    },
    ...(offerUpgrade && access?.upgrade
      ? {
          upgrade: {
            visible: supported,
            enabled: supported && !busy,
            label: access.upgrade.label,
          },
        }
      : {}),
  };
};
