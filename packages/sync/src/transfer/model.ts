import {
  isSupportedVideoWeight,
  isVideoWeightAvailableOn,
  videoPackError,
} from "@offgrid/models";
import type { DevicePlatform, FileRequestMessage } from "../types";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex } from "@noble/hashes/utils";

export const MODEL_TRANSFER_MIME = "application/vnd.offgrid.model";
const LEGACY_MODEL_TRANSFER_MIME = "application/vnd.offgrid.model+gguf";
export const isModelTransferMime = (mimeType: string | undefined): boolean =>
  mimeType === MODEL_TRANSFER_MIME || mimeType === LEGACY_MODEL_TRANSFER_MIME;
const MAX_MODEL_FILES = 8;

export interface TransferredModelFile {
  name: string;
  sizeBytes: number;
  role?: "primary" | "projector" | "aux";
}

export interface TransferredModelManifest {
  /** Human/catalog family identity. It does not identify a quantized artifact. */
  id: string;
  name: string;
  kind: string;
  source: "catalog" | "downloaded" | "local";
  files: [TransferredModelFile, ...TransferredModelFile[]];
  /**
   * The runtime this package needs. Absent from older senders, which only ever sent GGUF and
   * Whisper, so an absent engine is read as one of those by the file rules below.
   */
  engine?: string;
  /** The device the package came from. Only meaningful for a runtime that is not portable. */
  platform?: DevicePlatform;
  /**
   * Where the SENDER got these files, when it knows.
   *
   * A model's own `id` is a display key, not a remote address. A receiving device that needed to
   * re-fetch part of a package - a vision model's projector, say - had nothing to go on but that
   * id, and rebuilding a repo path out of it produces a repository the host has never heard of.
   * Hugging Face answers an unknown repo with 401, so the receiver showed an auth error for a file
   * whose real source was simply never sent to it.
   *
   * Provenance travels with the package because only the sender still has it. Absent from older
   * senders, and legitimately absent for a model that was imported locally and has no upstream at
   * all, so a receiver must treat it as a bonus rather than a guarantee.
   */
  origin?: TransferredModelOrigin;
  /** Exact deterministic identity of this runnable package variant. */
  packageIdentity?: string;
}

/** A Hugging Face location, pinned to the revision the bytes actually came from. */
export interface TransferredModelOrigin {
  repoId: string;
  revision: string;
  path: string;
}

/**
 * Runtimes that load the SAME FILE on every Off Grid AI device: llama.cpp GGUF and whisper.cpp.
 *
 * The test is not "do both devices have this feature" - it is "does one device's file load on the
 * other". Kokoro failed that and was listed here anyway: the Mac speaks through an ONNX runtime and
 * ships `kokoro-82m-v1.0.onnx`, while a phone speaks through ExecuTorch and gets its Kokoro from
 * react-native-executorch, which cannot load ONNX at all. So an 88 MB file was offered, sent in full,
 * and refused at the last step by the receiver - the worst possible order for finding out.
 *
 * Everything else is tied to the machine it was built for - an image model is a different runtime on a
 * Mac than on a phone, Parakeet exists only on the Mac, LiteRT only on Android - so those move between
 * two devices of the same platform and nowhere else.
 */
export const PORTABLE_MODEL_ENGINES = ["llama", "whisper", "sd-wan21"] as const;

/**
 * Kinds whose runtime differs per platform even when both platforms have the feature.
 *
 * Image models are a different runtime on each platform; voice is the same story - Kokoro on a Mac and
 * Kokoro on a phone are different artifacts for different engines.
 */
const PLATFORM_LOCKED_MODEL_KINDS = ["image", "voice"] as const;

const PLATFORM_LABEL: Record<DevicePlatform, string> = {
  macos: "Mac",
  windows: "Windows PC",
  linux: "Linux machine",
  android: "Android device",
  ios: "iPhone or iPad",
};

/** A Whisper package names itself: the id is the model, and the file is named after it. */
function isWhisperPackage(manifest: TransferredModelManifest): boolean {
  return manifest.id.startsWith("ggerganov/whisper.cpp/");
}

