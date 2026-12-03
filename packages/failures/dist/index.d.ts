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
type FailureTarget = 
/** The model library. `tab` names the kind to open on. */
"models"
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
type ModelTab = "text" | "image" | "video" | "transcription" | "voice" | "vision";
type FailureStep = {
    kind: "retry";
    label: string;
} | {
    kind: "open";
    target: FailureTarget;
    tab?: ModelTab;
    label: string;
} | {
    kind: "wait";
    seconds: number;
    label: string;
};
type FailureCode = "transfer-declined" | "device-offline" | "transfer-timeout" | "transfer-interrupted" | "model-already-installed" | "mesh-not-on-roster" | "mesh-roster-stale" | "mesh-at-capacity" | "mesh-no-secret" | "no-text-model" | "no-image-model" | "no-video-model" | "no-speech-model" | "speech-runtime-missing" | "microphone-denied" | "screen-recording-off" | "recording-no-audio" | "connector-sign-in" | "connector-token-refused" | "no-connected-tools" | "disk-full" | "out-of-memory" | "network" | "passcode-required" | "licence-seat-full" | "licence-expired" | "licence-invalid" | "pairing-timeout" | "pairing-busy" | "pairing-rate-limited" | "unknown";
interface Failure {
    code: FailureCode;
    /** One plain sentence: what happened and, when it is not obvious, why. */
    line: string;
    /** The one next step. Absent only when the fix is on another device the line names. */
    step?: FailureStep;
}
/** Words the line needs that only the caller knows. */
interface FailureContext {
    /** The other device, by the name the user gave it. */
    device?: string;
    /** What was being sent, in plain words ("screenshots", "files", "a model"). */
    kind?: string;
    /** How a connector signs in: a token refusal needs a new token, not a browser sign-in. */
    auth?: "oauth" | "token";
}
/** The reason inside whatever was thrown, without wrapper prefixes. Empty when there is none. */
declare function failureReason(error: unknown): string;
/**
 * Does this reason already read as a sentence a person can act on? Our own code writes many of
 * those ("Choose a complete video model in Models, then try again."). Engine text does not: it starts
 * lower case, carries identifiers, codes, paths or JSON, or runs long.
 */
declare function readsAsSentence(reason: string): boolean;
/** The plain line and next step for any failure. Never raw engine text, never empty. */
declare function explainFailure(error: unknown, context?: FailureContext): Failure;
/** The code alone, for callers that branch on it (for example to pick an icon). */
declare function failureCode(error: unknown): FailureCode;

/**
 * Notes written for the model, read by a person.
 *
 * Web Use and Computer Use answer the model with launch notes ("Task reference: t-1. Web Use started.
 * Live progress and the final result will appear in this chat. Do not call web_use again for this
 * goal."). Those notes are saved as the tool result and, for a task started from chat, as the reply
 * itself, so they reach every device that shows the chat. A person needs only the outcome; the task
 * row links to the task by its reference.
 */
/** The task a tool result or launch note points at, if any. */
declare function taskReferenceFromResult(text: string | undefined): string | undefined;
/** A tool result or a saved launch note as a person reads it. Plain text that is not a note is unchanged. */
declare function visibleToolText(text: string | undefined): string;

export { type Failure, type FailureCode, type FailureContext, type FailureStep, type FailureTarget, type ModelTab, explainFailure, failureCode, failureReason, readsAsSentence, taskReferenceFromResult, visibleToolText };
