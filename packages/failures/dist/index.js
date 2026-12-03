"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  explainFailure: () => explainFailure,
  failureCode: () => failureCode,
  failureReason: () => failureReason,
  readsAsSentence: () => readsAsSentence,
  taskReferenceFromResult: () => taskReferenceFromResult,
  visibleToolText: () => visibleToolText
});
module.exports = __toCommonJS(index_exports);

// src/explain.ts
var RETRY = { kind: "retry", label: "Try again" };
var device = (context) => context.device?.trim() || "The other device";
var kind = (context) => context.kind?.trim() || "files";
var KNOWN = [
  {
    code: "transfer-declined",
    match: /\bdeclined by receiver\b|\breceiver_declined\b/i,
    explain: (c) => ({
      code: "transfer-declined",
      line: `${device(c)} has ${kind(c)} receiving off. Turn it on there in Sync, Receiving.`
    })
  },
  {
    code: "transfer-timeout",
    match: /\btransfer timed out\b|\btransfer_timeout\b/i,
    explain: (c) => ({
      code: "transfer-timeout",
      line: `${device(c)} stopped answering. Keep Off Grid AI open on it, then try again.`,
      step: RETRY
    })
  },
  {
    code: "device-offline",
    match: /\bdevice is not connected\b|\bdevice disconnected before\b|\bpeer (?:is )?(?:offline|not connected)\b/i,
    explain: (c) => ({
      code: "device-offline",
      line: `${device(c)} is not connected. Open Off Grid AI on it, then try again.`,
      step: RETRY
    })
  },
  {
    code: "model-already-installed",
    match: /\balready installed on the receiving device\b/i,
    explain: (c) => ({
      code: "model-already-installed",
      line: `${device(c)} already has this model. Open Models there to use or remove it.`
    })
  },
  {
    code: "transfer-interrupted",
    match: /\bdevice disconnected during transfer\b|\breceived an out-of-order chunk\b|\bincomplete chunk\b/i,
    explain: (c) => ({
      code: "transfer-interrupted",
      line: `The connection to ${c.device?.trim() || "the other device"} dropped. Try again; it picks up where it stopped.`,
      step: RETRY
    })
  },
  {
    code: "mesh-not-on-roster",
    match: /\bnot_on_roster\b/,
    explain: (c) => ({
      code: "mesh-not-on-roster",
      line: `${device(c)} is not on your Pro licence. Activate Pro on it, or pair it with a code.`,
      step: { kind: "open", target: "pairing", label: "Pair" }
    })
  },
  {
    code: "mesh-roster-stale",
    match: /\broster_stale\b/,
    explain: () => ({
      code: "mesh-roster-stale",
      line: "Could not check your licence just now, so devices did not join on their own. Connect to the internet, then try again.",
      step: RETRY
    })
  },
  {
    code: "mesh-at-capacity",
    match: /\bat_capacity\b|\bmesh_full\b/,
    explain: (c) => ({
      code: "mesh-at-capacity",
      line: `${device(c)} cannot join: your licence has no free device seat. Remove a device you no longer use.`,
      step: { kind: "open", target: "sync", label: "Manage devices" }
    })
  },
  {
    code: "mesh-no-secret",
    match: /\bno_mesh_secret\b/,
    explain: () => ({
      code: "mesh-no-secret",
      line: "This device has no active Pro licence, so your devices cannot join on their own. Activate Pro or pair with a code.",
      step: { kind: "open", target: "upgrade", label: "Activate Pro" }
    })
  },
  {
    code: "no-speech-model",
    match: /\bno transcription model\b|\bno speech(?:-to-text)? model\b|\bdownload whisper\b/i,
    explain: () => ({
      code: "no-speech-model",
      line: "No speech model yet, so speech cannot become text.",
      step: { kind: "open", target: "models", tab: "transcription", label: "Get a speech model" }
    })
  },
  {
    code: "speech-runtime-missing",
    match: /\btranscription runtime\b.*\bnot installed\b/i,
    explain: () => ({
      code: "speech-runtime-missing",
      line: "The speech engine is missing from this install. Get a speech model to add it.",
      step: { kind: "open", target: "models", tab: "transcription", label: "Get a speech model" }
    })
  },
  {
    code: "no-image-model",
    match: /\bno image model\b/i,
    explain: () => ({
      code: "no-image-model",
      line: "No image model yet.",
      step: { kind: "open", target: "models", tab: "image", label: "Get an image model" }
    })
  },
  {
    code: "no-video-model",
    match: /\b(?:no|choose a complete) video model\b/i,
    explain: () => ({
      code: "no-video-model",
      line: "No complete video model yet.",
      step: { kind: "open", target: "models", tab: "video", label: "Get a video model" }
    })
  },
  {
    code: "no-text-model",
    match: /\bmodels not downloaded\b|\bno (?:chat|text) model\b|\bno model (?:is )?(?:installed|loaded)\b/i,
    explain: () => ({
      code: "no-text-model",
      line: "No chat model yet.",
      step: { kind: "open", target: "models", tab: "text", label: "Get a model" }
    })
  },
  {
    code: "microphone-denied",
    match: /\bNotAllowedError\b|\bmicrophone (?:access|permission)\b.*\b(?:denied|off|blocked)\b|\bpermission denied\b.*\bmicrophone\b/i,
    explain: () => ({
      code: "microphone-denied",
      line: "Microphone access is off for Off Grid AI.",
      step: { kind: "open", target: "microphone", label: "Turn on microphone" }
    })
  },
  {
    code: "screen-recording-off",
    match: /\bscreen (?:capture|recording) permission\b|\bproduced no video\b/i,
    explain: () => ({
      code: "screen-recording-off",
      line: "Screen recording is off for Off Grid AI, so nothing was recorded.",
      step: { kind: "open", target: "screen-recording", label: "Turn on screen recording" }
    })
  },
  {
    code: "recording-no-audio",
    match: /\bno audio\b|\bsystem[- ]audio permission\b/i,
    explain: () => ({
      code: "recording-no-audio",
      line: "The recording has no sound. Microphone or system audio access is off.",
      step: { kind: "open", target: "permissions", label: "Review permissions" }
    })
  },
  {
    code: "no-connected-tools",
    match: /\bno connected tools\b/i,
    explain: () => ({
      code: "no-connected-tools",
      line: "Nothing is connected yet, so there is nothing to act on.",
      step: { kind: "open", target: "integrations", label: "Connect an app" }
    })
  },
  {
    code: "connector-sign-in",
    match: /\binvalid_token\b|\bmissing or invalid access token\b|\b401\b|\bunauthori[sz]ed\b|\bauthorization required\b/i,
    explain: (c) => c.auth === "token" ? {
      code: "connector-token-refused",
      line: "The token was refused. It may have expired or been revoked.",
      step: { kind: "retry", label: "Change token" }
    } : {
      code: "connector-sign-in",
      line: "Signed out. Sign in again to reconnect.",
      step: { kind: "retry", label: "Sign in" }
    }
  },
  {
    code: "disk-full",
    match: /\bENOSPC\b|\bno space left\b|\bnot enough (?:free )?(?:disk )?space\b|\bdisk (?:is )?full\b/i,
    explain: () => ({
      code: "disk-full",
      line: "Not enough free space on this device.",
      step: { kind: "open", target: "storage", label: "Free up space" }
    })
  },
  {
    code: "out-of-memory",
    match: /\bout of memory\b|\bOOM\b|\bfailed to allocate\b|\binsufficient memory\b/i,
    explain: () => ({
      code: "out-of-memory",
      line: "Not enough free memory. Close other apps, then try again.",
      step: RETRY
    })
  },
  {
    code: "passcode-required",
    match: /\bset a passcode\b|\bpasscode (?:is )?(?:not set|required)\b|\bdevice (?:is )?not secure\b|\buser not authenticated\b|\bLAErrorPasscodeNotSet\b/i,
    explain: () => ({
      code: "passcode-required",
      line: "Set a screen lock or passcode on this phone to use Vault.",
      step: { kind: "open", target: "app-settings", label: "Open Settings" }
    })
  },
  {
    code: "licence-seat-full",
    match: /\bno available device slots\b|\bseat(?:s)? (?:are )?full\b|\bTOO_MANY_MACHINES\b/i,
    explain: () => ({
      code: "licence-seat-full",
      line: "Your licence is on its device limit. Remove a device you no longer use, then try again.",
      step: { kind: "open", target: "sync", label: "Manage devices" }
    })
  },
  {
    code: "licence-expired",
    match: /\blicen[sc]e has expired\b|\bEXPIRED\b/,
    explain: () => ({
      code: "licence-expired",
      line: "This licence has expired. Renew it to keep Pro.",
      step: { kind: "open", target: "upgrade", label: "Renew" }
    })
  },
  {
    code: "licence-invalid",
    match: /\blicen[sc]e key is invalid\b|\binvalid or revoked\b/i,
    explain: () => ({
      code: "licence-invalid",
      line: "That licence key is not valid. Check it against your receipt.",
      step: RETRY
    })
  },
  {
    code: "pairing-timeout",
    match: /\bpairing_timeout\b|\bpairing (?:request )?timed out\b/i,
    explain: () => ({
      code: "pairing-timeout",
      line: "Off Grid AI Desktop did not get an answer in time.",
      step: RETRY
    })
  },
  {
    code: "pairing-busy",
    match: /\bpairing_busy\b|^busy$/i,
    explain: () => ({
      code: "pairing-busy",
      line: "Answer the pairing dialog already open in Off Grid AI Desktop."
    })
  },
  {
    code: "pairing-rate-limited",
    match: /\brate_limited\b|\btoo many (?:pairing )?requests\b/i,
    explain: () => ({
      code: "pairing-rate-limited",
      line: "Too many tries. Wait 30 seconds, then try again.",
      step: { kind: "wait", seconds: 30, label: "Try again" }
    })
  },
  {
    code: "network",
    match: /\bECONNREFUSED\b|\bENOTFOUND\b|\bETIMEDOUT\b|\bEAI_AGAIN\b|\bfetch failed\b|\bnetwork request failed\b|\bnetwork error\b/i,
    explain: () => ({
      code: "network",
      line: "Could not reach the network. Check your connection, then try again.",
      step: RETRY
    })
  }
];
var WRAPPERS = /^(?:Error invoking remote method '[^']+':\s*)?(?:(?:Uncaught\s+)?(?:[A-Z][A-Za-z]*)?Error:\s*)*/;
function rawText(error) {
  return error instanceof Error ? error.message : typeof error === "string" ? error : error && typeof error === "object" && "message" in error && typeof error.message === "string" ? error.message : "";
}
function failureReason(error) {
  return rawText(error).replace(WRAPPERS, "").replace(/\s+/g, " ").trim();
}
function readsAsSentence(reason) {
  if (reason.length < 8 || reason.length > 220) return false;
  if (!/^[A-Z"“']/.test(reason) || !/[.!?"”)]$/.test(reason)) return false;
  if (/[{}[\]<>`\\|]|::|=>|\bat [\w.]+ \(|\b[A-Z]{2,}_[A-Z_]+\b|\b\w+_\w+\b|\/[\w.-]+\/|\bE[A-Z]{3,}\b/.test(reason)) return false;
  return true;
}
function explainFailure(error, context = {}) {
  const reason = failureReason(error);
  const named = error instanceof Error && error.name !== "Error" ? `${error.name}: ${reason}` : reason;
  const known = named ? KNOWN.find((entry) => entry.match.test(named)) : void 0;
  if (known) return known.explain(context);
  if (readsAsSentence(reason)) return { code: "unknown", line: reason, step: RETRY };
  return { code: "unknown", line: "That did not work.", step: RETRY };
}
function failureCode(error) {
  return explainFailure(error).code;
}

// src/tool-text.ts
var TASK_REFERENCE = /(?:^|\s)Task reference:\s*([A-Za-z0-9_-]+)\.?/i;
var TASK_REFERENCES = /(?:^|\s)Task reference:\s*[A-Za-z0-9_-]+\.?/gi;
var MODEL_ONLY = [
  /\s*Do not call [\w-]+ again\b[^.]*\.?/gi,
  /\s*Tell the user\b[^.]*\.?/gi,
  /\s*Live progress and the final result (?:will )?appear in (?:this|the) chat\.?/gi,
  /\s*No duplicate was started\.?/gi
];
var NOTICES = [
  [/Waiting for the user's approval in (?:Action Approval|Actions > Approvals)\b/i, "Waiting for your approval in Actions > Approvals, or on your phone."],
  [/^(?:Web|Computer) Use started\.?$/i, "Task started."],
  [/^A matching task is already in flight\.?$/i, "This task is already running."]
];
function taskReferenceFromResult(text) {
  return text?.match(TASK_REFERENCE)?.[1];
}
function visibleToolText(text) {
  const original = text ?? "";
  let visible = original.replace(TASK_REFERENCES, "");
  for (const pattern of MODEL_ONLY) visible = visible.replace(pattern, "");
  const notice = NOTICES.find(([pattern]) => pattern.test(visible.trim()))?.[1];
  if (notice) return notice;
  return visible === original ? original : visible.trim();
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  explainFailure,
  failureCode,
  failureReason,
  readsAsSentence,
  taskReferenceFromResult,
  visibleToolText
});