/**
 * Can every device run this, or only the kind of device it came from?
 *
 * An engine the manifest states is answered directly. An engine it does NOT state used to be treated
 * as portable, which is the wrong way round: not knowing what runs a model is a reason for caution,
 * not permission. A Parakeet transcription package was admitted onto a phone on that assumption,
 * registered as if it were Whisper, and stopped only by a file-size guard - a large one would have
 * installed and then failed to load, with nothing saying why.
 *
 * So an unstated engine falls back to what the KIND can promise, and a kind promises portability only
 * where every platform runs the same thing: llama for text and vision, kokoro for voice, and Whisper
 * for transcription - which a transcription package has to actually BE.
 */
function portableEngine(manifest: TransferredModelManifest): boolean {
  if (manifest.kind === "video")
    return (
      manifest.engine === "sd-wan21" && videoPackError(manifest.files) === null
    );
  if (PLATFORM_LOCKED_MODEL_KINDS.includes(manifest.kind as "image")) {
    return false;
  }
  if (manifest.engine !== undefined) {
    return PORTABLE_MODEL_ENGINES.includes(manifest.engine as "llama");
  }
  if (manifest.kind === "transcription") return isWhisperPackage(manifest);
  return (
    manifest.kind === "text" ||
    manifest.kind === "vision" ||
    manifest.kind === "computer_use"
  );
}

/**
 * Can this package run on the device receiving it?
 *
 * Asked of the sender before listing a model and of the receiver before admitting one, so a package
 * that would be unusable never leaves and cannot be forced in by calling send directly.
 */
export function platformTransferBlocker(
  manifest: TransferredModelManifest,
  receiverPlatform?: DevicePlatform,
): string | null {
  if (manifest.engine === "sd-wan21" && receiverPlatform) {
    const weight = manifest.files.find((file) => file.role === "primary")?.name ?? "";
    if (!isVideoWeightAvailableOn(weight, receiverPlatform))
      return `this video model does not run on ${PLATFORM_LABEL[receiverPlatform]}`;
  }
  if (portableEngine(manifest)) return null;
  if (manifest.kind === "image" && manifest.engine === "mobile-sd-gguf") {
    return (manifest.platform === "ios" || manifest.platform === "android") &&
      (receiverPlatform === "ios" || receiverPlatform === "android")
      ? null : "this image pack requires the mobile Stable Diffusion runtime";
  }
  const origin = manifest.platform;
  if (!origin || !receiverPlatform) {
    return "this model only transfers between two devices of the same kind, and one of them did not say which it is";
  }
  if (manifest.engine === "desktop-sd-gguf") {
    const desktop = (platform: DevicePlatform): boolean =>
      platform === "macos" || platform === "windows";
    if (desktop(origin) && desktop(receiverPlatform)) return null;
  }
  if (origin !== receiverPlatform) {
    return `this model runs only on ${PLATFORM_LABEL[origin]}, so it cannot be sent to ${PLATFORM_LABEL[receiverPlatform]}`;
  }
  return null;
}

interface ModelTransferMetadataBase {
  type: "offgrid-model";
  manifest: TransferredModelManifest;
}

export interface LegacyModelTransferMetadata extends ModelTransferMetadataBase {
  version: 1;
}

export interface ModelPackageTransferMetadata extends ModelTransferMetadataBase {
  version: 2;
  /** Sender-generated identity shared by every file request in this package attempt. */
  packageId: string;
  /** The member of manifest.files carried by this file_request. */
  fileIndex: number;
}

export type ModelTransferMetadata =
  | LegacyModelTransferMetadata
  | ModelPackageTransferMetadata;

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function isSafeModelFileName(fileName: unknown): fileName is string {
  return (
    typeof fileName === "string" &&
    fileName.length > 0 &&
    fileName.length <= 255 &&
    fileName === fileName.split(/[\\/]/).at(-1) &&
    fileName !== "." &&
    fileName !== ".."
  );
}

