/**
 * Why something failed, as one plain line and one next step.
 *
 * Engines, the sync layer, the licence service and the OS all fail with their own words: "declined by
 * receiver", "roster_stale", "NotAllowedError", "Error invoking remote method …". A person cannot act
 * on those. This table maps every reason we know to a line a person can read and the one step that
 * fixes it. Each product renders the line where the action was taken and wires the step to its own
 * navigation; none of them keeps a second copy of the wording.
 *
 * A reason not in the table is shown only when it already reads as a sentence. Anything else becomes
 * "That did not work." with Try again, so raw engine text never reaches a screen.
 */

/** Where a step sends the user. Each product maps these to its own screens. */
export type FailureTarget =
  /** The model library. `tab` names the kind to open on. */
  | "models"
  /** This device's Sync screen (paired devices, sharing, receiving). */
  | "sync"
  /** Pair a new device. */
  | "pairing"
  /** Integrations / connectors. */
  | "integrations"
  /** The app's own permissions page. */
  | "permissions"
  /** The OS microphone setting for this app. */
  | "microphone"
  /** The OS screen recording setting for this app. */
  | "screen-recording"
  /** Storage and free space. */
  | "storage"
  /** Buy or activate Pro. */
  | "upgrade"
  /** The OS settings page for this app (phone). */
  | "app-settings";

export type ModelTab = "text" | "image" | "video" | "transcription" | "voice" | "vision";

export type FailureStep =
  | { kind: "retry"; label: string }
  | { kind: "open"; target: FailureTarget; tab?: ModelTab; label: string }
  | { kind: "wait"; seconds: number; label: string };

export type FailureCode =
  | "transfer-declined"
  | "device-offline"
  | "transfer-timeout"
  | "transfer-interrupted"
  | "model-already-installed"
  | "mesh-not-on-roster"
  | "mesh-roster-stale"
  | "mesh-at-capacity"
  | "mesh-no-secret"
  | "no-text-model"
  | "no-image-model"
  | "no-video-model"
  | "no-speech-model"
  | "speech-runtime-missing"
  | "microphone-denied"
  | "screen-recording-off"
  | "recording-no-audio"
  | "connector-sign-in"
  | "connector-token-refused"
  | "no-connected-tools"
  | "disk-full"
  | "out-of-memory"
  | "network"
  | "passcode-required"
  | "licence-seat-full"
  | "licence-expired"
  | "licence-invalid"
  | "pairing-timeout"
  | "pairing-busy"
  | "pairing-rate-limited"
  | "unknown";

export interface Failure {
  code: FailureCode;
  /** One plain sentence: what happened and, when it is not obvious, why. */
  line: string;
  /** The one next step. Absent only when the fix is on another device the line names. */
  step?: FailureStep;
}

/** Words the line needs that only the caller knows. */
export interface FailureContext {
  /** The other device, by the name the user gave it. */
  device?: string;
  /** What was being sent, in plain words ("screenshots", "files", "a model"). */
  kind?: string;
  /** How a connector signs in: a token refusal needs a new token, not a browser sign-in. */
  auth?: "oauth" | "token";
}

const RETRY: FailureStep = { kind: "retry", label: "Try again" };

interface KnownFailure {
  code: Exclude<FailureCode, "unknown">;
  match: RegExp;
  explain: (context: FailureContext) => Failure;
}

const device = (context: FailureContext): string => context.device?.trim() || "The other device";
const kind = (context: FailureContext): string => context.kind?.trim() || "files";

