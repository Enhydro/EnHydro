// Type contract, checked by `tsc --noEmit` (never imported, never shipped): what a host may pass
// as `workspaceEnabled`.
import type { SyncSharingProjectionInput } from "../control-center-data";

type WorkspaceEnabled = SyncSharingProjectionInput["workspaceEnabled"];

// Release rows, the Writing row among them, are accepted.
export const mapped: WorkspaceEnabled = { notes: true, "model-settings": false, writing: true };

// Anything else is not a category.
// @ts-expect-error "spelling" is not a Devices row
export const unknown: WorkspaceEnabled = { spelling: true };