export function modelTransferManifestFileError(
  value: unknown,
  requireRoles = false,
): string | null {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > MAX_MODEL_FILES
  )
    return "model manifest contains an invalid file";
  const names = new Set<string>();
  for (const entry of value) {
    const file = asRecord(entry);
    if (
      !file ||
      !isSafeModelFileName(file.name) ||
      names.has(file.name) ||
      typeof file.sizeBytes !== "number" ||
      !Number.isSafeInteger(file.sizeBytes) ||
      file.sizeBytes <= 0 ||
      (requireRoles &&
        !["primary", "projector", "aux"].includes(String(file.role))) ||
      (!requireRoles &&
        file.role !== undefined &&
        !["primary", "projector", "aux"].includes(String(file.role)))
    ) {
      return "model manifest contains an invalid file";
    }
    names.add(file.name);
  }
  return null;
}

function validManifestFiles(
  value: unknown,
  requireRoles: boolean,
): value is TransferredModelManifest["files"] {
  return modelTransferManifestFileError(value, requireRoles) === null;
}

function validTransferredModelOrigin(value: unknown): boolean {
  if (value === undefined) return true;
  const origin = asRecord(value);
  return Boolean(
    origin &&
    Object.keys(origin).every((key) =>
      ["repoId", "revision", "path"].includes(key),
    ) &&
    typeof origin.repoId === "string" &&
    origin.repoId.length > 0 &&
    origin.repoId.length <= 512 &&
    typeof origin.revision === "string" &&
    origin.revision.length > 0 &&
    origin.revision.length <= 256 &&
    typeof origin.path === "string" &&
    origin.path.length > 0 &&
    origin.path.length <= 1024,
  );
}

function hasValidManifestShape(
  manifest: Record<string, unknown> | null,
  requireRoles: boolean,
): boolean {
  return Boolean(
    manifest &&
    typeof manifest.id === "string" &&
    manifest.id &&
    typeof manifest.name === "string" &&
    manifest.name &&
    typeof manifest.kind === "string" &&
    manifest.kind &&
    ["catalog", "downloaded", "local"].includes(String(manifest.source)) &&
    validManifestFiles(manifest.files, requireRoles) &&
    validTransferredModelOrigin(manifest.origin) &&
    (manifest.packageIdentity === undefined ||
      (typeof manifest.packageIdentity === "string" &&
        /^model-package-v1:[0-9a-f]{64}$/.test(manifest.packageIdentity))),
  );
}

function isMmproj(fileName: string): boolean {
  return /(?:^|[-_.])(mmproj|projector)(?:[-_.]|$)/i.test(fileName);
}

function extractProjectorPrecision(fileName: string): string | undefined {
  if (fileName.slice(-5).toLowerCase() !== ".gguf") return undefined;
  const stem = fileName.slice(0, -5);
  let j = stem.length - 1;
  while (j >= 0 && /[a-z0-9_]/i.test(stem[j])) {
    j--;
  }
  const run = stem.slice(j + 1);
  if (!run) return undefined;
  if (
    j >= 0 &&
    (stem[j] === "-" || stem[j] === ".") &&
    /^(?:iq\d[a-z0-9_]*|q\d[a-z0-9_]*|bf16|fp16|f16|f32)$/i.test(run)
  ) {
    return run;
  }
  const parts = run.split("_");
  for (let i = 1; i < parts.length; i++) {
    if (/^(?:iq|q)\d/i.test(parts[i])) {
      return parts.slice(i).join("_");
    }
    if (
      i === parts.length - 1 &&
      /^(?:bf16|fp16|f16|f32)$/i.test(parts[i])
    ) {
      return parts[i];
    }
  }
  return undefined;
}

/**
 * The projector signature survives the receiver's model-scoped rename.
 * Mobile changes `mmproj-F16.gguf` to `<model>-mmproj-F16.gguf` to prevent collisions. The
 * precision and byte length still identify the same companion; the local prefix does not create
 * a different package.
 */
function projectorVariant(file: TransferredModelFile | undefined): unknown {
  if (!file) return null;
  const precision = extractProjectorPrecision(file.name);
  return {
    role: "projector",
    precision: precision?.toLowerCase() ?? null,
    sizeBytes: file.sizeBytes,
  };
}

