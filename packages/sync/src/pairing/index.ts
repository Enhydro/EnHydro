import type {
  DeviceInfo,
  PairedDevice,
  PairingStatus,
  Message,
  PairRequestMessage,
  PairChallengeMessage,
  PairResponseMessage,
  PairConfirmMessage,
  PairCompleteMessage,
  PairAckMessage,
  PairRejectMessage,
} from "../types";
import { generateMessageId } from "../crypto";
import {
  PAIRING_PROTOCOL_VERSION,
  createPairingEphemeralIdentity,
  derivePairingV2KeyMaterial,
  verifyPairingV2Proof,
  type PairingAuthenticator,
  type PairingEphemeralIdentity,
  type PairingV2Transcript,
} from "./crypto-v2";

export * from "./attempt";
export * from "./crypto-v2";
export * from "./entitlement";

/**
 * Pairing state machine for managing the pairing handshake
 */
export interface PairingState {
  status: PairingStatus;
  localDevice: DeviceInfo;
  remoteDevice?: DeviceInfo;
  /**
   * The peer identity authenticated by the v2 transcript.
   *
   * Discovery metadata and the repeated `deviceInfo` fields in terminal messages are routing/display
   * hints, not a second identity authority. Once the proof authenticates this id, every later message
   * must agree with it and none may replace it.
   */
  transcriptRemoteDeviceId?: string;
  authenticator?: PairingAuthenticator;
  sharedSecret?: string;
  membershipId?: string;
  ephemeral: PairingEphemeralIdentity;
  transcriptHash?: string;
  expectedRemoteProof?: string;
  error?: string;
}

/**
 * Create initial pairing state
 */
export function createPairingState(
  localDevice: DeviceInfo,
  membershipId?: string,
): PairingState {
  return {
    status: "idle",
    localDevice,
    membershipId,
    ephemeral: createPairingEphemeralIdentity(),
  };
}

/**
 * Create a pair request message
 */
export function createPairRequest(state: PairingState): PairRequestMessage {
  if (!state.membershipId) {
    throw new Error("pairing membership is required");
  }
  return {
    type: "pair_request",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      version: PAIRING_PROTOCOL_VERSION,
      deviceInfo: state.localDevice,
      membershipId: state.membershipId,
      publicKey: state.ephemeral.publicKey,
      nonce: state.ephemeral.nonce,
      ...(state.authenticator?.kind === "mesh" ? { auth: "mesh" as const } : {}),
    },
  };
}

/**
 * Create a pair challenge message
 */
export function createPairChallenge(
  state: PairingState,
  proof: string,
): PairChallengeMessage {
  return {
    type: "pair_challenge",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      version: PAIRING_PROTOCOL_VERSION,
      publicKey: state.ephemeral.publicKey,
      nonce: state.ephemeral.nonce,
      proof,
      timestamp: Date.now(),
    },
  };
}

/**
 * Create a pair response message
 */
export function createPairResponse(
  proof: string,
  localDevice: DeviceInfo,
): PairResponseMessage {
  return {
    type: "pair_response",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      version: PAIRING_PROTOCOL_VERSION,
      proof,
      deviceInfo: localDevice,
    },
  };
}

/**
 * Create a pair confirm message
 */
export function createPairConfirm(localDevice: DeviceInfo): PairConfirmMessage {
  return {
    type: "pair_confirm",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      deviceInfo: localDevice,
    },
  };
}

export function createPairComplete(
  localDevice: DeviceInfo,
): PairCompleteMessage {
  return {
    type: "pair_complete",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      deviceInfo: localDevice,
    },
  };
}

export function createPairAck(localDevice: DeviceInfo): PairAckMessage {
  return {
    type: "pair_ack",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      deviceInfo: localDevice,
    },
  };
}

/**
 * Create a pair reject message
 */
export function createPairReject(
  reason: string,
  deviceInfo?: DeviceInfo,
): PairRejectMessage {
  return {
    type: "pair_reject",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      reason,
      ...(deviceInfo ? { deviceInfo } : {}),
    },
  };
}

/**
 * Handle pairing state transitions
 */
