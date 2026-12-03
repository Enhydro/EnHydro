import { hkdf } from "@noble/hashes/hkdf";
import { hmac } from "@noble/hashes/hmac";
import { sha256 } from "@noble/hashes/sha256";
import nacl from "tweetnacl";
import { decodeBase64, decodeUTF8, encodeBase64 } from "../crypto";
import { requirePairingCode } from "../pairing-code";

export const PAIRING_PROTOCOL_VERSION = 3 as const;

const PUBLIC_KEY_BYTES = nacl.box.publicKeyLength;
const SECRET_KEY_BYTES = nacl.box.secretKeyLength;
const NONCE_BYTES = 32;
const DERIVED_KEY_BYTES = 32;

const SESSION_KEY_CONTEXT = decodeUTF8("offgrid-sync-session-v3");
const CODE_AUTH_CONTEXT = decodeUTF8("offgrid-pairing-code-auth-v3");
const MESH_AUTH_CONTEXT = decodeUTF8("offgrid-pairing-mesh-auth-v1");

/** Shortest mesh secret we will authenticate with. Well below anything HKDF should be fed. */
const MIN_MESH_SECRET_LENGTH = 32;
const ENTITLEMENT_KEY_CONTEXT = decodeUTF8(
  "offgrid-pairing-entitlement-channel-v1",
);

export type PairingTranscriptRole = "initiator" | "responder";

export interface PairingEphemeralIdentity {
  publicKey: string;
  secretKey: string;
  nonce: string;
}

export interface PairingV2Transcript {
  version: typeof PAIRING_PROTOCOL_VERSION;
  membershipId: string;
  initiatorDeviceId: string;
  responderDeviceId: string;
  initiatorPublicKey: string;
  responderPublicKey: string;
  initiatorNonce: string;
  responderNonce: string;
}

/**
 * What authenticates a pairing transcript: a code a human typed, or the mesh secret two devices on
 * one licence already share.
 *
 * The kind is part of the value, never a second field travelling alongside the secret - two fields
 * that must agree are kept in step by hand, and this pair going out of step would authenticate a
 * silent join with a human code's guessability.
 *
 * The kinds are domain-separated in HKDF, so a proof produced under one can never verify under the
 * other. An attacker who learns an 8-character code cannot replay it as a mesh secret.
 */
export type PairingAuthenticatorKind = "code" | "mesh";

export interface PairingAuthenticator {
  kind: PairingAuthenticatorKind;
  secret: string;
}

/** The human-typed path. Validated by the pairing-code rules, which own that format. */
export function codeAuthenticator(code: string): PairingAuthenticator {
  return buildAuthenticator("code", code);
}

/**
 * The silent path: a secret derived by the Pro host from the licence credential both devices hold.
 * Opaque here on purpose - shared Sync must not learn the provider, the credential or its format.
 */
export function meshAuthenticator(secret: string): PairingAuthenticator {
  return buildAuthenticator("mesh", secret);
}

function buildAuthenticator(
  kind: PairingAuthenticatorKind,
  secret: string,
): PairingAuthenticator {
  return { kind, secret: requireSecretFor(kind, secret) };
}

/**
 * What counts as a usable secret, per kind - stated ONCE. The constructors validate so a bad secret
 * fails where it was supplied, and the derivation validates because the type is a plain object a
 * caller can build by hand; both ask this function rather than restating the rule.
 */
function requireSecretFor(
  kind: PairingAuthenticatorKind,
  secret: string,
): string {
  return kind === "code" ? requirePairingCode(secret) : requireMeshSecret(secret);
}

function requireAuthenticatorSecret(
  authenticator: PairingAuthenticator,
): string {
  return requireSecretFor(authenticator.kind, authenticator.secret);
}

function requireMeshSecret(value: unknown): string {
  if (typeof value !== "string" || value.length < MIN_MESH_SECRET_LENGTH) {
    throw new Error("Invalid mesh admission secret");
  }
  return value;
}

function authenticatorContext(kind: PairingAuthenticatorKind): Uint8Array {
  return kind === "code" ? CODE_AUTH_CONTEXT : MESH_AUTH_CONTEXT;
}

export interface PairingV2KeyMaterial {
  sharedSecret: string;
  transcriptHash: string;
  localProof: string;
  expectedRemoteProof: string;
}

export function createPairingEphemeralIdentity(): PairingEphemeralIdentity {
  const keyPair = nacl.box.keyPair();
  return {
    publicKey: encodeBase64(keyPair.publicKey),
    secretKey: encodeBase64(keyPair.secretKey),
    nonce: encodeBase64(nacl.randomBytes(NONCE_BYTES)),
  };
}