/**
 * Exact package identity. A catalog/repository id is only a model family: its Q4_0 and Q4_K_M
 * artifacts are different installed variants. The primary artifact makes that distinction, while
 * the normalized projector signature keeps a model-scoped local rename explicitly compatible.
 */
export function modelPackageIdentity(
  manifest: TransferredModelManifest,
): string {
  const projector = manifest.files.find(
    (file) => file.role === "projector" || isMmproj(file.name),
  );
  const artifacts = manifest.files
    .filter((file) => file !== projector)
    .map((file) => ({
      role: file.role ?? "primary",
      name: file.name,
      sizeBytes: file.sizeBytes,
    }))
    .sort((a, b) =>
      `${a.role}\0${a.name}`.localeCompare(`${b.role}\0${b.name}`),
    );
  const canonical = JSON.stringify({
    version: 1,
    familyId: manifest.id,
    engine: manifest.engine ?? null,
    kind: manifest.kind,
    artifacts,
    projector: projectorVariant(projector),
  });
  return `model-package-v1:${bytesToHex(sha256(new TextEncoder().encode(canonical)))}`;
}

/**
 * One compatibility policy shared by senders and receivers. Callers use it for both listing and
 * admission, so an unsupported runtime package cannot bypass the UI by invoking send directly.
 *
 * Two questions, in order: are the files the shape this kind of model needs, and can the receiving
 * device run this runtime at all. The second one is why `receiverPlatform` is worth passing - an
 * image model is portable weights with a per-platform runtime, and a Mac-only transcription model
 * would otherwise land on a phone that can never load it.
 */
export function modelTransferBlocker(input: {
  manifest: TransferredModelManifest;
  receiverPlatform?: DevicePlatform;
}): string | null {
  return (
    modelFileShapeBlocker(input.manifest) ??
    platformTransferBlocker(input.manifest, input.receiverPlatform)
  );
}

/** @deprecated Pass the receiving platform: use `modelTransferBlocker`. */
export function ogamModelTransferBlocker(
  manifest: TransferredModelManifest,
): string | null {
  return modelTransferBlocker({ manifest });
}

function ggufPackageBlocker(manifest: TransferredModelManifest): string | null {
  const files = manifest.files;
  const primary = files.filter(
    (file) =>
      file.role !== "projector" &&
      /\.gguf$/i.test(file.name) &&
      !isMmproj(file.name),
  );
  const projectors = files.filter(
    (file) =>
      file.role !== "primary" &&
      /\.gguf$/i.test(file.name) &&
      isMmproj(file.name),
  );
  const complete = primary.length + projectors.length === files.length;
  const projectorRule =
    manifest.kind === "vision" || manifest.kind === "computer_use"
      ? projectors.length === 1
      : projectors.length === 0;
  if (primary.length === 1 && complete && projectorRule) return null;
  return "text, vision, and Computer Use transfers require one GGUF model and the required mmproj GGUF";
}

/**
 * Whisper packages name their one file after the model id (`ggml-<id>.bin`), which is both the
 * install rule on the far side and the reason a Whisper transfer cannot be pointed anywhere else.
 */
function whisperPackageBlocker(
  manifest: TransferredModelManifest,
): string | null {
  const whisperPrefix = "ggerganov/whisper.cpp/";
  const whisperId = manifest.id.startsWith(whisperPrefix)
    ? manifest.id.slice(whisperPrefix.length)
    : "";
  if (!whisperId) return "not a Whisper package";
  const file = manifest.files[0];
  if (
    !whisperId.includes("/") &&
    !whisperId.includes("\\") &&
    manifest.files.length === 1 &&
    file.role !== "projector" &&
    file.name.toLowerCase() === `ggml-${whisperId}.bin`.toLowerCase()
  ) {
    return null;
  }
  return "a Whisper transfer is one ggml bin named after the model";
}