export function handlePairingMessage(
  state: PairingState,
  message: Message,
  authenticator?: PairingAuthenticator,
): { newState: PairingState; response?: Message; persistTrust?: boolean } {
  switch (message.type) {
    case "pair_request": {
      const msg = message as PairRequestMessage;
      const remoteDevice = msg.payload.deviceInfo;

      if (!authenticator) {
        // Waiting for the secret: a code the user types, or the mesh secret for a silent join
        return {
          newState: {
            ...state,
            status: "waiting",
            remoteDevice,
            membershipId: msg.payload.membershipId,
          },
        };
      }

      const transcript = createTranscript({
        membershipId: msg.payload.membershipId,
        initiatorDevice: remoteDevice,
        responderDevice: state.localDevice,
        initiatorPublicKey: msg.payload.publicKey,
        responderPublicKey: state.ephemeral.publicKey,
        initiatorNonce: msg.payload.nonce,
        responderNonce: state.ephemeral.nonce,
      });
      const material = derivePairingV2KeyMaterial({
        authenticator,
        transcript,
        localRole: "responder",
        localSecretKey: state.ephemeral.secretKey,
        remotePublicKey: msg.payload.publicKey,
      });
      const challengeMsg = createPairChallenge(state, material.localProof);

      return {
        newState: {
          ...state,
          status: "verifying",
          remoteDevice,
          transcriptRemoteDeviceId: remoteDevice.id,
          membershipId: msg.payload.membershipId,
          authenticator,
          sharedSecret: material.sharedSecret,
          transcriptHash: material.transcriptHash,
          expectedRemoteProof: material.expectedRemoteProof,
        },
        response: challengeMsg,
      };
    }

    case "pair_challenge": {
      const msg = message as PairChallengeMessage;

      if (!authenticator || !state.remoteDevice) {
        return {
          newState: {
            ...state,
            status: "failed",
            error: "Missing pairing authenticator or remote device",
          },
        };
      }

      if (!state.membershipId) {
        return failedPairingState(state, "Invalid pairing state");
      }
      const transcript = createTranscript({
        membershipId: state.membershipId,
        initiatorDevice: state.localDevice,
        responderDevice: state.remoteDevice,
        initiatorPublicKey: state.ephemeral.publicKey,
        responderPublicKey: msg.payload.publicKey,
        initiatorNonce: state.ephemeral.nonce,
        responderNonce: msg.payload.nonce,
      });
      const material = derivePairingV2KeyMaterial({
        authenticator,
        transcript,
        localRole: "initiator",
        localSecretKey: state.ephemeral.secretKey,
        remotePublicKey: msg.payload.publicKey,
      });
      if (
        !verifyPairingV2Proof(material.expectedRemoteProof, msg.payload.proof)
      ) {
        return rejectedCodeState(state);
      }
      const responseMsg = createPairResponse(
        material.localProof,
        state.localDevice,
      );

      return {
        newState: {
          ...state,
          status: "verifying",
          transcriptRemoteDeviceId: state.remoteDevice.id,
          sharedSecret: material.sharedSecret,
          transcriptHash: material.transcriptHash,
          expectedRemoteProof: material.expectedRemoteProof,
        },
        response: responseMsg,
      };
    }

    case "pair_response": {
      const msg = message as PairResponseMessage;

      if (!state.sharedSecret || !state.expectedRemoteProof) {
        return failedPairingState(state, "Invalid pairing state");
      }

      const isValid = verifyPairingV2Proof(
        state.expectedRemoteProof,
        msg.payload.proof,
      );

      if (isValid) {
        if (!matchesTranscriptIdentity(state, msg.payload.deviceInfo)) {
          return rejectedIdentityState(state);
        }
        return {
          newState: {
            ...state,
            status: "verifying",
          },
        };
      }
      return rejectedCodeState(state);
    }

    case "pair_confirm": {
      const msg = message as PairConfirmMessage;
      if (!matchesTranscriptIdentity(state, msg.payload.deviceInfo)) {
        return rejectedIdentityState(state);
      }
      return {
        newState: {
          ...state,
          status: "verifying",
        },
        response: createPairComplete(state.localDevice),
        persistTrust: true,
      };
    }

    case "pair_complete": {
      const msg = message as PairCompleteMessage;
      if (!matchesTranscriptIdentity(state, msg.payload.deviceInfo)) {
        return rejectedIdentityState(state);
      }
      return {
        newState: {
          ...state,
          status: "success",
        },
        response: createPairAck(state.localDevice),
      };
    }

    case "pair_ack": {
      const msg = message as PairAckMessage;
      if (!matchesTranscriptIdentity(state, msg.payload.deviceInfo)) {
        return rejectedIdentityState(state);
      }
      return {
        newState: {
          ...state,
          status: "success",
        },
      };
    }

    case "pair_reject": {
      const msg = message as PairRejectMessage;
      return {
        newState: {
          ...state,
          status: "failed",
          error: msg.payload.reason,
        },
      };
    }

    default:
      return { newState: state };
  }
}

