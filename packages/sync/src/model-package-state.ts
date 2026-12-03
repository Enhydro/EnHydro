/**
 * What a model PACKAGE's state is, derived from its files. One definition, both apps.
 *
 * A model is not always one file. A vision model is a GGUF plus its projector, and the two travel
 * together or the thing that lands is not the model the user asked for. Every bug this module exists to
 * prevent came from a surface deciding "done" for itself, from information about ONE file:
 *
 *   - the macOS Activity list showed `Qwen3.5-0.8B-Q4_K_M.gguf COMPLETED` and `0 failed` for a transfer
 *     whose second file never left, because it reports per file and has no idea a package exists
 *   - the mobile sender marked its job `completed` when its send loop returned, overwriting a `failed`
 *     the receiver had already reported
 *   - the receiver registered the arrived primary as a working text model, so a half-delivered vision
 *     package became a model that loads and cannot see
 *
 * Three surfaces, three answers, none of them "this vision model did not fully arrive". So the rule
 * lives here and nowhere else: a package is delivered when EVERY file is, and failed the moment ANY
 * file is. Pure and total - no timers, no sockets, no storage - so both apps can hold the same opinion
 * and a test can pin it without standing up a mesh.
 */

/** What one file of a package is doing. The terminal states are `completed` and `failed`. */
export type ModelPackageFileState =
  | "queued"
  | "transferring"
  | "verifying"
  | "completed"
  | "failed";

export interface ModelPackageFileProgress {
  name: string;
  sizeBytes: number;
  state: ModelPackageFileState;
  bytesTransferred?: number;
  error?: string;
}

/** The package's state. Same vocabulary as a file's, so a surface renders one thing either way. */
export type ModelPackagePhase = ModelPackageFileState;

/**
 * The package's state, from its files.
 *
 * `failed` WINS. It outranks every other state, including a later completion of a different file,
 * because a package missing one file is not a package - and the alternative is what shipped: a loop
 * that finished its work reporting success over a failure the peer had already reported.
 *
 * An empty file list is `queued`, not `completed`. Nothing has arrived, and answering "completed" for
 * "nothing to do" is how a manifest that failed to build reads as a delivery.
 */
export function modelPackagePhase(
  files: readonly ModelPackageFileProgress[],
): ModelPackagePhase {
  if (files.length === 0) return "queued";
  if (files.some((file) => file.state === "failed")) return "failed";
  if (files.every((file) => file.state === "completed")) return "completed";
  if (files.some((file) => file.state === "verifying")) return "verifying";
  if (
    files.some(
      (file) => file.state === "transferring" || file.state === "completed",
    )
  ) {
    return "transferring";
  }
  return "queued";
}

/**
 * Bytes across the whole package, so progress is the package's and not the current file's.
 *
 * `total` is the manifest's sum and is known before a single byte moves - which is what lets a surface
 * say "1 of 2 files, 508 MB of 706 MB" instead of showing a file at 100% and calling the model sent.
 * A completed file counts its full size even if nothing reported its last chunk.
 */
export function modelPackageBytes(files: readonly ModelPackageFileProgress[]): {
  transferred: number;
  total: number;
} {
  let transferred = 0;
  let total = 0;
  for (const file of files) {
    total += file.sizeBytes;
    transferred +=
      file.state === "completed"
        ? file.sizeBytes
        : Math.min(file.bytesTransferred ?? 0, file.sizeBytes);
  }
  return { transferred, total };
}

/**
 * The first file that is not finished, which is where a resume has to start.
 *
 * Named rather than derived at each call site, because "where do we pick this up" is the question a
 * retry asks, and every surface asking it differently is how a retry restarts a 706 MB package to
 * re-send a file that already arrived.
 */
export function nextUnfinishedFile(
  files: readonly ModelPackageFileProgress[],
): ModelPackageFileProgress | undefined {
  return files.find((file) => file.state !== "completed");
}

/** Did every file arrive? The one question "is this model usable" should be asked through. */
export function modelPackageIsComplete(
  files: readonly ModelPackageFileProgress[],
): boolean {
  return modelPackagePhase(files) === "completed";
}