function modelFileShapeBlocker(
  manifest: TransferredModelManifest,
): string | null {
  if (manifest.kind === "video")
    return manifest.engine !== "sd-wan21"
      ? "Unsupported video engine."
      : videoPackError(manifest.files);
  if (
    manifest.kind === "text" ||
    manifest.kind === "vision" ||
    manifest.kind === "computer_use"
  ) {
    return ggufPackageBlocker(manifest);
  }
  // Whisper is the one transcription runtime every platform has, and it has a strict file rule.
  // Anything else transcription-shaped (Parakeet on the Mac) is judged by platform alone.
  if (manifest.kind === "transcription" && isWhisperPackage(manifest)) {
    return whisperPackageBlocker(manifest);
  }
  // Image, voice and the rest: the files are whatever that runtime needs, already name-checked when
  // the manifest was parsed, so there is no shape to enforce. Whether the receiver can RUN them is
  // the platform question, asked next.
  if (TRANSFERABLE_MODEL_KINDS.includes(manifest.kind as "image")) return null;
  return `a ${manifest.kind || "unknown"} model cannot be sent between devices`;
}

/** Kinds a device knows how to install. A kind outside this list is not something we can deliver. */
const TRANSFERABLE_MODEL_KINDS = [
  "text",
  "vision",
  "computer_use",
  "image",
  "video",
  "voice",
  "transcription",
] as const;

export function parseModelTransferMetadata(
  request: FileRequestMessage,
): ModelTransferMetadata {
  const metadata = asRecord(request.payload.metadata);
  const manifest = asRecord(metadata?.manifest);
  const files = manifest?.files;
  const legacy = metadata?.version === 1;
  if (
    metadata?.type !== "offgrid-model" ||
    !hasValidManifestShape(manifest, !legacy) ||
    !Array.isArray(files)
  ) {
    throw new Error("invalid model transfer manifest");
  }

  const fileIndex = legacy ? 0 : metadata.fileIndex;
  const file =
    typeof fileIndex === "number" ? asRecord(files[fileIndex]) : null;
  if (
    !Number.isSafeInteger(fileIndex) ||
    Number(fileIndex) < 0 ||
    Number(fileIndex) >= files.length ||
    (legacy
      ? request.payload.mimeType !== LEGACY_MODEL_TRANSFER_MIME ||
        files.length !== 1 ||
        !/\.gguf$/i.test(request.payload.fileName)
      : metadata.version !== 2 ||
        typeof metadata.packageId !== "string" ||
        !/^[A-Za-z0-9._-]{1,128}$/.test(metadata.packageId) ||
        request.payload.mimeType !== MODEL_TRANSFER_MIME) ||
    !isSafeModelFileName(request.payload.fileName) ||
    file?.name !== request.payload.fileName ||
    file.sizeBytes !== request.payload.fileSize
  ) {
    throw new Error("invalid model transfer manifest");
  }
  const typedManifest = manifest as unknown as TransferredModelManifest;
  if (
    typedManifest.packageIdentity !== undefined &&
    typedManifest.packageIdentity !== modelPackageIdentity(typedManifest)
  ) {
    throw new Error("invalid model transfer manifest");
  }
  return request.payload.metadata as ModelTransferMetadata;
}

/** The runtime every host uses for local video packs. */
export const VIDEO_MODEL_ENGINE = "sd-wan21";

/**
 * The transfer manifest for a local video pack. Roles come from the file names, so the
 * sender's storage layout never changes the package identity a receiver verifies.
 */
export function videoModelManifest(input: {
  id: string;
  name: string;
  source: TransferredModelManifest["source"];
  files: readonly { name: string; sizeBytes: number }[];
  platform?: DevicePlatform;
}): TransferredModelManifest {
  if (!input.files.length) throw new Error("A video pack has no files.");
  const files = input.files.map((file) => ({
    name: file.name,
    sizeBytes: file.sizeBytes,
    role: isSupportedVideoWeight(file.name) ? ("primary" as const) : ("aux" as const),
  })) as unknown as TransferredModelManifest["files"];
  const manifest: TransferredModelManifest = {
    id: input.id,
    name: input.name,
    kind: "video",
    source: input.source,
    files,
    engine: VIDEO_MODEL_ENGINE,
    ...(input.platform ? { platform: input.platform } : {}),
  };
  return { ...manifest, packageIdentity: modelPackageIdentity(manifest) };
}