/**
 * Derive a forward-secret session key from ephemeral X25519 and authenticate the exact transcript
 * with the shared secret both sides already hold.
 *
 * The authenticator is not an encryption key. A recorded transcript plus a later guessed secret
 * cannot derive the X25519 session key or decrypt the restricted entitlement channel.
 *
 * ONE derivation for both kinds of pairing. A human code and a mesh secret differ only in where the
 * secret came from and in the HKDF context that separates them; the transcript binding, the proof
 * construction and the session key are identical, because the property they buy - this exact
 * transcript, with this exact peer - is identical. Writing the silent path as a second derivation
 * would be two implementations of one security property, and the weaker of the two would be the one
 * nobody re-read.
 */
export function derivePairingV2KeyMaterial(input: {
  authenticator: PairingAuthenticator;
  transcript: PairingV2Transcript;
  localRole: PairingTranscriptRole;
  localSecretKey: string;
  remotePublicKey: string;
}): PairingV2KeyMaterial {
  const transcript = encodePairingV2Transcript(input.transcript);
  const transcriptHash = sha256(transcript);
  const sharedPoint = nacl.box.before(
    decodeSizedBase64(input.remotePublicKey, PUBLIC_KEY_BYTES, "public key"),
    decodeSizedBase64(input.localSecretKey, SECRET_KEY_BYTES, "secret key"),
  );
  const sessionKey = hkdf(
    sha256,
    sharedPoint,
    transcriptHash,
    SESSION_KEY_CONTEXT,
    DERIVED_KEY_BYTES,
  );
  const codeKey = hkdf(
    sha256,
    decodeUTF8(requireAuthenticatorSecret(input.authenticator)),
    transcriptHash,
    authenticatorContext(input.authenticator.kind),
    DERIVED_KEY_BYTES,
  );
  const remoteRole =
    input.localRole === "initiator" ? "responder" : "initiator";
  return {
    sharedSecret: encodeBase64(sessionKey),
    transcriptHash: encodeBase64(transcriptHash),
    localProof: pairingProof(codeKey, transcript, input.localRole),
    expectedRemoteProof: pairingProof(codeKey, transcript, remoteRole),
  };
}

export function verifyPairingV2Proof(
  expected: string,
  actual: string,
): boolean {
  try {
    const expectedBytes = decodeBase64(expected);
    const actualBytes = decodeBase64(actual);
    return (
      expectedBytes.length === actualBytes.length &&
      nacl.verify(expectedBytes, actualBytes)
    );
  } catch {
    return false;
  }
}

/** Domain-separated key used only by the encrypted entitlement exchange during pairing. */
export function derivePairingEntitlementChannelKey(
  sharedSecret: string,
  transcriptHash: string,
): string {
  const sessionKey = decodeSizedBase64(
    sharedSecret,
    DERIVED_KEY_BYTES,
    "shared secret",
  );
  const salt = decodeSizedBase64(
    transcriptHash,
    sha256.outputLen,
    "transcript hash",
  );
  return encodeBase64(
    hkdf(sha256, sessionKey, salt, ENTITLEMENT_KEY_CONTEXT, DERIVED_KEY_BYTES),
  );
}

function encodePairingV2Transcript(
  transcript: PairingV2Transcript,
): Uint8Array {
  if (
    transcript.version !== PAIRING_PROTOCOL_VERSION ||
    !transcript.membershipId.trim() ||
    !transcript.initiatorDeviceId.trim() ||
    !transcript.responderDeviceId.trim()
  ) {
    throw new Error("invalid pairing transcript");
  }
  decodeSizedBase64(
    transcript.initiatorPublicKey,
    PUBLIC_KEY_BYTES,
    "initiator public key",
  );
  decodeSizedBase64(
    transcript.responderPublicKey,
    PUBLIC_KEY_BYTES,
    "responder public key",
  );
  decodeSizedBase64(transcript.initiatorNonce, NONCE_BYTES, "initiator nonce");
  decodeSizedBase64(transcript.responderNonce, NONCE_BYTES, "responder nonce");
  return decodeUTF8(
    JSON.stringify([
      transcript.version,
      transcript.membershipId,
      transcript.initiatorDeviceId,
      transcript.responderDeviceId,
      transcript.initiatorPublicKey,
      transcript.responderPublicKey,
      transcript.initiatorNonce,
      transcript.responderNonce,
    ]),
  );
}

function pairingProof(
  codeKey: Uint8Array,
  transcript: Uint8Array,
  role: PairingTranscriptRole,
): string {
  const roleBytes = decodeUTF8(`:${role}`);
  const message = new Uint8Array(transcript.length + roleBytes.length);
  message.set(transcript);
  message.set(roleBytes, transcript.length);
  return encodeBase64(hmac(sha256, codeKey, message));
}

function decodeSizedBase64(
  value: string,
  size: number,
  label: string,
): Uint8Array {
  let bytes: Uint8Array;
  try {
    bytes = decodeBase64(value);
  } catch {
    throw new Error(`invalid pairing ${label}`);
  }
  if (bytes.length !== size) {
    throw new Error(`invalid pairing ${label}`);
  }
  return bytes;
}