function createTranscript(input: {
  membershipId: string;
  initiatorDevice: DeviceInfo;
  responderDevice: DeviceInfo;
  initiatorPublicKey: string;
  responderPublicKey: string;
  initiatorNonce: string;
  responderNonce: string;
}): PairingV2Transcript {
  return {
    version: PAIRING_PROTOCOL_VERSION,
    membershipId: input.membershipId,
    initiatorDeviceId: input.initiatorDevice.id,
    responderDeviceId: input.responderDevice.id,
    initiatorPublicKey: input.initiatorPublicKey,
    responderPublicKey: input.responderPublicKey,
    initiatorNonce: input.initiatorNonce,
    responderNonce: input.responderNonce,
  };
}

function failedPairingState(
  state: PairingState,
  error: string,
): { newState: PairingState } {
  return {
    newState: {
      ...state,
      status: "failed",
      error,
    },
  };
}

function rejectedCodeState(state: PairingState): {
  newState: PairingState;
  response: PairRejectMessage;
} {
  return {
    newState: {
      ...state,
      status: "failed",
      error: "code_mismatch",
    },
    response: createPairReject("code_mismatch"),
  };
}

function matchesTranscriptIdentity(
  state: PairingState,
  claimed: DeviceInfo,
): boolean {
  return (
    state.transcriptRemoteDeviceId !== undefined &&
    claimed.id === state.transcriptRemoteDeviceId
  );
}

function rejectedIdentityState(state: PairingState): {
  newState: PairingState;
  response: PairRejectMessage;
} {
  return {
    newState: {
      ...state,
      status: "failed",
      error: "protocol_error",
    },
    response: createPairReject("protocol_error"),
  };
}

/**
 * Create a PairedDevice from successful pairing
 */
export function createPairedDevice(state: PairingState): PairedDevice | null {
  if (
    state.status !== "success" ||
    !state.remoteDevice ||
    !state.sharedSecret
  ) {
    return null;
  }

  return {
    ...state.remoteDevice,
    sharedSecret: state.sharedSecret,
    ...(state.membershipId ? { membershipId: state.membershipId } : {}),
    pairedAt: Date.now(),
  };
}

/**
 * Check if a device is already paired
 */
export function isPaired(
  deviceId: string,
  pairedDevices: PairedDevice[],
): boolean {
  return pairedDevices.some((d) => d.id === deviceId);
}

/**
 * Get a paired device by ID
 */
export function getPairedDevice(
  deviceId: string,
  pairedDevices: PairedDevice[],
): PairedDevice | undefined {
  return pairedDevices.find((d) => d.id === deviceId);
}

/**
 * Update last connected time for a paired device
 */
export function updateLastConnected(
  deviceId: string,
  pairedDevices: PairedDevice[],
): PairedDevice[] {
  return pairedDevices.map((d) =>
    d.id === deviceId ? { ...d, lastConnected: Date.now() } : d,
  );
}

/**
 * Remove a paired device
 */
export function removePairedDevice(
  deviceId: string,
  pairedDevices: PairedDevice[],
): PairedDevice[] {
  return pairedDevices.filter((d) => d.id !== deviceId);
}