/** Checked in order: the first match wins, so a narrow reason sits above a broad one. */
const KNOWN: readonly KnownFailure[] = [
  {
    code: "transfer-declined",
    match: /\bdeclined by receiver\b|\breceiver_declined\b/i,
    explain: (c) => ({
      code: "transfer-declined",
      line: `${device(c)} has ${kind(c)} receiving off. Turn it on there in Sync, Receiving.`,
    }),
  },
  {
    code: "transfer-timeout",
    match: /\btransfer timed out\b|\btransfer_timeout\b/i,
    explain: (c) => ({
      code: "transfer-timeout",
      line: `${device(c)} stopped answering. Keep Off Grid AI open on it, then try again.`,
      step: RETRY,
    }),
  },
  {
    code: "device-offline",
    match: /\bdevice is not connected\b|\bdevice disconnected before\b|\bpeer (?:is )?(?:offline|not connected)\b/i,
    explain: (c) => ({
      code: "device-offline",
      line: `${device(c)} is not connected. Open Off Grid AI on it, then try again.`,
      step: RETRY,
    }),
  },
  {
    code: "model-already-installed",
    match: /\balready installed on the receiving device\b/i,
    explain: (c) => ({
      code: "model-already-installed",
      line: `${device(c)} already has this model. Open Models there to use or remove it.`,
    }),
  },
  {
    code: "transfer-interrupted",
    match: /\bdevice disconnected during transfer\b|\breceived an out-of-order chunk\b|\bincomplete chunk\b/i,
    explain: (c) => ({
      code: "transfer-interrupted",
      line: `The connection to ${c.device?.trim() || "the other device"} dropped. Try again; it picks up where it stopped.`,
      step: RETRY,
    }),
  },
  {
    code: "mesh-not-on-roster",
    match: /\bnot_on_roster\b/,
    explain: (c) => ({
      code: "mesh-not-on-roster",
      line: `${device(c)} is not on your Pro licence. Activate Pro on it, or pair it with a code.`,
      step: { kind: "open", target: "pairing", label: "Pair" },
    }),
  },
  {
    code: "mesh-roster-stale",
    match: /\broster_stale\b/,
    explain: () => ({
      code: "mesh-roster-stale",
      line: "Could not check your licence just now, so devices did not join on their own. Connect to the internet, then try again.",
      step: RETRY,
    }),
  },
  {
    code: "mesh-at-capacity",
    match: /\bat_capacity\b|\bmesh_full\b/,
    explain: (c) => ({
      code: "mesh-at-capacity",
      line: `${device(c)} cannot join: your licence has no free device seat. Remove a device you no longer use.`,
      step: { kind: "open", target: "sync", label: "Manage devices" },
    }),
  },
  {
    code: "mesh-no-secret",
    match: /\bno_mesh_secret\b/,
    explain: () => ({
      code: "mesh-no-secret",
      line: "This device has no active Pro licence, so your devices cannot join on their own. Activate Pro or pair with a code.",
      step: { kind: "open", target: "upgrade", label: "Activate Pro" },
    }),
  },
  {
    code: "no-speech-model",
    match: /\bno transcription model\b|\bno speech(?:-to-text)? model\b|\bdownload whisper\b/i,
    explain: () => ({
      code: "no-speech-model",
      line: "No speech model yet, so speech cannot become text.",
      step: { kind: "open", target: "models", tab: "transcription", label: "Get a speech model" },
    }),
  },
  {
    code: "speech-runtime-missing",
    match: /\btranscription runtime\b.*\bnot installed\b/i,
    explain: () => ({
      code: "speech-runtime-missing",
      line: "The speech engine is missing from this install. Get a speech model to add it.",
      step: { kind: "open", target: "models", tab: "transcription", label: "Get a speech model" },
    }),
  },
  {
    code: "no-image-model",
    match: /\bno image model\b/i,
    explain: () => ({
      code: "no-image-model",
      line: "No image model yet.",
      step: { kind: "open", target: "models", tab: "image", label: "Get an image model" },
    }),
  },
  {
    code: "no-video-model",
    match: /\b(?:no|choose a complete) video model\b/i,
    explain: () => ({
      code: "no-video-model",
      line: "No complete video model yet.",
      step: { kind: "open", target: "models", tab: "video", label: "Get a video model" },
    }),
  },
  {
    code: "no-text-model",
    match: /\bmodels not downloaded\b|\bno (?:chat|text) model\b|\bno model (?:is )?(?:installed|loaded)\b/i,
    explain: () => ({
      code: "no-text-model",
      line: "No chat model yet.",
      step: { kind: "open", target: "models", tab: "text", label: "Get a model" },
    }),
  },
  {
    code: "microphone-denied",
    match: /\bNotAllowedError\b|\bmicrophone (?:access|permission)\b.*\b(?:denied|off|blocked)\b|\bpermission denied\b.*\bmicrophone\b/i,
    explain: () => ({
      code: "microphone-denied",
      line: "Microphone access is off for Off Grid AI.",
      step: { kind: "open", target: "microphone", label: "Turn on microphone" },
    }),
  },
  {
    code: "screen-recording-off",
    match: /\bscreen (?:capture|recording) permission\b|\bproduced no video\b/i,
    explain: () => ({
      code: "screen-recording-off",
      line: "Screen recording is off for Off Grid AI, so nothing was recorded.",
      step: { kind: "open", target: "screen-recording", label: "Turn on screen recording" },
    }),
  },
  {
    code: "recording-no-audio",
    match: /\bno audio\b|\bsystem[- ]audio permission\b/i,
    explain: () => ({
      code: "recording-no-audio",
      line: "The recording has no sound. Microphone or system audio access is off.",
      step: { kind: "open", target: "permissions", label: "Review permissions" },
    }),
  },
  {
    code: "no-connected-tools",
    match: /\bno connected tools\b/i,
    explain: () => ({
      code: "no-connected-tools",
      line: "Nothing is connected yet, so there is nothing to act on.",
      step: { kind: "open", target: "integrations", label: "Connect an app" },
    }),
  },
  {
    code: "connector-sign-in",
    match: /\binvalid_token\b|\bmissing or invalid access token\b|\b401\b|\bunauthori[sz]ed\b|\bauthorization required\b/i,
    explain: (c) =>
      c.auth === "token"
        ? {
            code: "connector-token-refused",
            line: "The token was refused. It may have expired or been revoked.",
            step: { kind: "retry", label: "Change token" },
          }
        : {
            code: "connector-sign-in",
            line: "Signed out. Sign in again to reconnect.",
            step: { kind: "retry", label: "Sign in" },
          },
  },
  {
    code: "disk-full",
    match: /\bENOSPC\b|\bno space left\b|\bnot enough (?:free )?(?:disk )?space\b|\bdisk (?:is )?full\b/i,
    explain: () => ({
      code: "disk-full",
      line: "Not enough free space on this device.",
      step: { kind: "open", target: "storage", label: "Free up space" },
    }),
  },
  {
    code: "out-of-memory",
    match: /\bout of memory\b|\bOOM\b|\bfailed to allocate\b|\binsufficient memory\b/i,
    explain: () => ({
      code: "out-of-memory",
      line: "Not enough free memory. Close other apps, then try again.",
      step: RETRY,
    }),
  },
  {
    code: "passcode-required",
    match: /\bset a passcode\b|\bpasscode (?:is )?(?:not set|required)\b|\bdevice (?:is )?not secure\b|\buser not authenticated\b|\bLAErrorPasscodeNotSet\b/i,
    explain: () => ({
      code: "passcode-required",
      line: "Set a screen lock or passcode on this phone to use Vault.",
      step: { kind: "open", target: "app-settings", label: "Open Settings" },
    }),
  },
  {
    code: "licence-seat-full",
    match: /\bno available device slots\b|\bseat(?:s)? (?:are )?full\b|\bTOO_MANY_MACHINES\b/i,
    explain: () => ({
      code: "licence-seat-full",
      line: "Your licence is on its device limit. Remove a device you no longer use, then try again.",
      step: { kind: "open", target: "sync", label: "Manage devices" },
    }),
  },
  {
    code: "licence-expired",
    match: /\blicen[sc]e has expired\b|\bEXPIRED\b/,
    explain: () => ({
      code: "licence-expired",
      line: "This licence has expired. Renew it to keep Pro.",
      step: { kind: "open", target: "upgrade", label: "Renew" },
    }),
  },
  {
    code: "licence-invalid",
    match: /\blicen[sc]e key is invalid\b|\binvalid or revoked\b/i,
    explain: () => ({
      code: "licence-invalid",
      line: "That licence key is not valid. Check it against your receipt.",
      step: RETRY,
    }),
  },
  {
    code: "pairing-timeout",
    match: /\bpairing_timeout\b|\bpairing (?:request )?timed out\b/i,
    explain: () => ({
      code: "pairing-timeout",
      line: "Off Grid AI Desktop did not get an answer in time.",
      step: RETRY,
    }),
  },
  {
    code: "pairing-busy",
    match: /\bpairing_busy\b|^busy$/i,
    explain: () => ({
      code: "pairing-busy",
      line: "Answer the pairing dialog already open in Off Grid AI Desktop.",
    }),
  },
  {
    code: "pairing-rate-limited",
    match: /\brate_limited\b|\btoo many (?:pairing )?requests\b/i,
    explain: () => ({
      code: "pairing-rate-limited",
      line: "Too many tries. Wait 30 seconds, then try again.",
      step: { kind: "wait", seconds: 30, label: "Try again" },
    }),
  },
  {
    code: "network",
    match: /\bECONNREFUSED\b|\bENOTFOUND\b|\bETIMEDOUT\b|\bEAI_AGAIN\b|\bfetch failed\b|\bnetwork request failed\b|\bnetwork error\b/i,
    explain: () => ({
      code: "network",
      line: "Could not reach the network. Check your connection, then try again.",
      step: RETRY,
    }),
  },
];

/** Prefixes that wrappers add around the real reason. */
const WRAPPERS =
  /^(?:Error invoking remote method '[^']+':\s*)?(?:(?:Uncaught\s+)?(?:[A-Z][A-Za-z]*)?Error:\s*)*/;

function rawText(error: unknown): string {
  return (
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : error && typeof error === "object" && "message" in error && typeof error.message === "string"
          ? error.message
          : "");
}

/** The reason inside whatever was thrown, without wrapper prefixes. Empty when there is none. */
export function failureReason(error: unknown): string {
  return rawText(error).replace(WRAPPERS, "").replace(/\s+/g, " ").trim();
}

/**
 * Does this reason already read as a sentence a person can act on? Our own code writes many of
 * those ("Choose a complete video model in Models, then try again."). Engine text does not: it starts
 * lower case, carries identifiers, codes, paths or JSON, or runs long.
 */
export function readsAsSentence(reason: string): boolean {
  if (reason.length < 8 || reason.length > 220) return false;
  if (!/^[A-Z"“']/.test(reason) || !/[.!?"”)]$/.test(reason)) return false;
  if (/[{}[\]<>`\\|]|::|=>|\bat [\w.]+ \(|\b[A-Z]{2,}_[A-Z_]+\b|\b\w+_\w+\b|\/[\w.-]+\/|\bE[A-Z]{3,}\b/.test(reason)) return false;
  return true;
}

/** The plain line and next step for any failure. Never raw engine text, never empty. */
export function explainFailure(error: unknown, context: FailureContext = {}): Failure {
  const reason = failureReason(error);
  // Matched with the error's own name too: a DOMException says NotAllowedError only in its name.
  const named = error instanceof Error && error.name !== "Error" ? `${error.name}: ${reason}` : reason;
  const known = named ? KNOWN.find((entry) => entry.match.test(named)) : undefined;
  if (known) return known.explain(context);
  if (readsAsSentence(reason)) return { code: "unknown", line: reason, step: RETRY };
  return { code: "unknown", line: "That did not work.", step: RETRY };
}

/** The code alone, for callers that branch on it (for example to pick an icon). */
export function failureCode(error: unknown): FailureCode {
  return explainFailure(error).code;
}
