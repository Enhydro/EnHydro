"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  ACK_EVERY_CHUNKS: () => ACK_EVERY_CHUNKS,
  ACTION_APPROVAL_ENTITY: () => ACTION_APPROVAL_ENTITY,
  ACTION_APPROVAL_STATUSES: () => ACTION_APPROVAL_STATUSES,
  AMBIENT_AUTO_DOCUMENT_KINDS: () => AMBIENT_AUTO_DOCUMENT_KINDS,
  AMBIENT_DELIVERY_STATUSES: () => AMBIENT_DELIVERY_STATUSES,
  AMBIENT_DOCUMENT_KINDS: () => AMBIENT_DOCUMENT_KINDS,
  AMBIENT_DOCUMENT_KIND_DEFINITIONS: () => AMBIENT_DOCUMENT_KIND_DEFINITIONS,
  AMBIENT_SHARE_ANY_DESTINATION: () => AMBIENT_SHARE_ANY_DESTINATION,
  AMBIENT_SHARE_MODES: () => AMBIENT_SHARE_MODES,
  AMBIENT_SHARE_OFFLINE_BEHAVIORS: () => AMBIENT_SHARE_OFFLINE_BEHAVIORS,
  APP_NAME: () => APP_NAME,
  AmbientDirectorySource: () => AmbientDirectorySource,
  BLOB_AUTH_SCHEME: () => BLOB_AUTH_SCHEME,
  BLOB_CHANNEL_MIN_BYTES: () => BLOB_CHANNEL_MIN_BYTES,
  BLOB_FRAME_BYTES: () => BLOB_FRAME_BYTES,
  BLOB_NONCE_BYTES: () => BLOB_NONCE_BYTES,
  BLOB_TAG_BYTES: () => BLOB_TAG_BYTES,
  BLOB_TOKEN_HEADER: () => BLOB_TOKEN_HEADER,
  BLOB_TOKEN_TTL_MS: () => BLOB_TOKEN_TTL_MS,
  CHAT_PREVIEW_MAX_CHARS: () => CHAT_PREVIEW_MAX_CHARS,
  CHAT_QUEUE_KIND: () => CHAT_QUEUE_KIND,
  CHAT_STREAM_CHANNEL: () => CHAT_STREAM_CHANNEL,
  CHAT_STREAM_KEEPALIVE_MS: () => CHAT_STREAM_KEEPALIVE_MS,
  CHAT_STREAM_SETTLE_MS: () => CHAT_STREAM_SETTLE_MS,
  CHAT_STREAM_STALE_MS: () => CHAT_STREAM_STALE_MS,
  CHUNK_SIZE: () => CHUNK_SIZE,
  CLIPBOARD_CHANNEL: () => CLIPBOARD_CHANNEL,
  CLIPBOARD_QUEUE_KIND: () => CLIPBOARD_QUEUE_KIND,
  COMPLETED_TRANSFER_CONFIRMATION_MS: () => COMPLETED_TRANSFER_CONFIRMATION_MS,
  CONTROLLED_FILE_SUBJECTS: () => CONTROLLED_FILE_SUBJECTS,
  ChatStreamCoordinator: () => ChatStreamCoordinator,
  ChatStreamOrchestrator: () => ChatStreamOrchestrator,
  ChatStreamSender: () => ChatStreamSender,
  ClipboardSyncCoordinator: () => ClipboardSyncCoordinator,
  CompletedTransferHistory: () => CompletedTransferHistory,
  CompositeDiscoveryService: () => CompositeDiscoveryService,
  ControlledFileSync: () => ControlledFileSync,
  DEFAULT_ADMISSION_CONFIRM_TIMEOUT_MS: () => DEFAULT_ADMISSION_CONFIRM_TIMEOUT_MS,
  DEFAULT_AMBIENT_DOCUMENT_KINDS: () => DEFAULT_AMBIENT_DOCUMENT_KINDS,
  DEFAULT_CLIPBOARD_ECHO_WINDOW_MS: () => DEFAULT_CLIPBOARD_ECHO_WINDOW_MS,
  DEFAULT_CLIPBOARD_HISTORY_LIMIT: () => DEFAULT_CLIPBOARD_HISTORY_LIMIT,
  DEFAULT_COMPLETED_TRANSFER_HISTORY_LIMIT: () => DEFAULT_COMPLETED_TRANSFER_HISTORY_LIMIT,
  DEFAULT_DISCOVERY_RESCAN_SETTLE_MS: () => DEFAULT_DISCOVERY_RESCAN_SETTLE_MS,
  DEFAULT_LIVE_TRANSFER_ACTIVITY_LIMIT: () => DEFAULT_LIVE_TRANSFER_ACTIVITY_LIMIT,
  DEFAULT_LOCAL_ADDRESS_POLL_MS: () => DEFAULT_LOCAL_ADDRESS_POLL_MS,
  DEFAULT_MEMBERSHIP_REVOCATION_TIMEOUT_MS: () => DEFAULT_MEMBERSHIP_REVOCATION_TIMEOUT_MS,
  DEFAULT_PAIRING_TIMEOUT_MS: () => DEFAULT_PAIRING_TIMEOUT_MS,
  DEFAULT_RECEIVE_POLICY: () => DEFAULT_RECEIVE_POLICY,
  DEFAULT_RECONNECT_BACKOFF_MS: () => DEFAULT_RECONNECT_BACKOFF_MS,
  DEFAULT_SYNC_FILE_VIEW_MODE: () => DEFAULT_SYNC_FILE_VIEW_MODE,
  DiscoveryOrchestrator: () => DiscoveryOrchestrator,
  FILE_TRANSFER_STATUSES: () => FILE_TRANSFER_STATUSES,
  FILE_TRANSFER_TERMINAL_STATUSES: () => FILE_TRANSFER_TERMINAL_STATUSES,
  FRAME_HEADER_LENGTH: () => FRAME_HEADER_LENGTH,
  FRAME_KIND_ENCRYPTED: () => FRAME_KIND_ENCRYPTED,
  FRAME_KIND_PAIRING_ENTITLEMENT: () => FRAME_KIND_PAIRING_ENTITLEMENT,
  FRAME_KIND_PLAINTEXT: () => FRAME_KIND_PLAINTEXT,
  FileTransferManager: () => FileTransferManager,
  FrameBuffer: () => FrameBuffer,
  GATEWAY_ACCESS_CHANNEL: () => GATEWAY_ACCESS_CHANNEL,
  GATEWAY_ACCESS_REVOKED: () => GATEWAY_ACCESS_REVOKED,
  GATEWAY_HEALTH_COMPUTER_ID: () => GATEWAY_HEALTH_COMPUTER_ID,
  HEADER_LENGTH: () => HEADER_LENGTH,
  IncrementalChecksum: () => IncrementalChecksum,
  KNOWLEDGE_DOCUMENT_ENTITY: () => KNOWLEDGE_DOCUMENT_ENTITY,
  KNOWLEDGE_DOCUMENT_MIME: () => KNOWLEDGE_DOCUMENT_MIME,
  KNOWLEDGE_DOCUMENT_QUEUE_KIND: () => KNOWLEDGE_DOCUMENT_QUEUE_KIND,
  KeyedSerialQueue: () => KeyedSerialQueue,
  KnowledgeDocumentSync: () => KnowledgeDocumentSync,
  KnowledgeDocumentTransferReservations: () => KnowledgeDocumentTransferReservations,
  MAX_CHAT_STREAM_CONTENT_BYTES: () => MAX_CHAT_STREAM_CONTENT_BYTES,
  MAX_CHAT_STREAM_TOOLS: () => MAX_CHAT_STREAM_TOOLS,
  MAX_CHAT_STREAM_TOOL_NAME_BYTES: () => MAX_CHAT_STREAM_TOOL_NAME_BYTES,
  MAX_CHAT_STREAM_TOOL_RESULT_BYTES: () => MAX_CHAT_STREAM_TOOL_RESULT_BYTES,
  MAX_CLIPBOARD_FUTURE_SKEW_MS: () => MAX_CLIPBOARD_FUTURE_SKEW_MS,
  MAX_CLIPBOARD_HISTORY_BYTES: () => MAX_CLIPBOARD_HISTORY_BYTES,
  MAX_CLIPBOARD_TEXT_BYTES: () => MAX_CLIPBOARD_TEXT_BYTES,
  MAX_FRAME_SIZE: () => MAX_FRAME_SIZE,
  MAX_KNOWLEDGE_DOCUMENT_BYTES: () => MAX_KNOWLEDGE_DOCUMENT_BYTES,
  MAX_MESSAGE_SIZE: () => MAX_MESSAGE_SIZE,
  MAX_NOTE_FILE_BYTES: () => MAX_NOTE_FILE_BYTES,
  MAX_PAIRING_ENTITLEMENT_CREDENTIAL_BYTES: () => MAX_PAIRING_ENTITLEMENT_CREDENTIAL_BYTES,
  MAX_SHARED_FILE_BYTES: () => MAX_SHARED_FILE_BYTES,
  MAX_STATE_MESSAGE_BYTES: () => MAX_STATE_MESSAGE_BYTES,
  MAX_STATE_OPS_PER_MESSAGE: () => MAX_STATE_OPS_PER_MESSAGE,
  MAX_SYNCED_TASK_FRAME_BYTES: () => MAX_SYNCED_TASK_FRAME_BYTES,
  MAX_SYNCED_TASK_FRAME_DIMENSION: () => MAX_SYNCED_TASK_FRAME_DIMENSION,
  MAX_SYNCED_TASK_PROGRESS_ENTRIES: () => MAX_SYNCED_TASK_PROGRESS_ENTRIES,
  MAX_SYNCED_TASK_VISUAL_STEPS: () => MAX_SYNCED_TASK_VISUAL_STEPS,
  MAX_TASK_GUIDANCE_CHARS: () => MAX_TASK_GUIDANCE_CHARS,
  MAX_TEXT_LENGTH: () => MAX_TEXT_LENGTH,
  MDNS_BARE_SERVICE_TYPE: () => MDNS_BARE_SERVICE_TYPE,
  MDNS_DOMAIN: () => MDNS_DOMAIN,
  MDNS_SERVICE_NAME: () => MDNS_SERVICE_NAME,
  MDNS_SERVICE_TYPE: () => MDNS_SERVICE_TYPE,
  MESSAGE_CODE_TYPES: () => MESSAGE_CODE_TYPES,
  MESSAGE_TYPE_CODES: () => MESSAGE_TYPE_CODES,
  MIN_CLIPBOARD_UNIX_TIMESTAMP_MS: () => MIN_CLIPBOARD_UNIX_TIMESTAMP_MS,
  MODEL_QUEUE_KIND: () => MODEL_QUEUE_KIND,
  MODEL_TRANSFER_CATEGORIES: () => MODEL_TRANSFER_CATEGORIES,
  MODEL_TRANSFER_CATEGORY_LABELS: () => MODEL_TRANSFER_CATEGORY_LABELS,
  MODEL_TRANSFER_MIME: () => MODEL_TRANSFER_MIME,
  MembershipRevocationCoordinator: () => MembershipRevocationCoordinator,
  MessageBuffer: () => MessageBuffer,
  ModelPackageReceiveSink: () => ModelPackageReceiveSink,
  ModelPackageReceiveTransaction: () => ModelPackageReceiveTransaction,
  ModelPackageSendCoordinator: () => ModelPackageSendCoordinator,
  ModelTransferJobStore: () => ModelTransferJobStore,
  MultiTransportBridge: () => MultiTransportBridge,
  NOTE_FILE_ENTITY: () => NOTE_FILE_ENTITY,
  NOTE_FILE_MIME: () => NOTE_FILE_MIME,
  NOTE_VAULT_CHANNEL: () => NOTE_VAULT_CHANNEL,
  NoteFileSync: () => NoteFileSync,
  OFFGRID_SYNC_PORT: () => OFFGRID_SYNC_PORT,
  OpLog: () => OpLog,
  PAIRING_CODE_ALPHABET: () => PAIRING_CODE_ALPHABET,
  PAIRING_CODE_COPY: () => PAIRING_CODE_COPY,
  PAIRING_CODE_LENGTH: () => PAIRING_CODE_LENGTH,
  PAIRING_PRIVACY_COPY: () => PAIRING_PRIVACY_COPY,
  PAIRING_PROTOCOL_VERSION: () => PAIRING_PROTOCOL_VERSION,
  PAIRING_QR_FUTURE_CLOCK_SKEW_MS: () => PAIRING_QR_FUTURE_CLOCK_SKEW_MS,
  PAIRING_QR_MAX_ENCODED_BYTES: () => PAIRING_QR_MAX_ENCODED_BYTES,
  PAIRING_QR_MAX_ROUTES: () => PAIRING_QR_MAX_ROUTES,
  PAIRING_QR_VALIDITY_MS: () => PAIRING_QR_VALIDITY_MS,
  PAIRING_QR_VERSION: () => PAIRING_QR_VERSION,
  PEER_REFUSAL_REASONS: () => PEER_REFUSAL_REASONS,
  PEER_SHARING_CATEGORY_IDS: () => PEER_SHARING_CATEGORY_IDS,
  PEER_SHARING_STATE_CHANNEL: () => PEER_SHARING_STATE_CHANNEL,
  PERSONAL_MESH_DEVICE_CAP: () => PERSONAL_MESH_DEVICE_CAP,
  PERSONAL_MESH_ENTITLEMENT_REVALIDATION_INTERVAL_MS: () => PERSONAL_MESH_ENTITLEMENT_REVALIDATION_INTERVAL_MS,
  PERSONAL_MESH_GOSSIP_CHANNEL: () => PERSONAL_MESH_GOSSIP_CHANNEL,
  PERSONAL_MESH_GOSSIP_DEDUPE_LIMIT: () => PERSONAL_MESH_GOSSIP_DEDUPE_LIMIT,
  PERSONAL_MESH_GOSSIP_DEDUPE_MS: () => PERSONAL_MESH_GOSSIP_DEDUPE_MS,
  PERSONAL_MESH_GOSSIP_VERSION: () => PERSONAL_MESH_GOSSIP_VERSION,
  PORTABLE_MESSAGE_CONTEXT_KEYS: () => PORTABLE_MESSAGE_CONTEXT_KEYS,
  PORTABLE_MODEL_ENGINES: () => PORTABLE_MODEL_ENGINES,
  PROMPT_ENHANCEMENT_REASONING_LABEL: () => PROMPT_ENHANCEMENT_REASONING_LABEL,
  PROMPT_ENHANCEMENT_STATUS: () => PROMPT_ENHANCEMENT_STATUS,
  PROTOCOL_VERSION: () => PROTOCOL_VERSION,
  PairingAttemptError: () => PairingAttemptError,
  PairingEntitlementCoordinator: () => PairingEntitlementCoordinator,
  PeerLinkService: () => PeerLinkService,
  PeerSharingStateExchange: () => PeerSharingStateExchange,
  PersistentPairingCode: () => PersistentPairingCode,
  PersonalMeshCapacityCoordinator: () => PersonalMeshCapacityCoordinator,
  PersonalMeshDeviceEvictionCoordinator: () => PersonalMeshDeviceEvictionCoordinator,
  PersonalMeshEntitlementError: () => PersonalMeshEntitlementError,
  PersonalMeshGossipCoordinator: () => PersonalMeshGossipCoordinator,
  PersonalMeshReconciliationCoordinator: () => PersonalMeshReconciliationCoordinator,
  PersonalMeshRegistrationCoordinator: () => PersonalMeshRegistrationCoordinator,
  REASONING_DELIMITERS: () => REASONING_DELIMITERS,
  REMOVE_WINS_ENTITIES: () => REMOVE_WINS_ENTITIES,
  SHARED_FILE_ENTITY: () => SHARED_FILE_ENTITY,
  SHARED_FILE_FORWARDING_VERSION: () => SHARED_FILE_FORWARDING_VERSION,
  SHARED_FILE_KINDS: () => SHARED_FILE_KINDS,
  SHARED_FILE_MAX_METADATA_JSON_BYTES: () => SHARED_FILE_MAX_METADATA_JSON_BYTES,
  SHARED_FILE_METADATA_VERSION: () => SHARED_FILE_METADATA_VERSION,
  SHARED_FILE_MIME: () => SHARED_FILE_MIME,
  SHARED_FILE_PREVIEW_HEIGHT: () => SHARED_FILE_PREVIEW_HEIGHT,
  SHARED_FILE_PREVIEW_WIDTH: () => SHARED_FILE_PREVIEW_WIDTH,
  SHARED_FILE_REPAIR_CHANNEL: () => SHARED_FILE_REPAIR_CHANNEL,
  SHARED_FILE_REPAIR_VERSION: () => SHARED_FILE_REPAIR_VERSION,
  SHARED_FILE_TEXT_PREVIEW_BYTES: () => SHARED_FILE_TEXT_PREVIEW_BYTES,
  STATE_APP_ENVELOPE_RESERVE_BYTES: () => STATE_APP_ENVELOPE_RESERVE_BYTES,
  SYNC_ACTIVITY_FILTERS: () => SYNC_ACTIVITY_FILTERS,
  SYNC_ACTIVITY_TYPE_FILTERS: () => SYNC_ACTIVITY_TYPE_FILTERS,
  SYNC_AMBIENT_SOURCE_DEFINITIONS: () => SYNC_AMBIENT_SOURCE_DEFINITIONS,
  SYNC_CONFIGURABLE_RECEIVE_CATEGORIES: () => SYNC_CONFIGURABLE_RECEIVE_CATEGORIES,
  SYNC_FILES_LIBRARY_COPY: () => SYNC_FILES_LIBRARY_COPY,
  SYNC_FILE_DIRECTION_FILTERS: () => SYNC_FILE_DIRECTION_FILTERS,
  SYNC_FILE_FILTERS: () => SYNC_FILE_FILTERS,
  SYNC_FILE_KINDS: () => SYNC_FILE_KINDS,
  SYNC_FILE_VIEW_MODES: () => SYNC_FILE_VIEW_MODES,
  SYNC_RECEIVE_CATEGORIES: () => SYNC_RECEIVE_CATEGORIES,
  SYNC_RELEASE_WORKSPACE_CATEGORIES: () => SYNC_RELEASE_WORKSPACE_CATEGORIES,
  SYNC_SHARING_SETTINGS_COPY: () => SYNC_SHARING_SETTINGS_COPY,
  SYNC_WRITING_WORKSPACE_CATEGORY: () => SYNC_WRITING_WORKSPACE_CATEGORY,
  SharedFileDelivery: () => SharedFileDelivery,
  SharedFilePeerSelector: () => SharedFilePeerSelector,
  SharedFileRepairCoordinator: () => SharedFileRepairCoordinator,
  SharedFileRepairScheduler: () => SharedFileRepairScheduler,
  SharedFileSync: () => SharedFileSync,
  StateSync: () => StateSync,
  SyncEngine: () => SyncEngine,
  TASK_CONTROL_ENTITY: () => TASK_CONTROL_ENTITY,
  TASK_CONTROL_KINDS: () => TASK_CONTROL_KINDS,
  TASK_CONTROL_OUTCOMES: () => TASK_CONTROL_OUTCOMES,
  TASK_FAILURE_RECOVERY_ACTIONS: () => TASK_FAILURE_RECOVERY_ACTIONS,
  TASK_FRAME_MIME_TYPES: () => TASK_FRAME_MIME_TYPES,
  TASK_GUIDANCE_CHANNEL: () => TASK_GUIDANCE_CHANNEL,
  TASK_LAUNCH_ENTITY: () => TASK_LAUNCH_ENTITY,
  TASK_ORIGIN_META_KEY: () => TASK_ORIGIN_META_KEY,
  TASK_RUN_ENTITY: () => TASK_RUN_ENTITY,
  TASK_RUN_KINDS: () => TASK_RUN_KINDS,
  TASK_RUN_PHASES: () => TASK_RUN_PHASES,
  TASK_RUN_STATUSES: () => TASK_RUN_STATUSES,
  TASK_TOOL_NAME_BY_KIND: () => TASK_TOOL_NAME_BY_KIND,
  TASK_VISUAL_STEP_ENTITY: () => TASK_VISUAL_STEP_ENTITY,
  TASK_VISUAL_STEP_RESULT_STATUSES: () => TASK_VISUAL_STEP_RESULT_STATUSES,
  THREAD_ROOT: () => THREAD_ROOT,
  TOOL_CALL_CLOSERS: () => TOOL_CALL_CLOSERS,
  TOOL_CALL_OPENERS: () => TOOL_CALL_OPENERS,
  TXT_ADDRESS: () => TXT_ADDRESS,
  TXT_CAPABILITIES: () => TXT_CAPABILITIES,
  TXT_DEVICE_ID: () => TXT_DEVICE_ID,
  TXT_DEVICE_NAME: () => TXT_DEVICE_NAME,
  TXT_PLATFORM: () => TXT_PLATFORM,
  TXT_VERSION: () => TXT_VERSION,
  TransferSinkRegistry: () => TransferSinkRegistry,
  UNKNOWN_PAIRED_DEVICE_NAME: () => UNKNOWN_PAIRED_DEVICE_NAME,
  VAULT_CHANNEL: () => VAULT_CHANNEL,
  VAULT_SNAPSHOT_KEY_BYTES: () => VAULT_SNAPSHOT_KEY_BYTES,
  VAULT_SYNC_BATCH_BYTES: () => VAULT_SYNC_BATCH_BYTES,
  VAULT_SYNC_CATEGORY_ID: () => VAULT_SYNC_CATEGORY_ID,
  VAULT_SYNC_IDENTITY_FIELDS: () => VAULT_SYNC_IDENTITY_FIELDS,
  VAULT_SYNC_ITEM_KINDS: () => VAULT_SYNC_ITEM_KINDS,
  VAULT_SYNC_MAX_FUTURE_SKEW_MS: () => VAULT_SYNC_MAX_FUTURE_SKEW_MS,
  VAULT_SYNC_MAX_LIST: () => VAULT_SYNC_MAX_LIST,
  VAULT_SYNC_MAX_STRING: () => VAULT_SYNC_MAX_STRING,
  VERSION: () => VERSION2,
  VIDEO_MODEL_ENGINE: () => VIDEO_MODEL_ENGINE,
  VaultSyncCoordinator: () => VaultSyncCoordinator,
  WIRE_TIMESTAMP_FIELDS: () => WIRE_TIMESTAMP_FIELDS,
  WRITING_LEARNED_ENTITY: () => WRITING_LEARNED_ENTITY,
  WRITING_PREFERENCE_ENTITY: () => WRITING_PREFERENCE_ENTITY,
  WRITING_STYLE_GUIDE_ENTITY: () => WRITING_STYLE_GUIDE_ENTITY,
  WRITING_STYLE_GUIDE_MIME: () => WRITING_STYLE_GUIDE_MIME,
  WRITING_STYLE_GUIDE_VAULT_ID: () => WRITING_STYLE_GUIDE_VAULT_ID,
  WRITING_SYNCED_PREFERENCES: () => WRITING_SYNCED_PREFERENCES,
  WRITING_SYNCED_REWRITE_MODES: () => WRITING_SYNCED_REWRITE_MODES,
  XML_TOOL_CALL_FUNCTION_MARKER: () => XML_TOOL_CALL_FUNCTION_MARKER,
  XML_TOOL_CALL_PARAMETER_MARKER: () => XML_TOOL_CALL_PARAMETER_MARKER,
  acceptsIncoming: () => acceptsIncoming,
  acceptsSyncedTaskRunOrigin: () => acceptsSyncedTaskRunOrigin,
  acceptsSyncedTaskStateOp: () => acceptsSyncedTaskStateOp,
  acceptsSyncedTaskVisualStepOrigin: () => acceptsSyncedTaskVisualStepOrigin,
  activationFailureFromEntitlementError: () => activationFailureFromEntitlementError,
  activityCapabilities: () => activityCapabilities,
  admitAmbientDirectoryCandidate: () => admitAmbientDirectoryCandidate,
  admitClipboardHistoryRecord: () => admitClipboardHistoryRecord,
  admitInboundOps: () => admitInboundOps,
  admitPairingEntitlementCredential: () => admitPairingEntitlementCredential,
  admitPersonalMeshRegistryChangedMessage: () => admitPersonalMeshRegistryChangedMessage,
  admitPersonalMeshRoutesAnnouncedMessage: () => admitPersonalMeshRoutesAnnouncedMessage,
  advanceSyncedActionApproval: () => advanceSyncedActionApproval,
  advertisableAddress: () => advertisableAddress,
  allowedAutomationTaskControls: () => import_automation.allowedAutomationTaskControls,
  ambientDeliveryAllowsCancel: () => ambientDeliveryAllowsCancel,
  ambientDeliveryAllowsDismiss: () => ambientDeliveryAllowsDismiss,
  ambientDeliveryAllowsRepair: () => ambientDeliveryAllowsRepair,
  ambientDeliveryAllowsRetry: () => ambientDeliveryAllowsRetry,
  ambientDeliveryCapabilities: () => ambientDeliveryCapabilities,
  ambientDeliverySettled: () => ambientDeliverySettled,
  ambientDirectoryContentKey: () => ambientDirectoryContentKey,
  ambientDirectorySourceKey: () => ambientDirectorySourceKey,
  appendPlace: () => appendPlace,
  attachmentKindFor: () => attachmentKindFor,
  attachmentRendersFromPath: () => attachmentRendersFromPath,
  automationTaskControlLabel: () => import_automation.automationTaskControlLabel,
  automationTaskKindBadgeLabel: () => import_automation.automationTaskKindBadgeLabel,
  automationTaskKindLabel: () => import_automation.automationTaskKindLabel,
  automationTaskStatusLabel: () => import_automation.automationTaskStatusLabel,
  blobFrameAad: () => blobFrameAad,
  blobFrameCount: () => blobFrameCount,
  blobFrameLength: () => blobFrameLength,
  blobFrameNonce: () => blobFrameNonce,
  blobKeyBase64: () => blobKeyBase64,
  blobResumeOffset: () => blobResumeOffset,
  blobSealedLength: () => blobSealedLength,
  calculateChecksum: () => calculateChecksum,
  calculateProgress: () => calculateProgress,
  canonicalSharedFileMetadataJson: () => canonicalSharedFileMetadataJson,
  canonicalVaultSyncItem: () => canonicalVaultSyncItem,
  categoryShowsInActivity: () => categoryShowsInActivity,
  chatListPreviewLine: () => chatListPreviewLine,
  chatPreviewPlainText: () => chatPreviewPlainText,
  chatQueueHeld: () => chatQueueHeld,
  chatQueueHoldAfter: () => chatQueueHoldAfter,
  chatStreamPhaseFor: () => chatStreamPhaseFor,
  chatStreamPhaseIsStatus: () => chatStreamPhaseIsStatus,
  chatStreamPhaseLabel: () => chatStreamPhaseLabel,
  chatStreamPreviewExpired: () => chatStreamPreviewExpired,
  chatStreamPreviewHasMessageBody: () => chatStreamPreviewHasMessageBody,
  chatStreamPreviewRows: () => chatStreamPreviewRows,
  chatThread: () => chatThread,
  checksumFromSha512Hex: () => checksumFromSha512Hex,
  chunkFile: () => chunkFile,
  classifyAmbientDocument: () => classifyAmbientDocument,
  clipboardTextByteLength: () => clipboardTextByteLength,
  codeAuthenticator: () => codeAuthenticator,
  compareVaultSyncRecords: () => compareVaultSyncRecords,
  compareVaultSyncStamps: () => compareVaultSyncStamps,
  completeChatStreamTool: () => completeChatStreamTool,
  completedTransferKey: () => completedTransferKey,
  connectableHost: () => connectableHost,
  contentAlreadyDelivered: () => contentAlreadyDelivered,
  controlledFileActivityId: () => controlledFileActivityId,
  controlledFileSyncStatus: () => controlledFileSyncStatus,
  controlledFileTrace: () => controlledFileTrace,
  controlledFileTraceLine: () => controlledFileTraceLine,
  copyClipboardHistoryRecord: () => copyClipboardHistoryRecord,
  countOps: () => countOps,
  createAppMessage: () => createAppMessage,
  createAppliedWinnerCheckpointStore: () => createAppliedWinnerCheckpointStore,
  createBlobMaterial: () => createBlobMaterial,
  createChallengeResponse: () => createChallengeResponse,
  createClipboardTextMessage: () => createClipboardTextMessage,
  createDiscoveredDevice: () => createDiscoveredDevice,
  createEncryptedFrame: () => createEncryptedFrame,
  createEncryptedTextMessage: () => createEncryptedTextMessage,
  createErrorMessage: () => createErrorMessage,
  createFileAccept: () => createFileAccept,
  createFileAcceptHttp: () => createFileAcceptHttp,
  createFileAck: () => createFileAck,
  createFileChunk: () => createFileChunk,
  createFileChunkFromBase64: () => createFileChunkFromBase64,
  createFileComplete: () => createFileComplete,
  createFileCompleteStreaming: () => createFileCompleteStreaming,
  createFileReject: () => createFileReject,
  createFileRequest: () => createFileRequest,
  createFileRequestHttp: () => createFileRequestHttp,
  createFileRequestStreaming: () => createFileRequestStreaming,
  createFileTransfer: () => createFileTransfer,
  createHello: () => createHello,
  createKnowledgeDocumentFollowerSink: () => createKnowledgeDocumentFollowerSink,
  createKnowledgeDocumentStateFields: () => createKnowledgeDocumentStateFields,
  createKnowledgeDocumentTransferMetadata: () => createKnowledgeDocumentTransferMetadata,
  createMeshAdmissionResolver: () => createMeshAdmissionResolver,
  createNoteFileStateFields: () => createNoteFileStateFields,
  createNoteFileTransferMetadata: () => createNoteFileTransferMetadata,
  createNoteVaultNotice: () => createNoteVaultNotice,
  createPairAck: () => createPairAck,
  createPairChallenge: () => createPairChallenge,
  createPairComplete: () => createPairComplete,
  createPairConfirm: () => createPairConfirm,
  createPairReject: () => createPairReject,
  createPairRequest: () => createPairRequest,
  createPairResponse: () => createPairResponse,
  createPairedDevice: () => createPairedDevice,
  createPairingCode: () => createPairingCode,
  createPairingEphemeralIdentity: () => createPairingEphemeralIdentity,
  createPairingState: () => createPairingState,
  createPeerSharingState: () => createPeerSharingState,
  createPingMessage: () => createPingMessage,
  createPongMessage: () => createPongMessage,
  createRecordProvenance: () => createRecordProvenance,
  createSharedFileDescriptor: () => createSharedFileDescriptor,
  createSharedFileStateFields: () => createSharedFileStateFields,
  createSharedFileTransferMetadata: () => createSharedFileTransferMetadata,
  createSyncFileNotificationTarget: () => createSyncFileNotificationTarget,
  createTextMessage: () => createTextMessage,
  createTextTransfer: () => createTextTransfer,
  createTxtRecord: () => createTxtRecord,
  createVaultSnapshotKey: () => createVaultSnapshotKey,
  createVaultSyncItemsMessages: () => createVaultSyncItemsMessages,
  createVaultSyncManifest: () => createVaultSyncManifest,
  createWritingLearnedFields: () => createWritingLearnedFields,
  createWritingPreferenceFields: () => createWritingPreferenceFields,
  createWritingStyleGuideStateFields: () => createWritingStyleGuideStateFields,
  createWritingStyleGuideSync: () => createWritingStyleGuideSync,
  createWritingStyleGuideTransferMetadata: () => createWritingStyleGuideTransferMetadata,
  decideAmbientShares: () => decideAmbientShares,
  decideExplicitShare: () => decideExplicitShare,
  decideMeshAdmission: () => decideMeshAdmission,
  decideSyncedActionApproval: () => decideSyncedActionApproval,
  decodeBase64: () => decodeBase64,
  decodeFrameBody: () => decodeFrameBody,
  decodeUTF8: () => decodeUTF8,
  decrypt: () => decrypt,
  decryptMessage: () => decryptMessage,
  decryptTextMessage: () => decryptTextMessage,
  decryptToString: () => decryptToString,
  deriveBlobKey: () => deriveBlobKey,
  deriveKey: () => deriveKey,
  deriveLegacyMembershipId: () => deriveLegacyMembershipId,
  deriveMembershipRevocationSecret: () => deriveMembershipRevocationSecret,
  deriveMeshAdmissionSecret: () => deriveMeshAdmissionSecret,
  derivePairingEntitlementChannelKey: () => derivePairingEntitlementChannelKey,
  derivePairingV2KeyMaterial: () => derivePairingV2KeyMaterial,
  deriveSharedSecret: () => deriveSharedSecret,
  describeAttachment: () => describeAttachment,
  describeGeneratedImage: () => describeGeneratedImage,
  describeGeneratedVideo: () => describeGeneratedVideo,
  deserializeMessage: () => deserializeMessage,
  devicePlatformFromNode: () => devicePlatformFromNode,
  durableControlLog: () => durableControlLog,
  effectiveDiscoverable: () => effectiveDiscoverable,
  effectivePeerLimit: () => effectivePeerLimit,
  emptyAmbientSharePolicy: () => emptyAmbientSharePolicy,
  encodeBase64: () => encodeBase64,
  encodeEncryptedFrame: () => encodeEncryptedFrame,
  encodePairingEntitlementFrame: () => encodePairingEntitlementFrame,
  encodePairingQrPayload: () => encodePairingQrPayload,
  encodePlaintextFrame: () => encodePlaintextFrame,
  encodeUTF8: () => encodeUTF8,
  encrypt: () => encrypt,
  encryptMessage: () => encryptMessage,
  fileActivitySyncId: () => fileActivitySyncId,
  filterStaleDevices: () => filterStaleDevices,
  flattenTraceDetail: () => flattenTraceDetail,
  forgetDeviceReceiveRule: () => forgetDeviceReceiveRule,
  forgetOps: () => forgetOps,
  formatDuration: () => formatDuration,
  formatEta: () => formatEta,
  formatFileSize: () => formatFileSize,
  formatPairingCode: () => formatPairingCode,
  formatPairingCodeInput: () => formatPairingCodeInput,
  formatProgressInfo: () => formatProgressInfo,
  formatTransferSpeed: () => formatTransferSpeed,
  gatewayDeviceKeyName: () => gatewayDeviceKeyName,
  generateChallenge: () => generateChallenge,
  generateDeviceId: () => generateDeviceId,
  generateMessageId: () => generateMessageId,
  generatedImageMetadataJson: () => generatedImageMetadataJson,
  generatedVideoMetadataJson: () => generatedVideoMetadataJson,
  getMessageLength: () => getMessageLength,
  getMimeType: () => getMimeType,
  getPairedDevice: () => getPairedDevice,
  groupModelTransferItems: () => groupModelTransferItems,
  handlePairingMessage: () => handlePairingMessage,
  hasProAccess: () => hasProAccess,
  incomingFileQueueRow: () => incomingFileQueueRow,
  initialPeerLink: () => initialPeerLink,
  isAmbientShareOfflineBehavior: () => isAmbientShareOfflineBehavior,
  isAutomationTaskTerminal: () => import_automation.isAutomationTaskTerminal,
  isBlobNonce: () => isBlobNonce,
  isBlobOffset: () => isBlobOffset,
  isBlobToken: () => isBlobToken,
  isChatStreamFrame: () => isChatStreamFrame,
  isClipboardAckMessage: () => isClipboardAckMessage,
  isClipboardHistoryRecord: () => isClipboardHistoryRecord,
  isClipboardPendingDelivery: () => isClipboardPendingDelivery,
  isClipboardRecordId: () => isClipboardRecordId,
  isClipboardSyncMessage: () => isClipboardSyncMessage,
  isClipboardTextMessage: () => isClipboardTextMessage,
  isClipboardUnixTimestamp: () => isClipboardUnixTimestamp,
  isDestructiveFileDecision: () => isDestructiveFileDecision,
  isDeviceStale: () => isDeviceStale,
  isDialableAddress: () => isDialableAddress,
  isDialableBlobUrl: () => isDialableBlobUrl,
  isDialableRemoteHost: () => isDialableRemoteHost,
  isFileTransferInFlight: () => isFileTransferInFlight,
  isGatewayAccessGrant: () => isGatewayAccessGrant,
  isGeneratedVideoFile: () => isGeneratedVideoFile,
  isModelTransferActive: () => isModelTransferActive,
  isModelTransferMime: () => isModelTransferMime,
  isPaired: () => isPaired,
  isPairingAttemptActive: () => isPairingAttemptActive,
  isPortableSharedFile: () => isPortableSharedFile,
  isPromptEnhancementReasoningLabel: () => isPromptEnhancementReasoningLabel,
  isPromptEnhancementStatus: () => isPromptEnhancementStatus,
  isRecordProvenance: () => isRecordProvenance,
  isRuntimeOnlyMessage: () => isRuntimeOnlyMessage,
  isSafeVaultPath: () => isSafeVaultPath,
  isSupportingChatContext: () => isSupportingChatContext,
  isSyncDeviceReachable: () => isSyncDeviceReachable,
  isSyncedTaskToolName: () => isSyncedTaskToolName,
  isTerminalActivityStatus: () => isTerminalActivityStatus,
  isTerminalTransferRecord: () => isTerminalTransferRecord,
  isUnclaimedSeat: () => isUnclaimedSeat,
  isVaultSyncDeviceOnly: () => isVaultSyncDeviceOnly,
  isVaultSyncId: () => isVaultSyncId,
  isWritingStyleGuidePath: () => isWritingStyleGuidePath,
  keepWithinLimit: () => keepWithinLimit,
  knowledgeDocumentActivityId: () => knowledgeDocumentActivityId,
  knowledgeDocumentAssociationDrift: () => knowledgeDocumentAssociationDrift,
  knowledgeDocumentControlMismatches: () => knowledgeDocumentControlMismatches,
  knowledgeDocumentIdentityMismatches: () => knowledgeDocumentIdentityMismatches,
  knowledgeDocumentMetadataMatchesControl: () => knowledgeDocumentMetadataMatchesControl,
  loadOpWatermarks: () => loadOpWatermarks,
  loadOps: () => loadOps,
  loadWinningOps: () => loadWinningOps,
  markQueuedSendNow: () => markQueuedSendNow,
  matchesSyncQuery: () => matchesSyncQuery,
  maxPartialTagSuffix: () => maxPartialTagSuffix,
  mergeAuthenticatedEndpointFacts: () => mergeAuthenticatedEndpointFacts,
  mergeSyncedMessageContext: () => mergeSyncedMessageContext,
  mergeVaultSyncRecords: () => mergeVaultSyncRecords,
  meshAuthenticator: () => meshAuthenticator,
  meshNetworkKey: () => meshNetworkKey,
  migrateOpStore: () => migrateOpStore,
  migrateOpsIntoSqlite: () => migrateOpsIntoSqlite,
  modelPackageAttemptId: () => modelPackageAttemptId,
  modelPackageBytes: () => modelPackageBytes,
  modelPackageIdentity: () => modelPackageIdentity,
  modelPackageIsComplete: () => modelPackageIsComplete,
  modelPackagePhase: () => modelPackagePhase,
  modelPackageReceiveContext: () => modelPackageReceiveContext,
  modelTransferBlocker: () => modelTransferBlocker,
  modelTransferCategory: () => modelTransferCategory,
  modelTransferManifestFileError: () => modelTransferManifestFileError,
  modelTransferMatchesModel: () => modelTransferMatchesModel,
  modelTransferPercent: () => modelTransferPercent,
  modelTransferStatusLine: () => modelTransferStatusLine,
  neighbourVersion: () => neighbourVersion,
  newVaultSyncId: () => newVaultSyncId,
  nextUnfinishedFile: () => nextUnfinishedFile,
  normalizeAmbientOfflineBehavior: () => normalizeAmbientOfflineBehavior,
  normalizePairingFailure: () => normalizePairingFailure,
  normalizeReceivePolicy: () => normalizeReceivePolicy,
  normalizeWireTimestamps: () => normalizeWireTimestamps,
  noteConflictCopyPath: () => noteConflictCopyPath,
  noteFileActivityId: () => noteFileActivityId,
  noteFileControlMismatches: () => noteFileControlMismatches,
  noteFileMetadataMatchesControl: () => noteFileMetadataMatchesControl,
  ogamModelTransferBlocker: () => ogamModelTransferBlocker,
  openVaultSnapshot: () => openVaultSnapshot,
  orphanedDeliveries: () => orphanedDeliveries,
  outgoingFileQueueRow: () => outgoingFileQueueRow,
  pairingAllowed: () => pairingAllowed,
  pairingFailureMessage: () => pairingFailureMessage,
  parentForNext: () => parentForNext,
  parentOfVersion: () => parentOfVersion,
  parseAmbientDeliveryStatus: () => parseAmbientDeliveryStatus,
  parseBlobEndpoint: () => parseBlobEndpoint,
  parseChatModelOutput: () => parseChatModelOutput,
  parseChatThinkingContent: () => parseChatThinkingContent,
  parseCompletedTransferRecord: () => parseCompletedTransferRecord,
  parseEncryptedFrame: () => parseEncryptedFrame,
  parseGatewayAccessMessage: () => parseGatewayAccessMessage,
  parseKnowledgeDocumentControl: () => parseKnowledgeDocumentControl,
  parseKnowledgeDocumentTransferMetadata: () => parseKnowledgeDocumentTransferMetadata,
  parseModelTransferMetadata: () => parseModelTransferMetadata,
  parseNoteFileControl: () => parseNoteFileControl,
  parseNoteFileTransferMetadata: () => parseNoteFileTransferMetadata,
  parseNoteFileTransferMetadataFor: () => parseNoteFileTransferMetadataFor,
  parseNoteVaultNotice: () => parseNoteVaultNotice,
  parsePairingCode: () => parsePairingCode,
  parsePairingQrPayload: () => parsePairingQrPayload,
  parsePeerRefusalReason: () => parsePeerRefusalReason,
  parsePeerSharingState: () => parsePeerSharingState,
  parsePrivateNetworkHost: () => parsePrivateNetworkHost,
  parseSharedFileControl: () => parseSharedFileControl,
  parseSharedFileTransferMetadata: () => parseSharedFileTransferMetadata,
  parseSyncFileNotificationTarget: () => parseSyncFileNotificationTarget,
  parseSyncPort: () => parseSyncPort,
  parseSyncedActionApproval: () => parseSyncedActionApproval,
  parseSyncedMessageContext: () => parseSyncedMessageContext,
  parseSyncedTaskControl: () => parseSyncedTaskControl,
  parseSyncedTaskLaunch: () => parseSyncedTaskLaunch,
  parseSyncedTaskRun: () => parseSyncedTaskRun,
  parseSyncedTaskVisualStep: () => parseSyncedTaskVisualStep,
  parseTaskGuidanceRequest: () => parseTaskGuidanceRequest,
  parseTaskGuidanceResult: () => parseTaskGuidanceResult,
  parseTaskOriginMetadata: () => parseTaskOriginMetadata,
  parseToolRevokeMessage: () => parseToolRevokeMessage,
  parseTxtRecord: () => parseTxtRecord,
  parseVaultSyncItem: () => parseVaultSyncItem,
  parseVaultSyncMessage: () => parseVaultSyncMessage,
  parseVaultSyncRecord: () => parseVaultSyncRecord,
  parseWireTimestamp: () => parseWireTimestamp,
  parseWritingLearned: () => parseWritingLearned,
  parseWritingPreference: () => parseWritingPreference,
  parseWritingStyleGuideTransferMetadata: () => parseWritingStyleGuideTransferMetadata,
  partialTagSuffix: () => partialTagSuffix,
  peerLinkAction: () => peerLinkAction,
  peerLinkStatus: () => peerLinkStatus,
  peerRefusalLine: () => peerRefusalLine,
  peerRefusalReason: () => peerRefusalReason,
  peerSharingCategoryLabel: () => peerSharingCategoryLabel,
  persistOp: () => persistOp,
  personalMeshDeviceCap: () => personalMeshDeviceCap,
  personalMeshEntitlementErrorMessage: () => personalMeshEntitlementErrorMessage,
  personalMeshEvictionOrder: () => personalMeshEvictionOrder,
  personalMeshFallbackDeviceName: () => personalMeshFallbackDeviceName,
  personalMeshPolicy: () => personalMeshPolicy,
  planDesktopVaultJoin: () => planDesktopVaultJoin,
  planNoteRevision: () => planNoteRevision,
  planNoteVaultFollow: () => planNoteVaultFollow,
  platformTransferBlocker: () => platformTransferBlocker,
  preprocessChatMarkdown: () => preprocessChatMarkdown,
  privateNetworkConnectionFailureMessage: () => privateNetworkConnectionFailureMessage,
  projectClipboardHistory: () => projectClipboardHistory,
  projectExplicitFileShare: () => projectExplicitFileShare,
  projectMembershipEvictionConfirmation: () => projectMembershipEvictionConfirmation,
  projectMembershipRevocationCopy: () => projectMembershipRevocationCopy,
  projectModelTransfers: () => projectModelTransfers,
  projectPairingAttemptActions: () => projectPairingAttemptActions,
  projectPairingAttemptCopy: () => projectPairingAttemptCopy,
  projectPairingEntitlementClaim: () => projectPairingEntitlementClaim,
  projectPairingQrRoutes: () => projectPairingQrRoutes,
  projectPersonalMeshActivationFailure: () => projectPersonalMeshActivationFailure,
  projectSharedFilePreview: () => projectSharedFilePreview,
  projectSyncActivity: () => projectSyncActivity,
  projectSyncCategoryHeader: () => projectSyncCategoryHeader,
  projectSyncControlCenter: () => projectSyncControlCenter,
  projectSyncDiscoverabilityHealth: () => projectSyncDiscoverabilityHealth,
  projectSyncFileNotifications: () => projectSyncFileNotifications,
  projectSyncFiles: () => projectSyncFiles,
  projectSyncReceiving: () => projectSyncReceiving,
  projectSyncSharing: () => projectSyncSharing,
  projectSyncSharingApprovalResult: () => projectSyncSharingApprovalResult,
  projectSyncSharingApprovals: () => projectSyncSharingApprovals,
  projectSyncedMessageTurn: () => projectSyncedMessageTurn,
  putVaultSyncRecords: () => putVaultSyncRecords,
  queueActivityFacts: () => queueActivityFacts,
  queueActivityFactsWithProgress: () => queueActivityFactsWithProgress,
  queueItemCapabilities: () => queueItemCapabilities,
  queueItemShowsInActivity: () => queueItemShowsInActivity,
  queuedCountByDevice: () => queuedCountByDevice,
  readGatewayComputerId: () => readGatewayComputerId,
  readGeneratedImageMetadata: () => readGeneratedImageMetadata,
  readGeneratedVideoMetadata: () => readGeneratedVideoMetadata,
  reassembleChunks: () => reassembleChunks,
  receiveCategoriesCoverEveryFileKind: () => receiveCategoriesCoverEveryFileKind,
  receiveCategoryForEntity: () => receiveCategoryForEntity,
  receiveCategoryForSharedFileKind: () => receiveCategoryForSharedFileKind,
  receiveCategoryForTransfer: () => receiveCategoryForTransfer,
  receivedMeshContentAlreadyKnown: () => receivedMeshContentAlreadyKnown,
  receivedMeshFile: () => receivedMeshFile,
  reconnectDelayMs: () => reconnectDelayMs,
  reducePeerLink: () => reducePeerLink,
  removeDevice: () => removeDevice,
  removePairedDevice: () => removePairedDevice,
  requirePairingCode: () => requirePairingCode,
  resolveAmbientDocumentKinds: () => resolveAmbientDocumentKinds,
  resolveAmbientShareRule: () => resolveAmbientShareRule,
  resolvePairingEntitlement: () => resolvePairingEntitlement,
  safeChatExternalUrl: () => safeChatExternalUrl,
  sameSharedFileContentPlacement: () => sameSharedFileContentPlacement,
  sameStateFields: () => sameStateFields,
  scoreVaultSearch: () => scoreVaultSearch,
  sealVaultSnapshot: () => sealVaultSnapshot,
  searchVault: () => searchVault,
  selectOldestPersonalMeshInstallation: () => selectOldestPersonalMeshInstallation,
  serializeMessage: () => serializeMessage,
  serializeSyncedMessageContext: () => serializeSyncedMessageContext,
  setAmbientShareRule: () => setAmbientShareRule,
  setVaultSyncDeviceOnly: () => setVaultSyncDeviceOnly,
  sharedFileActivityId: () => sharedFileActivityId,
  sharedFileAssociationDrift: () => sharedFileAssociationDrift,
  sharedFileIdentityMismatches: () => sharedFileIdentityMismatches,
  sharedFileKindLabel: () => sharedFileKindLabel,
  sharedFileKindShowsInActivity: () => sharedFileKindShowsInActivity,
  sharedFileKindShowsInLibrary: () => sharedFileKindShowsInLibrary,
  sharedFileMetadataControlMismatches: () => sharedFileMetadataControlMismatches,
  sharedFileMetadataMatchesControl: () => sharedFileMetadataMatchesControl,
  sharedFileQueueKind: () => sharedFileQueueKind,
  sharedFileStateIsMaterialized: () => sharedFileStateIsMaterialized,
  shouldUseBlobChannel: () => shouldUseBlobChannel,
  sightingTxt: () => sightingTxt,
  splitInlineReasoning: () => splitInlineReasoning,
  stableClipboardTextHash: () => stableClipboardTextHash,
  startChatStreamTool: () => startChatStreamTool,
  stateOpsMessageEncodedBytes: () => stateOpsMessageEncodedBytes,
  stateSummaryBucket: () => stateSummaryBucket,
  stripChatControlTokens: () => stripChatControlTokens,
  stripChatReasoningProtocol: () => stripChatReasoningProtocol,
  subnetHosts: () => subnetHosts,
  supportsAppleProximity: () => supportsAppleProximity,
  sweepSubnets: () => sweepSubnets,
  syncFileCompletionNotificationId: () => syncFileCompletionNotificationId,
  syncRouteDisplay: () => syncRouteDisplay,
  syncSharedFileSendMode: () => syncSharedFileSendMode,
  syncWorkspaceEntitySendMode: () => syncWorkspaceEntitySendMode,
  syncedMessageContentText: () => syncedMessageContentText,
  syncedTaskVisualStepOwner: () => syncedTaskVisualStepOwner,
  takeNextQueued: () => takeNextQueued,
  taskOriginFromRequestMeta: () => taskOriginFromRequestMeta,
  taskRunKindForToolName: () => taskRunKindForToolName,
  taskVisualStepId: () => taskVisualStepId,
  threadBefore: () => threadBefore,
  threadParents: () => threadParents,
  toWireTimestamp: () => toWireTimestamp,
  updateDeviceList: () => updateDeviceList,
  updateLastConnected: () => updateLastConnected,
  validatePairingQrPayload: () => validatePairingQrPayload,
  validatePairingQrRoute: () => validatePairingQrRoute,
  vaultBase32Decode: () => vaultBase32Decode,
  vaultQueryWords: () => vaultQueryWords,
  vaultSyncIdsToSend: () => vaultSyncIdsToSend,
  vaultSyncItemSearchFields: () => vaultSyncItemSearchFields,
  vaultSyncManifestStamps: () => vaultSyncManifestStamps,
  vaultSyncSharedStamps: () => vaultSyncSharedStamps,
  vaultSyncStamp: () => vaultSyncStamp,
  vaultSyncTime: () => vaultSyncTime,
  vaultSyncWinners: () => vaultSyncWinners,
  vaultTotpCode: () => vaultTotpCode,
  verifyChallengeResponse: () => verifyChallengeResponse,
  verifyChecksum: () => verifyChecksum,
  verifyFileIntegrity: () => verifyFileIntegrity,
  verifyPairingV2Proof: () => verifyPairingV2Proof,
  videoModelManifest: () => videoModelManifest,
  visiblePairingAttempt: () => visiblePairingAttempt,
  watchLocalAddress: () => watchLocalAddress,
  wireTimestampMs: () => wireTimestampMs,
  withDeviceOptionalReceiving: () => withDeviceOptionalReceiving,
  withDeviceReceiveCategory: () => withDeviceReceiveCategory,
  withOptionalReceivingEnabled: () => withOptionalReceivingEnabled,
  withPrivateNetworkEndpoint: () => withPrivateNetworkEndpoint,
  withReceiveCategory: () => withReceiveCategory,
  writingLearnedEntityId: () => writingLearnedEntityId
});
module.exports = __toCommonJS(index_exports);

// src/types/index.ts
function devicePlatformFromNode(nodePlatform) {
  if (nodePlatform === "win32") return "windows";
  if (nodePlatform === "darwin") return "macos";
  return "linux";
}

// src/attachment-kind.ts
var EXTENSION_KINDS = /* @__PURE__ */ new Map([
  ["png", "image"],
  ["jpg", "image"],
  ["jpeg", "image"],
  ["gif", "image"],
  ["webp", "image"],
  ["heic", "image"],
  ["heif", "image"],
  ["bmp", "image"],
  ["tiff", "image"],
  ["pdf", "pdf"],
  ["docx", "docx"],
  ["doc", "docx"],
  ["m4a", "audio"],
  ["mp3", "audio"],
  ["wav", "audio"],
  ["aac", "audio"],
  ["ogg", "audio"],
  ["flac", "audio"],
  ["caf", "audio"],
  ["mp4", "video"],
  ["mov", "video"],
  ["m4v", "video"],
  ["webm", "video"],
  ["avi", "video"],
  ["mkv", "video"]
]);
var extensionOf = (fileName) => {
  if (!fileName) return void 0;
  const at = fileName.lastIndexOf(".");
  if (at < 0 || at === fileName.length - 1) return void 0;
  return fileName.slice(at + 1).toLowerCase();
};
var attachmentKindFor = ({
  fileName,
  mimeType
}) => {
  const mime = (mimeType ?? "").toLowerCase().trim();
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("video/")) return "video";
  if (mime === "application/pdf") return "pdf";
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || mime === "application/msword") {
    return "docx";
  }
  const byExtension = EXTENSION_KINDS.get(extensionOf(fileName) ?? "");
  if (byExtension) return byExtension;
  return "text";
};
var attachmentRendersFromPath = (kind) => kind !== "text";
var BADGES = {
  image: "image",
  pdf: "PDF",
  docx: "document",
  audio: "audio",
  video: "video",
  text: "text"
};
var RENDERERS = {
  image: "image",
  pdf: "document",
  docx: "document",
  audio: "audio",
  video: "video",
  text: "text"
};
var describeAttachment = ({
  fileName,
  mimeType,
  path,
  text: text5,
  recordedKind
}) => {
  const kind = recordedKind === "audio" ? "audio" : attachmentKindFor({ fileName, mimeType });
  const source = attachmentRendersFromPath(kind) ? "path" : "text";
  const viewable = source === "path" ? Boolean(path) : Boolean(text5);
  return { kind, badge: BADGES[kind], viewable, source, renderer: RENDERERS[kind] };
};

// src/crypto/index.ts
var import_tweetnacl = __toESM(require("tweetnacl"));
var import_js_sha512 = require("js-sha512");

// src/crypto/nacl-util.ts
var import_tweetnacl_util = __toESM(require("tweetnacl-util"));
var {
  decodeBase64,
  decodeUTF8,
  encodeBase64,
  encodeUTF8
} = import_tweetnacl_util.default;

// src/crypto/index.ts
var PBKDF2_ITERATIONS = 1e4;
var SALT_LENGTH = 16;
var KEY_LENGTH = 32;
function generateDeviceId() {
  const bytes = import_tweetnacl.default.randomBytes(16);
  return encodeBase64(bytes).replace(
    /[+/=]/g,
    (c) => c === "+" ? "-" : c === "/" ? "_" : ""
  );
}
function generateMessageId() {
  const bytes = import_tweetnacl.default.randomBytes(8);
  return encodeBase64(bytes).replace(
    /[+/=]/g,
    (c) => c === "+" ? "-" : c === "/" ? "_" : ""
  );
}
function deriveKey(passphrase, salt, iterations = PBKDF2_ITERATIONS) {
  const passphraseBytes = decodeUTF8(passphrase);
  const combined = new Uint8Array(passphraseBytes.length + salt.length);
  combined.set(passphraseBytes);
  combined.set(salt, passphraseBytes.length);
  let result = import_tweetnacl.default.hash(combined);
  for (let i = 1; i < iterations; i++) {
    result = import_tweetnacl.default.hash(result);
  }
  return result.slice(0, KEY_LENGTH);
}
function deriveSharedSecret(passphrase, deviceId1, deviceId2) {
  const sortedIds = [deviceId1, deviceId2].sort();
  const saltString = `${sortedIds[0]}:${sortedIds[1]}`;
  const salt = import_tweetnacl.default.hash(decodeUTF8(saltString)).slice(0, SALT_LENGTH);
  const key = deriveKey(passphrase, salt);
  return encodeBase64(key);
}
function deriveMembershipRevocationSecret(sharedSecret, membershipId) {
  const secretBytes = decodeBase64(sharedSecret);
  const contextBytes = decodeUTF8(`offgrid-membership-revocation-v1:${membershipId}`);
  const combined = new Uint8Array(secretBytes.length + contextBytes.length);
  combined.set(secretBytes);
  combined.set(contextBytes, secretBytes.length);
  return encodeBase64(import_tweetnacl.default.hash(combined).slice(0, KEY_LENGTH));
}
function deriveLegacyMembershipId(sharedSecret, localDeviceId, remoteDeviceId) {
  const sortedIds = [localDeviceId, remoteDeviceId].sort();
  const context = decodeUTF8(
    `offgrid-legacy-membership-v1:${sortedIds[0]}:${sortedIds[1]}:${sharedSecret}`
  );
  return encodeBase64(import_tweetnacl.default.hash(context).slice(0, 16)).replace(
    /[+/=]/g,
    (character) => character === "+" ? "-" : character === "/" ? "_" : ""
  );
}
function generateChallenge() {
  const bytes = import_tweetnacl.default.randomBytes(32);
  return encodeBase64(bytes);
}
function createChallengeResponse(challenge, sharedSecret) {
  const challengeBytes = decodeBase64(challenge);
  const secretBytes = decodeBase64(sharedSecret);
  const combined = new Uint8Array(challengeBytes.length + secretBytes.length);
  combined.set(challengeBytes);
  combined.set(secretBytes, challengeBytes.length);
  const hash = import_tweetnacl.default.hash(combined);
  return encodeBase64(hash.slice(0, 32));
}
function verifyChallengeResponse(challenge, response, sharedSecret) {
  const expectedResponse = createChallengeResponse(challenge, sharedSecret);
  return response === expectedResponse;
}
function encrypt(data, secretKey) {
  const keyBytes = decodeBase64(secretKey);
  const dataBytes = typeof data === "string" ? decodeUTF8(data) : data;
  const nonce = import_tweetnacl.default.randomBytes(import_tweetnacl.default.secretbox.nonceLength);
  const encrypted = import_tweetnacl.default.secretbox(dataBytes, nonce, keyBytes);
  return {
    encrypted: encodeBase64(encrypted),
    nonce: encodeBase64(nonce)
  };
}
function decrypt(encrypted, nonce, secretKey) {
  const keyBytes = decodeBase64(secretKey);
  const encryptedBytes = decodeBase64(encrypted);
  const nonceBytes = decodeBase64(nonce);
  const decrypted = import_tweetnacl.default.secretbox.open(encryptedBytes, nonceBytes, keyBytes);
  return decrypted;
}
function decryptToString(encrypted, nonce, secretKey) {
  const decrypted = decrypt(encrypted, nonce, secretKey);
  if (!decrypted) return null;
  return encodeUTF8(decrypted);
}
function calculateChecksum(data) {
  const hash = import_tweetnacl.default.hash(data);
  return encodeBase64(hash.slice(0, 16));
}
function verifyChecksum(data, checksum) {
  const calculated = calculateChecksum(data);
  return calculated === checksum;
}
function checksumFromSha512Hex(hex2) {
  const normalized = hex2.trim().toLowerCase();
  if (!/^[0-9a-f]{128}$/.test(normalized)) {
    throw new Error("a SHA-512 digest is 128 hex characters");
  }
  const first16 = new Uint8Array(16);
  for (let index = 0; index < 16; index += 1) {
    first16[index] = Number.parseInt(
      normalized.slice(index * 2, index * 2 + 2),
      16
    );
  }
  return encodeBase64(first16);
}
var IncrementalChecksum = class {
  hasher;
  constructor() {
    this.hasher = import_js_sha512.sha512.create();
  }
  /**
   * Feed a chunk of data into the hash
   */
  update(data) {
    this.hasher.update(data);
  }
  /**
   * Finalize and return checksum in the same format as calculateChecksum()
   * (base64 of first 16 bytes of SHA-512 digest)
   */
  digest() {
    const hashArray = this.hasher.array();
    const first16 = new Uint8Array(hashArray.slice(0, 16));
    return encodeBase64(first16);
  }
};

// src/discovery/address-rules.ts
function isLinkLocal(address) {
  return address.startsWith("169.254.") || address.toLowerCase().startsWith("fe80:");
}
function isUnspecified(address) {
  return address === "0.0.0.0" || address === "::";
}
function isNumericAddress(address) {
  return /^[0-9.]+$/.test(address) || address.includes(":");
}
function isIpv4(address) {
  return address.includes(".") && !address.includes(":");
}
function isVirtualInterface(name) {
  return name.startsWith("utun") || name.startsWith("tun") || name.startsWith("tap") || name.startsWith("bridge") || name.startsWith("awdl") || name.startsWith("llw") || name.startsWith("ap") || name.startsWith("vmnet") || name.startsWith("docker");
}

// src/discovery/connectable-host.ts
function connectableHost(svc, allowHostname = false) {
  const numeric = (svc.addresses ?? []).filter(
    (address) => isNumericAddress(address) && !isUnspecified(address)
  );
  const routable = numeric.filter((address) => !isLinkLocal(address));
  return routable.find(isIpv4) ?? routable[0] ?? // Only link-local left. Still worth a try - it is what an ad-hoc/AirDrop-style link looks like -
  // but only after every routable option has been ruled out.
  numeric.find(isIpv4) ?? numeric[0] ?? (svc.host && allowHostname ? svc.host : void 0);
}

// src/discovery/advertisable-address.ts
function advertisableAddress(candidates) {
  return candidates.find(
    (candidate) => !candidate.internal && !(candidate.interfaceName && isVirtualInterface(candidate.interfaceName)) && isNumericAddress(candidate.address) && isIpv4(candidate.address) && !isUnspecified(candidate.address) && !isLinkLocal(candidate.address)
  )?.address;
}

// src/discovery/local-address-watch.ts
var DEFAULT_LOCAL_ADDRESS_POLL_MS = 5e3;
function watchLocalAddress(options) {
  const intervalMs = options.intervalMs ?? DEFAULT_LOCAL_ADDRESS_POLL_MS;
  const start = options.setInterval ?? ((handler, ms) => setInterval(handler, ms));
  const stop = options.clearInterval ?? ((handle2) => clearInterval(handle2));
  let previous = options.read();
  const handle = start(() => {
    const next = options.read();
    if (next === previous) return;
    previous = next;
    options.onChanged(next);
  }, intervalMs);
  return () => stop(handle);
}

// src/discovery/index.ts
var MDNS_BARE_SERVICE_TYPE = "offgrid";
var MDNS_SERVICE_TYPE = `_${MDNS_BARE_SERVICE_TYPE}._tcp`;
var MDNS_SERVICE_NAME = "Off Grid";
var MDNS_DOMAIN = "local";
var TXT_DEVICE_ID = "id";
var TXT_DEVICE_NAME = "name";
var TXT_PLATFORM = "platform";
var TXT_VERSION = "version";
var TXT_CAPABILITIES = "caps";
var TXT_ADDRESS = "addr";
function createTxtRecord(device) {
  return {
    [TXT_DEVICE_ID]: device.id,
    [TXT_DEVICE_NAME]: device.name,
    [TXT_PLATFORM]: device.platform,
    [TXT_VERSION]: device.version,
    ...device.capabilities?.modelTransfer ? { [TXT_CAPABILITIES]: "model-transfer" } : {},
    // Only a real address is worth publishing. A wildcard bind (0.0.0.0) or a name says nothing a
    // peer can dial, so it is left out rather than advertised as though it were an address.
    ...isDialableAddress(device.host) ? { [TXT_ADDRESS]: device.host } : {}
  };
}
function isDialableAddress(host) {
  if (!host) return false;
  if (host === "0.0.0.0" || host === "::" || host === "127.0.0.1") return false;
  return /^[0-9.]+$/.test(host) || host.includes(":");
}
function sightingTxt(txt, previousTxt) {
  const current = txt ?? {};
  if (!previousTxt || current[TXT_DEVICE_ID]) return current;
  return {
    [TXT_DEVICE_ID]: previousTxt[TXT_DEVICE_ID] ?? "",
    [TXT_DEVICE_NAME]: previousTxt[TXT_DEVICE_NAME] ?? "",
    [TXT_PLATFORM]: previousTxt[TXT_PLATFORM] ?? "",
    [TXT_VERSION]: previousTxt[TXT_VERSION] ?? "",
    ...previousTxt[TXT_CAPABILITIES] ? { [TXT_CAPABILITIES]: previousTxt[TXT_CAPABILITIES] } : {},
    ...current
  };
}
function parseTxtRecord(txt, host, port) {
  const id = txt[TXT_DEVICE_ID];
  const name = txt[TXT_DEVICE_NAME];
  const platform = txt[TXT_PLATFORM];
  const version = txt[TXT_VERSION];
  const capabilities = new Set((txt[TXT_CAPABILITIES] ?? "").split(","));
  if (!id || !name || !platform || !version) {
    return null;
  }
  const advertised = txt[TXT_ADDRESS];
  const resolved = isDialableAddress(advertised) ? advertised : isDialableAddress(host) ? host : host;
  return {
    id,
    name,
    platform,
    version,
    host: resolved,
    port,
    ...capabilities.has("model-transfer") ? { capabilities: { modelTransfer: true } } : {}
  };
}
function createDiscoveredDevice(device) {
  return {
    ...device,
    lastSeen: Date.now()
  };
}
function isDeviceStale(device, maxAgeMs = 3e4) {
  return Date.now() - device.lastSeen > maxAgeMs;
}
function filterStaleDevices(devices, maxAgeMs = 3e4) {
  return devices.filter((device) => !isDeviceStale(device, maxAgeMs));
}
function updateDeviceList(devices, newDevice) {
  const existingIndex = devices.findIndex((d) => d.id === newDevice.id);
  if (existingIndex >= 0) {
    const updated = [...devices];
    updated[existingIndex] = { ...newDevice, lastSeen: Date.now() };
    return updated;
  }
  return [...devices, newDevice];
}
function removeDevice(devices, deviceId) {
  return devices.filter((d) => d.id !== deviceId);
}

// src/composite-discovery.ts
var errorFrom = (cause) => cause instanceof Error ? cause : new Error(String(cause));
var CompositeDiscoveryService = class {
  constructor(options) {
    this.options = options;
    if (options.sources.length === 0)
      throw new Error("at least one discovery source is required");
    const ids = new Set(options.sources.map(({ id }) => id));
    if (ids.size !== options.sources.length || [...ids].some((id) => id.length === 0)) {
      throw new Error("discovery source ids must be non-empty and unique");
    }
  }
  activeSourceIds = /* @__PURE__ */ new Set();
  presence = /* @__PURE__ */ new Map();
  selectedSourceByDevice = /* @__PURE__ */ new Map();
  found;
  lost;
  started = false;
  browseHealth = /* @__PURE__ */ new Map();
  advertiseHealth = /* @__PURE__ */ new Map();
  async start() {
    if (this.started) return;
    for (const source of this.options.sources) {
      this.browseHealth.set(source.id, {
        state: "starting",
        updatedAt: Date.now()
      });
      source.service.onDeviceFound(
        (device) => this.sourceFound(source.id, device)
      );
      source.service.onDeviceLost(
        (deviceId) => this.sourceLost(source.id, deviceId)
      );
      this.activeSourceIds.add(source.id);
      try {
        await source.service.start();
        this.browseHealth.set(source.id, {
          state: "ready",
          updatedAt: Date.now()
        });
      } catch (cause) {
        this.activeSourceIds.delete(source.id);
        const error = errorFrom(cause);
        this.browseHealth.set(source.id, {
          state: "failed",
          error: error.message,
          updatedAt: Date.now()
        });
        this.options.onSourceError?.(source.id, error);
        if (source.required) {
          await this.stop();
          throw error;
        }
      }
    }
    if (this.activeSourceIds.size === 0)
      throw new Error("no discovery source could start");
    this.started = true;
  }
  async startBrowsing() {
    for (const source of this.browsingSources()) {
      await source.service.startBrowsing();
      this.browseHealth.set(source.id, {
        state: "ready",
        updatedAt: Date.now()
      });
    }
  }
  async stopBrowsing() {
    const sources = this.browsingSources();
    await Promise.all(sources.map(({ service }) => service.stopBrowsing()));
    for (const deviceId of this.selectedSourceByDevice.keys())
      this.lost?.(deviceId);
    this.presence.clear();
    this.selectedSourceByDevice.clear();
    for (const source of this.options.sources) {
      this.browseHealth.set(source.id, {
        state: "stopped",
        updatedAt: Date.now()
      });
    }
  }
  async advertise(device) {
    for (const source of this.activeSources()) {
      this.advertiseHealth.set(source.id, {
        state: "starting",
        updatedAt: Date.now()
      });
      try {
        await source.service.advertise(device);
        this.advertiseHealth.set(source.id, {
          state: "ready",
          updatedAt: Date.now()
        });
      } catch (cause) {
        const error = errorFrom(cause);
        this.advertiseHealth.set(source.id, {
          state: "failed",
          error: error.message,
          updatedAt: Date.now()
        });
        this.options.onSourceError?.(source.id, error);
        if (source.required) throw error;
      }
    }
  }
  async stopAdvertising() {
    const outcomes = await Promise.all(
      this.activeSources().map(async (source) => {
        try {
          await source.service.stopAdvertising();
          this.advertiseHealth.set(source.id, {
            state: "stopped",
            updatedAt: Date.now()
          });
          return void 0;
        } catch (cause) {
          const error = errorFrom(cause);
          this.advertiseHealth.set(source.id, {
            state: "failed",
            error: error.message,
            updatedAt: Date.now()
          });
          this.options.onSourceError?.(source.id, error);
          return { sourceId: source.id, error };
        }
      })
    );
    const failures = outcomes.filter(
      (outcome) => outcome !== void 0
    );
    if (failures.length > 0) {
      const summary = failures.map(({ sourceId, error }) => `"${sourceId}": ${error.message}`).join("; ");
      throw new AggregateError(
        failures.map(({ error }) => error),
        `Could not stop advertising on discovery sources: ${summary}`
      );
    }
  }
  async rescan() {
    for (const source of this.activeSources()) {
      this.browseHealth.set(source.id, {
        state: "starting",
        updatedAt: Date.now()
      });
      try {
        await source.service.rescan();
        this.browseHealth.set(source.id, {
          state: "ready",
          updatedAt: Date.now()
        });
      } catch (cause) {
        const error = errorFrom(cause);
        this.browseHealth.set(source.id, {
          state: "failed",
          error: error.message,
          updatedAt: Date.now()
        });
        this.options.onSourceError?.(source.id, error);
        if (source.required) throw error;
      }
    }
  }
  onDeviceFound(callback) {
    this.found = callback;
  }
  onDeviceLost(callback) {
    this.lost = callback;
  }
  async stop() {
    const sources = this.activeSources();
    this.started = false;
    this.activeSourceIds.clear();
    this.presence.clear();
    this.selectedSourceByDevice.clear();
    await Promise.allSettled(sources.map(({ service }) => service.stop()));
    for (const source of this.options.sources) {
      this.browseHealth.set(source.id, {
        state: "stopped",
        updatedAt: Date.now()
      });
      this.advertiseHealth.set(source.id, {
        state: "stopped",
        updatedAt: Date.now()
      });
    }
  }
  getDiscoveryHealthSnapshot() {
    return {
      routes: this.options.sources.map(({ id, service }) => {
        const child = service.getDiscoveryHealthSnapshot?.().routes.find((route) => route.id === id);
        return {
          id,
          browse: child?.browse ?? this.browseHealth.get(id) ?? { state: "idle" },
          advertise: this.advertiseRouteHealth(id, child?.advertise),
          peerCount: this.peerCount(id)
        };
      })
    };
  }
  sourceFound(sourceId, device) {
    if (!this.activeSourceIds.has(sourceId)) return;
    const bySource = this.presence.get(device.id) ?? /* @__PURE__ */ new Map();
    bySource.set(sourceId, device);
    this.browseHealth.set(sourceId, {
      state: "ready",
      updatedAt: Date.now()
    });
    this.presence.set(device.id, bySource);
    const preferred = this.preferred(bySource);
    if (!preferred) return;
    this.selectedSourceByDevice.set(device.id, preferred.sourceId);
    this.found?.(this.withRoutes(preferred.device, bySource));
  }
  peerCount(sourceId) {
    let count = 0;
    for (const bySource of this.presence.values()) {
      if (bySource.has(sourceId)) count += 1;
    }
    return count;
  }
  sourceLost(sourceId, deviceId) {
    const bySource = this.presence.get(deviceId);
    if (!bySource?.delete(sourceId)) return;
    const preferred = this.preferred(bySource);
    if (preferred) {
      this.selectedSourceByDevice.set(deviceId, preferred.sourceId);
      this.found?.(this.withRoutes(preferred.device, bySource));
      return;
    }
    this.presence.delete(deviceId);
    this.selectedSourceByDevice.delete(deviceId);
    this.lost?.(deviceId);
  }
  preferred(bySource) {
    for (const { id } of this.options.sources) {
      const device = bySource.get(id);
      if (device && this.activeSourceIds.has(id))
        return { sourceId: id, device };
    }
    return void 0;
  }
  activeSources() {
    return this.options.sources.filter(
      ({ id }) => this.activeSourceIds.has(id)
    );
  }
  /** A rejected composite operation outranks a child that still reports its last ready state. */
  advertiseRouteHealth(sourceId, child) {
    const operation = this.advertiseHealth.get(sourceId);
    return operation && operation.state !== "ready" ? operation : child ?? operation ?? { state: "idle" };
  }
  /** A composite must not report browsing off while one native route still browses. */
  browsingSources() {
    const sources = this.activeSources();
    const unsupported = sources.find(
      ({ service }) => !service.startBrowsing || !service.stopBrowsing
    );
    if (unsupported) {
      throw new Error(`Discovery source "${unsupported.id}" cannot pause and resume browsing.`);
    }
    return sources;
  }
  withRoutes(device, bySource) {
    return {
      ...device,
      routeIds: this.options.sources.map(({ id }) => id).filter((id) => this.activeSourceIds.has(id) && bySource.has(id))
    };
  }
};

// src/pairing/crypto-v2.ts
var import_hkdf = require("@noble/hashes/hkdf");
var import_hmac = require("@noble/hashes/hmac");
var import_sha256 = require("@noble/hashes/sha256");
var import_tweetnacl2 = __toESM(require("tweetnacl"));

// src/pairing-code.ts
var PAIRING_CODE_LENGTH = 8;
var PAIRING_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
var PAIRING_CODE_COPY = {
  label: "Pairing code",
  // One line. That the code persists until rotated is implied by the button next to it, and saying
  // "pair with this device" to someone looking at this device is words for their own sake.
  description: "Enter this code on the device you are pairing.",
  privacy: "The code is used only between these devices.",
  rotateLabel: "Generate new code"
};
var PersistentPairingCode = class {
  constructor(options) {
    this.options = options;
  }
  snapshot = pairingCodeSnapshot("idle");
  listeners = /* @__PURE__ */ new Set();
  startPromise = null;
  getSnapshot() {
    return {
      ...this.snapshot,
      copy: { ...this.snapshot.copy },
      actions: { rotate: { ...this.snapshot.actions.rotate } }
    };
  }
  onChanged(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  start() {
    if (this.snapshot.status === "ready") {
      return Promise.resolve(this.getSnapshot());
    }
    if (this.startPromise) return this.startPromise;
    this.startPromise = this.loadOrCreate().finally(() => {
      this.startPromise = null;
    });
    return this.startPromise;
  }
  currentCode() {
    const code = this.snapshot.code;
    if (!code) throw new Error("The pairing code is not ready.");
    return code;
  }
  async rotate() {
    if (!this.snapshot.code) await this.start();
    const current = this.currentCode();
    this.update(pairingCodeSnapshot("rotating", current));
    try {
      let next = createPairingCode(this.options.randomBytes);
      for (let attempt = 0; next === current && attempt < 8; attempt += 1) {
        next = createPairingCode(this.options.randomBytes);
      }
      if (next === current)
        throw new Error("A new pairing code could not be generated.");
      await this.options.persistence.save(next);
      this.update(pairingCodeSnapshot("ready", next));
      return this.getSnapshot();
    } catch (cause) {
      const error = errorMessage(cause);
      this.update(pairingCodeSnapshot("error", current, error));
      throw cause;
    }
  }
  async loadOrCreate() {
    this.update(pairingCodeSnapshot("loading"));
    try {
      const stored = parsePairingCode(await this.options.persistence.load());
      const code = stored ?? createPairingCode(this.options.randomBytes);
      if (!stored) await this.options.persistence.save(code);
      this.update(pairingCodeSnapshot("ready", code));
      return this.getSnapshot();
    } catch (cause) {
      const error = errorMessage(cause);
      this.update(pairingCodeSnapshot("error", void 0, error));
      throw cause;
    }
  }
  update(snapshot) {
    this.snapshot = snapshot;
    const copy = this.getSnapshot();
    for (const listener of this.listeners) listener(copy);
  }
};
function createPairingCode(randomBytes2) {
  const characters = [];
  const largestUnbiasedByte = Math.floor(256 / PAIRING_CODE_ALPHABET.length) * PAIRING_CODE_ALPHABET.length;
  for (let attempt = 0; characters.length < PAIRING_CODE_LENGTH; attempt += 1) {
    if (attempt >= 8) {
      throw new Error("Secure random bytes are unavailable.");
    }
    const bytes = randomBytes2((PAIRING_CODE_LENGTH - characters.length) * 2);
    if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
      throw new Error("Secure random bytes are unavailable.");
    }
    for (const byte of bytes) {
      if (byte >= largestUnbiasedByte) continue;
      characters.push(
        PAIRING_CODE_ALPHABET[byte % PAIRING_CODE_ALPHABET.length]
      );
      if (characters.length === PAIRING_CODE_LENGTH) break;
    }
  }
  return characters.join("");
}
function parsePairingCode(value) {
  if (typeof value !== "string") return void 0;
  const normalized = value.toUpperCase().replace(/[\s-]+/g, "");
  if (normalized.length !== PAIRING_CODE_LENGTH) return void 0;
  return [...normalized].every(
    (character) => PAIRING_CODE_ALPHABET.includes(character)
  ) ? normalized : void 0;
}
function requirePairingCode(value) {
  const code = parsePairingCode(value);
  if (!code) {
    throw new Error(
      `Enter the ${PAIRING_CODE_LENGTH}-character pairing code shown on the other device.`
    );
  }
  return code;
}
function formatPairingCodeInput(value) {
  if (typeof value !== "string") return "";
  const normalized = [...value.toUpperCase()].filter((character) => PAIRING_CODE_ALPHABET.includes(character)).slice(0, PAIRING_CODE_LENGTH).join("");
  if (normalized.length <= 4) return normalized;
  return `${normalized.slice(0, 4)}-${normalized.slice(4)}`;
}
function formatPairingCode(code) {
  const normalized = requirePairingCode(code);
  return `${normalized.slice(0, 4)}-${normalized.slice(4)}`;
}
var pairingCodeSnapshot = (status2, code, error) => ({
  status: status2,
  ...code ? { code, displayCode: formatPairingCode(code) } : {},
  copy: PAIRING_CODE_COPY,
  actions: {
    rotate: {
      visible: true,
      enabled: Boolean(code) && status2 !== "rotating",
      label: PAIRING_CODE_COPY.rotateLabel
    }
  },
  ...error ? { error } : {}
});
var errorMessage = (cause) => cause instanceof Error ? cause.message : String(cause);

// src/pairing/crypto-v2.ts
var PAIRING_PROTOCOL_VERSION = 3;
var PUBLIC_KEY_BYTES = import_tweetnacl2.default.box.publicKeyLength;
var SECRET_KEY_BYTES = import_tweetnacl2.default.box.secretKeyLength;
var NONCE_BYTES = 32;
var DERIVED_KEY_BYTES = 32;
var SESSION_KEY_CONTEXT = decodeUTF8("offgrid-sync-session-v3");
var CODE_AUTH_CONTEXT = decodeUTF8("offgrid-pairing-code-auth-v3");
var MESH_AUTH_CONTEXT = decodeUTF8("offgrid-pairing-mesh-auth-v1");
var MIN_MESH_SECRET_LENGTH = 32;
var ENTITLEMENT_KEY_CONTEXT = decodeUTF8(
  "offgrid-pairing-entitlement-channel-v1"
);
function codeAuthenticator(code) {
  return buildAuthenticator("code", code);
}
function meshAuthenticator(secret) {
  return buildAuthenticator("mesh", secret);
}
function buildAuthenticator(kind, secret) {
  return { kind, secret: requireSecretFor(kind, secret) };
}
function requireSecretFor(kind, secret) {
  return kind === "code" ? requirePairingCode(secret) : requireMeshSecret(secret);
}
function requireAuthenticatorSecret(authenticator) {
  return requireSecretFor(authenticator.kind, authenticator.secret);
}
function requireMeshSecret(value) {
  if (typeof value !== "string" || value.length < MIN_MESH_SECRET_LENGTH) {
    throw new Error("Invalid mesh admission secret");
  }
  return value;
}
function authenticatorContext(kind) {
  return kind === "code" ? CODE_AUTH_CONTEXT : MESH_AUTH_CONTEXT;
}
function createPairingEphemeralIdentity() {
  const keyPair = import_tweetnacl2.default.box.keyPair();
  return {
    publicKey: encodeBase64(keyPair.publicKey),
    secretKey: encodeBase64(keyPair.secretKey),
    nonce: encodeBase64(import_tweetnacl2.default.randomBytes(NONCE_BYTES))
  };
}
function derivePairingV2KeyMaterial(input) {
  const transcript = encodePairingV2Transcript(input.transcript);
  const transcriptHash = (0, import_sha256.sha256)(transcript);
  const sharedPoint = import_tweetnacl2.default.box.before(
    decodeSizedBase64(input.remotePublicKey, PUBLIC_KEY_BYTES, "public key"),
    decodeSizedBase64(input.localSecretKey, SECRET_KEY_BYTES, "secret key")
  );
  const sessionKey = (0, import_hkdf.hkdf)(
    import_sha256.sha256,
    sharedPoint,
    transcriptHash,
    SESSION_KEY_CONTEXT,
    DERIVED_KEY_BYTES
  );
  const codeKey = (0, import_hkdf.hkdf)(
    import_sha256.sha256,
    decodeUTF8(requireAuthenticatorSecret(input.authenticator)),
    transcriptHash,
    authenticatorContext(input.authenticator.kind),
    DERIVED_KEY_BYTES
  );
  const remoteRole = input.localRole === "initiator" ? "responder" : "initiator";
  return {
    sharedSecret: encodeBase64(sessionKey),
    transcriptHash: encodeBase64(transcriptHash),
    localProof: pairingProof(codeKey, transcript, input.localRole),
    expectedRemoteProof: pairingProof(codeKey, transcript, remoteRole)
  };
}
function verifyPairingV2Proof(expected, actual) {
  try {
    const expectedBytes = decodeBase64(expected);
    const actualBytes = decodeBase64(actual);
    return expectedBytes.length === actualBytes.length && import_tweetnacl2.default.verify(expectedBytes, actualBytes);
  } catch {
    return false;
  }
}
function derivePairingEntitlementChannelKey(sharedSecret, transcriptHash) {
  const sessionKey = decodeSizedBase64(
    sharedSecret,
    DERIVED_KEY_BYTES,
    "shared secret"
  );
  const salt = decodeSizedBase64(
    transcriptHash,
    import_sha256.sha256.outputLen,
    "transcript hash"
  );
  return encodeBase64(
    (0, import_hkdf.hkdf)(import_sha256.sha256, sessionKey, salt, ENTITLEMENT_KEY_CONTEXT, DERIVED_KEY_BYTES)
  );
}
function encodePairingV2Transcript(transcript) {
  if (transcript.version !== PAIRING_PROTOCOL_VERSION || !transcript.membershipId.trim() || !transcript.initiatorDeviceId.trim() || !transcript.responderDeviceId.trim()) {
    throw new Error("invalid pairing transcript");
  }
  decodeSizedBase64(
    transcript.initiatorPublicKey,
    PUBLIC_KEY_BYTES,
    "initiator public key"
  );
  decodeSizedBase64(
    transcript.responderPublicKey,
    PUBLIC_KEY_BYTES,
    "responder public key"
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
      transcript.responderNonce
    ])
  );
}
function pairingProof(codeKey, transcript, role) {
  const roleBytes = decodeUTF8(`:${role}`);
  const message2 = new Uint8Array(transcript.length + roleBytes.length);
  message2.set(transcript);
  message2.set(roleBytes, transcript.length);
  return encodeBase64((0, import_hmac.hmac)(import_sha256.sha256, codeKey, message2));
}
function decodeSizedBase64(value, size, label) {
  let bytes;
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

// src/pairing/attempt.ts
var DEFAULT_PAIRING_TIMEOUT_MS = 6e4;
var PAIRING_PRIVACY_COPY = "The code is used only between these devices.";
var RETRYABLE_FAILURES = /* @__PURE__ */ new Set([
  "code_mismatch",
  "connection_lost",
  "entitlement_unavailable",
  "license_conflict",
  "mapping_required",
  "neither_licensed",
  "network_unavailable",
  "pairing_refused",
  "persistence_failed",
  "protocol_error",
  "registration_failed",
  "replacement_failed",
  "rollback_incomplete",
  "secure_storage_unavailable",
  "timed_out",
  "transport_unavailable",
  "unknown_device"
]);
function projectPairingAttemptActions(stage, failure) {
  const active = stage === "connecting" || stage === "waiting_for_confirmation";
  const terminalFailure = stage === "failed" || stage === "cancelled" || stage === "timed_out";
  const retryable = terminalFailure && (stage === "cancelled" || stage === "timed_out" || failure !== void 0 && RETRYABLE_FAILURES.has(failure.code));
  return {
    cancel: { visible: active, enabled: active },
    retry: { visible: retryable, enabled: retryable },
    dismiss: { visible: terminalFailure, enabled: terminalFailure }
  };
}
function projectPairingAttemptCopy(stage, deviceName, failure) {
  switch (stage) {
    case "connecting":
      return {
        title: `Connecting to ${deviceName}`,
        description: "Opening an encrypted connection."
      };
    case "waiting_for_confirmation":
      return {
        title: "Waiting for confirmation",
        description: "The receiving device is verifying its pairing code."
      };
    case "paired":
      return {
        title: `Paired with ${deviceName}`,
        description: "This device is now in your personal mesh."
      };
    case "failed":
      return {
        title: "Pairing failed",
        description: pairingFailureMessage(failure?.code ?? "protocol_error")
      };
    case "cancelled":
      return {
        title: "Pairing cancelled",
        description: pairingFailureMessage("cancelled")
      };
    case "timed_out":
      return {
        title: "Pairing timed out",
        description: pairingFailureMessage("timed_out")
      };
  }
}
var PairingAttemptError = class extends Error {
  constructor(code, message2 = pairingFailureMessage(code)) {
    super(message2);
    this.code = code;
  }
  name = "PairingAttemptError";
};
function pairingFailureMessage(code) {
  switch (code) {
    case "cancelled":
      return "Pairing was cancelled. Start it again when you are ready.";
    case "code_mismatch":
      return "The codes did not match. Scan or type the code again.";
    case "connection_lost":
      return "The connection dropped. Keep both devices awake and on the same Wi-Fi, then try again.";
    case "device_cap_reached":
      return "Your license has no free device. Remove one, then pair again.";
    case "entitlement_unavailable":
      return "Pro pairing is not ready on one of the devices. Restart the app there, then try again.";
    case "license_conflict":
      return "These devices use different Pro licenses. Enter the same license key on both.";
    case "mapping_required":
      return "A device on your license could not be matched. Open the licensed device, then try again.";
    case "neither_licensed":
      return "Neither device has Pro. Enter your license key on one, then pair again.";
    case "network_unavailable":
      return "The license service could not be reached. Check your connection and try again. Offline access is unchanged.";
    case "pairing_in_progress":
      return "Pairing with this device is already running. Finish it on the other device.";
    case "pairing_refused":
      return "The other device declined. Accept the request there to pair.";
    case "persistence_failed":
      return "The pairing could not be saved. Try again.";
    case "protocol_error":
      return "The devices could not finish pairing. Update both apps, then try again.";
    case "registration_failed":
      return "The new device could not be added to your license. Try again.";
    case "replacement_failed":
      return "The oldest device could not be replaced. Remove a device yourself, then pair again.";
    case "rollback_incomplete":
      return "Your device list needs a refresh first. Open the licensed device while online, then try again.";
    case "secure_storage_unavailable":
      return "Pairing was not saved because protected storage is unavailable. Restore your system credential store, then try again.";
    case "timed_out":
      return "Pairing timed out. Keep both devices open, then try again.";
    case "transport_unavailable":
      return "The device could not be reached. Join the same Wi-Fi on both, then try again.";
    case "unknown_device":
      return "This device no longer trusts the saved pairing. Remove it on both devices, then pair again.";
  }
}
function normalizePairingFailure(reason) {
  const normalized = reason.trim().toLowerCase().replaceAll(" ", "_");
  if (normalized.includes("no_transport_route_could_connect") || normalized.includes("connection_timed_out") || normalized.includes("proximity_peer_is_not_available") || normalized.includes("host_unreachable") || normalized.includes("ehostunreach")) {
    return { code: "transport_unavailable" };
  }
  if (normalized === "passphrase_mismatch" || normalized === "code_mismatch" || normalized === "wrong_passphrase") {
    return { code: "code_mismatch" };
  }
  const admitted = /* @__PURE__ */ new Set([
    "cancelled",
    "connection_lost",
    "device_cap_reached",
    "entitlement_unavailable",
    "license_conflict",
    "mapping_required",
    "neither_licensed",
    "network_unavailable",
    "pairing_in_progress",
    "pairing_refused",
    "persistence_failed",
    "protocol_error",
    "registration_failed",
    "replacement_failed",
    "rollback_incomplete",
    "secure_storage_unavailable",
    "timed_out",
    "transport_unavailable",
    "unknown_device"
  ]);
  if (admitted.has(normalized)) {
    return { code: normalized };
  }
  return { code: "protocol_error", detail: reason.slice(0, 256) };
}
function visiblePairingAttempt(attempts) {
  const latest = /* @__PURE__ */ new Map();
  for (const attempt of attempts) latest.set(attempt.id, attempt);
  return [...latest.values()].reverse().find(({ stage }) => stage !== "paired");
}
function isPairingAttemptActive(stage) {
  return stage === "connecting" || stage === "waiting_for_confirmation";
}

// src/cap.ts
var PERSONAL_MESH_DEVICE_CAP = 5;
function personalMeshPolicy(peerLimit = PERSONAL_MESH_DEVICE_CAP - 1) {
  return { limit: () => peerLimit };
}
function effectivePeerLimit(policy) {
  const requested = policy.limit();
  if (!Number.isFinite(requested)) return 0;
  return Math.max(0, Math.floor(requested));
}
function effectiveDiscoverable(stored, licensed) {
  return licensed && (stored ?? true);
}
function pairingAllowed(cap, deviceId) {
  if (!cap) return true;
  if (cap.isRegistered(deviceId)) return true;
  return cap.installationCount() < effectivePeerLimit(cap.policy) + 1;
}

// src/personal-mesh-entitlement.ts
var PersonalMeshEntitlementError = class extends Error {
  constructor(code, message2 = personalMeshEntitlementErrorMessage(code)) {
    super(message2);
    this.code = code;
  }
  name = "PersonalMeshEntitlementError";
};
function hasProAccess(input) {
  return input.hasCredential && input.admission !== "inactive";
}
var DEFAULT_ROSTER_LIST_TIMEOUT_MS = 2e4;
var PersonalMeshReconciliationCoordinator = class {
  constructor(options) {
    this.options = options;
  }
  snapshot = reconciliationSnapshot(
    "idle",
    { freshness: "unavailable", maxDevices: 0, installations: [] }
  );
  operation;
  getSnapshot() {
    return this.snapshot;
  }
  reconcile(reason) {
    if (this.operation) return this.operation;
    this.publish({
      ...reconciliationSnapshot(
        "checking",
        this.snapshot.registry,
        this.snapshot.installations
      ),
      reason
    });
    this.operation = this.run(reason).finally(() => {
      this.operation = void 0;
    });
    return this.operation;
  }
  async run(reason) {
    let replacementIncomplete = false;
    try {
      await this.options.replacementRecovery?.resumeCommittedEvictions();
    } catch {
      replacementIncomplete = true;
    }
    let installations;
    try {
      installations = await this.listWithinTime();
    } catch (error) {
      const cached = await this.cachedRegistry();
      if (error instanceof PersonalMeshEntitlementError && error.code !== "network_unavailable") {
        return this.publish({
          ...reconciliationSnapshot(
            "action_required",
            cached,
            this.snapshot.installations,
            reconciliationIssueForError(error.code)
          ),
          reason,
          checkedAt: this.now()
        });
      }
      return this.publish({
        ...reconciliationSnapshot(
          "offline",
          cached,
          cached.installations.length
        ),
        reason,
        checkedAt: this.now()
      });
    }
    const checkedAt = this.now();
    const registry = {
      freshness: "fresh",
      maxDevices: this.options.registry.maxDevices?.() ?? PERSONAL_MESH_DEVICE_CAP,
      installations: cloneInstallations(installations),
      checkedAt
    };
    await this.options.registryCache?.save(registry).catch(() => void 0);
    let issue;
    if (replacementIncomplete) {
      issue = "replacement_incomplete";
    } else if (installations.length > (registry.maxDevices ?? PERSONAL_MESH_DEVICE_CAP)) {
      issue = "installation_limit_exceeded";
    } else if (!installations.some(
      (installation) => installation.syncDeviceId === this.options.localDeviceId
    )) {
      issue = "local_registration_missing";
    }
    if (!issue && this.options.membershipReconciliation) {
      try {
        const registeredDeviceIds = new Set(
          installations.map((installation) => installation.syncDeviceId)
        );
        const activeDeviceIds = await this.options.membershipReconciliation.listActiveDeviceIds();
        for (const deviceId of activeDeviceIds) {
          if (deviceId !== this.options.localDeviceId && !registeredDeviceIds.has(deviceId)) {
            await this.options.membershipReconciliation.retireDevice(deviceId);
          }
        }
      } catch {
        issue = "replacement_incomplete";
      }
    }
    return this.publish({
      ...reconciliationSnapshot(
        issue ? "action_required" : "ready",
        registry,
        installations.length,
        issue
      ),
      reason,
      checkedAt
    });
  }
  publish(snapshot) {
    this.snapshot = snapshot;
    this.options.onChanged?.(snapshot);
    return snapshot;
  }
  /**
   * Every reconcile shares the one in flight, so a listing that never answers (a request started
   * while the OS had cut this app's network, say) used to hold every later reconcile forever: the
   * roster never refreshed and gossiped routes were never acted on. Past the limit it is offline,
   * exactly as a failed request is, and the cached roster stands.
   */
  listWithinTime() {
    let timer;
    const limit = new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new PersonalMeshEntitlementError("network_unavailable")),
        this.options.listTimeoutMs ?? DEFAULT_ROSTER_LIST_TIMEOUT_MS
      );
    });
    return Promise.race([
      listPersonalMeshInstallations(this.options.registry),
      limit
    ]).finally(() => clearTimeout(timer));
  }
  now() {
    return this.options.now?.() ?? Date.now();
  }
  async cachedRegistry() {
    const previous = this.snapshot.registry;
    if (previous.installations.length > 0 || previous.freshness === "fresh") {
      const installations2 = admitCachedPersonalMeshInstallations(
        previous.installations
      );
      if (!installations2) {
        return unavailableRegistry();
      }
      return {
        ...previous,
        freshness: "cached",
        installations: installations2
      };
    }
    const stored = await this.options.registryCache?.load().catch(() => void 0);
    if (!stored) return unavailableRegistry();
    const installations = admitCachedPersonalMeshInstallations(
      stored.installations
    );
    return installations ? {
      ...stored,
      freshness: "cached",
      installations
    } : unavailableRegistry();
  }
};
var PersonalMeshDeviceEvictionCoordinator = class {
  constructor(options) {
    this.options = options;
  }
  /**
   * Remove a device from the mesh. Answers the installation that was released, or nothing when the
   * registry had none to release.
   */
  async evict(syncDeviceId) {
    if (!syncDeviceId.trim() || syncDeviceId === this.options.localDeviceId) {
      throw new PersonalMeshEntitlementError("mapping_required");
    }
    const installations = await listPersonalMeshInstallations(
      this.options.registry
    );
    const installation = installations.find(
      (candidate) => candidate.syncDeviceId === syncDeviceId
    );
    if (!installation) {
      if (!this.options.revokeUnregistered) {
        throw new PersonalMeshEntitlementError(
          "mapping_required",
          "The licensed installation could not be matched to this Sync device."
        );
      }
      await this.options.revokeUnregistered(syncDeviceId);
      return void 0;
    }
    const token = await this.options.membership.prepareEviction(installation);
    try {
      await this.options.registry.deregisterInstallation(
        installation.installationId
      );
    } catch (cause) {
      await this.options.membership.rollbackEviction(token).catch(() => void 0);
      throw entitlementCause("replacement_failed", cause);
    }
    try {
      await this.options.membership.commitEviction(token);
    } catch (cause) {
      const failures = [cause];
      await this.options.registry.restoreInstallation(installation).catch((restoreCause) => failures.push(restoreCause));
      await this.options.membership.rollbackEviction(token).catch((rollbackCause) => failures.push(rollbackCause));
      throw new PersonalMeshEntitlementError(
        failures.length === 1 ? "replacement_failed" : "rollback_incomplete",
        failureMessages(failures)
      );
    }
    await this.options.onRegistryChanged?.(installation);
    try {
      await this.options.membership.finalizeEviction(token);
    } catch (cause) {
      throw entitlementCause("replacement_failed", cause);
    }
    return { ...installation };
  }
};
function resolvePairingEntitlement(local, remote) {
  if (local.status === "unlicensed" && remote.status === "unlicensed") {
    return { kind: "failed", code: "neither_licensed" };
  }
  if (local.status === "licensed" && remote.status === "licensed") {
    if (!validIdentity(local.entitlementId) || !validIdentity(remote.entitlementId) || local.entitlementId !== remote.entitlementId) {
      return { kind: "failed", code: "license_conflict" };
    }
    return { kind: "already_aligned", entitlementId: local.entitlementId };
  }
  const licensed = local.status === "licensed" ? local : remote;
  if (!validIdentity(licensed.entitlementId)) {
    return { kind: "failed", code: "license_conflict" };
  }
  return local.status === "licensed" ? { kind: "bootstrap_remote", entitlementId: licensed.entitlementId } : { kind: "bootstrap_local", entitlementId: licensed.entitlementId };
}
function projectPairingEntitlementClaim(credentialClaim, localDeviceId, installations) {
  if (credentialClaim.status !== "licensed" || !installations.some(
    (installation) => installation.syncDeviceId === localDeviceId
  )) {
    return { status: "unlicensed" };
  }
  return { ...credentialClaim };
}
function safeTimestamp(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function reconciliationIssueForError(code) {
  if (code === "mapping_required") return "mapping_required";
  return "replacement_incomplete";
}
function validIdentity(value) {
  return typeof value === "string" && value.trim().length > 0;
}
function personalMeshEvictionOrder(installations, input) {
  return installations.filter(
    (installation) => installation.installationId.trim().length > 0 && (isUnclaimedSeat(installation) || installation.syncDeviceId !== input.syncDeviceId && installation.syncDeviceId !== input.localDeviceId)
  ).sort(
    (left, right) => Number(isUnclaimedSeat(right)) - Number(isUnclaimedSeat(left)) || left.lastActiveAt - right.lastActiveAt || left.installationId.localeCompare(right.installationId)
  );
}
function selectOldestPersonalMeshInstallation(installations, input) {
  const candidate = personalMeshEvictionOrder(installations, input)[0];
  return candidate ? { installation: candidate } : void 0;
}
var PersonalMeshCapacityCoordinator = class {
  constructor(options) {
    this.options = options;
  }
  prepared = /* @__PURE__ */ new Map();
  async prepare(input) {
    const seats = await listPersonalMeshInstallations(this.options.registry);
    const members = seats.filter((seat) => !isUnclaimedSeat(seat));
    const existing = members.some(
      (installation) => installation.syncDeviceId === input.syncDeviceId
    );
    if (existing || seats.length < (this.options.registry.maxDevices?.() ?? PERSONAL_MESH_DEVICE_CAP)) {
      return this.recordPrepared();
    }
    const candidate = personalMeshEvictionOrder(seats, {
      ...input,
      localDeviceId: this.options.localDeviceId
    })[0];
    if (!candidate) {
      throw new PersonalMeshEntitlementError("replacement_failed");
    }
    if (isUnclaimedSeat(candidate)) {
      try {
        await this.options.registry.deregisterInstallation(
          candidate.installationId
        );
      } catch (cause) {
        throw entitlementCause("replacement_failed", cause);
      }
      return this.recordPrepared({ installation: candidate });
    }
    const replacement = {
      installation: candidate
    };
    let membershipToken;
    try {
      membershipToken = await this.options.membership.prepareEviction(
        replacement.installation
      );
    } catch (cause) {
      if (cause instanceof PersonalMeshEntitlementError) throw cause;
      membershipToken = void 0;
    }
    try {
      await this.options.registry.deregisterInstallation(
        replacement.installation.installationId
      );
    } catch (cause) {
      if (membershipToken !== void 0) {
        await this.options.membership.rollbackEviction(membershipToken).catch(() => {
        });
      }
      throw entitlementCause("replacement_failed", cause);
    }
    return this.recordPrepared(replacement, membershipToken);
  }
  async commit(transactionId) {
    const transaction = this.requirePrepared(transactionId);
    if (transaction.state === "committed") return;
    if (transaction.state === "rolled_back") {
      throw new PersonalMeshEntitlementError("replacement_failed");
    }
    if (transaction.membershipToken !== void 0) {
      try {
        await this.options.membership.commitEviction(
          transaction.membershipToken
        );
      } catch (cause) {
        await this.rollback(transactionId);
        throw entitlementCause("replacement_failed", cause);
      }
    }
    transaction.state = "committed";
  }
  async rollback(transactionId) {
    const transaction = this.requirePrepared(transactionId);
    if (transaction.state === "rolled_back") return;
    if (transaction.state === "finalized") {
      throw new PersonalMeshEntitlementError("rollback_incomplete");
    }
    const failures = [];
    await compensateReplacement(
      this.options,
      transaction.replaced,
      transaction.membershipToken,
      failures
    );
    transaction.state = "rolled_back";
    if (failures.length > 0) {
      throw new PersonalMeshEntitlementError(
        "rollback_incomplete",
        failureMessages(failures)
      );
    }
  }
  async finalize(transactionId) {
    const transaction = this.requirePrepared(transactionId);
    if (transaction.state === "finalized") return;
    if (transaction.state !== "committed") {
      throw new PersonalMeshEntitlementError("replacement_failed");
    }
    if (transaction.membershipToken !== void 0) {
      try {
        await this.options.membership.finalizeEviction(
          transaction.membershipToken
        );
      } catch (cause) {
        throw entitlementCause("replacement_failed", cause);
      }
    }
    transaction.state = "finalized";
    this.prepared.delete(transactionId);
  }
  recordPrepared(replaced, membershipToken) {
    const id = this.options.createTransactionId?.() ?? `mesh-capacity-${replaced?.installation.installationId ?? "available"}-${Date.now()}`;
    const transaction = {
      id,
      replaced,
      membershipToken,
      state: "prepared"
    };
    this.prepared.set(id, transaction);
    return transaction;
  }
  requirePrepared(transactionId) {
    const transaction = this.prepared.get(transactionId);
    if (!transaction) {
      throw new PersonalMeshEntitlementError("replacement_failed");
    }
    return transaction;
  }
};
var PersonalMeshRegistrationCoordinator = class {
  constructor(options) {
    this.options = options;
  }
  prepared = /* @__PURE__ */ new Map();
  async prepare(input) {
    const installations = await listPersonalMeshInstallations(
      this.options.registry
    );
    const existing = installations.find(
      (installation) => installation.syncDeviceId === input.syncDeviceId
    );
    if (existing) {
      let ensured;
      try {
        ensured = await this.options.registry.ensureInstallation?.(existing, input) ?? existing;
      } catch (cause) {
        throw entitlementCause("registration_failed", cause);
      }
      const prepared = this.recordPrepared(ensured, false);
      return prepared;
    }
    let replacement;
    let membershipToken;
    if (installations.length >= (this.options.registry.maxDevices?.() ?? PERSONAL_MESH_DEVICE_CAP)) {
      const candidate = personalMeshEvictionOrder(installations, input)[0];
      if (!candidate) {
        throw new PersonalMeshEntitlementError("replacement_failed");
      }
      replacement = { installation: candidate };
      if (!isUnclaimedSeat(candidate)) {
        try {
          membershipToken = await this.options.membership.prepareEviction(candidate);
        } catch (cause) {
          if (cause instanceof PersonalMeshEntitlementError) throw cause;
          membershipToken = void 0;
        }
      }
      try {
        await this.options.registry.deregisterInstallation(
          candidate.installationId
        );
      } catch (cause) {
        if (membershipToken !== void 0) {
          await this.options.membership.rollbackEviction(membershipToken).catch(() => {
          });
        }
        throw entitlementCause("replacement_failed", cause);
      }
    }
    try {
      const installation = await this.options.registry.registerInstallation(input);
      const prepared = this.recordPrepared(
        installation,
        true,
        replacement,
        membershipToken
      );
      return prepared;
    } catch (cause) {
      await compensateReplacement(this.options, replacement, membershipToken);
      throw entitlementCause("registration_failed", cause);
    }
  }
  async commit(transactionId) {
    const transaction = this.requirePrepared(transactionId);
    if (transaction.state === "committed") return;
    if (transaction.state === "rolled_back") {
      throw new PersonalMeshEntitlementError("replacement_failed");
    }
    if (transaction.membershipToken !== void 0) {
      try {
        await this.options.membership.commitEviction(
          transaction.membershipToken
        );
      } catch (cause) {
        await this.rollback(transactionId);
        throw entitlementCause("replacement_failed", cause);
      }
    }
    transaction.state = "committed";
  }
  async rollback(transactionId) {
    const transaction = this.requirePrepared(transactionId);
    if (transaction.state === "rolled_back") return;
    if (transaction.state === "finalized") {
      throw new PersonalMeshEntitlementError("rollback_incomplete");
    }
    const failures = [];
    if (transaction.registrationCreated) {
      await this.options.registry.deregisterInstallation(transaction.installation.installationId).catch((cause) => failures.push(cause));
    }
    await compensateReplacement(
      this.options,
      transaction.replaced,
      transaction.membershipToken,
      failures
    );
    transaction.state = "rolled_back";
    if (failures.length > 0) {
      throw new PersonalMeshEntitlementError(
        "rollback_incomplete",
        failureMessages(failures)
      );
    }
  }
  async finalize(transactionId) {
    const transaction = this.requirePrepared(transactionId);
    if (transaction.state === "finalized") return;
    if (transaction.state !== "committed") {
      throw new PersonalMeshEntitlementError("registration_failed");
    }
    if (transaction.membershipToken !== void 0) {
      try {
        await this.options.membership.finalizeEviction(
          transaction.membershipToken
        );
      } catch (cause) {
        throw entitlementCause("replacement_failed", cause);
      }
    }
    transaction.state = "finalized";
    this.prepared.delete(transactionId);
  }
  get(transactionId) {
    return this.prepared.get(transactionId);
  }
  recordPrepared(installation, registrationCreated, replaced, membershipToken) {
    const id = this.options.createTransactionId?.() ?? `mesh-registration-${installation.installationId}-${Date.now()}`;
    const transaction = {
      id,
      installation,
      registrationCreated,
      replaced,
      membershipToken,
      state: "prepared"
    };
    this.prepared.set(id, transaction);
    return transaction;
  }
  requirePrepared(transactionId) {
    const transaction = this.prepared.get(transactionId);
    if (!transaction) {
      throw new PersonalMeshEntitlementError("registration_failed");
    }
    return transaction;
  }
};
async function listPersonalMeshInstallations(registry) {
  let installations;
  try {
    installations = await registry.listInstallations();
  } catch (cause) {
    if (cause instanceof PersonalMeshEntitlementError) throw cause;
    throw entitlementCause("network_unavailable", cause);
  }
  if (!personalMeshInstallationsAreValid(installations)) {
    throw new PersonalMeshEntitlementError(
      "mapping_required",
      "A licensed installation is missing required Sync identity metadata."
    );
  }
  return installations;
}
function admitCachedPersonalMeshInstallations(installations) {
  return personalMeshInstallationsAreValid(installations) ? cloneInstallations(installations) : void 0;
}
function personalMeshInstallationsAreValid(installations) {
  return installations.every(
    (installation) => typeof installation.installationId === "string" && installation.installationId.trim().length > 0 && typeof installation.syncDeviceId === "string" && typeof installation.deviceName === "string" && isDevicePlatform(installation.platform) && safeTimestamp(installation.lastActiveAt) && safeTimestamp(installation.createdAt)
  );
}
function isDevicePlatform(value) {
  return value === "macos" || value === "windows" || value === "linux" || value === "android" || value === "ios";
}
function personalMeshFallbackDeviceName(platform, syncDeviceId) {
  const fingerprint = syncDeviceId.trim().slice(0, 8);
  return fingerprint ? `${platform} device (${fingerprint})` : `${platform} device`;
}
var isUnclaimedSeat = (installation) => installation.syncDeviceId.trim().length === 0;
async function compensateReplacement(options, replacement, membershipToken, failures = []) {
  if (replacement) {
    await options.registry.restoreInstallation(replacement.installation).catch((cause) => failures.push(cause));
  }
  if (membershipToken !== void 0) {
    await options.membership.rollbackEviction(membershipToken).catch((cause) => failures.push(cause));
  }
}
function failureMessages(failures) {
  return failures.map(
    (failure) => failure instanceof Error ? failure.message : String(failure)
  ).join("; ");
}
function personalMeshEntitlementErrorMessage(code) {
  switch (code) {
    case "license_conflict":
      return "These devices use different Pro licenses.";
    case "mapping_required":
      return "The oldest licensed installation cannot be matched to a Sync device.";
    case "network_unavailable":
      return "The license service could not be reached. Existing offline access is unchanged.";
    case "neither_licensed":
      return "At least one device must have an active Pro license.";
    case "registration_failed":
      return "The new device could not be registered.";
    case "replacement_failed":
      return "The oldest installation could not be replaced safely.";
    case "rollback_incomplete":
      return "The device registry needs reconciliation before pairing can continue.";
    case "secure_storage_unavailable":
      return "The license could not be saved in protected storage.";
  }
}
function reconciliationSnapshot(state, registry, installations = registry.installations.length, issue) {
  const actionRequired = state === "action_required";
  const copy = state === "idle" ? {
    title: "License status",
    description: "License installations have not been checked yet."
  } : state === "checking" ? {
    title: "Checking license installations",
    description: "Existing offline access stays active while this is checked."
  } : state === "offline" ? {
    title: "License service unavailable",
    description: "Existing offline access is unchanged. Retry when the network returns."
  } : issue === "replacement_incomplete" ? {
    title: "Device replacement needs attention",
    description: "The oldest Sync membership could not be removed. Retry to finish the device replacement."
  } : issue === "mapping_required" ? {
    title: "Device mapping needs repair",
    description: "A licensed installation cannot be matched to its Sync membership."
  } : issue === "installation_limit_exceeded" ? {
    title: "Too many licensed installations",
    description: "The licensed-device registry needs reconciliation before another device can pair."
  } : issue === "local_registration_missing" ? {
    title: "This device is not registered",
    description: "Reconnect to the license service before changing the personal mesh."
  } : {
    title: "License installations ready",
    description: `${installations} of ${registry.maxDevices ?? PERSONAL_MESH_DEVICE_CAP} installations registered.`
  };
  return {
    state,
    installations,
    registry: cloneRegistry(registry),
    ...issue ? { issue } : {},
    copy,
    actions: {
      retry: {
        visible: state === "offline" || actionRequired,
        enabled: state === "offline" || actionRequired
      }
    }
  };
}
function cloneInstallations(installations) {
  return installations.map((installation) => ({ ...installation }));
}
function cloneRegistry(registry) {
  return { ...registry, installations: cloneInstallations(registry.installations) };
}
var unavailableRegistry = () => ({ freshness: "unavailable", maxDevices: 0, installations: [] });
function entitlementCause(code, cause) {
  if (cause instanceof PersonalMeshEntitlementError) return cause;
  return new PersonalMeshEntitlementError(
    code,
    cause instanceof Error ? cause.message : String(cause)
  );
}

// src/pairing/entitlement.ts
var MAX_PAIRING_ENTITLEMENT_CREDENTIAL_BYTES = 64 * 1024;
var PairingEntitlementCoordinator = class {
  constructor(options) {
    this.options = options;
  }
  localClaim;
  remoteClaim;
  preparedImportId;
  preparedExportId;
  entitlementId;
  claimSent = false;
  credentialSent = false;
  readySent = false;
  localReady = false;
  remoteReady = false;
  commitSent = false;
  committed = false;
  readyForTrust = false;
  failed = false;
  async start() {
    const outbound = await this.ensureClaim();
    return { outbound, readyForTrust: false };
  }
  async receive(payload) {
    if (this.failed) {
      return { outbound: [], readyForTrust: false };
    }
    const outbound = await this.ensureClaim();
    try {
      switch (payload.kind) {
        case "claim":
          this.remoteClaim = admitClaim(payload.claim);
          outbound.push(...await this.resolveClaims());
          break;
        case "credential":
          outbound.push(...await this.receiveCredential(payload));
          break;
        case "ready":
          this.requireEntitlementId(payload.entitlementId);
          this.remoteReady = true;
          outbound.push(...await this.maybeCommit());
          break;
        case "commit":
          this.requireEntitlementId(payload.entitlementId);
          if (this.options.role !== "responder" || !this.localReady || !this.remoteReady) {
            throw new PersonalMeshEntitlementError("registration_failed");
          }
          await this.commitPrepared();
          this.readyForTrust = true;
          outbound.push(
            message({ kind: "ack", entitlementId: payload.entitlementId })
          );
          break;
        case "ack":
          this.requireEntitlementId(payload.entitlementId);
          if (this.options.role !== "initiator" || !this.commitSent) {
            throw new PersonalMeshEntitlementError("registration_failed");
          }
          this.readyForTrust = true;
          break;
        case "reject":
          throw new PersonalMeshEntitlementError(payload.code);
      }
      return { outbound, readyForTrust: this.readyForTrust };
    } catch (cause) {
      this.failed = true;
      try {
        await this.rollback();
      } catch (rollbackCause) {
        throw new AggregateError(
          [cause, rollbackCause],
          "Pairing entitlement failed and rollback was incomplete."
        );
      }
      throw cause;
    }
  }
  async rollback() {
    const importId = this.preparedImportId;
    const exportId = this.preparedExportId;
    this.preparedImportId = void 0;
    this.preparedExportId = void 0;
    const failures = [];
    if (importId) {
      await this.options.adapter.rollbackImport(importId).catch((cause) => failures.push(cause));
    }
    if (exportId) {
      await this.options.adapter.rollbackExport(exportId).catch((cause) => failures.push(cause));
    }
    if (failures.length > 0) {
      throw new PersonalMeshEntitlementError("rollback_incomplete");
    }
  }
  async finalize() {
    const importId = this.preparedImportId;
    const exportId = this.preparedExportId;
    this.preparedImportId = void 0;
    this.preparedExportId = void 0;
    if (importId) {
      await this.options.adapter.finalizeImport(importId);
    }
    if (exportId) {
      await this.options.adapter.finalizeExport(exportId);
    }
  }
  async ensureClaim() {
    if (!this.localClaim) {
      this.localClaim = admitClaim(await this.options.adapter.inspect());
    }
    if (this.claimSent) return [];
    this.claimSent = true;
    return [message({ kind: "claim", claim: this.localClaim })];
  }
  async resolveClaims() {
    if (!this.localClaim || !this.remoteClaim) return [];
    const resolution = resolvePairingEntitlement(
      this.localClaim,
      this.remoteClaim
    );
    if (resolution.kind === "failed") {
      this.failed = true;
      return [message({ kind: "reject", code: resolution.code })];
    }
    this.entitlementId = resolution.entitlementId;
    if (resolution.kind === "already_aligned" || resolution.kind === "bootstrap_remote") {
      this.localReady = true;
    }
    const outbound = [];
    if (resolution.kind === "bootstrap_remote" && !this.credentialSent) {
      const prepared = await this.options.adapter.prepareExport(
        this.options.remoteRegistration
      );
      if (!prepared.id.trim()) {
        throw new PersonalMeshEntitlementError("replacement_failed");
      }
      const credential = admitPairingEntitlementCredential(
        prepared.credential
      );
      this.preparedExportId = prepared.id;
      this.credentialSent = true;
      outbound.push(
        message({
          kind: "credential",
          entitlementId: resolution.entitlementId,
          credential
        })
      );
    }
    outbound.push(...this.maybeReady());
    outbound.push(...await this.maybeCommit());
    return outbound;
  }
  async receiveCredential(payload) {
    if (!this.localClaim || !this.remoteClaim) {
      throw new PersonalMeshEntitlementError("registration_failed");
    }
    const resolution = resolvePairingEntitlement(
      this.localClaim,
      this.remoteClaim
    );
    if (resolution.kind !== "bootstrap_local" || resolution.entitlementId !== payload.entitlementId || this.preparedImportId) {
      throw new PersonalMeshEntitlementError("license_conflict");
    }
    const credential = admitPairingEntitlementCredential(payload.credential);
    const prepared = await this.options.adapter.prepareImport(
      credential,
      this.options.localRegistration
    );
    if (!prepared.id.trim()) {
      throw new PersonalMeshEntitlementError("registration_failed");
    }
    this.preparedImportId = prepared.id;
    this.entitlementId = payload.entitlementId;
    this.localReady = true;
    const outbound = this.maybeReady();
    outbound.push(...await this.maybeCommit());
    return outbound;
  }
  maybeReady() {
    if (!this.localReady || this.readySent || !this.entitlementId) return [];
    this.readySent = true;
    return [message({ kind: "ready", entitlementId: this.entitlementId })];
  }
  async maybeCommit() {
    if (this.options.role !== "initiator" || !this.localReady || !this.remoteReady || this.commitSent || !this.entitlementId) {
      return [];
    }
    await this.commitPrepared();
    this.commitSent = true;
    return [message({ kind: "commit", entitlementId: this.entitlementId })];
  }
  async commitPrepared() {
    if (this.committed) return;
    if (this.preparedImportId) {
      await this.options.adapter.commitImport(this.preparedImportId);
    }
    if (this.preparedExportId) {
      await this.options.adapter.commitExport(this.preparedExportId);
    }
    this.committed = true;
  }
  requireEntitlementId(value) {
    if (!this.entitlementId || value !== this.entitlementId) {
      throw new PersonalMeshEntitlementError("license_conflict");
    }
  }
};
function message(payload) {
  return {
    type: "pair_entitlement",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload
  };
}
function admitClaim(claim) {
  if (claim.status === "unlicensed") return { status: "unlicensed" };
  if (claim.status !== "licensed" || typeof claim.entitlementId !== "string" || !claim.entitlementId.trim() || claim.entitlementId.length > 256) {
    throw new PersonalMeshEntitlementError("license_conflict");
  }
  return { status: "licensed", entitlementId: claim.entitlementId };
}
function admitPairingEntitlementCredential(credential) {
  if (!credential || typeof credential !== "object") {
    throw new PersonalMeshEntitlementError("registration_failed");
  }
  const record8 = credential;
  const entitlementId = typeof record8.entitlementId === "string" ? record8.entitlementId.trim() : "";
  const secret = typeof record8.secret === "string" ? record8.secret : "";
  const expiresAt = record8.expiresAt === null || typeof record8.expiresAt === "string" ? record8.expiresAt : void 0;
  const maxDevices = record8.maxDevices === void 0 ? 5 : record8.maxDevices;
  if (!validPairingCredentialIdentity(record8.version, entitlementId, secret) || !validPairingCredentialExpiry(expiresAt) || !validPositiveInteger(maxDevices) || !validTimestamp(record8.verifiedAt)) {
    throw new PersonalMeshEntitlementError("registration_failed");
  }
  const admitted = {
    version: 1,
    entitlementId,
    secret,
    expiresAt,
    maxDevices,
    verifiedAt: record8.verifiedAt
  };
  let encoded;
  try {
    encoded = JSON.stringify(admitted);
  } catch {
    throw new PersonalMeshEntitlementError("secure_storage_unavailable");
  }
  if (encoded === void 0 || new TextEncoder().encode(encoded).length > MAX_PAIRING_ENTITLEMENT_CREDENTIAL_BYTES) {
    throw new PersonalMeshEntitlementError("secure_storage_unavailable");
  }
  return admitted;
}
function validPairingCredentialIdentity(version, entitlementId, secret) {
  return version === 1 && Boolean(entitlementId) && entitlementId.length <= 256 && Boolean(secret.trim());
}
function validPairingCredentialExpiry(value) {
  return value === null || typeof value === "string" && value.length <= 512;
}
function validPositiveInteger(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
function validTimestamp(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

// src/pairing/index.ts
function createPairingState(localDevice, membershipId) {
  return {
    status: "idle",
    localDevice,
    membershipId,
    ephemeral: createPairingEphemeralIdentity()
  };
}
function createPairRequest(state) {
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
      ...state.authenticator?.kind === "mesh" ? { auth: "mesh" } : {}
    }
  };
}
function createPairChallenge(state, proof) {
  return {
    type: "pair_challenge",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      version: PAIRING_PROTOCOL_VERSION,
      publicKey: state.ephemeral.publicKey,
      nonce: state.ephemeral.nonce,
      proof,
      timestamp: Date.now()
    }
  };
}
function createPairResponse(proof, localDevice) {
  return {
    type: "pair_response",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      version: PAIRING_PROTOCOL_VERSION,
      proof,
      deviceInfo: localDevice
    }
  };
}
function createPairConfirm(localDevice) {
  return {
    type: "pair_confirm",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      deviceInfo: localDevice
    }
  };
}
function createPairComplete(localDevice) {
  return {
    type: "pair_complete",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      deviceInfo: localDevice
    }
  };
}
function createPairAck(localDevice) {
  return {
    type: "pair_ack",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      deviceInfo: localDevice
    }
  };
}
function createPairReject(reason, deviceInfo) {
  return {
    type: "pair_reject",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      reason,
      ...deviceInfo ? { deviceInfo } : {}
    }
  };
}
function handlePairingMessage(state, message2, authenticator) {
  switch (message2.type) {
    case "pair_request": {
      const msg = message2;
      const remoteDevice = msg.payload.deviceInfo;
      if (!authenticator) {
        return {
          newState: {
            ...state,
            status: "waiting",
            remoteDevice,
            membershipId: msg.payload.membershipId
          }
        };
      }
      const transcript = createTranscript({
        membershipId: msg.payload.membershipId,
        initiatorDevice: remoteDevice,
        responderDevice: state.localDevice,
        initiatorPublicKey: msg.payload.publicKey,
        responderPublicKey: state.ephemeral.publicKey,
        initiatorNonce: msg.payload.nonce,
        responderNonce: state.ephemeral.nonce
      });
      const material = derivePairingV2KeyMaterial({
        authenticator,
        transcript,
        localRole: "responder",
        localSecretKey: state.ephemeral.secretKey,
        remotePublicKey: msg.payload.publicKey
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
          expectedRemoteProof: material.expectedRemoteProof
        },
        response: challengeMsg
      };
    }
    case "pair_challenge": {
      const msg = message2;
      if (!authenticator || !state.remoteDevice) {
        return {
          newState: {
            ...state,
            status: "failed",
            error: "Missing pairing authenticator or remote device"
          }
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
        responderNonce: msg.payload.nonce
      });
      const material = derivePairingV2KeyMaterial({
        authenticator,
        transcript,
        localRole: "initiator",
        localSecretKey: state.ephemeral.secretKey,
        remotePublicKey: msg.payload.publicKey
      });
      if (!verifyPairingV2Proof(material.expectedRemoteProof, msg.payload.proof)) {
        return rejectedCodeState(state);
      }
      const responseMsg = createPairResponse(
        material.localProof,
        state.localDevice
      );
      return {
        newState: {
          ...state,
          status: "verifying",
          transcriptRemoteDeviceId: state.remoteDevice.id,
          sharedSecret: material.sharedSecret,
          transcriptHash: material.transcriptHash,
          expectedRemoteProof: material.expectedRemoteProof
        },
        response: responseMsg
      };
    }
    case "pair_response": {
      const msg = message2;
      if (!state.sharedSecret || !state.expectedRemoteProof) {
        return failedPairingState(state, "Invalid pairing state");
      }
      const isValid = verifyPairingV2Proof(
        state.expectedRemoteProof,
        msg.payload.proof
      );
      if (isValid) {
        if (!matchesTranscriptIdentity(state, msg.payload.deviceInfo)) {
          return rejectedIdentityState(state);
        }
        return {
          newState: {
            ...state,
            status: "verifying"
          }
        };
      }
      return rejectedCodeState(state);
    }
    case "pair_confirm": {
      const msg = message2;
      if (!matchesTranscriptIdentity(state, msg.payload.deviceInfo)) {
        return rejectedIdentityState(state);
      }
      return {
        newState: {
          ...state,
          status: "verifying"
        },
        response: createPairComplete(state.localDevice),
        persistTrust: true
      };
    }
    case "pair_complete": {
      const msg = message2;
      if (!matchesTranscriptIdentity(state, msg.payload.deviceInfo)) {
        return rejectedIdentityState(state);
      }
      return {
        newState: {
          ...state,
          status: "success"
        },
        response: createPairAck(state.localDevice)
      };
    }
    case "pair_ack": {
      const msg = message2;
      if (!matchesTranscriptIdentity(state, msg.payload.deviceInfo)) {
        return rejectedIdentityState(state);
      }
      return {
        newState: {
          ...state,
          status: "success"
        }
      };
    }
    case "pair_reject": {
      const msg = message2;
      return {
        newState: {
          ...state,
          status: "failed",
          error: msg.payload.reason
        }
      };
    }
    default:
      return { newState: state };
  }
}
function createTranscript(input) {
  return {
    version: PAIRING_PROTOCOL_VERSION,
    membershipId: input.membershipId,
    initiatorDeviceId: input.initiatorDevice.id,
    responderDeviceId: input.responderDevice.id,
    initiatorPublicKey: input.initiatorPublicKey,
    responderPublicKey: input.responderPublicKey,
    initiatorNonce: input.initiatorNonce,
    responderNonce: input.responderNonce
  };
}
function failedPairingState(state, error) {
  return {
    newState: {
      ...state,
      status: "failed",
      error
    }
  };
}
function rejectedCodeState(state) {
  return {
    newState: {
      ...state,
      status: "failed",
      error: "code_mismatch"
    },
    response: createPairReject("code_mismatch")
  };
}
function matchesTranscriptIdentity(state, claimed) {
  return state.transcriptRemoteDeviceId !== void 0 && claimed.id === state.transcriptRemoteDeviceId;
}
function rejectedIdentityState(state) {
  return {
    newState: {
      ...state,
      status: "failed",
      error: "protocol_error"
    },
    response: createPairReject("protocol_error")
  };
}
function createPairedDevice(state) {
  if (state.status !== "success" || !state.remoteDevice || !state.sharedSecret) {
    return null;
  }
  return {
    ...state.remoteDevice,
    sharedSecret: state.sharedSecret,
    ...state.membershipId ? { membershipId: state.membershipId } : {},
    pairedAt: Date.now()
  };
}
function isPaired(deviceId, pairedDevices) {
  return pairedDevices.some((d) => d.id === deviceId);
}
function getPairedDevice(deviceId, pairedDevices) {
  return pairedDevices.find((d) => d.id === deviceId);
}
function updateLastConnected(deviceId, pairedDevices) {
  return pairedDevices.map(
    (d) => d.id === deviceId ? { ...d, lastConnected: Date.now() } : d
  );
}
function removePairedDevice(deviceId, pairedDevices) {
  return pairedDevices.filter((d) => d.id !== deviceId);
}

// src/network-endpoint.ts
var OFFGRID_SYNC_PORT = 37878;
function parseSyncPort(value) {
  const port = typeof value === "number" ? value : Number(String(value).trim());
  return Number.isSafeInteger(port) && port >= 1024 && port <= 65535 ? port : void 0;
}
function ipv4Octets(value) {
  const parts = value.trim().split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) {
    return void 0;
  }
  const octets = parts.map(Number);
  return octets.every((octet) => octet >= 0 && octet <= 255) ? octets : void 0;
}
function validDnsLabel(label) {
  return label.length >= 1 && label.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label);
}
function parsePrivateNetworkHost(value) {
  if (typeof value !== "string") return void 0;
  const normalized = value.trim().toLowerCase().replace(/\.$/, "");
  const octets = ipv4Octets(normalized);
  if (octets) return octets.join(".");
  if (/^\d+(?:\.\d+){3}$/.test(normalized)) return void 0;
  if (!normalized || normalized.length > 253) return void 0;
  return normalized.split(".").every(validDnsLabel) ? normalized : void 0;
}
function isDialableRemoteHost(value) {
  const host = parsePrivateNetworkHost(value);
  return !!host && host !== "0.0.0.0" && host !== "127.0.0.1" && host !== "localhost";
}
function mergeAuthenticatedEndpointFacts(previous, current) {
  return {
    ...previous,
    ...current,
    host: isDialableRemoteHost(current.host) ? current.host : previous.host,
    gatewayPort: parseSyncPort(current.gatewayPort) ?? previous.gatewayPort,
    privateHost: isDialableRemoteHost(current.privateHost) ? current.privateHost : previous.privateHost
  };
}
function withPrivateNetworkEndpoint(device, hostInput, portInput) {
  const host = parsePrivateNetworkHost(hostInput);
  const port = parseSyncPort(portInput);
  if (!host)
    throw new Error("Enter a valid device IP address or machine name.");
  if (!port) throw new Error("Enter a port from 1024 to 65535.");
  return { ...device, host, port };
}
function privateNetworkConnectionFailureMessage(error, deviceName) {
  const message2 = error instanceof Error ? error.message : String(error);
  if (!/no transport route could connect|connection timed out|ECONNREFUSED|EHOSTUNREACH|ENETUNREACH/i.test(
    message2
  )) {
    return void 0;
  }
  return `Could not reach ${deviceName} at this private address. Connect the private network on both devices, then try again.`;
}

// src/pairing-qr.ts
var PAIRING_QR_VERSION = 1;
var PAIRING_QR_MAX_ROUTES = 4;
var PAIRING_QR_MAX_ENCODED_BYTES = 900;
var PAIRING_QR_VALIDITY_MS = 10 * 60 * 1e3;
var PAIRING_QR_FUTURE_CLOCK_SKEW_MS = 2 * 60 * 1e3;
var PAIRING_QR_SCHEME = "offgrid:";
var PAIRING_QR_HOST = "pair";
var DEVICE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,255}$/;
var APP_VERSION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,31}$/;
var PLATFORMS = /* @__PURE__ */ new Set([
  "macos",
  "windows",
  "linux",
  "android",
  "ios"
]);
var QUERY_KEYS = /* @__PURE__ */ new Set([
  "name",
  "platform",
  "appVersion",
  "code",
  "issuedAt",
  "route"
]);
function projectPairingQrRoutes(candidates) {
  const routes = [];
  const seen = /* @__PURE__ */ new Set();
  for (const candidate of candidates) {
    const host = parseNumericRouteHost(candidate.host);
    const port = parseSyncPort(candidate.port);
    if (!host || !port) continue;
    if (host.kind === "lan" && typeof candidate.interfaceName === "string" && isVirtualInterface(candidate.interfaceName)) {
      continue;
    }
    const route = { kind: host.kind, host: host.host, port };
    const identity = serializeRoute(route);
    if (seen.has(identity)) continue;
    seen.add(identity);
    routes.push(route);
    if (routes.length === PAIRING_QR_MAX_ROUTES) break;
  }
  return routes;
}
function validatePairingQrRoute(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return void 0;
  }
  const candidate = value;
  if (candidate.kind !== "lan" && candidate.kind !== "tailscale") {
    return void 0;
  }
  const port = parseSyncPort(candidate.port);
  const host = parseRouteHost(candidate.kind, candidate.host);
  return port && host ? { kind: candidate.kind, host, port } : void 0;
}
function encodePairingQrPayload(input, now = Date.now()) {
  const device = parseDevice(input.device);
  const pairingCode = parsePairingCode(input.pairingCode);
  const routes = canonicalEncodeRoutes(input.routes);
  const issuedAt = requireClock(now);
  if (!device || !pairingCode) throw new Error("Invalid pairing QR payload.");
  if (routes.length === 0) {
    throw new Error("A pairing QR code needs a reachable LAN or Tailscale route.");
  }
  const url = new URL(`${PAIRING_QR_SCHEME}//${PAIRING_QR_HOST}`);
  url.pathname = `/v${PAIRING_QR_VERSION}/${encodeURIComponent(device.id)}`;
  url.searchParams.set("name", device.name);
  url.searchParams.set("platform", device.platform);
  url.searchParams.set("appVersion", device.version);
  url.searchParams.set("code", pairingCode);
  url.searchParams.set("issuedAt", String(issuedAt));
  for (const route of routes) {
    url.searchParams.append("route", serializeRoute(route));
  }
  const encoded = url.toString();
  if (encoded.length > PAIRING_QR_MAX_ENCODED_BYTES) {
    throw new Error("The pairing QR payload is too large.");
  }
  return encoded;
}
function validatePairingQrPayload(value, options = {}) {
  const decoded = decodePairingQrPayload(value);
  if (!decoded.ok) return decoded;
  const { device, pairingCode, issuedAt, routes } = decoded;
  const now = requireClock(options.now ?? Date.now());
  if (issuedAt > now + PAIRING_QR_FUTURE_CLOCK_SKEW_MS || now - issuedAt > PAIRING_QR_VALIDITY_MS) {
    return { ok: false, reason: "stale" };
  }
  if (options.expectedDeviceId !== void 0 && options.expectedDeviceId !== device.id) {
    return { ok: false, reason: "wrong_device" };
  }
  if (options.expectedPairingCode !== void 0) {
    const expectedPairingCode = parsePairingCode(options.expectedPairingCode);
    if (!expectedPairingCode || expectedPairingCode !== pairingCode) {
      return { ok: false, reason: "stale" };
    }
  }
  return {
    ok: true,
    payload: {
      version: PAIRING_QR_VERSION,
      device,
      pairingCode,
      issuedAt,
      routes
    }
  };
}
function parsePairingQrPayload(value, options = {}) {
  const result = validatePairingQrPayload(value, options);
  return result.ok ? result.payload : void 0;
}
function parseDevice(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return void 0;
  }
  const candidate = value;
  if (typeof candidate.id !== "string" || !DEVICE_ID_PATTERN.test(candidate.id) || typeof candidate.name !== "string" || candidate.name !== candidate.name.trim() || candidate.name.length < 1 || candidate.name.length > 100 || hasUnsafeText(candidate.name) || typeof candidate.platform !== "string" || !PLATFORMS.has(candidate.platform) || typeof candidate.version !== "string" || !APP_VERSION_PATTERN.test(candidate.version)) {
    return void 0;
  }
  return {
    id: candidate.id,
    name: candidate.name,
    platform: candidate.platform,
    version: candidate.version
  };
}
function decodePairingQrPayload(value) {
  const urlResult = parsePairingQrUrl(value);
  if (!urlResult.ok) return urlResult;
  const { url, deviceId } = urlResult;
  const name = oneQueryValue(url, "name");
  const platform = oneQueryValue(url, "platform");
  const appVersion = oneQueryValue(url, "appVersion");
  const code = oneQueryValue(url, "code");
  const issuedAtValue = oneQueryValue(url, "issuedAt");
  if (!name || !platform || !appVersion || !code || !issuedAtValue) {
    return malformedResult();
  }
  const device = parseDevice({ id: deviceId, name, platform, version: appVersion });
  const pairingCode = parsePairingCode(code);
  const issuedAt = parseTimestamp(issuedAtValue);
  const routes = parseQrRoutes(url.searchParams.getAll("route"));
  if (!device || !pairingCode || pairingCode !== code || issuedAt === void 0 || !routes) {
    return malformedResult();
  }
  return { ok: true, device, pairingCode, issuedAt, routes };
}
function requireClock(value) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("The pairing QR clock must be a non-negative integer timestamp.");
  }
  return value;
}
function parseTimestamp(value) {
  if (!/^(?:0|[1-9]\d{0,15})$/.test(value)) return void 0;
  const timestamp4 = Number(value);
  return Number.isSafeInteger(timestamp4) ? timestamp4 : void 0;
}
function parsePairingQrUrl(value) {
  if (typeof value !== "string" || value.length === 0 || value.length > PAIRING_QR_MAX_ENCODED_BYTES) {
    return malformedResult();
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    return malformedResult();
  }
  if (!hasValidQrAuthority(url)) return malformedResult();
  const path = url.pathname.match(/^\/v(\d+)\/([^/]+)$/);
  if (!path) return malformedResult();
  if (Number(path[1]) !== PAIRING_QR_VERSION) {
    return { ok: false, reason: "unsupported_version" };
  }
  try {
    const deviceId = decodeURIComponent(path[2]);
    return encodeURIComponent(deviceId) === path[2] ? { ok: true, url, deviceId } : malformedResult();
  } catch {
    return malformedResult();
  }
}
function hasValidQrAuthority(url) {
  return url.protocol === PAIRING_QR_SCHEME && url.hostname === PAIRING_QR_HOST && !url.username && !url.password && !url.port && !url.hash && ![...url.searchParams.keys()].some((key) => !QUERY_KEYS.has(key));
}
function parseQrRoutes(values) {
  if (values.length === 0 || values.length > PAIRING_QR_MAX_ROUTES) {
    return void 0;
  }
  const routes = [];
  const seen = /* @__PURE__ */ new Set();
  for (const value of values) {
    const route = parseSerializedRoute(value);
    if (!route || seen.has(value)) return void 0;
    seen.add(value);
    routes.push(route);
  }
  return routes;
}
function malformedResult() {
  return { ok: false, reason: "malformed" };
}
function hasUnsafeText(value) {
  return [...value].some((character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    return codePoint <= 31 || codePoint >= 127 && codePoint <= 159 || codePoint >= 8232 && codePoint <= 8238 || codePoint >= 8294 && codePoint <= 8297;
  });
}
function canonicalEncodeRoutes(values) {
  const routes = [];
  const seen = /* @__PURE__ */ new Set();
  for (const value of values) {
    const route = validatePairingQrRoute(value);
    if (!route) throw new Error("A pairing QR route is invalid or unsafe.");
    const identity = serializeRoute(route);
    if (seen.has(identity)) continue;
    seen.add(identity);
    routes.push(route);
    if (routes.length > PAIRING_QR_MAX_ROUTES) {
      throw new Error(`A pairing QR code supports at most ${PAIRING_QR_MAX_ROUTES} routes.`);
    }
  }
  return routes;
}
function parseSerializedRoute(value) {
  const parts = value.split("|");
  if (parts.length !== 3) return void 0;
  const [kind, host, port] = parts;
  const route = validatePairingQrRoute({ kind, host, port });
  return route && serializeRoute(route) === value ? route : void 0;
}
function serializeRoute(route) {
  return `${route.kind}|${route.host}|${route.port}`;
}
function parseRouteHost(kind, value) {
  const numeric = parseNumericRouteHost(value);
  if (numeric) return numeric.kind === kind ? numeric.host : void 0;
  if (kind !== "tailscale" || typeof value !== "string") return void 0;
  const host = value.trim().toLowerCase().replace(/\.$/, "");
  if (host.length > 253 || host === "ts.net" || !host.endsWith(".ts.net") || !host.split(".").every(validDnsLabel2)) {
    return void 0;
  }
  return host;
}
function parseNumericRouteHost(value) {
  if (typeof value !== "string") return void 0;
  const octets = parseIpv4(value.trim());
  if (!octets) return void 0;
  const [a, b, , d] = octets;
  if (d === 0 || d === 255) return void 0;
  if (a === 10 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168) {
    return { kind: "lan", host: octets.join(".") };
  }
  if (a === 100 && b >= 64 && b <= 127) {
    return { kind: "tailscale", host: octets.join(".") };
  }
  return void 0;
}
function parseIpv4(value) {
  const parts = value.split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) {
    return void 0;
  }
  const octets = parts.map(Number);
  return octets.every((octet) => octet >= 0 && octet <= 255) ? octets : void 0;
}
function validDnsLabel2(label) {
  return label.length >= 1 && label.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label);
}
function oneQueryValue(url, key) {
  const values = url.searchParams.getAll(key);
  return values.length === 1 ? values[0] : void 0;
}

// src/subnet-sweep.ts
var DEFAULT_MAX_HOSTS = 1024;
var DEFAULT_CONCURRENCY = 128;
function toInt(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
    return void 0;
  }
  return (parts[0] << 24 | parts[1] << 16 | parts[2] << 8 | parts[3]) >>> 0;
}
function toIp(value) {
  return [value >>> 24, value >>> 16 & 255, value >>> 8 & 255, value & 255].join(".");
}
function subnetHosts(network, max = DEFAULT_MAX_HOSTS) {
  const self = toInt(network.address);
  if (self === void 0 || network.prefix < 16 || network.prefix > 30) return [];
  const first = network.address.split(".")[0];
  const second = Number(network.address.split(".")[1]);
  const isPrivate = first === "10" || first === "192" && second === 168 || first === "172" && second >= 16 && second <= 31;
  if (!isPrivate) return [];
  const size = 2 ** (32 - network.prefix);
  const base = (self & ~(size - 1)) >>> 0;
  const lastHost = base + size - 2;
  const hosts = [];
  for (let step = 1; hosts.length < max && step < size; step += 1) {
    const below = self - step;
    const above = self + step;
    if (below > base) hosts.push(toIp(below));
    if (above <= lastHost && hosts.length < max) hosts.push(toIp(above));
    if (below <= base && above > lastHost) break;
  }
  return hosts;
}
async function sweepSubnets(options) {
  const targets = [];
  const seen = /* @__PURE__ */ new Set();
  for (const network of options.networks) {
    for (const host of subnetHosts(network, options.maxHostsPerNetwork)) {
      for (const port of options.ports) {
        const key = `${host}:${port}`;
        if (seen.has(key)) continue;
        seen.add(key);
        targets.push({ host, port });
      }
    }
  }
  const found = [];
  let next = 0;
  const worker = async () => {
    while (next < targets.length && !(options.stopAtFirst && found.length > 0)) {
      const target = targets[next++];
      if (await options.probe(target.host, target.port).catch(() => false)) found.push(target);
    }
  };
  const workers = Math.min(options.concurrency ?? DEFAULT_CONCURRENCY, targets.length);
  await Promise.all(Array.from({ length: workers }, worker));
  return found;
}

// src/peer-link.ts
var initialPeerLink = (hasCredential) => ({
  state: hasCredential ? "trusted" : "unpaired"
});
function reducePeerLink(link, event) {
  switch (event.type) {
    // --- Facts that outrank whatever is in flight -------------------------------------------
    case "revoked":
      return { state: "barred", reason: "revoked" };
    case "user_disconnect":
      return { state: "paused", reason: "user_disconnect" };
    case "credential_forgotten":
      return { state: "unpaired" };
    // A pairing just succeeded and was stored, so every earlier verdict about the old credential is
    // about a credential that no longer exists.
    case "credential_stored":
      return { state: "trusted" };
    // Keygen has spoken again, so no local refusal may stand on the old answer. A device readmitted
    // to the licence must be retried, and it never would be while it sat barred. What the user chose
    // is not a licence verdict and survives.
    case "roster_changed":
      if (link.state === "barred") {
        return { state: "unpaired", reason: "roster_changed" };
      }
      if (link.state === "unpaired" && (link.reason === "at_capacity" || link.reason === "roster_stale" || link.reason === "no_mesh_secret")) {
        return { state: "unpaired", reason: "roster_changed" };
      }
      return link;
    case "authenticated":
      return { state: "connected" };
    // --- The user's hand ---------------------------------------------------------------------
    case "user_connect":
      return link.state === "connected" ? link : { state: link.state === "unpaired" ? "unpaired" : "trusted" };
    // --- Discovery ----------------------------------------------------------------------------
    case "discovered":
      return link;
    case "lost":
      if (link.state === "resuming") return { state: "trusted" };
      if (link.state === "rejoining") {
        return { state: "unpaired", reason: "lost" };
      }
      return link;
    // --- Attempts -----------------------------------------------------------------------------
    case "resume_started":
      return link.state === "trusted" ? { state: "resuming" } : link;
    case "join_started":
      return link.state === "unpaired" || link.state === "disowned" ? { state: "rejoining", reason: link.reason } : link;
    case "resume_failed":
      if (link.state === "paused") return link;
      return event.reason === "unknown_device" ? { state: "disowned", reason: event.reason } : { state: "trusted", reason: event.reason };
    case "join_failed":
      if (link.state === "paused") return link;
      return link.state === "rejoining" ? { state: link.reason === "unknown_device" ? "disowned" : "unpaired", reason: event.reason } : link;
    case "join_refused":
      return event.refusal === "at_capacity" || event.refusal === "roster_stale" || event.refusal === "no_mesh_secret" ? { state: "unpaired", reason: event.refusal } : { state: "barred", reason: event.refusal };
    case "disconnected":
      if (link.state === "paused") return link;
      return link.state === "connected" ? { state: "trusted" } : link.state === "resuming" || link.state === "rejoining" ? { state: "trusted", reason: "disconnected" } : link;
  }
}
function peerLinkAction(link) {
  switch (link.state) {
    case "trusted":
      return "resume";
    case "unpaired":
    case "disowned":
      return "join";
    case "resuming":
    case "rejoining":
    case "connected":
    case "paused":
    case "barred":
      return "wait";
  }
}
function peerLinkStatus(link, present) {
  switch (link.state) {
    case "connected":
      return "connected";
    case "barred":
      return link.reason === "revoked" ? "revocation_pending" : "needs_repair";
    case "disowned":
      return "needs_repair";
    case "paused":
      return "available";
    case "unpaired":
    case "trusted":
    case "resuming":
    case "rejoining":
      return present ? "available" : "offline";
  }
}

// src/peer-link-service.ts
var PeerLinkService = class {
  constructor(options) {
    this.options = options;
  }
  links = /* @__PURE__ */ new Map();
  /**
   * What this device believes about one peer.
   *
   * Seeded from storage the first time it is asked, so a relaunch resumes what it knew instead of
   * treating every saved device as a stranger.
   */
  get(deviceId) {
    const existing = this.links.get(deviceId);
    if (existing) return existing;
    const seeded = initialPeerLink(this.options.hasCredential(deviceId));
    this.links.set(deviceId, seeded);
    return seeded;
  }
  /** The only way any state changes. */
  handle(deviceId, event) {
    const from = this.get(deviceId);
    const to = reducePeerLink(from, event);
    this.options.onTransition?.({ deviceId, from, to, event });
    if (to.state === from.state && to.reason === from.reason) return from;
    this.links.set(deviceId, to);
    this.options.onChanged?.(deviceId, to);
    return to;
  }
  /**
   * What the host should do about a peer it can currently see.
   *
   * Asked on every sighting. A repeat sighting of something already in flight answers `wait`, which
   * is what replaced the two in-flight sets discovery used to keep by hand.
   */
  actionFor(deviceId) {
    return peerLinkAction(this.get(deviceId));
  }
  /** Every peer this service has an opinion about. For projection into a host's store. */
  snapshot() {
    return new Map(this.links);
  }
  /** Drop what is remembered about a peer, e.g. when the user forgets the device entirely. */
  forget(deviceId) {
    this.links.delete(deviceId);
  }
};

// src/wire-timestamp.ts
var HAS_ZONE = /[zZ]$|[+-]\d{2}:?\d{2}$/;
var SQLITE_DATETIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d+)?$/;
var EPOCH_SECONDS_CEILING = 1e11;
function parseWireTimestamp(value) {
  if (value === null || value === void 0) return void 0;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? void 0 : value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) return void 0;
    const ms = value < EPOCH_SECONDS_CEILING ? value * 1e3 : value;
    const date2 = new Date(ms);
    return Number.isNaN(date2.getTime()) ? void 0 : date2;
  }
  const text5 = value.trim();
  if (!text5) return void 0;
  const normalized = SQLITE_DATETIME.test(text5) && !HAS_ZONE.test(text5) ? `${text5.replace(" ", "T")}Z` : text5;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? void 0 : date;
}
function toWireTimestamp(value) {
  return parseWireTimestamp(value)?.toISOString();
}
function wireTimestampMs(value) {
  return parseWireTimestamp(value)?.getTime();
}
var WIRE_TIMESTAMP_FIELDS = /* @__PURE__ */ new Set([
  "created_at",
  "updated_at",
  "createdAt",
  "updatedAt"
]);
function normalizeWireTimestamps(fields) {
  let changed = false;
  const next = {};
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value !== "string" || !WIRE_TIMESTAMP_FIELDS.has(key)) {
      next[key] = value;
      continue;
    }
    const wire = toWireTimestamp(value);
    next[key] = wire ?? value;
    if (wire !== void 0 && wire !== value) changed = true;
  }
  return changed ? next : fields;
}

// src/membership-revocation.ts
var DEFAULT_MEMBERSHIP_REVOCATION_TIMEOUT_MS = 1e4;
function revokeMessage(pending) {
  return {
    type: "membership_revoke",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      membershipId: pending.membershipId,
      revocationId: pending.revocationId,
      requestedAt: pending.requestedAt
    }
  };
}
function acknowledgement(message2, outcome) {
  return {
    type: "membership_ack",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      membershipId: message2.payload.membershipId,
      revocationId: message2.payload.revocationId,
      outcome
    }
  };
}
function tombstoneFor(pending, revokedAt = Date.now()) {
  return {
    deviceId: pending.device.id,
    membershipId: pending.membershipId,
    revocationId: pending.revocationId,
    revocationSecret: pending.revocationSecret,
    revokedAt
  };
}
var MembershipRevocationCoordinator = class {
  constructor(options) {
    this.options = options;
  }
  snapshots = /* @__PURE__ */ new Map();
  deliveries = /* @__PURE__ */ new Map();
  async start() {
    const pending = await this.options.persistence.listPending();
    for (const record8 of pending) {
      this.project(record8, "pending");
      void this.deliver(record8);
    }
  }
  list() {
    return [...this.snapshots.values()].filter(({ dismissedAt }) => dismissedAt === void 0).sort((left, right) => left.requestedAt - right.requestedAt);
  }
  /** An explicit new membership generation supersedes every older revocation for the device. */
  supersede(deviceId) {
    for (const [revocationId, snapshot] of this.snapshots) {
      if (snapshot.device.id === deviceId) this.snapshots.delete(revocationId);
    }
  }
  async forget(deviceId, expectedMembershipId) {
    const existing = await this.options.persistence.getPending(deviceId);
    if (existing) {
      if (expectedMembershipId !== void 0 && existing.membershipId !== expectedMembershipId) {
        return void 0;
      }
      if (existing.dismissedAt !== void 0) {
        if (await this.options.persistence.setPendingDismissed(
          existing.device.id,
          existing.revocationId,
          void 0
        )) {
          delete existing.dismissedAt;
          this.project(existing, "pending");
        }
      }
      await this.deliver(existing);
      return this.snapshots.get(existing.revocationId) ?? this.project(existing, "pending");
    }
    const active = await this.options.persistence.getActive(deviceId);
    if (!active) return void 0;
    const membershipId = active.membershipId ?? deriveLegacyMembershipId(
      active.sharedSecret,
      this.options.localDeviceId,
      active.id
    );
    if (expectedMembershipId !== void 0 && membershipId !== expectedMembershipId) {
      return void 0;
    }
    const pending = {
      device: {
        id: active.id,
        name: active.name,
        platform: active.platform,
        version: active.version,
        host: active.host,
        port: active.port
      },
      membershipId,
      revocationId: generateMessageId(),
      revocationSecret: deriveMembershipRevocationSecret(
        active.sharedSecret,
        membershipId
      ),
      requestedAt: Date.now()
    };
    if (!await this.options.persistence.beginLocal(active, pending)) {
      const raced = await this.options.persistence.getPending(deviceId);
      return raced ? this.snapshots.get(raced.revocationId) ?? this.project(raced, "pending") : void 0;
    }
    this.options.channel.blockApplicationTraffic(deviceId, membershipId);
    this.options.onRevoked?.(deviceId, membershipId, "local");
    const snapshot = this.project(pending, "pending");
    await this.deliver(pending);
    return snapshot;
  }
  async retry(device) {
    let pending = await this.options.persistence.getPending(device.id);
    if (!pending) return false;
    const inFlight = this.deliveries.get(pending.revocationId);
    if (inFlight) {
      await inFlight;
      pending = await this.options.persistence.getPending(device.id);
      if (!pending) return true;
    }
    pending.device = { ...device };
    await this.deliver(pending);
    return true;
  }
  async dismiss(revocationId) {
    const snapshot = this.snapshots.get(revocationId);
    if (!snapshot || snapshot.stage !== "failed" || snapshot.dismissedAt !== void 0) {
      return false;
    }
    const pending = await this.options.persistence.getPending(
      snapshot.device.id
    );
    if (!pending || pending.revocationId !== revocationId) return false;
    const dismissedAt = Date.now();
    if (!await this.options.persistence.setPendingDismissed(
      pending.device.id,
      revocationId,
      dismissedAt
    )) {
      return false;
    }
    pending.dismissedAt = dismissedAt;
    this.project(pending, "failed", snapshot.error);
    return true;
  }
  async receive(deviceId, message2) {
    if (message2.type === "membership_ack") {
      await this.receiveAcknowledgement(deviceId, message2);
      return;
    }
    await this.receiveRevocation(deviceId, message2);
  }
  async deliver(pending) {
    const existing = this.deliveries.get(pending.revocationId);
    if (existing) return existing;
    const delivery = this.deliverOnce(pending).finally(() => {
      this.deliveries.delete(pending.revocationId);
    });
    this.deliveries.set(pending.revocationId, delivery);
    return delivery;
  }
  async deliverOnce(pending) {
    if (!await this.isCurrent(pending)) return;
    this.project(pending, "delivering");
    const message2 = revokeMessage(pending);
    if (this.options.channel.sendOnActiveSession(pending.device.id, message2))
      return;
    try {
      await this.options.channel.connectRestricted(pending);
      if (!this.options.channel.sendOnRestrictedSession(
        pending.device.id,
        pending.membershipId,
        message2
      )) {
        throw new Error(
          "The peer did not accept the restricted revocation session."
        );
      }
    } catch (cause) {
      if (!await this.isCurrent(pending)) return;
      this.project(
        pending,
        "failed",
        cause instanceof Error ? cause.message : String(cause)
      );
    }
  }
  async isCurrent(pending) {
    const current = await this.options.persistence.getPending(
      pending.device.id
    );
    return current?.membershipId === pending.membershipId && current.revocationId === pending.revocationId;
  }
  async receiveRevocation(deviceId, message2) {
    const { membershipId, revocationId, requestedAt } = message2.payload;
    const duplicate = await this.options.persistence.getTombstone(
      deviceId,
      membershipId
    );
    let outcome = duplicate ? "duplicate" : "stale";
    if (!duplicate) {
      const active = await this.options.persistence.getActive(deviceId);
      const activeMembershipId = active ? active.membershipId ?? deriveLegacyMembershipId(
        active.sharedSecret,
        this.options.localDeviceId,
        active.id
      ) : void 0;
      if (active && activeMembershipId === membershipId) {
        const revocationSecret = deriveMembershipRevocationSecret(
          active.sharedSecret,
          membershipId
        );
        const tombstone = {
          deviceId,
          membershipId,
          revocationId,
          revocationSecret,
          revokedAt: Math.max(Date.now(), requestedAt)
        };
        if (await this.options.persistence.applyRemote(active, tombstone)) {
          outcome = "applied";
          this.options.channel.blockApplicationTraffic(deviceId, membershipId);
          this.options.onRevoked?.(deviceId, membershipId, "remote");
        } else {
          const raced = await this.options.persistence.getTombstone(
            deviceId,
            membershipId
          );
          outcome = raced ? "duplicate" : "stale";
        }
      }
    }
    this.options.channel.sendAcknowledgement(
      deviceId,
      membershipId,
      acknowledgement(message2, outcome)
    );
    queueMicrotask(
      () => this.options.channel.closeMembershipSession(deviceId, membershipId)
    );
  }
  async receiveAcknowledgement(deviceId, message2) {
    const pending = await this.options.persistence.getPending(deviceId);
    if (!pending || pending.membershipId !== message2.payload.membershipId || pending.revocationId !== message2.payload.revocationId) {
      return;
    }
    const tombstone = tombstoneFor(pending);
    if (await this.options.persistence.completeLocal(pending, tombstone)) {
      this.project(pending, "completed");
      this.options.channel.closeMembershipSession(
        deviceId,
        pending.membershipId
      );
    }
  }
  project(pending, stage, error) {
    const snapshot = {
      device: pending.device,
      membershipId: pending.membershipId,
      revocationId: pending.revocationId,
      stage,
      requestedAt: pending.requestedAt,
      updatedAt: Date.now(),
      ...pending.dismissedAt !== void 0 ? { dismissedAt: pending.dismissedAt } : {},
      ...error ? { error } : {},
      copy: projectMembershipRevocationCopy(stage, pending.device.name, error),
      actions: {
        retry: {
          visible: stage === "failed" && pending.dismissedAt === void 0,
          enabled: stage === "failed" && pending.dismissedAt === void 0,
          label: "Retry eviction"
        },
        dismiss: {
          visible: stage === "failed" && pending.dismissedAt === void 0,
          enabled: stage === "failed" && pending.dismissedAt === void 0,
          label: "Dismiss"
        }
      }
    };
    this.snapshots.set(pending.revocationId, snapshot);
    this.options.onChanged?.(snapshot);
    return snapshot;
  }
};
function projectMembershipRevocationCopy(stage, deviceName, error) {
  if (stage === "completed") {
    return {
      title: `${deviceName} was evicted`,
      description: "The device was removed from both sides of the personal mesh."
    };
  }
  if (stage === "failed") {
    return {
      title: `Could not reach ${deviceName}`,
      description: error ?? "The eviction remains queued and can be retried."
    };
  }
  if (stage === "delivering") {
    return {
      title: `Evicting ${deviceName}`,
      description: "Waiting for the other device to confirm removal."
    };
  }
  return {
    title: `Eviction queued for ${deviceName}`,
    description: "The local mesh slot is free. Removal will finish when the device is reachable."
  };
}

// src/personal-mesh-activation.ts
var PERSONAL_MESH_ENTITLEMENT_REVALIDATION_INTERVAL_MS = 5 * 60 * 1e3;
function projectPersonalMeshActivationFailure(code) {
  switch (code) {
    case "capacity_full":
      return {
        code,
        title: "Device limit reached",
        description: "This license has no available device slots.",
        retryable: false
      };
    case "expired":
      return {
        code,
        title: "License expired",
        description: "This license has expired.",
        retryable: false
      };
    case "invalid_credential":
      return {
        code,
        title: "License not accepted",
        description: "That license key is invalid or revoked.",
        retryable: false
      };
    case "service_timeout":
      return {
        code,
        title: "License service is slow to respond",
        description: "The license service did not answer in time. Your connection looks fine - try again.",
        retryable: true
      };
    case "activation_unavailable":
      return {
        code,
        title: "Activation is not ready yet",
        description: "This device could not start the activation. Give it a moment after launch and try again, or restart the app.",
        retryable: true
      };
    case "network_unavailable":
      return {
        code,
        title: "License service unavailable",
        description: "Could not reach the license service. Check your connection and try again.",
        retryable: true
      };
    case "registration_failed":
      return {
        code,
        title: "Device registration failed",
        description: "This license is valid, but this device could not be registered.",
        retryable: true
      };
    case "replacement_failed":
      return {
        code,
        title: "Device replacement failed",
        description: "The oldest licensed installation could not be replaced safely.",
        retryable: true
      };
    case "unidentified_installation":
      return {
        code,
        title: "License has an unrecognized device",
        description: "One device on this license cannot be identified, so no seat could be freed. Remove it from your devices and try again.",
        retryable: true
      };
    case "secure_storage_unavailable":
      return {
        code,
        title: "License could not be saved",
        description: "This license is valid, but this device's keyring is locked or missing, so it could not be saved. Unlock your keyring (on Linux, GNOME Keyring or KWallet) and try again.",
        retryable: true
      };
  }
}
function activationFailureFromEntitlementError(code) {
  switch (code) {
    case "network_unavailable":
      return "network_unavailable";
    case "secure_storage_unavailable":
      return "secure_storage_unavailable";
    case "registration_failed":
      return "registration_failed";
    // A mapping fault is NOT a failed replacement, and saying so cost real debugging time.
    case "mapping_required":
      return "unidentified_installation";
    case "replacement_failed":
    case "rollback_incomplete":
      return "replacement_failed";
    case "license_conflict":
    case "neither_licensed":
      return "invalid_credential";
  }
}

// src/personal-mesh-gossip.ts
var PERSONAL_MESH_GOSSIP_CHANNEL = "personal-mesh-registry-v1";
var PERSONAL_MESH_GOSSIP_VERSION = 1;
var PERSONAL_MESH_GOSSIP_DEDUPE_LIMIT = 256;
var PERSONAL_MESH_GOSSIP_DEDUPE_MS = 24 * 60 * 60 * 1e3;
var PersonalMeshGossipCoordinator = class {
  constructor(adapter) {
    this.adapter = adapter;
  }
  seen = /* @__PURE__ */ new Map();
  async publishRegistryChanged() {
    const message2 = {
      type: "registry_changed",
      version: PERSONAL_MESH_GOSSIP_VERSION,
      id: this.adapter.createEventId?.() ?? generateMessageId(),
      originDeviceId: this.adapter.localDeviceId,
      createdAt: this.now()
    };
    this.remember(message2.id, message2.createdAt);
    this.publish(message2, "publishing", { deliveredTo: [] });
    const deliveredTo = await this.relay(message2);
    this.publish(message2, "settled", { deliveredTo });
    return message2;
  }
  async publishRoutes(values) {
    const routes = canonicalRoutes(values);
    if (routes.length === 0) {
      throw new Error("A route announcement needs a safe LAN or Tailscale route.");
    }
    const message2 = {
      type: "routes_announced",
      version: PERSONAL_MESH_GOSSIP_VERSION,
      id: this.adapter.createEventId?.() ?? generateMessageId(),
      originDeviceId: this.adapter.localDeviceId,
      createdAt: this.now(),
      routes
    };
    this.remember(message2.id, message2.createdAt);
    this.publish(message2, "publishing", { deliveredTo: [] });
    const deliveredTo = await this.relay(message2);
    this.publish(message2, "settled", { deliveredTo });
    return message2;
  }
  async onMessage(sourceDeviceId, value) {
    const message2 = admitPersonalMeshRegistryChangedMessage(value);
    if (!message2) return this.onRoutesMessage(sourceDeviceId, value);
    if (this.hasSeen(message2.id)) return true;
    this.remember(message2.id, message2.createdAt);
    this.publish(message2, "received", { sourceDeviceId, deliveredTo: [] });
    const deliveredTo = await this.relay(message2, sourceDeviceId);
    this.publish(message2, "relayed", { sourceDeviceId, deliveredTo });
    this.publish(message2, "reconciling", { sourceDeviceId, deliveredTo });
    const reconciliation = await this.adapter.reconcile("registry_changed");
    this.publish(message2, "settled", {
      sourceDeviceId,
      deliveredTo,
      reconciliation
    });
    return true;
  }
  async onRoutesMessage(sourceDeviceId, value) {
    const message2 = admitPersonalMeshRoutesAnnouncedMessage(value, this.now());
    if (!message2) return false;
    if (message2.originDeviceId === this.adapter.localDeviceId) return true;
    if (this.hasSeen(message2.id)) return true;
    this.remember(message2.id, message2.createdAt);
    this.publish(message2, "received", { sourceDeviceId, deliveredTo: [] });
    this.publish(message2, "reconciling", {
      sourceDeviceId,
      deliveredTo: []
    });
    const reconciliation = await this.adapter.reconcile("registry_changed");
    if (!rosterAdmits(reconciliation, message2.originDeviceId)) {
      this.publish(message2, "settled", {
        sourceDeviceId,
        deliveredTo: [],
        reconciliation
      });
      return true;
    }
    const deliveredTo = await this.relay(message2, sourceDeviceId);
    this.publish(message2, "relayed", { sourceDeviceId, deliveredTo });
    await this.adapter.onAdmittedRoutes?.({
      originDeviceId: message2.originDeviceId,
      routes: message2.routes.map((route) => ({ ...route }))
    });
    this.publish(message2, "settled", {
      sourceDeviceId,
      deliveredTo,
      reconciliation
    });
    return true;
  }
  async peerConnected(_deviceId) {
    return this.adapter.reconcile("peer_connected");
  }
  async relay(message2, sourceDeviceId) {
    const peers = [...new Set(this.adapter.connectedDeviceIds())].filter(
      (deviceId) => deviceId !== this.adapter.localDeviceId && deviceId !== sourceDeviceId
    );
    const results = await Promise.all(
      peers.map(async (deviceId) => ({
        deviceId,
        delivered: await this.adapter.sendMessage(
          deviceId,
          PERSONAL_MESH_GOSSIP_CHANNEL,
          message2
        )
      }))
    );
    return results.filter((result) => result.delivered).map((result) => result.deviceId);
  }
  hasSeen(id) {
    this.prune();
    return this.seen.has(id);
  }
  remember(id, createdAt) {
    this.prune();
    this.seen.set(id, createdAt);
    while (this.seen.size > PERSONAL_MESH_GOSSIP_DEDUPE_LIMIT) {
      const oldest = this.seen.keys().next().value;
      if (typeof oldest !== "string") break;
      this.seen.delete(oldest);
    }
  }
  prune() {
    const cutoff = this.now() - PERSONAL_MESH_GOSSIP_DEDUPE_MS;
    for (const [id, createdAt] of this.seen) {
      if (createdAt >= cutoff) continue;
      this.seen.delete(id);
    }
  }
  publish(message2, stage, progress) {
    const { sourceDeviceId, deliveredTo, reconciliation } = progress;
    this.adapter.onChanged?.({
      eventId: message2.id,
      originDeviceId: message2.originDeviceId,
      sourceDeviceId,
      stage,
      deliveredTo: [...deliveredTo],
      reconciliation: reconciliation ? {
        state: reconciliation.state,
        issue: reconciliation.issue,
        installations: reconciliation.installations
      } : void 0
    });
  }
  now() {
    return this.adapter.now?.() ?? Date.now();
  }
};
function admitPersonalMeshRoutesAnnouncedMessage(value, now = Date.now()) {
  if (!isRoutesMessageEnvelope(value)) return void 0;
  if (!admitRouteAnnouncementTime(value.createdAt, now)) return void 0;
  const routes = strictRoutes(value.routes);
  if (!routes) return void 0;
  return {
    type: "routes_announced",
    version: PERSONAL_MESH_GOSSIP_VERSION,
    id: value.id,
    originDeviceId: value.originDeviceId,
    createdAt: value.createdAt,
    routes
  };
}
function admitPersonalMeshRegistryChangedMessage(value) {
  if (!isRecord(value)) return void 0;
  const keys = Object.keys(value).sort();
  if (keys.length !== 5 || keys[0] !== "createdAt" || keys[1] !== "id" || keys[2] !== "originDeviceId" || keys[3] !== "type" || keys[4] !== "version" || value.type !== "registry_changed" || value.version !== PERSONAL_MESH_GOSSIP_VERSION || !safeIdentity(value.id, 128) || !safeIdentity(value.originDeviceId, 256) || !Number.isSafeInteger(value.createdAt) || value.createdAt < 0) {
    return void 0;
  }
  return {
    type: "registry_changed",
    version: PERSONAL_MESH_GOSSIP_VERSION,
    id: value.id,
    originDeviceId: value.originDeviceId,
    createdAt: value.createdAt
  };
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isRoutesMessageEnvelope(value) {
  if (!isRecord(value)) return false;
  const keys = Object.keys(value).sort();
  return keys.length === 6 && keys[0] === "createdAt" && keys[1] === "id" && keys[2] === "originDeviceId" && keys[3] === "routes" && keys[4] === "type" && keys[5] === "version" && value.type === "routes_announced" && value.version === PERSONAL_MESH_GOSSIP_VERSION && safeIdentity(value.id, 128) && safeIdentity(value.originDeviceId, 256) && Array.isArray(value.routes) && value.routes.length > 0 && value.routes.length <= PAIRING_QR_MAX_ROUTES;
}
function admitRouteAnnouncementTime(createdAt, now) {
  return Number.isSafeInteger(createdAt) && createdAt >= 0 && Number.isSafeInteger(now) && now >= 0 && createdAt <= now + PAIRING_QR_FUTURE_CLOCK_SKEW_MS && now - createdAt <= PAIRING_QR_VALIDITY_MS;
}
function safeIdentity(value, maxLength) {
  return typeof value === "string" && value.length > 0 && value.length <= maxLength && value.trim() === value;
}
function strictRoutes(values) {
  const routes = [];
  const seen = /* @__PURE__ */ new Set();
  for (const value of values) {
    if (!isRecord(value)) return void 0;
    const keys = Object.keys(value).sort();
    if (keys.length !== 3 || keys[0] !== "host" || keys[1] !== "kind" || keys[2] !== "port") {
      return void 0;
    }
    const route = validatePairingQrRoute(value);
    if (!route || value.kind !== route.kind || value.host !== route.host || value.port !== route.port) {
      return void 0;
    }
    const identity = routeIdentity(route);
    if (seen.has(identity)) return void 0;
    seen.add(identity);
    routes.push(route);
  }
  return routes;
}
function canonicalRoutes(values) {
  const routes = [];
  const seen = /* @__PURE__ */ new Set();
  for (const value of values) {
    const route = validatePairingQrRoute(value);
    if (!route) continue;
    const identity = routeIdentity(route);
    if (seen.has(identity)) continue;
    seen.add(identity);
    routes.push(route);
    if (routes.length === PAIRING_QR_MAX_ROUTES) break;
  }
  return routes;
}
function routeIdentity(route) {
  return `${route.kind}|${route.host}|${route.port}`;
}
function rosterAdmits(reconciliation, deviceId) {
  return reconciliation?.registry.freshness === "fresh" && reconciliation.registry.installations.some(
    (installation) => installation.syncDeviceId === deviceId
  );
}

// src/mesh-admission.ts
var import_hkdf2 = require("@noble/hashes/hkdf");
var import_sha2562 = require("@noble/hashes/sha256");
var DEFAULT_ADMISSION_CONFIRM_TIMEOUT_MS = 45e3;
var MESH_ADMISSION_CONTEXT = decodeUTF8("offgrid-mesh-admission-secret-v1");
var MESH_ADMISSION_SECRET_BYTES = 32;
function decideMeshAdmission(input) {
  const { peerDeviceId, cap } = input;
  if (input.registryFreshness !== "fresh") {
    return { admit: false, refusal: "roster_stale" };
  }
  if (!cap?.isRegistered(peerDeviceId)) {
    return { admit: false, refusal: "not_on_roster" };
  }
  if (!pairingAllowed(cap, peerDeviceId)) {
    return { admit: false, refusal: "at_capacity" };
  }
  return { admit: true };
}
function personalMeshDeviceCap(installations, maxDevices = () => PERSONAL_MESH_DEVICE_CAP) {
  return {
    policy: { limit: () => Math.max(0, maxDevices() - 1) },
    installationCount: () => installations().length,
    isRegistered: (deviceId) => installations().some(({ syncDeviceId }) => syncDeviceId === deviceId)
  };
}
function meshNetworkKey(address) {
  if (!address) return void 0;
  const parts = address.split(".");
  if (parts.length !== 4) return void 0;
  const valid = parts.every(
    (part) => /^\d{1,3}$/.test(part) && Number(part) <= 255
  );
  return valid ? parts.slice(0, 3).join(".") : void 0;
}
function rosterIdentity(snapshot) {
  return (snapshot?.installations ?? []).map(({ syncDeviceId }) => syncDeviceId).sort().join(",");
}
function createMeshAdmissionResolver(deps) {
  const confirmTimeoutMs = deps.confirmTimeoutMs ?? DEFAULT_ADMISSION_CONFIRM_TIMEOUT_MS;
  const confirmedOn = /* @__PURE__ */ new Map();
  let confirmedRoster = "";
  let lastConfirmed;
  let inFlight;
  const confirm = async () => {
    inFlight ??= deps.confirmRegistration().finally(() => {
      inFlight = void 0;
    });
    let timeout;
    let snapshot;
    try {
      snapshot = await Promise.race([
        inFlight,
        new Promise((resolve) => {
          timeout = setTimeout(resolve, confirmTimeoutMs);
        })
      ]);
    } finally {
      if (timeout !== void 0) clearTimeout(timeout);
    }
    lastConfirmed = snapshot;
    const roster = rosterIdentity(snapshot);
    if (roster !== confirmedRoster) {
      confirmedOn.clear();
      confirmedRoster = roster;
    }
    return snapshot;
  };
  return async (remote) => {
    const secret = await deps.meshSecret();
    if (!secret) {
      deps.onDecision?.({
        remote,
        decision: { admit: false, refusal: "no_mesh_secret" }
      });
      return void 0;
    }
    const network = await deps.networkKey?.();
    const reusable = network !== void 0 && confirmedOn.get(remote.id) === network;
    const snapshot = reusable ? lastConfirmed : await confirm();
    const decision = decideMeshAdmission({
      peerDeviceId: remote.id,
      cap: personalMeshDeviceCap(
        () => snapshot?.installations ?? [],
        () => snapshot ? snapshot.maxDevices ?? PERSONAL_MESH_DEVICE_CAP : 0
      ),
      registryFreshness: snapshot?.freshness ?? "unavailable"
    });
    if (decision.admit && network !== void 0) {
      confirmedOn.set(remote.id, network);
    }
    deps.onDecision?.({ remote, decision });
    return decision.admit ? meshAuthenticator(secret) : void 0;
  };
}
function deriveMeshAdmissionSecret(input) {
  if (!input.credential.trim() || !input.entitlementId.trim()) return void 0;
  return encodeBase64(
    (0, import_hkdf2.hkdf)(
      import_sha2562.sha256,
      decodeUTF8(input.credential),
      decodeUTF8(input.entitlementId),
      MESH_ADMISSION_CONTEXT,
      MESH_ADMISSION_SECRET_BYTES
    )
  );
}

// src/transfer/blob-channel.ts
var import_tweetnacl3 = __toESM(require("tweetnacl"));

// src/transfer/blob-frames.ts
var BLOB_FRAME_BYTES = 4 * 1024 * 1024;
var BLOB_TAG_BYTES = 16;
function blobFrameCount(fileSize) {
  if (!Number.isInteger(fileSize) || fileSize < 0) {
    throw new Error("a payload size must be a whole number of bytes");
  }
  return Math.max(1, Math.ceil(fileSize / BLOB_FRAME_BYTES));
}
function blobSealedLength(fileSize) {
  return fileSize + blobFrameCount(fileSize) * BLOB_TAG_BYTES;
}
function blobFrameLength(fileSize, index) {
  const count = blobFrameCount(fileSize);
  if (!Number.isInteger(index) || index < 0 || index >= count) {
    throw new Error("that frame is not part of this payload");
  }
  if (index < count - 1) return BLOB_FRAME_BYTES;
  return fileSize - BLOB_FRAME_BYTES * (count - 1);
}
function blobFrameNonce(nonce, index) {
  if (nonce.length !== BLOB_NONCE_BYTES) {
    throw new Error("a frame nonce needs the transfer's 12 byte nonce");
  }
  if (!Number.isInteger(index) || index < 0 || index > 4294967295) {
    throw new Error("that frame is not addressable");
  }
  const framed = new Uint8Array(nonce);
  framed[8] = index >>> 24 & 255;
  framed[9] = index >>> 16 & 255;
  framed[10] = index >>> 8 & 255;
  framed[11] = index & 255;
  return framed;
}
var BLOB_NONCE_BYTES = 12;
function blobFrameAad(index, last) {
  const aad = new Uint8Array(5);
  aad[0] = index >>> 24 & 255;
  aad[1] = index >>> 16 & 255;
  aad[2] = index >>> 8 & 255;
  aad[3] = index & 255;
  aad[4] = last ? 1 : 0;
  return aad;
}

// src/transfer/model.ts
var import_models = require("@offgrid/models");
var import_sha2563 = require("@noble/hashes/sha256");
var import_utils = require("@noble/hashes/utils");
var MODEL_TRANSFER_MIME = "application/vnd.offgrid.model";
var LEGACY_MODEL_TRANSFER_MIME = "application/vnd.offgrid.model+gguf";
var isModelTransferMime = (mimeType) => mimeType === MODEL_TRANSFER_MIME || mimeType === LEGACY_MODEL_TRANSFER_MIME;
var MAX_MODEL_FILES = 8;
var PORTABLE_MODEL_ENGINES = ["llama", "whisper", "sd-wan21"];
var PLATFORM_LOCKED_MODEL_KINDS = ["image", "voice"];
var PLATFORM_LABEL = {
  macos: "Mac",
  windows: "Windows PC",
  linux: "Linux machine",
  android: "Android device",
  ios: "iPhone or iPad"
};
function isWhisperPackage(manifest) {
  return manifest.id.startsWith("ggerganov/whisper.cpp/");
}
function portableEngine(manifest) {
  if (manifest.kind === "video")
    return manifest.engine === "sd-wan21" && (0, import_models.videoPackError)(manifest.files) === null;
  if (PLATFORM_LOCKED_MODEL_KINDS.includes(manifest.kind)) {
    return false;
  }
  if (manifest.engine !== void 0) {
    return PORTABLE_MODEL_ENGINES.includes(manifest.engine);
  }
  if (manifest.kind === "transcription") return isWhisperPackage(manifest);
  return manifest.kind === "text" || manifest.kind === "vision" || manifest.kind === "computer_use";
}
function platformTransferBlocker(manifest, receiverPlatform) {
  if (manifest.engine === "sd-wan21" && receiverPlatform) {
    const weight = manifest.files.find((file) => file.role === "primary")?.name ?? "";
    if (!(0, import_models.isVideoWeightAvailableOn)(weight, receiverPlatform))
      return `this video model does not run on ${PLATFORM_LABEL[receiverPlatform]}`;
  }
  if (portableEngine(manifest)) return null;
  if (manifest.kind === "image" && manifest.engine === "mobile-sd-gguf") {
    return (manifest.platform === "ios" || manifest.platform === "android") && (receiverPlatform === "ios" || receiverPlatform === "android") ? null : "this image pack requires the mobile Stable Diffusion runtime";
  }
  const origin = manifest.platform;
  if (!origin || !receiverPlatform) {
    return "this model only transfers between two devices of the same kind, and one of them did not say which it is";
  }
  if (manifest.engine === "desktop-sd-gguf") {
    const desktop = (platform) => platform === "macos" || platform === "windows";
    if (desktop(origin) && desktop(receiverPlatform)) return null;
  }
  if (origin !== receiverPlatform) {
    return `this model runs only on ${PLATFORM_LABEL[origin]}, so it cannot be sent to ${PLATFORM_LABEL[receiverPlatform]}`;
  }
  return null;
}
function asRecord(value) {
  return typeof value === "object" && value !== null ? value : null;
}
function isSafeModelFileName(fileName) {
  return typeof fileName === "string" && fileName.length > 0 && fileName.length <= 255 && fileName === fileName.split(/[\\/]/).at(-1) && fileName !== "." && fileName !== "..";
}
function modelTransferManifestFileError(value, requireRoles = false) {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_MODEL_FILES)
    return "model manifest contains an invalid file";
  const names = /* @__PURE__ */ new Set();
  for (const entry of value) {
    const file = asRecord(entry);
    if (!file || !isSafeModelFileName(file.name) || names.has(file.name) || typeof file.sizeBytes !== "number" || !Number.isSafeInteger(file.sizeBytes) || file.sizeBytes <= 0 || requireRoles && !["primary", "projector", "aux"].includes(String(file.role)) || !requireRoles && file.role !== void 0 && !["primary", "projector", "aux"].includes(String(file.role))) {
      return "model manifest contains an invalid file";
    }
    names.add(file.name);
  }
  return null;
}
function validManifestFiles(value, requireRoles) {
  return modelTransferManifestFileError(value, requireRoles) === null;
}
function validTransferredModelOrigin(value) {
  if (value === void 0) return true;
  const origin = asRecord(value);
  return Boolean(
    origin && Object.keys(origin).every(
      (key) => ["repoId", "revision", "path"].includes(key)
    ) && typeof origin.repoId === "string" && origin.repoId.length > 0 && origin.repoId.length <= 512 && typeof origin.revision === "string" && origin.revision.length > 0 && origin.revision.length <= 256 && typeof origin.path === "string" && origin.path.length > 0 && origin.path.length <= 1024
  );
}
function hasValidManifestShape(manifest, requireRoles) {
  return Boolean(
    manifest && typeof manifest.id === "string" && manifest.id && typeof manifest.name === "string" && manifest.name && typeof manifest.kind === "string" && manifest.kind && ["catalog", "downloaded", "local"].includes(String(manifest.source)) && validManifestFiles(manifest.files, requireRoles) && validTransferredModelOrigin(manifest.origin) && (manifest.packageIdentity === void 0 || typeof manifest.packageIdentity === "string" && /^model-package-v1:[0-9a-f]{64}$/.test(manifest.packageIdentity))
  );
}
function isMmproj(fileName) {
  return /(?:^|[-_.])(mmproj|projector)(?:[-_.]|$)/i.test(fileName);
}
function extractProjectorPrecision(fileName) {
  if (fileName.slice(-5).toLowerCase() !== ".gguf") return void 0;
  const stem = fileName.slice(0, -5);
  let j = stem.length - 1;
  while (j >= 0 && /[a-z0-9_]/i.test(stem[j])) {
    j--;
  }
  const run = stem.slice(j + 1);
  if (!run) return void 0;
  if (j >= 0 && (stem[j] === "-" || stem[j] === ".") && /^(?:iq\d[a-z0-9_]*|q\d[a-z0-9_]*|bf16|fp16|f16|f32)$/i.test(run)) {
    return run;
  }
  const parts = run.split("_");
  for (let i = 1; i < parts.length; i++) {
    if (/^(?:iq|q)\d/i.test(parts[i])) {
      return parts.slice(i).join("_");
    }
    if (i === parts.length - 1 && /^(?:bf16|fp16|f16|f32)$/i.test(parts[i])) {
      return parts[i];
    }
  }
  return void 0;
}
function projectorVariant(file) {
  if (!file) return null;
  const precision = extractProjectorPrecision(file.name);
  return {
    role: "projector",
    precision: precision?.toLowerCase() ?? null,
    sizeBytes: file.sizeBytes
  };
}
function modelPackageIdentity(manifest) {
  const projector = manifest.files.find(
    (file) => file.role === "projector" || isMmproj(file.name)
  );
  const artifacts = manifest.files.filter((file) => file !== projector).map((file) => ({
    role: file.role ?? "primary",
    name: file.name,
    sizeBytes: file.sizeBytes
  })).sort(
    (a, b) => `${a.role}\0${a.name}`.localeCompare(`${b.role}\0${b.name}`)
  );
  const canonical = JSON.stringify({
    version: 1,
    familyId: manifest.id,
    engine: manifest.engine ?? null,
    kind: manifest.kind,
    artifacts,
    projector: projectorVariant(projector)
  });
  return `model-package-v1:${(0, import_utils.bytesToHex)((0, import_sha2563.sha256)(new TextEncoder().encode(canonical)))}`;
}
function modelTransferBlocker(input) {
  return modelFileShapeBlocker(input.manifest) ?? platformTransferBlocker(input.manifest, input.receiverPlatform);
}
function ogamModelTransferBlocker(manifest) {
  return modelTransferBlocker({ manifest });
}
function ggufPackageBlocker(manifest) {
  const files = manifest.files;
  const primary = files.filter(
    (file) => file.role !== "projector" && /\.gguf$/i.test(file.name) && !isMmproj(file.name)
  );
  const projectors = files.filter(
    (file) => file.role !== "primary" && /\.gguf$/i.test(file.name) && isMmproj(file.name)
  );
  const complete = primary.length + projectors.length === files.length;
  const projectorRule = manifest.kind === "vision" || manifest.kind === "computer_use" ? projectors.length === 1 : projectors.length === 0;
  if (primary.length === 1 && complete && projectorRule) return null;
  return "text, vision, and Computer Use transfers require one GGUF model and the required mmproj GGUF";
}
function whisperPackageBlocker(manifest) {
  const whisperPrefix = "ggerganov/whisper.cpp/";
  const whisperId = manifest.id.startsWith(whisperPrefix) ? manifest.id.slice(whisperPrefix.length) : "";
  if (!whisperId) return "not a Whisper package";
  const file = manifest.files[0];
  if (!whisperId.includes("/") && !whisperId.includes("\\") && manifest.files.length === 1 && file.role !== "projector" && file.name.toLowerCase() === `ggml-${whisperId}.bin`.toLowerCase()) {
    return null;
  }
  return "a Whisper transfer is one ggml bin named after the model";
}
function modelFileShapeBlocker(manifest) {
  if (manifest.kind === "video")
    return manifest.engine !== "sd-wan21" ? "Unsupported video engine." : (0, import_models.videoPackError)(manifest.files);
  if (manifest.kind === "text" || manifest.kind === "vision" || manifest.kind === "computer_use") {
    return ggufPackageBlocker(manifest);
  }
  if (manifest.kind === "transcription" && isWhisperPackage(manifest)) {
    return whisperPackageBlocker(manifest);
  }
  if (TRANSFERABLE_MODEL_KINDS.includes(manifest.kind)) return null;
  return `a ${manifest.kind || "unknown"} model cannot be sent between devices`;
}
var TRANSFERABLE_MODEL_KINDS = [
  "text",
  "vision",
  "computer_use",
  "image",
  "video",
  "voice",
  "transcription"
];
function parseModelTransferMetadata(request) {
  const metadata = asRecord(request.payload.metadata);
  const manifest = asRecord(metadata?.manifest);
  const files = manifest?.files;
  const legacy = metadata?.version === 1;
  if (metadata?.type !== "offgrid-model" || !hasValidManifestShape(manifest, !legacy) || !Array.isArray(files)) {
    throw new Error("invalid model transfer manifest");
  }
  const fileIndex = legacy ? 0 : metadata.fileIndex;
  const file = typeof fileIndex === "number" ? asRecord(files[fileIndex]) : null;
  if (!Number.isSafeInteger(fileIndex) || Number(fileIndex) < 0 || Number(fileIndex) >= files.length || (legacy ? request.payload.mimeType !== LEGACY_MODEL_TRANSFER_MIME || files.length !== 1 || !/\.gguf$/i.test(request.payload.fileName) : metadata.version !== 2 || typeof metadata.packageId !== "string" || !/^[A-Za-z0-9._-]{1,128}$/.test(metadata.packageId) || request.payload.mimeType !== MODEL_TRANSFER_MIME) || !isSafeModelFileName(request.payload.fileName) || file?.name !== request.payload.fileName || file.sizeBytes !== request.payload.fileSize) {
    throw new Error("invalid model transfer manifest");
  }
  const typedManifest = manifest;
  if (typedManifest.packageIdentity !== void 0 && typedManifest.packageIdentity !== modelPackageIdentity(typedManifest)) {
    throw new Error("invalid model transfer manifest");
  }
  return request.payload.metadata;
}
var VIDEO_MODEL_ENGINE = "sd-wan21";
function videoModelManifest(input) {
  if (!input.files.length) throw new Error("A video pack has no files.");
  const files = input.files.map((file) => ({
    name: file.name,
    sizeBytes: file.sizeBytes,
    role: (0, import_models.isSupportedVideoWeight)(file.name) ? "primary" : "aux"
  }));
  const manifest = {
    id: input.id,
    name: input.name,
    kind: "video",
    source: input.source,
    files,
    engine: VIDEO_MODEL_ENGINE,
    ...input.platform ? { platform: input.platform } : {}
  };
  return { ...manifest, packageIdentity: modelPackageIdentity(manifest) };
}

// src/transfer/blob-channel.ts
var randomBytes = (count) => import_tweetnacl3.default.randomBytes(count);
function deriveBlobKey(sharedSecret, requestId) {
  if (!sharedSecret || !requestId) {
    throw new Error("a blob key needs both the pairing secret and the transfer");
  }
  return deriveKey(
    `${sharedSecret}:blob:${requestId}`,
    decodeUTF8(BLOB_KEY_SALT),
    1
  );
}
var BLOB_KEY_SALT = "offgrid-blob-channel-v1";
var BLOB_TOKEN_BYTES = 32;
function createBlobMaterial(sharedSecret, requestId) {
  return {
    keyBase64: blobKeyBase64(sharedSecret, requestId),
    nonceBase64: encodeBase64(randomBytes(BLOB_NONCE_BYTES)),
    token: base64Url(randomBytes(BLOB_TOKEN_BYTES))
  };
}
function blobKeyBase64(sharedSecret, requestId) {
  return encodeBase64(deriveBlobKey(sharedSecret, requestId));
}
var base64Url = (bytes) => encodeBase64(bytes).replace(
  /[+/=]/g,
  (character) => character === "+" ? "-" : character === "/" ? "_" : ""
);
var BLOB_AUTH_SCHEME = "Bearer";
var BLOB_TOKEN_HEADER = "authorization";
var BLOB_TOKEN_TTL_MS = 5 * 6e4;
var TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;
function isBlobToken(value) {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}
function isDialableBlobUrl(value) {
  if (typeof value !== "string" || value.length > 2048) return false;
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  return isPrivateHost(url.hostname);
}
function isPrivateHost(hostname) {
  if (hostname === "localhost" || hostname === "127.0.0.1") return true;
  const parts = hostname.split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) {
    return false;
  }
  const [a, b] = parts.map((part) => Number.parseInt(part, 10));
  if (a === void 0 || b === void 0) return false;
  if (a === 10) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}
function parseBlobEndpoint(value) {
  if (!value || typeof value !== "object") return null;
  const endpoint = value;
  if (!isDialableBlobUrl(endpoint.url) || !isBlobToken(endpoint.token)) {
    return null;
  }
  if (endpoint.mode !== "upload" && endpoint.mode !== "download") return null;
  return {
    url: endpoint.url,
    token: endpoint.token,
    mode: endpoint.mode,
    // A nonce that did not survive the wire is worse than none: the sender would seal with material
    // the receiver cannot reproduce, and every byte would arrive as noise. Either it parses as a real
    // nonce or this endpoint is treated as one in the clear.
    ...isBlobNonce(endpoint.nonce) ? { nonce: endpoint.nonce } : {},
    // An offset that is not a whole number of frames is not an offset this format can resume from, so
    // it is dropped and the payload starts over - slower, and never wrong.
    ...isBlobOffset(endpoint.offset) ? { offset: endpoint.offset } : {}
  };
}
function isBlobOffset(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value % BLOB_FRAME_BYTES === 0;
}
function blobResumeOffset(bytesOnDisk) {
  if (!Number.isSafeInteger(bytesOnDisk) || bytesOnDisk <= 0) return 0;
  return Math.floor(bytesOnDisk / BLOB_FRAME_BYTES) * BLOB_FRAME_BYTES;
}
function isBlobNonce(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9+/]{16}$/.test(value)) {
    return false;
  }
  return true;
}
var BLOB_CHANNEL_MIN_BYTES = 4 * 1024 * 1024;
function shouldUseBlobChannel(input) {
  if (!Number.isFinite(input.fileSize)) return false;
  if (input.fileSize < BLOB_CHANNEL_MIN_BYTES) return false;
  if (input.encrypted) return true;
  return input.mimeType === void 0 || input.mimeType === MODEL_TRANSFER_MIME;
}

// src/keyed-serial-queue.ts
var KeyedSerialQueue = class {
  tails = /* @__PURE__ */ new Map();
  run(key, task) {
    const previous = this.tails.get(key) ?? Promise.resolve();
    const result = previous.then(task);
    const tail = result.then(
      () => void 0,
      () => void 0
    );
    this.tails.set(key, tail);
    void tail.finally(() => {
      if (this.tails.get(key) === tail) this.tails.delete(key);
    });
    return result;
  }
};

// src/control-center-data.ts
var import_failures = require("@offgrid/failures");

// src/sync-sharing-catalog.ts
var SYNC_AMBIENT_SOURCE_DEFINITIONS = [
  {
    kind: "screenshot",
    label: "Screenshots",
    description: "New screenshots saved after you turn this on",
    supportsDocumentFilter: false,
    activity: "transfer",
    library: "listed",
    send: "configurable",
    receive: "configurable"
  },
  {
    kind: "download",
    label: "Downloads",
    description: "New completed downloads saved after you turn this on",
    supportsDocumentFilter: true,
    activity: "transfer",
    library: "listed",
    send: "configurable",
    receive: "configurable"
  },
  {
    kind: "generated_media",
    label: "Generated media",
    description: "Images and videos generated in Off Grid AI",
    supportsDocumentFilter: false,
    activity: "hidden",
    // Generated media's home is the chat that made it and the gallery; the synced-files library
    // listing it too showed hundreds of apparent "files" nobody shared.
    library: "hidden",
    send: "always",
    receive: "always"
  },
  {
    kind: "message_attachment",
    label: "Message attachments",
    description: "Files attached to synced chat messages",
    supportsDocumentFilter: true,
    activity: "hidden",
    // A message attachment's home is its chat bubble. Listing it in the file library too would show
    // every voice note twice - once where it belongs and once as an apparent file share.
    library: "hidden",
    send: "always",
    receive: "always"
  }
];
var SHARED_FILE_SEND_MODE = new Map(
  SYNC_AMBIENT_SOURCE_DEFINITIONS.map((source) => [
    source.kind,
    source.send
  ])
);
function syncSharedFileSendMode(kind) {
  return SHARED_FILE_SEND_MODE.get(kind);
}
var SHARED_FILE_LIBRARY_MODE = new Map(
  SYNC_AMBIENT_SOURCE_DEFINITIONS.map((source) => [
    source.kind,
    source.library
  ])
);
function sharedFileKindShowsInLibrary(kind) {
  return (SHARED_FILE_LIBRARY_MODE.get(kind) ?? "listed") === "listed";
}

// src/ambient-share-policy.ts
var AMBIENT_SHARE_MODES = ["off", "ask", "auto"];
var AMBIENT_SHARE_OFFLINE_BEHAVIORS = ["skip", "queue"];
var AMBIENT_DOCUMENT_KINDS = [
  "pdf",
  "text",
  "word_processing",
  "spreadsheet",
  "presentation",
  "archive",
  "image",
  "audio",
  "video",
  "other"
];
var AMBIENT_AUTO_DOCUMENT_KINDS = [
  "pdf",
  "text",
  "word_processing",
  "spreadsheet",
  "presentation",
  "image",
  "audio",
  "video"
];
var DEFAULT_AMBIENT_DOCUMENT_KINDS = [
  "pdf",
  "text",
  "word_processing",
  "spreadsheet",
  "presentation",
  "image",
  "audio",
  "video"
];
var LEGACY_DEFAULT_AMBIENT_DOCUMENT_KINDS = [
  "pdf",
  "text",
  "word_processing",
  "spreadsheet",
  "presentation",
  "image"
];
var AMBIENT_DOCUMENT_KIND_DEFINITIONS = [
  { id: "pdf", label: "PDF" },
  { id: "text", label: "Text" },
  { id: "word_processing", label: "Documents" },
  { id: "spreadsheet", label: "Spreadsheets" },
  { id: "presentation", label: "Presentations" },
  { id: "image", label: "Images" },
  { id: "audio", label: "Audio" },
  { id: "video", label: "Video" }
];
var AMBIENT_SHARE_ANY_DESTINATION = "*";
var MIME_DOCUMENT_KIND = {
  "application/pdf": "pdf",
  "application/msword": "word_processing",
  "application/rtf": "word_processing",
  "application/vnd.apple.pages": "word_processing",
  "application/vnd.oasis.opendocument.text": "word_processing",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "word_processing",
  "application/vnd.ms-excel": "spreadsheet",
  "application/vnd.apple.numbers": "spreadsheet",
  "application/vnd.oasis.opendocument.spreadsheet": "spreadsheet",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "spreadsheet",
  "application/vnd.ms-powerpoint": "presentation",
  "application/vnd.apple.keynote": "presentation",
  "application/vnd.oasis.opendocument.presentation": "presentation",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "presentation",
  "application/zip": "archive",
  "application/x-7z-compressed": "archive",
  "application/x-rar-compressed": "archive",
  "application/gzip": "archive",
  "application/x-tar": "archive"
};
var EXTENSION_DOCUMENT_KIND = {
  pdf: "pdf",
  txt: "text",
  text: "text",
  md: "text",
  markdown: "text",
  csv: "spreadsheet",
  tsv: "spreadsheet",
  doc: "word_processing",
  docx: "word_processing",
  odt: "word_processing",
  pages: "word_processing",
  rtf: "word_processing",
  xls: "spreadsheet",
  xlsx: "spreadsheet",
  ods: "spreadsheet",
  numbers: "spreadsheet",
  ppt: "presentation",
  pptx: "presentation",
  odp: "presentation",
  key: "presentation",
  zip: "archive",
  "7z": "archive",
  rar: "archive",
  gz: "archive",
  tgz: "archive",
  tar: "archive"
};
var isDocumentFilteredSource = (source) => source === "download" || source === "message_attachment";
var autoDocumentKinds = new Set(
  AMBIENT_AUTO_DOCUMENT_KINDS
);
function resolveAmbientDocumentKinds(values) {
  const admitted = [...new Set(values ?? [])].filter(
    (kind) => autoDocumentKinds.has(kind)
  );
  const usesLegacyDefault = admitted.length === LEGACY_DEFAULT_AMBIENT_DOCUMENT_KINDS.length && LEGACY_DEFAULT_AMBIENT_DOCUMENT_KINDS.every(
    (kind) => admitted.includes(kind)
  );
  if (usesLegacyDefault) return [...DEFAULT_AMBIENT_DOCUMENT_KINDS];
  return admitted.length > 0 ? admitted : [...DEFAULT_AMBIENT_DOCUMENT_KINDS];
}
function classifyAmbientDocument(file) {
  const mimeType = file.mimeType.toLowerCase().split(";", 1)[0] ?? "";
  const knownMimeKind = MIME_DOCUMENT_KIND[mimeType];
  if (knownMimeKind) return knownMimeKind;
  if (mimeType.startsWith("text/")) return "text";
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("audio/")) return "audio";
  if (mimeType.startsWith("video/")) return "video";
  const extension = file.name.includes(".") ? file.name.slice(file.name.lastIndexOf(".") + 1).toLowerCase() : "";
  return EXTENSION_DOCUMENT_KIND[extension] ?? "other";
}
function isAmbientShareOfflineBehavior(value) {
  return value === "queue" || value === "skip";
}
function normalizeAmbientOfflineBehavior(value) {
  if (value === void 0 || value === null) return "queue";
  return isAmbientShareOfflineBehavior(value) ? value : "skip";
}
function emptyAmbientSharePolicy(offlineBehavior = "queue") {
  return { rules: [], offlineBehavior };
}
function resolveAmbientShareRule(policy, source, destinationId) {
  const sourceRules = policy.rules.filter((rule) => rule.source === source);
  return sourceRules.find((rule) => rule.destinationId === destinationId) ?? sourceRules.find(
    (rule) => rule.destinationId === AMBIENT_SHARE_ANY_DESTINATION
  );
}
function setAmbientShareRule(policy, rule) {
  const otherRules = policy.rules.filter(
    (candidate) => candidate.source !== rule.source || candidate.destinationId !== rule.destinationId
  );
  return { ...policy, rules: [...otherRules, rule] };
}
var isAdmittedByRule = (file, rule) => {
  if (!isDocumentFilteredSource(file.kind)) return true;
  return resolveAmbientDocumentKinds(rule.documentKinds).includes(
    classifyAmbientDocument(file)
  );
};
function decideAmbientShares(file, policy, destinations, originDeviceId) {
  return destinations.map((destination) => {
    if (originDeviceId && destination.deviceId === originDeviceId) {
      return {
        destinationId: destination.deviceId,
        action: "skip",
        reason: "destination_is_origin"
      };
    }
    const alwaysSend = syncSharedFileSendMode(file.kind) === "always";
    const rule = alwaysSend ? {
      source: file.kind,
      destinationId: destination.deviceId,
      mode: "auto"
    } : resolveAmbientShareRule(policy, file.kind, destination.deviceId);
    if (!rule || rule.mode === "off") {
      return {
        destinationId: destination.deviceId,
        action: "skip",
        reason: "source_disabled"
      };
    }
    if (!isAdmittedByRule(file, rule)) {
      return {
        destinationId: destination.deviceId,
        action: "skip",
        reason: "document_kind_filtered"
      };
    }
    if (!destination.connected) {
      return alwaysSend || policy.offlineBehavior === "queue" ? {
        destinationId: destination.deviceId,
        action: "queue",
        reason: "destination_offline_queued"
      } : {
        destinationId: destination.deviceId,
        action: "skip",
        reason: "destination_offline"
      };
    }
    return rule.mode === "ask" ? {
      destinationId: destination.deviceId,
      action: "prompt",
      reason: "ask_when_reachable"
    } : {
      destinationId: destination.deviceId,
      action: "send",
      reason: "auto_share"
    };
  });
}
function decideExplicitShare(destination) {
  return destination.connected ? {
    destinationId: destination.deviceId,
    action: "send",
    reason: "explicit_share"
  } : {
    destinationId: destination.deviceId,
    action: "queue",
    reason: "destination_offline_queued"
  };
}
function orphanedDeliveries(input) {
  const known = new Set(input.knownDeviceIds);
  return input.deliveries.filter(
    (delivery) => !known.has(input.destinationOf(delivery))
  );
}
function sameSharedFileContentPlacement(left, right) {
  if (!left.contentHash || left.contentHash !== right.contentHash) return false;
  const leftHasOwner = Boolean(left.conversationId || left.messageId);
  const rightHasOwner = Boolean(right.conversationId || right.messageId);
  if (!leftHasOwner && !rightHasOwner) return true;
  return leftHasOwner === rightHasOwner && left.conversationId === right.conversationId && left.messageId === right.messageId;
}
function contentAlreadyDelivered(input) {
  if (!input.contentHash) return false;
  for (const send of input.completedSends) {
    if (send.destinationId === input.destinationId && sameSharedFileContentPlacement(input, send)) {
      return true;
    }
  }
  return false;
}

// src/transfer/validation.ts
var RFC_4122_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function asRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
}
function isSafeFileName(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 255 && value === value.split(/[\\/]/).at(-1) && value !== "." && value !== "..";
}
function isPortableTimestamp(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 64 && Number.isFinite(Date.parse(value));
}
function toPortableTimestamp(value) {
  if (isPortableTimestamp(value)) return value;
  const epochMs = typeof value === "number" ? value : typeof value === "string" && /^-?\d{1,15}$/.test(value.trim()) ? Number(value.trim()) : void 0;
  if (epochMs === void 0 || !Number.isFinite(epochMs)) return void 0;
  const stamped = new Date(epochMs);
  return Number.isFinite(stamped.getTime()) ? stamped.toISOString() : void 0;
}
function isUuid(value) {
  return typeof value === "string" && RFC_4122_V4.test(value);
}
var STARTER_PROJECT_IDS = [
  "default-assistant",
  "spanish-learning",
  "code-review",
  "writing-helper"
];
function isPortableProjectId(value) {
  return isUuid(value) || typeof value === "string" && STARTER_PROJECT_IDS.includes(value) || typeof value === "string" && value.startsWith("proj_") && isUuid(value.slice("proj_".length));
}

// src/transfer/shared-file.ts
var SHARED_FILE_ENTITY = "shared_file";
var SHARED_FILE_MIME = "application/vnd.offgrid.shared-file";
var SHARED_FILE_METADATA_VERSION = 1;
var SHARED_FILE_MAX_METADATA_JSON_BYTES = 16 * 1024;
var MAX_SHARED_FILE_BYTES = 256 * 1024 * 1024;
var SHARED_FILE_TEXT_PREVIEW_BYTES = 64 * 1024;
var SHARED_FILE_PREVIEW_WIDTH = 720;
var SHARED_FILE_PREVIEW_HEIGHT = 480;
var SHARED_FILE_KINDS = [
  "screenshot",
  "download",
  "file",
  "generated_media",
  "message_attachment"
];
var sharedFileKinds = new Set(SHARED_FILE_KINDS);
var previewImageMimeTypes = /* @__PURE__ */ new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/heic",
  "image/avif"
]);
var previewTextMimeTypes = /* @__PURE__ */ new Set([
  "application/json",
  "application/ld+json",
  "application/xml",
  "application/yaml",
  "application/x-yaml"
]);
var previewTextExtensions = /* @__PURE__ */ new Set([
  ".txt",
  ".md",
  ".markdown",
  ".json",
  ".jsonl",
  ".csv",
  ".tsv",
  ".xml",
  ".yaml",
  ".yml",
  ".html",
  ".css",
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".py",
  ".sh",
  ".log"
]);
var portableExtension = (name) => {
  const leaf = name.split(/[\\/]/).pop() ?? name;
  const dot = leaf.lastIndexOf(".");
  return dot > 0 ? leaf.slice(dot).toLowerCase() : "";
};
function projectSharedFilePreview(input) {
  const mimeType = input.mimeType.toLowerCase();
  const extension = portableExtension(input.name);
  const kind = previewImageMimeTypes.has(mimeType) ? "image" : mimeType === "application/pdf" || extension === ".pdf" ? "pdf" : mimeType.startsWith("text/") || previewTextMimeTypes.has(mimeType) || previewTextExtensions.has(extension) ? "text" : "unsupported";
  const hasDimensions = Number.isFinite(input.width) && Number.isFinite(input.height) && (input.width ?? 0) > 0 && (input.height ?? 0) > 0;
  const orientation = !hasDimensions ? "unknown" : input.width > input.height ? "landscape" : input.height > input.width ? "portrait" : "square";
  return {
    kind,
    status: !input.available ? "unavailable" : kind === "unsupported" ? "unsupported" : "ready",
    maxTextBytes: SHARED_FILE_TEXT_PREVIEW_BYTES,
    thumbnail: {
      width: SHARED_FILE_PREVIEW_WIDTH,
      height: SHARED_FILE_PREVIEW_HEIGHT,
      fit: orientation === "landscape" ? "cover" : "contain",
      orientation
    }
  };
}
var canonicalValue = (value) => {
  if (Array.isArray(value)) return value.map(canonicalValue);
  const record8 = asRecord2(value);
  if (!record8) return value;
  return Object.fromEntries(
    Object.keys(record8).sort().map((key) => [key, canonicalValue(record8[key])])
  );
};
function canonicalSharedFileMetadataJson(value) {
  const record8 = asRecord2(value);
  if (!record8) throw new Error("shared file metadata must be a JSON object");
  const result = JSON.stringify(canonicalValue(record8));
  if (new TextEncoder().encode(result).byteLength > SHARED_FILE_MAX_METADATA_JSON_BYTES) {
    throw new Error("shared file metadata exceeds 16 KB");
  }
  return result;
}
var parseCanonicalMetadataJson = (value) => {
  if (value === void 0) return void 0;
  if (typeof value !== "string" || value.length === 0) return null;
  if (new TextEncoder().encode(value).byteLength > SHARED_FILE_MAX_METADATA_JSON_BYTES) {
    return null;
  }
  try {
    const parsed = JSON.parse(value);
    return canonicalSharedFileMetadataJson(parsed) === value ? value : null;
  } catch {
    return null;
  }
};
var isMimeType = (value) => typeof value === "string" && value.length > 0 && value.length <= 127 && /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/i.test(value);
var isFileSize = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
var optionalUuid = (value) => value === void 0 || isUuid(value);
var optionalDimension = (value) => value === void 0 || typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 1e5;
var optionalDuration = (value) => value === void 0 || typeof value === "number" && Number.isFinite(value) && value >= 0;
var stateKeys = /* @__PURE__ */ new Set([
  "kind",
  "name",
  "mime_type",
  "file_size",
  "created_at",
  "conversation_id",
  "message_id",
  "width",
  "height",
  "duration_seconds",
  "metadata_json",
  "content_hash"
]);
var transferKeys = /* @__PURE__ */ new Set([
  "type",
  "version",
  "syncId",
  "kind",
  "name",
  "mimeType",
  "fileSize",
  "createdAt",
  "conversationId",
  "messageId",
  "width",
  "height",
  "durationSeconds",
  "metadataJson",
  "contentHash"
]);
var optionalSha256 = (value) => value === void 0 || typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
var descriptorFrom = (syncId, value, names) => {
  const allowedKeys = names === "state" ? stateKeys : transferKeys;
  if (Object.keys(value).some((key) => !allowedKeys.has(key))) return null;
  const kind = value.kind;
  const name = value.name;
  const mimeType = value[names === "state" ? "mime_type" : "mimeType"];
  const fileSize = value[names === "state" ? "file_size" : "fileSize"];
  const createdAt = value[names === "state" ? "created_at" : "createdAt"];
  const conversationId = value[names === "state" ? "conversation_id" : "conversationId"];
  const messageId = value[names === "state" ? "message_id" : "messageId"];
  const width = value.width;
  const height = value.height;
  const durationSeconds = value[names === "state" ? "duration_seconds" : "durationSeconds"];
  const metadataJson = value[names === "state" ? "metadata_json" : "metadataJson"];
  const contentHash = value[names === "state" ? "content_hash" : "contentHash"];
  const canonicalMetadata = parseCanonicalMetadataJson(metadataJson);
  if (!isUuid(syncId) || typeof kind !== "string" || !sharedFileKinds.has(kind) || !isSafeFileName(name) || !isMimeType(mimeType) || !isFileSize(fileSize) || !isPortableTimestamp(createdAt) || !optionalUuid(conversationId) || !optionalUuid(messageId) || !optionalDimension(width) || !optionalDimension(height) || !optionalDuration(durationSeconds) || !optionalSha256(contentHash) || canonicalMetadata === null || kind === "message_attachment" && (!conversationId || !messageId)) {
    return null;
  }
  return {
    syncId,
    kind,
    name,
    mimeType,
    fileSize,
    createdAt,
    ...contentHash === void 0 ? {} : { contentHash },
    ...conversationId ? { conversationId } : {},
    ...messageId ? { messageId } : {},
    ...width === void 0 ? {} : { width },
    ...height === void 0 ? {} : { height },
    ...durationSeconds === void 0 ? {} : { durationSeconds },
    ...canonicalMetadata === void 0 ? {} : { metadataJson: canonicalMetadata }
  };
};
function createSharedFileDescriptor(draft) {
  const createdAt = toPortableTimestamp(draft.createdAt);
  return createdAt === void 0 ? null : descriptorFrom(
    draft.syncId,
    transferFieldsOf({ ...draft, createdAt }),
    "transfer"
  );
}
function isPortableSharedFile(file) {
  return descriptorFrom(file.syncId, transferFieldsOf(file), "transfer") !== null;
}
function transferFieldsOf(file) {
  return {
    kind: file.kind,
    name: file.name,
    mimeType: file.mimeType,
    fileSize: file.fileSize,
    createdAt: file.createdAt,
    ...file.contentHash ? { contentHash: file.contentHash } : {},
    ...file.conversationId ? { conversationId: file.conversationId } : {},
    ...file.messageId ? { messageId: file.messageId } : {},
    ...file.width === void 0 ? {} : { width: file.width },
    ...file.height === void 0 ? {} : { height: file.height },
    ...file.durationSeconds === void 0 ? {} : { durationSeconds: file.durationSeconds },
    ...file.metadataJson === void 0 ? {} : { metadataJson: file.metadataJson }
  };
}
function createSharedFileStateFields(file) {
  return {
    kind: file.kind,
    name: file.name,
    mime_type: file.mimeType,
    file_size: file.fileSize,
    created_at: file.createdAt,
    ...file.contentHash ? { content_hash: file.contentHash } : {},
    ...file.conversationId ? { conversation_id: file.conversationId } : {},
    ...file.messageId ? { message_id: file.messageId } : {},
    ...file.width === void 0 ? {} : { width: file.width },
    ...file.height === void 0 ? {} : { height: file.height },
    ...file.durationSeconds === void 0 ? {} : { duration_seconds: file.durationSeconds },
    ...file.metadataJson === void 0 ? {} : { metadata_json: file.metadataJson }
  };
}
function sharedFileStateIsMaterialized(file, winningFields) {
  const materialized = createSharedFileStateFields(file);
  const allowedLocalEnrichment = /* @__PURE__ */ new Set(["content_hash"]);
  for (const key of Object.keys(materialized)) {
    if (!(key in winningFields) && !allowedLocalEnrichment.has(key)) return false;
  }
  return Object.keys(winningFields).every(
    (key) => key in materialized && JSON.stringify(materialized[key]) === JSON.stringify(winningFields[key])
  );
}
function createSharedFileTransferMetadata(file) {
  return {
    type: "offgrid-shared-file",
    version: SHARED_FILE_METADATA_VERSION,
    syncId: file.syncId,
    kind: file.kind,
    name: file.name,
    mimeType: file.mimeType,
    fileSize: file.fileSize,
    createdAt: file.createdAt,
    ...file.contentHash ? { contentHash: file.contentHash } : {},
    ...file.conversationId ? { conversationId: file.conversationId } : {},
    ...file.messageId ? { messageId: file.messageId } : {},
    ...file.width === void 0 ? {} : { width: file.width },
    ...file.height === void 0 ? {} : { height: file.height },
    ...file.durationSeconds === void 0 ? {} : { durationSeconds: file.durationSeconds },
    ...file.metadataJson === void 0 ? {} : { metadataJson: file.metadataJson }
  };
}
function parseSharedFileControl(syncId, fields) {
  return descriptorFrom(syncId, fields, "state");
}
function parseSharedFileTransferMetadata(request) {
  const metadata = asRecord2(request.payload.metadata);
  const parsed = metadata?.type === "offgrid-shared-file" && metadata.version === SHARED_FILE_METADATA_VERSION && typeof metadata.syncId === "string" ? descriptorFrom(metadata.syncId, metadata, "transfer") : null;
  if (request.payload.mimeType !== SHARED_FILE_MIME || !parsed || parsed.name !== request.payload.fileName || parsed.fileSize !== request.payload.fileSize) {
    throw new Error("invalid shared file transfer metadata");
  }
  return request.payload.metadata;
}
function sharedFileIdentityMismatches(metadata, control) {
  const legacyStoragePrefix = `${control.syncId}-`;
  const portableName = (name) => {
    while (name.startsWith(legacyStoragePrefix)) {
      name = name.slice(legacyStoragePrefix.length);
    }
    return name;
  };
  const comparisons = [
    ["syncId", metadata.syncId === control.syncId],
    ["kind", metadata.kind === control.kind],
    // Older Desktop builds published the private `<syncId>-` storage prefix as part of the wire
    // name. A peer can still retry the same verified bytes under the original portable name.
    ["name", portableName(metadata.name) === portableName(control.name)],
    ["mimeType", metadata.mimeType === control.mimeType],
    ["fileSize", metadata.fileSize === control.fileSize]
  ];
  return comparisons.filter(([, equal]) => !equal).map(([field]) => field);
}
function sharedFileAssociationDrift(metadata, control) {
  const comparisons = [
    // Compared as instants, not strings: the two sides serialise a date differently and always have.
    [
      "createdAt",
      Date.parse(metadata.createdAt) === Date.parse(control.createdAt)
    ],
    ["conversationId", metadata.conversationId === control.conversationId],
    ["messageId", metadata.messageId === control.messageId],
    ["width", metadata.width === control.width],
    ["height", metadata.height === control.height],
    ["durationSeconds", metadata.durationSeconds === control.durationSeconds],
    ["metadataJson", metadata.metadataJson === control.metadataJson]
  ];
  return comparisons.filter(([, equal]) => !equal).map(([field]) => field);
}
function sharedFileMetadataControlMismatches(metadata, control) {
  return [
    ...sharedFileIdentityMismatches(metadata, control),
    ...sharedFileAssociationDrift(metadata, control)
  ];
}
function sharedFileMetadataMatchesControl(metadata, control) {
  return sharedFileIdentityMismatches(metadata, control).length === 0;
}

// src/transfer/activity-id.ts
var ACTIVITY_PREFIX = {
  knowledge_document: "kd",
  shared_file: "sf",
  note_file: "nf"
};
var ACTIVITY_PREFIXES = new Set(Object.values(ACTIVITY_PREFIX));
function controlledFileActivityId(kind, deviceId, syncId) {
  if (!validDeviceId(deviceId)) throw new Error("invalid activity device id");
  if (!isUuid(syncId)) throw new Error("invalid activity sync id");
  const prefix = ACTIVITY_PREFIX[kind];
  const deviceToken = isUuid(deviceId) ? deviceId.toLowerCase() : stableToken(deviceId);
  return `${prefix}:${deviceToken}:${syncId.toLowerCase()}`;
}
var knowledgeDocumentActivityId = (deviceId, syncId) => controlledFileActivityId("knowledge_document", deviceId, syncId);
var sharedFileActivityId = (deviceId, syncId) => controlledFileActivityId("shared_file", deviceId, syncId);
var noteFileActivityId = (deviceId, syncId) => controlledFileActivityId("note_file", deviceId, syncId);
function fileActivitySyncId(activityId) {
  const parts = activityId.split(":");
  if (parts.length !== 3) return void 0;
  const [prefix, , syncId] = parts;
  if (!prefix || !ACTIVITY_PREFIXES.has(prefix)) return void 0;
  return syncId && isUuid(syncId) ? syncId : void 0;
}
var validDeviceId = (value) => typeof value === "string" && value.length > 0 && value.length <= 256 && value.trim() === value;
var stableToken = (value) => {
  let first = 2166136261;
  let second = 2654435769;
  for (const byte of new TextEncoder().encode(value)) {
    first = Math.imul(first ^ byte, 16777619);
    second = Math.imul(second ^ byte, 2246822507);
  }
  return `${hex(first)}${hex(second)}`;
};
var hex = (value) => (value >>> 0).toString(16).padStart(8, "0");

// src/transfer/note-file.ts
var NOTE_FILE_ENTITY = "note_file";
var NOTE_FILE_MIME = "application/vnd.offgrid.note-file";
var MAX_NOTE_FILE_BYTES = 256 * 1024 * 1024;
var SHA256_HEX = /^[0-9a-f]{64}$/;
function isSafeVaultPath(value) {
  if (typeof value !== "string" || value.length === 0 || value.length > 1024) return false;
  if (value.startsWith("/") || /[\\\0]/.test(value) || /^[a-zA-Z]:/.test(value)) return false;
  return value.split("/").every((s) => s.length > 0 && s.length <= 255 && s !== "." && s !== ".." && s.trim() === s);
}
function createNoteFileTransferMetadata(file) {
  return { type: "offgrid-note-file", version: 1, ...file };
}
function createNoteFileStateFields(file) {
  return {
    vault_id: file.vaultId,
    path: file.path,
    content_hash: file.contentHash,
    base_hash: file.baseHash,
    size: file.size,
    modified_at: file.modifiedAt,
    deleted: file.deleted ? 1 : 0
  };
}
function validDescriptor(d) {
  return isUuid(d.syncId) && isUuid(d.vaultId) && isSafeVaultPath(d.path) && typeof d.contentHash === "string" && SHA256_HEX.test(d.contentHash) && typeof d.baseHash === "string" && (d.baseHash === "" || SHA256_HEX.test(d.baseHash)) && typeof d.size === "number" && Number.isInteger(d.size) && d.size >= 0 && d.size <= MAX_NOTE_FILE_BYTES && isPortableTimestamp(d.modifiedAt) && typeof d.deleted === "boolean";
}
function parseNoteFileControl(syncId, fields) {
  const control = {
    syncId,
    vaultId: fields.vault_id,
    path: fields.path,
    contentHash: fields.content_hash,
    baseHash: fields.base_hash,
    size: fields.size,
    modifiedAt: fields.modified_at,
    deleted: fields.deleted === 1 ? true : fields.deleted === 0 ? false : void 0
  };
  return validDescriptor(control) ? control : null;
}
function noteFileControlMismatches(metadata, control) {
  const fields = [
    "syncId",
    "vaultId",
    "path",
    "contentHash",
    "baseHash",
    "size",
    "deleted"
  ];
  const out = fields.filter((f) => metadata[f] !== control[f]);
  if (Date.parse(metadata.modifiedAt) !== Date.parse(control.modifiedAt)) out.push("modifiedAt");
  return out;
}
function noteFileMetadataMatchesControl(metadata, control) {
  return noteFileControlMismatches(metadata, control).length === 0;
}
function parseNoteFileTransferMetadata(request) {
  return parseNoteFileTransferMetadataFor(request, NOTE_FILE_MIME);
}
function parseNoteFileTransferMetadataFor(request, mimeType) {
  const metadata = asRecord2(request.payload.metadata);
  if (request.payload.mimeType !== mimeType || metadata?.type !== "offgrid-note-file" || metadata.version !== 1 || !validDescriptor(metadata) || metadata.deleted === true || typeof metadata.path !== "string" || request.payload.fileName !== metadata.path.split("/").at(-1)) {
    throw new Error("invalid note file transfer metadata");
  }
  return request.payload.metadata;
}

// src/controlled-file-sync.ts
function isDestructiveFileDecision(event) {
  return event.deletedStaged && event.result !== "imported";
}
function durableControlLog(entityLog, heldSyncIds) {
  return {
    fields: (syncId) => entityLog()?.fields(syncId),
    pendingSyncIds: async () => {
      const log = entityLog();
      if (!log) return [];
      const announced = await log.entityIds();
      if (announced.length === 0) return [];
      const held = new Set(await heldSyncIds());
      return announced.filter((syncId) => !held.has(syncId));
    }
  };
}
function controlledFileSyncStatus(result) {
  switch (result) {
    // The control names the file, its size and its kind, and the bytes are still coming. This is
    // exactly what a placeholder is drawn from, and it must survive a restart to be worth anything.
    case "waiting_for_file":
      return "offering";
    // Held behind something else - the conversation it belongs to has not arrived yet. Still owed.
    case "waiting_for_dependency":
      return "queued";
    case "imported":
    case "updated":
      return "completed";
    case "deleted":
    case "discarded":
      return "remove";
    // Nothing is known about the file yet, so there is nothing honest to show for it.
    case "waiting_for_control":
    case "ignored":
      return null;
  }
}
var ControlledFileSync = class {
  constructor(options) {
    this.options = options;
  }
  controls = /* @__PURE__ */ new Map();
  tombstones = /* @__PURE__ */ new Set();
  queues = new KeyedSerialQueue();
  applyControlPut(syncId, fields) {
    const control = this.options.parseControl(syncId, fields);
    if (!control) {
      return Promise.resolve(
        this.traced(syncId, "ignored", "unparsable_control", false, {
          source: "applied"
        })
      );
    }
    this.controls.set(syncId, control);
    this.tombstones.delete(syncId);
    return this.enqueue(syncId, () => this.reconcile(syncId));
  }
  applyControlDelete(syncId) {
    this.controls.delete(syncId);
    this.tombstones.add(syncId);
    return this.enqueue(syncId, async () => {
      if (!this.tombstones.has(syncId)) return this.reconcile(syncId);
      const [record8, staged] = await Promise.all([
        this.options.adapter.getRecord(syncId),
        this.options.adapter.readStaged(syncId)
      ]);
      if (!this.tombstones.has(syncId)) return this.reconcile(syncId);
      if (!record8 && !staged) return "deleted";
      if (record8) await this.options.adapter.deleteRecord(syncId);
      if (staged) await this.options.adapter.deleteStaged(syncId);
      return this.traced(syncId, "deleted", "tombstoned", Boolean(staged), {
        onPeerRequest: true
      });
    });
  }
  staged(metadata) {
    return this.enqueue(metadata.syncId, async () => {
      if (this.tombstones.has(metadata.syncId)) {
        await this.options.adapter.deleteStaged(metadata.syncId);
        return this.traced(metadata.syncId, "discarded", "tombstoned", true);
      }
      const control = await this.currentControl(metadata.syncId);
      if (!control) {
        return this.traced(
          metadata.syncId,
          "waiting_for_control",
          "control_missing",
          false
        );
      }
      if (!this.options.metadataMatchesControl(metadata, control)) {
        await this.options.adapter.deleteStaged(metadata.syncId);
        return this.traced(
          metadata.syncId,
          "discarded",
          "metadata_mismatch",
          true,
          { fields: this.mismatchedFields(metadata, control) }
        );
      }
      return this.reconcile(metadata.syncId);
    });
  }
  /**
   * Reconsider every file this device is still owed, not merely the ones this process has seen.
   *
   * The cache is not the candidate list. A control that was applied in an EARLIER process is durable
   * and invisible here, so filtering `controls` alone made this a no-op after a restart - and this is
   * the path a late-arriving owner (the message a picture belongs to, the project a document belongs
   * to) takes. The host names the files it is still waiting for; their controls are then read through
   * to the log, so the predicate judges what is recorded rather than what happens to be in memory.
   */
  async retryWhere(predicate = () => true) {
    const candidates = new Set(this.controls.keys());
    for (const syncId of await this.pendingSyncIds()) candidates.add(syncId);
    const eligible = [];
    for (const syncId of candidates) {
      if (this.tombstones.has(syncId)) continue;
      const control = await this.currentControl(syncId);
      if (control && predicate(control)) eligible.push(syncId);
    }
    await Promise.all(
      eligible.map(
        (syncId) => this.enqueue(syncId, () => this.reconcile(syncId))
      )
    );
  }
  /** The host's unsettled files, or none when it cannot say. Never allowed to fail a retry. */
  async pendingSyncIds() {
    const pending = this.options.durableControls?.pendingSyncIds;
    if (!pending) return [];
    try {
      return await pending.call(this.options.durableControls);
    } catch {
      return [];
    }
  }
  /**
   * The control for this file, from the durable log when this object has not seen one.
   *
   * `controls` is a CACHE, not the answer. It is only ever written by an op that applied, so anything
   * already in the host's log is invisible to it - and because peers decline to resend an op the
   * receiver already holds, nothing re-warms it either. Reading through to the host closes that: the
   * log is the one source, and a restart stops being the only way out.
   *
   * A tombstone still wins, and the durable read is never allowed to resurrect one.
   */
  async currentControl(syncId) {
    if (this.tombstones.has(syncId)) return void 0;
    const remembered = this.controls.get(syncId);
    if (remembered) return remembered;
    const log = this.options.durableControls;
    if (!log) return void 0;
    let fields;
    try {
      fields = await log.fields(syncId);
    } catch {
      return void 0;
    }
    if (!fields) return void 0;
    const parsed = this.options.parseControl(syncId, fields);
    if (!parsed) {
      this.traced(syncId, "ignored", "unparsable_control", false, {
        source: "durable"
      });
      return void 0;
    }
    if (this.tombstones.has(syncId)) return void 0;
    this.controls.set(syncId, parsed);
    return parsed;
  }
  async reconcile(syncId) {
    if (this.tombstones.has(syncId)) return this.discard(syncId, "tombstoned");
    let control = await this.currentControl(syncId);
    if (!control) return "waiting_for_control";
    const existing = await this.options.adapter.getRecord(syncId);
    control = await this.currentControl(syncId);
    if (this.tombstones.has(syncId)) return this.discard(syncId, "tombstoned");
    if (!control) return "waiting_for_control";
    if (existing) {
      if (!await this.options.adapter.dependencyReady(control))
        return this.traced(
          syncId,
          "waiting_for_dependency",
          "dependency_missing",
          false
        );
      await this.options.adapter.updateRecord(existing, control);
      const hadStaged = !!await this.options.adapter.readStaged(syncId);
      await this.options.adapter.deleteStaged(syncId);
      const latest2 = await this.currentControl(syncId);
      if (latest2 && !this.tombstones.has(syncId)) {
        await this.options.adapter.updateRecord(existing, latest2);
      }
      this.controls.delete(syncId);
      return this.traced(syncId, "updated", "record_already_present", hadStaged, {
        droppedArrivingBytes: hadStaged
      });
    }
    const staged = await this.options.adapter.readStaged(syncId);
    control = await this.currentControl(syncId);
    if (this.tombstones.has(syncId)) return this.discard(syncId, "tombstoned");
    if (!control)
      return this.traced(syncId, "waiting_for_control", "control_missing", false);
    const duplicate = await this.options.adapter.findDuplicateContent?.(
      control
    );
    if (duplicate !== void 0) {
      const hadStaged = !!staged;
      await this.options.adapter.deleteStaged(syncId);
      return this.traced(syncId, "discarded", "duplicate_content", hadStaged, {
        droppedArrivingBytes: hadStaged
      });
    }
    if (!staged)
      return this.traced(syncId, "waiting_for_file", "bytes_missing", false);
    if (!this.options.metadataMatchesControl(staged.metadata, control)) {
      await this.options.adapter.deleteStaged(syncId);
      return this.traced(syncId, "discarded", "metadata_mismatch", true, {
        fields: this.mismatchedFields(staged.metadata, control),
        at: "before_dependency"
      });
    }
    if (!await this.options.adapter.dependencyReady(control))
      return this.traced(
        syncId,
        "waiting_for_dependency",
        "dependency_missing",
        false
      );
    control = await this.currentControl(syncId);
    if (this.tombstones.has(syncId)) return this.discard(syncId, "tombstoned");
    if (!control)
      return this.traced(syncId, "waiting_for_control", "control_missing", false);
    if (!this.options.metadataMatchesControl(staged.metadata, control)) {
      await this.options.adapter.deleteStaged(syncId);
      return this.traced(syncId, "discarded", "metadata_mismatch", true, {
        fields: this.mismatchedFields(staged.metadata, control),
        at: "after_dependency"
      });
    }
    try {
      await this.options.adapter.importRecord({
        control,
        metadata: staged.metadata,
        staged: staged.value
      });
    } catch (cause) {
      this.traced(syncId, "waiting_for_file", "import_failed", false, {
        error: cause instanceof Error ? cause.message : String(cause)
      });
      throw cause;
    }
    const latest = await this.currentControl(syncId);
    if (this.tombstones.has(syncId)) return this.discard(syncId, "tombstoned");
    if (!latest || !this.options.metadataMatchesControl(staged.metadata, latest)) {
      return this.discard(syncId, "superseded_during_import", {
        fields: latest ? this.mismatchedFields(staged.metadata, latest) : ["control_removed"]
      });
    }
    const imported = await this.options.adapter.getRecord(syncId);
    if (imported) await this.options.adapter.updateRecord(imported, latest);
    await this.options.adapter.deleteStaged(syncId);
    this.controls.delete(syncId);
    const tolerated = this.toleratedDifference(staged.metadata, latest);
    if (tolerated) {
      return this.traced(syncId, "imported", "imported_with_drift", true, {
        fields: tolerated
      });
    }
    return this.traced(syncId, "imported", "imported", true);
  }
  async discard(syncId, reason, detail) {
    await this.options.adapter.deleteRecord(syncId);
    await this.options.adapter.deleteStaged(syncId);
    return this.traced(syncId, "discarded", reason, true, detail);
  }
  /**
   * Name the decision, then return it unchanged.
   *
   * Returning the result keeps every call site a single `return`, so a branch cannot be traced and
   * then accidentally answer something else - which is how the two descriptions of one file drifted
   * in the first place.
   */
  traced(syncId, result, reason, deletedStaged, detail) {
    const trace = this.options.trace;
    if (trace) {
      try {
        trace({
          syncId,
          result,
          reason,
          deletedStaged,
          ...detail ? { detail } : {}
        });
      } catch {
      }
    }
    return result;
  }
  /** Differences that were ignored on purpose, when the caller names any. Never throws. */
  toleratedDifference(metadata, control) {
    try {
      const fields = this.options.noteToleratedDifference?.(metadata, control);
      return fields && fields.length > 0 ? fields : void 0;
    } catch {
      return void 0;
    }
  }
  /** The mismatched field names, when the caller supplied a describer. Never throws. */
  mismatchedFields(metadata, control) {
    try {
      return this.options.describeMismatch?.(metadata, control) ?? ["unknown"];
    } catch {
      return ["unknown"];
    }
  }
  /**
   * Every decision this owner makes leaves through here, so the observer cannot miss one.
   *
   * Reporting at each call site instead would mean four places to remember, and the one that got
   * forgotten would be a file that silently never appeared - the failure this whole change exists
   * to stop. An observer that throws is not allowed to break the transfer it is describing.
   */
  enqueue(syncId, task) {
    return this.queues.run(syncId, async () => {
      const outcome = await task();
      const observer = this.options.observer;
      if (observer) {
        try {
          observer.settled(
            syncId,
            outcome,
            this.controls.get(syncId)
          );
        } catch {
        }
      }
      return outcome;
    });
  }
};

// src/note-file-sync.ts
function noteConflictCopyPath(path, modifiedAt, exists = () => false) {
  const d = new Date(Date.parse(modifiedAt));
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = Number.isFinite(d.getTime()) ? `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}` : "unknown";
  const slash = path.lastIndexOf("/");
  const dot = path.lastIndexOf(".");
  const hasExt = dot > slash + 1;
  const stem = hasExt ? path.slice(0, dot) : path;
  const ext = hasExt ? path.slice(dot) : "";
  let candidate = `${stem} (conflict ${stamp})${ext}`;
  for (let n = 2; exists(candidate); n++) candidate = `${stem} (conflict ${stamp} ${n})${ext}`;
  return candidate;
}
function planNoteRevision(input) {
  const { revision: r, local } = input;
  if (r.deleted) {
    if (!local) return { action: "none", reason: "already_absent" };
    if (local.contentHash === r.contentHash) return { action: "delete", path: r.path };
    return { action: "keep_local", reason: "edited_since_delete" };
  }
  if (!local) {
    if (input.seenHashes.has(r.contentHash)) return { action: "none", reason: "superseded" };
    return { action: "write", path: r.path };
  }
  if (local.contentHash === r.contentHash) return { action: "none", reason: "same_content" };
  if (r.baseHash !== "" && local.contentHash === r.baseHash) return { action: "write", path: r.path };
  if (input.seenHashes.has(r.contentHash)) return { action: "none", reason: "superseded" };
  const st = local.settledAt === void 0 ? NaN : Date.parse(local.settledAt);
  if (Number.isFinite(st)) {
    const rt2 = Date.parse(r.modifiedAt);
    const newer = rt2 !== st ? rt2 > st : r.contentHash > local.contentHash;
    return newer ? { action: "write", path: r.path } : { action: "none", reason: "superseded" };
  }
  const lt = Date.parse(local.modifiedAt);
  const rt = Date.parse(r.modifiedAt);
  const incomingWins = rt !== lt ? rt > lt : r.contentHash > local.contentHash;
  const loserTime = incomingWins ? local.modifiedAt : r.modifiedAt;
  return {
    action: "conflict",
    path: r.path,
    conflictCopy: noteConflictCopyPath(r.path, loserTime, input.exists),
    incomingWins
  };
}
var NOTE_VAULT_CHANNEL = "note-vault-v1";
var VAULT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function createNoteVaultNotice(vaultId) {
  return { v: 1, vaultId };
}
function parseNoteVaultNotice(data) {
  if (typeof data !== "object" || data === null) return null;
  const { v, vaultId } = data;
  if (v !== 1 || typeof vaultId !== "string" || !VAULT_ID.test(vaultId)) return null;
  return vaultId.toLowerCase();
}
function planNoteVaultFollow(state, notice) {
  if (!notice.fromDesktop) return "ignore";
  if (state.authority && state.authority !== notice.deviceId && notice.authorityPaired) {
    return "ignore";
  }
  if (notice.vaultId === state.vaultId) {
    return state.joined && state.authority === notice.deviceId ? "ignore" : "confirm";
  }
  return "adopt";
}
function planDesktopVaultJoin(state, notice) {
  if (!notice.fromDesktop || notice.vaultId === state.vaultId) return "ignore";
  return state.libraryEmpty() ? "adopt" : "ignore";
}
var noteResult = (r) => r === "waiting_for_dependency" ? "waiting_for_vault" : r;
var NoteFileSync = class {
  constructor(adapter, options = {}) {
    this.adapter = adapter;
    this.onPlan = options.onPlan;
    this.controlled = new ControlledFileSync({
      ...options.observer ? { observer: options.observer } : {},
      ...options.trace ? { trace: options.trace } : {},
      ...options.durableControls ? { durableControls: options.durableControls } : {},
      describeMismatch: noteFileControlMismatches,
      adapter: {
        getRecord: (syncId) => adapter.getRevision(syncId),
        // A revision is immutable: a second put of the same record changes nothing.
        updateRecord: () => void 0,
        deleteRecord: (syncId) => adapter.forgetRevision(syncId),
        dependencyReady: (control) => adapter.vaultExists(control.vaultId),
        readStaged: (syncId) => adapter.readStaged(syncId),
        deleteStaged: (syncId) => adapter.deleteStaged(syncId),
        importRecord: ({ control, staged }) => this.decide(control, staged)
      },
      parseControl: parseNoteFileControl,
      metadataMatchesControl: noteFileMetadataMatchesControl
    });
  }
  controlled;
  paths = new KeyedSerialQueue();
  /** Tombstones that arrived before their vault. The durable log replays them after a restart. */
  waitingTombstones = /* @__PURE__ */ new Map();
  onPlan;
  decide(revision, staged) {
    return this.paths.run(`${revision.vaultId}\0${revision.path}`, async () => {
      const [local, seen] = await Promise.all([
        this.adapter.readLocal(revision.vaultId, revision.path),
        this.adapter.seenHashes(revision.vaultId, revision.path)
      ]);
      const taken = /* @__PURE__ */ new Set();
      if (local && !revision.deleted) {
        for (let n = 1; n <= 5; n++) {
          const probe = planNoteRevision({
            revision,
            local,
            seenHashes: seen,
            exists: (p) => taken.has(p)
          });
          if (probe.action !== "conflict") break;
          if (!await this.adapter.exists(revision.vaultId, probe.conflictCopy)) break;
          taken.add(probe.conflictCopy);
        }
      }
      const plan = planNoteRevision({ revision, local, seenHashes: seen, exists: (p) => taken.has(p) });
      await this.adapter.apply({ plan, revision, staged });
      this.onPlan?.(plan, revision);
    });
  }
  async applyControlPut(syncId, fields) {
    const control = parseNoteFileControl(syncId, fields);
    if (control?.deleted) {
      const existing = await this.adapter.getRevision(syncId);
      if (existing?.applied) return "updated";
      if (!await this.adapter.vaultExists(control.vaultId)) {
        this.waitingTombstones.set(syncId, control);
        return "waiting_for_vault";
      }
      this.waitingTombstones.delete(syncId);
      await this.decide(control, null);
      return "imported";
    }
    return noteResult(await this.controlled.applyControlPut(syncId, fields));
  }
  /** The revision RECORD is gone. The file stays: deleting a file takes a tombstone revision. */
  async applyControlDelete(syncId) {
    return noteResult(await this.controlled.applyControlDelete(syncId));
  }
  async staged(metadata) {
    return noteResult(await this.controlled.staged(metadata));
  }
  /** A vault arrived on this device: revisions waiting for it can apply now. */
  async vaultAvailable(vaultId) {
    for (const [syncId, control] of [...this.waitingTombstones]) {
      if (control.vaultId !== vaultId) continue;
      this.waitingTombstones.delete(syncId);
      await this.decide(control, null);
    }
    await this.controlled.retryWhere((control) => control.vaultId === vaultId);
  }
};

// src/writing-sync.ts
var WRITING_LEARNED_ENTITY = "writing_learned";
var MAX_LEARNED_VALUE = 128;
var learnedValue = (item) => item.kind === "term" ? item.term.normalize("NFC").trim() : item.ruleId.trim();
var validLearnedValue = (value) => typeof value === "string" && value.trim() === value && value.length > 0 && value.length <= MAX_LEARNED_VALUE && !/[\n\r\0]/.test(value);
function writingLearnedEntityId(item) {
  const value = learnedValue(item);
  return item.kind === "term" ? `term:${value.toLowerCase()}` : `rule:${value}`;
}
function createWritingLearnedFields(item, learnedAt) {
  return { kind: item.kind, value: learnedValue(item), learned_at: learnedAt };
}
function parseWritingLearned(entityId, fields) {
  const { kind, value } = fields;
  if (!validLearnedValue(value)) return null;
  if (kind !== "term" && kind !== "rule-muted") return null;
  const item = kind === "term" ? { kind, term: value } : { kind, ruleId: value };
  return writingLearnedEntityId(item) === entityId ? item : null;
}
var WRITING_PREFERENCE_ENTITY = "writing_preference";
var WRITING_SYNCED_REWRITE_MODES = ["improve", "simplify", "shorten", "persuasive", "structure"];
var WRITING_SYNCED_PREFERENCES = ["enabled", "defaultRewriteMode", "showChanges"];
var validPreference = {
  enabled: (v) => typeof v === "boolean",
  showChanges: (v) => typeof v === "boolean",
  defaultRewriteMode: (v) => typeof v === "string" && WRITING_SYNCED_REWRITE_MODES.includes(v)
};
var isSyncedPreference = (key) => typeof key === "string" && WRITING_SYNCED_PREFERENCES.includes(key);
function createWritingPreferenceFields(preference) {
  return { key: preference.key, value: preference.value };
}
function parseWritingPreference(entityId, fields) {
  const { key, value } = fields;
  if (!isSyncedPreference(key) || key !== entityId) return null;
  return validPreference[key](value) ? { key, value } : null;
}
var WRITING_STYLE_GUIDE_ENTITY = "writing_style_guide";
var WRITING_STYLE_GUIDE_MIME = "application/vnd.offgrid.writing-style-guide";
var WRITING_STYLE_GUIDE_VAULT_ID = "5c1b2e4a-7d3f-4e8a-9b61-0f2d8c7a3e15";
function isWritingStyleGuidePath(path) {
  return typeof path === "string" && /^[^/\\\0]{1,251}\.md$/i.test(path) && !path.startsWith(".") && path.trim() === path;
}
var styleGuideRevision = (revision) => revision.vaultId === WRITING_STYLE_GUIDE_VAULT_ID && isWritingStyleGuidePath(revision.path);
function createWritingStyleGuideStateFields(revision) {
  if (!styleGuideRevision(revision)) throw new Error("not a style guide revision");
  return createNoteFileStateFields(revision);
}
function createWritingStyleGuideTransferMetadata(revision) {
  if (!styleGuideRevision(revision)) throw new Error("not a style guide revision");
  return createNoteFileTransferMetadata(revision);
}
function parseWritingStyleGuideTransferMetadata(request) {
  const metadata = parseNoteFileTransferMetadataFor(request, WRITING_STYLE_GUIDE_MIME);
  if (!styleGuideRevision(metadata)) throw new Error("invalid writing style guide transfer metadata");
  return metadata;
}
function createWritingStyleGuideSync(adapter, options) {
  return new NoteFileSync(
    {
      readLocal: (vaultId, path) => adapter.readLocal(vaultId, path),
      seenHashes: (vaultId, path) => adapter.seenHashes(vaultId, path),
      exists: (vaultId, path) => adapter.exists(vaultId, path),
      vaultExists: (vaultId) => vaultId === WRITING_STYLE_GUIDE_VAULT_ID,
      getRevision: (syncId) => adapter.getRevision(syncId),
      forgetRevision: (syncId) => adapter.forgetRevision(syncId),
      readStaged: (syncId) => adapter.readStaged(syncId),
      deleteStaged: (syncId) => adapter.deleteStaged(syncId),
      apply: (input) => adapter.apply(
        styleGuideRevision(input.revision) ? input : { ...input, plan: { action: "none", reason: "superseded" } }
      )
    },
    options
  );
}

// src/vault-sync.ts
var import_tweetnacl4 = __toESM(require("tweetnacl"));
var VAULT_CHANNEL = "vault";
var VAULT_SYNC_CATEGORY_ID = "vault";
var VAULT_SYNC_MAX_STRING = 1e6;
var VAULT_SYNC_MAX_LIST = 1e5;
var VAULT_SYNC_BATCH_BYTES = 512 * 1024;
var VAULT_SYNC_MAX_FUTURE_SKEW_MS = 24 * 60 * 60 * 1e3;
var VAULT_SYNC_ITEM_KINDS = ["login", "note", "card", "identity", "authenticator"];
var VAULT_SYNC_IDENTITY_FIELDS = [
  "fullName",
  "email",
  "phone",
  "address1",
  "address2",
  "city",
  "region",
  "postalCode",
  "country"
];
var asObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v) ? v : null;
var isString = (v) => typeof v === "string" && v.length <= VAULT_SYNC_MAX_STRING;
var isInt = (v, min, max) => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
function optionalString(o, key) {
  const v = o[key];
  if (v === void 0) return void 0;
  return isString(v) ? v : null;
}
function strings(o, keys) {
  const out = {};
  for (const key of keys) {
    const v = o[key];
    if (!isString(v)) return null;
    out[key] = v;
  }
  return out;
}
function urlList(v) {
  if (!Array.isArray(v) || v.length > 1e3) return null;
  return v.every(isString) ? [...v] : null;
}
var opt = (key, v) => v === void 0 ? {} : { [key]: v };
function parseBase(o) {
  const folder = optionalString(o, "folder");
  const favorite = o.favorite;
  if (!isString(o.title) || folder === null) return null;
  if (favorite !== void 0 && typeof favorite !== "boolean") return null;
  return { title: o.title, ...opt("folder", folder), ...opt("favorite", favorite) };
}
var ITEM_PARSERS = {
  login(o, base) {
    const urls = urlList(o.urls);
    const s = strings(o, ["username", "password"]);
    const totpSecret = optionalString(o, "totpSecret");
    const notes = optionalString(o, "notes");
    if (!urls || !s || totpSecret === null || notes === null) return null;
    return {
      kind: "login",
      ...base,
      urls,
      username: s.username,
      password: s.password,
      ...opt("totpSecret", totpSecret),
      ...opt("notes", notes)
    };
  },
  note(o, base) {
    return isString(o.body) ? { kind: "note", ...base, body: o.body } : null;
  },
  card(o, base) {
    const s = strings(o, ["cardholder", "number", "cvv"]);
    const brand = optionalString(o, "brand");
    if (!s || brand === null) return null;
    if (!/^\d{0,19}$/.test(s.number) || !/^\d{0,4}$/.test(s.cvv)) return null;
    if (!isInt(o.expMonth, 1, 12) || !isInt(o.expYear, 1900, 9999)) return null;
    return {
      kind: "card",
      ...base,
      cardholder: s.cardholder,
      number: s.number,
      expMonth: o.expMonth,
      expYear: o.expYear,
      cvv: s.cvv,
      ...opt("brand", brand)
    };
  },
  identity(o, base) {
    const s = strings(o, VAULT_SYNC_IDENTITY_FIELDS);
    const company = optionalString(o, "company");
    if (!s || company === null) return null;
    return {
      kind: "identity",
      ...base,
      fullName: s.fullName,
      email: s.email,
      phone: s.phone,
      address1: s.address1,
      address2: s.address2,
      city: s.city,
      region: s.region,
      postalCode: s.postalCode,
      country: s.country,
      ...opt("company", company)
    };
  },
  authenticator(o, base) {
    const urls = urlList(o.urls);
    const s = strings(o, ["issuer", "account", "totpSecret"]);
    if (!urls || !s || !s.totpSecret.trim()) return null;
    return {
      kind: "authenticator",
      ...base,
      issuer: s.issuer,
      account: s.account,
      totpSecret: s.totpSecret,
      urls
    };
  }
};
function parseVaultSyncItem(value) {
  const o = asObject(value);
  if (!o) return null;
  const kind = VAULT_SYNC_ITEM_KINDS.find((k) => k === o.kind);
  const base = parseBase(o);
  if (!kind || !base) return null;
  return ITEM_PARSERS[kind](o, base);
}
function canonicalVaultSyncItem(item) {
  const entries = Object.entries(item).filter(([, v]) => v !== void 0).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  return JSON.stringify(Object.fromEntries(entries));
}
function isVaultSyncId(value) {
  return typeof value === "string" && /^[A-Za-z0-9+/]{21}[AQgw]==$/.test(value);
}
function newVaultSyncId() {
  return encodeBase64(import_tweetnacl4.default.randomBytes(16));
}
function vaultSyncTime(ms) {
  return Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1e3) * 1e3 : 0;
}
var validTime = (v, now) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v % 1e3 === 0 && v <= now + VAULT_SYNC_MAX_FUTURE_SKEW_MS;
var vaultSyncStamp = (record8) => ({
  id: record8.id,
  modifiedAt: record8.modifiedAt,
  deleted: record8.deleted,
  ...isVaultSyncDeviceOnly(record8) ? { deviceOnly: true } : {}
});
var isVaultSyncDeviceOnly = (value) => value.deviceOnly === true;
var vaultSyncSharedStamps = (stamps) => stamps.filter((stamp) => !isVaultSyncDeviceOnly(stamp));
function parseRecord(value, now, keepDeviceOnly) {
  const o = asObject(value);
  if (!o || !isVaultSyncId(o.id) || !validTime(o.modifiedAt, now)) return null;
  const deviceOnly = keepDeviceOnly && o.deviceOnly === true ? { deviceOnly: true } : {};
  if (o.deleted === true) return { id: o.id, modifiedAt: o.modifiedAt, deleted: true, ...deviceOnly };
  if (o.deleted !== false) return null;
  const item = parseVaultSyncItem(o.item);
  if (!item) return null;
  return { id: o.id, modifiedAt: o.modifiedAt, deleted: false, item, ...deviceOnly };
}
function parseVaultSyncRecord(value, now = Date.now()) {
  return parseRecord(value, now, false);
}
function wireRecord(record8) {
  if (isVaultSyncDeviceOnly(record8)) return null;
  if (record8.deleted) return { id: record8.id, modifiedAt: record8.modifiedAt, deleted: true };
  return { id: record8.id, modifiedAt: record8.modifiedAt, deleted: false, item: record8.item };
}
function compareVaultSyncStamps(a, b) {
  if (a.modifiedAt !== b.modifiedAt) return a.modifiedAt - b.modifiedAt;
  if (a.deleted !== b.deleted) return a.deleted ? 1 : -1;
  return 0;
}
function compareVaultSyncRecords(a, b) {
  const byStamp = compareVaultSyncStamps(a, b);
  if (byStamp !== 0 || a.deleted || b.deleted) return byStamp;
  const ca = canonicalVaultSyncItem(a.item);
  const cb = canonicalVaultSyncItem(b.item);
  return ca === cb ? 0 : ca > cb ? 1 : -1;
}
function vaultSyncIdsToSend(local, remote) {
  const theirs = new Map(remote.map((stamp) => [stamp.id, stamp]));
  return vaultSyncSharedStamps(local).filter((stamp) => {
    const their = theirs.get(stamp.id);
    return !their || compareVaultSyncStamps(stamp, their) > 0;
  }).map(({ id }) => id);
}
function vaultSyncWinners(local, incoming) {
  const best = /* @__PURE__ */ new Map();
  for (const record8 of incoming) {
    const seen = best.get(record8.id);
    if (!seen || compareVaultSyncRecords(record8, seen) > 0) best.set(record8.id, record8);
  }
  return [...best.values()].filter((record8) => {
    const mine = local.get(record8.id);
    if (mine && isVaultSyncDeviceOnly(mine)) return false;
    return !mine || compareVaultSyncRecords(record8, mine) > 0;
  });
}
function mergeVaultSyncRecords(current, incoming) {
  const byId = new Map(current.map((record8) => [record8.id, record8]));
  for (const winner of vaultSyncWinners(byId, incoming)) byId.set(winner.id, winner);
  return [...byId.values()];
}
function putVaultSyncRecords(current, changes) {
  const byId = new Map(current.map((record8) => [record8.id, record8]));
  for (const change of changes) byId.set(change.id, change);
  return [...byId.values()];
}
function setVaultSyncDeviceOnly(record8, deviceOnly, options = {}) {
  const at = vaultSyncTime(options.now ?? Date.now());
  const modifiedAt = record8.modifiedAt >= at ? record8.modifiedAt + 1e3 : at;
  const base = { id: record8.id, modifiedAt, deleted: false, item: record8.item };
  if (!deviceOnly) return [base];
  if (!options.removeElsewhere) return [{ ...base, deviceOnly: true }];
  const id = options.newId ?? newVaultSyncId();
  return [
    { ...base, id, deviceOnly: true },
    { id: record8.id, modifiedAt, deleted: true }
  ];
}
function createVaultSyncManifest(stamps, ask) {
  return {
    t: "manifest",
    v: 1,
    ask,
    stamps: vaultSyncSharedStamps(stamps).map((s) => [s.id, s.modifiedAt, s.deleted ? 1 : 0])
  };
}
var byteLength = (value) => decodeUTF8(JSON.stringify(value)).byteLength;
function createVaultSyncItemsMessages(records, budget = VAULT_SYNC_BATCH_BYTES) {
  const messages = [];
  let batch = [];
  let size = 0;
  for (const record8 of records.map(wireRecord).filter((r) => r !== null)) {
    const recordSize = byteLength(record8);
    if (batch.length > 0 && size + recordSize > budget) {
      messages.push({ t: "items", v: 1, records: batch });
      batch = [];
      size = 0;
    }
    batch.push(record8);
    size += recordSize;
  }
  if (batch.length > 0) messages.push({ t: "items", v: 1, records: batch });
  return messages;
}
function parseVaultSyncMessage(value, now = Date.now()) {
  const o = asObject(value);
  if (!o || o.v !== 1) return null;
  if (o.t === "manifest") {
    if (typeof o.ask !== "boolean" || !Array.isArray(o.stamps) || o.stamps.length > VAULT_SYNC_MAX_LIST) {
      return null;
    }
    const stamps = [];
    for (const raw of o.stamps) {
      if (!Array.isArray(raw) || raw.length !== 3) return null;
      const [id, modifiedAt, deleted] = raw;
      if (!isVaultSyncId(id) || !validTime(modifiedAt, now) || deleted !== 0 && deleted !== 1) return null;
      stamps.push([id, modifiedAt, deleted]);
    }
    return { t: "manifest", v: 1, ask: o.ask, stamps };
  }
  if (o.t === "items") {
    if (!Array.isArray(o.records) || o.records.length > VAULT_SYNC_MAX_LIST) return null;
    const records = o.records.map((record8) => parseVaultSyncRecord(record8, now)).filter((record8) => record8 !== null);
    return { t: "items", v: 1, records };
  }
  return null;
}
var vaultSyncManifestStamps = (message2) => message2.stamps.map(([id, modifiedAt, deleted]) => ({ id, modifiedAt, deleted: deleted === 1 }));
var NOTHING = { applied: 0, sent: 0 };
var VaultSyncCoordinator = class {
  constructor(store, peers, options = {}) {
    this.store = store;
    this.peers = peers;
    this.options = options;
  }
  chain = Promise.resolve();
  /**
   * Tell peers what this vault holds and ask for theirs: on unlock, on connect, after a local edit,
   * and when the switch turns on. With no device id, every connected peer.
   */
  announce(deviceId) {
    return this.serial(async () => {
      if (!this.store.active()) return 0;
      const targets = (deviceId ? [deviceId] : this.peers.connectedDeviceIds()).filter(
        (id) => this.peers.accepts(id)
      );
      if (targets.length === 0) return 0;
      const manifest = createVaultSyncManifest(await this.store.stamps(), true);
      return targets.filter((id) => this.peers.send(id, manifest)).length;
    });
  }
  onMessage(deviceId, data) {
    return this.serial(async () => {
      if (!this.store.active() || !this.peers.accepts(deviceId)) return NOTHING;
      const message2 = parseVaultSyncMessage(data, this.now());
      if (!message2) return NOTHING;
      if (message2.t === "manifest") return this.answer(deviceId, message2);
      return { applied: await this.take(message2.records), sent: 0 };
    });
  }
  async answer(deviceId, manifest) {
    const local = await this.store.stamps();
    const ids = vaultSyncIdsToSend(local, vaultSyncManifestStamps(manifest));
    let sent = 0;
    if (ids.length > 0) {
      const records = await this.store.records(ids);
      for (const message2 of createVaultSyncItemsMessages(records, this.options.batchBytes)) {
        if (!this.peers.send(deviceId, message2)) break;
        sent += message2.records.length;
      }
    }
    if (manifest.ask) this.peers.send(deviceId, createVaultSyncManifest(local, false));
    return { applied: 0, sent };
  }
  async take(incoming) {
    if (incoming.length === 0) return 0;
    const ids = [...new Set(incoming.map(({ id }) => id))];
    const local = new Map((await this.store.records(ids)).map((record8) => [record8.id, record8]));
    const winners = vaultSyncWinners(local, incoming);
    if (winners.length > 0) await this.store.apply(winners);
    return winners.length;
  }
  now() {
    return this.options.now?.() ?? Date.now();
  }
  serial(work) {
    const result = this.chain.then(work);
    this.chain = result.catch(() => void 0);
    return result;
  }
};
var VAULT_SNAPSHOT_KEY_BYTES = import_tweetnacl4.default.secretbox.keyLength;
function createVaultSnapshotKey() {
  return encodeBase64(import_tweetnacl4.default.randomBytes(VAULT_SNAPSHOT_KEY_BYTES));
}
function snapshotKey(keyB64) {
  const key = decodeBase64(keyB64);
  if (key.byteLength !== VAULT_SNAPSHOT_KEY_BYTES) throw new Error("vault key has the wrong length");
  return key;
}
function sealVaultSnapshot(records, keyB64) {
  const key = snapshotKey(keyB64);
  const nonce = import_tweetnacl4.default.randomBytes(import_tweetnacl4.default.secretbox.nonceLength);
  const box = import_tweetnacl4.default.secretbox(decodeUTF8(JSON.stringify({ v: 1, records })), nonce, key);
  return JSON.stringify({ v: 1, nonce: encodeBase64(nonce), box: encodeBase64(box) });
}
function openVaultSnapshot(sealed, keyB64) {
  const key = snapshotKey(keyB64);
  const envelope = asObject(JSON.parse(sealed));
  if (!envelope || envelope.v !== 1 || typeof envelope.nonce !== "string" || typeof envelope.box !== "string") {
    throw new Error("not a sealed vault");
  }
  const opened = import_tweetnacl4.default.secretbox.open(decodeBase64(envelope.box), decodeBase64(envelope.nonce), key);
  if (!opened) throw new Error("the vault could not be opened with this key");
  const body = asObject(JSON.parse(encodeUTF8(opened)));
  if (!body || body.v !== 1 || !Array.isArray(body.records)) throw new Error("sealed vault is malformed");
  return body.records.map((record8) => parseRecord(record8, Number.MAX_SAFE_INTEGER - VAULT_SYNC_MAX_FUTURE_SKEW_MS, true)).filter((record8) => record8 !== null);
}

// src/task-run.ts
var import_automation = require("@offgrid/automation");
var TASK_RUN_ENTITY = "task_run";
var TASK_LAUNCH_ENTITY = "task_launch";
var TASK_CONTROL_ENTITY = "task_control";
var TASK_VISUAL_STEP_ENTITY = "task_visual_step";
var TASK_ORIGIN_META_KEY = "ai.offgrid/taskOrigin";
var TASK_RUN_KINDS = import_automation.AUTOMATION_TASK_KINDS;
var TASK_TOOL_NAME_BY_KIND = {
  web_use: "web_use",
  computer_use: "computer_use"
};
function isSyncedTaskToolName(name) {
  return name === TASK_TOOL_NAME_BY_KIND.web_use || name === TASK_TOOL_NAME_BY_KIND.computer_use;
}
function taskRunKindForToolName(name) {
  if (name === TASK_TOOL_NAME_BY_KIND.web_use) return "web_use";
  if (name === TASK_TOOL_NAME_BY_KIND.computer_use) return "computer_use";
  return void 0;
}
var TASK_RUN_STATUSES = import_automation.AUTOMATION_TASK_READ_STATUSES;
var TASK_RUN_PHASES = [
  "preparing",
  "observing",
  "thinking",
  "acting",
  "checking",
  "waiting",
  "paused",
  "complete",
  "failed",
  "stopped"
];
var TASK_CONTROL_KINDS = import_automation.AUTOMATION_TASK_CONTROL_INTENTS;
var TASK_FRAME_MIME_TYPES = ["image/jpeg", "image/webp"];
var MAX_SYNCED_TASK_PROGRESS_ENTRIES = 50;
var MAX_SYNCED_TASK_VISUAL_STEPS = 250;
var MAX_SYNCED_TASK_FRAME_BYTES = 512 * 1024;
var MAX_SYNCED_TASK_FRAME_DIMENSION = 2048;
var TASK_VISUAL_STEP_RESULT_STATUSES = ["complete", "failed"];
var TASK_FAILURE_RECOVERY_ACTIONS = [
  "retry",
  "reconnect",
  "takeover",
  "open_execution_device"
];
var TASK_CONTROL_OUTCOMES = ["applied", "rejected"];
var MAX_ID_LENGTH = 256;
var MAX_ENTITY_ID_LENGTH = 512;
var MAX_DEVICE_NAME_LENGTH = 256;
var MAX_TITLE_LENGTH = 2e3;
var MAX_PROGRESS_LABEL_LENGTH = 512;
var MAX_TASK_PLAN_PHASES = 7;
var MAX_TASK_PLAN_PHASE_TITLE_LENGTH = 100;
var MAX_ACTION_LENGTH = 2e3;
var MAX_SUMMARY_LENGTH = 8e3;
var MAX_FAILURE_CODE_LENGTH = 256;
var MAX_FAILURE_MESSAGE_LENGTH = 8e3;
var MAX_CONTROL_RESULT_MESSAGE_LENGTH = 2e3;
var MAX_VISUAL_STEP_RESULT_MESSAGE_LENGTH = 2e3;
function taskVisualStepId(taskId, sequence) {
  return JSON.stringify([taskId, sequence]);
}
var record = (value) => typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
var text = (value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max ? value : void 0;
var timestamp = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : void 0;
var positiveInteger = (value) => typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : void 0;
var nonNegativeInteger = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : void 0;
var optional = (fields, key, parse) => {
  if (!(key in fields) || fields[key] === void 0) return { valid: true };
  const value = parse(fields[key]);
  return value === void 0 ? { valid: false } : { valid: true, value };
};
var member = (value, values) => typeof value === "string" && values.includes(value) ? value : void 0;
function parseExecutionDevice(value) {
  const fields = record(value);
  if (!fields) return void 0;
  const id = text(fields.id, MAX_ID_LENGTH);
  const name = text(fields.name, MAX_DEVICE_NAME_LENGTH);
  return id && name ? { id, name } : void 0;
}
function parseProgress(value) {
  if (!Array.isArray(value) || value.length > MAX_SYNCED_TASK_PROGRESS_ENTRIES) {
    return void 0;
  }
  const progress = [];
  let previousSequence = 0;
  let previousAt = 0;
  for (const item of value) {
    const fields = record(item);
    const sequence = positiveInteger(fields?.sequence);
    const label = text(fields?.label, MAX_PROGRESS_LABEL_LENGTH);
    const at = timestamp(fields?.at);
    if (!fields || sequence === void 0 || !label || at === void 0 || sequence <= previousSequence || progress.length > 0 && at < previousAt) {
      return void 0;
    }
    progress.push({ sequence, label, at });
    previousSequence = sequence;
    previousAt = at;
  }
  return progress;
}
function parsePlan(value) {
  const fields = record(value);
  if (!fields || !Array.isArray(fields.phases)) return void 0;
  if (fields.phases.length < 2 || fields.phases.length > MAX_TASK_PLAN_PHASES) {
    return void 0;
  }
  const phases = [];
  for (const item of fields.phases) {
    const phase = record(item);
    const id = text(phase?.id, MAX_ID_LENGTH);
    const title = text(phase?.title, MAX_TASK_PLAN_PHASE_TITLE_LENGTH);
    if (!id || !title || phases.some((candidate) => candidate.id === id)) {
      return void 0;
    }
    phases.push({ id, title });
  }
  const activePhaseIndex = nonNegativeInteger(fields.activePhaseIndex);
  if (activePhaseIndex === void 0 || activePhaseIndex >= phases.length) {
    return void 0;
  }
  return { phases, activePhaseIndex };
}
function decodedBase64Bytes(value) {
  if (value.length === 0 || value.length % 4 !== 0 || value.length > Math.ceil(MAX_SYNCED_TASK_FRAME_BYTES / 3) * 4 + 4 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
    value
  )) {
    return void 0;
  }
  const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  return value.length / 4 * 3 - padding;
}
function parseFrame(value) {
  const fields = record(value);
  if (!fields) return void 0;
  const sequence = positiveInteger(fields.sequence);
  const mimeType = member(fields.mimeType, TASK_FRAME_MIME_TYPES);
  const payloadBase64 = typeof fields.payloadBase64 === "string" ? fields.payloadBase64 : void 0;
  const bytes = payloadBase64 ? decodedBase64Bytes(payloadBase64) : void 0;
  const width = positiveInteger(fields.width);
  const height = positiveInteger(fields.height);
  const capturedAt = timestamp(fields.capturedAt);
  if (sequence === void 0 || !mimeType || !payloadBase64 || bytes === void 0 || bytes > MAX_SYNCED_TASK_FRAME_BYTES || width === void 0 || width > MAX_SYNCED_TASK_FRAME_DIMENSION || height === void 0 || height > MAX_SYNCED_TASK_FRAME_DIMENSION || capturedAt === void 0) {
    return void 0;
  }
  return {
    sequence,
    mimeType,
    payloadBase64,
    width,
    height,
    capturedAt
  };
}
function parseCursor(value, frame2) {
  const fields = record(value);
  if (!fields || !frame2) return void 0;
  const x = fields.x;
  const y = fields.y;
  return typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= frame2.width && typeof y === "number" && Number.isFinite(y) && y >= 0 && y <= frame2.height ? { x, y } : void 0;
}
function parseFailure(value) {
  const fields = record(value);
  if (!fields) return void 0;
  const code = text(fields.code, MAX_FAILURE_CODE_LENGTH);
  const message2 = text(fields.message, MAX_FAILURE_MESSAGE_LENGTH);
  const recoverable = fields.recoverable;
  const recovery = optional(
    fields,
    "recoveryAction",
    (item) => member(item, TASK_FAILURE_RECOVERY_ACTIONS)
  );
  if (!code || !message2 || typeof recoverable !== "boolean" || !recovery.valid) {
    return void 0;
  }
  return {
    code,
    message: message2,
    recoverable,
    ...recovery.value ? { recoveryAction: recovery.value } : {}
  };
}
function parseControlResult(value) {
  const fields = record(value);
  if (!fields) return void 0;
  const controlId = text(fields.controlId, MAX_ID_LENGTH);
  const kind = member(fields.kind, TASK_CONTROL_KINDS);
  const outcome = member(fields.outcome, TASK_CONTROL_OUTCOMES);
  const message2 = optional(
    fields,
    "message",
    (item) => text(item, MAX_CONTROL_RESULT_MESSAGE_LENGTH)
  );
  const respondedAt = timestamp(fields.respondedAt);
  if (!controlId || !kind || !outcome || !message2.valid || respondedAt === void 0) {
    return void 0;
  }
  return {
    controlId,
    kind,
    outcome,
    ...message2.value ? { message: message2.value } : {},
    respondedAt
  };
}
function parseVisualStepResult(value) {
  const fields = record(value);
  if (!fields) return void 0;
  const status2 = member(fields.status, TASK_VISUAL_STEP_RESULT_STATUSES);
  const message2 = optional(
    fields,
    "message",
    (item) => text(item, MAX_VISUAL_STEP_RESULT_MESSAGE_LENGTH)
  );
  if (!status2 || !message2.valid) return void 0;
  return {
    status: status2,
    ...message2.value ? { message: message2.value } : {}
  };
}
function parseTaskOriginMetadata(value) {
  const fields = record(value);
  if (!fields) return null;
  const conversationId = text(fields.conversationId, MAX_ID_LENGTH);
  const launchId = text(fields.launchId, MAX_ID_LENGTH);
  const deviceId = optional(
    fields,
    "deviceId",
    (item) => text(item, MAX_ID_LENGTH)
  );
  const deviceName = optional(
    fields,
    "deviceName",
    (item) => text(item, MAX_DEVICE_NAME_LENGTH)
  );
  const executionDeviceId = optional(
    fields,
    "executionDeviceId",
    (item) => text(item, MAX_ID_LENGTH)
  );
  if (!conversationId || !launchId || !deviceId.valid || !deviceName.valid || !executionDeviceId.valid) {
    return null;
  }
  return {
    conversationId,
    launchId,
    ...deviceId.value ? { deviceId: deviceId.value } : {},
    ...deviceName.value ? { deviceName: deviceName.value } : {},
    ...executionDeviceId.value ? { executionDeviceId: executionDeviceId.value } : {}
  };
}
function parseSyncedTaskLaunch(value) {
  const fields = record(value);
  if (!fields || fields.version !== 1) return null;
  const launchId = text(fields.launchId, MAX_ID_LENGTH);
  const conversationId = text(fields.conversationId, MAX_ID_LENGTH);
  const kind = member(fields.kind, TASK_RUN_KINDS);
  const requestingDeviceId = text(fields.requestingDeviceId, MAX_ID_LENGTH);
  const executionDeviceId = text(fields.executionDeviceId, MAX_ID_LENGTH);
  const requestedAt = timestamp(fields.requestedAt);
  if (!launchId || !conversationId || !kind || !requestingDeviceId || !executionDeviceId || requestedAt === void 0) {
    return null;
  }
  return {
    version: 1,
    launchId,
    conversationId,
    kind,
    requestingDeviceId,
    executionDeviceId,
    requestedAt
  };
}
function taskOriginFromRequestMeta(meta) {
  const fields = record(meta);
  return fields ? parseTaskOriginMetadata(fields[TASK_ORIGIN_META_KEY]) : null;
}
function parseSyncedTaskRun(value) {
  const fields = record(value);
  if (!fields || fields.version !== 1) return null;
  const taskId = text(fields.taskId, MAX_ID_LENGTH);
  const launchId = text(fields.launchId, MAX_ID_LENGTH);
  const requestingDeviceId = text(fields.requestingDeviceId, MAX_ID_LENGTH);
  const conversationId = text(fields.conversationId, MAX_ID_LENGTH);
  const kind = member(fields.kind, TASK_RUN_KINDS);
  const executionDevice = parseExecutionDevice(fields.executionDevice);
  const title = text(fields.title, MAX_TITLE_LENGTH);
  const status2 = member(fields.status, TASK_RUN_STATUSES);
  const progress = parseProgress(fields.progress);
  const startedAt = timestamp(fields.startedAt);
  const updatedAt = timestamp(fields.updatedAt);
  const finishedAt = optional(fields, "finishedAt", timestamp);
  const phase = optional(
    fields,
    "phase",
    (item) => member(item, TASK_RUN_PHASES)
  );
  const plan = optional(fields, "plan", parsePlan);
  const currentStep = optional(fields, "currentStep", positiveInteger);
  const currentAction = optional(
    fields,
    "currentAction",
    (item) => text(item, MAX_ACTION_LENGTH)
  );
  const summary = optional(
    fields,
    "summary",
    (item) => text(item, MAX_SUMMARY_LENGTH)
  );
  const frame2 = optional(fields, "frame", parseFrame);
  const cursor = optional(
    fields,
    "cursor",
    (item) => parseCursor(item, frame2.valid ? frame2.value : void 0)
  );
  const failure = optional(fields, "failure", parseFailure);
  const latestControlResult = optional(
    fields,
    "latestControlResult",
    parseControlResult
  );
  if (!taskId || !launchId || !requestingDeviceId || !conversationId || !kind || !executionDevice || !title || !status2 || !progress || startedAt === void 0 || updatedAt === void 0 || updatedAt < startedAt || !finishedAt.valid || finishedAt.value !== void 0 && (finishedAt.value < startedAt || finishedAt.value > updatedAt) || !phase.valid || !plan.valid || !currentStep.valid || !currentAction.valid || !summary.valid || !frame2.valid || !cursor.valid || !failure.valid || !latestControlResult.valid) {
    return null;
  }
  return {
    version: 1,
    taskId,
    launchId,
    requestingDeviceId,
    conversationId,
    kind,
    executionDevice,
    title,
    status: status2,
    progress,
    startedAt,
    updatedAt,
    ...finishedAt.value !== void 0 ? { finishedAt: finishedAt.value } : {},
    ...phase.value ? { phase: phase.value } : {},
    ...plan.value ? { plan: plan.value } : {},
    ...currentStep.value !== void 0 ? { currentStep: currentStep.value } : {},
    ...currentAction.value ? { currentAction: currentAction.value } : {},
    ...summary.value ? { summary: summary.value } : {},
    ...frame2.value ? { frame: frame2.value } : {},
    ...cursor.value ? { cursor: cursor.value } : {},
    ...failure.value ? { failure: failure.value } : {},
    ...latestControlResult.value ? { latestControlResult: latestControlResult.value } : {}
  };
}
function acceptsSyncedTaskRunOrigin(entityId, fields, provenance) {
  const run = parseSyncedTaskRun(fields);
  return Boolean(
    run && entityId === run.taskId && provenance?.originDeviceId === run.executionDevice.id
  );
}
function syncedTaskVisualStepOwner(value) {
  const fields = record(value);
  if (!fields || fields.version !== 1) return null;
  const taskId = text(fields.taskId, MAX_ID_LENGTH);
  const executionDevice = parseExecutionDevice(fields.executionDevice);
  return taskId && executionDevice ? { taskId, executionDeviceId: executionDevice.id } : null;
}
function parseSyncedTaskVisualStep(value) {
  const fields = record(value);
  if (!fields || fields.version !== 1) return null;
  const visualStepId = text(fields.visualStepId, MAX_ENTITY_ID_LENGTH);
  const taskId = text(fields.taskId, MAX_ID_LENGTH);
  const conversationId = text(fields.conversationId, MAX_ID_LENGTH);
  const sequence = positiveInteger(fields.sequence);
  const executionDevice = parseExecutionDevice(fields.executionDevice);
  const frame2 = parseFrame(fields.frame);
  const phase = optional(
    fields,
    "phase",
    (item) => member(item, TASK_RUN_PHASES)
  );
  const actionLabel = optional(
    fields,
    "actionLabel",
    (item) => text(item, MAX_ACTION_LENGTH)
  );
  const cursor = optional(fields, "cursor", (item) => parseCursor(item, frame2));
  const result = optional(fields, "result", parseVisualStepResult);
  if (!visualStepId || !taskId || !conversationId || sequence === void 0 || !executionDevice || !frame2 || visualStepId !== taskVisualStepId(taskId, sequence) || frame2.sequence !== sequence || !phase.valid || !actionLabel.valid || !cursor.valid || !result.valid) {
    return null;
  }
  return {
    version: 1,
    visualStepId,
    taskId,
    conversationId,
    sequence,
    executionDevice,
    frame: frame2,
    ...phase.value ? { phase: phase.value } : {},
    ...actionLabel.value ? { actionLabel: actionLabel.value } : {},
    ...cursor.value ? { cursor: cursor.value } : {},
    ...result.value ? { result: result.value } : {}
  };
}
function acceptsSyncedTaskVisualStepOrigin(entityId, fields, provenance) {
  const step = parseSyncedTaskVisualStep(fields);
  return Boolean(
    step && entityId === step.visualStepId && provenance?.originDeviceId === step.executionDevice.id
  );
}
function taskExecutionOwner(entity, entityId, fields) {
  if (!fields) return void 0;
  if (entity === TASK_LAUNCH_ENTITY) {
    const launch = parseSyncedTaskLaunch(fields);
    return launch?.launchId === entityId ? launch.requestingDeviceId : void 0;
  }
  if (entity === TASK_RUN_ENTITY) {
    const run = parseSyncedTaskRun(fields);
    return run?.taskId === entityId ? run.executionDevice.id : void 0;
  }
  if (entity === TASK_VISUAL_STEP_ENTITY) {
    const step = parseSyncedTaskVisualStep(fields);
    return step?.visualStepId === entityId ? step.executionDevice.id : void 0;
  }
  return void 0;
}
function launchForRun(run, winner) {
  const op = winner(TASK_LAUNCH_ENTITY, run.launchId);
  if (!op || op.kind !== "put" || !op.fields) return null;
  const launch = parseSyncedTaskLaunch(op.fields);
  return launch && op.deviceId === launch.requestingDeviceId && op.provenance?.originDeviceId === launch.requestingDeviceId && launch.launchId === run.launchId && launch.requestingDeviceId === run.requestingDeviceId && launch.conversationId === run.conversationId && launch.kind === run.kind && launch.executionDeviceId === run.executionDevice.id ? launch : null;
}
function runForVisualStep(step, winner) {
  const op = winner(TASK_RUN_ENTITY, step.taskId);
  if (!op || op.kind !== "put" || !op.fields) return null;
  const run = parseSyncedTaskRun(op.fields);
  return run && run.taskId === step.taskId && run.conversationId === step.conversationId && run.executionDevice.id === step.executionDevice.id ? run : null;
}
function acceptsSyncedTaskStateOp(op, currentWinner, winner = () => void 0) {
  if (op.entity !== TASK_LAUNCH_ENTITY && op.entity !== TASK_RUN_ENTITY && op.entity !== TASK_VISUAL_STEP_ENTITY) {
    return true;
  }
  const provenanceOwner = op.provenance?.originDeviceId;
  if (!provenanceOwner || op.deviceId !== provenanceOwner) return false;
  if (op.kind === "put") {
    if (taskExecutionOwner(op.entity, op.entityId, op.fields) !== provenanceOwner) {
      return false;
    }
    if (op.entity === TASK_RUN_ENTITY) {
      const run = parseSyncedTaskRun(op.fields);
      return Boolean(run && launchForRun(run, winner));
    }
    if (op.entity === TASK_VISUAL_STEP_ENTITY) {
      const step = parseSyncedTaskVisualStep(op.fields);
      return Boolean(step && runForVisualStep(step, winner));
    }
    return true;
  }
  if (!currentWinner || currentWinner.kind !== "put") return false;
  const currentOwner = taskExecutionOwner(
    currentWinner.entity,
    currentWinner.entityId,
    currentWinner.fields
  );
  return currentOwner === provenanceOwner && currentWinner.provenance?.originDeviceId === provenanceOwner;
}
function parseSyncedTaskControl(value) {
  const fields = record(value);
  if (!fields || fields.version !== 1) return null;
  const controlId = text(fields.controlId, MAX_ID_LENGTH);
  const taskId = text(fields.taskId, MAX_ID_LENGTH);
  const conversationId = text(fields.conversationId, MAX_ID_LENGTH);
  const executionDeviceId = text(fields.executionDeviceId, MAX_ID_LENGTH);
  const requestingDeviceId = text(fields.requestingDeviceId, MAX_ID_LENGTH);
  const sequence = positiveInteger(fields.sequence);
  const kind = member(fields.kind, TASK_CONTROL_KINDS);
  const requestedAt = timestamp(fields.requestedAt);
  return controlId && taskId && conversationId && executionDeviceId && requestingDeviceId && sequence !== void 0 && kind && requestedAt !== void 0 ? {
    version: 1,
    controlId,
    taskId,
    conversationId,
    executionDeviceId,
    requestingDeviceId,
    sequence,
    kind,
    requestedAt
  } : null;
}

// src/control-center-data.ts
var SYNC_SHARING_SETTINGS_COPY = {
  settingsDescription: "Choose optional data to send or receive.",
  optionalSending: "Choose optional data to send to your paired devices.",
  optionalReceiving: "Refused optional data is never written to this device or passed to your other devices.",
  automaticFiles: "Ask before sending each item. Auto sends matching items."
};
var SYNC_WRITING_WORKSPACE_CATEGORY = {
  id: "writing",
  label: "Writing",
  description: "Learned words, dismissed flags, style guides and Scribe preferences",
  entityIds: [WRITING_LEARNED_ENTITY, WRITING_PREFERENCE_ENTITY, WRITING_STYLE_GUIDE_ENTITY],
  preference: "entities",
  activity: "hidden",
  send: "configurable",
  receive: "configurable"
};
var SYNC_RELEASE_WORKSPACE_CATEGORIES = [
  {
    id: "chats",
    label: "Chats",
    description: "Conversation titles, project assignments and messages",
    entityIds: ["conversation", "message"],
    preference: "entities",
    activity: "hidden",
    send: "always",
    receive: "always"
  },
  {
    id: "actions",
    label: "Actions",
    description: "Requests, decisions and verified results",
    entityIds: [
      "action_approval",
      TASK_RUN_ENTITY,
      TASK_VISUAL_STEP_ENTITY,
      TASK_CONTROL_ENTITY
    ],
    preference: "entities",
    activity: "hidden",
    send: "always",
    receive: "always"
  },
  {
    // Knowledge documents DO move bytes, so this is the one row that could sit in either column.
    // Hidden by decision, not by rule - recorded here so it does not read as an oversight.
    id: "projects",
    label: "Projects",
    description: "Project settings and knowledge documents",
    entityIds: ["project", "knowledge_document"],
    preference: "entities",
    activity: "hidden",
    send: "always",
    receive: "always"
  },
  {
    // Notes move bytes too; hidden for the same reason as knowledge documents.
    id: "notes",
    label: "Notes",
    description: "Notes and their attachments",
    entityIds: [NOTE_FILE_ENTITY],
    preference: "entities",
    activity: "hidden",
    send: "configurable",
    receive: "configurable"
  },
  SYNC_WRITING_WORKSPACE_CATEGORY,
  {
    id: "model-settings",
    label: "Model settings",
    description: "Inference and performance controls",
    entityIds: ["model_setting"],
    preference: "entities",
    activity: "hidden",
    send: "configurable",
    receive: "configurable"
  },
  {
    id: "clipboard",
    label: "Copied text",
    description: "Text copied after you turn this on",
    entityIds: [],
    preference: "clipboard",
    activity: "hidden",
    send: "configurable",
    receive: "configurable"
  },
  {
    // Passwords ride their own end-to-end encrypted channel (vault-sync.ts), never the op-log, and
    // move only while the vault is open on both ends. A password manager is opt-in: each host's
    // switch starts off.
    id: VAULT_SYNC_CATEGORY_ID,
    label: "Vault",
    description: "Passwords and secure items, while your vault is open on both devices",
    entityIds: [],
    preference: "vault",
    activity: "hidden",
    send: "configurable",
    receive: "configurable"
  }
];
var WORKSPACE_ENTITY_SEND_MODE = new Map(
  SYNC_RELEASE_WORKSPACE_CATEGORIES.flatMap(
    (category) => category.entityIds.map((entity) => [entity, category.send])
  )
);
function syncWorkspaceEntitySendMode(entity) {
  return WORKSPACE_ENTITY_SEND_MODE.get(entity);
}
function projectExplicitFileShare(input) {
  const targets = input.destinationId === AMBIENT_SHARE_ANY_DESTINATION ? [...input.destinations] : input.destinations.filter(({ id }) => id === input.destinationId);
  const connected = targets.filter((target) => target.connected).length;
  const offline = targets.length - connected;
  const selected = targets[0];
  const description = targets.length === 0 ? "Pair a device before sharing a file." : input.destinationId !== AMBIENT_SHARE_ANY_DESTINATION && selected ? selected.connected ? `Share once with ${selected.name}. It receives the file now.` : `Share once with ${selected.name}. It receives the file after reconnecting.` : explicitAllDevicesDescription(targets.length, connected, offline);
  return {
    destinationId: input.destinationId,
    targetIds: targets.map(({ id }) => id),
    description,
    action: {
      ...simpleAction(true, targets.length > 0, "unavailable"),
      label: "Share file"
    }
  };
}
var explicitAllDevicesDescription = (total, connected, offline) => {
  const scope = `Share once with all ${total} paired device${total === 1 ? "" : "s"}.`;
  if (connected === 0) {
    return `${scope} ${offline === 1 ? "It receives" : "They receive"} the file after reconnecting.`;
  }
  if (offline === 0) {
    return `${scope} ${connected === 1 ? "It receives" : "They receive"} the file now.`;
  }
  return `${scope} ${connected} receive now; ${offline} receive after reconnecting.`;
};
function projectSyncSharingApprovals(input) {
  const pendingIds = new Set(input.pendingIds ?? []);
  const items = input.approvals.map((approval) => {
    const id = `${approval.deviceId}:${approval.syncId}`;
    const pending = pendingIds.has(id);
    return {
      ...approval,
      id,
      title: `${approval.name} with ${approval.deviceName}`,
      description: "This file stays on this device until you approve it. Rejecting affects only this item.",
      kindLabel: sharedFileKindLabel(approval.kind),
      timestamp: portableTime(approval.createdAt ?? 0),
      actions: {
        approve: {
          ...pendingAction(!pending),
          label: "Share once"
        },
        reject: {
          ...pendingAction(!pending),
          label: "Not this one"
        }
      }
    };
  }).sort(
    (a, b) => b.timestamp - a.timestamp || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
  );
  return { pendingCount: items.length, items };
}
function projectSyncSharingApprovalResult(approval, accepted) {
  return accepted ? {
    title: "Sharing started",
    message: `${approval.name} is sharing with ${approval.deviceName} in the background.`
  } : {
    title: "File kept on this device",
    message: `${approval.name} was not shared with ${approval.deviceName}.`
  };
}
function projectSyncSharing(input) {
  const destinationOverride = input.destinationId !== AMBIENT_SHARE_ANY_DESTINATION;
  return {
    optionalEnabled: input.optionalEnabled,
    destinationId: input.destinationId,
    destinationOverride,
    offlineBehavior: input.policy.offlineBehavior,
    workspace: SYNC_RELEASE_WORKSPACE_CATEGORIES.filter(
      (category) => category.send === "configurable"
    ).map((category) => ({
      id: category.id,
      label: category.label,
      description: category.description,
      entityIds: category.entityIds,
      enabled: input.optionalEnabled && input.workspaceEnabled[category.id] === true
    })),
    ambient: SYNC_AMBIENT_SOURCE_DEFINITIONS.filter(
      (definition) => definition.send === "configurable"
    ).map((definition) => {
      const exactRule = input.policy.rules.find(
        ({ source, destinationId }) => source === definition.kind && destinationId === input.destinationId
      );
      const rule = resolveAmbientShareRule(
        input.policy,
        definition.kind,
        input.destinationId
      );
      const capability = input.sourceCapabilities[definition.kind];
      const configuredMode = rule?.mode ?? "off";
      const available = capability.available;
      const effectiveMode = input.optionalEnabled && available ? configuredMode : "off";
      return {
        kind: definition.kind,
        label: definition.label,
        description: definition.description,
        supportsDocumentFilter: definition.supportsDocumentFilter,
        configuredMode,
        effectiveMode,
        documentKinds: resolveAmbientDocumentKinds(rule?.documentKinds),
        hasDestinationOverride: destinationOverride && exactRule !== void 0,
        available,
        setupRequired: capability.setupRequired === true,
        issue: capability.issue,
        setupAction: capability.setupAction ? { ...capability.setupAction } : void 0,
        sourceActions: capability.sourceActions ? {
          configure: { ...capability.sourceActions.configure },
          rescan: { ...capability.sourceActions.rescan },
          remove: { ...capability.sourceActions.remove },
          ...capability.sourceActions.upgrade ? { upgrade: { ...capability.sourceActions.upgrade } } : {}
        } : void 0,
        active: effectiveMode !== "off",
        auto: effectiveMode === "auto"
      };
    })
  };
}
var SYNC_ACTIVITY_FILTERS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "in_progress", label: "In progress" },
  { id: "failed", label: "Failed" },
  { id: "completed", label: "Completed" }
];
var SYNC_ACTIVITY_TYPE_FILTERS = [
  { id: "all", label: "All types" },
  { id: "screenshot", label: "Screenshots" },
  { id: "download", label: "Downloads" },
  { id: "file", label: "Files" },
  { id: "model", label: "Models" }
];
var isTerminalActivityStatus = (status2) => status2 === "completed" || status2 === "failed" || status2 === "cancelled";
function matchesSyncQuery(query, ...fields) {
  const needle = query?.trim().toLowerCase();
  if (!needle) return true;
  return fields.some((field) => field?.toLowerCase().includes(needle));
}
function projectSyncActivity(input) {
  const files = activityFilePresentations(input.files ?? []);
  const correlatedItems = /* @__PURE__ */ new Map();
  for (const item of input.items) {
    const existing = correlatedItems.get(item.id);
    if (existing) existing.push(item);
    else correlatedItems.set(item.id, [item]);
  }
  const indexed = [...correlatedItems.values()].map((facts, index) => {
    const item = facts.slice(1).reduce(mergeActivityFacts, facts[0]);
    return {
      item: activityItem(
        item,
        input.peerNameByDeviceId?.[item.deviceId],
        facts,
        fileForActivity(files, item.id)
      ),
      index
    };
  });
  const liveFirst = (item) => item.phase === "pending" || item.phase === "in_progress" ? 0 : 1;
  indexed.sort(
    (a, b) => liveFirst(a.item) - liveFirst(b.item) || (b.item.updatedAt ?? Number.NEGATIVE_INFINITY) - (a.item.updatedAt ?? Number.NEGATIVE_INFINITY) || a.index - b.index
  );
  const matchesSearch = (item) => matchesSyncQuery(input.query, item.name, item.originDeviceName);
  const all = indexed.map(({ item }) => item).filter(matchesSearch);
  const originDeviceId = input.originDeviceId ?? null;
  const matchesOrigin = (item) => originDeviceId === null || item.originDeviceId === originDeviceId;
  const typeFilter = input.typeFilter ?? "all";
  const matchesType = (item) => typeFilter === "all" || item.contentKind === typeFilter;
  const originFiltered = all.filter(matchesOrigin);
  const typeNarrowed = originFiltered.filter(matchesType);
  const statusNarrowed = originFiltered.filter(
    (item) => input.filter === "all" || item.phase === input.filter
  );
  const count = (filter) => filter === "all" ? typeNarrowed.length : typeNarrowed.filter((item) => item.phase === filter).length;
  const filters = SYNC_ACTIVITY_FILTERS.map(({ id, label }) => ({
    id,
    label,
    count: count(id)
  }));
  const typeFilters = SYNC_ACTIVITY_TYPE_FILTERS.map(({ id, label }) => ({
    id,
    label,
    count: id === "all" ? statusNarrowed.length : statusNarrowed.filter((item) => item.contentKind === id).length
  }));
  const statusFiltered = input.filter === "all" ? all : all.filter((item) => item.phase === input.filter);
  return {
    filter: input.filter,
    typeFilter,
    originDeviceId,
    originDevices: projectOriginDeviceOptions(statusFiltered),
    view: input.view ?? DEFAULT_SYNC_FILE_VIEW_MODE,
    views: SYNC_FILE_VIEW_MODES,
    filters,
    typeFilters,
    counts: {
      all: typeNarrowed.length,
      pending: count("pending"),
      inProgress: count("in_progress"),
      failed: count("failed"),
      completed: count("completed")
    },
    items: statusFiltered.filter(matchesOrigin).filter(matchesType)
  };
}
var mergeActivityFacts = (primary, correlated) => ({
  ...primary,
  ...primary.bytesPerSecond === void 0 && correlated.bytesPerSecond !== void 0 ? { bytesPerSecond: correlated.bytesPerSecond } : {},
  ...primary.error === void 0 && correlated.error !== void 0 ? { error: correlated.error } : {},
  ...primary.updatedAt === void 0 && correlated.updatedAt !== void 0 ? { updatedAt: correlated.updatedAt } : primary.updatedAt !== void 0 && correlated.updatedAt !== void 0 && correlated.updatedAt > primary.updatedAt ? { updatedAt: correlated.updatedAt } : {},
  capabilities: {
    retry: primary.capabilities.retry || correlated.capabilities.retry,
    cancel: primary.capabilities.cancel || correlated.capabilities.cancel,
    dismiss: primary.capabilities.dismiss || correlated.capabilities.dismiss
  }
});
var modelActivityMessage = (direction, inFlight, failed) => {
  if (inFlight) {
    return direction === "send" ? "Sending a model. The other device verifies it before adding it to Models." : "Receiving a model. It is verified before it appears in Models.";
  }
  if (failed) return "This model transfer did not complete.";
  return direction === "send" ? "Model sent." : "Model added to Models.";
};
var fileActivityMessage = (inFlight, failed) => {
  if (inFlight) return "Preview available after the file completes.";
  if (failed) return "This transfer did not complete.";
  return "This activity no longer has a local file.";
};
var unrecordedActivityPresentation = (fact, phase) => {
  const inFlight = phase === "pending" || phase === "in_progress";
  const failed = phase === "failed" || phase === "cancelled";
  return {
    available: false,
    state: inFlight ? "pending" : failed ? "incomplete" : "unavailable",
    message: fact.mimeType === MODEL_TRANSFER_MIME ? modelActivityMessage(fact.direction, inFlight, failed) : fileActivityMessage(inFlight, failed),
    preview: projectSharedFilePreview({
      name: fact.name,
      mimeType: fact.mimeType ?? "",
      available: false
    }),
    open: simpleAction(false, false)
  };
};
var fileForActivity = (files, activityId) => {
  const exact = files.byActivityId.get(activityId);
  if (exact) return exact;
  const syncId = fileActivitySyncId(activityId);
  return syncId ? files.bySyncId.get(syncId) : void 0;
};
var activityItem = (fact, peerName, correlated, file) => {
  const phase = activityPhase(fact.status);
  const active = phase === "pending" || phase === "in_progress";
  const terminal = isTerminalActivityStatus(fact.status);
  const isModel = fact.mimeType === MODEL_TRANSFER_MIME;
  return {
    ...fact,
    // The engine's reason ("declined by receiver") becomes one line the user can act on, naming the
    // device and what was being sent. Both apps render this field unchanged.
    ...fact.error ? {
      error: (0, import_failures.explainFailure)(fact.error, {
        device: peerName,
        kind: isModel ? "models" : file?.kind ? sharedFileKindWords(file.kind) : void 0
      }).line
    } : {},
    originDeviceId: file?.originDeviceId ?? fact.originDeviceId,
    originDeviceName: file?.originDeviceName ?? fact.originDeviceName,
    peerName: peerName ?? fact.deviceId,
    contentKind: isModel ? "model" : file?.kind,
    phase,
    showProgress: phase !== "completed" && fact.totalBytes !== void 0,
    percentage: fact.totalBytes && fact.totalBytes > 0 ? Math.min(
      100,
      Math.round((fact.bytesTransferred ?? 0) / fact.totalBytes * 100)
    ) : phase === "completed" ? 100 : 0,
    file: file ?? unrecordedActivityPresentation(fact, phase),
    actions: {
      retry: activityAction(
        phase === "failed",
        phase === "failed" ? capabilitySources(correlated, "retry") : []
      ),
      cancel: activityAction(
        active,
        active ? capabilitySources(correlated, "cancel") : []
      ),
      dismiss: activityAction(
        terminal,
        terminal ? capabilitySources(correlated, "dismiss") : []
      )
    }
  };
};
var activityFilePresentations = (files) => {
  const result = /* @__PURE__ */ new Map();
  const bySyncId = /* @__PURE__ */ new Map();
  for (const fact of files) {
    const item = fileItem(fact);
    const timestamp4 = portableTime(fact.completedAt ?? fact.createdAt);
    const presentation = {
      syncId: item.syncId,
      kind: item.kind,
      originDeviceId: item.originDeviceId,
      originDeviceName: item.originDeviceName,
      available: item.available,
      state: item.available ? "available" : "unavailable",
      ...item.available ? {} : { message: "The local file is no longer available." },
      preview: item.preview,
      destination: item.destination,
      open: item.actions.open
    };
    const currentBySyncId = bySyncId.get(fact.syncId);
    if (!currentBySyncId || currentBySyncId.timestamp <= timestamp4) {
      bySyncId.set(fact.syncId, { timestamp: timestamp4, presentation });
    }
    if (!fact.peerDeviceId) continue;
    const id = sharedFileActivityId(fact.peerDeviceId, fact.syncId);
    const current = result.get(id);
    if (current && current.timestamp > timestamp4) continue;
    result.set(id, { timestamp: timestamp4, presentation });
  }
  return {
    byActivityId: new Map(
      [...result.entries()].map(([id, { presentation }]) => [id, presentation])
    ),
    bySyncId: new Map(
      [...bySyncId.entries()].map(([id, { presentation }]) => [
        id,
        presentation
      ])
    )
  };
};
var capabilitySources = (facts, capability) => [
  ...new Set(
    facts.filter((fact) => fact.capabilities[capability]).map(({ source }) => source)
  )
];
var activityAction = (visible, sources) => {
  const wired = visible && sources.length > 0;
  return {
    // An action with no owner is not a disabled promise. It is not an action on this row.
    ...simpleAction(wired, wired),
    sources
  };
};
var activityPhase = (status2) => {
  if (status2 === "queued") return "pending";
  if (status2 === "offering" || status2 === "transferring" || status2 === "verifying") {
    return "in_progress";
  }
  return status2;
};
var SYNC_FILE_FILTERS = [
  { id: "all", label: "All" },
  { id: "screenshot", label: "Screenshots" },
  { id: "download", label: "Downloads" },
  { id: "file", label: "Shared files" }
];
var SYNC_FILE_VIEW_MODES = [
  { id: "list", label: "Grid" },
  { id: "preview", label: "Preview" }
];
var SYNC_FILE_DIRECTION_FILTERS = [
  { id: "all", label: "All" },
  { id: "sent", label: "Sent" },
  { id: "received", label: "Received" }
];
var SYNC_FILES_LIBRARY_COPY = "Files you send and receive stay in Off Grid AI.";
var DEFAULT_SYNC_FILE_VIEW_MODE = "list";
function projectSyncFiles(input) {
  const grouped = /* @__PURE__ */ new Map();
  for (const file of input.files) {
    if (!sharedFileKindShowsInLibrary(file.kind)) continue;
    const existing = grouped.get(file.syncId);
    if (existing) existing.push(file);
    else grouped.set(file.syncId, [file]);
  }
  const all = [...grouped.values()].map(fileGroupItem).filter(
    (item) => matchesSyncQuery(input.query, item.name, item.originDeviceName)
  ).sort(
    (a, b) => b.timestamp - a.timestamp || a.name.localeCompare(b.name) || a.syncId.localeCompare(b.syncId)
  );
  const direction = input.direction ?? "all";
  const originDeviceId = input.originDeviceId ?? null;
  const matchesKind = (item) => input.filter === "all" || item.kind === input.filter;
  const matchesDirection = (item) => direction === "all" || direction === "sent" && item.direction === "send" || direction === "received" && item.direction === "receive";
  const matchesOrigin = (item) => originDeviceId === null || item.originDeviceId === originDeviceId;
  const originFiltered = all.filter(matchesDirection).filter(matchesOrigin);
  const filters = SYNC_FILE_FILTERS.map(({ id, label }) => ({
    id,
    label,
    count: id === "all" ? originFiltered.length : originFiltered.filter(({ kind }) => kind === id).length
  }));
  const kindFiltered = input.filter === "all" ? all : all.filter(({ kind }) => kind === input.filter);
  const directionFiltered = kindFiltered.filter(matchesDirection);
  const directionCounts = all.filter(matchesKind).filter(matchesOrigin);
  return {
    filter: input.filter,
    direction,
    directions: SYNC_FILE_DIRECTION_FILTERS.map(({ id, label }) => ({
      id,
      label,
      count: id === "all" ? directionCounts.length : directionCounts.filter(
        ({ direction: itemDirection }) => id === "sent" ? itemDirection === "send" : itemDirection === "receive"
      ).length
    })),
    originDeviceId,
    originDevices: projectOriginDeviceOptions(directionFiltered),
    view: input.view ?? DEFAULT_SYNC_FILE_VIEW_MODE,
    views: SYNC_FILE_VIEW_MODES,
    filters,
    items: directionFiltered.filter(matchesOrigin)
  };
}
var projectOriginDeviceOptions = (items) => {
  const devices = /* @__PURE__ */ new Map();
  for (const item of items) {
    if (!item.originDeviceId) continue;
    const current = devices.get(item.originDeviceId);
    devices.set(item.originDeviceId, {
      label: item.originDeviceName?.trim() || current?.label || item.originDeviceId,
      count: (current?.count ?? 0) + 1
    });
  }
  return [
    { id: null, label: "All devices", count: items.length },
    ...[...devices.entries()].map(([id, { label, count }]) => ({ id, label, count })).sort(
      (a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id)
    )
  ];
};
var fileGroupItem = (facts) => {
  const ordered = [...facts].sort(
    (a, b) => portableTime(b.completedAt ?? b.createdAt) - portableTime(a.completedAt ?? a.createdAt)
  );
  const item = fileItem(ordered[0]);
  const destinations = /* @__PURE__ */ new Map();
  for (const fact of ordered) {
    if (!fact.peerDeviceId || !fact.peerDeviceName) continue;
    const key = `${fact.direction}:${fact.peerDeviceId}`;
    if (!destinations.has(key)) {
      destinations.set(key, {
        deviceId: fact.peerDeviceId,
        deviceName: fact.peerDeviceName,
        direction: fact.direction
      });
    }
  }
  item.completedDestinations = [...destinations.values()].sort(
    (a, b) => a.deviceName.localeCompare(b.deviceName) || a.deviceId.localeCompare(b.deviceId) || a.direction.localeCompare(b.direction)
  );
  item.completedDestinationCount = item.completedDestinations.length;
  item.sentDestinationCount = item.completedDestinations.filter(
    ({ direction }) => direction === "send"
  ).length;
  item.directionSummary = fileDirectionSummary(item);
  return item;
};
var fileDirectionSummary = (item) => {
  if (item.direction === "receive") {
    return `Received from ${item.originDeviceName}`;
  }
  if (item.sentDestinationCount > 1) {
    return `Sent to ${item.sentDestinationCount} devices`;
  }
  return item.peerDeviceName ? `Sent to ${item.peerDeviceName}` : "Sent";
};
var fileItem = (fact) => {
  const destination = fact.kind === "generated_media" ? "gallery" : fact.kind === "message_attachment" ? "chat" : "native_file";
  const canDelete = (fact.kind === "screenshot" || fact.kind === "download" || fact.kind === "file") && fact.capabilities.delete;
  return {
    ...fact,
    kindLabel: sharedFileKindLabel(fact.kind),
    directionLabel: fact.direction === "send" ? "Sent" : "Received",
    directionSummary: fact.direction === "receive" ? `Received from ${fact.originDeviceName}` : fact.peerDeviceName ? `Sent to ${fact.peerDeviceName}` : "Sent",
    destination,
    preview: projectSharedFilePreview(fact),
    timestamp: portableTime(fact.completedAt ?? fact.createdAt),
    completedDestinations: [],
    completedDestinationCount: 0,
    sentDestinationCount: 0,
    actions: {
      open: availableAction(fact.capabilities.open, fact.available),
      reveal: availableAction(fact.capabilities.reveal, fact.available),
      saveAs: availableAction(fact.capabilities.saveAs, fact.available),
      share: availableAction(fact.capabilities.share, fact.available),
      delete: availableAction(canDelete, fact.available)
    }
  };
};
var sharedFileKindWords = (kind) => {
  if (kind === "screenshot") return "screenshots";
  if (kind === "download") return "downloads";
  if (kind === "file") return "shared files";
  if (kind === "generated_media") return "generated media";
  return "attachments";
};
var sharedFileKindLabel = (kind) => {
  if (kind === "screenshot") return "Screenshot";
  if (kind === "download") return "Download";
  if (kind === "file") return "Shared file";
  if (kind === "generated_media") return "Generated media";
  return "Attachment";
};
var availableAction = (visible, available) => simpleAction(
  visible,
  visible && available,
  available ? void 0 : "unavailable"
);
var simpleAction = (visible, enabled, disabledReason = "unsupported") => ({
  visible,
  enabled,
  ...visible && !enabled ? { disabledReason } : {}
});
var pendingAction = (enabled) => ({
  visible: true,
  enabled,
  ...enabled ? {} : { disabledReason: "action_pending" }
});
var portableTime = (value) => {
  const timestamp4 = typeof value === "number" ? value : Date.parse(value);
  return Number.isFinite(timestamp4) ? timestamp4 : 0;
};
var SYNC_FILE_KINDS = SHARED_FILE_KINDS;

// src/transfer/knowledge.ts
var KNOWLEDGE_DOCUMENT_ENTITY = "knowledge_document";
var KNOWLEDGE_DOCUMENT_MIME = "application/vnd.offgrid.knowledge-document";
var MAX_KNOWLEDGE_DOCUMENT_BYTES = 256 * 1024 * 1024;
function createKnowledgeDocumentTransferMetadata(document) {
  return {
    type: "offgrid-knowledge-document",
    version: 1,
    syncId: document.syncId,
    projectId: document.projectId,
    name: document.name,
    createdAt: document.createdAt,
    enabled: document.enabled
  };
}
function createKnowledgeDocumentStateFields(document) {
  return {
    project_id: document.projectId,
    name: document.name,
    created_at: document.createdAt,
    enabled: document.enabled ? 1 : 0
  };
}
function parseKnowledgeDocumentControl(syncId, fields) {
  if (!isUuid(syncId) || !isPortableProjectId(fields.project_id) || !isSafeFileName(fields.name) || !isPortableTimestamp(fields.created_at) || fields.enabled !== 0 && fields.enabled !== 1) {
    return null;
  }
  return {
    syncId,
    projectId: fields.project_id,
    name: fields.name,
    createdAt: fields.created_at,
    enabled: fields.enabled === 1
  };
}
function knowledgeDocumentIdentityMismatches(metadata, control) {
  return metadata.syncId === control.syncId ? [] : ["syncId"];
}
function knowledgeDocumentAssociationDrift(metadata, control) {
  const comparisons = [
    ["projectId", metadata.projectId === control.projectId],
    ["name", metadata.name === control.name],
    // Compared as instants, not strings: two hosts serialise a date differently and always have.
    [
      "createdAt",
      Date.parse(metadata.createdAt) === Date.parse(control.createdAt)
    ],
    ["enabled", metadata.enabled === control.enabled]
  ];
  return comparisons.filter(([, equal]) => !equal).map(([field]) => field);
}
function knowledgeDocumentControlMismatches(metadata, control) {
  return [
    ...knowledgeDocumentIdentityMismatches(metadata, control),
    ...knowledgeDocumentAssociationDrift(metadata, control)
  ];
}
function knowledgeDocumentMetadataMatchesControl(metadata, control) {
  return knowledgeDocumentIdentityMismatches(metadata, control).length === 0;
}
function parseKnowledgeDocumentTransferMetadata(request) {
  const metadata = asRecord2(request.payload.metadata);
  const checks = [
    ["mimeType", request.payload.mimeType === KNOWLEDGE_DOCUMENT_MIME],
    ["type", metadata?.type === "offgrid-knowledge-document"],
    ["version", metadata?.version === 1],
    ["syncId", isUuid(metadata?.syncId)],
    ["projectId", isPortableProjectId(metadata?.projectId)],
    ["name", isSafeFileName(metadata?.name) && metadata?.name === request.payload.fileName],
    ["createdAt", isPortableTimestamp(metadata?.createdAt)],
    ["enabled", typeof metadata?.enabled === "boolean"]
  ];
  const failed = checks.filter(([, ok]) => !ok).map(([field]) => field);
  if (failed.length > 0) {
    throw new Error(
      `invalid knowledge document transfer metadata (${failed.join(", ")})`
    );
  }
  return request.payload.metadata;
}

// src/receive-policy.ts
var DIRECT_RECEIVE_CATEGORIES = [
  {
    id: "files",
    label: "Shared files",
    description: "Files another device sends you directly",
    entityIds: [],
    recordKind: "file",
    activity: "transfer",
    receive: "always"
  },
  {
    id: "models",
    label: "Models",
    description: "Model files another device sends you directly",
    entityIds: [],
    activity: "transfer",
    receive: "always"
  }
];
var SYNC_RECEIVE_CATEGORIES = [
  ...SYNC_RELEASE_WORKSPACE_CATEGORIES.map((category) => ({
    id: category.id,
    label: category.label,
    description: category.description,
    entityIds: [...category.entityIds],
    activity: category.activity,
    receive: category.receive
  })),
  ...SYNC_AMBIENT_SOURCE_DEFINITIONS.map((source) => ({
    id: source.kind,
    label: source.label,
    description: source.description,
    entityIds: [],
    recordKind: source.kind,
    activity: source.activity,
    receive: source.receive
  })),
  ...DIRECT_RECEIVE_CATEGORIES
];
var RECEIVE_CATEGORY_IDS = new Set(
  SYNC_RECEIVE_CATEGORIES.filter(
    (category) => category.receive === "configurable"
  ).map((category) => category.id)
);
var SYNC_CONFIGURABLE_RECEIVE_CATEGORIES = SYNC_RECEIVE_CATEGORIES.filter(
  (category) => category.receive === "configurable"
);
var ENTITY_TO_CATEGORY = new Map(
  SYNC_RECEIVE_CATEGORIES.flatMap(
    (category) => category.entityIds.map((entity) => [entity, category.id])
  )
);
var KIND_TO_CATEGORY = new Map(
  SYNC_RECEIVE_CATEGORIES.filter((category) => category.recordKind).map(
    (category) => [category.recordKind, category.id]
  )
);
var CATEGORY_ACTIVITY = new Map(
  SYNC_RECEIVE_CATEGORIES.map(
    (category) => [category.id, category.activity]
  )
);
var CATEGORY_RECEIVE_MODE = new Map(
  SYNC_RECEIVE_CATEGORIES.map(
    (category) => [category.id, category.receive]
  )
);
function categoryShowsInActivity(categoryId) {
  return categoryId ? CATEGORY_ACTIVITY.get(categoryId) === "transfer" : false;
}
function sharedFileKindShowsInActivity(kind) {
  return categoryShowsInActivity(receiveCategoryForSharedFileKind(kind));
}
var DEFAULT_RECEIVE_POLICY = {
  optionalEnabled: true,
  disabledCategories: [],
  devices: {}
};
function receiveCategoryForEntity(entity) {
  return ENTITY_TO_CATEGORY.get(entity);
}
function receiveCategoryForSharedFileKind(kind) {
  return kind ? KIND_TO_CATEGORY.get(kind) : void 0;
}
function receiveCategoriesCoverEveryFileKind() {
  return SHARED_FILE_KINDS.filter((kind) => !KIND_TO_CATEGORY.has(kind));
}
function acceptsIncoming(policy, deviceId, categoryId) {
  if (!categoryId || CATEGORY_RECEIVE_MODE.get(categoryId) !== "configurable") {
    return true;
  }
  if (!policy.optionalEnabled) return false;
  const device = policy.devices[deviceId];
  if (device?.optionalEnabled === false) return false;
  if (device?.disabledCategories?.includes(categoryId)) return false;
  return !policy.disabledCategories.includes(categoryId);
}
function receiveCategoryForTransfer(mimeType, metadata) {
  if (isModelTransferMime(mimeType)) return "models";
  if (mimeType === KNOWLEDGE_DOCUMENT_MIME) return "projects";
  if (mimeType === NOTE_FILE_MIME) return "notes";
  if (mimeType === WRITING_STYLE_GUIDE_MIME) return SYNC_WRITING_WORKSPACE_CATEGORY.id;
  if (mimeType === SHARED_FILE_MIME) {
    const kind = metadata && typeof metadata === "object" ? metadata.kind : void 0;
    return receiveCategoryForSharedFileKind(
      typeof kind === "string" ? kind : void 0
    ) ?? "files";
  }
  return "files";
}
function projectSyncReceiving(policy, deviceId) {
  const optionalEnabled = deviceId ? policy.optionalEnabled && policy.devices[deviceId]?.optionalEnabled !== false : policy.optionalEnabled;
  const categories = SYNC_CONFIGURABLE_RECEIVE_CATEGORIES.map((category) => ({
    id: category.id,
    label: category.label,
    description: category.description,
    enabled: acceptsIncoming(policy, deviceId ?? "", category.id)
  }));
  const onCount = categories.filter((category) => category.enabled).length;
  return {
    optionalEnabled,
    ...deviceId ? { deviceId } : {},
    categories,
    summary: optionalEnabled && onCount > 0 && onCount < categories.length ? `${onCount} of ${categories.length} kinds` : ""
  };
}
function admitInboundOps(policy, deviceId, message2) {
  if (!message2 || typeof message2 !== "object" || message2.t !== "ops") {
    return { message: message2, refused: 0, total: 0 };
  }
  const ops = message2.ops;
  if (!Array.isArray(ops)) return { message: message2, refused: 0, total: 0 };
  const admitted = ops.filter((op) => {
    const entity = op?.entity;
    if (typeof entity !== "string") return true;
    return acceptsIncoming(policy, deviceId, receiveCategoryForEntity(entity));
  });
  return {
    message: admitted.length === ops.length ? message2 : admitted.length > 0 ? { ...message2, ops: admitted } : null,
    refused: ops.length - admitted.length,
    total: ops.length
  };
}
function withOptionalReceivingEnabled(policy, enabled) {
  return { ...normalizeReceivePolicy(policy), optionalEnabled: enabled };
}
function withReceiveCategory(policy, categoryId, on) {
  policy = normalizeReceivePolicy(policy);
  if (!RECEIVE_CATEGORY_IDS.has(categoryId)) return policy;
  const disabled = new Set(policy.disabledCategories);
  if (on) disabled.delete(categoryId);
  else disabled.add(categoryId);
  return { ...policy, disabledCategories: [...disabled] };
}
function withDeviceOptionalReceiving(policy, deviceId, enabled) {
  policy = normalizeReceivePolicy(policy);
  return {
    ...policy,
    devices: {
      ...policy.devices,
      [deviceId]: { ...policy.devices[deviceId], optionalEnabled: enabled }
    }
  };
}
function withDeviceReceiveCategory(policy, deviceId, categoryId, on) {
  policy = normalizeReceivePolicy(policy);
  if (!RECEIVE_CATEGORY_IDS.has(categoryId)) return policy;
  const rule = policy.devices[deviceId] ?? {};
  const disabled = new Set(rule.disabledCategories ?? []);
  if (on) disabled.delete(categoryId);
  else disabled.add(categoryId);
  return {
    ...policy,
    devices: {
      ...policy.devices,
      [deviceId]: { ...rule, disabledCategories: [...disabled] }
    }
  };
}
function forgetDeviceReceiveRule(policy, deviceId) {
  if (!(deviceId in policy.devices)) return policy;
  const devices = { ...policy.devices };
  delete devices[deviceId];
  return { ...policy, devices };
}
function normalizeCategoryIds(value) {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(
      value.filter(
        (id) => typeof id === "string" && RECEIVE_CATEGORY_IDS.has(id)
      )
    )
  ];
}
function normalizeReceivePolicy(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_RECEIVE_POLICY };
  }
  const candidate = raw;
  const devices = {};
  const rawDevices = candidate.devices;
  if (rawDevices && typeof rawDevices === "object" && !Array.isArray(rawDevices)) {
    for (const [deviceId, value] of Object.entries(
      rawDevices
    )) {
      if (deviceId.length === 0 || deviceId.length > 256 || !value || typeof value !== "object" || Array.isArray(value)) {
        continue;
      }
      const rule = value;
      const disabledCategories = normalizeCategoryIds(rule.disabledCategories);
      const normalized = {};
      if (typeof rule.optionalEnabled === "boolean") {
        normalized.optionalEnabled = rule.optionalEnabled;
      } else if (rule.enabled === false) {
        normalized.optionalEnabled = false;
      }
      if (disabledCategories.length > 0) {
        normalized.disabledCategories = disabledCategories;
      }
      if (normalized.optionalEnabled !== void 0 || normalized.disabledCategories) {
        devices[deviceId] = normalized;
      }
    }
  }
  return {
    optionalEnabled: typeof candidate.optionalEnabled === "boolean" ? candidate.optionalEnabled : candidate.enabled !== false,
    disabledCategories: normalizeCategoryIds(candidate.disabledCategories),
    devices
  };
}

// src/transfer/manager.ts
var FILE_TRANSFER_STATUSES = [
  "queued",
  "offering",
  "transferring",
  "verifying",
  "completed",
  "failed",
  "cancelled"
];
var FILE_TRANSFER_TERMINAL_STATUSES = [
  "completed",
  "failed",
  "cancelled"
];
function isFileTransferInFlight(progress) {
  if (!progress) return false;
  return !FILE_TRANSFER_TERMINAL_STATUSES.includes(progress.status);
}
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  void promise.catch(() => void 0);
  return { promise, resolve, reject };
}
function transferKey(deviceId, requestId) {
  return `${deviceId}\0${requestId}`;
}
function errorMessage2(error) {
  return error instanceof Error ? error.message : String(error);
}
function record2(value) {
  return typeof value === "object" && value !== null ? value : null;
}
function validId(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 128;
}
function validFileName(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 255 && value !== "." && value !== ".." && !value.includes("/") && !value.includes("\\") && !value.includes("\0");
}
function validChecksum(value) {
  return typeof value === "string" && /^[A-Za-z0-9+/]{22}==$/.test(value);
}
function validRequest(message2, maxFileSize) {
  if (message2.type !== "file_request") return false;
  const payload = record2(message2.payload);
  if (!payload) return false;
  return validId(message2.id) && validFileName(payload.fileName) && typeof payload.fileSize === "number" && Number.isSafeInteger(payload.fileSize) && payload.fileSize > 0 && payload.fileSize <= maxFileSize && typeof payload.mimeType === "string" && payload.mimeType.length <= 255 && validChecksum(payload.checksum) && validMetadata(payload.metadata);
}
function validMetadata(value) {
  if (value === void 0) return true;
  try {
    return JSON.stringify(value).length <= 16 * 1024;
  } catch {
    return false;
  }
}
function payloadRequestId(message2) {
  const requestId = record2(message2.payload)?.requestId;
  return validId(requestId) ? requestId : null;
}
function validAccept(message2) {
  const payload = record2(message2.payload);
  return message2.type === "file_accept" && !!payload && validId(payload.requestId) && (payload.resumeOffset === void 0 || typeof payload.resumeOffset === "number" && Number.isSafeInteger(payload.resumeOffset) && payload.resumeOffset >= 0);
}
function validReject(message2) {
  const payload = record2(message2.payload);
  return message2.type === "file_reject" && !!payload && validId(payload.requestId) && typeof payload.reason === "string" && payload.reason.length > 0 && payload.reason.length <= 1024 && (payload.cancelled === void 0 || typeof payload.cancelled === "boolean");
}
function validComplete(message2) {
  const payload = record2(message2.payload);
  return message2.type === "file_complete" && !!payload && validId(payload.requestId) && validChecksum(payload.checksum);
}
function validAck(message2) {
  const payload = record2(message2.payload);
  return message2.type === "file_ack" && !!payload && validId(payload.requestId) && typeof payload.success === "boolean" && (payload.bytesReceived === void 0 || typeof payload.bytesReceived === "number" && Number.isSafeInteger(payload.bytesReceived) && payload.bytesReceived >= 0) && (payload.complete === void 0 || typeof payload.complete === "boolean") && (payload.error === void 0 || typeof payload.error === "string" && payload.error.length <= 1024) && (payload.cancelled === void 0 || typeof payload.cancelled === "boolean");
}
var FileTransferManager = class {
  constructor(options) {
    this.options = options;
    this.chunkSize = options.chunkSize ?? CHUNK_SIZE;
    this.windowChunks = options.windowChunks ?? 8;
    this.maxFileSize = options.maxFileSize ?? 64 * 1024 * 1024 * 1024;
    this.maxConcurrentTransfers = options.maxConcurrentTransfers ?? 4;
    this.timeoutMs = options.timeoutMs ?? 12e4;
    if (!Number.isSafeInteger(this.chunkSize) || this.chunkSize <= 0 || !Number.isSafeInteger(this.windowChunks) || !Number.isSafeInteger(this.maxFileSize) || this.maxFileSize <= 0 || !Number.isSafeInteger(this.maxConcurrentTransfers) || this.maxConcurrentTransfers <= 0 || !Number.isSafeInteger(this.timeoutMs) || this.timeoutMs <= 0) {
      throw new Error("invalid file transfer manager options");
    }
    if (this.windowChunks < ACK_EVERY_CHUNKS) {
      throw new Error(
        `a send window of ${this.windowChunks} chunks is smaller than the acknowledgement interval`
      );
    }
  }
  chunkSize;
  windowChunks;
  maxFileSize;
  maxConcurrentTransfers;
  timeoutMs;
  outgoing = /* @__PURE__ */ new Map();
  incoming = /* @__PURE__ */ new Map();
  /** Every feature submits here; one owner prevents model, file and project lanes from overlapping. */
  outgoingQueue = new KeyedSerialQueue();
  outgoingJobs = /* @__PURE__ */ new Map();
  queueGeneration = 0;
  sendFile(deviceId, source, options = {}) {
    if (!Number.isSafeInteger(source.fileSize) || source.fileSize <= 0 || source.fileSize > this.maxFileSize) {
      return Promise.reject(new Error("invalid source size"));
    }
    if (!validFileName(source.fileName)) {
      return Promise.reject(new Error("invalid source file name"));
    }
    if (options.activityId !== void 0 && !validId(options.activityId)) {
      return Promise.reject(new Error("invalid transfer activity id"));
    }
    const requestId = options.activityId ?? generateMessageId();
    const key = transferKey(deviceId, requestId);
    const existing = this.outgoingJobs.get(key)?.task;
    if (existing) return existing;
    const job = {
      requestId,
      deviceId,
      source,
      kind: receiveCategoryForTransfer(source.mimeType, source.metadata),
      generation: this.queueGeneration,
      ...options.beforeTransfer ? { beforeTransfer: options.beforeTransfer } : {},
      failureReported: false
    };
    this.outgoingJobs.set(key, job);
    this.options.onProgress?.({
      requestId,
      deviceId,
      direction: "send",
      fileName: source.fileName,
      bytesTransferred: 0,
      totalBytes: source.fileSize,
      status: "queued",
      mimeType: source.mimeType,
      kind: job.kind
    });
    const task = this.outgoingQueue.run(deviceId, async () => {
      this.throwIfJobCancelled(job);
      await job.beforeTransfer?.();
      this.throwIfJobCancelled(job);
      return this.sendFileNow(job);
    }).catch((error) => {
      if (!this.outgoing.has(key) && !job.failureReported) {
        job.failureReported = true;
        this.options.onProgress?.({
          requestId,
          deviceId,
          direction: "send",
          fileName: source.fileName,
          bytesTransferred: 0,
          totalBytes: source.fileSize,
          status: "failed",
          mimeType: source.mimeType,
          kind: job.kind,
          error: errorMessage2(error)
        });
      }
      throw error;
    }).finally(() => {
      if (this.outgoingJobs.get(key) === job) this.outgoingJobs.delete(key);
    });
    job.task = task;
    return task;
  }
  throwIfJobCancelled(job) {
    if (job.generation !== this.queueGeneration) {
      throw new Error("transfer manager stopped");
    }
    if (job.cancellation) throw job.cancellation;
  }
  async sendFileNow(job) {
    const { deviceId, source, requestId } = job;
    if (this.transferCount(this.outgoing.values(), deviceId) >= this.maxConcurrentTransfers) {
      throw new Error("too many concurrent transfers for device");
    }
    const checksum = await source.checksum();
    const key = transferKey(deviceId, requestId);
    this.throwIfJobCancelled(job);
    if (!validChecksum(checksum)) throw new Error("invalid source checksum");
    const request = createFileRequestStreaming(
      source.fileName,
      source.fileSize,
      source.mimeType,
      checksum,
      source.metadata,
      requestId
    );
    if (this.outgoing.has(key))
      throw new Error("transfer activity is already running");
    const accepted = deferred();
    const completed = deferred();
    const state = {
      deviceId,
      request,
      source,
      accepted,
      completed,
      latestAck: 0,
      settled: false,
      transferStartedAt: Date.now(),
      transferStartedBytes: 0
    };
    this.outgoing.set(key, state);
    this.armOutgoingTimeout(key, state);
    this.emit(state, "send", 0, "offering");
    const delivered = this.options.send(deviceId, request);
    this.trace("transfer_offer_sent", {
      requestId: request.id,
      deviceId,
      fileName: source.fileName,
      fileSize: source.fileSize,
      mimeType: source.mimeType,
      delivered
    });
    if (!delivered) {
      this.failOutgoing(key, "device is not connected");
    }
    try {
      const resumeOffset = await accepted.promise;
      const chunkOffset = await this.pumpThroughBlob(state, resumeOffset);
      if (chunkOffset !== null) await this.pump(state, chunkOffset);
      return await completed.promise;
    } catch (error) {
      this.failOutgoing(key, errorMessage2(error));
      throw error;
    } finally {
      this.releaseBlob(request.id);
      this.cleanupOutgoing(key);
    }
  }
  handleMessage(deviceId, message2) {
    switch (message2.type) {
      case "file_request":
        void this.acceptIncoming(deviceId, message2);
        return;
      case "file_accept":
        if (validAccept(message2)) this.handleAccept(deviceId, message2);
        return;
      case "file_reject":
        if (validReject(message2)) this.handleReject(deviceId, message2);
        return;
      case "file_chunk":
        if (this.validChunk(message2)) {
          this.handleChunk(deviceId, message2);
        } else {
          this.failMalformedIncoming(deviceId, message2);
        }
        return;
      case "file_complete":
        if (validComplete(message2)) {
          this.handleComplete(deviceId, message2);
        } else {
          this.failMalformedIncoming(deviceId, message2);
        }
        return;
      case "file_ack":
        if (validAck(message2)) this.handleAck(deviceId, message2);
        return;
      default:
        return;
    }
  }
  cancel(deviceId, requestId, reason = "Transfer cancelled.") {
    if (!validId(requestId)) return;
    const key = transferKey(deviceId, requestId);
    const job = this.outgoingJobs.get(key);
    if (job && !this.outgoing.has(key)) {
      job.cancellation = new Error(reason);
      if (!job.failureReported) {
        job.failureReported = true;
        this.options.onProgress?.({
          requestId,
          deviceId,
          direction: "send",
          fileName: job.source.fileName,
          bytesTransferred: 0,
          totalBytes: job.source.fileSize,
          status: job.cancellation ? "cancelled" : "failed",
          mimeType: job.source.mimeType,
          kind: job.kind,
          error: reason
        });
      }
      return;
    }
    if (this.outgoing.has(key)) {
      this.options.send(deviceId, createFileReject(requestId, reason, true));
      this.failOutgoing(key, reason, "cancelled");
    }
    if (this.incoming.has(key)) {
      void this.failIncoming(key, reason, true, true, "cancelled");
    }
  }
  /**
   * Let go of a transfer's channel, whichever end of it this device is.
   *
   * Both halves matter and both were missing. An endpoint left served keeps a port open and a token
   * live for a transfer that is over; a stream left running keeps sending a payload nobody is waiting
   * for. Cancel has to reach the bytes, not just stop watching them.
   */
  releaseBlob(requestId) {
    const blob = this.options.blob;
    if (!blob) return;
    try {
      blob.release?.(requestId);
      blob.abort?.(requestId);
    } catch {
    }
  }
  async handleDisconnect(deviceId) {
    for (const [key, state] of this.outgoing) {
      if (state.deviceId === deviceId) {
        this.failOutgoing(key, "device disconnected during transfer");
      }
    }
    const failures = [];
    for (const [key, state] of this.incoming) {
      if (state.deviceId === deviceId) {
        failures.push(
          this.failIncoming(
            key,
            "device disconnected during transfer",
            true,
            false
          )
        );
      }
    }
    await Promise.all(failures);
  }
  async dispose() {
    this.queueGeneration += 1;
    for (const [key, job] of this.outgoingJobs) {
      if (!this.outgoing.has(key)) job.failureReported = true;
      job.cancellation = new Error("transfer manager stopped");
    }
    for (const key of [...this.outgoing.keys()]) {
      this.failOutgoing(key, "transfer manager stopped");
    }
    const aborts = [];
    for (const [key, state] of this.incoming) {
      if (state.timer) clearTimeout(state.timer);
      if (state.ackTimer) clearTimeout(state.ackTimer);
      state.settled = true;
      this.releaseBlob(state.request.id);
      aborts.push(
        state.sink.abort("transfer manager stopped", true).catch(() => void 0)
      );
      this.incoming.delete(key);
    }
    await Promise.all(aborts);
  }
  /**
   * Stream the payload through the endpoint the receiver offered, if there is one.
   *
   * Returning an offset means "continue there with chunks"; null means the native stream completed.
   * A channel that cannot be reached must never turn into a failed transfer, only a slower one. The
   * completion message is the same either way, so the receiver verifies and promotes exactly as it
   * always has.
   */
  async pumpThroughBlob(state, resumeOffset) {
    const stream = this.options.blob?.stream;
    const endpoint = state.blobEndpoint;
    const filePath = state.source.filePath;
    if (!stream || !endpoint || !filePath) return resumeOffset;
    try {
      const offset = endpoint.offset ?? 0;
      await Promise.race([
        stream.call(this.options.blob, {
          endpoint,
          deviceId: state.deviceId,
          requestId: state.request.id,
          filePath,
          fileSize: state.source.fileSize,
          offset,
          onProgress: (bytes) => {
            this.armOutgoingTimeout(
              transferKey(state.deviceId, state.request.id),
              state
            );
            this.emit(state, "send", Math.max(offset, bytes), "transferring");
          }
        }),
        state.completed.promise
      ]);
    } catch {
      this.throwIfOutgoingFailed(state);
      const accepted = deferred();
      state.accepted = accepted;
      state.blobEndpoint = void 0;
      const delivered = this.options.send(state.deviceId, state.request);
      this.trace("transfer_blob_fallback_requested", {
        requestId: state.request.id,
        deviceId: state.deviceId,
        delivered
      });
      if (!delivered) {
        throw new Error("device disconnected during transfer fallback");
      }
      return accepted.promise;
    }
    this.throwIfOutgoingFailed(state);
    this.emit(state, "send", state.source.fileSize, "verifying");
    if (!this.options.send(
      state.deviceId,
      createFileCompleteStreaming(
        state.request.id,
        state.request.payload.checksum
      )
    )) {
      throw new Error("device disconnected during transfer");
    }
    return null;
  }
  async pump(state, resumeOffset) {
    if (!Number.isSafeInteger(resumeOffset) || resumeOffset < 0 || resumeOffset > state.source.fileSize || resumeOffset !== state.source.fileSize && resumeOffset % this.chunkSize !== 0) {
      throw new Error("receiver returned an invalid resume offset");
    }
    let offset = resumeOffset;
    const totalChunks = Math.ceil(state.source.fileSize / this.chunkSize);
    state.latestAck = resumeOffset;
    while (offset < state.source.fileSize) {
      const windowEnd = Math.min(
        state.source.fileSize,
        offset + this.chunkSize * this.windowChunks
      );
      while (offset < windowEnd) {
        this.throwIfOutgoingFailed(state);
        const length = Math.min(this.chunkSize, state.source.fileSize - offset);
        const data = await state.source.read(offset, length);
        this.throwIfOutgoingFailed(state);
        if (data.length !== length)
          throw new Error("source returned an incomplete chunk");
        const sent = this.options.send(
          state.deviceId,
          createFileChunk(
            state.request.id,
            Math.floor(offset / this.chunkSize),
            totalChunks,
            data
          )
        );
        if (!sent) throw new Error("device disconnected during transfer");
        offset += data.length;
        this.emit(state, "send", offset, "transferring");
      }
      await this.waitForProgress(state, offset);
    }
    if (!this.options.send(
      state.deviceId,
      createFileCompleteStreaming(
        state.request.id,
        state.request.payload.checksum
      )
    )) {
      throw new Error("device disconnected before transfer completion");
    }
  }
  waitForProgress(state, target) {
    if (state.failure) return Promise.reject(state.failure);
    if (state.latestAck >= target) return Promise.resolve();
    const waiter = deferred();
    state.progressWaiter = { target, deferred: waiter };
    return waiter.promise;
  }
  async acceptIncoming(deviceId, message2) {
    const offered = record2(message2.payload);
    this.trace("transfer_offer_received", {
      requestId: message2.id,
      deviceId,
      fileName: String(offered?.fileName ?? ""),
      fileSize: Number(offered?.fileSize ?? 0),
      mimeType: String(offered?.mimeType ?? "")
    });
    if (!validRequest(message2, this.maxFileSize)) {
      this.traceRefusal(
        deviceId,
        message2.id,
        "malformed_offer",
        "invalid request"
      );
      if (validId(message2.id)) {
        this.options.send(
          deviceId,
          createFileReject(message2.id, "invalid request")
        );
      }
      return;
    }
    const key = transferKey(deviceId, message2.id);
    const existing = this.incoming.get(key);
    if (existing) {
      this.options.send(
        deviceId,
        createFileAccept(message2.id, existing.nextOffset)
      );
      this.trace("transfer_offer_accepted", {
        requestId: message2.id,
        deviceId,
        resumeOffset: existing.nextOffset,
        blob: false,
        resumed: true
      });
      return;
    }
    if (this.transferCount(this.incoming.values(), deviceId) >= this.maxConcurrentTransfers) {
      this.traceRefusal(
        deviceId,
        message2.id,
        "peer_limit",
        "too many concurrent transfers for device"
      );
      this.options.send(
        deviceId,
        createFileReject(
          message2.id,
          "too many concurrent transfers for device"
        )
      );
      this.emitRefusal(
        deviceId,
        message2,
        "too many concurrent transfers for device"
      );
      return;
    }
    if (this.options.admitIncoming) {
      let admitted;
      try {
        admitted = await this.options.admitIncoming(deviceId, message2);
      } catch {
        admitted = "reject";
      }
      if (admitted === "reject") {
        this.traceRefusal(
          deviceId,
          message2.id,
          "declined_by_policy",
          "declined by receiver"
        );
        this.options.send(
          deviceId,
          createFileReject(message2.id, "declined by receiver")
        );
        this.emitRefusal(deviceId, message2, "declined by receiver");
        return;
      }
    }
    let sink = null;
    try {
      sink = await this.options.createSink(deviceId, message2);
      if (!sink) {
        this.traceRefusal(deviceId, message2.id, "no_sink", "transfer refused");
        this.options.send(
          deviceId,
          createFileReject(message2.id, "transfer refused")
        );
        this.emitRefusal(deviceId, message2, "transfer refused");
        return;
      }
      const resumeOffset = await sink.prepare(message2);
      if (!Number.isSafeInteger(resumeOffset) || resumeOffset < 0 || resumeOffset > message2.payload.fileSize || resumeOffset !== message2.payload.fileSize && resumeOffset % this.chunkSize !== 0) {
        throw new Error("sink returned an invalid resume offset");
      }
      const state = {
        deviceId,
        request: message2,
        sink,
        nextOffset: resumeOffset,
        lastAckOffset: resumeOffset,
        totalChunks: Math.ceil(message2.payload.fileSize / this.chunkSize),
        queue: Promise.resolve(),
        settled: false,
        transferStartedAt: Date.now(),
        transferStartedBytes: resumeOffset
      };
      this.incoming.set(key, state);
      this.armIncomingTimeout(key, state);
      this.emit(state, "receive", resumeOffset, "transferring");
      const endpoint = await this.offerBlobEndpoint(state, resumeOffset);
      const delivered = this.options.send(
        deviceId,
        endpoint ? createFileAcceptHttp(message2.id, endpoint) : createFileAccept(message2.id, resumeOffset)
      );
      this.trace("transfer_offer_accepted", {
        requestId: message2.id,
        deviceId,
        resumeOffset,
        blob: endpoint !== void 0,
        delivered
      });
    } catch (error) {
      this.traceRefusal(
        deviceId,
        message2.id,
        "sink_error",
        errorMessage2(error)
      );
      await sink?.abort(errorMessage2(error), false).catch(() => void 0);
      this.options.send(
        deviceId,
        createFileReject(message2.id, errorMessage2(error))
      );
      this.emitRefusal(deviceId, message2, errorMessage2(error));
    }
  }
  /** A receive that never started, reported as what it is: failed, with the reason. */
  emitRefusal(deviceId, message2, reason) {
    this.options.onProgress?.({
      requestId: message2.id,
      deviceId,
      direction: "receive",
      fileName: message2.payload.fileName,
      bytesTransferred: 0,
      totalBytes: message2.payload.fileSize,
      status: "failed",
      mimeType: message2.payload.mimeType,
      kind: receiveCategoryForTransfer(
        message2.payload.mimeType,
        message2.payload.metadata
      ),
      error: reason
    });
  }
  /**
   * An endpoint for this transfer's bytes, when everything involved can use one.
   *
   * A transfer that already has bytes on disk resumes from them: the offset is cut back to the last
   * whole frame, because a frame is what gets sealed and verified, and everything past that boundary
   * is dropped. Before this, a four gigabyte model that died at ninety percent started again at zero.
   */
  async offerBlobEndpoint(state, resumeOffset) {
    const serve = this.options.blob?.serve;
    const destination = state.sink.blobDestination;
    if (!serve || !destination) return void 0;
    if (resumeOffset === state.request.payload.fileSize) return void 0;
    const offset = blobResumeOffset(resumeOffset);
    if (resumeOffset > 0 && offset === 0) return void 0;
    if (!shouldUseBlobChannel({
      fileSize: state.request.payload.fileSize,
      mimeType: state.request.payload.mimeType,
      encrypted: this.options.blob?.encrypted
    })) {
      return void 0;
    }
    try {
      const filePath = await destination.call(state.sink, state.request);
      if (!filePath) return void 0;
      const endpoint = await serve.call(this.options.blob, {
        requestId: state.request.id,
        deviceId: state.deviceId,
        filePath,
        fileSize: state.request.payload.fileSize,
        offset,
        mode: "upload",
        onProgress: (bytes) => {
          state.nextOffset = Math.min(
            state.request.payload.fileSize,
            Math.max(state.nextOffset, bytes)
          );
          state.lastAckOffset = state.nextOffset;
          this.armIncomingTimeout(
            transferKey(state.deviceId, state.request.id),
            state
          );
          this.emit(state, "receive", state.nextOffset, "transferring");
        }
      });
      return endpoint && offset > 0 ? { ...endpoint, offset } : endpoint;
    } catch {
      return void 0;
    }
  }
  handleAccept(deviceId, message2) {
    const requestId = payloadRequestId(message2);
    if (!requestId) return;
    const state = this.outgoing.get(transferKey(deviceId, requestId));
    if (!state || state.settled) return;
    this.armOutgoingTimeout(transferKey(deviceId, requestId), state);
    state.blobEndpoint = message2.payload.uploadUrl ? parseBlobEndpoint({
      url: message2.payload.uploadUrl,
      token: message2.payload.uploadToken,
      nonce: message2.payload.uploadNonce,
      offset: message2.payload.uploadOffset,
      mode: "upload"
    }) ?? void 0 : void 0;
    this.trace("transfer_offer_answered", {
      requestId,
      deviceId,
      answer: "accept",
      resumeOffset: message2.payload.resumeOffset ?? 0,
      blob: state.blobEndpoint !== void 0
    });
    state.accepted.resolve(message2.payload.resumeOffset ?? 0);
  }
  handleReject(deviceId, message2) {
    const requestId = payloadRequestId(message2);
    if (!requestId) return;
    const reason = typeof message2.payload.reason === "string" && message2.payload.reason ? message2.payload.reason : "transfer rejected";
    this.trace("transfer_offer_answered", {
      requestId,
      deviceId,
      answer: "reject",
      reason
    });
    const key = transferKey(deviceId, requestId);
    if (this.outgoing.has(key)) {
      this.failOutgoing(
        key,
        reason,
        message2.payload.cancelled ? "cancelled" : "failed"
      );
    } else if (this.incoming.has(key)) {
      void this.failIncoming(
        key,
        reason,
        true,
        false,
        message2.payload.cancelled ? "cancelled" : "failed"
      );
    }
  }
  handleChunk(deviceId, message2) {
    const requestId = payloadRequestId(message2);
    if (!requestId) return;
    const key = transferKey(deviceId, requestId);
    const state = this.incoming.get(key);
    if (!state || state.settled) return;
    state.queue = state.queue.then(async () => {
      if (state.settled) return;
      const expectedIndex = Math.floor(state.nextOffset / this.chunkSize);
      if (message2.payload.chunkIndex !== expectedIndex || message2.payload.totalChunks !== state.totalChunks) {
        throw new Error("received an out-of-order chunk");
      }
      const data = decodeBase64(message2.payload.data);
      const remaining = state.request.payload.fileSize - state.nextOffset;
      const expectedLength = Math.min(this.chunkSize, remaining);
      if (data.length !== expectedLength)
        throw new Error("received an invalid chunk size");
      await state.sink.write(state.nextOffset, data);
      state.nextOffset += data.length;
      this.armIncomingTimeout(key, state);
      this.emit(state, "receive", state.nextOffset, "transferring");
      if (state.nextOffset === state.request.payload.fileSize || state.nextOffset - state.lastAckOffset >= this.chunkSize * ACK_EVERY_CHUNKS) {
        state.lastAckOffset = state.nextOffset;
        this.sendIncomingProgressAck(key, state);
      }
    }).catch((error) => this.failIncoming(key, errorMessage2(error), false));
  }
  handleComplete(deviceId, message2) {
    const requestId = payloadRequestId(message2);
    if (!requestId) return;
    const key = transferKey(deviceId, requestId);
    const state = this.incoming.get(key);
    if (!state || state.settled) return;
    state.queue = state.queue.then(async () => {
      if (state.settled) return;
      if (state.nextOffset !== state.request.payload.fileSize || message2.payload.checksum !== state.request.payload.checksum) {
        throw new Error(
          "transfer completed with missing or mismatched bytes"
        );
      }
      this.emit(state, "receive", state.nextOffset, "verifying");
      if (!await state.sink.finalize(state.request)) {
        throw new Error("receiver could not verify or register the file");
      }
      state.settled = true;
      if (state.timer) clearTimeout(state.timer);
      if (state.ackTimer) clearTimeout(state.ackTimer);
      this.incoming.delete(key);
      this.releaseBlob(state.request.id);
      this.options.send(
        deviceId,
        createFileAck(requestId, true, {
          bytesReceived: state.nextOffset,
          complete: true
        })
      );
      this.emit(state, "receive", state.nextOffset, "completed");
    }).catch((error) => this.failIncoming(key, errorMessage2(error), false));
  }
  handleAck(deviceId, message2) {
    const requestId = payloadRequestId(message2);
    if (!requestId) return;
    const key = transferKey(deviceId, requestId);
    const state = this.outgoing.get(key);
    if (!state || state.settled) return;
    if (typeof message2.payload.success !== "boolean") return;
    if (!message2.payload.success) {
      const error = typeof message2.payload.error === "string" && message2.payload.error ? message2.payload.error : "receiver rejected the transferred bytes";
      this.failOutgoing(
        key,
        error,
        message2.payload.cancelled ? "cancelled" : "failed"
      );
      return;
    }
    this.armOutgoingTimeout(key, state);
    const bytesReceived = typeof message2.payload.bytesReceived === "number" && Number.isSafeInteger(message2.payload.bytesReceived) && message2.payload.bytesReceived >= 0 && message2.payload.bytesReceived <= state.source.fileSize ? message2.payload.bytesReceived : 0;
    if (bytesReceived > state.latestAck) state.latestAck = bytesReceived;
    const waiter = state.progressWaiter;
    if (waiter && state.latestAck >= waiter.target) {
      state.progressWaiter = void 0;
      waiter.deferred.resolve();
    }
    if (message2.payload.complete) {
      if (state.latestAck !== state.source.fileSize) {
        this.failOutgoing(key, "receiver acknowledged an incomplete transfer");
        return;
      }
      state.settled = true;
      if (state.timer) clearTimeout(state.timer);
      state.completed.resolve({ requestId, bytesTransferred: state.latestAck });
      this.emit(state, "send", state.latestAck, "completed");
    }
  }
  failOutgoing(key, reason, status2 = "failed") {
    const state = this.outgoing.get(key);
    if (!state || state.settled) return;
    state.settled = true;
    if (state.timer) clearTimeout(state.timer);
    const error = new Error(reason);
    state.failure = error;
    this.releaseBlob(state.request.id);
    state.accepted.reject(error);
    state.progressWaiter?.deferred.reject(error);
    state.completed.reject(error);
    this.emit(state, "send", state.latestAck, status2, reason);
  }
  async failIncoming(key, reason, preservePartial, notifyPeer = true, status2 = "failed") {
    const state = this.incoming.get(key);
    if (!state || state.settled) return;
    state.settled = true;
    if (state.timer) clearTimeout(state.timer);
    if (state.ackTimer) clearTimeout(state.ackTimer);
    this.incoming.delete(key);
    this.releaseBlob(state.request.id);
    const notify = () => {
      if (!notifyPeer) return;
      this.options.send(
        state.deviceId,
        createFileAck(state.request.id, false, {
          bytesReceived: state.nextOffset,
          complete: true,
          error: reason,
          ...status2 === "cancelled" ? { cancelled: true } : {}
        })
      );
    };
    if (status2 === "cancelled") {
      this.emit(state, "receive", state.nextOffset, status2, reason);
      notify();
    }
    await state.sink.abort(reason, preservePartial).catch(() => void 0);
    if (status2 !== "cancelled") {
      notify();
      this.emit(state, "receive", state.nextOffset, status2, reason);
    }
  }
  cleanupOutgoing(key) {
    const state = this.outgoing.get(key);
    if (!state) return;
    if (state.timer) clearTimeout(state.timer);
    this.outgoing.delete(key);
  }
  throwIfOutgoingFailed(state) {
    if (state.failure) throw state.failure;
  }
  armOutgoingTimeout(key, state) {
    if (state.timer) clearTimeout(state.timer);
    state.timer = setTimeout(
      () => this.failOutgoing(key, "transfer timed out"),
      this.timeoutMs
    );
  }
  armIncomingTimeout(key, state) {
    if (state.timer) clearTimeout(state.timer);
    state.timer = setTimeout(() => {
      void this.failIncoming(key, "transfer timed out", true);
    }, this.timeoutMs);
  }
  /**
   * Progress ACKs are cumulative and idempotent. Repeat the latest durable boundary while the
   * sender is waiting so a transient transport handoff or bridge write cannot strand a resumable
   * transfer until the full idle timeout.
   */
  sendIncomingProgressAck(key, state) {
    if (state.settled || this.incoming.get(key) !== state) return;
    this.options.send(
      state.deviceId,
      createFileAck(state.request.id, true, {
        bytesReceived: state.lastAckOffset,
        complete: false
      })
    );
    if (state.ackTimer) clearTimeout(state.ackTimer);
    const retryMs = Math.max(
      100,
      Math.min(1e3, Math.floor(this.timeoutMs / 4))
    );
    state.ackTimer = setTimeout(
      () => this.sendIncomingProgressAck(key, state),
      retryMs
    );
    state.ackTimer.unref?.();
  }
  validChunk(message2) {
    const payload = record2(message2.payload);
    if (message2.type !== "file_chunk" || !payload || !validId(payload.requestId) || typeof payload.chunkIndex !== "number" || !Number.isSafeInteger(payload.chunkIndex) || payload.chunkIndex < 0 || typeof payload.totalChunks !== "number" || !Number.isSafeInteger(payload.totalChunks) || payload.totalChunks <= 0 || typeof payload.data !== "string") {
      return false;
    }
    const maxEncodedLength = Math.ceil(this.chunkSize / 3) * 4;
    return payload.data.length > 0 && payload.data.length <= maxEncodedLength && /^[A-Za-z0-9+/]+={0,2}$/.test(payload.data);
  }
  failMalformedIncoming(deviceId, message2) {
    const requestId = payloadRequestId(message2);
    if (!requestId) return;
    void this.failIncoming(
      transferKey(deviceId, requestId),
      `received an invalid ${message2.type} message`,
      false
    );
  }
  transferCount(transfers, deviceId) {
    let count = 0;
    for (const state of transfers) {
      if (state.deviceId === deviceId && !state.settled) count += 1;
    }
    return count;
  }
  trace(event, fields) {
    this.options.trace?.(event, fields);
  }
  /**
   * One event for every way a receiver says no, with WHICH way in `stage`.
   *
   * Each refusal reaches the sender as a sentence and nothing else, so the sender cannot tell a
   * policy decline from a malformed offer from a sink that would not open. The stage is the part
   * that is worth reading.
   */
  traceRefusal(deviceId, requestId, stage, reason) {
    this.trace("transfer_offer_refused", {
      requestId: typeof requestId === "string" ? requestId : void 0,
      deviceId,
      stage,
      reason
    });
  }
  emit(state, direction, bytesTransferred, status2, error) {
    const progress = {
      requestId: state.request.id,
      deviceId: state.deviceId,
      direction,
      fileName: state.request.payload.fileName,
      bytesTransferred,
      totalBytes: state.request.payload.fileSize,
      status: status2,
      // Known on both sides from the offer, so a receiver can describe what is arriving before it lands.
      mimeType: state.request.payload.mimeType,
      kind: receiveCategoryForTransfer(
        state.request.payload.mimeType,
        state.request.payload.metadata
      )
    };
    const elapsedMs = Date.now() - state.transferStartedAt;
    const moved = bytesTransferred - state.transferStartedBytes;
    if (elapsedMs > 500 && moved > 0) {
      progress.bytesPerSecond = Math.round(moved * 1e3 / elapsedMs);
    }
    if (error) progress.error = error;
    if (FILE_TRANSFER_TERMINAL_STATUSES.includes(status2)) {
      this.trace("transfer_settled", {
        requestId: progress.requestId,
        deviceId: progress.deviceId,
        direction,
        status: status2,
        bytes: bytesTransferred,
        totalBytes: progress.totalBytes,
        mimeType: progress.mimeType,
        reason: error
      });
    }
    this.options.onProgress?.(progress);
  }
};

// src/transfer/sink-registry.ts
var TransferSinkRegistry = class {
  factories = /* @__PURE__ */ new Map();
  /**
   * The latest registrant owns the type. Registering again is a HANDOVER, not an error.
   *
   * Throwing on a second registration assumed a registry only ever fills up, which a host that can
   * rebuild a service under a live registry does not obey - a development reload replaces the
   * service module while this one keeps its map, so the rebuilt service throws on its own type and
   * dies mid-start. Losing the throw costs a diagnostic nobody had; keeping it cost the entire
   * receive path, because the sink is registered before the message listener is attached, so the
   * device stopped answering file offers altogether while still cheerfully sending its own.
   *
   * The disposer still only removes ITS factory, so a displaced owner tearing down later cannot
   * unregister the one that replaced it.
   */
  register(mimeType, factory) {
    if (typeof mimeType !== "string" || mimeType.length === 0) {
      throw new Error("transfer sink MIME type is required");
    }
    if (typeof factory !== "function") {
      throw new Error("transfer sink factory is required");
    }
    this.factories.set(mimeType, factory);
    return () => {
      if (this.factories.get(mimeType) === factory) {
        this.factories.delete(mimeType);
      }
    };
  }
  async createSink(deviceId, request) {
    const factory = this.factories.get(request.payload.mimeType);
    return factory ? factory(deviceId, request) : null;
  }
};

// src/transfer/index.ts
var CHUNK_SIZE = 256 * 1024;
var ACK_EVERY_CHUNKS = 4;
var MAX_TEXT_LENGTH = 1024 * 1024;
function createTextTransfer(content, device, direction) {
  return {
    id: generateMessageId(),
    type: "text",
    timestamp: Date.now(),
    direction,
    deviceId: device.id,
    deviceName: device.name,
    content
  };
}
function createFileTransfer(fileName, fileSize, mimeType, device, direction, durationMs) {
  const transfer = {
    id: generateMessageId(),
    type: "file",
    timestamp: Date.now(),
    direction,
    deviceId: device.id,
    deviceName: device.name,
    fileName,
    fileSize,
    mimeType
  };
  if (durationMs != null && durationMs > 0) {
    transfer.durationMs = durationMs;
    transfer.speedBytesPerSec = Math.round(fileSize / durationMs * 1e3);
  }
  return transfer;
}
function createTextMessage(content) {
  return {
    type: "text",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      content
    }
  };
}
function createEncryptedTextMessage(content, secretKey) {
  const { encrypted, nonce } = encrypt(content, secretKey);
  return {
    message: createTextMessage(encrypted),
    nonce
  };
}
function decryptTextMessage(message2, nonce, secretKey) {
  const decrypted = decrypt(message2.payload.content, nonce, secretKey);
  if (!decrypted) return null;
  return new TextDecoder().decode(decrypted);
}
function createFileRequest(fileName, fileSize, mimeType, fileData) {
  return {
    type: "file_request",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      fileName,
      fileSize,
      mimeType,
      checksum: calculateChecksum(fileData)
    }
  };
}
function createFileRequestStreaming(fileName, fileSize, mimeType, checksum, metadata, activityId) {
  const message2 = {
    type: "file_request",
    id: activityId ?? generateMessageId(),
    timestamp: Date.now(),
    payload: {
      fileName,
      fileSize,
      mimeType,
      checksum
    }
  };
  if (metadata !== void 0) message2.payload.metadata = metadata;
  return message2;
}
function createFileCompleteStreaming(requestId, checksum) {
  return {
    type: "file_complete",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      requestId,
      checksum
    }
  };
}
function createFileRequestHttp(fileName, fileSize, mimeType, checksum, httpUrl) {
  return {
    type: "file_request",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      fileName,
      fileSize,
      mimeType,
      checksum,
      httpUrl
    }
  };
}
function createFileAccept(requestId, resumeOffset) {
  const message2 = {
    type: "file_accept",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      requestId
    }
  };
  if (resumeOffset != null) message2.payload.resumeOffset = resumeOffset;
  return message2;
}
function createFileAcceptHttp(requestId, endpoint) {
  return {
    type: "file_accept",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      requestId,
      uploadUrl: endpoint.url,
      ...endpoint.token ? { uploadToken: endpoint.token } : {},
      ...endpoint.nonce ? { uploadNonce: endpoint.nonce } : {},
      ...endpoint.offset ? { uploadOffset: endpoint.offset } : {}
    }
  };
}
function createFileAck(requestId, success, details) {
  const message2 = {
    type: "file_ack",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      requestId,
      success
    }
  };
  if (details?.bytesReceived != null)
    message2.payload.bytesReceived = details.bytesReceived;
  if (details?.complete != null) message2.payload.complete = details.complete;
  if (details?.error != null) message2.payload.error = details.error;
  if (details?.cancelled != null) message2.payload.cancelled = details.cancelled;
  return message2;
}
function createFileReject(requestId, reason, cancelled = false) {
  return {
    type: "file_reject",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      requestId,
      reason,
      ...cancelled ? { cancelled: true } : {}
    }
  };
}
function createFileChunk(requestId, chunkIndex, totalChunks, data) {
  return {
    type: "file_chunk",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      requestId,
      chunkIndex,
      totalChunks,
      data: encodeBase64(data)
    }
  };
}
function createFileChunkFromBase64(requestId, chunkIndex, totalChunks, base64Data) {
  return {
    type: "file_chunk",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      requestId,
      chunkIndex,
      totalChunks,
      data: base64Data
    }
  };
}
function createFileComplete(requestId, fileData) {
  return {
    type: "file_complete",
    id: generateMessageId(),
    timestamp: Date.now(),
    payload: {
      requestId,
      checksum: calculateChecksum(fileData)
    }
  };
}
function* chunkFile(data, chunkSize = CHUNK_SIZE) {
  const totalChunks = Math.ceil(data.length / chunkSize);
  for (let i = 0; i < totalChunks; i++) {
    const start = i * chunkSize;
    const end = Math.min(start + chunkSize, data.length);
    yield {
      chunk: data.slice(start, end),
      index: i,
      total: totalChunks
    };
  }
}
function reassembleChunks(chunks, totalChunks) {
  if (chunks.size !== totalChunks) {
    return null;
  }
  let totalSize = 0;
  for (let i = 0; i < totalChunks; i++) {
    const chunk = chunks.get(i);
    if (!chunk) return null;
    totalSize += chunk.length;
  }
  const result = new Uint8Array(totalSize);
  let offset = 0;
  for (let i = 0; i < totalChunks; i++) {
    const chunk = chunks.get(i);
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
function calculateProgress(transferId, bytesTransferred, totalBytes, currentFile, startTime) {
  const clampedBytes = Math.min(bytesTransferred, totalBytes);
  const result = {
    transferId,
    bytesTransferred: clampedBytes,
    totalBytes,
    percentage: totalBytes > 0 ? Math.min(100, Math.round(clampedBytes / totalBytes * 100)) : 0,
    currentFile
  };
  if (startTime && startTime > 0) {
    const elapsedMs = Date.now() - startTime;
    result.elapsedMs = elapsedMs;
    if (elapsedMs > 500 && clampedBytes > 0) {
      result.speedBytesPerSec = Math.round(clampedBytes / elapsedMs * 1e3);
      if (result.speedBytesPerSec > 0 && clampedBytes < totalBytes) {
        const remainingBytes = totalBytes - clampedBytes;
        result.etaSeconds = Math.round(
          remainingBytes / result.speedBytesPerSec
        );
      }
    }
  }
  return result;
}
function verifyFileIntegrity(data, expectedChecksum) {
  return verifyChecksum(data, expectedChecksum);
}
function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
function formatTransferSpeed(bytesPerSec) {
  if (bytesPerSec < 1024) return `${bytesPerSec} B/s`;
  if (bytesPerSec < 1024 * 1024)
    return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
  if (bytesPerSec < 1024 * 1024 * 1024)
    return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
  return `${(bytesPerSec / (1024 * 1024 * 1024)).toFixed(1)} GB/s`;
}
function formatDuration(ms) {
  if (ms < 1e3) return `${ms}ms`;
  const seconds = ms / 1e3;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds.toFixed(0)}s`;
}
function formatEta(seconds) {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (minutes < 60) return `${minutes}m ${remainingSeconds}s`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}
function formatProgressInfo(progress) {
  const parts = [];
  if (progress.speedBytesPerSec != null && progress.speedBytesPerSec > 0) {
    parts.push(formatTransferSpeed(progress.speedBytesPerSec));
  }
  if (progress.elapsedMs != null && progress.elapsedMs >= 1e3) {
    parts.push(formatDuration(progress.elapsedMs) + " elapsed");
  }
  if (progress.etaSeconds != null && progress.etaSeconds > 0) {
    parts.push("~" + formatEta(progress.etaSeconds) + " left");
  }
  return parts.join(" \xB7 ");
}
function getMimeType(fileName) {
  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  const mimeTypes = {
    txt: "text/plain",
    html: "text/html",
    css: "text/css",
    js: "application/javascript",
    json: "application/json",
    xml: "application/xml",
    pdf: "application/pdf",
    zip: "application/zip",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    svg: "image/svg+xml",
    webp: "image/webp",
    mp3: "audio/mpeg",
    wav: "audio/wav",
    mp4: "video/mp4",
    webm: "video/webm",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ppt: "application/vnd.ms-powerpoint",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  };
  return mimeTypes[ext] || "application/octet-stream";
}

// src/protocol/index.ts
var PROTOCOL_VERSION = "1.0.0";
var HEADER_LENGTH = 5;
var MAX_MESSAGE_SIZE = 10 * 1024 * 1024;
var MESSAGE_TYPE_CODES = {
  ping: 1,
  pong: 2,
  pair_request: 16,
  pair_challenge: 17,
  pair_response: 18,
  pair_confirm: 19,
  pair_reject: 20,
  hello: 21,
  membership_revoke: 22,
  membership_ack: 23,
  pair_entitlement: 24,
  text: 32,
  file_request: 48,
  file_accept: 49,
  file_reject: 50,
  file_chunk: 51,
  file_complete: 52,
  file_ack: 53,
  app: 64,
  error: 255
};
function createHello(deviceInfo, membership) {
  return {
    type: "hello",
    id: Math.random().toString(36).substring(2, 10),
    timestamp: Date.now(),
    payload: { deviceInfo, ...membership }
  };
}
function createAppMessage(channel, data) {
  return {
    type: "app",
    id: Math.random().toString(36).substring(2, 10),
    timestamp: Date.now(),
    payload: { channel, data }
  };
}
var MESSAGE_CODE_TYPES = Object.fromEntries(
  Object.entries(MESSAGE_TYPE_CODES).map(([k, v]) => [v, k])
);
function serializeMessage(message2) {
  const jsonPayload = JSON.stringify(message2);
  const payloadBytes = new TextEncoder().encode(jsonPayload);
  const typeCode = MESSAGE_TYPE_CODES[message2.type] || 255;
  const buffer = new Uint8Array(HEADER_LENGTH + payloadBytes.length);
  const view = new DataView(buffer.buffer);
  view.setUint32(0, payloadBytes.length, false);
  buffer[4] = typeCode;
  buffer.set(payloadBytes, HEADER_LENGTH);
  return buffer;
}
function deserializeMessage(buffer) {
  if (buffer.length < HEADER_LENGTH) {
    return null;
  }
  const view = new DataView(buffer.buffer, buffer.byteOffset);
  const payloadLength = view.getUint32(0, false);
  if (buffer.length < HEADER_LENGTH + payloadLength) {
    return null;
  }
  const payloadBytes = buffer.slice(
    HEADER_LENGTH,
    HEADER_LENGTH + payloadLength
  );
  const jsonPayload = new TextDecoder().decode(payloadBytes);
  try {
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}
function getMessageLength(header) {
  if (header.length < 4) {
    return null;
  }
  const view = new DataView(header.buffer, header.byteOffset);
  const length = view.getUint32(0, false);
  if (length > MAX_MESSAGE_SIZE) {
    return null;
  }
  return HEADER_LENGTH + length;
}
function encryptMessage(message2, secretKey) {
  const serialized = serializeMessage(message2);
  const { encrypted, nonce } = encrypt(serialized, secretKey);
  return {
    encrypted: decodeBase64(encrypted),
    nonce
  };
}
function decryptMessage(encrypted, nonce, secretKey) {
  const decrypted = decrypt(encodeBase64(encrypted), nonce, secretKey);
  if (!decrypted) return null;
  return deserializeMessage(decrypted);
}
function createEncryptedFrame(encrypted, nonce) {
  const nonceBytes = decodeBase64(nonce);
  const frame2 = new Uint8Array(1 + nonceBytes.length + encrypted.length);
  frame2[0] = nonceBytes.length;
  frame2.set(nonceBytes, 1);
  frame2.set(encrypted, 1 + nonceBytes.length);
  return frame2;
}
function parseEncryptedFrame(frame2) {
  if (frame2.length < 2) return null;
  const nonceLength = frame2[0];
  if (frame2.length < 1 + nonceLength) return null;
  const nonceBytes = frame2.slice(1, 1 + nonceLength);
  const encrypted = frame2.slice(1 + nonceLength);
  return {
    encrypted,
    nonce: encodeBase64(nonceBytes)
  };
}
var MessageBuffer = class {
  buffer = new Uint8Array(0);
  /**
   * Add data to the buffer
   */
  append(data) {
    const newBuffer = new Uint8Array(this.buffer.length + data.length);
    newBuffer.set(this.buffer);
    newBuffer.set(data, this.buffer.length);
    this.buffer = newBuffer;
  }
  /**
   * Try to extract a complete message from the buffer
   */
  extractMessage() {
    const length = getMessageLength(this.buffer);
    if (length === null || this.buffer.length < length) {
      return null;
    }
    const messageBytes = this.buffer.slice(0, length);
    this.buffer = this.buffer.slice(length);
    return deserializeMessage(messageBytes);
  }
  /**
   * Extract all complete messages from the buffer
   */
  extractAllMessages() {
    const messages = [];
    let message2;
    while ((message2 = this.extractMessage()) !== null) {
      messages.push(message2);
    }
    return messages;
  }
  /**
   * Get current buffer size
   */
  get size() {
    return this.buffer.length;
  }
  /**
   * Clear the buffer
   */
  clear() {
    this.buffer = new Uint8Array(0);
  }
};
function createPingMessage() {
  return {
    type: "ping",
    id: Math.random().toString(36).substring(2, 10),
    timestamp: Date.now()
  };
}
function createPongMessage(pingId) {
  return {
    type: "pong",
    id: pingId,
    timestamp: Date.now()
  };
}
function createErrorMessage(code, errorMessage4, originalMessageId) {
  return {
    type: "error",
    id: Math.random().toString(36).substring(2, 10),
    timestamp: Date.now(),
    payload: {
      code,
      message: errorMessage4,
      originalMessageId
    }
  };
}

// src/protocol/validation.ts
var MESSAGE_TYPES = /* @__PURE__ */ new Set([
  "ping",
  "pong",
  "pair_request",
  "pair_challenge",
  "pair_response",
  "pair_confirm",
  "pair_complete",
  "pair_ack",
  "pair_reject",
  "pair_entitlement",
  "hello",
  "whois",
  "whois_reply",
  "membership_revoke",
  "membership_ack",
  "text",
  "file_request",
  "file_accept",
  "file_reject",
  "file_chunk",
  "file_complete",
  "file_ack",
  "app",
  "error"
]);
var DEVICE_PLATFORMS = /* @__PURE__ */ new Set([
  "macos",
  "windows",
  "linux",
  "android",
  "ios"
]);
function record3(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
}
function boundedText(value, maximum, allowEmpty = false) {
  return typeof value === "string" && value.length <= maximum && (allowEmpty || value.length > 0);
}
function safeTimestamp2(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function base64(value, maximum = 512) {
  return boundedText(value, maximum) && value.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(value);
}
function validDeviceCapabilities(value) {
  if (value === void 0) return true;
  const capabilities = record3(value);
  return Boolean(
    capabilities && Object.keys(capabilities).every((key) => key === "modelTransfer") && (capabilities.modelTransfer === void 0 || typeof capabilities.modelTransfer === "boolean")
  );
}
function isDeviceInfo(value) {
  const device = record3(value);
  return !!device && boundedText(device.id, 256) && boundedText(device.name, 256) && typeof device.platform === "string" && DEVICE_PLATFORMS.has(device.platform) && boundedText(device.version, 128, true) && boundedText(device.host, 1024, true) && typeof device.port === "number" && Number.isInteger(device.port) && device.port >= 0 && device.port <= 65535 && validDeviceCapabilities(device.capabilities);
}
function validPairingMessage(message2, type) {
  const payload = record3(message2.payload);
  if (!payload) return false;
  if (type === "pair_confirm" || type === "pair_complete" || type === "pair_ack") {
    return isDeviceInfo(payload.deviceInfo);
  }
  if (type === "pair_request") {
    return payload.version === 3 && isDeviceInfo(payload.deviceInfo) && boundedText(payload.membershipId, 128) && base64(payload.publicKey, 128) && base64(payload.nonce, 128) && (payload.auth === void 0 || payload.auth === "mesh");
  }
  if (type === "hello") {
    const validPurpose = payload.purpose === void 0 || payload.purpose === "active" || payload.purpose === "revocation";
    return isDeviceInfo(payload.deviceInfo) && validPurpose && (payload.membershipId === void 0 || boundedText(payload.membershipId, 128)) && (payload.purpose !== "revocation" || boundedText(payload.membershipId, 128));
  }
  if (type === "pair_challenge") {
    return payload.version === 3 && base64(payload.publicKey, 128) && base64(payload.nonce, 128) && base64(payload.proof, 128) && safeTimestamp2(payload.timestamp);
  }
  if (type === "pair_response") {
    return payload.version === 3 && base64(payload.proof, 128) && isDeviceInfo(payload.deviceInfo);
  }
  return type === "pair_reject" && boundedText(payload.reason, 1024) && (payload.deviceInfo === void 0 || isDeviceInfo(payload.deviceInfo));
}
function validMembershipMessage(message2, type) {
  const payload = record3(message2.payload);
  if (!payload || !boundedText(payload.membershipId, 128) || !boundedText(payload.revocationId, 128)) {
    return false;
  }
  if (type === "membership_revoke") return safeTimestamp2(payload.requestedAt);
  return type === "membership_ack" && (payload.outcome === "applied" || payload.outcome === "duplicate" || payload.outcome === "stale");
}
function validPairingEntitlementMessage(message2) {
  const payload = record3(message2.payload);
  if (!payload || typeof payload.kind !== "string") return false;
  if (payload.kind === "claim") {
    const claim = record3(payload.claim);
    return !!claim && (claim.status === "unlicensed" || claim.status === "licensed" && boundedText(claim.entitlementId, 256));
  }
  if (payload.kind === "credential") {
    if (!boundedText(payload.entitlementId, 256)) return false;
    try {
      return new TextEncoder().encode(JSON.stringify(payload.credential)).length <= 64 * 1024;
    } catch {
      return false;
    }
  }
  if (payload.kind === "ready" || payload.kind === "commit" || payload.kind === "ack") {
    return boundedText(payload.entitlementId, 256);
  }
  return payload.kind === "reject" && (payload.code === "license_conflict" || payload.code === "neither_licensed" || payload.code === "registration_failed");
}
function validAppMessage(message2) {
  const payload = record3(message2.payload);
  return !!payload && boundedText(payload.channel, 128);
}
function validErrorMessage(message2) {
  const payload = record3(message2.payload);
  return !!payload && boundedText(payload.code, 128) && boundedText(payload.message, 4096) && (payload.originalMessageId === void 0 || boundedText(payload.originalMessageId, 128));
}
function isProtocolMessage(value) {
  const message2 = record3(value);
  if (!message2 || typeof message2.type !== "string" || !MESSAGE_TYPES.has(message2.type) || !boundedText(message2.id, 128) || !safeTimestamp2(message2.timestamp)) {
    return false;
  }
  const type = message2.type;
  if (type === "whois") return true;
  if (type === "whois_reply") {
    return boundedText(record3(message2.payload)?.id, 128);
  }
  if (type === "pair_request" || type === "pair_challenge" || type === "pair_response" || type === "pair_confirm" || type === "pair_complete" || type === "pair_ack" || type === "pair_reject" || type === "hello") {
    return validPairingMessage(message2, type);
  }
  if (type === "membership_revoke" || type === "membership_ack") {
    return validMembershipMessage(message2, type);
  }
  if (type === "pair_entitlement") {
    return validPairingEntitlementMessage(message2);
  }
  if (type === "app") return validAppMessage(message2);
  if (type === "text") {
    const payload = record3(message2.payload);
    return !!payload && boundedText(payload.content, 1024 * 1024, true);
  }
  if (type === "error") return validErrorMessage(message2);
  if (type === "ping" || type === "pong") return true;
  return record3(message2.payload) !== null;
}

// src/wire.ts
var FRAME_HEADER_LENGTH = 4;
var MAX_FRAME_SIZE = 16 * 1024 * 1024;
var FRAME_KIND_PLAINTEXT = 0;
var FRAME_KIND_ENCRYPTED = 1;
var FRAME_KIND_PAIRING_ENTITLEMENT = 2;
function frame(body) {
  const out = new Uint8Array(FRAME_HEADER_LENGTH + body.length);
  new DataView(out.buffer).setUint32(0, body.length, false);
  out.set(body, FRAME_HEADER_LENGTH);
  return out;
}
function encodePlaintextFrame(message2) {
  const json = new TextEncoder().encode(JSON.stringify(message2));
  const body = new Uint8Array(1 + json.length);
  body[0] = FRAME_KIND_PLAINTEXT;
  body.set(json, 1);
  return frame(body);
}
function encodeEncryptedFrame(message2, secretKey) {
  return encodeSecretFrame(message2, secretKey, FRAME_KIND_ENCRYPTED);
}
function encodePairingEntitlementFrame(message2, secretKey) {
  return encodeSecretFrame(message2, secretKey, FRAME_KIND_PAIRING_ENTITLEMENT);
}
function encodeSecretFrame(message2, secretKey, kind) {
  const { encrypted, nonce } = encryptMessage(message2, secretKey);
  const nonceBytes = decodeBase64(nonce);
  const body = new Uint8Array(1 + 1 + nonceBytes.length + encrypted.length);
  body[0] = kind;
  body[1] = nonceBytes.length;
  body.set(nonceBytes, 2);
  body.set(encrypted, 2 + nonceBytes.length);
  return frame(body);
}
function decodeFrameBody(body, secretKey, pairingEntitlementKey) {
  if (body.length < 1) return null;
  const kind = body[0];
  const payload = body.subarray(1);
  if (kind === FRAME_KIND_PLAINTEXT) {
    try {
      const message2 = JSON.parse(new TextDecoder().decode(payload));
      return isProtocolMessage(message2) ? { kind: "plaintext", message: message2 } : null;
    } catch {
      return null;
    }
  }
  if (kind === FRAME_KIND_ENCRYPTED || kind === FRAME_KIND_PAIRING_ENTITLEMENT) {
    const frameSecret = kind === FRAME_KIND_PAIRING_ENTITLEMENT ? pairingEntitlementKey : secretKey;
    if (!frameSecret || payload.length < 1) return null;
    const nonceLen = payload[0];
    if (payload.length < 1 + nonceLen) return null;
    const nonce = encodeBase64(payload.subarray(1, 1 + nonceLen));
    const encrypted = payload.subarray(1 + nonceLen);
    const message2 = decryptMessage(encrypted, nonce, frameSecret);
    if (!isProtocolMessage(message2)) return null;
    return kind === FRAME_KIND_PAIRING_ENTITLEMENT ? { kind: "pairing_entitlement", message: message2 } : { kind: "encrypted", message: message2 };
  }
  return null;
}
var FrameBuffer = class {
  buffer = new Uint8Array(0);
  append(data) {
    const next = new Uint8Array(this.buffer.length + data.length);
    next.set(this.buffer);
    next.set(data, this.buffer.length);
    this.buffer = next;
  }
  /** Pull the next complete frame body, or null if none is fully buffered. */
  nextBody() {
    if (this.buffer.length < FRAME_HEADER_LENGTH) return null;
    const len = new DataView(
      this.buffer.buffer,
      this.buffer.byteOffset
    ).getUint32(0, false);
    if (len > MAX_FRAME_SIZE) {
      this.buffer = new Uint8Array(0);
      return null;
    }
    if (this.buffer.length < FRAME_HEADER_LENGTH + len) return null;
    const body = this.buffer.slice(
      FRAME_HEADER_LENGTH,
      FRAME_HEADER_LENGTH + len
    );
    this.buffer = this.buffer.slice(FRAME_HEADER_LENGTH + len);
    return body;
  }
  /** Decode all complete frames currently buffered. */
  drain(secretKey, pairingEntitlementKey) {
    const out = [];
    let body;
    while ((body = this.nextBody()) !== null) {
      const kind = body[0];
      if (kind === FRAME_KIND_ENCRYPTED && !secretKey || kind === FRAME_KIND_PAIRING_ENTITLEMENT && !pairingEntitlementKey) {
        this.prependBody(body);
        break;
      }
      const decoded = decodeFrameBody(body, secretKey, pairingEntitlementKey);
      if (decoded) out.push(decoded);
    }
    return out;
  }
  prependBody(body) {
    const restored = frame(body);
    const next = new Uint8Array(restored.length + this.buffer.length);
    next.set(restored);
    next.set(this.buffer, restored.length);
    this.buffer = next;
  }
};

// src/multi-transport.ts
var supportsAppleProximity = (remote) => remote.platform === "ios" || remote.platform === "macos";
var errorFrom2 = (cause) => cause instanceof Error ? cause : new Error(String(cause));
var RouteSupersededError = class extends Error {
};
var RoutedSyncConnection = class {
  constructor(connection, routeId) {
    this.connection = connection;
    this.routeId = routeId;
    this.id = connection.id;
    this.remoteHost = connection.remoteHost;
  }
  id;
  remoteHost;
  send(data) {
    this.connection.send(data);
  }
  onData(callback) {
    this.connection.onData(callback);
  }
  onClose(callback) {
    this.connection.onClose(callback);
  }
  close() {
    this.connection.close();
  }
};
var routedConnection = (connection, routeId) => connection.routeId === routeId ? connection : new RoutedSyncConnection(connection, routeId);
var MultiTransportBridge = class {
  constructor(options) {
    this.options = options;
    if (options.routes.length === 0)
      throw new Error("at least one transport route is required");
    const ids = new Set(options.routes.map(({ id }) => id));
    if (ids.size !== options.routes.length || [...ids].some((id) => id.length === 0)) {
      throw new Error("transport route ids must be non-empty and unique");
    }
    for (const route of options.routes) {
      const timeoutMs = route.connectTimeoutMs ?? 5e3;
      if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
        throw new Error(
          `invalid connect timeout for transport route ${route.id}`
        );
      }
    }
    const fallbackDelayMs = options.fallbackDelayMs ?? 300;
    if (!Number.isSafeInteger(fallbackDelayMs) || fallbackDelayMs < 0) {
      throw new Error(
        "transport fallback delay must be a non-negative integer"
      );
    }
  }
  activeRouteIds = /* @__PURE__ */ new Set();
  listener = { state: "idle" };
  routeHealth = /* @__PURE__ */ new Map();
  get boundPort() {
    const port = this.options.routes[0]?.bridge?.boundPort;
    return typeof port === "number" ? port : void 0;
  }
  async listen(port, onConnection) {
    this.activeRouteIds.clear();
    this.listener = { state: "starting", updatedAt: Date.now() };
    for (const route of this.options.routes) {
      this.routeHealth.set(route.id, {
        id: route.id,
        state: "starting",
        updatedAt: Date.now()
      });
      try {
        await route.bridge.listen(port, (connection) => {
          onConnection(routedConnection(connection, route.id));
        });
        this.activeRouteIds.add(route.id);
        this.routeHealth.set(route.id, {
          id: route.id,
          state: "ready",
          updatedAt: Date.now()
        });
      } catch (cause) {
        const error = errorFrom2(cause);
        this.routeHealth.set(route.id, {
          id: route.id,
          state: "failed",
          error: error.message,
          updatedAt: Date.now()
        });
        this.options.onRouteError?.(route.id, error);
        if (route.required) {
          await this.stop();
          throw error;
        }
      }
    }
    if (this.activeRouteIds.size === 0) {
      this.listener = {
        state: "failed",
        error: "no transport route could start",
        updatedAt: Date.now()
      };
      throw new Error("no transport route could start");
    }
    this.listener = { state: "ready", updatedAt: Date.now() };
  }
  async connect(host, port, remote) {
    const routes = this.options.routes.filter(
      (route) => this.activeRouteIds.has(route.id) && (remote ? route.canConnect(remote) : route === this.options.routes[0])
    );
    if (routes.length === 0)
      throw new Error("no transport route can reach this device");
    let winner;
    const fallbackDelayMs = this.options.fallbackDelayMs ?? 300;
    const attempts = routes.map(async (route, index) => {
      try {
        if (index > 0 && fallbackDelayMs > 0) {
          await new Promise((resolve) => {
            const timer = setTimeout(resolve, fallbackDelayMs * index);
            timer.unref?.();
          });
        }
        if (winner) throw new RouteSupersededError();
        const connection = routedConnection(
          await this.connectWithTimeout(route, host, port, remote),
          route.id
        );
        if (winner) {
          connection.close();
          throw new RouteSupersededError();
        }
        winner = connection;
        this.routeHealth.set(route.id, {
          id: route.id,
          state: "ready",
          updatedAt: Date.now()
        });
        return connection;
      } catch (cause) {
        if (cause instanceof RouteSupersededError) {
          throw cause;
        }
        const error = errorFrom2(cause);
        const current = this.routeHealth.get(route.id);
        this.routeHealth.set(route.id, {
          id: route.id,
          state: current?.state ?? "failed",
          error: error.message,
          updatedAt: Date.now()
        });
        this.options.onRouteError?.(route.id, error);
        throw new Error(`${route.id}: ${error.message}`);
      }
    });
    try {
      return await Promise.any(attempts);
    } catch (cause) {
      const detail = cause instanceof AggregateError ? cause.errors.map((error) => errorFrom2(error).message).join("; ") : errorFrom2(cause).message;
      throw new Error(`no transport route could connect (${detail})`);
    }
  }
  async stop() {
    this.activeRouteIds.clear();
    await Promise.allSettled(
      this.options.routes.map(({ bridge }) => bridge.stop())
    );
    this.listener = { state: "stopped", updatedAt: Date.now() };
    for (const route of this.options.routes) {
      this.routeHealth.set(route.id, {
        id: route.id,
        state: "stopped",
        updatedAt: Date.now()
      });
    }
  }
  getTransportHealthSnapshot() {
    const routes = this.options.routes.map(({ id, bridge }) => {
      const child = bridge.getTransportHealthSnapshot?.();
      const childRoute = child?.routes.find((route) => route.id === id) ?? child?.routes[0];
      return childRoute ? { ...childRoute, id } : {
        ...this.routeHealth.get(id) ?? {
          id,
          state: "idle"
        }
      };
    });
    const ready = routes.some(({ state }) => state === "ready");
    return {
      listener: this.listener.state === "ready" && !ready ? {
        state: "failed",
        error: "no transport listener is active",
        updatedAt: Date.now()
      } : { ...this.listener },
      routes
    };
  }
  connectWithTimeout(route, host, port, remote) {
    const timeoutMs = route.connectTimeoutMs ?? 5e3;
    let expired = false;
    let timer;
    const connection = route.bridge.connect(host, port, remote).then((opened) => {
      if (expired) {
        opened.close();
        throw new Error(`connection timed out after ${timeoutMs} ms`);
      }
      return opened;
    });
    const timeout = new Promise((_resolve, reject) => {
      timer = setTimeout(() => {
        expired = true;
        reject(new Error(`connection timed out after ${timeoutMs} ms`));
      }, timeoutMs);
      timer.unref?.();
    });
    return Promise.race([connection, timeout]).finally(() => {
      if (timer) clearTimeout(timer);
    });
  }
};

// src/engine.ts
function pairingPersistenceFailure(cause) {
  if (cause instanceof PairingAttemptError) {
    return { code: cause.code };
  }
  return {
    code: "persistence_failed",
    detail: cause instanceof Error ? cause.message : String(cause)
  };
}
var PAIRING_TYPES = /* @__PURE__ */ new Set([
  "pair_request",
  "pair_challenge",
  "pair_response",
  "pair_confirm",
  "pair_complete",
  "pair_ack",
  "pair_reject"
]);
var TERMINAL_PAIRING_TYPES = /* @__PURE__ */ new Set([
  "pair_confirm",
  "pair_complete",
  "pair_ack"
]);
var DEFAULT_HEARTBEAT_INTERVAL_MS = 1e4;
var DEFAULT_HEARTBEAT_TIMEOUT_MS = 3e4;
function terminalPairingStage(stage) {
  return stage === "paired" || stage === "failed" || stage === "cancelled" || stage === "timed_out";
}
function entitlementPairingFailure(cause) {
  if (cause instanceof PersonalMeshEntitlementError) {
    return { code: cause.code, detail: cause.message };
  }
  if (cause instanceof AggregateError && cause.errors.some(
    (error) => error instanceof PersonalMeshEntitlementError && error.code === "rollback_incomplete"
  )) {
    return {
      code: "rollback_incomplete",
      detail: cause.errors.map((error) => error instanceof Error ? error.message : String(error)).join("; ")
    };
  }
  return {
    code: "registration_failed",
    detail: cause instanceof Error ? cause.message : String(cause)
  };
}
var PeerSession = class {
  constructor(conn, engine, opts, initiateWith, resumeWith, pairingAttemptId) {
    this.conn = conn;
    this.engine = engine;
    this.opts = opts;
    this.ready = new Promise((resolve, reject) => {
      this.readyResolve = resolve;
      this.readyReject = reject;
    });
    this.ready.catch(() => {
    });
    this.pairingAttemptId = pairingAttemptId;
    this.membershipId = pairingAttemptId ?? resumeWith?.membershipId;
    this.expectedRemoteDevice = initiateWith?.remote ?? resumeWith?.remote;
    this.expectedResumePurpose = resumeWith ? resumeWith.purpose ?? "active" : void 0;
    this.expectedResumeMembershipId = resumeWith?.membershipId;
    this.pairing = createPairingState(opts.localDevice, pairingAttemptId);
    if (initiateWith) {
      this.dialedDevice = initiateWith.remote;
      this.authenticator = initiateWith.authenticator;
      this.remoteDevice = initiateWith.remote;
      this.pairing = {
        ...this.pairing,
        remoteDevice: initiateWith.remote,
        authenticator: initiateWith.authenticator
      };
    } else if (resumeWith) {
      this.remoteDevice = resumeWith.remote;
      this.resumeSecret = resumeWith.sharedSecret;
      this.access = resumeWith.purpose === "revocation" ? "revocation" : "active";
    }
    conn.onData((data) => this.onData(data));
    conn.onClose(() => this.close(false));
    if (initiateWith) {
      this.sendPlain(createPairRequest(this.pairing));
      this.engine._pairingWaiting(pairingAttemptId, this, initiateWith.remote);
    } else if (resumeWith) {
      this.sendPlain(
        createHello(
          { ...opts.describeLocalDevice?.() ?? opts.localDevice, id: opts.localDevice.id },
          resumeWith.membershipId ? {
            purpose: resumeWith.purpose ?? "active",
            membershipId: resumeWith.membershipId
          } : void 0
        )
      );
      this.helloSent = true;
    }
  }
  buffer = new FrameBuffer();
  pairing;
  sharedSecret;
  authenticator;
  resumeSecret;
  helloSent = false;
  queue = Promise.resolve();
  heartbeatTimer;
  lastAuthenticatedAt = Date.now();
  closed = false;
  pairingAttemptId;
  trustPersisted = false;
  trustCommitted = false;
  pairingTransactionOwned = false;
  pairingTrustBegin;
  pairingTrustCommit;
  pairingTrustRollback;
  entitlement;
  entitlementSecret;
  entitlementTrustStarted = false;
  ignorePairingFailure = false;
  access = "active";
  membershipId;
  dialedDevice;
  /** The identity selected by discovery/storage for an outbound session. Plaintext hello cannot change it. */
  expectedRemoteDevice;
  expectedResumePurpose;
  expectedResumeMembershipId;
  awaitingResumeAuthentication = false;
  resumeChallengeId;
  resumedDevice;
  readyResolve;
  readyReject;
  ready;
  remoteDevice;
  get pairedSecret() {
    return this.sharedSecret;
  }
  get isClosed() {
    return this.closed;
  }
  /** Send an application message to this peer (must be paired). */
  sendMessage(message2) {
    if (this.access !== "active" || !this.sharedSecret || !isProtocolMessage(message2) || message2.type === "pair_entitlement" || !this.remoteDevice || this.engine._applicationTrafficBlocked(
      this.remoteDevice.id,
      this.membershipId
    )) {
      return false;
    }
    this.conn.send(encodeEncryptedFrame(message2, this.sharedSecret));
    return true;
  }
  sendMembership(message2) {
    if (!this.sharedSecret || !isProtocolMessage(message2)) return false;
    this.conn.send(encodeEncryptedFrame(message2, this.sharedSecret));
    return true;
  }
  hasMembership(deviceId, membershipId) {
    return this.remoteDevice?.id === deviceId && this.membershipId === membershipId;
  }
  sendPlain(message2) {
    this.conn.send(encodePlaintextFrame(message2));
  }
  sendPairingProtocol(message2) {
    if (!TERMINAL_PAIRING_TYPES.has(message2.type)) {
      this.sendPlain(message2);
      return;
    }
    if (!this.sharedSecret) {
      throw new Error("terminal pairing message requires an authenticated key");
    }
    this.conn.send(encodeEncryptedFrame(message2, this.sharedSecret));
  }
  async rejectPairing(reason) {
    await this.rollbackPairingTransaction();
    this.sendPlain(createPairReject(reason));
    setTimeout(() => {
      this.detachPairingAttempt();
      this.close();
    }, 0);
  }
  onData(data) {
    this.buffer.append(data);
    this.drainAvailableFrames();
  }
  drainAvailableFrames() {
    const frames = this.buffer.drain(this.sharedSecret, this.entitlementSecret);
    for (const f of frames) {
      if (f.kind === "plaintext" && f.message.type === "pair_reject") {
        void this.route(f);
        continue;
      }
      this.queue = this.queue.then(() => this.route(f));
    }
  }
  async route(frame2) {
    const { message: message2 } = frame2;
    if (frame2.kind === "plaintext" && message2.type === "hello") {
      await this.handleHello(message2);
      return;
    }
    if (frame2.kind === "plaintext" && message2.type === "whois") {
      this.sendPlain({
        type: "whois_reply",
        id: message2.id,
        timestamp: Date.now(),
        payload: { id: this.opts.localDevice.id }
      });
      setTimeout(() => this.close(), 0);
      return;
    }
    if (frame2.kind === "plaintext" && TERMINAL_PAIRING_TYPES.has(message2.type)) {
      await this.failPairingWith({
        code: "protocol_error",
        detail: "terminal pairing message was not authenticated"
      });
      return;
    }
    if (frame2.kind === "plaintext" && PAIRING_TYPES.has(message2.type)) {
      await this.handlePairing(message2);
      return;
    }
    if (frame2.kind === "pairing_entitlement" && message2.type === "pair_entitlement") {
      await this.handlePairingEntitlement(message2);
      return;
    }
    if (frame2.kind === "encrypted" && TERMINAL_PAIRING_TYPES.has(message2.type) && this.sharedSecret) {
      await this.handlePairing(message2);
      return;
    }
    if (frame2.kind === "encrypted" && !PAIRING_TYPES.has(message2.type) && message2.type !== "pair_entitlement" && message2.type !== "hello" && this.sharedSecret && this.remoteDevice) {
      if (message2.type === "ping") {
        if (!this.awaitingResumeAuthentication) {
          this.lastAuthenticatedAt = Date.now();
        }
        this.sendResumeControl(createPongMessage(message2.id));
        return;
      }
      if (message2.type === "pong") {
        if (this.awaitingResumeAuthentication && message2.id === this.resumeChallengeId) {
          this.lastAuthenticatedAt = Date.now();
          this.completeResumeAuthentication();
        } else if (!this.awaitingResumeAuthentication) {
          this.lastAuthenticatedAt = Date.now();
        }
        return;
      }
      if (this.awaitingResumeAuthentication) return;
      this.lastAuthenticatedAt = Date.now();
      if (message2.type === "membership_revoke" || message2.type === "membership_ack") {
        await this.engine._membershipMessage(
          this.remoteDevice.id,
          message2,
          this
        );
        return;
      }
      if (this.access !== "active") return;
      if (message2.type === "app") {
        const p = message2.payload;
        this.opts.onAppMessage?.(this.remoteDevice.id, p.channel, p.data);
      } else {
        this.opts.onMessage?.(this.remoteDevice.id, message2);
      }
    }
  }
  /** Promote a resumed socket only after one frame has authenticated under the selected secret. */
  completeResumeAuthentication() {
    if (!this.awaitingResumeAuthentication || !this.resumedDevice) return;
    this.awaitingResumeAuthentication = false;
    this.resumeChallengeId = void 0;
    const resumed = this.resumedDevice;
    if (this.access === "revocation" && this.membershipId) {
      this.engine._registerRevocation(resumed.id, this.membershipId, this);
      this.readyResolve();
      return;
    }
    this.engine._registerPaired(resumed.id, this);
    this.opts.onPaired?.(resumed);
    this.readyResolve();
  }
  sendResumeControl(message2) {
    if (!this.sharedSecret || !isProtocolMessage(message2)) return;
    this.conn.send(encodeEncryptedFrame(message2, this.sharedSecret));
  }
  /** Resume an already-paired device using the stored secret (no handshake). */
  async handleHello(message2) {
    const payload = message2.payload;
    const remote = payload.deviceInfo;
    const purpose = payload.purpose ?? "active";
    if (purpose === "active" && this.engine._pairingOperationInProgress(remote.id, this)) {
      this.sendPlain(createPairReject("pairing_in_progress"));
      this.opts.onPairingFailed?.(remote, "pairing_in_progress");
      this.readyReject(new Error("pairing_in_progress"));
      setTimeout(() => this.close(), 0);
      return;
    }
    const remoteIdentityMismatch = this.expectedRemoteDevice && remote.id !== this.expectedRemoteDevice.id;
    if (remoteIdentityMismatch || this.expectedResumePurpose && purpose !== this.expectedResumePurpose || this.expectedRemoteDevice && payload.membershipId !== this.expectedResumeMembershipId) {
      this.sendPlain(createPairReject("protocol_error"));
      this.opts.onPairingFailed?.(this.expectedRemoteDevice, "protocol_error");
      this.readyReject(
        new Error(remoteIdentityMismatch ? "remote_identity_mismatch" : "protocol_error")
      );
      this.conn.close();
      return;
    }
    const pinnedRemote = this.expectedRemoteDevice ?? remote;
    this.remoteDevice = pinnedRemote;
    this.access = purpose;
    this.membershipId = payload.membershipId ?? this.membershipId;
    let secret = this.resumeSecret;
    if (!secret && purpose === "revocation" && this.membershipId) {
      secret = await this.opts.membershipPersistence?.getRevocationSecret(
        remote.id,
        this.membershipId
      );
      if (!secret) {
        const active = await this.opts.membershipPersistence?.getActive(
          remote.id
        );
        const activeMembershipId = active ? active.membershipId ?? deriveLegacyMembershipId(
          active.sharedSecret,
          this.opts.localDevice.id,
          active.id
        ) : void 0;
        if (active && activeMembershipId === this.membershipId) {
          secret = deriveMembershipRevocationSecret(
            active.sharedSecret,
            this.membershipId
          );
        }
      }
    }
    if (!secret && purpose === "active") {
      secret = this.opts.getSharedSecret?.(remote.id);
    }
    if (!secret) {
      this.sendPlain(createPairReject("unknown_device", this.opts.localDevice));
      this.opts.onPairingFailed?.(remote, "unknown_device");
      this.readyReject(new Error("unknown_device"));
      setTimeout(() => this.close(), 0);
      return;
    }
    this.sharedSecret = secret;
    if (!this.helloSent) {
      this.sendPlain(
        createHello(
          { ...this.opts.describeLocalDevice?.() ?? this.opts.localDevice, id: this.opts.localDevice.id },
          this.membershipId ? { purpose, membershipId: this.membershipId } : void 0
        )
      );
      this.helloSent = true;
    }
    if (purpose === "revocation" && this.membershipId) {
      this.engine._registerRevocation(pinnedRemote.id, this.membershipId, this);
      this.startHeartbeat();
      this.readyResolve();
      return;
    }
    this.resumedDevice = {
      ...pinnedRemote,
      sharedSecret: secret,
      ...this.membershipId ? { membershipId: this.membershipId } : {},
      pairedAt: Date.now()
    };
    this.awaitingResumeAuthentication = true;
    this.startHeartbeat();
    const challenge = { ...createPingMessage(), id: generateMessageId() };
    this.resumeChallengeId = challenge.id;
    this.sendResumeControl(challenge);
  }
  async handlePairing(message2) {
    if (message2.type === "pair_reject" && this.expectedRemoteDevice) {
      const rejectedBy = message2.payload.deviceInfo;
      if (rejectedBy && rejectedBy.id !== this.expectedRemoteDevice.id) {
        this.opts.onPairingFailed?.(
          this.expectedRemoteDevice,
          "protocol_error"
        );
        this.readyReject(new Error("remote_identity_mismatch"));
        this.close();
        return;
      }
    }
    if (message2.type === "pair_request" && this.authenticator == null) {
      const remote = message2.payload.deviceInfo;
      const wantsMesh = message2.payload.auth === "mesh";
      this.remoteDevice = remote;
      const incoming = this.engine._beginIncomingPairing(
        remote,
        this,
        wantsMesh
      );
      this.pairingAttemptId = incoming?.attemptId;
      if (!incoming) {
        void this.rejectPairing("pairing_in_progress");
        return;
      }
      if (incoming.authenticator) this.authenticator = incoming.authenticator;
      if (!pairingAllowed(this.opts.cap, remote.id) && !this.opts.pairingEntitlement) {
        this.sendPlain(createPairReject("device_cap_reached"));
        this.engine._failPairing(this.pairingAttemptId, {
          code: "device_cap_reached"
        });
        setTimeout(() => this.close(), 0);
        return;
      }
      const context = this.engine._pairingConfirmationContext(
        this.pairingAttemptId
      );
      if (wantsMesh) {
        this.authenticator ??= await this.opts.resolveMeshAdmission?.(remote);
        if (!this.authenticator) {
          this.sendPlain(createPairReject("pairing_refused"));
          this.engine._failPairing(this.pairingAttemptId, {
            code: "pairing_refused"
          });
          setTimeout(() => this.close(), 0);
          return;
        }
      }
      if (!this.authenticator) {
        const code = context ? await this.opts.getPassphrase?.(remote, context) : null;
        if (code == null) {
          this.sendPlain(createPairReject("pairing_refused"));
          this.engine._failPairing(this.pairingAttemptId, {
            code: "pairing_refused"
          });
          setTimeout(() => this.close(), 0);
          return;
        }
        this.authenticator = codeAuthenticator(code);
      }
    }
    const { newState, response, persistTrust } = handlePairingMessage(
      this.pairing,
      message2,
      this.authenticator
    );
    this.pairing = newState;
    if (newState.sharedSecret) this.sharedSecret = newState.sharedSecret;
    if (newState.remoteDevice) this.remoteDevice = newState.remoteDevice;
    if (newState.membershipId) this.membershipId = newState.membershipId;
    if (newState.sharedSecret && newState.transcriptHash && !this.entitlementSecret) {
      this.entitlementSecret = derivePairingEntitlementChannelKey(
        newState.sharedSecret,
        newState.transcriptHash
      );
    }
    if (newState.status !== "failed" && (message2.type === "pair_challenge" || message2.type === "pair_response")) {
      if (response) this.sendPairingProtocol(response);
      await this.startPairingEntitlement();
      return;
    }
    if (persistTrust) {
      const began = await this.beginPairingTrust();
      if (!began) {
        return;
      }
    }
    if (newState.status === "success") {
      const candidate = createPairedDevice(newState);
      const paired = candidate ? this.preserveDialedEndpoint(candidate) : null;
      if (paired) {
        try {
          const commit = Promise.resolve(
            this.opts.pairingPersistence?.commit(paired)
          );
          this.pairingTrustCommit = commit;
          await commit;
          this.trustCommitted = true;
          this.releasePairingTransaction();
          await this.entitlement?.finalize().catch(() => {
          });
          this.engine._supersedeMembershipRevocations(paired.id);
        } catch (cause) {
          await this.failPairingWith(pairingPersistenceFailure(cause));
          return;
        }
        if (this.closed) return;
        this.engine._registerPaired(paired.id, this);
        this.startHeartbeat();
        if (response) this.sendPairingProtocol(response);
        this.opts.onPaired?.(paired);
        this.engine._completePairing(this.pairingAttemptId, paired);
        this.readyResolve();
      }
    } else if (newState.status === "failed") {
      if (response) this.sendPairingProtocol(response);
      const failure = normalizePairingFailure(
        newState.error ?? "protocol_error"
      );
      await this.rollbackPairingTransaction();
      if (this.pairingAttemptId) {
        this.engine._failPairing(this.pairingAttemptId, failure);
      } else if (!this.ignorePairingFailure) {
        this.opts.onPairingFailed?.(this.remoteDevice, failure.code);
      }
      this.readyReject(new Error(failure.code));
      if (response) {
        setTimeout(() => this.close(), 0);
      } else {
        this.close();
      }
    } else if (response) {
      this.sendPairingProtocol(response);
    }
  }
  async startPairingEntitlement() {
    if (this.entitlement) {
      this.drainAvailableFrames();
      return;
    }
    if (!this.opts.pairingEntitlement || !this.entitlementSecret || !this.remoteDevice || !this.membershipId) {
      await this.failPairingWith({ code: "entitlement_unavailable" });
      return;
    }
    this.entitlement = new PairingEntitlementCoordinator({
      role: this.dialedDevice ? "initiator" : "responder",
      localRegistration: this.pairingRegistration(this.opts.localDevice),
      remoteRegistration: this.pairingRegistration(this.remoteDevice),
      adapter: this.opts.pairingEntitlement
    });
    try {
      const transition = await this.entitlement.start();
      for (const outbound of transition.outbound) {
        this.sendPairingEntitlement(outbound);
      }
      this.drainAvailableFrames();
    } catch (cause) {
      await this.failPairingWith(entitlementPairingFailure(cause));
    }
  }
  async handlePairingEntitlement(message2) {
    if (!this.entitlement) {
      await this.startPairingEntitlement();
    }
    if (!this.entitlement) return;
    try {
      const transition = await this.entitlement.receive(message2.payload);
      for (const outbound of transition.outbound) {
        this.sendPairingEntitlement(outbound);
      }
      const rejected = transition.outbound.find(
        (candidate) => candidate.payload.kind === "reject"
      );
      if (rejected?.payload.kind === "reject") {
        await this.failPairingWith({
          code: rejected.payload.code
        });
        return;
      }
      if (transition.readyForTrust && !this.dialedDevice && !this.entitlementTrustStarted) {
        this.entitlementTrustStarted = true;
        const began = await this.beginPairingTrust();
        if (!began) return;
        this.sendPairingProtocol(createPairConfirm(this.opts.localDevice));
      }
    } catch (cause) {
      await this.failPairingWith(entitlementPairingFailure(cause));
    }
  }
  sendPairingEntitlement(message2) {
    if (!this.entitlementSecret) {
      throw new Error("pairing entitlement channel is unavailable");
    }
    this.conn.send(
      encodePairingEntitlementFrame(message2, this.entitlementSecret)
    );
  }
  pairingRegistration(device) {
    return {
      syncDeviceId: device.id,
      deviceName: device.name,
      platform: device.platform
    };
  }
  async beginPairingTrust() {
    if (this.trustPersisted) return true;
    const candidate = this.pairingCandidate();
    if (!candidate) {
      await this.failPairingWith({ code: "protocol_error" });
      return false;
    }
    try {
      await this.engine._acquirePairingTransaction(candidate.id, this);
      this.pairingTransactionOwned = true;
      if (this.closed) {
        this.releasePairingTransaction();
        return false;
      }
      const begin = Promise.resolve(
        this.opts.pairingPersistence?.begin(candidate)
      );
      this.pairingTrustBegin = begin;
      await begin;
      this.trustPersisted = true;
      if (this.closed) {
        await this.rollbackPairingTrust();
        return false;
      }
      this.engine._supersedeSessionsForPairing(candidate.id, this);
      return true;
    } catch (cause) {
      await this.failPairingWith(pairingPersistenceFailure(cause));
      return false;
    }
  }
  detachPairingAttempt() {
    this.pairingAttemptId = void 0;
    this.ignorePairingFailure = true;
  }
  close(closeTransport = true) {
    if (this.closed) return;
    this.closed = true;
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = void 0;
    if (closeTransport) this.conn.close();
    this.readyReject(new Error("connection_lost"));
    if (!this.trustCommitted) {
      void this.rollbackPairingTransaction().finally(
        () => this.engine._pairingSessionClosed(this.pairingAttemptId)
      );
    } else {
      this.engine._pairingSessionClosed(this.pairingAttemptId);
    }
    this.engine._removeSession(this);
  }
  pairingCandidate() {
    if (!this.remoteDevice || !this.sharedSecret) return void 0;
    return this.preserveDialedEndpoint({
      ...this.remoteDevice,
      sharedSecret: this.sharedSecret,
      ...this.membershipId ? { membershipId: this.membershipId } : {},
      pairedAt: Date.now()
    });
  }
  preserveDialedEndpoint(device) {
    if (!this.dialedDevice || this.dialedDevice.id !== device.id) return device;
    return {
      ...device,
      host: this.dialedDevice.host,
      port: this.dialedDevice.port
    };
  }
  async rollbackPairingTrust() {
    if (this.pairingTrustRollback) return this.pairingTrustRollback;
    const rollback = (async () => {
      await this.pairingTrustBegin?.catch(() => void 0);
      await this.pairingTrustCommit?.catch(() => void 0);
      if (this.trustPersisted && !this.trustCommitted && this.remoteDevice) {
        this.trustPersisted = false;
        await this.opts.pairingPersistence?.rollback(this.remoteDevice.id);
      }
      this.releasePairingTransaction();
    })();
    this.pairingTrustRollback = rollback;
    return rollback;
  }
  releasePairingTransaction() {
    if (!this.pairingTransactionOwned || !this.remoteDevice) return;
    this.pairingTransactionOwned = false;
    this.engine._releasePairingTransaction(this.remoteDevice.id, this);
  }
  async rollbackPairingTransaction() {
    const rollbackEntitlement = async () => {
      await this.entitlement?.rollback();
    };
    await Promise.allSettled([this.rollbackPairingTrust(), rollbackEntitlement()]);
  }
  async failPairingWith(failure) {
    await this.rollbackPairingTransaction();
    this.sendPlain(createPairReject(failure.code));
    this.engine._failPairing(this.pairingAttemptId, failure);
    setTimeout(() => this.close(), 0);
  }
  startHeartbeat() {
    if (this.heartbeatTimer) return;
    this.lastAuthenticatedAt = Date.now();
    const intervalMs = this.opts.heartbeatIntervalMs ?? DEFAULT_HEARTBEAT_INTERVAL_MS;
    const timeoutMs = this.opts.heartbeatTimeoutMs ?? DEFAULT_HEARTBEAT_TIMEOUT_MS;
    this.heartbeatTimer = setInterval(() => {
      if (Date.now() - this.lastAuthenticatedAt >= timeoutMs) {
        this.close();
        return;
      }
      this.sendMessage(createPingMessage());
    }, intervalMs);
    this.heartbeatTimer.unref?.();
  }
};
var SyncEngine = class {
  constructor(opts) {
    this.opts = opts;
    const intervalMs = opts.heartbeatIntervalMs ?? DEFAULT_HEARTBEAT_INTERVAL_MS;
    const timeoutMs = opts.heartbeatTimeoutMs ?? DEFAULT_HEARTBEAT_TIMEOUT_MS;
    const pairingTimeoutMs = opts.pairingTimeoutMs ?? DEFAULT_PAIRING_TIMEOUT_MS;
    if (!Number.isSafeInteger(intervalMs) || intervalMs <= 0 || !Number.isSafeInteger(timeoutMs) || timeoutMs <= intervalMs || !Number.isSafeInteger(pairingTimeoutMs) || pairingTimeoutMs <= 0) {
      throw new Error(
        "heartbeat and pairing timeouts must be positive, with heartbeat timeout greater than its interval"
      );
    }
    if (opts.membershipPersistence) {
      this.membershipRevocation = new MembershipRevocationCoordinator({
        localDeviceId: opts.localDevice.id,
        persistence: opts.membershipPersistence,
        channel: {
          blockApplicationTraffic: (deviceId, membershipId) => {
            this.blockedMemberships.set(deviceId, membershipId);
          },
          sendOnActiveSession: (deviceId, message2) => this.paired.get(deviceId)?.sendMembership(message2) ?? false,
          connectRestricted: (pending) => this.connectRevocation(pending),
          sendOnRestrictedSession: (deviceId, membershipId, message2) => this.revocationSessions.get(this.revocationKey(deviceId, membershipId))?.sendMembership(message2) ?? false,
          sendAcknowledgement: (deviceId, membershipId, message2) => this.inboundMembershipSessions.get(message2.payload.revocationId)?.sendMembership(message2) ?? this.sessionForMembership(deviceId, membershipId)?.sendMembership(
            message2
          ) ?? false,
          closeMembershipSession: (deviceId, membershipId) => {
            this.sessionForMembership(deviceId, membershipId)?.close();
          }
        },
        onChanged: opts.onMembershipRevocationChanged,
        onRevoked: opts.onMembershipRevoked
      });
    }
  }
  sessions = /* @__PURE__ */ new Set();
  paired = /* @__PURE__ */ new Map();
  /** Devices whose next close this device asked for, so it is not mistaken for a failure. */
  deliberateCloses = /* @__PURE__ */ new Set();
  /** Set once stop() begins: every close from then on is deliberate. */
  stopping = false;
  pairingAttempts = /* @__PURE__ */ new Map();
  latestPairingAttemptByDevice = /* @__PURE__ */ new Map();
  /**
   * One host persistence transaction per remote device.
   *
   * Host stores stage by device id. Without the same ownership here, a losing duplicate session can
   * roll back the winning session's staged secret, or a late resume can publish the credential that
   * the transaction just replaced.
   */
  pairingTransactionByDevice = /* @__PURE__ */ new Map();
  revocationSessions = /* @__PURE__ */ new Map();
  inboundMembershipSessions = /* @__PURE__ */ new Map();
  blockedMemberships = /* @__PURE__ */ new Map();
  membershipRevocation;
  /** Start accepting inbound connections on `port`. */
  async start(port) {
    await this.opts.transport.listen(port, (conn) => {
      this.sessions.add(new PeerSession(conn, this, this.opts));
    });
    await this.membershipRevocation?.start();
  }
  /** Dial a discovered device and begin pairing with `passphrase`.
   *
   * A legacy host without the entitlement transaction is refused at the cap. Entitlement-aware
   * hosts continue into the restricted handshake because that transaction owns deterministic
   * oldest-installation replacement before the new trust can commit.
   */
  async pair(device, passphrase) {
    return this.pairWith(device, codeAuthenticator(passphrase));
  }
  /**
   * Pair using an authenticator that is not a typed code - today, the mesh secret behind a silent
   * join. Everything past this point is the SAME handshake: one path to trust, so the silent join
   * cannot quietly skip a step the coded one performs.
   */
  async pairWith(device, authenticator) {
    const existing = this.activePairingAttempt(device.id);
    if (existing) {
      if (existing.background && authenticator.kind !== "mesh") {
        existing.session?.close();
        this.failPairing(existing, { code: "cancelled" });
      } else {
        return existing.result;
      }
    }
    const attempt = this.createPairingAttempt(
      device,
      "outgoing",
      "connecting",
      authenticator
    );
    if (!pairingAllowed(this.opts.cap, device.id) && !this.opts.pairingEntitlement) {
      this.failPairing(attempt, { code: "device_cap_reached" });
      return attempt.result;
    }
    const connect = this.opts.transport.connect(
      device.host,
      device.port,
      device
    );
    connect.then((conn2) => {
      if (attempt.settled) conn2.close();
    }).catch(() => {
    });
    let conn;
    try {
      conn = await Promise.race([
        connect,
        attempt.result.then(
          () => Promise.reject(new PairingAttemptError("protocol_error")),
          (error) => Promise.reject(error)
        )
      ]);
    } catch (cause) {
      if (!attempt.settled) {
        this.failPairing(attempt, {
          code: "transport_unavailable",
          detail: cause instanceof Error ? cause.message : String(cause)
        });
      }
      return attempt.result;
    }
    if (attempt.settled) {
      conn.close();
      return attempt.result;
    }
    const session = new PeerSession(
      conn,
      this,
      this.opts,
      { remote: device, authenticator },
      void 0,
      attempt.snapshot.id
    );
    attempt.session = session;
    this.sessions.add(session);
    return attempt.result;
  }
  /** Cancel the exact active handshake for a device. Terminal attempts remain visible until retry
   * replaces them or the host dismisses them. */
  async cancelPairing(deviceId) {
    const attempt = this.activePairingAttempt(deviceId);
    if (!attempt) return false;
    await attempt.session?.rejectPairing("cancelled");
    this.transitionPairingAttempt(attempt, "cancelled", { code: "cancelled" });
    await new Promise((resolve) => setTimeout(resolve, 0));
    return true;
  }
  listPairingAttempts() {
    return [...this.pairingAttempts.values()].map(({ snapshot }) => snapshot).sort((left, right) => left.startedAt - right.startedAt);
  }
  dismissPairingAttempt(attemptId) {
    const attempt = this.pairingAttempts.get(attemptId);
    if (!attempt || !terminalPairingStage(attempt.snapshot.stage)) return false;
    this.pairingAttempts.delete(attemptId);
    if (this.latestPairingAttemptByDevice.get(attempt.snapshot.device.id) === attemptId) {
      this.latestPairingAttemptByDevice.delete(attempt.snapshot.device.id);
    }
    return true;
  }
  /** Reconnect to an already-paired device using its stored shared secret,
   * skipping the pairing handshake. Used for auto-reconnect on discovery. */
  /**
   * The device id listening at host:port, or undefined when nothing answers in time (an older app
   * or not Off Grid at all). Sends no credential and starts no pairing.
   */
  async identify(host, port, timeoutMs = 1500) {
    let conn;
    const started = Date.now();
    try {
      const connecting = this.opts.transport.connect(host, port);
      let deadline;
      try {
        conn = await Promise.race([
          connecting,
          new Promise((_, reject) => {
            deadline = setTimeout(() => {
              connecting.then(
                (late) => late.close(),
                () => void 0
              );
              reject(new Error("timeout"));
            }, timeoutMs);
          })
        ]);
      } finally {
        clearTimeout(deadline);
      }
    } catch {
      return void 0;
    }
    timeoutMs = Math.max(timeoutMs - (Date.now() - started), 1);
    const frames = new FrameBuffer();
    return new Promise((resolve) => {
      let done = false;
      const finish = (id) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(id);
        conn.close();
      };
      const timer = setTimeout(() => finish(void 0), timeoutMs);
      conn.onData((data) => {
        frames.append(data);
        for (const frame2 of frames.drain()) {
          if (frame2.kind === "plaintext" && frame2.message.type === "whois_reply") {
            finish(frame2.message.payload.id);
            return;
          }
        }
      });
      conn.onClose(() => finish(void 0));
      conn.send(
        encodePlaintextFrame({
          type: "whois",
          id: Math.random().toString(36).slice(2, 10),
          timestamp: Date.now()
        })
      );
    });
  }
  async reconnect(device, sharedSecret, membershipId) {
    if (this._pairingOperationInProgress(device.id)) {
      throw new PairingAttemptError("pairing_in_progress");
    }
    const conn = await this.opts.transport.connect(
      device.host,
      device.port,
      device
    );
    const session = new PeerSession(conn, this, this.opts, void 0, {
      remote: device,
      sharedSecret,
      membershipId,
      purpose: "active"
    });
    this.sessions.add(session);
    await session.ready;
  }
  /** Send an application message to an already-paired device. */
  send(deviceId, message2) {
    return this.paired.get(deviceId)?.sendMessage(message2) ?? false;
  }
  /** Send a generic app-channel message (encrypted) to a paired device. */
  sendApp(deviceId, channel, data) {
    return this.send(deviceId, createAppMessage(channel, data));
  }
  isPaired(deviceId) {
    const session = this.paired.get(deviceId);
    return session !== void 0 && !this._applicationTrafficBlocked(
      deviceId,
      this.blockedMemberships.get(deviceId)
    );
  }
  async forget(deviceId, expectedMembershipId) {
    if (!this.membershipRevocation) {
      throw new Error("Membership revocation persistence is not configured.");
    }
    return this.membershipRevocation.forget(deviceId, expectedMembershipId);
  }
  async retryMembershipRevocation(device) {
    return await this.membershipRevocation?.retry(device) ?? false;
  }
  async dismissMembershipRevocation(revocationId) {
    return await this.membershipRevocation?.dismiss(revocationId) ?? false;
  }
  listMembershipRevocations() {
    return this.membershipRevocation?.list() ?? [];
  }
  /**
   * Close every transport session owned by a device. Pairing callers use this when the user
   * cancels or the confirmation window expires so a retry starts on a fresh socket.
   */
  disconnect(deviceId) {
    const matches = [...this.sessions].filter(
      (session) => session.remoteDevice?.id === deviceId
    );
    if (matches.length > 0) this.deliberateCloses.add(deviceId);
    for (const session of matches) {
      session.close();
    }
    return matches.length > 0;
  }
  async stop() {
    this.stopping = true;
    for (const attempt of this.pairingAttempts.values()) {
      if (!attempt.settled) {
        this.transitionPairingAttempt(attempt, "cancelled", {
          code: "cancelled"
        });
      }
    }
    for (const s of [...this.sessions]) s.close();
    this.sessions.clear();
    this.paired.clear();
    this.revocationSessions.clear();
    this.blockedMemberships.clear();
    await this.opts.transport.stop();
  }
  /** @internal */
  _registerPaired(deviceId, session) {
    this.paired.set(deviceId, session);
    this.blockedMemberships.delete(deviceId);
    this.opts.onRouteChanged?.(deviceId, session.conn.routeId);
  }
  /** @internal Acquire the only host trust transaction for this remote device. */
  async _acquirePairingTransaction(deviceId, session) {
    for (; ; ) {
      const current = this.pairingTransactionByDevice.get(deviceId);
      if (current?.owner === session) return;
      if (current) {
        await current.released;
        if (session.isClosed) throw new Error("connection_lost");
        continue;
      }
      let release;
      const released = new Promise((resolve) => {
        release = resolve;
      });
      this.pairingTransactionByDevice.set(deviceId, {
        owner: session,
        released,
        release
      });
      return;
    }
  }
  /** @internal Release only the transaction owned by this exact session. */
  _releasePairingTransaction(deviceId, session) {
    const current = this.pairingTransactionByDevice.get(deviceId);
    if (current?.owner !== session) return;
    this.pairingTransactionByDevice.delete(deviceId);
    current.release();
  }
  /** @internal A pairing operation blocks old-credential resume in either direction. */
  _pairingOperationInProgress(deviceId, except) {
    const attempt = this.activePairingAttempt(deviceId);
    if (attempt && attempt.session !== except) return true;
    const transaction = this.pairingTransactionByDevice.get(deviceId);
    return transaction !== void 0 && transaction.owner !== except;
  }
  /** @internal The staged replacement supersedes every old route for this remote device. */
  _supersedeSessionsForPairing(deviceId, owner) {
    for (const session of [...this.sessions]) {
      if (session !== owner && session.remoteDevice?.id === deviceId) {
        session.close();
      }
    }
  }
  /** @internal */
  _supersedeMembershipRevocations(deviceId) {
    this.membershipRevocation?.supersede(deviceId);
  }
  /** @internal */
  _removeSession(session) {
    this.sessions.delete(session);
    for (const [id, s] of this.paired) {
      if (s === session) {
        this.paired.delete(id);
        this.opts.onRouteChanged?.(id, void 0);
        const requested = this.stopping || this.deliberateCloses.delete(id);
        this.opts.onDisconnected?.(id, requested ? "requested" : "lost");
      }
    }
    for (const [key, candidate] of this.revocationSessions) {
      if (candidate === session) this.revocationSessions.delete(key);
    }
  }
  /** @internal */
  _registerRevocation(deviceId, membershipId, session) {
    this.revocationSessions.set(
      this.revocationKey(deviceId, membershipId),
      session
    );
  }
  /** @internal */
  async _membershipMessage(deviceId, message2, session) {
    if (session) {
      this.inboundMembershipSessions.set(message2.payload.revocationId, session);
    }
    try {
      await this.membershipRevocation?.receive(deviceId, message2);
    } finally {
      this.inboundMembershipSessions.delete(message2.payload.revocationId);
    }
  }
  /** @internal */
  _applicationTrafficBlocked(deviceId, membershipId) {
    const blocked = this.blockedMemberships.get(deviceId);
    return blocked !== void 0 && (membershipId === void 0 || blocked === membershipId);
  }
  /** @internal */
  _pairingWaiting(attemptId, session, _remote) {
    const attempt = attemptId ? this.pairingAttempts.get(attemptId) : void 0;
    if (!attempt || attempt.settled) return;
    attempt.session = session;
    this.transitionPairingAttempt(attempt, "waiting_for_confirmation");
  }
  /** @internal */
  _beginIncomingPairing(remote, session, background = false) {
    const existing = this.activePairingAttempt(remote.id);
    if (existing) {
      if (existing.snapshot.direction !== "outgoing" || this.opts.localDevice.id < remote.id) {
        return void 0;
      }
      existing.session?.detachPairingAttempt();
      existing.session?.close();
      existing.session = session;
      this.transitionPairingAttempt(existing, "waiting_for_confirmation");
      return {
        attemptId: existing.snapshot.id,
        ...existing.authenticator ? { authenticator: existing.authenticator } : {}
      };
    }
    const attempt = this.createPairingAttempt(
      remote,
      "incoming",
      "waiting_for_confirmation",
      void 0,
      background
    );
    attempt.session = session;
    return { attemptId: attempt.snapshot.id };
  }
  /** @internal */
  _completePairing(attemptId, paired) {
    const attempt = attemptId ? this.pairingAttempts.get(attemptId) : void 0;
    if (!attempt || attempt.settled) return;
    this.transitionPairingAttempt(attempt, "paired", void 0, paired);
  }
  /** @internal */
  _pairingConfirmationContext(attemptId) {
    const attempt = attemptId ? this.pairingAttempts.get(attemptId) : void 0;
    return attempt ? {
      attemptId: attempt.snapshot.id,
      signal: attempt.abortController.signal
    } : void 0;
  }
  /** @internal */
  _failPairing(attemptId, failure) {
    const attempt = attemptId ? this.pairingAttempts.get(attemptId) : void 0;
    if (!attempt) return;
    if (failure.code === "cancelled") {
      this.transitionPairingAttempt(attempt, "cancelled", failure);
      return;
    }
    if (failure.code === "timed_out") {
      this.transitionPairingAttempt(attempt, "timed_out", failure);
      return;
    }
    this.failPairing(attempt, failure);
  }
  /** @internal */
  _pairingSessionClosed(attemptId) {
    const attempt = attemptId ? this.pairingAttempts.get(attemptId) : void 0;
    if (attempt && !attempt.settled) {
      this.failPairing(attempt, { code: "connection_lost" });
    }
  }
  activePairingAttempt(deviceId) {
    const id = this.latestPairingAttemptByDevice.get(deviceId);
    const attempt = id ? this.pairingAttempts.get(id) : void 0;
    return attempt && !attempt.settled ? attempt : void 0;
  }
  createPairingAttempt(device, direction, stage, authenticator, background = authenticator?.kind === "mesh") {
    const previousId = this.latestPairingAttemptByDevice.get(device.id);
    if (previousId) this.dismissPairingAttempt(previousId);
    const now = Date.now();
    const id = generateMessageId();
    let resolve;
    let reject;
    const result = new Promise((resolveResult, rejectResult) => {
      resolve = resolveResult;
      reject = rejectResult;
    });
    result.catch(() => {
    });
    const snapshot = {
      id,
      device,
      direction,
      stage,
      startedAt: now,
      updatedAt: now,
      copy: projectPairingAttemptCopy(stage, device.name),
      actions: projectPairingAttemptActions(stage)
    };
    const record8 = {
      snapshot,
      result,
      resolve,
      reject,
      timer: setTimeout(() => {
      }, 0),
      authenticator,
      background,
      abortController: new AbortController(),
      settled: false
    };
    clearTimeout(record8.timer);
    record8.timer = setTimeout(() => {
      if (record8.settled) return;
      this.transitionPairingAttempt(record8, "timed_out", { code: "timed_out" });
      void Promise.resolve(record8.session?.rejectPairing("timed_out")).catch(
        () => void 0
      );
    }, this.opts.pairingTimeoutMs ?? DEFAULT_PAIRING_TIMEOUT_MS);
    record8.timer.unref?.();
    this.pairingAttempts.set(id, record8);
    this.latestPairingAttemptByDevice.set(device.id, id);
    if (!record8.background) this.opts.onPairingAttemptChanged?.(snapshot);
    return record8;
  }
  failPairing(attempt, failure) {
    this.transitionPairingAttempt(attempt, "failed", failure);
  }
  transitionPairingAttempt(attempt, stage, failure, paired) {
    if (attempt.settled) return;
    const terminal = terminalPairingStage(stage);
    attempt.snapshot = {
      ...attempt.snapshot,
      stage,
      updatedAt: Date.now(),
      ...failure ? { failure } : {},
      copy: projectPairingAttemptCopy(
        stage,
        attempt.snapshot.device.name,
        failure
      ),
      actions: projectPairingAttemptActions(stage, failure)
    };
    if (terminal) {
      attempt.settled = true;
      clearTimeout(attempt.timer);
      attempt.abortController.abort();
    }
    if (!attempt.background) this.opts.onPairingAttemptChanged?.(attempt.snapshot);
    if (stage === "paired" && paired) {
      attempt.resolve(paired);
      return;
    }
    if (terminal) {
      const code = failure?.code ?? (stage === "paired" ? "protocol_error" : stage);
      const error = new PairingAttemptError(code, failure?.detail);
      attempt.reject(error);
      if (!attempt.background) {
        this.opts.onPairingFailed?.(attempt.snapshot.device, code);
      }
    }
  }
  async connectRevocation(pending) {
    const existing = this.revocationSessions.get(
      this.revocationKey(pending.device.id, pending.membershipId)
    );
    if (existing) return existing.ready;
    const conn = await this.opts.transport.connect(
      pending.device.host,
      pending.device.port,
      pending.device
    );
    const session = new PeerSession(conn, this, this.opts, void 0, {
      remote: pending.device,
      sharedSecret: pending.revocationSecret,
      membershipId: pending.membershipId,
      purpose: "revocation"
    });
    this.sessions.add(session);
    await session.ready;
  }
  sessionForMembership(deviceId, membershipId) {
    const active = this.paired.get(deviceId);
    if (active?.hasMembership(deviceId, membershipId)) return active;
    return this.revocationSessions.get(
      this.revocationKey(deviceId, membershipId)
    );
  }
  revocationKey(deviceId, membershipId) {
    return `${deviceId}\0${membershipId}`;
  }
};

// src/orchestrator.ts
var DEFAULT_DISCOVERY_RESCAN_SETTLE_MS = 1500;
var DEFAULT_RECONNECT_BACKOFF_MS = [
  1e3,
  2e3,
  5e3,
  15e3,
  3e4
];
function reconnectDelayMs(attempt, schedule = DEFAULT_RECONNECT_BACKOFF_MS) {
  const last = schedule.length - 1;
  const index = Math.min(Math.max(Math.trunc(attempt), 0), last);
  return schedule[index] ?? schedule[last];
}
var sameEndpoint = (previous, next) => previous.host === next.host && previous.port === next.port;
var sameRouteIds = (previous, next) => {
  const left = previous ?? [];
  const right = next ?? [];
  return left.length === right.length && left.every((routeId) => right.includes(routeId));
};
var samePublishedPresence = (previous, next) => previous.id === next.id && previous.name === next.name && previous.platform === next.platform && previous.version === next.version && sameEndpoint(previous, next) && sameRouteIds(previous.routeIds, next.routeIds);
var DiscoveryOrchestrator = class {
  constructor(opts) {
    this.opts = opts;
    this.browsing = opts.browsing ?? true;
    const settleMs = opts.rescanSettleMs ?? DEFAULT_DISCOVERY_RESCAN_SETTLE_MS;
    if (!Number.isSafeInteger(settleMs) || settleMs <= 0) {
      throw new Error("rescan settle time must be a positive integer");
    }
    this.discoverable = opts.discoverable ?? true;
    this.peerLinks = new PeerLinkService({
      hasCredential: (deviceId) => opts.hasCredential?.(deviceId) ?? opts.getSharedSecret(deviceId) !== void 0,
      ...opts.onPeerLinkTransition ? { onTransition: opts.onPeerLinkTransition } : {},
      onChanged: (deviceId, link) => opts.onPeerLinkChanged?.(deviceId, link)
    });
  }
  browsing;
  /**
   * What this device's relationship with each peer is - the ONE owner.
   *
   * This replaced two sets kept by hand here (`connecting` for a resume in flight, `admitting` for a
   * silent join) plus a stored "needs repair" flag and a "manually disconnected" set in each host.
   * Five writers for one fact, none of them able to see the others, which is how a peer came to sit
   * visible and saved and permanently unconnectable while every part was individually correct.
   *
   * In flight is a STATE here (`resuming`, `rejoining`), so "is something already happening" is asked
   * of the same thing that knows everything else.
   */
  peerLinks;
  /** Waiters for a specific device to turn up in a rescan, so a stale address can be replaced. */
  awaitingResolution = /* @__PURE__ */ new Map();
  scan;
  /**
   * The last address discovery gave us for each peer, kept so a dropped session has something to dial
   * again. Discovery only ANNOUNCES a device once; without this, a device that is still perfectly
   * visible has no address to retry with the moment its session goes.
   */
  lastSeen = /* @__PURE__ */ new Map();
  /**
   * Where each peer was last reachable, which a lost sighting does NOT erase. mDNS says "lost" all the
   * time on real Wi-Fi (records expire, power-save drops multicast, some networks never carry it), and
   * erasing the address on it stopped every retry: paired devices could not find each other again
   * until mDNS happened to announce the peer once more ("connected, 20 min later they can't find each
   * other", OGAD#276). Presence stays lastSeen's; dialling uses this.
   */
  addresses = /* @__PURE__ */ new Map();
  /**
   * Every private address a peer announced through the mesh: its Wi-Fi address, its Tailscale
   * address, a second network. One address is a single point of failure - a phone that leaves Wi-Fi
   * for 5G is gone from its LAN address but still there on Tailscale - so healing and joining try
   * each in turn rather than the one they last reached.
   */
  routes = /* @__PURE__ */ new Map();
  /** Peers that announced new routes while an attempt was in flight: their next retry is immediate. */
  freshRoutes = /* @__PURE__ */ new Set();
  joinRetries = /* @__PURE__ */ new Map();
  joinRetryTimers = /* @__PURE__ */ new Map();
  /** Devices with a healing retry armed, so a flapping link cannot stack timers. */
  healing = /* @__PURE__ */ new Map();
  discoveryState = { state: "idle" };
  lastCompletedAt;
  discoverable;
  /**
   * Tell the owner something happened. The host reports FACTS through here and decides nothing.
   *
   * Public because the facts arrive at the host first: the engine authenticates a session, the user
   * taps Disconnect, a pairing is stored, Keygen answers again. Each is an event, and what it means
   * for the relationship is decided in one place rather than at each of those call sites.
   */
  notePeerLink(deviceId, event) {
    this.peerLinks.handle(deviceId, event);
  }
  /**
   * Reconsider licence refusals after the authoritative personal-mesh roster changes.
   *
   * mDNS reports presence as an edge. A peer can stay visible while gossip refreshes the roster, so
   * waiting for another discovery event can leave it barred for the rest of the app session. Keep the
   * last discovery address and retry only relationships the reducer says the new roster invalidated.
   * A manual pause is not a licence refusal, so `roster_changed` leaves it untouched.
   */
  noteRosterChanged() {
    for (const [deviceId] of this.peerLinks.snapshot()) {
      const before = this.peerLinks.get(deviceId);
      const after = this.peerLinks.handle(deviceId, { type: "roster_changed" });
      if (after === before) continue;
      const device = this.addressFor(deviceId);
      if (device) this.connectPresent(device);
    }
  }
  /** What this device believes about one peer, for a host to render. */
  peerLink(deviceId) {
    return this.peerLinks.get(deviceId);
  }
  /** Every peer there is an opinion about, for a host to project in one pass. */
  peerLinkSnapshot() {
    return this.peerLinks.snapshot();
  }
  /** Forget a peer entirely, when the user removes the device. */
  forgetPeerLink(deviceId) {
    this.peerLinks.forget(deviceId);
  }
  async start() {
    this.opts.discovery.onDeviceFound((d) => this.handleFound(d));
    this.opts.discovery.onDeviceLost((id) => {
      this.peerLinks.handle(id, { type: "lost" });
      this.lastSeen.delete(id);
      this.opts.onLost?.(id);
      if (this.scan) this.finishScan("settled");
    });
    await this.opts.discovery.start();
    if (!this.browsing) await this.opts.discovery.stopBrowsing?.();
    else {
      for (const device of this.opts.listSavedDevices?.() ?? []) {
        if (!device.host || device.port <= 0) continue;
        this.connectPresent({ ...device, lastSeen: Date.now() });
      }
    }
    if (this.discoverable) {
      await this.opts.discovery.advertise(this.opts.localDevice);
    }
    this.transition({ state: "settled", finishedAt: Date.now() });
  }
  /**
   * Turn advertising on or off while the service keeps running.
   *
   * Idempotent, because a screen can ask for the state it is already in (a re-render, a second tap)
   * and re-advertising would republish the record for no reason.
   */
  async setDiscoverable(next) {
    if (next === this.discoverable) return;
    if (next) await this.opts.discovery.advertise(this.opts.localDevice);
    else await this.opts.discovery.stopAdvertising();
    this.discoverable = next;
  }
  isDiscoverable() {
    return this.discoverable;
  }
  async setBrowsing(next) {
    if (next === this.browsing) return;
    if (next) {
      await (this.opts.discovery.startBrowsing?.() ?? this.opts.discovery.start());
    } else {
      if (!this.opts.discovery.stopBrowsing) {
        throw new Error("This discovery adapter cannot stop browsing.");
      }
      await this.opts.discovery.stopBrowsing();
      for (const deviceId of [...this.lastSeen.keys()]) {
        this.cancelHeal(deviceId);
        this.lastSeen.delete(deviceId);
        this.opts.onLost?.(deviceId);
      }
    }
    this.browsing = next;
  }
  isBrowsing() {
    return this.browsing;
  }
  async stop() {
    this.finishScan("idle");
    for (const deviceId of [...this.healing.keys()]) this.cancelHeal(deviceId);
    for (const timer of this.joinRetryTimers.values()) clearTimeout(timer);
    this.joinRetryTimers.clear();
    this.joinRetries.clear();
    this.freshRoutes.clear();
    await this.opts.discovery.stop();
  }
  async rescan() {
    if (!this.browsing) throw new Error("Nearby device discovery is off.");
    if (this.scan) return this.scan.completion;
    const startedAt = Date.now();
    let resolve;
    const completion = new Promise((done) => {
      resolve = done;
    });
    const timer = setTimeout(
      () => this.finishScan("settled"),
      this.opts.rescanSettleMs ?? DEFAULT_DISCOVERY_RESCAN_SETTLE_MS
    );
    this.scan = {
      snapshot: {
        state: "scanning",
        startedAt,
        ...this.lastCompletedAt ? { lastCompletedAt: this.lastCompletedAt } : {}
      },
      completion,
      resolve,
      timer
    };
    this.transition(this.scan.snapshot);
    try {
      await this.opts.discovery.rescan();
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      this.finishScan("failed", error.message);
      throw error;
    }
    return completion;
  }
  getDiscoveryState() {
    return { ...this.discoveryState };
  }
  getDiscoveryHealthSnapshot() {
    return this.opts.discovery.getDiscoveryHealthSnapshot?.();
  }
  async refreshAdvertisement() {
    await this.opts.discovery.stopAdvertising();
    if (!this.discoverable) return;
    await this.opts.discovery.advertise(this.opts.localDevice);
  }
  /**
   * Connect a saved device, re-resolving it first if the address we hold no longer answers.
   *
   * A saved address goes stale on its own: a peer binds an ephemeral port, so restarting its app
   * moves it, and a DHCP lease can hand it a new IP. The address is a CACHE, not a fact - and the
   * fact is what discovery answers with. Until now the user was the retry mechanism: they had to
   * notice the failure, find Rescan, press it, and try again.
   */
  async connectSaved(input) {
    try {
      await this.opts.engine.reconnect(
        await this.resolveEndpoint(input.device),
        input.sharedSecret,
        input.membershipId
      );
      return;
    } catch (staleAddress) {
      for (const alternate of this.alternatesFor(input.device)) {
        if (this.peerLinks.get(input.device.id).state === "paused") {
          throw staleAddress;
        }
        try {
          await this.opts.engine.reconnect(
            alternate,
            input.sharedSecret,
            input.membershipId
          );
          this.addresses.set(alternate.id, { ...alternate, lastSeen: Date.now() });
          return;
        } catch {
        }
      }
      const fresh = await this.resolveAgain(input.device.id);
      if (!fresh) throw staleAddress;
      if (this.peerLinks.get(input.device.id).state === "paused") {
        throw staleAddress;
      }
      await this.opts.engine.reconnect(
        await this.resolveEndpoint(fresh),
        input.sharedSecret,
        input.membershipId
      );
    }
  }
  async resolveEndpoint(device) {
    return await this.opts.resolveEndpoint?.(device) ?? device;
  }
  /** Rescan and wait for this one device to answer, bounded by the settle window. */
  async resolveAgain(deviceId) {
    const settled = new Promise((resolve) => {
      this.awaitingResolution.set(deviceId, resolve);
      setTimeout(() => {
        if (this.awaitingResolution.get(deviceId) === resolve) {
          this.awaitingResolution.delete(deviceId);
          resolve(void 0);
        }
      }, this.opts.rescanSettleMs ?? DEFAULT_DISCOVERY_RESCAN_SETTLE_MS);
    });
    try {
      await this.rescan();
    } catch {
    }
    return settled;
  }
  /**
   * A live session with a saved device dropped. Get it back without asking the user to.
   *
   * This is the FALLING edge, and until now nothing listened to it. Auto-reconnect hung entirely off
   * `handleFound`, which fires when discovery ANNOUNCES a device - so a peer that was already in the
   * discovery set produced no new event, and a dropped session was never retried. The device sat in
   * the list, visible and saved and one tap from working, until a human pressed Reconnect. On both
   * screens at once, which is how it was found.
   *
   * Deliberately not `async`: the caller is the engine's disconnect notification, which is telling us
   * something happened rather than asking us to do it now. It should not wait on a socket dial.
   */
  handleDisconnected(deviceId, reason = "lost") {
    this.peerLinks.handle(
      deviceId,
      reason === "requested" ? { type: "user_disconnect" } : { type: "disconnected" }
    );
    if (reason === "requested") {
      this.cancelHeal(deviceId);
      return;
    }
    this.scheduleHeal(deviceId, 0);
  }
  /** Arm the next healing attempt, if there is anything to heal with. */
  scheduleHeal(deviceId, attempt) {
    if (this.healing.has(deviceId)) return;
    if (!this.opts.getSharedSecret(deviceId)) return;
    if (this.peerLinks.actionFor(deviceId) !== "resume") return;
    if (!this.addressFor(deviceId)) return;
    const delay = this.freshRoutes.delete(deviceId) ? 0 : reconnectDelayMs(attempt, this.opts.reconnectBackoffMs);
    const timer = setTimeout(
      () => {
        void this.heal(deviceId, attempt);
      },
      delay
    );
    timer.unref?.();
    this.healing.set(deviceId, timer);
  }
  /** The address to dial: the last one reached, else the one saved with the pairing. */
  addressFor(deviceId) {
    const known = this.addresses.get(deviceId);
    if (known) return known;
    const saved = this.opts.listSavedDevices?.().find((device) => device.id === deviceId);
    const route = this.routes.get(deviceId)?.[0];
    if (saved && (!saved.host || saved.port <= 0) && route) {
      return { ...saved, ...route, lastSeen: Date.now() };
    }
    if (!saved?.host || saved.port <= 0) return void 0;
    return { ...saved, lastSeen: Date.now() };
  }
  cancelHeal(deviceId) {
    const timer = this.healing.get(deviceId);
    if (timer === void 0) return;
    clearTimeout(timer);
    this.healing.delete(deviceId);
  }
  /**
   * One healing attempt. On failure it schedules the next one rather than giving up, because the
   * common cause - a peer that is still finishing its restart - fixes itself given a few seconds.
   */
  async heal(deviceId, attempt) {
    this.healing.delete(deviceId);
    if (this.opts.engine.isPaired(deviceId)) return;
    if (this.peerLinks.actionFor(deviceId) !== "resume") return;
    const device = this.addressFor(deviceId);
    const sharedSecret = this.opts.getSharedSecret(deviceId);
    if (!device || !sharedSecret) return;
    this.peerLinks.handle(deviceId, { type: "resume_started" });
    try {
      await this.connectSaved({
        device,
        sharedSecret,
        ...this.opts.getMembershipId?.(deviceId) !== void 0 ? { membershipId: this.opts.getMembershipId(deviceId) } : {}
      });
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      this.peerLinks.handle(deviceId, {
        type: "resume_failed",
        reason: error.message
      });
      this.opts.onReconnectFailed?.(device, error);
      this.scheduleHeal(deviceId, attempt + 1);
      return;
    }
    if (this.opts.engine.isPaired(deviceId)) {
      this.peerLinks.handle(deviceId, { type: "authenticated" });
    }
  }
  /**
   * Me, by either fact this device holds about itself.
   *
   * The id catches THIS install. The address catches every OTHER install on the same machine - a
   * packaged build beside a dev build, or a profile from an earlier run - because each carries its own
   * device id and so passed an id-only check. They advertise the one address this device advertises,
   * and a machine is not its own peer: two unnamed "Off Grid AI Desktop" cards offered themselves for
   * pairing, and every dial refused on a port this machine had already stopped listening on.
   *
   * A wildcard or a loopback address is not an address, so it never makes anything me.
   */
  isSelf(device) {
    if (device.id === this.opts.localDevice.id) return true;
    const mine = this.opts.localDevice.host;
    return isDialableAddress(mine) && device.host === mine;
  }
  /**
   * Does storage hold an eviction this device owes that peer?
   *
   * The engine already knows: an undelivered revocation IS the owed eviction, and it holds them. A
   * host that reads its own pending row answers instead. Either way it is a FACT, asked, never inferred.
   */
  owesEviction(deviceId) {
    if (this.opts.owesEviction) return this.opts.owesEviction(deviceId);
    return (this.opts.engine.listMembershipRevocations?.() ?? []).some(
      (revocation) => revocation.device.id === deviceId && revocation.stage !== "completed" && revocation.dismissedAt === void 0
    );
  }
  /**
   * A roster member's address learned from mesh gossip, not from mDNS. Acted on exactly as a
   * sighting: a saved peer resumes, an unpaired member of this licence joins silently. Networks that
   * drop multicast (offices, guest Wi-Fi) otherwise left two phones that had each paired the computer
   * unable to ever find each other.
   */
  noteAnnounced(device) {
    this.handleFound(device);
  }
  /**
   * The private routes a peer announced. A paired peer that is not connected is healed straight away
   * across all of them, so a device that changed networks is back as soon as anyone hears where it is.
   */
  noteRoutes(deviceId, routes) {
    if (deviceId === this.opts.localDevice.id) return;
    const next = routes.filter(({ host, port }) => host && port > 0).map(({ host, port }) => ({ host, port }));
    if (next.length === 0) return;
    const previous = this.routes.get(deviceId);
    this.routes.set(deviceId, next);
    if (this.opts.engine.isPaired(deviceId)) return;
    if (!this.opts.getSharedSecret(deviceId)) return;
    if (JSON.stringify(previous) === JSON.stringify(next) && this.healing.has(deviceId)) return;
    this.cancelHeal(deviceId);
    this.freshRoutes.add(deviceId);
    this.scheduleHeal(deviceId, 0);
  }
  /** The other addresses to try once `primary` failed, in the order the peer announced them. */
  alternatesFor(primary) {
    const seen = /* @__PURE__ */ new Set([`${primary.host}:${primary.port}`]);
    const known = this.addresses.get(primary.id);
    const candidates = [
      ...known ? [{ host: known.host, port: known.port }] : [],
      ...this.routes.get(primary.id) ?? []
    ];
    const alternates = [];
    for (const { host, port } of candidates) {
      const key = `${host}:${port}`;
      if (seen.has(key)) continue;
      seen.add(key);
      alternates.push({ ...primary, host, port });
    }
    return alternates;
  }
  handleFound(device) {
    if (this.isSelf(device)) return;
    const previous = this.lastSeen.get(device.id);
    const endpointChanged = previous ? !sameEndpoint(previous, device) : true;
    this.lastSeen.set(device.id, device);
    this.addresses.set(device.id, device);
    const waiting = this.awaitingResolution.get(device.id);
    if (waiting) {
      this.awaitingResolution.delete(device.id);
      waiting(device);
    }
    if (!previous || !samePublishedPresence(previous, device)) {
      this.opts.onDiscovered?.(device);
    }
    if (this.scan) this.finishScan("settled");
    this.peerLinks.handle(device.id, { type: "discovered" });
    if (previous && !endpointChanged) return;
    this.cancelHeal(device.id);
    this.connectPresent(device);
  }
  /** Act on the current relationship for a peer whose address is already known. */
  connectPresent(device) {
    if (this.opts.engine.isPaired(device.id)) {
      this.peerLinks.handle(device.id, { type: "authenticated" });
      return;
    }
    if (this.owesEviction(device.id)) {
      this.settleEviction(device);
      return;
    }
    switch (this.peerLinks.actionFor(device.id)) {
      case "wait":
        return;
      case "join":
        this.joinSilently(device);
        return;
      case "resume":
        this.resumeSaved(device);
        return;
    }
  }
  /**
   * Finish a removal the user already made: tell the peer, at the address discovery just reported.
   *
   * The eviction is dialled HERE and nowhere else, because the sighting is the only moment this device
   * knows where the peer lives. The pending row keeps the address the peer had when it was removed, and
   * a peer that has restarted since is on a new port - so retrying from the row alone refused on a
   * socket nobody was listening to, forever. `retry` takes the device it is handed, which is this one.
   */
  settleEviction(device) {
    const retry = this.opts.engine.retryMembershipRevocation;
    if (!retry) return;
    void Promise.resolve(retry.call(this.opts.engine, device)).then(() => void 0).catch((cause) => {
      const error = cause instanceof Error ? cause : new Error(String(cause ?? "unknown"));
      this.opts.onReconnectFailed?.(device, error);
    });
  }
  /** Dial a peer this device holds a believable credential for. */
  resumeSaved(device) {
    const secret = this.opts.getSharedSecret(device.id);
    const membershipId = this.opts.getMembershipId?.(device.id);
    if (!secret) {
      this.peerLinks.handle(device.id, {
        type: "resume_failed",
        reason: "no_stored_credential"
      });
      return;
    }
    this.peerLinks.handle(device.id, { type: "resume_started" });
    Promise.resolve().then(
      () => this.connectSaved({
        device,
        sharedSecret: secret,
        ...membershipId !== void 0 ? { membershipId } : {}
      })
    ).then(() => {
      if (this.opts.engine.isPaired(device.id)) {
        this.joinRetries.delete(device.id);
        this.peerLinks.handle(device.id, { type: "authenticated" });
      }
    }).catch((cause) => {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      this.peerLinks.handle(device.id, {
        type: "resume_failed",
        reason: error.message
      });
      this.opts.onReconnectFailed?.(device, error);
      if (this.peerLinks.actionFor(device.id) === "join") {
        this.joinSilently(this.lastSeen.get(device.id) ?? device);
      } else {
        this.scheduleHeal(device.id, 1);
      }
    });
  }
  /** Pair with no code, for a peer this device has no usable credential for. */
  joinSilently(device) {
    const admit = this.opts.admitSilently;
    if (!admit) return;
    this.peerLinks.handle(device.id, { type: "join_started" });
    void Promise.resolve(admit(device)).then(() => {
      if (this.opts.engine.isPaired(device.id)) {
        this.peerLinks.handle(device.id, { type: "authenticated" });
        this.opts.onSilentJoinSettled?.(device);
        return;
      }
      const link = this.peerLinks.get(device.id);
      const reason = link.reason ?? "silent_join_not_authenticated";
      this.peerLinks.handle(device.id, {
        type: "join_failed",
        reason
      });
      this.opts.onSilentJoinSettled?.(device, new Error(reason));
    }).catch((cause) => {
      const error = cause instanceof Error ? cause : new Error(String(cause ?? "unknown"));
      this.peerLinks.handle(device.id, {
        type: "join_failed",
        reason: error.message
      });
      this.opts.onSilentJoinSettled?.(device, cause ?? error);
      this.retryJoin(device.id);
    });
  }
  /**
   * A join that failed on the network is tried again on the heal schedule. Without this one timeout
   * (the other device still starting, a phone waking) left two licensed devices apart until something
   * announced the address again, which on a network with no mDNS might be never. A refusal does not
   * come here: the resolver returning no authenticator settles in the success branch.
   */
  retryJoin(deviceId) {
    if (this.joinRetryTimers.has(deviceId)) return;
    const attempt = this.joinRetries.get(deviceId) ?? 0;
    this.joinRetries.set(deviceId, attempt + 1);
    const timer = setTimeout(() => {
      this.joinRetryTimers.delete(deviceId);
      const known = this.addresses.get(deviceId);
      if (!known || this.opts.engine.isPaired(deviceId)) {
        this.joinRetries.delete(deviceId);
        return;
      }
      const candidates = [known, ...this.alternatesFor(known)];
      const target = candidates[attempt % candidates.length];
      const device = { ...known, host: target.host, port: target.port };
      if (this.owesEviction(deviceId)) this.joinRetries.delete(deviceId);
      this.connectPresent(device);
    }, reconnectDelayMs(attempt, this.opts.reconnectBackoffMs));
    timer.unref?.();
    this.joinRetryTimers.set(deviceId, timer);
  }
  finishScan(state, error) {
    const active = this.scan;
    const snapshot = {
      state,
      ...active?.snapshot.startedAt ? { startedAt: active.snapshot.startedAt } : {},
      finishedAt: Date.now(),
      ...error ? { error } : {}
    };
    if (state === "settled" || state === "failed") {
      this.lastCompletedAt = snapshot.finishedAt;
      snapshot.lastCompletedAt = this.lastCompletedAt;
    } else if (this.lastCompletedAt) {
      snapshot.lastCompletedAt = this.lastCompletedAt;
    }
    if (active) {
      clearTimeout(active.timer);
      this.scan = void 0;
      active.resolve(snapshot);
    }
    this.transition(snapshot);
    return snapshot;
  }
  transition(snapshot) {
    this.discoveryState = snapshot;
    this.opts.onDiscoveryStateChanged?.({ ...snapshot });
  }
};

// src/record-provenance.ts
function createRecordProvenance(device) {
  return {
    originDeviceId: device.id,
    originDeviceName: device.name
  };
}
function isRecordProvenance(value) {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value;
  return typeof candidate.originDeviceId === "string" && candidate.originDeviceId.length > 0 && candidate.originDeviceId.length <= 256 && typeof candidate.originDeviceName === "string" && candidate.originDeviceName.length > 0 && candidate.originDeviceName.length <= 256;
}

// src/state-contract.ts
var MAX_STATE_OPS_PER_MESSAGE = 1e4;
var STATE_APP_ENVELOPE_RESERVE_BYTES = 4 * 1024;
var MAX_STATE_MESSAGE_BYTES = MAX_MESSAGE_SIZE - STATE_APP_ENVELOPE_RESERVE_BYTES;
var encoder = new TextEncoder();
var OPS_MESSAGE_PREFIX_BYTES = encoder.encode('{"t":"ops","ops":[').byteLength;
var OPS_MESSAGE_SUFFIX_BYTES = encoder.encode("]}").byteLength;
var record4 = (value) => typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
var validId2 = (value, maxLength) => typeof value === "string" && value.length > 0 && value.length <= maxLength;
var encodedJsonBytes = (value) => {
  let json;
  try {
    json = JSON.stringify(value);
  } catch {
    throw new TypeError("state op must be JSON serializable");
  }
  if (json === void 0) {
    throw new TypeError("state op must be JSON serializable");
  }
  return encoder.encode(json).byteLength;
};
var validPositiveClock = (value) => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
var validTimestamp2 = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
var validStateOpIdentity = (op) => validId2(op.opId, 128) && validId2(op.entity, 128) && validId2(op.entityId, 512) && validId2(op.deviceId, 256);
var validStateOpMetadata = (op) => validPositiveClock(op.lamport) && validTimestamp2(op.ts) && (op.provenance === void 0 || isRecordProvenance(op.provenance));
var validStateOpBody = (op) => {
  if (op.kind === "delete") return op.fields === void 0;
  return op.kind === "put" && record4(op.fields) !== null;
};
var stateOpHasPortableShape = (value) => {
  const op = record4(value);
  return op !== null && validStateOpIdentity(op) && validStateOpMetadata(op) && validStateOpBody(op);
};
var stateOpsMessageBytesFrom = (opBytes) => OPS_MESSAGE_PREFIX_BYTES + OPS_MESSAGE_SUFFIX_BYTES + opBytes.reduce((total, bytes, index) => total + bytes + (index > 0 ? 1 : 0), 0);
function stateOpsMessageEncodedBytes(ops) {
  return stateOpsMessageBytesFrom(ops.map(encodedJsonBytes));
}
function stateOpsMessageFits(ops) {
  try {
    return stateOpsMessageEncodedBytes(ops) <= MAX_STATE_MESSAGE_BYTES;
  } catch {
    return false;
  }
}
function isStateSyncOp(value) {
  return stateOpHasPortableShape(value) && stateOpsMessageFits([value]);
}
function assertStateSyncOp(value) {
  if (!stateOpHasPortableShape(value)) {
    throw new TypeError("state op is not portable");
  }
  const bytes = stateOpsMessageEncodedBytes([value]);
  if (bytes > MAX_STATE_MESSAGE_BYTES) {
    throw new RangeError(
      `state op needs ${bytes} bytes; maximum is ${MAX_STATE_MESSAGE_BYTES}`
    );
  }
}
function batchStateSyncOps(ops) {
  const batches = [];
  let batch = [];
  let batchBytes = OPS_MESSAGE_PREFIX_BYTES + OPS_MESSAGE_SUFFIX_BYTES;
  for (const op of ops) {
    assertStateSyncOp(op);
    const opBytes = encodedJsonBytes(op);
    const nextBytes = batchBytes + opBytes + (batch.length > 0 ? 1 : 0);
    if (batch.length >= MAX_STATE_OPS_PER_MESSAGE || nextBytes > MAX_STATE_MESSAGE_BYTES) {
      batches.push(batch);
      batch = [];
      batchBytes = OPS_MESSAGE_PREFIX_BYTES + OPS_MESSAGE_SUFFIX_BYTES;
    }
    batch.push(op);
    batchBytes += opBytes + (batch.length > 1 ? 1 : 0);
  }
  if (batch.length > 0) batches.push(batch);
  return batches;
}

// src/oplog.ts
var import_sha2564 = require("@noble/hashes/sha256");
var import_utils2 = require("@noble/hashes/utils");
function sameStateFields(a, b) {
  if (a === void 0 || b === void 0) return a === b;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.sort().every(
    (key) => key in b && JSON.stringify(a[key]) === JSON.stringify(b[key])
  );
}
function stateSummaryBucket(entityId) {
  let hash = 2166136261;
  for (const byte of new TextEncoder().encode(entityId)) {
    hash = Math.imul(hash ^ byte, 16777619);
  }
  return (hash & 63).toString(16).padStart(2, "0");
}
var REMOVE_WINS_ENTITIES = ["message"];
function wins(a, b) {
  if (a.lamport !== b.lamport) return a.lamport > b.lamport;
  if (a.deviceId !== b.deviceId) return a.deviceId > b.deviceId;
  return a.opId > b.opId;
}
function winsWithRemoveWins(a, b) {
  if (a.kind !== b.kind) return a.kind === "delete";
  return wins(a, b);
}
function createdBefore(a, b) {
  if (a.lamport !== b.lamport) return a.lamport < b.lamport;
  if (a.deviceId !== b.deviceId) return a.deviceId < b.deviceId;
  return a.opId < b.opId;
}
var OpLog = class {
  constructor(opts) {
    this.opts = opts;
    this.removeWins = new Set(
      opts.removeWinsEntities ?? REMOVE_WINS_ENTITIES
    );
    for (const [entity, vector] of Object.entries(
      opts.persistedEntityVersionVector ?? {}
    )) {
      this.seenByEntity[entity] = { ...vector };
      for (const lamport of Object.values(vector)) {
        if (lamport > this.clock) this.clock = lamport;
      }
    }
    for (const op of opts.persisted ?? []) {
      this.ops.set(op.opId, op);
      this.noteWinner(op);
      this.noteSeen(op);
      if (op.lamport > this.clock) this.clock = op.lamport;
    }
  }
  ops = /* @__PURE__ */ new Map();
  // opId -> op
  winnerByRecord = /* @__PURE__ */ new Map();
  clock = 0;
  removeWins;
  seenByEntity = {};
  /** Per-device highest lamport — what we tell a peer we already have. */
  versionVector() {
    const vv = {};
    for (const vector of Object.values(this.seenByEntity)) {
      for (const [deviceId, lamport] of Object.entries(vector)) {
        if (!(deviceId in vv) || lamport > vv[deviceId]) vv[deviceId] = lamport;
      }
    }
    return vv;
  }
  /** Per-entity version vectors used when hosts filter categories for privacy. */
  entityVersionVector() {
    return Object.fromEntries(
      Object.entries(this.seenByEntity).map(([entity, vector]) => [
        entity,
        { ...vector }
      ])
    );
  }
  /** Ops the peer (described by their version vector) hasn't seen yet. */
  opsSince(peerVV) {
    const out = [];
    for (const op of this.ops.values()) {
      if (op.lamport > (peerVV[op.deviceId] ?? 0)) out.push(op);
    }
    return out.sort((a, b) => a.lamport - b.lamport);
  }
  /** Ops missing from entity-scoped watermarks. */
  opsSinceEntities(peerVV) {
    const out = [];
    for (const op of this.ops.values()) {
      if (op.lamport > (peerVV[op.entity]?.[op.deviceId] ?? 0)) out.push(op);
    }
    return out.sort((a, b) => a.lamport - b.lamport);
  }
  /** Whether this exact operation is already in the durable log. */
  has(opId) {
    return this.ops.has(opId);
  }
  /** Whether this logical record has any persisted history, including a tombstone. */
  hasHistory(entity, entityId) {
    for (const op of this.ops.values()) {
      if (op.entity === entity && op.entityId === entityId) return true;
    }
    return false;
  }
  /**
   * Every logical record this log holds for one entity.
   *
   * The durable answer to "which files does this device know about", which nothing in memory can give
   * after a restart. Exposed as ids only: the caller asks for the ones it cares about, so a sweep over
   * every record's fields is never the price of finding the two that are still waiting.
   */
  entityIds(entity) {
    const ids = /* @__PURE__ */ new Set();
    for (const op of this.ops.values()) {
      if (op.entity === entity) ids.add(op.entityId);
    }
    return [...ids];
  }
  /**
   * Does op A beat op B for their record?
   *
   * THE single answer, shared by winner selection and compaction. Compaction keeps exactly the
   * winner, so asking this question two different ways would let it drop a tombstone and keep the
   * put underneath it - resurrecting, on disk, the record the user deleted.
   */
  beats(a, b) {
    return this.removeWins.has(a.entity) ? winsWithRemoveWins(a, b) : wins(a, b);
  }
  /** Current winning op for one logical record, used for exact destination-gated replay. */
  winningOp(entity, entityId) {
    const winner = this.winnerByRecord.get(recordKey(entity, entityId));
    return winner ? copyOp(winner) : void 0;
  }
  /** The device that wrote one record's current winner, without reading its payload from disk. */
  winningOpDevice(entity, entityId) {
    return this.winnerByRecord.get(recordKey(entity, entityId))?.deviceId;
  }
  /** Current winners for selected entities, including tombstones. */
  winningOps(entities) {
    return [...this.winnerByRecord.values()].filter((winner) => entities.has(winner.entity)).map(copyOp);
  }
  /** Opaque winner identities for pull-based catch-up, without copying record fields. */
  winningOpIdentities(include = () => true) {
    return [...this.winnerByRecord.values()].filter(include).map(({ entity, entityId, opId }) => ({ entity, entityId, opId }));
  }
  /** Mobile builds a large inventory without monopolizing its UI JavaScript thread. */
  async winningOpIdentitiesYielding(include, yieldToHost) {
    const identities = [];
    let inspected = 0;
    for (const op of this.winnerByRecord.values()) {
      if (include(op)) identities.push({ entity: op.entity, entityId: op.entityId, opId: op.opId });
      if (++inspected % 64 === 0) await yieldToHost();
    }
    return identities;
  }
  /** A compact inventory that can reveal a missing record below a version watermark. */
  entityStateSummary(entities, include = () => true) {
    const identities = /* @__PURE__ */ new Map();
    const bucketIdentities = /* @__PURE__ */ new Map();
    for (const op of this.winnerByRecord.values()) {
      if (!entities.has(op.entity) || !include(op)) continue;
      const key = `${op.entity}\0${op.deviceId}`;
      const values = identities.get(key) ?? [];
      const identity = `${op.entityId}\0${op.opId}`;
      values.push(identity);
      identities.set(key, values);
      const buckets = bucketIdentities.get(key) ?? /* @__PURE__ */ new Map();
      const bucket = stateSummaryBucket(op.entityId);
      const bucketValues = buckets.get(bucket) ?? [];
      bucketValues.push(identity);
      buckets.set(bucket, bucketValues);
      bucketIdentities.set(key, buckets);
    }
    const summary = {};
    for (const [key, values] of identities) {
      const [entity, deviceId] = key.split("\0");
      values.sort();
      const buckets = Object.fromEntries(
        [...bucketIdentities.get(key) ?? []].map(([bucket, bucketValues]) => {
          bucketValues.sort();
          return [bucket, {
            count: bucketValues.length,
            digest: (0, import_utils2.bytesToHex)((0, import_sha2564.sha256)(new TextEncoder().encode(bucketValues.join("\n"))))
          }];
        })
      );
      (summary[entity] ??= {})[deviceId] = {
        count: values.length,
        digest: (0, import_utils2.bytesToHex)((0, import_sha2564.sha256)(new TextEncoder().encode(values.join("\n")))),
        buckets
      };
    }
    return summary;
  }
  /** Same cryptographic summary as above, computed in frame-sized pieces on Mobile. */
  async entityStateSummaryYielding(entities, include, yieldToHost) {
    const identities = /* @__PURE__ */ new Map();
    const bucketIdentities = /* @__PURE__ */ new Map();
    let inspected = 0;
    for (const op of this.winnerByRecord.values()) {
      if (entities.has(op.entity) && include(op)) {
        const key = `${op.entity}\0${op.deviceId}`;
        const identity = `${op.entityId}\0${op.opId}`;
        const values = identities.get(key) ?? [];
        values.push(identity);
        identities.set(key, values);
        const buckets = bucketIdentities.get(key) ?? /* @__PURE__ */ new Map();
        const bucket = stateSummaryBucket(op.entityId);
        const bucketValues = buckets.get(bucket) ?? [];
        bucketValues.push(identity);
        buckets.set(bucket, bucketValues);
        bucketIdentities.set(key, buckets);
      }
      if (++inspected % 64 === 0) await yieldToHost();
    }
    const summary = {};
    for (const [key, values] of identities) {
      const [entity, deviceId] = key.split("\0");
      values.sort();
      const buckets = {};
      for (const [bucket, bucketValues] of bucketIdentities.get(key) ?? []) {
        bucketValues.sort();
        buckets[bucket] = {
          count: bucketValues.length,
          digest: await yieldingStateDigest(bucketValues, yieldToHost)
        };
      }
      (summary[entity] ??= {})[deviceId] = {
        count: values.length,
        digest: await yieldingStateDigest(values, yieldToHost),
        buckets
      };
    }
    return summary;
  }
  /**
   * Replay the current winner for every persisted logical record.
   *
   * Hosts call this after their materializer dependencies are ready. Version vectors deliberately
   * retain persisted ops across restart, so replay must also come from this owner; otherwise an
   * ephemeral materializer cannot recover and peers correctly decline to resend already-seen ops.
   */
  rematerializeAll() {
    let count = 0;
    for (const [entity, entityId] of this.rematerializationPlan()) {
      if (this.rematerialize(entity, entityId)) count += 1;
    }
    return count;
  }
  /**
   * WHICH records a replay would touch, without touching them.
   *
   * Exposed so a host can drive the replay itself - in batches, yielding between them - instead of
   * being handed one synchronous loop. On device that loop blocked the JS thread for 11 seconds over
   * 1,752 records and the app was killed mid-way through it: no frames, no timers, and the allocator
   * never got a chance to catch up.
   *
   * This owner still decides WHAT is replayed and in what order; the host decides WHEN to yield.
   */
  rematerializationPlan() {
    const records = /* @__PURE__ */ new Map();
    for (const op of this.ops.values()) {
      const ids = records.get(op.entity) ?? /* @__PURE__ */ new Set();
      ids.add(op.entityId);
      records.set(op.entity, ids);
    }
    const plan = [];
    for (const [entity, entityIds] of records) {
      for (const entityId of entityIds) plan.push([entity, entityId]);
    }
    return plan;
  }
  /** Replay ONE record. The unit a host batches; see rematerializationPlan. */
  rematerializeRecord(entity, entityId) {
    return this.rematerialize(entity, entityId);
  }
  /**
   * Checkpoint a winner after an external owner proves that its durable state is present.
   *
   * External materializers can finish asynchronously, so dispatching their callback is not proof.
   * The owner must retain the applied op id with its durable result and present that exact id here.
   */
  checkpointMaterializedRecord(entity, entityId, appliedOpId) {
    const winner = this.winnerByRecord.get(recordKey(entity, entityId));
    if (!winner || winner.opId !== appliedOpId || this.opts.hasAppliedWinner?.(winner)) {
      return false;
    }
    this.opts.markAppliedWinner?.(winner);
    return true;
  }
  /**
   * Record a LOCAL change. Returns the op (caller broadcasts it to peers).
   *
   * A put that says exactly what is already recorded is NOT a change, and writing one anyway is how
   * this log grew to 23,000 entries for a few hundred records - one image had 32 ops of which 2 said
   * anything different. Callers are allowed to be eager: re-announcing every shared file after a
   * preference is saved is a reasonable thing for a caller to want, and it stops manufacturing history
   * here rather than each caller having to remember not to.
   *
   * The already-recorded op is returned, so a caller that broadcasts it still helps any peer that has
   * not seen it - version vectors decide that, and peers drop what they already hold by op id.
   */
  record(entity, entityId, kind, fields) {
    const held = this.winnerByRecord.get(recordKey(entity, entityId));
    if (kind === "delete" && held?.kind === "delete" && this.removeWins.has(entity)) return copyOp(held);
    if (kind === "put" && fields) {
      if (held?.kind === "put") {
        const current = copyOp(held);
        if (sameStateFields(current.fields, fields)) return current;
      }
    }
    const op = {
      opId: this.opts.uuid(),
      entity,
      entityId,
      kind,
      fields: kind === "put" ? fields : void 0,
      lamport: this.clock + 1,
      deviceId: this.opts.deviceId,
      ts: this.opts.now(),
      provenance: this.provenanceFor(entity, entityId)
    };
    assertStateSyncOp(op);
    this.clock = op.lamport;
    this.ops.set(op.opId, op);
    this.noteWinner(op);
    this.noteSeen(op);
    this.keepStored(op, this.opts.persist?.(op));
    this.rematerialize(entity, entityId);
    return op;
  }
  /** Merge REMOTE ops. Returns those newly accepted (unseen), for chaining. */
  ingest(incoming) {
    const accepted = [];
    const touched = /* @__PURE__ */ new Set();
    for (const op of incoming) {
      if (this.ops.has(op.opId)) continue;
      this.ops.set(op.opId, op);
      this.noteWinner(op);
      this.noteSeen(op);
      if (op.lamport > this.clock) this.clock = op.lamport;
      this.keepStored(op, this.opts.persist?.(op));
      accepted.push(op);
      touched.add(`${op.entity}\0${op.entityId}`);
    }
    for (const key of touched) {
      const [entity, entityId] = key.split("\0");
      try {
        this.rematerialize(entity, entityId);
      } catch (error) {
        const winner = this.winnerByRecord.get(recordKey(entity, entityId));
        if (winner) this.opts.onMaterializeError?.(winner, error);
      }
    }
    return accepted;
  }
  noteSeen(op) {
    if (op.entity === "__proto__" || op.entity === "constructor" || op.entity === "prototype") return;
    if (op.deviceId === "__proto__" || op.deviceId === "constructor" || op.deviceId === "prototype") return;
    const vector = this.seenByEntity[op.entity] ??= /* @__PURE__ */ Object.create(null);
    if ((vector[op.deviceId] ?? 0) < op.lamport) vector[op.deviceId] = op.lamport;
  }
  /**
   * A host's persist may hand back the stored op (payload read from disk on use): keep that in place
   * of the in-memory one. Existing callbacks can return a row count or a driver result, and only the
   * same operation may replace it; persistence never changes its identity.
   */
  keepStored(op, result) {
    if (!result || typeof result !== "object") return;
    const stored = result;
    const same = stored.opId === op.opId && stored.entity === op.entity && stored.entityId === op.entityId && stored.kind === op.kind && stored.lamport === op.lamport && stored.deviceId === op.deviceId && stored.ts === op.ts;
    if (!same || stored === op || this.ops.get(op.opId) !== op) return;
    this.ops.set(op.opId, stored);
    const key = recordKey(op.entity, op.entityId);
    if (this.winnerByRecord.get(key) === op) this.winnerByRecord.set(key, stored);
  }
  noteWinner(op) {
    const key = recordKey(op.entity, op.entityId);
    const current = this.winnerByRecord.get(key);
    if (!current || this.beats(op, current)) this.winnerByRecord.set(key, op);
  }
  /** Recompute the winning op for one record and push it to the materializer. */
  rematerialize(entity, entityId) {
    const held = this.winnerByRecord.get(recordKey(entity, entityId));
    if (!held || this.opts.hasAppliedWinner?.(held)) return false;
    const winner = copyOp(held);
    const provenance = this.provenanceFor(entity, entityId);
    const applied = winner.kind === "delete" ? this.opts.materializer.remove(entity, entityId, provenance, winner) : this.opts.materializer.put(
      entity,
      entityId,
      winner.fields ?? {},
      provenance,
      winner
    );
    if (applied === false) return false;
    this.opts.markAppliedWinner?.(winner);
    return true;
  }
  /**
   * Resolve immutable creation provenance independently of the latest LWW mutation.
   *
   * All new ops copy the first provenance. For a legacy record, fall back to the device that
   * authored its earliest retained op so a later editor is never silently relabelled as creator.
   */
  provenanceFor(entity, entityId) {
    const current = this.winnerByRecord.get(recordKey(entity, entityId));
    if (current?.provenance) return current.provenance;
    let earliest;
    let earliestWithProvenance;
    for (const op of this.ops.values()) {
      if (op.entity !== entity || op.entityId !== entityId) continue;
      if (!earliest || createdBefore(op, earliest)) earliest = op;
      if (isRecordProvenance(op.provenance) && (!earliestWithProvenance || createdBefore(op, earliestWithProvenance))) {
        earliestWithProvenance = op;
      }
    }
    if (earliestWithProvenance?.provenance)
      return earliestWithProvenance.provenance;
    if (earliest) {
      return {
        originDeviceId: earliest.deviceId,
        originDeviceName: earliest.deviceId
      };
    }
    return createRecordProvenance({
      id: this.opts.deviceId,
      name: this.opts.getDeviceName?.() || this.opts.deviceName || this.opts.deviceId
    });
  }
  /** Total ops held (diagnostics). */
  size() {
    return this.ops.size;
  }
  /**
   * Forget remote records that this host has not materialized.
   *
   * Some external entities use the op-log only as a destination-gated control plane. Their sender
   * owns retry state; a receiver owns a durable record only after it has the related bytes. Keeping a
   * control with no local materialization makes the receiver invent a second queue during startup
   * replay. The host supplies the ids it can actually materialize, while this owner supplies record
   * provenance and removes the complete history without duplicating either rule in a platform.
   */
  forgetUnmaterializedRemoteRecords(entity, materializedEntityIds) {
    const entityIds = /* @__PURE__ */ new Set();
    for (const op of this.ops.values()) {
      if (op.entity === entity) entityIds.add(op.entityId);
    }
    const forgottenEntityIds = /* @__PURE__ */ new Set();
    for (const entityId of entityIds) {
      if (materializedEntityIds.has(entityId)) continue;
      if (this.provenanceFor(entity, entityId).originDeviceId === this.opts.deviceId)
        continue;
      forgottenEntityIds.add(entityId);
    }
    if (forgottenEntityIds.size === 0) return { records: 0, ops: 0 };
    const opIds = [];
    for (const [opId, op] of this.ops) {
      if (op.entity === entity && forgottenEntityIds.has(op.entityId)) {
        opIds.push(opId);
      }
    }
    for (const opId of opIds) this.ops.delete(opId);
    for (const entityId of forgottenEntityIds) {
      this.winnerByRecord.delete(recordKey(entity, entityId));
    }
    this.opts.forget?.(opIds);
    return { records: forgottenEntityIds.size, ops: opIds.length };
  }
};
async function yieldingStateDigest(sortedIdentities, yieldToHost) {
  const bytes = new TextEncoder().encode(sortedIdentities.join("\n"));
  const hash = import_sha2564.sha256.create();
  for (let offset = 0; offset < bytes.length; offset += 1024) {
    hash.update(bytes.subarray(offset, offset + 1024));
    await yieldToHost();
  }
  return (0, import_utils2.bytesToHex)(hash.digest());
}
function copyOp(op) {
  const copy = {};
  let fields;
  let payloadRead = false;
  for (const key of Object.keys(op)) {
    if (key === "fields") {
      fields = op.fields;
      payloadRead = true;
      copy.fields = void 0;
    } else {
      copy[key] = op[key];
    }
  }
  if (!payloadRead) fields = op.fields;
  copy.fields = fields ? { ...fields } : void 0;
  return copy;
}
function recordKey(entity, entityId) {
  return `${entity}\0${entityId}`;
}

// src/op-store-sqlite.ts
var DELETE_CHUNK = 500;
var SCHEMA = `
  CREATE TABLE IF NOT EXISTS sync_ops (
    op_id TEXT PRIMARY KEY,
    entity TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    fields TEXT,
    lamport INTEGER NOT NULL,
    device_id TEXT NOT NULL,
    ts INTEGER NOT NULL,
    provenance TEXT
  );
  CREATE INDEX IF NOT EXISTS sync_ops_entity ON sync_ops (entity, entity_id);
  CREATE TABLE IF NOT EXISTS sync_applied_winners (
    entity TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    op_id TEXT NOT NULL,
    PRIMARY KEY (entity, entity_id)
  );
  CREATE TABLE IF NOT EXISTS sync_op_watermarks (
    entity TEXT NOT NULL,
    device_id TEXT NOT NULL,
    lamport INTEGER NOT NULL,
    PRIMARY KEY (entity, device_id)
  );
`;
function migrateOpStore(driver) {
  driver.exec(SCHEMA);
  driver.exec(`
    INSERT INTO sync_op_watermarks (entity, device_id, lamport)
    SELECT entity, device_id, MAX(lamport)
      FROM sync_ops
     GROUP BY entity, device_id
    ON CONFLICT(entity, device_id) DO UPDATE SET
      lamport = MAX(sync_op_watermarks.lamport, excluded.lamport);
  `);
  const columns = driver.all("PRAGMA table_info(sync_ops)");
  if (columns.length > 0 && !columns.some(({ name }) => name === "provenance")) {
    driver.exec("ALTER TABLE sync_ops ADD COLUMN provenance TEXT");
  }
  driver.exec(`
    CREATE INDEX IF NOT EXISTS sync_ops_winner ON sync_ops
      (entity, entity_id, lamport DESC, device_id DESC, op_id DESC, kind, ts, provenance);
    CREATE INDEX IF NOT EXISTS sync_applied_winners_op ON sync_applied_winners (op_id);
  `);
}
var rowToOp = (row) => {
  const provenance = row.provenance ? JSON.parse(row.provenance) : void 0;
  return {
    opId: row.op_id,
    entity: row.entity,
    entityId: row.entity_id,
    kind: row.kind === "delete" ? "delete" : "put",
    ...row.fields ? { fields: JSON.parse(row.fields) } : {},
    lamport: Number(row.lamport),
    deviceId: row.device_id,
    ts: Number(row.ts),
    // Validated, not trusted: a row written by an older build may carry a shape this one does not
    // recognise, and a bad provenance must not take the whole log's load down with it.
    ...isRecordProvenance(provenance) ? { provenance } : {}
  };
};
function loadOps(driver, options = {}) {
  return driver.all(
    `SELECT op_id, entity, entity_id, kind, ${options.lazyFields ? "NULL AS fields" : "fields"}, lamport, device_id, ts, provenance
         FROM sync_ops ORDER BY lamport ASC, op_id ASC`
  ).map((row) => {
    const op = rowToOp(row);
    return options.lazyFields ? storedOp(driver, op) : op;
  });
}
function storedOp(driver, op) {
  if (op.kind === "delete") return op;
  const { fields: _fields, ...metadata } = op;
  return {
    ...metadata,
    get fields() {
      const [row] = driver.all(
        "SELECT fields FROM sync_ops WHERE op_id = ?",
        [metadata.opId]
      );
      return row?.fields ? JSON.parse(row.fields) : void 0;
    }
  };
}
function loadWinningOps(driver, options = {}) {
  const removeWinsPlaceholders = REMOVE_WINS_ENTITIES.map(() => "?").join(", ");
  return driver.all(
    `WITH ranked AS (
         SELECT op_id, entity, entity_id, kind, ${options.lazyFields ? "NULL AS fields" : "fields"}, lamport, device_id, ts, provenance,
                ROW_NUMBER() OVER (
                  PARTITION BY entity, entity_id
                  ORDER BY
                    CASE
                      WHEN entity IN (${removeWinsPlaceholders}) AND kind = 'delete' THEN 1
                      ELSE 0
                    END DESC,
                    lamport DESC,
                    device_id DESC,
                    op_id DESC
                ) AS winner_rank
           FROM sync_ops
       )
       SELECT op_id, entity, entity_id, kind, fields, lamport, device_id, ts, provenance
         FROM ranked
        WHERE winner_rank = 1
        ORDER BY lamport ASC, op_id ASC`,
    REMOVE_WINS_ENTITIES
  ).map((row) => {
    const op = rowToOp(row);
    return options.lazyFields ? storedOp(driver, op) : op;
  });
}
function persistOp(driver, op, options = {}) {
  driver.run(
    `INSERT OR IGNORE INTO sync_ops
       (op_id, entity, entity_id, kind, fields, lamport, device_id, ts, provenance)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      op.opId,
      op.entity,
      op.entityId,
      op.kind,
      op.fields ? JSON.stringify(op.fields) : null,
      op.lamport,
      op.deviceId,
      op.ts,
      op.provenance ? JSON.stringify(op.provenance) : null
    ]
  );
  driver.run(
    `INSERT INTO sync_op_watermarks (entity, device_id, lamport)
     VALUES (?, ?, ?)
     ON CONFLICT(entity, device_id) DO UPDATE SET
       lamport = MAX(sync_op_watermarks.lamport, excluded.lamport)`,
    [op.entity, op.deviceId, op.lamport]
  );
  if (options.lazyFields) return storedOp(driver, op);
}
function loadOpWatermarks(driver) {
  const rows = driver.all("SELECT entity, device_id, lamport FROM sync_op_watermarks");
  const watermarks = {};
  for (const row of rows) {
    (watermarks[row.entity] ??= {})[row.device_id] = Number(row.lamport);
  }
  return watermarks;
}
function createAppliedWinnerCheckpointStore(driver) {
  const key = (entity, entityId) => `${entity}\0${entityId}`;
  const held = new Map(
    driver.all(
      "SELECT entity, entity_id, op_id FROM sync_applied_winners"
    ).map((row) => [key(row.entity, row.entity_id), row.op_id])
  );
  return {
    has: (op) => held.get(key(op.entity, op.entityId)) === op.opId,
    mark: (op) => {
      driver.run(
        `INSERT INTO sync_applied_winners (entity, entity_id, op_id)
         VALUES (?, ?, ?)
         ON CONFLICT(entity, entity_id) DO UPDATE SET op_id = excluded.op_id`,
        [op.entity, op.entityId, op.opId]
      );
      held.set(key(op.entity, op.entityId), op.opId);
    }
  };
}
function forgetOps(driver, opIds) {
  for (let at = 0; at < opIds.length; at += DELETE_CHUNK) {
    const batch = opIds.slice(at, at + DELETE_CHUNK);
    driver.run(
      `DELETE FROM sync_ops WHERE op_id IN (${batch.map(() => "?").join(",")})`,
      batch
    );
    driver.run(
      `DELETE FROM sync_applied_winners WHERE op_id IN (${batch.map(() => "?").join(",")})`,
      batch
    );
  }
}
function countOps(driver) {
  const rows = driver.all(
    "SELECT COUNT(*) AS n FROM sync_ops"
  );
  return Number(rows[0]?.n ?? 0);
}

// src/op-store-migration.ts
function migrateOpsIntoSqlite(driver, legacyOps) {
  migrateOpStore(driver);
  const existing = countOps(driver);
  for (const op of legacyOps) {
    persistOp(driver, op);
  }
  const total = countOps(driver);
  return {
    found: legacyOps.length,
    existing,
    total,
    migrated: total > existing
  };
}

// src/state-sync.ts
var SUMMARY_REPAIR_ENTITIES = /* @__PURE__ */ new Set(["project", "conversation", "message"]);
var MAX_REPAIR_RECORDS_PER_MESSAGE = 512;
var StateSync = class {
  constructor(opts) {
    this.opts = opts;
    this.entityRank = new Map(
      (opts.entityOrder ?? []).map((entity, index) => [entity, index])
    );
  }
  entityRank;
  pendingBackfill = /* @__PURE__ */ new Map();
  scheduledBackfill = /* @__PURE__ */ new Set();
  deferredInventory = /* @__PURE__ */ new Map();
  pullPeers = /* @__PURE__ */ new Set();
  /**
   * Exact delivery state for destination-gated record sends.
   *
   * Aggregate vectors cannot represent an intentionally withheld record followed by a later record
   * from the same entity and origin. This session-local map therefore tracks only `sendRecord`
   * deliveries, by logical record, and only after the receiver acknowledges the exact op id.
   */
  explicitDeliveries = /* @__PURE__ */ new Map();
  /** A peer connected: advertise our version vector so it can backfill us; we
   *  backfill it when its own `have` arrives. */
  onConnect(deviceId) {
    this.explicitDeliveries.delete(deviceId);
    this.deferredInventory.delete(deviceId);
    this.advertise(deviceId, this.opts.deferInventoryEntities);
  }
  advertise(deviceId, deferInventory = []) {
    if (this.opts.yieldToHost && this.opts.oplog.size() >= 256) {
      void this.advertiseYielding(deviceId, deferInventory).catch((error) => {
        this.opts.log?.(`[StateSync] have preparation failed to=${short(deviceId)}: ${String(error)}`);
      });
      return;
    }
    const startedAt = Date.now();
    const entityVv = this.opts.oplog.entityVersionVector();
    const vectorMs = Date.now() - startedAt;
    const records = this.advertisedRecords(deviceId);
    const recordsMs = Date.now() - startedAt - vectorMs;
    this.opts.log?.(
      `[StateSync] advertising to=${short(deviceId)} entities=${Object.keys(entityVv).length}`
    );
    const stateSummary = this.advertisedSummary(deviceId, records);
    this.opts.log?.(`[StateSync] prepared have to=${short(deviceId)} ms=${Date.now() - startedAt} vectorMs=${vectorMs} recordsMs=${recordsMs} summaryMs=${Date.now() - startedAt - vectorMs - recordsMs}`);
    this.opts.send(deviceId, {
      t: "have",
      vv: this.opts.oplog.versionVector(),
      entityVv,
      stateSummary,
      exactRepair: true,
      deferInventory: [...deferInventory],
      // Updated peers exchange winner identities first. A legacy peer ignores this field and
      // continues its existing push catch-up, so mixed-version meshes still converge.
      pullCatchup: true
    });
  }
  async advertiseYielding(deviceId, deferInventory) {
    const startedAt = Date.now();
    const yieldCurrent = this.opts.yieldToHost;
    this.opts.log?.(`[StateSync] preparing have to=${short(deviceId)} yielding=yes`);
    const entityVv = this.opts.oplog.entityVersionVector();
    const records = await this.advertisedRecordsYielding(deviceId, yieldCurrent);
    const stateSummary = await this.advertisedSummaryYielding(deviceId, records, yieldCurrent);
    this.opts.log?.(`[StateSync] prepared have to=${short(deviceId)} ms=${Date.now() - startedAt} yielding=yes`);
    this.opts.send(deviceId, {
      t: "have",
      vv: this.opts.oplog.versionVector(),
      entityVv,
      stateSummary,
      exactRepair: true,
      deferInventory: [...deferInventory],
      pullCatchup: true
    });
  }
  /** Ask an already-connected peer to advertise its current entity watermarks again. */
  requestSync(deviceId) {
    this.opts.send(deviceId, { t: "sync_request" });
  }
  supportsPullCatchup(deviceId) {
    return this.pullPeers.has(deviceId);
  }
  /** Fetch identities previously advertised by a peer when their owning surface needs them. */
  requestDeferredRecords(deviceId, wants) {
    const deferred2 = this.deferredInventory.get(deviceId);
    if (!deferred2) {
      this.advertise(deviceId);
      return;
    }
    const selected = [];
    for (const [key, record8] of deferred2) {
      if (!wants(record8)) continue;
      selected.push(record8);
      deferred2.delete(key);
    }
    for (const records of chunkItems(selected, MAX_REPAIR_RECORDS_PER_MESSAGE)) {
      this.opts.send(deviceId, { t: "repair_request", records });
    }
  }
  /**
   * Replay one winning logical record without consulting aggregate version-vector watermarks.
   *
   * Per-destination consent can intentionally withhold one record while later records advance the
   * same entity vector. Exact replay closes that hole once the record becomes eligible.
   */
  sendRecord(deviceId, entity, entityId) {
    const winner = this.opts.oplog.winningOp(entity, entityId);
    if (!winner) return false;
    const recordKey2 = logicalRecordKey(entity, entityId);
    const deliveries = this.explicitDeliveries.get(deviceId);
    const delivery = deliveries?.get(recordKey2);
    if (delivery?.opId === winner.opId && delivery.acknowledged) return false;
    const nextDeliveries = deliveries ?? /* @__PURE__ */ new Map();
    nextDeliveries.set(recordKey2, {
      opId: winner.opId,
      acknowledged: false
    });
    this.explicitDeliveries.set(deviceId, nextDeliveries);
    this.opts.send(deviceId, { t: "ops", ops: [winner] });
    return true;
  }
  /** Inbound message on the 'state' channel from a paired peer. */
  onMessage(deviceId, data) {
    const msg = validStateMessage(data);
    if (!msg) {
      this.opts.log?.(`[StateSync] dropped a malformed message from ${short(deviceId)}`);
      return;
    }
    if (msg.t === "have") {
      if (!msg.pullCatchup) this.pullPeers.delete(deviceId);
      if (msg.pullCatchup) {
        if (this.opts.yieldToHost && this.opts.oplog.size() >= 256) {
          this.pullPeers.add(deviceId);
          void this.sendPullInventoryYielding(deviceId, msg).catch((error) => {
            this.opts.log?.(`[StateSync] inventory preparation failed to=${short(deviceId)}: ${String(error)}`);
          });
          return;
        }
        const startedAt = Date.now();
        this.pullPeers.add(deviceId);
        const afterKnownEntities = this.entityRank.size;
        const deferredEntities = new Set(msg.deferInventory ?? []);
        const records = this.advertisedRecords(deviceId).filter((record8) => !deferredEntities.has(record8.entity)).sort(
          (left, right) => (this.entityRank.get(left.entity) ?? afterKnownEntities) - (this.entityRank.get(right.entity) ?? afterKnownEntities)
        );
        const localSummary = this.advertisedSummary(deviceId, records);
        const missing2 = records.filter((record8) => {
          const winnerDevice = this.opts.oplog.winningOpDevice(record8.entity, record8.entityId);
          if (!winnerDevice) return false;
          const local = localSummary[record8.entity]?.[winnerDevice];
          const peer = msg.stateSummary?.[record8.entity]?.[winnerDevice];
          if (sameSummaryCoordinate(local, peer)) return false;
          const bucket = stateSummaryBucket(record8.entityId);
          return !sameSummaryCoordinate(local?.buckets?.[bucket], peer?.buckets?.[bucket]);
        });
        this.opts.log?.(
          `[StateSync] inventory to=${short(deviceId)} records=${missing2.length} total=${records.length} ms=${Date.now() - startedAt} ${entityCounts(missing2)}`
        );
        this.sendRepairInventory(deviceId, missing2);
        return;
      }
      const watermarkMissing = msg.entityVv ? this.opts.oplog.opsSinceEntities(msg.entityVv) : this.opts.oplog.opsSince(msg.vv);
      const repairWinners = msg.stateSummary ? this.summaryRepairWinners(msg.stateSummary) : [];
      const repair = msg.exactRepair ? [] : repairWinners;
      const seen = /* @__PURE__ */ new Set();
      const missing = this.orderOps(
        [...watermarkMissing, ...repair].filter((op) => {
          if (seen.has(op.opId)) return false;
          seen.add(op.opId);
          return true;
        })
      );
      this.opts.log?.(
        `[StateSync] have from=${short(deviceId)} entityScoped=${msg.entityVv ? "yes" : "no"} backfilling=${missing.length} repairing=${repair.length} inventory=${msg.exactRepair ? repairWinners.length : 0}`
      );
      const batches = chunkOps(missing, this.opts.backfillBatchSize).flatMap(batchStateSyncOps);
      this.sendBackfill(deviceId, batches);
      if (msg.exactRepair) {
        this.sendRepairInventory(
          deviceId,
          repairWinners.map(({ entity, entityId, opId }) => ({ entity, entityId, opId }))
        );
      }
    } else if (msg.t === "ops") {
      const ordered = this.orderOps(msg.ops);
      const admitted = [];
      const applied = [];
      for (const op of ordered) {
        if (this.opts.oplog.has(op.opId)) {
          admitted.push(op);
          continue;
        }
        const accepted = this.opts.acceptInboundOp?.(
          op,
          this.opts.oplog.winningOp(op.entity, op.entityId),
          (entity, entityId) => this.opts.oplog.winningOp(entity, entityId)
        ) ?? true;
        if (!accepted) continue;
        admitted.push(op);
        applied.push(...this.opts.oplog.ingest([op]));
      }
      this.opts.log?.(
        `[StateSync] ops from=${short(deviceId)} received=${msg.ops.length} refused=${ordered.length - admitted.length} applied=${applied.length} ${entityCounts(msg.ops)}`
      );
      if (admitted.length > 0) {
        this.opts.send(deviceId, {
          t: "ops_ack",
          opIds: admitted.map(({ opId }) => opId)
        });
      }
      if (msg.progress) {
        this.opts.onCatchupProgress?.(msg.progress);
      }
    } else if (msg.t === "ops_ack") {
      const deliveries = this.explicitDeliveries.get(deviceId);
      if (!deliveries) return;
      const acknowledged = new Set(msg.opIds);
      for (const delivery of deliveries.values()) {
        if (acknowledged.has(delivery.opId)) delivery.acknowledged = true;
      }
    } else if (msg.t === "repair_inventory") {
      const missing = msg.records.filter((record8) => !this.opts.oplog.has(record8.opId));
      const immediate = missing.filter((record8) => {
        if (this.opts.shouldRequestRecord?.(record8) ?? true) return true;
        const deferred2 = this.deferredInventory.get(deviceId) ?? /* @__PURE__ */ new Map();
        deferred2.set(logicalRecordKey(record8.entity, record8.entityId), record8);
        this.deferredInventory.set(deviceId, deferred2);
        return false;
      });
      this.opts.log?.(
        `[StateSync] repair inventory from=${short(deviceId)} records=${msg.records.length} requesting=${immediate.length} deferred=${missing.length - immediate.length}`
      );
      if (immediate.length > 0) {
        this.opts.send(deviceId, { t: "repair_request", records: immediate });
      }
    } else if (msg.t === "repair_request") {
      const seen = /* @__PURE__ */ new Set();
      const repair = msg.records.flatMap(({ entity, entityId, opId }) => {
        const winner = this.opts.oplog.winningOp(entity, entityId);
        if (!winner || winner.opId !== opId || seen.has(winner.opId)) return [];
        seen.add(winner.opId);
        return [winner];
      });
      this.opts.log?.(
        `[StateSync] repair request from=${short(deviceId)} requested=${msg.records.length} sending=${repair.length}`
      );
      this.sendBackfill(
        deviceId,
        chunkOps(this.orderOps(repair), this.opts.backfillBatchSize).flatMap(batchStateSyncOps),
        true
      );
    } else {
      this.opts.log?.(`[StateSync] sync_request from=${short(deviceId)}`);
      this.onConnect(deviceId);
    }
  }
  summaryRepairWinners(peer) {
    const local = this.opts.oplog.entityStateSummary(SUMMARY_REPAIR_ENTITIES);
    return this.opts.oplog.winningOps(SUMMARY_REPAIR_ENTITIES).filter(
      (op) => !sameSummaryCoordinate(local[op.entity]?.[op.deviceId], peer[op.entity]?.[op.deviceId])
    );
  }
  advertisedRecords(deviceId) {
    return this.opts.oplog.winningOpIdentities(
      (op) => this.opts.canAdvertiseRecord?.(deviceId, op) ?? true
    );
  }
  advertisedRecordsYielding(deviceId, yieldCurrent) {
    return this.opts.oplog.winningOpIdentitiesYielding(
      (op) => this.opts.canAdvertiseRecord?.(deviceId, op) ?? true,
      yieldCurrent
    );
  }
  advertisedSummary(deviceId, records) {
    const entities = new Set(records.map((record8) => record8.entity));
    return this.opts.oplog.entityStateSummary(
      entities,
      (op) => this.opts.canAdvertiseRecord?.(deviceId, op) ?? true
    );
  }
  advertisedSummaryYielding(deviceId, records, yieldCurrent) {
    const entities = new Set(records.map((record8) => record8.entity));
    return this.opts.oplog.entityStateSummaryYielding(
      entities,
      (op) => this.opts.canAdvertiseRecord?.(deviceId, op) ?? true,
      yieldCurrent
    );
  }
  async sendPullInventoryYielding(deviceId, msg) {
    const startedAt = Date.now();
    const yieldCurrent = this.opts.yieldToHost;
    this.opts.log?.(`[StateSync] preparing inventory to=${short(deviceId)} yielding=yes`);
    const deferredEntities = new Set(msg.deferInventory ?? []);
    const records = (await this.advertisedRecordsYielding(deviceId, yieldCurrent)).filter((record8) => !deferredEntities.has(record8.entity));
    const afterKnownEntities = this.entityRank.size;
    records.sort(
      (left, right) => (this.entityRank.get(left.entity) ?? afterKnownEntities) - (this.entityRank.get(right.entity) ?? afterKnownEntities)
    );
    const localSummary = await this.advertisedSummaryYielding(deviceId, records, yieldCurrent);
    const missing = [];
    for (let index = 0; index < records.length; index += 1) {
      const record8 = records[index];
      const winnerDevice = this.opts.oplog.winningOpDevice(record8.entity, record8.entityId);
      if (winnerDevice) {
        const local = localSummary[record8.entity]?.[winnerDevice];
        const peer = msg.stateSummary?.[record8.entity]?.[winnerDevice];
        if (!sameSummaryCoordinate(local, peer)) {
          const bucket = stateSummaryBucket(record8.entityId);
          if (!sameSummaryCoordinate(local?.buckets?.[bucket], peer?.buckets?.[bucket]))
            missing.push(record8);
        }
      }
      if (index % 64 === 63) await yieldCurrent();
    }
    this.opts.log?.(
      `[StateSync] inventory to=${short(deviceId)} records=${missing.length} total=${records.length} ms=${Date.now() - startedAt} yielding=yes ${entityCounts(missing)}`
    );
    this.sendRepairInventory(deviceId, missing);
  }
  sendRepairInventory(deviceId, records) {
    const batches = chunkItems(records, MAX_REPAIR_RECORDS_PER_MESSAGE);
    if (!this.opts.scheduleBackfill) {
      for (const batch of batches) {
        this.opts.send(deviceId, { t: "repair_inventory", records: batch });
      }
      return;
    }
    const sendNext = () => {
      const batch = batches.shift();
      if (!batch) return;
      this.opts.scheduleBackfill?.(() => {
        this.opts.send(deviceId, { t: "repair_inventory", records: batch });
        sendNext();
      });
    };
    sendNext();
  }
  sendBackfill(deviceId, batches, append = false) {
    const total = batches.reduce((count, batch) => count + batch.length, 0);
    if (total === 0) return;
    if (!this.opts.scheduleBackfill) {
      let completed = 0;
      for (const ops of batches) {
        completed += ops.length;
        this.opts.send(deviceId, {
          t: "ops",
          ops,
          progress: { completed, total }
        });
      }
      return;
    }
    if (batches.length === 0) return;
    const pending = append ? this.pendingBackfill.get(deviceId) : void 0;
    if (pending) {
      pending.batches.push(...batches);
      pending.total += total;
      return;
    }
    this.pendingBackfill.set(deviceId, { batches, completed: 0, total });
    if (this.scheduledBackfill.has(deviceId)) return;
    this.scheduledBackfill.add(deviceId);
    this.scheduleNextBackfill(deviceId);
  }
  scheduleNextBackfill(deviceId) {
    this.opts.scheduleBackfill?.(() => {
      const backfill = this.pendingBackfill.get(deviceId);
      const ops = backfill?.batches.shift();
      if (!backfill || !ops) {
        this.pendingBackfill.delete(deviceId);
        this.scheduledBackfill.delete(deviceId);
        return;
      }
      backfill.completed += ops.length;
      this.opts.send(deviceId, {
        t: "ops",
        ops,
        progress: { completed: backfill.completed, total: backfill.total }
      });
      if (backfill.batches.length > 0) {
        this.scheduleNextBackfill(deviceId);
      } else {
        this.pendingBackfill.delete(deviceId);
        this.scheduledBackfill.delete(deviceId);
      }
    });
  }
  orderOps(ops) {
    if (this.entityRank.size === 0) return [...ops];
    const afterKnownEntities = this.entityRank.size;
    return ops.map((op, index) => ({ op, index })).sort((left, right) => {
      const entityOrder = (this.entityRank.get(left.op.entity) ?? afterKnownEntities) - (this.entityRank.get(right.op.entity) ?? afterKnownEntities);
      return entityOrder || left.index - right.index;
    }).map(({ op }) => op);
  }
};
function chunkOps(ops, requestedSize) {
  if (!requestedSize || requestedSize >= ops.length) return [ops];
  const size = Math.max(1, Math.floor(requestedSize));
  const chunks = [];
  for (let index = 0; index < ops.length; index += size) {
    chunks.push(ops.slice(index, index + size));
  }
  return chunks;
}
function chunkItems(items, size) {
  const chunks = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}
function short(deviceId) {
  return deviceId.slice(0, 8);
}
function entityCounts(ops) {
  const counts = /* @__PURE__ */ new Map();
  for (const op of ops) counts.set(op.entity, (counts.get(op.entity) ?? 0) + 1);
  return [...counts.entries()].map(([entity, count]) => `${entity}:${count}`).join(",");
}
function logicalRecordKey(entity, entityId) {
  return `${entity}\0${entityId}`;
}
function asRecord3(value) {
  return typeof value === "object" && value !== null ? value : null;
}
function validId3(value, maxLength) {
  return typeof value === "string" && value.length > 0 && value.length <= maxLength;
}
function validVector(value) {
  const vector = asRecord3(value);
  if (!vector || Object.keys(vector).length > 1e3) return false;
  return Object.entries(vector).every(
    ([deviceId, lamport]) => validId3(deviceId, 256) && typeof lamport === "number" && Number.isSafeInteger(lamport) && lamport >= 0
  );
}
function validEntityVector(value) {
  const vector = asRecord3(value);
  if (!vector || Object.keys(vector).length > 1e3) return false;
  return Object.entries(vector).every(
    ([entity, deviceVector]) => validId3(entity, 128) && validVector(deviceVector)
  );
}
function validSummaryCoordinate(value) {
  const coordinate = asRecord3(value);
  const buckets = coordinate?.buckets === void 0 ? void 0 : asRecord3(coordinate.buckets);
  return Boolean(
    coordinate && typeof coordinate.count === "number" && Number.isSafeInteger(coordinate.count) && coordinate.count >= 0 && typeof coordinate.digest === "string" && /^[0-9a-f]{64}$/.test(coordinate.digest) && (buckets === void 0 || buckets !== null && Object.keys(buckets).length <= 64 && Object.entries(buckets).every(([bucket, summary]) => /^[0-3][0-9a-f]$/.test(bucket) && validSummaryDigest(summary)))
  );
}
function validSummaryDigest(value) {
  const coordinate = asRecord3(value);
  return Boolean(coordinate && typeof coordinate.count === "number" && Number.isSafeInteger(coordinate.count) && coordinate.count >= 0 && typeof coordinate.digest === "string" && /^[0-9a-f]{64}$/.test(coordinate.digest));
}
function validStateSummary(value) {
  const summary = asRecord3(value);
  if (!summary || Object.keys(summary).length > 1e3) return false;
  return Object.entries(summary).every(([entity, deviceSummary]) => {
    const devices = asRecord3(deviceSummary);
    return validId3(entity, 128) && devices !== null && Object.keys(devices).length <= 1e3 && Object.entries(devices).every(([deviceId, coordinate]) => validId3(deviceId, 256) && validSummaryCoordinate(coordinate));
  });
}
function validRepairRecord(value) {
  const repair = asRecord3(value);
  return Boolean(
    repair && validId3(repair.entity, 128) && validId3(repair.entityId, 512) && validId3(repair.opId, 128)
  );
}
function validProgress(value) {
  const progress = asRecord3(value);
  return Boolean(
    progress && typeof progress.completed === "number" && Number.isSafeInteger(progress.completed) && progress.completed >= 0 && typeof progress.total === "number" && Number.isSafeInteger(progress.total) && progress.total > 0 && progress.completed <= progress.total
  );
}
function sameSummaryCoordinate(left, right) {
  return left?.count === right?.count && left?.digest === right?.digest;
}
function validStateMessage(value) {
  const message2 = asRecord3(value);
  if (!message2) return null;
  if (message2.t === "sync_request") return { t: "sync_request" };
  if (message2.t === "ops_ack" && Array.isArray(message2.opIds) && message2.opIds.length > 0 && message2.opIds.length <= MAX_STATE_OPS_PER_MESSAGE && message2.opIds.every((opId) => validId3(opId, 256))) {
    return message2;
  }
  if (message2.t === "have") {
    if (!validVector(message2.vv) || message2.entityVv !== void 0 && !validEntityVector(message2.entityVv) || message2.stateSummary !== void 0 && !validStateSummary(message2.stateSummary) || message2.exactRepair !== void 0 && typeof message2.exactRepair !== "boolean" || message2.pullCatchup !== void 0 && typeof message2.pullCatchup !== "boolean" || message2.deferInventory !== void 0 && (!Array.isArray(message2.deferInventory) || message2.deferInventory.length > 32 || !message2.deferInventory.every((entity) => validId3(entity, 128)))) {
      return null;
    }
    return message2;
  }
  if ((message2.t === "repair_inventory" || message2.t === "repair_request") && Array.isArray(message2.records) && message2.records.length > 0 && message2.records.length <= MAX_REPAIR_RECORDS_PER_MESSAGE && message2.records.every(validRepairRecord)) {
    return message2;
  }
  if (message2.t === "ops" && Array.isArray(message2.ops) && message2.ops.length <= MAX_STATE_OPS_PER_MESSAGE && message2.ops.every(isStateSyncOp) && (message2.progress === void 0 || validProgress(message2.progress)) && stateOpsMessageFits(message2.ops)) {
    return message2;
  }
  return null;
}

// src/knowledge-document-sync.ts
var knowledgeResult = (result) => result === "waiting_for_dependency" ? "waiting_for_project" : result;
var KnowledgeDocumentSync = class {
  controlled;
  constructor(adapter, observer, trace, durableControls) {
    this.controlled = new ControlledFileSync({
      ...observer ? { observer } : {},
      ...trace ? { trace } : {},
      ...durableControls ? { durableControls } : {},
      // The verdict and its explanation come from one module, so they cannot disagree about which
      // fields define a match.
      describeMismatch: knowledgeDocumentControlMismatches,
      // A document renamed or moved while its bytes were travelling is ordinary. It is imported under
      // the newer description and the difference is logged, not acted on.
      noteToleratedDifference: (metadata, control) => {
        const drift = knowledgeDocumentAssociationDrift(metadata, control);
        return drift.length > 0 ? drift : void 0;
      },
      adapter: {
        getRecord: (syncId) => adapter.getDocument(syncId),
        updateRecord: (_existing, control) => adapter.setDocumentEnabled(control.syncId, control.enabled),
        deleteRecord: (syncId) => adapter.deleteDocument(syncId),
        dependencyReady: (control) => adapter.projectExists(control.projectId),
        readStaged: (syncId) => adapter.readStaged(syncId),
        deleteStaged: (syncId) => adapter.deleteStaged(syncId),
        importRecord: (input) => adapter.importDocument(input)
      },
      parseControl: parseKnowledgeDocumentControl,
      metadataMatchesControl: knowledgeDocumentMetadataMatchesControl
    });
  }
  async applyControlPut(syncId, fields) {
    return knowledgeResult(
      await this.controlled.applyControlPut(syncId, fields)
    );
  }
  async applyControlDelete(syncId) {
    return knowledgeResult(await this.controlled.applyControlDelete(syncId));
  }
  async staged(metadata) {
    return knowledgeResult(await this.controlled.staged(metadata));
  }
  projectAvailable(projectId) {
    return this.controlled.retryWhere(
      (control) => control.projectId === projectId
    );
  }
};

// src/vault-totp.ts
var import_hmac2 = require("@noble/hashes/hmac");
var import_legacy = require("@noble/hashes/legacy");
var import_sha2 = require("@noble/hashes/sha2");
var DEFAULT_PARAMS = { algorithm: "SHA-1", digits: 6, period: 30 };
var BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
var HASHES = { "SHA-1": import_legacy.sha1, "SHA-256": import_sha2.sha256, "SHA-512": import_sha2.sha512 };
var ALGORITHMS = {
  SHA1: "SHA-1",
  SHA256: "SHA-256",
  SHA512: "SHA-512"
};
function vaultBase32Decode(input) {
  const clean = input.replace(/[\s=-]/g, "").toUpperCase();
  const out = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of clean) {
    const v = BASE32.indexOf(ch);
    if (v < 0) return null;
    buffer = (buffer << 5 | v) & 65535;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push(buffer >>> bits & 255);
    }
  }
  return new Uint8Array(out);
}
function counterBytes(counter) {
  const buf = new Uint8Array(8);
  let c = counter;
  for (let i = 7; i >= 0; i -= 1) {
    buf[i] = c & 255;
    c = Math.floor(c / 256);
  }
  return buf;
}
function hotp(secret, counter, params) {
  const mac = (0, import_hmac2.hmac)(HASHES[params.algorithm], secret, counterBytes(counter));
  const offset = mac[mac.length - 1] & 15;
  const bin = (mac[offset] & 127) << 24 | mac[offset + 1] << 16 | mac[offset + 2] << 8 | mac[offset + 3];
  return String(bin % 10 ** params.digits).padStart(params.digits, "0");
}
function safeDecode(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return null;
  }
}
function parseOtpAuth(uri) {
  const match = /^otpauth:\/\/totp\/([^?#]*)(?:\?([^#]*))?/i.exec(uri.trim());
  if (!match || safeDecode(match[1] ?? "") === null) return null;
  const query = /* @__PURE__ */ new Map();
  for (const part of (match[2] ?? "").split("&")) {
    if (!part) continue;
    const eq = part.indexOf("=");
    const key = safeDecode(eq < 0 ? part : part.slice(0, eq));
    const value = safeDecode(eq < 0 ? "" : part.slice(eq + 1).replace(/\+/g, " "));
    if (key === null || value === null) return null;
    query.set(key.toLowerCase(), value);
  }
  const secret = vaultBase32Decode(query.get("secret") ?? "");
  const algorithm = ALGORITHMS[(query.get("algorithm") ?? "SHA1").toUpperCase()];
  const digitsText = query.get("digits") ?? "6";
  const periodText = query.get("period") ?? "30";
  const period = Number(periodText);
  if (!secret || secret.length === 0 || !algorithm) return null;
  if (digitsText !== "6" && digitsText !== "7" && digitsText !== "8") return null;
  if (!/^\d+$/.test(periodText) || period < 1 || period > 3600) return null;
  return { secret, params: { algorithm, digits: Number(digitsText), period } };
}
function vaultTotpCode(input, nowMs) {
  const trimmed = input.trim();
  const parsed = /^otpauth:/i.test(trimmed) ? parseOtpAuth(trimmed) : (() => {
    const secret = vaultBase32Decode(trimmed);
    return secret && secret.length > 0 ? { secret, params: DEFAULT_PARAMS } : null;
  })();
  if (!parsed) return null;
  const step = Math.floor(nowMs / 1e3 / parsed.params.period);
  return {
    code: hotp(parsed.secret, step, parsed.params),
    expiresAt: (step + 1) * parsed.params.period * 1e3,
    period: parsed.params.period
  };
}

// src/vault-search.ts
var FIELD_WEIGHT = { title: 4, sites: 4, people: 3, other: 1 };
var WHOLE_WORD = 3;
var WORD_START = 2;
var INSIDE_WORD = 1;
function vaultQueryWords(query) {
  return query.toLocaleLowerCase().split(/\s+/u).filter(Boolean);
}
var tokens = (text5) => text5.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function wordInText(word, text5) {
  if (!text5.includes(word)) return 0;
  let best = INSIDE_WORD;
  for (const token of tokens(text5)) {
    if (token === word) return WHOLE_WORD;
    if (token.startsWith(word)) best = WORD_START;
  }
  return best;
}
function prepare(fields) {
  const out = [];
  const add = (value, weight) => {
    const text5 = value?.trim().toLocaleLowerCase();
    if (text5) out.push({ text: text5, weight });
  };
  add(fields.title, FIELD_WEIGHT.title);
  for (const value of fields.sites ?? []) add(value, FIELD_WEIGHT.sites);
  for (const value of fields.people ?? []) add(value, FIELD_WEIGHT.people);
  for (const value of fields.other ?? []) add(value, FIELD_WEIGHT.other);
  return out;
}
function scoreVaultSearch(fields, query) {
  const words = vaultQueryWords(query);
  if (words.length === 0) return 0;
  const prepared = prepare(fields);
  let score = 0;
  for (const word of words) {
    let best = 0;
    for (const field of prepared) {
      best = Math.max(best, wordInText(word, field.text) * field.weight);
    }
    if (best === 0) return null;
    score += best;
  }
  const title = fields.title?.toLocaleLowerCase() ?? "";
  if (words.length > 1 && title.includes(words.join(" "))) score += WHOLE_WORD * FIELD_WEIGHT.title;
  return score;
}
function searchVault(items, query, fieldsOf) {
  if (vaultQueryWords(query).length === 0) return [...items];
  const scored = [];
  items.forEach((item, index) => {
    const score = scoreVaultSearch(fieldsOf(item), query);
    if (score !== null) scored.push({ item, score, index });
  });
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.map((entry) => entry.item);
}
function vaultSyncItemSearchFields(item) {
  const folder = item.folder;
  switch (item.kind) {
    case "login":
      return { title: item.title, sites: item.urls, people: [item.username], other: [folder, item.notes] };
    case "authenticator":
      return { title: item.title, sites: item.urls, people: [item.account], other: [folder, item.issuer] };
    case "card":
      return { title: item.title, people: [item.cardholder], other: [folder, item.brand, item.number.slice(-4)] };
    case "identity":
      return {
        title: item.title,
        people: [item.fullName, item.email, item.phone],
        other: [
          folder,
          item.company,
          item.address1,
          item.address2,
          item.city,
          item.region,
          item.postalCode,
          item.country
        ]
      };
    default:
      return { title: item.title, other: [folder] };
  }
}

// src/peer-sharing-state.ts
var PEER_SHARING_STATE_CHANNEL = "sharing_state";
var VERSION = 1;
var PEER_SHARING_CATEGORY_IDS = SYNC_RELEASE_WORKSPACE_CATEGORIES.filter(
  (category) => category.send === "configurable"
).map((category) => category.id);
function createPeerSharingState(facts, deviceId, now = Date.now()) {
  const categories = {};
  for (const id of PEER_SHARING_CATEGORY_IDS) {
    categories[id] = { send: facts.sends(id), receive: facts.accepts(deviceId, id) };
  }
  return { v: VERSION, categories, vaultOpen: facts.vaultOpen(), at: now };
}
var CATEGORY_IDS = new Set(PEER_SHARING_CATEGORY_IDS);
function parsePeerSharingState(data) {
  if (!data || typeof data !== "object") return null;
  const raw = data;
  if (raw.v !== VERSION || typeof raw.vaultOpen !== "boolean") return null;
  if (typeof raw.at !== "number" || !Number.isFinite(raw.at)) return null;
  if (!raw.categories || typeof raw.categories !== "object") return null;
  const categories = {};
  for (const [id, value] of Object.entries(raw.categories)) {
    if (!CATEGORY_IDS.has(id) || !value || typeof value !== "object") continue;
    const { send, receive } = value;
    if (typeof send !== "boolean" || typeof receive !== "boolean") continue;
    categories[id] = { send, receive };
  }
  return { v: VERSION, categories, vaultOpen: raw.vaultOpen, at: raw.at };
}
var PeerSharingStateExchange = class {
  constructor(facts, peers, now = Date.now) {
    this.facts = facts;
    this.peers = peers;
    this.now = now;
  }
  states = /* @__PURE__ */ new Map();
  listeners = /* @__PURE__ */ new Set();
  /** Tell one device, or every connected one, what this device lets through. */
  announce(deviceId) {
    const targets = deviceId ? [deviceId] : this.peers.connectedDeviceIds();
    let sent = 0;
    for (const id of targets) {
      if (this.peers.send(id, createPeerSharingState(this.facts, id, this.now()))) sent += 1;
    }
    this.emit();
    return sent;
  }
  /** True when the message was a sharing state (whether or not it parsed). */
  onMessage(deviceId, channel, data) {
    if (channel !== PEER_SHARING_STATE_CHANNEL) return false;
    const state = parsePeerSharingState(data);
    if (!state) return true;
    this.states.set(deviceId, state);
    this.emit();
    return true;
  }
  stateOf(deviceId) {
    return this.states.get(deviceId);
  }
  snapshot() {
    return Object.fromEntries(this.states);
  }
  /** A device that was removed: nothing more to say about it. */
  forget(deviceId) {
    if (this.states.delete(deviceId)) this.emit();
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  emit() {
    for (const listener of this.listeners) listener();
  }
};
var CATEGORY_LABEL = new Map(
  SYNC_RELEASE_WORKSPACE_CATEGORIES.map((category) => [category.id, category.label])
);
var peerSharingCategoryLabel = (category) => CATEGORY_LABEL.get(category) ?? category;
function projectSyncCategoryHeader(input) {
  const label = peerSharingCategoryLabel(input.category);
  const lower = label.toLowerCase();
  if (input.peers.length === 0) {
    return { kind: "unpaired", label: `Pair a device to sync ${lower}`, short: "Pair a device" };
  }
  if (!input.sendsHere) {
    return {
      kind: "off_here",
      label: `${label} sync is off on this device`,
      short: "Turn on sync",
      hint: `Turn it on to sync ${lower} with ${namesOf(input.peers)}.`
    };
  }
  for (const peer of input.peers) {
    if (!peer.acceptedHere) {
      return {
        kind: "refused_here",
        label: `${label} from ${peer.name} is off here`,
        short: `Off from ${peer.name}`,
        hint: `Allow ${lower} from ${peer.name} in Sync sharing, Receiving.`,
        deviceId: peer.id
      };
    }
    const there = peer.state?.categories[input.category];
    if (there && (!there.send || !there.receive)) {
      return {
        kind: "off_there",
        label: `${label} sync is off on ${peer.name}`,
        short: `Off on ${peer.name}`,
        hint: there.send ? `On ${peer.name}, allow ${lower} from this device in Sync sharing, Receiving.` : `On ${peer.name}, turn on ${label} in Sync sharing.`,
        deviceId: peer.id
      };
    }
    if (input.category === VAULT_SYNC_CATEGORY_ID && peer.state && !peer.state.vaultOpen) {
      return {
        kind: "locked_there",
        label: `Open your vault on ${peer.name} to sync`,
        short: `Locked on ${peer.name}`,
        hint: "Vault items move while the vault is open on both devices.",
        deviceId: peer.id
      };
    }
  }
  return {
    kind: "on",
    label: `${label} sync is on`,
    short: "Sync on",
    hint: `Syncs with ${namesOf(input.peers)}.`
  };
}
var namesOf = (peers) => peers.length === 1 ? peers[0].name : peers.length === 2 ? `${peers[0].name} and ${peers[1].name}` : `${peers[0].name} and ${peers.length - 1} other devices`;

// src/knowledge-document-transfer-reservations.ts
var KnowledgeDocumentTransferReservations = class {
  entries = /* @__PURE__ */ new Map();
  claim(input) {
    const fingerprint = `${input.fileSize}:${input.checksum}`;
    const existing = this.entries.get(input.syncId);
    if (existing) {
      if (existing.fingerprint !== fingerprint) {
        throw new Error(
          "a transfer owns different bytes for this knowledge document"
        );
      }
      return { role: "follower", completion: existing.completion };
    }
    let resolveCompletion;
    const completion = new Promise((resolve) => {
      resolveCompletion = resolve;
    });
    let finished = false;
    const entry = {
      fingerprint,
      completion,
      finish: (success) => {
        if (finished) return;
        finished = true;
        if (this.entries.get(input.syncId) === entry) {
          this.entries.delete(input.syncId);
        }
        resolveCompletion(success);
      }
    };
    this.entries.set(input.syncId, entry);
    return { role: "owner", finish: entry.finish };
  }
  clear() {
    for (const entry of this.entries.values()) entry.finish(false);
    this.entries.clear();
  }
};
function createKnowledgeDocumentFollowerSink(fileSize, completion) {
  return {
    prepare: async () => fileSize,
    write: async () => {
      throw new Error("a knowledge document follower does not accept bytes");
    },
    finalize: async () => completion,
    abort: async () => void 0
  };
}

// src/controlled-file-trace.ts
var CONTROLLED_FILE_SUBJECTS = [
  "shared_file",
  "knowledge_document",
  "note_file"
];
function controlledFileTraceLine(subject, event) {
  const destructive = isDestructiveFileDecision(event);
  const detail = flattenTraceDetail(event.detail);
  const rendered = event.detail ? ` ${JSON.stringify(event.detail)}` : "";
  return {
    subject,
    name: `${subject}_${destructive ? "discarded" : "decided"}`,
    destructive,
    fields: {
      syncId: event.syncId,
      result: event.result,
      reason: event.reason,
      deletedStaged: event.deletedStaged,
      ...detail
    },
    message: `[sync] ${subject} ${event.syncId} \u2192 ${event.result} (${event.reason}) staged_deleted=${event.deletedStaged}${rendered}`
  };
}
function controlledFileTrace(subject, write) {
  return (event) => {
    try {
      write(controlledFileTraceLine(subject, event));
    } catch {
    }
  };
}
function flattenTraceDetail(detail) {
  if (!detail) return {};
  const flattened = {};
  for (const [key, value] of Object.entries(detail)) {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      flattened[key] = value;
    } else if (Array.isArray(value)) {
      flattened[key] = value.join(",");
    } else if (value !== void 0 && value !== null) {
      flattened[key] = JSON.stringify(value);
    }
  }
  return flattened;
}

// src/received-mesh-file.ts
function receivedMeshContentAlreadyKnown(input) {
  if (!input.contentHash) return false;
  return input.records.some(
    (record8) => record8.available && record8.contentHash === input.contentHash && typeof record8.originDeviceId === "string" && record8.originDeviceId.length > 0 && record8.originDeviceId !== input.localDeviceId
  );
}
function receivedMeshFile(input) {
  const origin = input.originDeviceId ?? (typeof input.fields.origin_device_id === "string" ? input.fields.origin_device_id : void 0);
  if (!origin) return null;
  if (input.localDeviceId && origin === input.localDeviceId) return null;
  const name = typeof input.fields.name === "string" ? input.fields.name : void 0;
  const fileSize = typeof input.fields.file_size === "number" ? input.fields.file_size : void 0;
  if (!name || fileSize === void 0) return null;
  return { name, fileSize };
}

// src/shared-file-sync.ts
var SharedFileDelivery = class {
  constructor(adapter) {
    this.adapter = adapter;
  }
  /** Duplicate submissions share work. This map does not schedule; FileTransferManager does. */
  inFlight = /* @__PURE__ */ new Map();
  activeControls = /* @__PURE__ */ new Map();
  async announce(deviceId, file) {
    const key = sharedFileActivityId(deviceId, file.syncId);
    if (this.inFlight.has(key)) return;
    await this.publishControl(deviceId, file);
  }
  /**
   * Publish one control while exposing only this exact destination + record to the host's StateSync
   * filter. The sender may keep thousands of durable queue rows, but anti-entropy must not announce
   * any of them before the delivery window reaches them.
   *
   * Repair uses this method too. That keeps normal delivery and repair behind one publication rule.
   */
  async publishControl(deviceId, file) {
    const key = sharedFileActivityId(deviceId, file.syncId);
    this.activeControls.set(key, (this.activeControls.get(key) ?? 0) + 1);
    try {
      await this.adapter.publishControl(deviceId, file);
    } finally {
      const remaining = (this.activeControls.get(key) ?? 1) - 1;
      if (remaining > 0) this.activeControls.set(key, remaining);
      else this.activeControls.delete(key);
    }
  }
  /** True only while the matching control frame is being published. */
  isControlActive(deviceId, syncId) {
    try {
      return this.activeControls.has(sharedFileActivityId(deviceId, syncId));
    } catch {
      return false;
    }
  }
  deliver(deviceId, file, started) {
    const key = sharedFileActivityId(deviceId, file.syncId);
    const existing = this.inFlight.get(key);
    if (existing) return existing;
    const task = this.adapter.sendBytes(deviceId, file, {
      beforeTransfer: async () => {
        await started?.();
        await this.publishControl(deviceId, file);
      }
    }).finally(() => {
      if (this.inFlight.get(key) === task) this.inFlight.delete(key);
    });
    this.inFlight.set(key, task);
    return task;
  }
  schedule(deviceId, file, lifecycle = {}) {
    void this.deliver(deviceId, file, lifecycle.started).then(
      () => {
        return lifecycle.completed?.();
      },
      (cause) => {
        const error = cause instanceof Error ? cause : new Error(String(cause));
        return lifecycle.failed?.(error);
      }
    );
  }
};
var SharedFileSync = class {
  controlled;
  constructor(adapter, observer, trace, durableControls) {
    this.controlled = new ControlledFileSync({
      ...observer ? { observer } : {},
      ...trace ? { trace } : {},
      ...durableControls ? { durableControls } : {},
      // The verdict and its explanation come from one module, so they cannot disagree about which
      // fields define a match.
      describeMismatch: sharedFileMetadataControlMismatches,
      // A file whose description settled AFTER its bytes left is normal, and is imported. Logged
      // because it is also the shape of the bug it replaces: this used to delete the file.
      noteToleratedDifference: (metadata, control) => {
        const drift = sharedFileAssociationDrift(metadata, control);
        return drift.length > 0 ? drift : void 0;
      },
      adapter: {
        getRecord: (syncId) => adapter.getFile(syncId),
        updateRecord: (existing, control) => adapter.updateFile(existing, control),
        deleteRecord: (syncId) => adapter.deleteFile(syncId),
        dependencyReady: (control) => adapter.dependencyReady(control),
        readStaged: (syncId) => adapter.readStaged(syncId),
        deleteStaged: (syncId) => adapter.deleteStaged(syncId),
        ...adapter.findDuplicateContent ? {
          findDuplicateContent: (control) => adapter.findDuplicateContent(control)
        } : {},
        importRecord: (input) => adapter.importFile(input)
      },
      parseControl: parseSharedFileControl,
      metadataMatchesControl: sharedFileMetadataMatchesControl
    });
  }
  applyControlPut(syncId, fields) {
    return this.controlled.applyControlPut(syncId, fields);
  }
  applyControlDelete(syncId) {
    return this.controlled.applyControlDelete(syncId);
  }
  staged(metadata) {
    return this.controlled.staged(metadata);
  }
  retryPending(predicate) {
    return this.controlled.retryWhere(predicate);
  }
  ownerAvailable(conversationId, messageId) {
    return this.controlled.retryWhere(
      (control) => control.conversationId === conversationId && (messageId === void 0 || control.messageId === messageId)
    );
  }
};

// src/shared-file-forwarding.ts
var SHARED_FILE_FORWARDING_VERSION = 1;
var DEFAULT_AVAILABILITY_WAIT_MS = 2e3;
var MAX_PROBE_ID_LENGTH = 128;
var isProbeId = (value) => typeof value === "string" && value.length > 0 && value.length <= MAX_PROBE_ID_LENGTH && /^[A-Za-z0-9_-]+$/.test(value);
var parseForwardingMessage = (value) => {
  const record8 = asRecord2(value);
  if (!record8 || record8.version !== SHARED_FILE_FORWARDING_VERSION || !isUuid(record8.syncId) || !isProbeId(record8.probeId)) {
    return null;
  }
  if (record8.type === "probe") {
    if (record8.need !== "control" && record8.need !== "bytes") return null;
    return {
      type: "probe",
      version: SHARED_FILE_FORWARDING_VERSION,
      probeId: record8.probeId,
      syncId: record8.syncId,
      need: record8.need
    };
  }
  if (record8.type !== "availability" || typeof record8.available !== "boolean") {
    return null;
  }
  return {
    type: "availability",
    version: SHARED_FILE_FORWARDING_VERSION,
    probeId: record8.probeId,
    syncId: record8.syncId,
    available: record8.available
  };
};
var SharedFilePeerSelector = class {
  constructor(adapter) {
    this.adapter = adapter;
  }
  probes = /* @__PURE__ */ new Map();
  async select(deviceIds, syncId, need) {
    if (!isUuid(syncId)) return void 0;
    const peers = [...new Set(deviceIds.filter(Boolean))];
    if (peers.length === 0) return void 0;
    const probeId = this.nextProbeId();
    let settle;
    const selected = new Promise((resolve) => {
      settle = resolve;
    });
    const configuredWait = this.adapter.availabilityWaitMs ?? DEFAULT_AVAILABILITY_WAIT_MS;
    const timeoutMs = Number.isFinite(configuredWait) && configuredWait >= 0 ? configuredWait : DEFAULT_AVAILABILITY_WAIT_MS;
    const timer = setTimeout(() => this.settle(probeId), timeoutMs);
    timer.unref?.();
    this.probes.set(probeId, {
      syncId,
      peers: new Set(peers),
      resolve: settle,
      timer
    });
    for (const deviceId of peers) {
      void Promise.resolve(
        this.adapter.sendMessage(deviceId, {
          type: "probe",
          version: SHARED_FILE_FORWARDING_VERSION,
          probeId,
          syncId,
          need
        })
      ).then(
        (sent) => {
          if (!sent) this.noteUnavailable(probeId, deviceId);
        },
        () => this.noteUnavailable(probeId, deviceId)
      );
    }
    return selected;
  }
  async onMessage(deviceId, value) {
    const message2 = parseForwardingMessage(value);
    if (!message2) return false;
    if (message2.type === "probe") {
      let available = false;
      try {
        available = await this.adapter.isAvailable(deviceId, message2.syncId);
      } catch {
      }
      await this.adapter.sendMessage(deviceId, {
        type: "availability",
        version: SHARED_FILE_FORWARDING_VERSION,
        probeId: message2.probeId,
        syncId: message2.syncId,
        available
      });
      return true;
    }
    this.accept(deviceId, message2);
    return true;
  }
  dispose() {
    for (const probeId of this.probes.keys()) this.settle(probeId);
  }
  nextProbeId() {
    let probeId = this.adapter.createProbeId?.() ?? generateMessageId();
    while (!isProbeId(probeId) || this.probes.has(probeId)) {
      probeId = generateMessageId();
    }
    return probeId;
  }
  accept(deviceId, message2) {
    const probe = this.probes.get(message2.probeId);
    if (!probe || probe.syncId !== message2.syncId || !probe.peers.has(deviceId)) {
      return;
    }
    if (message2.available) {
      this.settle(message2.probeId, deviceId);
      return;
    }
    this.noteUnavailable(message2.probeId, deviceId);
  }
  noteUnavailable(probeId, deviceId) {
    const probe = this.probes.get(probeId);
    if (!probe) return;
    probe.peers.delete(deviceId);
    if (probe.peers.size === 0) this.settle(probeId);
  }
  settle(probeId, deviceId) {
    const probe = this.probes.get(probeId);
    if (!probe) return;
    this.probes.delete(probeId);
    clearTimeout(probe.timer);
    probe.resolve(deviceId);
  }
};

// src/shared-file-repair.ts
var SHARED_FILE_REPAIR_CHANNEL = "shared-file-repair-v1";
var SHARED_FILE_REPAIR_VERSION = 1;
var DEFAULT_REPAIR_RETRY_DELAYS_MS = [2e3, 5e3, 1e4, 3e4];
var SharedFileRepairScheduler = class {
  constructor(adapter) {
    this.adapter = adapter;
  }
  pending = /* @__PURE__ */ new Map();
  need(deviceId, syncId, need) {
    if (!deviceId || !isUuid(syncId)) return;
    const existing = this.pending.get(syncId);
    if (existing && existing.deviceId === deviceId && existing.need === need) {
      return;
    }
    if (existing) this.clear(existing);
    const repair = {
      deviceId,
      syncId,
      need,
      attempt: 0,
      running: false
    };
    this.pending.set(syncId, repair);
    void this.run(repair);
  }
  peerConnected(deviceId) {
    for (const repair of this.pending.values()) {
      if (repair.deviceId !== deviceId) continue;
      repair.attempt = 0;
      this.clearTimer(repair);
      void this.run(repair);
    }
  }
  resolved(syncId) {
    const repair = this.pending.get(syncId);
    if (!repair) return;
    this.pending.delete(syncId);
    this.clear(repair);
  }
  dispose() {
    for (const repair of this.pending.values()) this.clear(repair);
    this.pending.clear();
  }
  async run(repair) {
    if (this.pending.get(repair.syncId) !== repair || repair.running) return;
    this.clearTimer(repair);
    repair.running = true;
    try {
      await this.adapter.request(repair.deviceId, repair.syncId, repair.need);
    } catch {
    } finally {
      repair.running = false;
      if (this.pending.get(repair.syncId) === repair) this.schedule(repair);
    }
  }
  schedule(repair) {
    const delay = this.adapter.retryDelayMs?.(repair.attempt) ?? DEFAULT_REPAIR_RETRY_DELAYS_MS[Math.min(repair.attempt, DEFAULT_REPAIR_RETRY_DELAYS_MS.length - 1)];
    repair.attempt += 1;
    const schedule = this.adapter.schedule ?? ((task, delayMs) => setTimeout(task, delayMs));
    repair.timer = schedule(
      () => {
        repair.timer = void 0;
        void this.run(repair);
      },
      Math.max(0, delay)
    );
    repair.timer.unref?.();
  }
  clear(repair) {
    this.clearTimer(repair);
    repair.running = false;
  }
  clearTimer(repair) {
    if (repair.timer === void 0) return;
    (this.adapter.cancel ?? clearTimeout)(repair.timer);
    repair.timer = void 0;
  }
};
var parseMessage = (value) => {
  const record8 = asRecord2(value);
  if (!record8 || record8.version !== SHARED_FILE_REPAIR_VERSION) return null;
  if (!isUuid(record8.syncId) || typeof record8.type !== "string") return null;
  if (record8.type === "request") {
    if (record8.need !== "control" && record8.need !== "bytes") return null;
    return {
      type: "request",
      version: SHARED_FILE_REPAIR_VERSION,
      syncId: record8.syncId,
      need: record8.need
    };
  }
  if (record8.type !== "result" || record8.status !== "delivered" && record8.status !== "unavailable" && record8.status !== "failed") {
    return null;
  }
  const error = typeof record8.error === "string" && record8.error.length <= 500 ? record8.error : void 0;
  return {
    type: "result",
    version: SHARED_FILE_REPAIR_VERSION,
    syncId: record8.syncId,
    status: record8.status,
    ...error ? { error } : {}
  };
};
var SharedFileRepairCoordinator = class {
  constructor(adapter) {
    this.adapter = adapter;
    this.delivery = new SharedFileDelivery(adapter);
    this.peerSelector = new SharedFilePeerSelector({
      isAvailable: async (deviceId, syncId) => await adapter.getRepairableFile(deviceId, syncId) !== void 0,
      sendMessage: (deviceId, message2) => adapter.sendMessage(deviceId, SHARED_FILE_REPAIR_CHANNEL, message2),
      ...adapter.availabilityWaitMs === void 0 ? {} : { availabilityWaitMs: adapter.availabilityWaitMs },
      ...adapter.createProbeId ? { createProbeId: adapter.createProbeId } : {}
    });
  }
  delivery;
  peerSelector;
  /** Repeated repair requests share one operation; transfer ordering stays in FileTransferManager. */
  inFlight = /* @__PURE__ */ new Map();
  snapshots = /* @__PURE__ */ new Map();
  /** Concurrent local repair triggers for one exact item share the same holder selection. */
  peerRequests = /* @__PURE__ */ new Map();
  list() {
    return [...this.snapshots.values()].map((snapshot) => ({ ...snapshot }));
  }
  async request(deviceId, syncId, need) {
    if (!isUuid(syncId)) return false;
    const sent = await this.adapter.sendMessage(
      deviceId,
      SHARED_FILE_REPAIR_CHANNEL,
      {
        type: "request",
        version: SHARED_FILE_REPAIR_VERSION,
        syncId,
        need
      }
    );
    this.set({
      deviceId,
      syncId,
      need,
      status: sent ? "requested" : "failed",
      ...sent ? {} : { error: "The source device is unavailable." }
    });
    return sent;
  }
  /**
   * Find one connected peer that is both allowed and able to resend this exact complete file.
   *
   * The probe carries no bytes and grants no access. Every peer rechecks the same durable policy and
   * local-byte facts used by an ordinary repair. Only one positive answer is selected, then the
   * existing repair request, control publication, resumable transfer and de-duplication path runs.
   */
  async requestFromPeers(deviceIds, syncId, need) {
    if (!isUuid(syncId)) return false;
    const peers = [...new Set(deviceIds.filter(Boolean))];
    if (peers.length === 0) return false;
    const key = `${syncId}:${need}`;
    const existing = this.peerRequests.get(key);
    if (existing) return existing;
    const request = this.requestSelectedPeer(peers, syncId, need).finally(
      () => {
        if (this.peerRequests.get(key) === request)
          this.peerRequests.delete(key);
      }
    );
    this.peerRequests.set(key, request);
    return request;
  }
  async onMessage(deviceId, value) {
    if (await this.peerSelector.onMessage(deviceId, value)) return true;
    const message2 = parseMessage(value);
    if (!message2) return false;
    if (message2.type === "result") {
      this.set({
        deviceId,
        syncId: message2.syncId,
        need: this.snapshots.get(`${deviceId}:${message2.syncId}`)?.need ?? "bytes",
        status: message2.status,
        ...message2.error ? { error: message2.error } : {}
      });
      return true;
    }
    const key = `${deviceId}:${message2.syncId}`;
    const existing = this.inFlight.get(key);
    if (existing) {
      await existing;
      return true;
    }
    const task = this.handleRequest(deviceId, message2).finally(() => {
      if (this.inFlight.get(key) === task) this.inFlight.delete(key);
    });
    this.inFlight.set(key, task);
    await task;
    return true;
  }
  async requestSelectedPeer(deviceIds, syncId, need) {
    const selected = await this.peerSelector.select(deviceIds, syncId, need);
    return selected ? this.request(selected, syncId, need) : false;
  }
  async handleRequest(deviceId, message2) {
    const descriptor = await this.adapter.getRepairableFile(
      deviceId,
      message2.syncId
    );
    if (!descriptor) {
      await this.sendResult({
        deviceId,
        syncId: message2.syncId,
        need: message2.need,
        status: "unavailable"
      });
      return;
    }
    this.set({
      deviceId,
      syncId: message2.syncId,
      need: message2.need,
      status: "delivering"
    });
    try {
      if (message2.need === "control") {
        await this.delivery.announce(deviceId, descriptor);
      } else {
        await this.delivery.deliver(deviceId, descriptor);
      }
      await this.sendResult({
        deviceId,
        syncId: message2.syncId,
        need: message2.need,
        status: "delivered"
      });
    } catch (error) {
      await this.sendResult({
        deviceId,
        syncId: message2.syncId,
        need: message2.need,
        status: "failed",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }
  async sendResult(input) {
    const { deviceId, syncId, need, status: status2, error } = input;
    const safeError = error?.slice(0, 500);
    await this.adapter.sendMessage(deviceId, SHARED_FILE_REPAIR_CHANNEL, {
      type: "result",
      version: SHARED_FILE_REPAIR_VERSION,
      syncId,
      status: status2,
      ...safeError ? { error: safeError } : {}
    });
    this.set({
      deviceId,
      syncId,
      need,
      status: status2,
      ...safeError ? { error: safeError } : {}
    });
  }
  set(snapshot) {
    this.snapshots.set(`${snapshot.deviceId}:${snapshot.syncId}`, snapshot);
    this.adapter.onChanged?.({ ...snapshot });
  }
};

// src/generated-image.ts
function generatedImageMetadataJson(metadata) {
  return canonicalSharedFileMetadataJson({
    prompt: metadata.prompt,
    ...metadata.negativePrompt === void 0 ? {} : { negativePrompt: metadata.negativePrompt },
    ...metadata.steps === void 0 ? {} : { steps: metadata.steps },
    ...metadata.seed === void 0 ? {} : { seed: metadata.seed },
    ...metadata.modelId === void 0 ? {} : { modelId: metadata.modelId }
  });
}
function readGeneratedImageMetadata(metadataJson) {
  if (!metadataJson) return void 0;
  let parsed;
  try {
    parsed = JSON.parse(metadataJson);
  } catch {
    return void 0;
  }
  if (!parsed || typeof parsed !== "object") return void 0;
  const record8 = parsed;
  const modelId = typeof record8.modelId === "string" ? record8.modelId : typeof record8.model === "string" ? record8.model : void 0;
  return {
    prompt: typeof record8.prompt === "string" ? record8.prompt : "",
    ...typeof record8.negativePrompt === "string" ? { negativePrompt: record8.negativePrompt } : {},
    ...typeof record8.steps === "number" ? { steps: record8.steps } : {},
    ...typeof record8.seed === "number" ? { seed: record8.seed } : {},
    ...modelId === void 0 ? {} : { modelId }
  };
}
function describeGeneratedImage(facts, shownIn) {
  const conversationId = shownIn?.conversationId ?? facts.conversationId;
  return createSharedFileDescriptor({
    syncId: facts.syncId,
    kind: "generated_media",
    name: facts.name,
    mimeType: "image/png",
    fileSize: facts.fileSize,
    createdAt: facts.createdAt,
    // The message it hangs under travels WITH the file. Without it the far side files the picture in
    // the gallery and the chat draws a hole where the image should be.
    ...shownIn ? { messageId: shownIn.messageId } : {},
    ...conversationId ? { conversationId } : {},
    ...facts.width === void 0 ? {} : { width: facts.width },
    ...facts.height === void 0 ? {} : { height: facts.height },
    ...facts.metadata === void 0 ? {} : { metadataJson: generatedImageMetadataJson(facts.metadata) }
  });
}

// src/generated-video.ts
function generatedVideoMetadataJson(value) {
  return canonicalSharedFileMetadataJson(value);
}
function readGeneratedVideoMetadata(json) {
  if (!json) return void 0;
  try {
    const value = JSON.parse(json);
    if (typeof value.prompt !== "string" || typeof value.modelId !== "string") return void 0;
    if (typeof value.steps !== "number" || typeof value.guidance !== "number" || typeof value.seed !== "number" || typeof value.fps !== "number" || typeof value.frames !== "number") return void 0;
    return {
      prompt: value.prompt,
      modelId: value.modelId,
      steps: value.steps,
      guidance: value.guidance,
      seed: value.seed,
      fps: value.fps,
      frames: value.frames,
      ...typeof value.negativePrompt === "string" ? { negativePrompt: value.negativePrompt } : {}
    };
  } catch {
    return void 0;
  }
}
function describeGeneratedVideo(facts, shownIn) {
  return createSharedFileDescriptor({
    syncId: facts.syncId,
    kind: "generated_media",
    name: facts.name,
    mimeType: "video/mp4",
    fileSize: facts.fileSize,
    createdAt: facts.createdAt,
    ...shownIn?.conversationId || facts.conversationId ? { conversationId: shownIn?.conversationId ?? facts.conversationId } : {},
    ...shownIn ? { messageId: shownIn.messageId } : {},
    width: facts.width,
    height: facts.height,
    durationSeconds: facts.durationSeconds,
    metadataJson: generatedVideoMetadataJson(facts.metadata)
  });
}
function isGeneratedVideoFile(file) {
  if (file.mimeType) return file.mimeType.startsWith("video/");
  return /\.mp4$/i.test(file.path ?? "");
}

// src/ambient-delivery-status.ts
var AMBIENT_DELIVERY_STATUSES = [
  /** Waiting for the person to say yes. Nothing has been offered to the destination yet. */
  "pending_approval",
  /** Allowed, but the destination is not reachable. Owed, and kept across a restart. */
  "queued",
  /** Allowed and claimed by the delivery owner. The bytes may not have started moving. */
  "granted",
  /** Bytes moving now. */
  "sending",
  /** The destination has been given the file. */
  "sent",
  /** It stopped, and the reason is worth showing. Retryable. */
  "failed",
  /** The person stopped it. */
  "cancelled",
  /** Settled by policy: nothing was sent and nothing is owed. */
  "skipped",
  /** Settled activity the person has cleared away. Kept so it is not offered again. */
  "dismissed"
];
var STATUSES = new Set(AMBIENT_DELIVERY_STATUSES);
function parseAmbientDeliveryStatus(value) {
  return typeof value === "string" && STATUSES.has(value) ? value : void 0;
}
function ambientDeliveryAllowsRepair(status2) {
  return status2 === "granted" || status2 === "sending" || status2 === "sent" || status2 === "failed";
}
function ambientDeliveryAllowsCancel(status2) {
  return status2 === "queued" || status2 === "granted";
}
function ambientDeliveryAllowsRetry(status2) {
  return status2 === "failed";
}
function ambientDeliveryAllowsDismiss(status2) {
  return status2 === "failed" || status2 === "cancelled";
}
function ambientDeliverySettled(status2) {
  return status2 === "cancelled" || status2 === "skipped" || status2 === "dismissed";
}

// src/queue-activity.ts
function queueItemCapabilities(record8) {
  return activityCapabilities(record8.status ?? "completed");
}
function activityCapabilities(status2, wiring = {}) {
  const terminal = isTerminalActivityStatus(status2);
  return {
    retry: status2 === "failed" && wiring.retry !== false,
    cancel: !terminal && wiring.cancel !== false,
    dismiss: terminal && wiring.dismiss !== false
  };
}
var ambientDeliveryCapabilities = (status2) => activityCapabilities(status2, { cancel: status2 === "queued" });
function queueItemShowsInActivity(record8) {
  if (record8.kind !== void 0) return categoryShowsInActivity(record8.kind);
  return record8.mimeType === void 0 ? true : categoryShowsInActivity(receiveCategoryForTransfer(record8.mimeType));
}
var activityStatus = (record8) => record8.status ?? "completed";
function queueActivityFacts(input) {
  const names = input.peerNameByDeviceId ?? {};
  return input.rows.filter(queueItemShowsInActivity).map((record8) => {
    const originDeviceId = record8.direction === "send" ? input.localDeviceId : record8.deviceId;
    return {
      id: record8.requestId,
      // Every row now comes from the same table. `source` survives only until the last host merge
      // is deleted, and it says "history" because that store is what this reads.
      source: "history",
      ...record8.mimeType ? { mimeType: record8.mimeType } : {},
      deviceId: record8.deviceId,
      ...originDeviceId ? { originDeviceId } : {},
      ...originDeviceId && names[originDeviceId] ? { originDeviceName: names[originDeviceId] } : {},
      direction: record8.direction,
      name: record8.fileName,
      status: activityStatus(record8),
      bytesTransferred: record8.bytesTransferred,
      totalBytes: record8.totalBytes,
      // What the row last did, which is what "2 minutes ago" should count from. A finished row's
      // last change WAS its completion, so this reads the same for it as `completedAt` did.
      updatedAt: record8.updatedAt,
      ...record8.error ? { error: record8.error } : {},
      capabilities: queueItemCapabilities(record8)
    };
  });
}
var UNKNOWN_PAIRED_DEVICE_NAME = "Paired device";
var liveCapabilities = (status2, canRetry) => activityCapabilities(status2, { retry: canRetry === true });
function queueActivityFactsWithProgress(input) {
  const facts = queueActivityFacts(input);
  const byId = new Map(facts.map((fact) => [fact.id, fact]));
  const hiddenIds = new Set(
    input.rows.filter((record8) => !queueItemShowsInActivity(record8)).map((record8) => record8.requestId)
  );
  for (const progress of input.live) {
    if (hiddenIds.has(progress.requestId) || !categoryShowsInActivity(
      progress.kind || receiveCategoryForTransfer(progress.mimeType)
    )) {
      continue;
    }
    const existing = byId.get(progress.requestId);
    const originDeviceId = progress.direction === "send" ? input.localDeviceId : progress.deviceId;
    const originDeviceName = progress.direction === "send" ? input.localDeviceName : input.peerNameByDeviceId?.[progress.deviceId];
    byId.set(progress.requestId, {
      ...existing ?? {
        id: progress.requestId,
        source: "transfer",
        deviceId: progress.deviceId,
        direction: progress.direction,
        name: progress.fileName,
        totalBytes: progress.totalBytes,
        capabilities: liveCapabilities(
          progress.status,
          input.canRetryLiveTransfer
        )
      },
      ...progress.mimeType ? { mimeType: progress.mimeType } : {},
      ...originDeviceId ? { originDeviceId } : {},
      ...originDeviceName ? { originDeviceName } : {},
      bytesTransferred: progress.bytesTransferred,
      ...progress.bytesPerSecond !== void 0 ? { bytesPerSecond: progress.bytesPerSecond } : {},
      totalBytes: progress.totalBytes,
      status: progress.status,
      ...progress.error ? { error: progress.error } : {},
      capabilities: liveCapabilities(
        progress.status,
        input.canRetryLiveTransfer
      )
    });
  }
  return [...byId.values()];
}
var KNOWLEDGE_DOCUMENT_QUEUE_KIND = "projects";
var MODEL_QUEUE_KIND = "models";
var CLIPBOARD_QUEUE_KIND = "clipboard";
var CHAT_QUEUE_KIND = "chats";
var sharedFileQueueKind = (file) => receiveCategoryForSharedFileKind(file.kind) ?? "files";
function incomingFileQueueRow(input) {
  const status2 = controlledFileSyncStatus(input.result);
  if (status2 === null) return null;
  const requestId = controlledFileActivityId(
    input.activityKind,
    input.receivingDeviceId,
    input.item.syncId
  );
  const identity = {
    requestId,
    deviceId: input.peerDeviceId,
    direction: "receive"
  };
  if (input.peerDeviceId === input.receivingDeviceId) {
    return { action: "remove", identity };
  }
  if (status2 === "remove") {
    return { action: "remove", identity };
  }
  const terminal = status2 === "completed";
  const size = input.item.fileSize ?? 0;
  return {
    action: "write",
    record: {
      ...identity,
      deviceName: input.peerDeviceName,
      fileName: input.item.name,
      ...input.item.mimeType ? { mimeType: input.item.mimeType } : {},
      kind: input.kind,
      // A file that has landed is wholly here; one still expected has whatever the host has staged.
      bytesTransferred: terminal ? size : Math.min(input.bytesTransferred ?? 0, size),
      totalBytes: size,
      status: status2,
      ...terminal ? { completedAt: input.now } : {},
      updatedAt: input.now
    }
  };
}
function outgoingFileQueueRow(input) {
  const terminal = FILE_TRANSFER_TERMINAL_STATUSES.includes(input.status);
  const size = input.item.fileSize ?? 0;
  return {
    requestId: sharedFileActivityId(input.peerDeviceId, input.item.syncId),
    deviceId: input.peerDeviceId,
    direction: "send",
    deviceName: input.peerDeviceName,
    fileName: input.item.name,
    ...input.item.mimeType ? { mimeType: input.item.mimeType } : {},
    kind: input.kind,
    bytesTransferred: input.status === "completed" ? size : Math.min(input.bytesTransferred ?? 0, size),
    totalBytes: size,
    status: input.status,
    ...input.error ? { error: input.error } : {},
    ...terminal ? { completedAt: input.now } : {},
    updatedAt: input.now
  };
}
function queuedCountByDevice(rows) {
  const counts = /* @__PURE__ */ new Map();
  for (const record8 of rows) {
    if (FILE_TRANSFER_TERMINAL_STATUSES.includes(record8.status ?? "completed")) {
      continue;
    }
    counts.set(record8.deviceId, (counts.get(record8.deviceId) ?? 0) + 1);
  }
  return counts;
}

// src/chat-stream.ts
var CHAT_STREAM_CHANNEL = "chat-stream";
var MAX_CHAT_STREAM_CONTENT_BYTES = 64 * 1024;
var MAX_CHAT_STREAM_TOOLS = 16;
var MAX_CHAT_STREAM_TOOL_NAME_BYTES = 128;
var MAX_CHAT_STREAM_TOOL_RESULT_BYTES = 16 * 1024;
var CHAT_STREAM_STALE_MS = 2e4;
var CHAT_STREAM_KEEPALIVE_MS = 1e4;
var CHAT_STREAM_SETTLE_MS = 1e4;
function startChatStreamTool(tools, name) {
  const current = tools ?? [];
  if (current.some((tool) => tool.name === name && tool.status === "running")) {
    return [...current];
  }
  const started = { name, status: "running" };
  return [...current, started].slice(-MAX_CHAT_STREAM_TOOLS);
}
function completeChatStreamTool(tools, name, result, status2 = "completed") {
  const next = [...tools ?? []];
  for (let index = next.length - 1; index >= 0; index -= 1) {
    const tool = next[index];
    if (tool?.name === name && tool.status === "running") {
      next[index] = { name, status: status2, result };
      return next;
    }
  }
  const completed = { name, status: status2, result };
  return [...next, completed].slice(-MAX_CHAT_STREAM_TOOLS);
}
var CHAT_STREAM_PHASES = /* @__PURE__ */ new Set([
  "waiting",
  "thinking",
  "answering",
  "loading_model",
  "loading_image_model",
  "generating_image",
  "loading_video_model",
  "generating_video"
]);
function chatStreamPhaseLabel(phase, progress) {
  switch (phase) {
    case "waiting":
      return "Preparing reply...";
    case "thinking":
      return "Thinking...";
    case "loading_model":
      return "Loading model...";
    case "loading_image_model":
      return "Loading image model...";
    case "generating_image":
      return progress ? `Generating image... ${progress.current}/${progress.total}` : "Generating image...";
    case "loading_video_model":
      return "Loading video model...";
    case "generating_video":
      return progress ? `Generating video... ${progress.current}/${progress.total}` : "Generating video...";
    case "answering":
      return null;
  }
}
function chatStreamPhaseFor(work) {
  if (work.kind === "video") {
    if (work.stage === "enhancing") return "thinking";
    return work.stage === "loading" ? "loading_video_model" : "generating_video";
  }
  if (work.kind === "image") {
    if (work.stage === "enhancing") return "thinking";
    return work.stage === "loading" ? "loading_image_model" : "generating_image";
  }
  if (work.modelLoading) return "loading_model";
  if (work.reasoning) return "thinking";
  if (work.content) return "answering";
  return work.thinking ? "thinking" : "waiting";
}
function chatStreamPhaseIsStatus(phase) {
  return phase === "loading_model" || phase === "loading_image_model" || phase === "generating_image" || phase === "loading_video_model" || phase === "generating_video";
}
function chatStreamPreviewHasMessageBody(preview) {
  const content = preview.content.trim();
  return Boolean(content && content !== "-" || preview.reasoning?.trim());
}
function chatStreamPreviewExpired(preview, now) {
  if (preview.completion === "discarded") return true;
  const age = now - preview.updatedAt;
  return age > (preview.complete ? CHAT_STREAM_SETTLE_MS : CHAT_STREAM_STALE_MS);
}
function chatStreamPreviewRows(previews, conversationId, now = Date.now()) {
  if (!previews || !conversationId) return [];
  const newestByDevice = /* @__PURE__ */ new Map();
  for (const preview of previews) {
    if (preview.conversationId !== conversationId) continue;
    if (chatStreamPreviewExpired(preview, now)) continue;
    const held = newestByDevice.get(preview.deviceId);
    if (!held || preview.updatedAt > held.updatedAt) {
      newestByDevice.set(preview.deviceId, preview);
    }
  }
  return [...newestByDevice.values()].sort((a, b) => a.updatedAt - b.updatedAt).map((preview) => ({
    id: `remote-stream:${preview.messageId}`,
    messageId: preview.messageId,
    content: preview.content,
    reasoning: preview.reasoning || void 0,
    phase: phaseOf(preview),
    ...preview.progress ? { progress: preview.progress } : {},
    ...preview.tools?.length ? { tools: preview.tools } : {},
    deviceId: preview.deviceId
  }));
}
function isRecord2(value) {
  return typeof value === "object" && value !== null;
}
function admissibleText(value) {
  return typeof value === "string" && value.length <= MAX_CHAT_STREAM_CONTENT_BYTES;
}
function isChatStreamPhase(value) {
  return typeof value === "string" && CHAT_STREAM_PHASES.has(value);
}
function isChatStreamCompletion(value) {
  return value === "record_pending" || value === "discarded";
}
function isChatStreamProgress(value) {
  if (!isRecord2(value)) return false;
  return typeof value.current === "number" && Number.isFinite(value.current) && value.current >= 0 && typeof value.total === "number" && Number.isFinite(value.total) && value.total > 0 && value.current <= value.total;
}
function isChatStreamTools(value) {
  if (!Array.isArray(value) || value.length > MAX_CHAT_STREAM_TOOLS)
    return false;
  let resultBytes = 0;
  for (const tool of value) {
    if (!isRecord2(tool)) return false;
    if (typeof tool.name !== "string" || tool.name.length === 0 || tool.name.length > MAX_CHAT_STREAM_TOOL_NAME_BYTES || typeof tool.status !== "string" || !["running", "completed", "failed", "pending"].includes(tool.status) || tool.result !== void 0 && (typeof tool.result !== "string" || tool.result.length > MAX_CHAT_STREAM_TOOL_RESULT_BYTES)) {
      return false;
    }
    if (tool.status !== "running" && typeof tool.result !== "string")
      return false;
    resultBytes += typeof tool.result === "string" ? tool.result.length : 0;
  }
  return resultBytes <= MAX_CHAT_STREAM_CONTENT_BYTES;
}
function phaseOf(frame2) {
  if (frame2.phase && isChatStreamPhase(frame2.phase)) return frame2.phase;
  if (frame2.reasoning) return "thinking";
  if (frame2.content) return "answering";
  return "waiting";
}
function isChatStreamFrame(value) {
  if (!isRecord2(value)) return false;
  return typeof value.conversationId === "string" && value.conversationId.length > 0 && value.conversationId.length <= 256 && typeof value.messageId === "string" && value.messageId.length > 0 && value.messageId.length <= 256 && typeof value.seq === "number" && Number.isSafeInteger(value.seq) && value.seq >= 0 && admissibleText(value.content) && (value.reasoning === void 0 || admissibleText(value.reasoning)) && // Any string is admissible here, and `phaseOf` decides whether this build understands it.
  // Rejecting the WHOLE frame on an unrecognised phase made every added phase a breaking wire
  // change: the peer would drop the frame entirely - losing its content, reasoning and tools -
  // rather than degrade to the state it already knew how to draw.
  (value.phase === void 0 || typeof value.phase === "string") && (value.progress === void 0 || isChatStreamProgress(value.progress)) && (value.tools === void 0 || isChatStreamTools(value.tools)) && typeof value.done === "boolean" && (value.completion === void 0 || value.done && isChatStreamCompletion(value.completion));
}
var ChatStreamCoordinator = class {
  constructor(options) {
    this.options = options;
    this.staleMs = options.staleMs ?? CHAT_STREAM_STALE_MS;
    this.settleMs = options.settleMs ?? CHAT_STREAM_SETTLE_MS;
  }
  previews = /* @__PURE__ */ new Map();
  staleMs;
  settleMs;
  /**
   * Apply a frame from a peer. Returns true when the visible previews changed.
   *
   * A `done` frame does NOT retire the preview - it finalises its text and marks it complete. The
   * preview is only dropped once the durable record actually exists (`noteDurableRecord`), because
   * the op arrives strictly after the frame: retiring on `done` would blank the answer and then
   * re-show it, which is exactly what "the message disappeared" looks like.
   */
  accept(deviceId, frame2) {
    if (!isChatStreamFrame(frame2)) return false;
    const key = this.key(deviceId, frame2.messageId);
    const existing = this.previews.get(key);
    if (existing && frame2.seq <= existing.seq) return false;
    this.previews.set(key, {
      conversationId: frame2.conversationId,
      messageId: frame2.messageId,
      content: frame2.content,
      reasoning: frame2.reasoning,
      phase: phaseOf(frame2),
      ...frame2.progress ? { progress: frame2.progress } : {},
      ...frame2.tools?.length ? { tools: frame2.tools } : {},
      seq: frame2.seq,
      deviceId,
      updatedAt: this.options.now(),
      complete: frame2.done,
      ...frame2.completion ? { completion: frame2.completion } : {}
    });
    this.publish();
    return true;
  }
  /**
   * A durable message landed for this conversation: retire any finished preview it replaces.
   *
   * Scoped two ways. Finished previews only - a peer still generating keeps its live preview, since
   * the arriving op is not that reply's record. And, when the record's origin device is known, only
   * that device's previews: another peer's finished reply is waiting for its own op, and dropping it
   * here would blank a message that has not arrived yet.
   */
  noteDurableRecord(conversationId, deviceId, messageId) {
    let changed = false;
    for (const [key, preview] of this.previews) {
      if (preview.conversationId !== conversationId) continue;
      if (messageId !== void 0 && preview.messageId === messageId) {
        this.previews.delete(key);
        changed = true;
        continue;
      }
      if (deviceId !== void 0 && preview.deviceId !== deviceId) continue;
      if (preview.complete) {
        this.previews.delete(key);
        changed = true;
      }
    }
    if (changed) this.publish();
    return changed;
  }
  /**
   * A local resend/regenerate replaced this conversation's reply, so drop every preview it holds now.
   *
   * Unlike noteDurableRecord (which waits for the op and only retires the reply it replaces), this is
   * the explicit user action "redo this turn": the reply on screen is being superseded, so it must go
   * immediately whether or not its durable op has landed. The caller also tombstones each preview's
   * record, so the origin's op cannot re-materialise the reply after it is gone.
   */
  discardConversation(conversationId) {
    let changed = false;
    for (const [key, preview] of this.previews) {
      if (preview.conversationId === conversationId) {
        this.previews.delete(key);
        changed = true;
      }
    }
    if (changed) this.publish();
    return changed;
  }
  /** Previews for one conversation, excluding any that went quiet. */
  forConversation(conversationId) {
    return this.active().filter(
      (preview) => preview.conversationId === conversationId
    );
  }
  /** Drop previews whose sender stopped mid-reply. Returns true when something was removed. */
  expireStale() {
    let changed = false;
    for (const [key, preview] of this.previews) {
      if (this.expired(preview)) {
        this.previews.delete(key);
        changed = true;
      }
    }
    if (changed) this.publish();
    return changed;
  }
  /** Forget everything from a device that disconnected or lost trust. */
  forgetDevice(deviceId) {
    let changed = false;
    for (const [key, preview] of this.previews) {
      if (preview.deviceId === deviceId) {
        this.previews.delete(key);
        changed = true;
      }
    }
    if (changed) this.publish();
    return changed;
  }
  active() {
    return [...this.previews.values()].filter(
      (preview) => preview.completion !== "discarded" && !this.expired(preview)
    );
  }
  /**
   * A finished preview is held only long enough for its op to arrive; a live one is held for as long
   * as a slow model might plausibly still be thinking.
   */
  expired(preview) {
    const age = this.options.now() - preview.updatedAt;
    return age > (preview.complete ? this.settleMs : this.staleMs);
  }
  key(deviceId, messageId) {
    return `${deviceId}:${messageId}`;
  }
  publish() {
    this.options.onChange?.(this.active());
  }
};
var ChatStreamSender = class {
  constructor(conversationId, messageId, options) {
    this.conversationId = conversationId;
    this.messageId = messageId;
    this.options = options;
    this.minIntervalMs = options.minIntervalMs ?? 100;
  }
  seq = 0;
  lastSentAt = 0;
  flushTimer;
  pending = null;
  latest = { content: "", phase: "waiting" };
  minIntervalMs;
  /** Offer the latest cumulative text. Sends now, or holds it for the next window. */
  push(content, reasoning, phase, progress, tools) {
    const phaseChanged = phase !== this.latest.phase;
    this.pending = { content, reasoning, phase, progress, tools };
    this.latest = { content, reasoning, phase, progress, tools };
    const now = this.options.now();
    if (!phaseChanged && now - this.lastSentAt < this.minIntervalMs) {
      if (!this.flushTimer) {
        this.flushTimer = setTimeout(() => {
          this.flushTimer = void 0;
          this.flush();
        }, this.minIntervalMs - (now - this.lastSentAt));
      }
      return;
    }
    this.flush();
  }
  /** Whether any frame has been sent for this reply. */
  started() {
    return this.seq > 0;
  }
  /** Send whatever is held. Hosts call this on a timer so a final partial frame is not stranded. */
  flush() {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = void 0;
    }
    if (!this.pending) return;
    const { content, reasoning, phase, progress, tools } = this.pending;
    this.pending = null;
    this.lastSentAt = this.options.now();
    this.options.send({
      conversationId: this.conversationId,
      messageId: this.messageId,
      seq: this.seq++,
      content,
      reasoning,
      phase,
      ...progress ? { progress } : {},
      ...tools?.length ? { tools } : {},
      done: false
    });
  }
  /** Resend the current state while a model or tool is working without producing new output. */
  keepAlive() {
    this.pending = { ...this.latest };
    this.flush();
  }
  /**
   * Close the stream, handing the peer the final text.
   *
   * Carries `latest` rather than nothing: the throttle may have swallowed the last push, and this is
   * the frame that guarantees the receiver ends up with the whole reply. Always sent, even when
   * nothing was streamed, otherwise a peer that saw frames would hold a preview until it went stale.
   */
  complete(completion = "record_pending") {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = void 0;
    }
    this.pending = null;
    this.lastSentAt = this.options.now();
    const discarded = completion === "discarded";
    this.options.send({
      conversationId: this.conversationId,
      messageId: this.messageId,
      seq: this.seq++,
      content: discarded ? "" : this.latest.content,
      reasoning: discarded ? void 0 : this.latest.reasoning,
      phase: this.latest.phase,
      ...!discarded && this.latest.progress ? { progress: this.latest.progress } : {},
      ...!discarded && this.latest.tools?.length ? { tools: this.latest.tools } : {},
      done: true,
      completion
    });
  }
};

// src/chat-stream-orchestrator.ts
var ChatStreamOrchestrator = class {
  constructor(host) {
    this.host = host;
    this.coordinator = new ChatStreamCoordinator({
      now: () => host.now(),
      onChange: (previews) => this.publish(previews)
    });
  }
  coordinator;
  senders = /* @__PURE__ */ new Map();
  lastObserved = /* @__PURE__ */ new Map();
  previewList = [];
  loggedSendBlocked = false;
  /** The previews currently worth drawing. */
  previews() {
    return this.previewList;
  }
  /**
   * Report this device's streaming state. Safe to call on every token and every state change.
   *
   * Idempotent by construction: pushing the same cumulative text twice sends at most one extra
   * frame, and `null` twice completes once.
   */
  observeLocalStream(state) {
    if (!state) {
      this.completeAll();
      return;
    }
    if ("completion" in state) {
      this.complete(state.conversationId, state.completion);
      return;
    }
    const snapshot = state;
    if (!this.host.canSend()) {
      if (!this.loggedSendBlocked) {
        this.loggedSendBlocked = true;
        this.host.log?.("[ChatStream] not sending: chat sharing is off");
      }
      this.completeAll();
      return;
    }
    this.loggedSendBlocked = false;
    const { conversationId, content, reasoning, messageId, progress, tools } = snapshot;
    const phase = snapshot.phase ?? (reasoning ? "thinking" : content ? "answering" : "waiting");
    const fingerprint = `${phase}:${progress?.current ?? ""}/${progress?.total ?? ""}:${content.length}:${reasoning?.length ?? 0}:${content}${reasoning ?? ""}:${JSON.stringify(tools ?? [])}`;
    if (this.lastObserved.get(conversationId) === fingerprint) return;
    this.lastObserved.set(conversationId, fingerprint);
    for (const openId of [...this.senders.keys()]) {
      if (openId !== conversationId) this.complete(openId);
    }
    const open = this.senders.get(conversationId);
    if (open && messageId !== void 0 && open.messageId !== messageId) {
      this.complete(conversationId);
    }
    const unnamedReplyRestart = phase === "waiting" && content.length === 0 && !reasoning && messageId === void 0;
    if (unnamedReplyRestart && this.senders.get(conversationId)?.sender.started()) {
      this.complete(conversationId);
    }
    if (unnamedReplyRestart) return;
    this.senderFor(conversationId, messageId).push(
      content,
      reasoning || void 0,
      phase,
      progress,
      tools
    );
  }
  /** A frame arrived from a peer. Returns whether the visible previews changed. */
  acceptFrame(deviceId, frame2) {
    if (!this.host.canReceive(deviceId)) {
      this.host.log?.(
        `[ChatStream] refused frame from ${short2(deviceId)}: receiving chats from it is off`
      );
      return false;
    }
    const applied = this.coordinator.accept(deviceId, frame2);
    this.host.log?.(
      `[ChatStream] recv device=${short2(deviceId)} applied=${applied}`
    );
    return applied;
  }
  /**
   * The durable message for a conversation landed, so any finished preview it replaces can go.
   *
   * Hosts call this from wherever chat records are applied, passing the record's origin device when
   * they know it. Until it fires, a finished preview keeps rendering - which is why the answer no
   * longer blinks out on completion and back in when the op arrives.
   */
  noteDurableRecord(conversationId, deviceId, messageId) {
    this.coordinator.noteDurableRecord(conversationId, deviceId, messageId);
  }
  /**
   * A local resend/regenerate for this conversation replaced its reply: drop every live preview it
   * holds. The record layer tombstones the durable message separately, so the reply cannot return.
   */
  discardConversation(conversationId) {
    return this.coordinator.discardConversation(conversationId);
  }
  /** A peer went away: drop its half-written replies rather than leave them frozen on screen. */
  forgetDevice(deviceId) {
    this.coordinator.forgetDevice(deviceId);
  }
  /** Drop previews whose sender went quiet. Hosts may call this on a timer; optional. */
  expireStale() {
    this.coordinator.expireStale();
  }
  /** Keep a valid live preview visible while the model is busy but produces no new stream chunk. */
  keepAlive() {
    for (const { sender } of this.senders.values()) sender.keepAlive();
  }
  /** Close every open stream. Called on shutdown so peers do not hold previews until they rot. */
  stop() {
    this.completeAll();
  }
  completeAll(completion = "record_pending") {
    for (const conversationId of [...this.senders.keys()]) {
      this.complete(conversationId, completion);
    }
  }
  complete(conversationId, completion = "record_pending") {
    const open = this.senders.get(conversationId);
    if (!open) return;
    this.senders.delete(conversationId);
    this.lastObserved.delete(conversationId);
    open.sender.complete(completion);
  }
  senderFor(conversationId, messageId) {
    const existing = this.senders.get(conversationId);
    if (existing) return existing.sender;
    const id = messageId ?? this.host.uuid();
    if (messageId === void 0) {
      this.host.log?.(
        "[ChatStream] no durable message id for this reply: its preview retires on completion, not on the record"
      );
    }
    const sender = new ChatStreamSender(conversationId, id, {
      now: () => this.host.now(),
      send: (frame2) => this.broadcast(frame2)
    });
    this.senders.set(conversationId, { messageId: id, sender });
    return sender;
  }
  broadcast(frame2) {
    const deviceIds = this.host.connectedDeviceIds();
    let accepted = 0;
    for (const deviceId of deviceIds) {
      if (this.host.send(deviceId, frame2)) accepted += 1;
    }
    this.host.log?.(
      `[ChatStream] send seq=${frame2.seq} done=${frame2.done} phase=${frame2.phase ?? "-"} completion=${frame2.completion ?? "-"} chars=${frame2.content.length} peers=${deviceIds.length} accepted=${accepted}`
    );
  }
  publish(previews) {
    this.previewList = previews;
    this.host.log?.(
      `[ChatStream] previews=${previews.length} conversations=${previews.map((preview) => short2(preview.conversationId)).join(",")}`
    );
    this.host.onPreviewsChanged(previews);
  }
};
function short2(id) {
  return id.slice(0, 8);
}

// src/ambient-directory-rules.ts
var incompleteFilePattern = /\.(?:crdownload|download|part|partial|tmp)$/i;
var screenshotNamePattern = /^(?:screenshot|screen shot)\b/i;
var screenshotExtensionPattern = /\.(?:png|jpe?g|heic|webp)$/i;
var validSeenRecord = (value) => {
  if (!value || typeof value !== "object") return false;
  const record8 = value;
  return typeof record8.sourceKey === "string" && record8.sourceKey.length > 0 && typeof record8.syncId === "string" && record8.syncId.length > 0 && typeof record8.ingestedAt === "number" && Number.isFinite(record8.ingestedAt) && record8.ingestedAt >= 0;
};
function ambientDirectoryContentKey(input) {
  return JSON.stringify([input.name.trim().toLowerCase(), input.fileSize]);
}
function ambientDirectorySourceKey(input) {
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
    input.modifiedAt
  ]);
}
function admitAmbientDirectoryCandidate(kind, candidate) {
  const leaf = candidate.name.trim();
  if (!leaf || !candidate.sourceId || leaf.startsWith(".") || incompleteFilePattern.test(leaf) || !Number.isFinite(candidate.fileSize) || candidate.fileSize <= 0 || !Number.isFinite(candidate.modifiedAt) || candidate.modifiedAt < 0 || candidate.arrivalAt !== void 0 && (!Number.isFinite(candidate.arrivalAt) || candidate.arrivalAt < 0)) {
    return false;
  }
  return kind !== "screenshot" || screenshotNamePattern.test(leaf) && screenshotExtensionPattern.test(leaf);
}
var defaultSourceCopy = (kind) => kind === "download" ? {
  title: "Downloads folder",
  description: "Choose a Files folder. Off Grid AI scans new completed files while the app is open."
} : {
  title: "Screenshots folder",
  description: "Choose a screenshots folder. Off Grid AI scans new images while the app is open."
};
var sourceCopy = (kind, access) => ({
  ...defaultSourceCopy(kind),
  ...access?.description ? { description: access.description } : {},
  ...access?.limitation ? { limitation: access.limitation } : {}
});
var sourceActions = (availability, access) => {
  const { supported, configured, busy, upgradable } = availability;
  const offerUpgrade = upgradable && access?.upgrade !== void 0;
  return {
    configure: {
      visible: supported && !configured,
      enabled: supported && !configured && !busy,
      label: access?.configureLabel ?? "Choose folder"
    },
    rescan: {
      visible: configured,
      enabled: configured && !busy,
      label: "Scan now"
    },
    remove: {
      visible: configured,
      enabled: configured && !busy,
      label: "Stop watching"
    },
    ...offerUpgrade && access?.upgrade ? {
      upgrade: {
        visible: supported,
        enabled: supported && !busy,
        label: access.upgrade.label
      }
    } : {}
  };
};

// src/ambient-directory-source.ts
var DEFAULT_COMPLETED_FILE_SETTLE_MS = 1e3;
var DEFAULT_AMBIENT_DIRECTORY_HISTORY_LIMIT = 2e3;
var AMBIENT_DIRECTORY_TIMESTAMP_TOLERANCE_MS = 2e3;
var AmbientDirectorySource = class {
  constructor(options) {
    this.options = options;
    this.now = options.now ?? Date.now;
    this.completedFileSettleMs = options.completedFileSettleMs ?? DEFAULT_COMPLETED_FILE_SETTLE_MS;
    this.historyLimit = options.historyLimit ?? DEFAULT_AMBIENT_DIRECTORY_HISTORY_LIMIT;
    this.state = options.adapter.supported ? "unconfigured" : "unsupported";
  }
  now;
  completedFileSettleMs;
  historyLimit;
  grant;
  state;
  issue;
  /** Items the last scan could not take. Reset when a scan starts, so it describes that scan. */
  skipped = 0;
  /** Content keys of files this device received FROM the mesh, which must never be shared back. */
  fromMesh = /* @__PURE__ */ new Set();
  lastScanReason;
  lastScannedAt;
  seen = /* @__PURE__ */ new Map();
  /** Nothing modified at or before this moment is an arrival. Set when watching starts. */
  since;
  /** True only between drawing the opt-in line and the first scan after it. See timestampTolerance. */
  atOptInBoundary = false;
  initialized = false;
  scanPromise;
  queuedReason;
  stopObserving;
  settleTimer;
  snapshot() {
    const access = this.options.adapter.access?.();
    const availability = {
      supported: this.options.adapter.supported,
      configured: this.grant !== void 0,
      busy: this.state === "scanning",
      upgradable: this.options.adapter.upgrade !== void 0
    };
    return {
      kind: this.options.kind,
      state: this.state,
      supported: availability.supported,
      configured: availability.configured,
      lastScanReason: this.lastScanReason,
      lastScannedAt: this.lastScannedAt,
      issue: this.issue,
      skipped: this.skipped > 0 ? this.skipped : void 0,
      copy: sourceCopy(this.options.kind, access),
      actions: sourceActions(availability, access)
    };
  }
  /**
   * Take the wider access the host offered, then look again with it.
   *
   * The scan matters: the whole point of asking is that the folder holds files the narrower access
   * could not see, and they should appear without the user hunting for a Scan now button.
   */
  async upgrade() {
    if (!this.options.adapter.upgrade) return this.snapshot();
    await this.options.adapter.upgrade();
    if (!this.grant) return this.publish();
    return this.baseline(this.grant);
  }
  async start() {
    if (this.initialized) return this.snapshot();
    this.initialized = true;
    if (!this.options.adapter.supported) {
      this.issue = this.options.adapter.unsupportedIssue ?? "This device does not provide a selectable folder source.";
      return this.publish();
    }
    const loaded = await this.options.persistence.load();
    this.seen = new Map(
      loaded.filter(validSeenRecord).map((record8) => [record8.sourceKey, { ...record8 }])
    );
    const watermark = await this.options.persistence.loadWatermark?.();
    this.since = typeof watermark === "number" && Number.isFinite(watermark) && watermark > 0 ? watermark : void 0;
    this.grant = await this.options.adapter.loadGrant();
    if (!this.grant) {
      this.state = "unconfigured";
      this.issue = void 0;
      return this.publish();
    }
    await this.bindObserver();
    if (this.options.persistence.saveWatermark && this.since === void 0) {
      return this.baseline(this.grant);
    }
    return this.scan("start");
  }
  async configure() {
    if (!this.options.adapter.supported) return this.snapshot();
    const grant = await this.options.adapter.authorize();
    if (!grant) return this.snapshot();
    await this.options.adapter.saveGrant(grant);
    this.grant = grant;
    this.issue = void 0;
    this.state = "idle";
    await this.bindObserver();
    return this.baseline(grant);
  }
  async remove() {
    this.clearObserver();
    await this.options.adapter.clearGrant();
    this.grant = void 0;
    this.issue = void 0;
    this.since = void 0;
    this.state = this.options.adapter.supported ? "unconfigured" : "unsupported";
    return this.publish();
  }
  foreground() {
    return this.scan("foreground");
  }
  rescan() {
    return this.scan("manual");
  }
  /** A new sharing choice starts at this moment, without revisiting files from the old choice. */
  async beginFromNow() {
    if (!this.grant) return this.snapshot();
    this.since = this.now();
    this.atOptInBoundary = false;
    await this.options.persistence.saveWatermark?.(this.since);
    return this.publish();
  }
  async scan(reason) {
    if (!this.grant || !this.options.adapter.supported) {
      return this.snapshot();
    }
    if (this.scanPromise) {
      this.queuedReason = reason;
      return this.scanPromise;
    }
    this.scanPromise = this.drainScans(reason).finally(() => {
      this.scanPromise = void 0;
    });
    return this.scanPromise;
  }
  async drainScans(reason) {
    let nextReason = reason;
    let snapshot = this.snapshot();
    while (nextReason) {
      const currentReason = nextReason;
      this.queuedReason = void 0;
      snapshot = await this.performScan(currentReason);
      nextReason = this.queuedReason;
    }
    return snapshot;
  }
  stop() {
    this.clearObserver();
  }
  /**
   * A file this device received from a paired device.
   *
   * Told to the source rather than inferred, because only the host knows a file came off the mesh.
   * From then on a watcher that meets the same name and size treats it as already handled, so saving
   * a received file into a watched folder cannot bounce it back to the device that sent it.
   */
  noteReceivedFromMesh(file) {
    this.fromMesh.add(ambientDirectoryContentKey(file));
  }
  async performScan(reason) {
    const grant = this.grant;
    if (!grant) return this.snapshot();
    this.state = "scanning";
    this.issue = void 0;
    this.skipped = 0;
    this.lastScanReason = reason;
    this.publish();
    try {
      const candidates = await this.options.adapter.enumerate(grant);
      let retryAt;
      for (const candidate of candidates) {
        if (!admitAmbientDirectoryCandidate(this.options.kind, candidate)) {
          continue;
        }
        const arrivalAt = candidate.arrivalAt ?? candidate.modifiedAt;
        if (this.since !== void 0 && arrivalAt < this.since - this.timestampTolerance()) {
          continue;
        }
        const stableAt = candidate.modifiedAt + this.completedFileSettleMs;
        if (stableAt > this.now()) {
          retryAt = Math.min(retryAt ?? stableAt, stableAt);
          continue;
        }
        const sourceKey = ambientDirectorySourceKey({
          kind: this.options.kind,
          sourceId: candidate.sourceId,
          fileSize: candidate.fileSize,
          modifiedAt: Math.max(candidate.modifiedAt, arrivalAt)
        });
        if (this.seen.has(sourceKey)) continue;
        if (this.fromMesh.has(ambientDirectoryContentKey(candidate))) continue;
        try {
          const syncId = this.options.generateId();
          const descriptor = createSharedFileDescriptor({
            syncId,
            kind: this.options.kind,
            name: candidate.name,
            mimeType: candidate.mimeType,
            fileSize: candidate.fileSize,
            createdAt: candidate.createdAt,
            width: candidate.width,
            height: candidate.height,
            durationSeconds: candidate.durationSeconds,
            metadataJson: candidate.metadataJson
          });
          if (!descriptor) throw new Error(`cannot describe ${candidate.name}`);
          const staged = await this.options.adapter.stage(grant, candidate);
          await this.options.ingest(descriptor, staged);
          this.seen.set(sourceKey, {
            sourceKey,
            syncId,
            ingestedAt: this.now()
          });
          await this.persistSeen();
        } catch {
          this.skipped += 1;
        }
      }
      this.lastScannedAt = this.now();
      this.state = "idle";
      this.atOptInBoundary = false;
      if (retryAt !== void 0) this.scheduleSettleScan(retryAt);
      return this.publish();
    } catch (error) {
      this.state = "failed";
      this.issue = error instanceof Error ? error.message : "Could not scan this folder.";
      return this.publish();
    }
  }
  /**
   * How far behind the line a file may be stamped and still count as an arrival.
   *
   * Only at the opt-in boundary. The tolerance exists because a file created moments AFTER the user
   * turned sharing on can be stamped a little before it - Linux ctime and Android MediaStore round
   * behind Date.now() - and the baseline's own source keys are what stop it re-taking files that were
   * genuinely already there.
   *
   * Those keys are bounded and evict; the watermark is one number and does not. So on a later launch
   * the tolerance would be the ONLY gate, and it would hand back every file stamped within two
   * seconds of the line, every time the app opened. A file that old is history, not a rounding
   * artefact: past the boundary the line is exact.
   */
  timestampTolerance() {
    return this.atOptInBoundary ? AMBIENT_DIRECTORY_TIMESTAMP_TOLERANCE_MS : 0;
  }
  async baseline(grant) {
    this.state = "scanning";
    this.issue = void 0;
    this.skipped = 0;
    this.lastScanReason = "manual";
    this.publish();
    try {
      const candidates = await this.options.adapter.enumerate(grant);
      const ingestedAt = this.now();
      for (const candidate of candidates) {
        if (!admitAmbientDirectoryCandidate(this.options.kind, candidate)) {
          continue;
        }
        const sourceKey = ambientDirectorySourceKey({
          kind: this.options.kind,
          sourceId: candidate.sourceId,
          fileSize: candidate.fileSize,
          modifiedAt: Math.max(
            candidate.modifiedAt,
            candidate.arrivalAt ?? candidate.modifiedAt
          )
        });
        if (!this.seen.has(sourceKey)) {
          this.seen.set(sourceKey, {
            sourceKey,
            syncId: this.options.generateId(),
            ingestedAt
          });
        }
      }
      if (this.options.persistence.saveWatermark && this.since === void 0) {
        this.since = ingestedAt;
        await this.options.persistence.saveWatermark(this.since);
        this.atOptInBoundary = true;
      }
      await this.persistSeen();
      this.lastScannedAt = ingestedAt;
      this.state = "idle";
      return this.publish();
    } catch (error) {
      this.state = "failed";
      this.issue = error instanceof Error ? error.message : "Could not scan this folder.";
      return this.publish();
    }
  }
  async bindObserver() {
    this.clearObserver();
    if (!this.grant || !this.options.adapter.observe) return;
    this.stopObserving = await this.options.adapter.observe(this.grant, () => {
      void this.scan("watch");
    });
  }
  clearObserver() {
    this.stopObserving?.();
    this.stopObserving = void 0;
    if (this.settleTimer) clearTimeout(this.settleTimer);
    this.settleTimer = void 0;
  }
  scheduleSettleScan(stableAt) {
    if (this.settleTimer) clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(
      () => {
        this.settleTimer = void 0;
        void this.scan("watch");
      },
      Math.max(0, stableAt - this.now())
    );
  }
  async persistSeen() {
    const records = [...this.seen.values()].sort((a, b) => b.ingestedAt - a.ingestedAt).slice(0, this.historyLimit);
    this.seen = new Map(records.map((record8) => [record8.sourceKey, record8]));
    await this.options.persistence.save(records);
  }
  publish() {
    const snapshot = this.snapshot();
    this.options.onChanged?.(snapshot);
    return snapshot;
  }
};

// src/model-transfer-jobs.ts
var DEFAULT_HISTORY_LIMIT = 50;
var TERMINAL = [
  "completed",
  "failed",
  "cancelled"
];
function isModelTransferActive(job) {
  return !TERMINAL.includes(job.phase);
}
function modelTransferPercent(job) {
  if (job.phase === "completed") return 100;
  if (job.bytesTotal <= 0) return 0;
  return Math.min(
    100,
    Math.round(job.bytesTransferred / job.bytesTotal * 100)
  );
}
var SENDING_COPY = {
  queued: "Waiting to send",
  preparing: "Checking the file",
  offering: "Asking the other device",
  transferring: "Sending",
  verifying: "Verifying",
  installing: "Adding to Models",
  completed: "Sent",
  failed: "Failed",
  cancelled: "Cancelled"
};
var RECEIVING_COPY = {
  queued: "Waiting to receive",
  preparing: "Getting ready",
  offering: "Incoming",
  transferring: "Receiving",
  verifying: "Verifying",
  installing: "Adding to Models",
  completed: "Added to Models",
  failed: "Failed",
  cancelled: "Cancelled"
};
function modelTransferStatusLine(job) {
  if (job.phase === "failed" && job.error) return job.error;
  const copy = job.direction === "send" ? SENDING_COPY : RECEIVING_COPY;
  return copy[job.phase];
}
function projectModelTransfers(jobs) {
  return [...jobs].sort((a, b) => b.updatedAt - a.updatedAt).map((job) => {
    const active = isModelTransferActive(job);
    return {
      ...job,
      percent: modelTransferPercent(job),
      statusLine: modelTransferStatusLine(job),
      active,
      actions: {
        cancel: { visible: active, enabled: active },
        retry: {
          visible: job.phase === "failed" && job.direction === "send",
          enabled: job.phase === "failed" && job.direction === "send"
        },
        dismiss: { visible: !active, enabled: !active }
      }
    };
  });
}
function modelTransferMatchesModel(job, modelId) {
  return job.modelId === modelId || job.requestedModelId === modelId;
}
var validJob = (value) => {
  if (!value || typeof value !== "object") return false;
  const job = value;
  return typeof job.id === "string" && job.id.length > 0 && (job.direction === "send" || job.direction === "receive") && typeof job.peerDeviceId === "string" && typeof job.modelId === "string" && typeof job.modelName === "string" && typeof job.bytesTotal === "number" && typeof job.bytesTransferred === "number" && typeof job.phase === "string" && typeof job.startedAt === "number" && typeof job.updatedAt === "number";
};
var ModelTransferJobStore = class {
  constructor(options) {
    this.options = options;
  }
  jobs = /* @__PURE__ */ new Map();
  loaded = false;
  async load() {
    if (this.loaded) return;
    this.loaded = true;
    const stored = await this.options.persistence.load();
    for (const value of stored) {
      if (!validJob(value)) continue;
      const job = { ...value };
      if (isModelTransferActive(job)) {
        job.phase = "failed";
        job.error = "Interrupted when the app closed";
      }
      this.jobs.set(job.id, job);
    }
    this.publish();
  }
  list() {
    return [...this.jobs.values()];
  }
  /** The job moving this model to this peer, if one is live. */
  activeFor(peerDeviceId, modelId) {
    return this.list().find(
      (job) => job.peerDeviceId === peerDeviceId && isModelTransferActive(job) && (modelId === void 0 || job.modelId === modelId)
    );
  }
  start(input) {
    const at = this.now();
    const job = {
      ...input,
      id: this.options.generateId(),
      bytesTransferred: 0,
      phase: "preparing",
      startedAt: at,
      updatedAt: at,
      requestIds: []
    };
    this.jobs.set(job.id, job);
    this.publish();
    return job;
  }
  update(jobId, change) {
    const existing = this.jobs.get(jobId);
    if (!existing) return void 0;
    if (!isModelTransferActive(existing) && change.phase === void 0) {
      return existing;
    }
    const { requestId, ...fields } = change;
    const at = this.now();
    const beginsTransfer = change.phase === "transferring" && existing.transferStartedAt === void 0;
    const job = {
      ...existing,
      ...fields,
      ...beginsTransfer ? {
        transferStartedAt: at,
        transferStartedBytes: change.bytesTransferred ?? existing.bytesTransferred
      } : {},
      requestIds: requestId && !existing.requestIds.includes(requestId) ? [...existing.requestIds, requestId] : existing.requestIds,
      updatedAt: at
    };
    this.jobs.set(jobId, job);
    this.trim();
    this.publish();
    return job;
  }
  dismiss(jobId) {
    const job = this.jobs.get(jobId);
    if (!job || isModelTransferActive(job)) return;
    this.jobs.delete(jobId);
    this.publish();
  }
  trim() {
    const limit = this.options.historyLimit ?? DEFAULT_HISTORY_LIMIT;
    const finished = this.list().filter((job) => !isModelTransferActive(job)).sort((a, b) => a.updatedAt - b.updatedAt);
    for (const job of finished.slice(0, Math.max(0, finished.length - limit))) {
      this.jobs.delete(job.id);
    }
  }
  publish() {
    const jobs = this.list();
    this.options.onChanged?.(jobs);
    void this.options.persistence.save(jobs);
  }
  now() {
    return this.options.now?.() ?? Date.now();
  }
};

// src/model-transfer-picker.ts
var MODEL_TRANSFER_CATEGORIES = [
  "text",
  "image",
  "video",
  "voice",
  "transcription"
];
var MODEL_TRANSFER_CATEGORY_LABELS = {
  text: "Text",
  image: "Image",
  video: "Video",
  voice: "Voice",
  transcription: "Transcription"
};
function modelTransferCategory(kind) {
  if (kind === "text" || kind === "vision") return "text";
  if (kind === "image") return "image";
  if (kind === "video") return "video";
  if (kind === "voice") return "voice";
  if (kind === "transcription" || kind === "whisper") {
    return "transcription";
  }
  return null;
}
function groupModelTransferItems(items, filter = "all") {
  return MODEL_TRANSFER_CATEGORIES.filter(
    (category) => filter === "all" || category === filter
  ).map((category) => ({
    category,
    label: MODEL_TRANSFER_CATEGORY_LABELS[category],
    items: items.filter(
      (item) => modelTransferCategory(item.kind) === category
    )
  })).filter((section) => section.items.length > 0);
}

// src/model-package-state.ts
function modelPackagePhase(files) {
  if (files.length === 0) return "queued";
  if (files.some((file) => file.state === "failed")) return "failed";
  if (files.every((file) => file.state === "completed")) return "completed";
  if (files.some((file) => file.state === "verifying")) return "verifying";
  if (files.some(
    (file) => file.state === "transferring" || file.state === "completed"
  )) {
    return "transferring";
  }
  return "queued";
}
function modelPackageBytes(files) {
  let transferred = 0;
  let total = 0;
  for (const file of files) {
    total += file.sizeBytes;
    transferred += file.state === "completed" ? file.sizeBytes : Math.min(file.bytesTransferred ?? 0, file.sizeBytes);
  }
  return { transferred, total };
}
function nextUnfinishedFile(files) {
  return files.find((file) => file.state !== "completed");
}
function modelPackageIsComplete(files) {
  return modelPackagePhase(files) === "completed";
}

// src/model-package-transfer.ts
function errorMessage3(error) {
  return error instanceof Error ? error.message : String(error);
}
function assertPackageId(packageId) {
  if (!/^[A-Za-z0-9._-]{1,128}$/.test(packageId)) {
    throw new Error("model package attempt id is invalid");
  }
}
var ModelPackageSendCoordinator = class {
  createPackageId;
  constructor(options = {}) {
    this.createPackageId = options.createPackageId ?? generateMessageId;
  }
  async send(input, port, observer) {
    const identity = modelPackageIdentity(input.manifest);
    if (input.manifest.packageIdentity !== void 0 && input.manifest.packageIdentity !== identity) {
      throw new Error("model package identity does not match its manifest");
    }
    const manifest = {
      ...input.manifest,
      packageIdentity: identity
    };
    const blocker = modelTransferBlocker({
      manifest,
      receiverPlatform: input.receiverPlatform
    });
    if (blocker) throw new Error(blocker);
    const packageId = this.createPackageId();
    assertPackageId(packageId);
    const files = manifest.files.map((file) => ({
      name: file.name,
      sizeBytes: file.sizeBytes,
      state: "queued"
    }));
    const requestIds = [];
    let activeFileIndex;
    const publish = async () => {
      if (!observer) return;
      const bytes = modelPackageBytes(files);
      await observer.onStateChanged({
        packageId,
        manifest,
        activeFileIndex,
        files: files.map((file) => ({ ...file })),
        phase: modelPackagePhase(files),
        requestIds: [...requestIds],
        bytesTransferred: bytes.transferred,
        bytesTotal: bytes.total
      });
    };
    await publish();
    for (const [fileIndex, file] of manifest.files.entries()) {
      activeFileIndex = fileIndex;
      files[fileIndex].state = "transferring";
      await publish();
      try {
        const result = await port.sendFile({
          packageId,
          manifest,
          file,
          fileIndex
        });
        requestIds.push(result.requestId);
        files[fileIndex].state = "completed";
        files[fileIndex].bytesTransferred = result.bytesTransferred;
        await publish();
      } catch (error) {
        files[fileIndex].state = "failed";
        files[fileIndex].error = errorMessage3(error);
        for (const pending of files.slice(fileIndex + 1)) {
          pending.state = "failed";
          pending.error = "the package failed before this file was sent";
        }
        await publish();
        const { transferred, total } = modelPackageBytes(files);
        throw new Error(
          `${manifest.name}: ${file.name} failed after ${fileIndex} of ${manifest.files.length} file(s) (${formatFileSize(transferred)} of ${formatFileSize(total)}) - ${files[fileIndex].error}`
        );
      }
    }
    activeFileIndex = void 0;
    if (!modelPackageIsComplete(files)) {
      throw new Error(
        `${manifest.name}: package did not complete (${modelPackagePhase(files)})`
      );
    }
    await publish();
    return {
      packageId,
      manifest,
      requestId: requestIds.at(-1) ?? "",
      requestIds,
      bytesTransferred: modelPackageBytes(files).transferred
    };
  }
};
function modelPackageAttemptId(request, metadata) {
  return metadata.version === 2 ? metadata.packageId : request.id;
}
function modelPackageReceiveContext(input) {
  const blocker = modelTransferBlocker({
    manifest: input.metadata.manifest,
    receiverPlatform: input.receiverPlatform
  });
  if (blocker) throw new Error(blocker);
  const fileIndex = input.metadata.version === 2 ? input.metadata.fileIndex : 0;
  const file = input.metadata.manifest.files[fileIndex];
  if (!file) throw new Error("invalid model package member");
  return {
    deviceId: input.deviceId,
    request: input.request,
    metadata: input.metadata,
    manifest: input.metadata.manifest,
    packageId: modelPackageAttemptId(input.request, input.metadata),
    file,
    fileIndex
  };
}
var ModelPackageReceiveTransaction = class {
  constructor(options) {
    this.options = options;
  }
  released = false;
  get context() {
    return this.options.context;
  }
  async prepare() {
    const plan = await this.options.port.planInstall(this.context);
    const allFilesPresent = plan.files.every((file) => file.alreadyPresent);
    const packageInstalled = allFilesPresent ? await this.options.port.hasInstalledPackage?.(
      this.context,
      plan.manifest
    ) : false;
    if (allFilesPresent && packageInstalled === true) {
      throw new Error(
        `${plan.manifest.name} is already installed on the receiving device`
      );
    }
    return this.options.port.prepareFile(this.context);
  }
  async blobDestination() {
    return this.options.port.blobDestination?.(this.context);
  }
  async write(offset, data) {
    await this.options.port.writeFile(this.context, offset, data);
  }
  async finalize() {
    if (!await this.options.port.validateAndStageFile(this.context))
      return false;
    const staged = await Promise.all(
      this.context.manifest.files.map(
        (file) => this.options.port.hasStagedFile(this.context, file)
      )
    );
    if (!staged.every(Boolean)) {
      this.release();
      return true;
    }
    const plan = await this.options.port.planInstall(this.context);
    const promoted = [];
    try {
      for (const file of plan.files) {
        if (file.alreadyPresent) continue;
        await this.options.port.promoteFile(this.context, file);
        promoted.push(file);
      }
      await this.options.port.commitPackage(this.context, plan.manifest);
    } catch (error) {
      await this.options.port.rollbackPromotedFiles(this.context, promoted).catch(() => void 0);
      await this.options.port.cleanupAttempt(this.context).catch(() => void 0);
      this.release();
      throw error;
    }
    await this.options.port.cleanupAttempt(this.context).catch(() => void 0);
    await Promise.resolve(this.options.onInstalled?.()).catch(() => void 0);
    this.release();
    return true;
  }
  async abort(_reason, preservePartial) {
    await this.options.port.closeFile(this.context).catch(() => void 0);
    if (!preservePartial) {
      await this.options.port.cleanupAttempt(this.context).catch(() => void 0);
    }
    this.release();
  }
  release() {
    if (this.released) return;
    this.released = true;
    this.options.releaseReservation();
  }
};
function parsedReceiveTransaction(options) {
  return {
    ...options,
    context: modelPackageReceiveContext({
      deviceId: options.deviceId,
      request: options.request,
      metadata: parseModelTransferMetadata(options.request),
      receiverPlatform: options.receiverPlatform
    })
  };
}
var ModelPackageReceiveSink = class extends ModelPackageReceiveTransaction {
  constructor(options) {
    super(parsedReceiveTransaction(options));
  }
};

// src/clipboard.ts
var CLIPBOARD_CHANNEL = "clipboard";
var MAX_CLIPBOARD_TEXT_BYTES = 256 * 1024;
var DEFAULT_CLIPBOARD_ECHO_WINDOW_MS = 1e4;
var MIN_CLIPBOARD_UNIX_TIMESTAMP_MS = Date.UTC(2e3, 0, 1);
var MAX_CLIPBOARD_FUTURE_SKEW_MS = 24 * 60 * 60 * 1e3;
var clipboardTextByteLength = (text5) => new TextEncoder().encode(text5).byteLength;
var isClipboardRecordId = (value) => typeof value === "string" && value.length > 0 && value.length <= 128;
var createClipboardTextMessage = (text5, timestamp4 = Date.now()) => {
  if (clipboardTextByteLength(text5) > MAX_CLIPBOARD_TEXT_BYTES || !Number.isSafeInteger(timestamp4) || timestamp4 < 0) {
    return null;
  }
  return { t: "text", text: text5, ts: timestamp4 };
};
var isClipboardTextMessage = (value) => {
  if (!value || typeof value !== "object") return false;
  const message2 = value;
  if (message2.t !== "text" || typeof message2.text !== "string" || clipboardTextByteLength(message2.text) > MAX_CLIPBOARD_TEXT_BYTES || typeof message2.ts !== "number" || !Number.isSafeInteger(message2.ts) || message2.ts < 0) {
    return false;
  }
  if (!("v" in message2)) return true;
  const portable = message2;
  return portable.v === 2 && isClipboardRecordId(portable.id) && isRecordProvenance(portable.provenance);
};
var isClipboardAckMessage = (value) => {
  if (!value || typeof value !== "object") return false;
  const message2 = value;
  return message2.t === "ack" && message2.v === 1 && isClipboardRecordId(message2.id);
};
var isClipboardSyncMessage = (value) => isClipboardTextMessage(value) || isClipboardAckMessage(value);
var isClipboardUnixTimestamp = (timestamp4, now = Date.now()) => typeof timestamp4 === "number" && Number.isSafeInteger(timestamp4) && timestamp4 >= MIN_CLIPBOARD_UNIX_TIMESTAMP_MS && timestamp4 <= now + MAX_CLIPBOARD_FUTURE_SKEW_MS;

// src/clipboard-history.ts
var DEFAULT_CLIPBOARD_HISTORY_LIMIT = 100;
var MAX_CLIPBOARD_HISTORY_BYTES = 1024 * 1024;
var isClipboardPendingDelivery = (value) => {
  if (!value || typeof value !== "object") return false;
  const delivery = value;
  return isClipboardRecordId(delivery.recordId) && typeof delivery.deviceId === "string" && delivery.deviceId.length > 0 && delivery.deviceId.length <= 256;
};
var copyClipboardHistoryRecord = (record8) => ({
  ...record8,
  provenance: { ...record8.provenance }
});
var isClipboardHistoryRecord = (value) => {
  if (!value || typeof value !== "object") return false;
  const record8 = value;
  return isClipboardRecordId(record8.id) && typeof record8.text === "string" && clipboardTextByteLength(record8.text) <= MAX_CLIPBOARD_TEXT_BYTES && typeof record8.copiedAt === "number" && Number.isSafeInteger(record8.copiedAt) && record8.copiedAt >= MIN_CLIPBOARD_UNIX_TIMESTAMP_MS && isRecordProvenance(record8.provenance);
};
var admitClipboardHistoryRecord = (value, localDevice) => {
  if (isClipboardHistoryRecord(value)) {
    return copyClipboardHistoryRecord(value);
  }
  if (!value || typeof value !== "object") return null;
  const legacy = value;
  if (!isClipboardRecordId(legacy.id) || typeof legacy.text !== "string" || clipboardTextByteLength(legacy.text) > MAX_CLIPBOARD_TEXT_BYTES || typeof legacy.copiedAt !== "number" || !Number.isSafeInteger(legacy.copiedAt) || legacy.copiedAt < MIN_CLIPBOARD_UNIX_TIMESTAMP_MS) {
    return null;
  }
  if (legacy.source === "local") {
    return {
      id: legacy.id,
      text: legacy.text,
      copiedAt: legacy.copiedAt,
      provenance: createRecordProvenance(localDevice)
    };
  }
  const sourceName = normalizedIdentityPart(legacy.sourceDeviceName);
  if (legacy.source !== "remote" || !sourceName) return null;
  return {
    id: legacy.id,
    text: legacy.text,
    copiedAt: legacy.copiedAt,
    provenance: {
      originDeviceId: normalizedIdentityPart(legacy.sourceDeviceId) ?? `legacy:${stableClipboardTextHash(sourceName)}`,
      originDeviceName: sourceName
    }
  };
};
var projectClipboardHistory = (records, localDeviceId) => records.map(copyClipboardHistoryRecord).sort(
  (left, right) => right.copiedAt - left.copiedAt || left.id.localeCompare(right.id)
).map((record8) => ({
  ...record8,
  isLocal: record8.provenance.originDeviceId === localDeviceId
}));
var stableClipboardTextHash = (text5) => {
  let hash = 2166136261;
  for (const character of text5) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
};
var normalizedIdentityPart = (value) => {
  if (typeof value !== "string") return null;
  const normalized = value.trim().slice(0, 256);
  return normalized.length > 0 ? normalized : null;
};

// src/clipboard-sync-coordinator.ts
var ClipboardSyncCoordinator = class {
  constructor(opts) {
    this.opts = opts;
  }
  records = /* @__PURE__ */ new Map();
  pendingDeliveries = /* @__PURE__ */ new Map();
  echoUntilByText = /* @__PURE__ */ new Map();
  mutationTail = Promise.resolve();
  initialized = false;
  async initialize() {
    await this.enqueue(async () => {
      if (this.initialized) return;
      await this.loadPersistedHistory();
      await this.loadPendingDeliveries();
      this.initialized = true;
      await this.prune();
      this.notify();
    });
  }
  listHistory() {
    return this.projectHistory().map(({ isLocal: _, ...record8 }) => record8);
  }
  projectHistory() {
    return projectClipboardHistory(
      [...this.records.values()],
      this.opts.localDevice().id
    );
  }
  async restore(id) {
    let restored = false;
    await this.enqueue(async () => {
      await this.ensureInitialized();
      const record8 = this.records.get(id);
      if (!record8) return;
      this.echoUntilByText.set(record8.text, this.now() + this.echoWindowMs());
      try {
        await this.opts.writeNativeText(record8.text);
        restored = true;
      } catch {
        this.echoUntilByText.delete(record8.text);
      }
    });
    return restored;
  }
  async remove(id) {
    let removed = false;
    await this.enqueue(async () => {
      await this.ensureInitialized();
      removed = this.records.delete(id);
      if (!removed) return;
      await this.opts.persistence.remove(id);
      await this.removePendingRecord(id);
      this.notify();
    });
    return removed;
  }
  async clear() {
    let removed = 0;
    await this.enqueue(async () => {
      await this.ensureInitialized();
      const ids = [...this.records.keys()];
      for (const id of ids) {
        await this.opts.persistence.remove(id);
        await this.removePendingRecord(id);
      }
      this.records.clear();
      removed = ids.length;
      if (removed > 0) this.notify();
    });
    return removed;
  }
  async flush() {
    await this.mutationTail;
  }
  async onNativeText(event) {
    let accepted = false;
    await this.enqueue(async () => {
      await this.ensureInitialized();
      const now = this.now();
      this.expireEchoTokens(now);
      if (!this.opts.enabled() || !this.isAdmittedText(event.text)) return;
      if (!isClipboardUnixTimestamp(event.timestamp, now)) return;
      const echoUntil = this.echoUntilByText.get(event.text);
      if (echoUntil !== void 0 && now <= echoUntil) return;
      const local = this.opts.localDevice();
      const record8 = {
        id: this.opts.generateId?.() ?? generateMessageId(),
        text: event.text,
        copiedAt: event.timestamp,
        provenance: createRecordProvenance(local)
      };
      const retained = await this.retain(record8);
      if (retained.id !== record8.id) return;
      const message2 = {
        t: "text",
        v: 2,
        id: record8.id,
        text: record8.text,
        ts: record8.copiedAt,
        provenance: { ...record8.provenance }
      };
      for (const deviceId of this.opts.pairedDeviceIds()) {
        await this.addPendingDelivery(record8.id, deviceId);
      }
      for (const deviceId of this.opts.connectedDeviceIds()) {
        this.sendPendingRecord(deviceId, record8, message2);
      }
      accepted = true;
    });
    return accepted;
  }
  async onRemoteMessage(data, sourceDeviceId) {
    let accepted = false;
    await this.enqueue(async () => {
      await this.ensureInitialized();
      if (!this.opts.enabled()) return;
      if (isClipboardAckMessage(data)) {
        accepted = await this.acknowledge(data.id, sourceDeviceId);
        return;
      }
      if (!isClipboardTextMessage(data)) return;
      const now = this.now();
      if (!isClipboardUnixTimestamp(data.ts, now)) return;
      const source = this.opts.resolveRemoteDevice(sourceDeviceId);
      if (!source) return;
      const record8 = this.remoteRecord(data, source);
      if (!record8) return;
      if (this.records.has(record8.id)) {
        this.sendAck(sourceDeviceId, record8.id);
        accepted = true;
        return;
      }
      const retained = this.selectRetained(record8);
      if (retained.id !== record8.id) {
        this.sendAck(sourceDeviceId, record8.id);
        accepted = true;
        return;
      }
      this.echoUntilByText.set(record8.text, now + this.echoWindowMs());
      try {
        await this.opts.writeNativeText(record8.text);
      } catch {
        this.echoUntilByText.delete(record8.text);
        return;
      }
      await this.retain(record8);
      this.sendAck(sourceDeviceId, record8.id);
      accepted = true;
    });
    return accepted;
  }
  async peerConnected(deviceId) {
    let sent = 0;
    await this.enqueue(async () => {
      await this.ensureInitialized();
      if (!this.opts.enabled()) return;
      const pending = [...this.pendingDeliveries.values()].filter((delivery) => delivery.deviceId === deviceId).map((delivery) => this.records.get(delivery.recordId)).filter((record8) => Boolean(record8)).sort(
        (left, right) => left.copiedAt - right.copiedAt || left.id.localeCompare(right.id)
      );
      for (const record8 of pending) {
        if (this.sendPendingRecord(deviceId, record8)) sent += 1;
      }
    });
    return sent;
  }
  async ensureInitialized() {
    if (this.initialized) return;
    await this.loadPersistedHistory();
    await this.loadPendingDeliveries();
    this.initialized = true;
    await this.prune();
  }
  async loadPendingDeliveries() {
    const loaded = await this.opts.deliveryPersistence.load();
    for (const candidate of loaded) {
      if (!isClipboardPendingDelivery(candidate)) continue;
      const record8 = this.records.get(candidate.recordId);
      if (!record8 || record8.provenance.originDeviceId !== this.opts.localDevice().id) {
        await this.opts.deliveryPersistence.remove(
          candidate.recordId,
          candidate.deviceId
        );
        continue;
      }
      this.pendingDeliveries.set(
        this.deliveryKey(candidate.recordId, candidate.deviceId),
        { ...candidate }
      );
    }
  }
  async loadPersistedHistory() {
    const loaded = await this.opts.persistence.load();
    for (const candidate of loaded) {
      const admitted = admitClipboardHistoryRecord(
        candidate,
        this.opts.localDevice()
      );
      if (!admitted) continue;
      this.records.set(admitted.id, admitted);
      if (!isClipboardHistoryRecord(candidate)) {
        await this.opts.persistence.upsert(
          copyClipboardHistoryRecord(admitted)
        );
      }
    }
  }
  remoteRecord(message2, source) {
    if ("v" in message2) {
      if (message2.provenance.originDeviceId !== source.id) return null;
      return {
        id: message2.id,
        text: message2.text,
        copiedAt: message2.ts,
        provenance: { ...message2.provenance }
      };
    }
    return {
      id: `legacy:${source.id}:${message2.ts}:${stableClipboardTextHash(message2.text)}`,
      text: message2.text,
      copiedAt: message2.ts,
      provenance: createRecordProvenance(source)
    };
  }
  async retain(candidate) {
    const retained = this.selectRetained(candidate);
    if (retained.id !== candidate.id) return retained;
    for (const record8 of this.records.values()) {
      if (record8.id !== candidate.id && record8.text === candidate.text) {
        this.records.delete(record8.id);
        await this.opts.persistence.remove(record8.id);
      }
    }
    this.records.set(candidate.id, copyClipboardHistoryRecord(candidate));
    await this.opts.persistence.upsert(copyClipboardHistoryRecord(candidate));
    await this.prune();
    this.notify();
    return candidate;
  }
  selectRetained(candidate) {
    const duplicate = [...this.records.values()].find(
      (record8) => record8.text === candidate.text
    );
    if (!duplicate) return candidate;
    if (!this.isSameClipboardEvent(duplicate, candidate)) return candidate;
    if (duplicate.copiedAt < candidate.copiedAt) return duplicate;
    if (duplicate.copiedAt > candidate.copiedAt) return candidate;
    return duplicate.id.localeCompare(candidate.id) <= 0 ? duplicate : candidate;
  }
  isSameClipboardEvent(left, right) {
    return left.text === right.text && Math.abs(left.copiedAt - right.copiedAt) <= this.echoWindowMs();
  }
  async prune() {
    const ordered = this.listHistory();
    const keep = /* @__PURE__ */ new Set();
    let retainedBytes = 0;
    for (const record8 of ordered) {
      const bytes = clipboardTextByteLength(record8.text);
      if (keep.size >= (this.opts.historyLimit ?? DEFAULT_CLIPBOARD_HISTORY_LIMIT) || retainedBytes + bytes > (this.opts.historyBytes ?? MAX_CLIPBOARD_HISTORY_BYTES)) {
        continue;
      }
      keep.add(record8.id);
      retainedBytes += bytes;
    }
    for (const id of [...this.records.keys()]) {
      if (keep.has(id)) continue;
      this.records.delete(id);
      await this.opts.persistence.remove(id);
      await this.removePendingRecord(id);
    }
  }
  async addPendingDelivery(recordId, deviceId) {
    const delivery = { recordId, deviceId };
    const key = this.deliveryKey(recordId, deviceId);
    if (this.pendingDeliveries.has(key)) return;
    this.pendingDeliveries.set(key, delivery);
    await this.opts.deliveryPersistence.upsert(delivery);
  }
  async acknowledge(recordId, deviceId) {
    const key = this.deliveryKey(recordId, deviceId);
    if (!this.pendingDeliveries.delete(key)) return false;
    await this.opts.deliveryPersistence.remove(recordId, deviceId);
    return true;
  }
  async removePendingRecord(recordId) {
    for (const [key, delivery] of this.pendingDeliveries) {
      if (delivery.recordId === recordId) this.pendingDeliveries.delete(key);
    }
    await this.opts.deliveryPersistence.removeRecord(recordId);
  }
  sendPendingRecord(deviceId, record8, message2) {
    if (!this.pendingDeliveries.has(this.deliveryKey(record8.id, deviceId))) {
      return false;
    }
    return this.opts.send(
      deviceId,
      CLIPBOARD_CHANNEL,
      message2 ?? {
        t: "text",
        v: 2,
        id: record8.id,
        text: record8.text,
        ts: record8.copiedAt,
        provenance: { ...record8.provenance }
      }
    );
  }
  sendAck(deviceId, recordId) {
    return this.opts.send(deviceId, CLIPBOARD_CHANNEL, {
      t: "ack",
      v: 1,
      id: recordId
    });
  }
  deliveryKey(recordId, deviceId) {
    return `${recordId}\0${deviceId}`;
  }
  notify() {
    this.opts.onHistoryChanged?.(this.listHistory());
  }
  expireEchoTokens(now) {
    for (const [text5, expiresAt] of this.echoUntilByText) {
      if (expiresAt < now) this.echoUntilByText.delete(text5);
    }
  }
  echoWindowMs() {
    return this.opts.echoWindowMs ?? DEFAULT_CLIPBOARD_ECHO_WINDOW_MS;
  }
  isAdmittedText(text5) {
    return typeof text5 === "string" && clipboardTextByteLength(text5) <= MAX_CLIPBOARD_TEXT_BYTES;
  }
  now() {
    return this.opts.now?.() ?? Date.now();
  }
  enqueue(task) {
    const result = this.mutationTail.then(task, task);
    this.mutationTail = result.catch(() => {
    });
    return result;
  }
};

// src/chat-content.ts
function safeChatExternalUrl(value) {
  const candidate = value?.trim();
  if (!candidate) return null;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" || url.protocol === "http:" || url.protocol === "mailto:" ? url.toString() : null;
  } catch {
    return null;
  }
}
var TOOL_CALL_OPENERS = [
  "<|tool_call>",
  "<tool_call:",
  "<tool_call>"
];
var TOOL_CALL_CLOSERS = ["<tool_call|>", "</tool_call>"];
var XML_TOOL_CALL_FUNCTION_MARKER = String.raw`<function=(\w+)>`;
var XML_TOOL_CALL_PARAMETER_MARKER = String.raw`<parameter=(\w+)>`;
var REASONING_DELIMITERS = [
  {
    open: "<|channel|>analysis<|message|>",
    close: "<|channel|>final<|message|>"
  },
  { open: "<|channel>thought", close: "<channel|>" },
  // K2 Horizon (MBZUAI IFM) spells the think tags with its own prefix.
  { open: "<ifm|think>", close: "</ifm|think>" },
  { open: "<think>", close: "</think>" }
];
var THINK_OPEN = String.raw`<(?:ifm\|)?think>`;
var THINK_CLOSE = String.raw`<\/(?:ifm\|)?think>`;
var THINK_TAG = String.raw`<\/?(?:ifm\|)?think>`;
var escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
var closers = TOOL_CALL_CLOSERS.map(escapeRegExp).join("|");
var toolCallBlocks = TOOL_CALL_OPENERS.map(
  (open) => new RegExp(
    String.raw`${escapeRegExp(open)}[\s\S]*?(?:${closers})\s*`,
    "gi"
  )
);
var unclosedToolCalls = TOOL_CALL_OPENERS.map(
  (open) => new RegExp(String.raw`${escapeRegExp(open)}[\s\S]*$`, "i")
);
var xmlFunctionBlock = new RegExp(
  String.raw`${XML_TOOL_CALL_FUNCTION_MARKER}[\s\S]*?<\/function>\s*`,
  "gi"
);
var unclosedXmlFunction = new RegExp(
  String.raw`${XML_TOOL_CALL_FUNCTION_MARKER}[\s\S]*$`,
  "i"
);
var controlTokens = [
  /<\|im_start\|>\s*(?:system|assistant|user|tool)?\s*\n?/gi,
  /<\|im_end\|>\s*\n?/gi,
  /<\|end\|>/gi,
  /<\|eot_id\|>/gi,
  /<\/s>/gi,
  ...toolCallBlocks,
  xmlFunctionBlock,
  /<\|">/g
];
function partialTagSuffix(text5, tag) {
  for (let length = Math.min(tag.length - 1, text5.length); length > 0; length -= 1) {
    if (text5.endsWith(tag.slice(0, length))) return length;
  }
  return 0;
}
function maxPartialTagSuffix(text5, tags) {
  return tags.reduce(
    (maximum, tag) => Math.max(maximum, partialTagSuffix(text5, tag)),
    0
  );
}
function stripToolProtocol(content) {
  let result = controlTokens.reduce(
    (current, pattern) => current.replace(pattern, ""),
    content
  );
  result = result.replace(
    /<\/?(?:[\w:-]*(?:tool_call|invoke|function_call|parameters?)[\w:-]*)(?:\s[^>]*)?>[\s\S]*?(?=<\/?(?:[\w:-]*(?:tool_call|invoke|function_call|parameters?)[\w:-]*)(?:\s[^>]*)?>|$)/gi,
    ""
  );
  result = result.replace(
    /<([\w:-]*(?:tool_call|invoke|function_call)[\w:-]*)[\s\S]*?<\/\1>/gi,
    ""
  );
  result = result.replace(/^[\w]+:[\w_]+\s*$/gm, "");
  result = unclosedToolCalls.reduce(
    (current, pattern) => current.replace(pattern, ""),
    result
  );
  return result.replace(unclosedXmlFunction, "");
}
function stripChatReasoningProtocol(content) {
  return stripToolProtocol(content).replace(/<\|channel\|>analysis<\|message\|>/gi, "").replace(/<\|channel\|>final<\|message\|>/gi, "").replace(/<\|channel>thought\n?/gi, "").replace(/<channel\|>/gi, "").replace(new RegExp(THINK_TAG, "gi"), "").trim();
}
function stripChatControlTokens(content) {
  let result = stripToolProtocol(content).replace(/<\|channel\|>analysis<\|message\|>/gi, "").replace(/<\|channel\|>final<\|message\|>/gi, "").replace(/<\|channel>thought\n?/gi, "").replace(/<channel\|>/gi, "");
  result = result.replace(new RegExp(String.raw`${THINK_OPEN}[\s\S]*?${THINK_CLOSE}`, "gi"), "");
  result = result.replace(new RegExp(String.raw`^[\s\S]*?${THINK_CLOSE}\s*`, "i"), "");
  return result.replace(new RegExp(THINK_TAG, "gi"), "").trim();
}
function parseGemmaThinking(content) {
  const open = /<\|channel>thought\n?/i.exec(content);
  if (!open) return null;
  const start = open.index + open[0].length;
  const close = /<channel\|>/i.exec(content.slice(start));
  if (!close) {
    return {
      thinking: stripChatReasoningProtocol(content.slice(start)),
      response: "",
      isThinkingComplete: false
    };
  }
  const end = start + close.index;
  return {
    thinking: stripChatReasoningProtocol(content.slice(start, end)),
    response: content.slice(end + close[0].length).trim(),
    isThinkingComplete: true
  };
}
function parseChannelThinking(content) {
  const analysis = /<\|channel\|>analysis<\|message\|>/i.exec(content);
  if (!analysis) return null;
  const start = analysis.index + analysis[0].length;
  const final = /<\|channel\|>final<\|message\|>/i.exec(content);
  if (!final || final.index < start) {
    return {
      thinking: stripChatReasoningProtocol(content.slice(start)),
      response: "",
      isThinkingComplete: false
    };
  }
  return {
    thinking: stripChatReasoningProtocol(content.slice(start, final.index)),
    response: content.slice(final.index + final[0].length).trim(),
    isThinkingComplete: true
  };
}
function parseThinkTags(content) {
  const open = new RegExp(THINK_OPEN, "i").exec(content);
  const close = new RegExp(THINK_CLOSE, "i").exec(content);
  if (!open) {
    if (close) {
      const thinking2 = stripChatReasoningProtocol(
        content.slice(0, close.index)
      );
      if (thinking2) {
        return {
          thinking: thinking2,
          response: content.slice(close.index + close[0].length).trim(),
          isThinkingComplete: true
        };
      }
    }
    return { thinking: null, response: content, isThinkingComplete: true };
  }
  const start = open.index + open[0].length;
  if (!close || close.index < start) {
    const labelled2 = extractThinkingLabel(content.slice(start));
    return {
      thinking: stripChatReasoningProtocol(labelled2.content),
      response: "",
      isThinkingComplete: false,
      ...labelled2.label ? { thinkingLabel: labelled2.label } : {}
    };
  }
  const labelled = extractThinkingLabel(content.slice(start, close.index));
  const thinking = stripChatReasoningProtocol(labelled.content);
  const response = content.slice(close.index + close[0].length).trim();
  return {
    thinking,
    response,
    isThinkingComplete: true,
    ...labelled.label ? { thinkingLabel: labelled.label } : {}
  };
}
function extractThinkingLabel(value) {
  const content = value.trim();
  const match = /^__LABEL:(.+?)__\n*/.exec(content);
  return match ? { content: content.slice(match[0].length), label: match[1] } : { content };
}
function parseChatThinkingContent(content) {
  return parseGemmaThinking(content) ?? parseChannelThinking(content) ?? parseThinkTags(content);
}
function parseChatModelOutput(content, reasoningContent) {
  const parsed = parseChatThinkingContent(content);
  if (reasoningContent && !parsed.thinkingLabel) {
    const answer2 = stripChatControlTokens(content);
    const reasoning2 = stripChatReasoningProtocol(reasoningContent);
    return {
      reasoning: reasoning2 || null,
      answer: answer2,
      isReasoningComplete: answer2.length > 0
    };
  }
  const answer = parsed.response ? stripChatControlTokens(parsed.response) : "";
  const reasoning = parsed.thinking ? stripChatReasoningProtocol(parsed.thinking) : null;
  return {
    reasoning: reasoning || null,
    answer,
    isReasoningComplete: parsed.isThinkingComplete,
    ...parsed.thinkingLabel ? { reasoningLabel: parsed.thinkingLabel } : {}
  };
}
function preprocessChatMarkdown(markdown) {
  return markdown.replace(/(\d)\*(?=\d)/g, String.raw`$1\*`);
}

// src/action-approval.ts
var ACTION_APPROVAL_ENTITY = "action_approval";
var ACTION_APPROVAL_STATUSES = [
  "pending",
  "approved",
  "running",
  "executed",
  "failed",
  "rejected"
];
var MAX_ID_LENGTH2 = 256;
var MAX_TITLE_LENGTH2 = 2e3;
var MAX_DETAIL_LENGTH = 64e3;
var MAX_RISK_LENGTH = 64;
var MAX_RESULT_LENGTH = 64e3;
var MAX_ARGS_BYTES = 256 * 1024;
var record5 = (value) => typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
var text2 = (value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max ? value : void 0;
var timestamp2 = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : void 0;
var status = (value) => typeof value === "string" && ACTION_APPROVAL_STATUSES.includes(value) ? value : void 0;
function portableArgs(value) {
  const args = record5(value);
  if (!args) return void 0;
  try {
    return new TextEncoder().encode(JSON.stringify(args)).byteLength <= MAX_ARGS_BYTES ? args : void 0;
  } catch {
    return void 0;
  }
}
function parseSyncedActionApproval(value) {
  const fields = record5(value);
  if (!fields || fields.version !== 1) return null;
  const actionId = text2(fields.actionId, MAX_ID_LENGTH2);
  const executionChatId = text2(fields.executionChatId, MAX_ID_LENGTH2);
  const title = text2(fields.title, MAX_TITLE_LENGTH2);
  const args = portableArgs(fields.args);
  const risk = text2(fields.risk, MAX_RISK_LENGTH);
  const approvalStatus = status(fields.status);
  const createdAt = timestamp2(fields.createdAt);
  const updatedAt = timestamp2(fields.updatedAt);
  if (!actionId || !executionChatId || !title || !args || !risk || !approvalStatus || createdAt === void 0 || updatedAt === void 0) {
    return null;
  }
  const detail = text2(fields.detail, MAX_DETAIL_LENGTH);
  const result = text2(fields.result, MAX_RESULT_LENGTH);
  const rawDecision = record5(fields.decision);
  const decisionKind = rawDecision?.kind;
  const decisionDeviceId = text2(rawDecision?.deviceId, MAX_ID_LENGTH2);
  const decidedAt = timestamp2(rawDecision?.decidedAt);
  const decision = (decisionKind === "approve" || decisionKind === "reject") && decisionDeviceId && decidedAt !== void 0 ? { kind: decisionKind, deviceId: decisionDeviceId, decidedAt } : void 0;
  return {
    version: 1,
    actionId,
    executionChatId,
    title,
    ...detail ? { detail } : {},
    args,
    risk,
    status: approvalStatus,
    ...result ? { result } : {},
    createdAt,
    updatedAt,
    ...decision ? { decision } : {}
  };
}
function decideSyncedActionApproval(approval, kind, deviceId, decidedAt) {
  if (approval.status !== "pending" || approval.decision) return approval;
  return {
    ...approval,
    decision: { kind, deviceId, decidedAt },
    updatedAt: decidedAt
  };
}
function advanceSyncedActionApproval(approval, nextStatus, updatedAt, result) {
  return {
    ...approval,
    status: nextStatus,
    updatedAt,
    ...result?.trim() ? { result } : {}
  };
}

// src/message-context.ts
var MAX_REASONING_LENGTH = 1024 * 1024;
var MAX_TOOL_CALLS = 32;
var MAX_TIMELINE_ENTRIES = MAX_TOOL_CALLS * 2 + 1;
var MAX_TOOL_ID_LENGTH = 256;
var MAX_TOOL_NAME_LENGTH = 128;
var MAX_TOOL_ARGUMENTS_LENGTH = 256 * 1024;
var MAX_TOOL_RESULT_LENGTH = 256 * 1024;
var MAX_TOOL_ERROR_LENGTH = 8 * 1024;
var MAX_MESSAGE_ID_LENGTH = 256;
var MAX_MESSAGE_CONTENT_LENGTH = 8 * 1024 * 1024;
var MAX_RETRIEVAL_SOURCES = 64;
var MAX_RETRIEVAL_SOURCE_NAME_LENGTH = 1024;
var GENERATION_METRIC_KEYS = [
  "timeToFirstTokenSeconds",
  "totalSeconds",
  "decodeTokensPerSecond",
  "prefillTokensPerSecond",
  "promptTokens",
  "completionTokens",
  "contextWindowTokens",
  "estimatedPromptTokens"
];
var MESSAGE_ROLES = /* @__PURE__ */ new Set([
  "user",
  "assistant",
  "system",
  "tool"
]);
var TURN_STATUSES = /* @__PURE__ */ new Set([
  "pending",
  "running",
  "completed",
  "failed",
  "cancelled"
]);
var PROMPT_ENHANCEMENT_STATUS = "Enhancing your prompt...";
var PROMPT_ENHANCEMENT_REASONING_LABEL = "Enhanced prompt";
var PROMPT_ENHANCEMENT_STATUS_VALUES = /* @__PURE__ */ new Set([
  "enhancing your prompt",
  PROMPT_ENHANCEMENT_STATUS.toLowerCase(),
  "enhancing your prompt\u2026"
]);
function isPromptEnhancementStatus(value) {
  return typeof value === "string" && PROMPT_ENHANCEMENT_STATUS_VALUES.has(value.trim().toLowerCase());
}
function isPromptEnhancementReasoningLabel(value) {
  return typeof value === "string" && value.trim().toLowerCase() === PROMPT_ENHANCEMENT_REASONING_LABEL.toLowerCase();
}
function isRuntimeOnlyMessage(input) {
  if (input.notice === true) return true;
  if (parseSyncedMessageContext(input.context)?.notice === true) return true;
  if (input.role !== "assistant" || typeof input.content !== "string") {
    return false;
  }
  const content = input.content.trim().replace(/^_([\s\S]*)_$/, "$1").trim();
  return /^Model (?:loaded|unloaded):\s+\S/i.test(content) || /^Model:\s+\S[\s\S]*\(\d+(?:\.\d+)?s\)$/i.test(content) || // This is the temporary row shown while image-prompt enhancement starts. The same message id is
  // later rewritten as a labelled <think> block containing the actual enhanced prompt. Syncing this
  // placeholder first creates a normal assistant reply beside the live generation status.
  isPromptEnhancementStatus(content);
}
function record6(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
}
function decodedContext(value) {
  if (typeof value !== "string") return record6(value);
  try {
    return record6(JSON.parse(value));
  } catch {
    return null;
  }
}
function admittedString(value, maxLength, allowEmpty = false) {
  if (typeof value !== "string" || value.length > maxLength) return void 0;
  if (!allowEmpty && !value.trim()) return void 0;
  return value;
}
function admittedTimestamp(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return void 0;
  }
  return value;
}
function admittedDuration(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return void 0;
  }
  return value;
}
function parseGenerationMetrics(value) {
  const source = record6(value);
  if (!source) return void 0;
  const metrics = {};
  const computeBackend = admittedString(source.computeBackend, 64);
  if (computeBackend) metrics.computeBackend = computeBackend;
  const modelName = admittedString(source.modelName, 256);
  if (modelName) metrics.modelName = modelName;
  for (const key of GENERATION_METRIC_KEYS) {
    const number = source[key];
    if (typeof number === "number" && Number.isFinite(number) && number > 0) {
      metrics[key] = number;
    }
  }
  return Object.keys(metrics).length ? metrics : void 0;
}
function parseRetrievalSource(value) {
  const source = record6(value);
  if (!source) return null;
  const name = admittedString(source.name, MAX_RETRIEVAL_SOURCE_NAME_LENGTH);
  const score = source.score;
  if (!name || typeof score !== "number" || !Number.isFinite(score) || score < 0 || score > 1) {
    return null;
  }
  const position = source.position;
  return {
    name,
    score,
    ...typeof position === "number" && Number.isInteger(position) && position >= 0 ? { position } : {}
  };
}
function admittedStatus(value) {
  return typeof value === "string" && TURN_STATUSES.has(value) ? value : void 0;
}
function parseToolArtifact(value) {
  const artifact = record6(value);
  if (!artifact) return null;
  const name = admittedString(artifact.name, MAX_TOOL_NAME_LENGTH);
  const result = admittedString(artifact.result, MAX_TOOL_RESULT_LENGTH, true);
  if (!name || result === void 0) return null;
  const id = admittedString(artifact.id ?? artifact.callId, MAX_TOOL_ID_LENGTH);
  const argumentsText = admittedString(
    artifact.arguments,
    MAX_TOOL_ARGUMENTS_LENGTH,
    true
  );
  const status2 = admittedStatus(artifact.status);
  const startedAt = admittedTimestamp(artifact.startedAt);
  const completedAt = admittedTimestamp(artifact.completedAt);
  const durationMs = admittedDuration(artifact.durationMs);
  const error = admittedString(artifact.error, MAX_TOOL_ERROR_LENGTH);
  return {
    ...id ? { id } : {},
    name,
    ...argumentsText !== void 0 ? { arguments: argumentsText } : {},
    result,
    ...status2 ? { status: status2 } : {},
    ...startedAt !== void 0 ? { startedAt } : {},
    ...completedAt !== void 0 ? { completedAt } : {},
    ...durationMs !== void 0 ? { durationMs } : {},
    ...error ? { error } : {}
  };
}
function parseToolResultContext(value) {
  const tool = record6(value);
  if (!tool) return null;
  const callId = admittedString(tool.callId ?? tool.id, MAX_TOOL_ID_LENGTH);
  const name = admittedString(tool.name, MAX_TOOL_NAME_LENGTH);
  const status2 = admittedStatus(tool.status);
  const startedAt = admittedTimestamp(tool.startedAt);
  const completedAt = admittedTimestamp(tool.completedAt);
  const durationMs = admittedDuration(tool.durationMs);
  const error = admittedString(tool.error, MAX_TOOL_ERROR_LENGTH);
  if (!callId && !name && !status2 && startedAt === void 0 && completedAt === void 0 && durationMs === void 0 && !error) {
    return null;
  }
  return {
    ...callId ? { callId } : {},
    ...name ? { name } : {},
    ...status2 ? { status: status2 } : {},
    ...startedAt !== void 0 ? { startedAt } : {},
    ...completedAt !== void 0 ? { completedAt } : {},
    ...durationMs !== void 0 ? { durationMs } : {},
    ...error ? { error } : {}
  };
}
function parseAssistantTimeline(value, toolCount) {
  if (!Array.isArray(value)) return void 0;
  const entries = [];
  const toolIndexes = /* @__PURE__ */ new Set();
  for (const item of value.slice(0, MAX_TIMELINE_ENTRIES)) {
    const entry = record6(item);
    if (!entry) continue;
    if (entry.kind === "thinking") {
      const text5 = admittedString(entry.text, MAX_REASONING_LENGTH);
      if (text5) entries.push({ kind: "thinking", text: text5 });
      continue;
    }
    if (entry.kind === "tool" && typeof entry.toolIndex === "number" && Number.isSafeInteger(entry.toolIndex) && entry.toolIndex >= 0 && entry.toolIndex < toolCount && !toolIndexes.has(entry.toolIndex)) {
      toolIndexes.add(entry.toolIndex);
      entries.push({ kind: "tool", toolIndex: entry.toolIndex });
    }
  }
  if (toolCount > 0 && toolIndexes.size !== toolCount) return void 0;
  return entries.length > 0 ? entries : void 0;
}
function parseSyncedMessageContext(value) {
  const context = decodedContext(value);
  if (!context) return null;
  const portable = {};
  const actionApproval = parseSyncedActionApproval(context.actionApproval);
  if (actionApproval) portable.actionApproval = actionApproval;
  const reasoning = admittedString(context.reasoning, MAX_REASONING_LENGTH);
  if (reasoning) portable.reasoning = reasoning;
  if (Array.isArray(context.sources)) {
    const sources = context.sources.slice(0, MAX_RETRIEVAL_SOURCES).map(parseRetrievalSource).filter((source) => source !== null);
    if (sources.length > 0) portable.sources = sources;
  }
  if (Array.isArray(context.toolsOffered)) {
    const offered = context.toolsOffered.slice(0, MAX_TOOL_CALLS).map((name) => admittedString(name, MAX_TOOL_NAME_LENGTH)).filter((name) => name !== void 0);
    if (offered.length > 0) portable.toolsOffered = offered;
  }
  const metrics = parseGenerationMetrics(context.metrics);
  if (metrics) portable.metrics = metrics;
  if (Array.isArray(context.toolCalls)) {
    const toolCalls = context.toolCalls.slice(0, MAX_TOOL_CALLS).map(parseToolArtifact).filter((artifact) => artifact !== null);
    if (toolCalls.length > 0) portable.toolCalls = toolCalls;
  }
  const timeline = parseAssistantTimeline(
    context.timeline,
    portable.toolCalls?.length ?? 0
  );
  if (timeline) portable.timeline = timeline;
  const tool = parseToolResultContext(context.tool);
  if (tool) portable.tool = tool;
  if (context.notice === true) portable.notice = true;
  if (context.turnKind === "text" || context.turnKind === "image" || context.turnKind === "video")
    portable.turnKind = context.turnKind;
  const status2 = admittedStatus(context.status);
  if (status2) portable.status = status2;
  const startedAt = admittedTimestamp(context.startedAt);
  if (startedAt !== void 0) portable.startedAt = startedAt;
  const completedAt = admittedTimestamp(context.completedAt);
  if (completedAt !== void 0) portable.completedAt = completedAt;
  const durationMs = admittedDuration(context.durationMs);
  if (durationMs !== void 0) portable.durationMs = durationMs;
  const parent = admittedString(context.parent, MAX_MESSAGE_ID_LENGTH);
  if (parent) portable.parent = parent;
  const selectedAt = admittedTimestamp(context.selectedAt);
  if (selectedAt !== void 0) portable.selectedAt = selectedAt;
  if (typeof context.videoStoryId === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(context.videoStoryId))
    portable.videoStoryId = context.videoStoryId;
  return Object.keys(portable).length > 0 ? portable : null;
}
function syncedMessageContentText(value) {
  if (typeof value === "string") return value;
  if (!Array.isArray(value)) return void 0;
  const texts = [];
  for (const part of value) {
    if (!part || typeof part !== "object") continue;
    const { type, text: text5 } = part;
    if (type === "text" && typeof text5 === "string" && text5.trim()) texts.push(text5);
  }
  return texts.join("\n\n");
}
function serializeSyncedMessageContext(value) {
  const context = parseSyncedMessageContext(value);
  return context ? JSON.stringify(context) : null;
}
var PORTABLE_MESSAGE_CONTEXT_KEYS = [
  "actionApproval",
  "reasoning",
  "sources",
  "toolsOffered",
  "metrics",
  "toolCalls",
  "timeline",
  "tool",
  "notice",
  "turnKind",
  "status",
  "startedAt",
  "completedAt",
  "durationMs",
  "parent",
  "selectedAt",
  "videoStoryId"
];
var PORTABLE_KEY_SET = new Set(
  PORTABLE_MESSAGE_CONTEXT_KEYS
);
function mergeSyncedMessageContext(local, incoming) {
  const held = decodedContext(local) ?? {};
  const portable = parseSyncedMessageContext(incoming) ?? {};
  const merged = {};
  for (const [key, value] of Object.entries(held)) {
    if (!PORTABLE_KEY_SET.has(key)) merged[key] = value;
  }
  const heldPortable = parseSyncedMessageContext(held) ?? {};
  if (heldPortable.parent !== void 0) merged.parent = heldPortable.parent;
  if (heldPortable.selectedAt !== void 0) merged.selectedAt = heldPortable.selectedAt;
  if (heldPortable.videoStoryId !== void 0) merged.videoStoryId = heldPortable.videoStoryId;
  Object.assign(merged, portable);
  return Object.keys(merged).length > 0 ? JSON.stringify(merged) : null;
}
var NAIVE_DATETIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;
function parseCreatedAt(value) {
  const timestamp4 = admittedTimestamp(value);
  if (timestamp4 !== void 0) return timestamp4;
  if (typeof value !== "string") return null;
  const text5 = NAIVE_DATETIME.test(value.trim()) ? `${value.trim().replace(" ", "T")}Z` : value;
  const parsed = Date.parse(text5);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}
function projectSyncedMessageTurn(input) {
  const id = admittedString(input.id, MAX_MESSAGE_ID_LENGTH);
  const role = typeof input.role === "string" && MESSAGE_ROLES.has(input.role) ? input.role : null;
  const content = admittedString(
    syncedMessageContentText(input.content),
    MAX_MESSAGE_CONTENT_LENGTH,
    true
  );
  const createdAt = parseCreatedAt(input.createdAt);
  if (!id || !role || content === void 0 || createdAt === null) return null;
  if (isRuntimeOnlyMessage({ role, content, context: input.context })) {
    return null;
  }
  const context = parseSyncedMessageContext(input.context);
  const tools = role === "tool" ? [
    {
      ...context?.tool?.callId ? { id: context.tool.callId } : {},
      name: context?.tool?.name ?? "tool",
      result: content,
      status: context?.tool?.status ?? context?.status ?? (context?.tool?.error ? "failed" : "completed"),
      ...context?.tool?.startedAt !== void 0 ? { startedAt: context.tool.startedAt } : {},
      ...context?.tool?.completedAt !== void 0 ? { completedAt: context.tool.completedAt } : {},
      ...context?.tool?.durationMs !== void 0 ? { durationMs: context.tool.durationMs } : {},
      ...context?.tool?.error ? { error: context.tool.error } : {}
    }
  ] : (context?.toolCalls ?? []).map((artifact) => ({
    ...artifact,
    status: artifact.status ?? (artifact.error ? "failed" : "completed")
  }));
  const split = role === "assistant" ? parseChatModelOutput(content, context?.reasoning) : { answer: content, reasoning: null, isReasoningComplete: true };
  return {
    id,
    role,
    // `content` stays exactly as the author wrote it. A host that stores this back into its own
    // message - the phone does - must not have the turn rewritten underneath it, and a reply that
    // is ALL reasoning would otherwise come back empty. `answer` is the cleaned view for a host
    // that wants one; `reasoning` and `reasoningLabel` carry the rest.
    content,
    ...role === "assistant" ? { answer: split.answer } : {},
    ...split.reasoning ? { reasoning: split.reasoning } : {},
    ...split.reasoningLabel ? { reasoningLabel: split.reasoningLabel } : {},
    ...context?.timeline ? { timeline: context.timeline } : {},
    ...context?.sources ? { sources: context.sources } : {},
    tools,
    ...context?.toolsOffered ? { toolsOffered: context.toolsOffered } : {},
    ...context?.metrics ? { metrics: context.metrics } : {},
    ...context?.notice ? { notice: true } : {},
    ...context?.turnKind ? { turnKind: context.turnKind } : {},
    status: context?.status ?? (tools.some((tool) => tool.status === "failed") ? "failed" : "completed"),
    createdAt,
    ...context?.startedAt !== void 0 ? { startedAt: context.startedAt } : {},
    ...context?.completedAt !== void 0 ? { completedAt: context.completedAt } : {},
    ...context?.durationMs !== void 0 ? { durationMs: context.durationMs } : {},
    ...isRecordProvenance(input.provenance) ? { provenance: { ...input.provenance } } : {},
    ...context?.actionApproval ? { actionApproval: context.actionApproval } : {}
  };
}
function splitInlineReasoning(content) {
  const parsed = parseChatModelOutput(content);
  return parsed.reasoning ? {
    answer: parsed.answer,
    reasoning: parsed.reasoning,
    ...parsed.reasoningLabel ? { reasoningLabel: parsed.reasoningLabel } : {}
  } : { answer: parsed.answer };
}
function isSupportingChatContext(input) {
  return Boolean(input.reasoning?.trim() && !input.answer?.trim());
}
var CHAT_PREVIEW_MAX_CHARS = 140;
function chatPreviewPlainText(content) {
  const decoded = content.replace(
    /&(amp|lt|gt|quot|#39);/gi,
    (match, key) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[key.toLowerCase()] ?? match
  );
  const hasHtmlImage = /<img\b/i.test(decoded);
  let text5 = decoded.replace(/<(style|script)\b[\s\S]*?(?:<\/\1\s*>|$)/gi, " ").replace(/!\[([^\]]*)\]\([^)]*\)/g, (_match, alt) => alt || "Image").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(
    /<img\b[^>]*\balt=(?:"([^"]*)"|'([^']*)')[^>]*>/gi,
    (_match, doubleQuoted, singleQuoted) => doubleQuoted || singleQuoted || "Image"
  ).replace(/<img\b[^>]*>/gi, "Image").replace(/<[^>]+>/g, " ").replace(/^\s*(?:#{1,6}|>|[-+*]|\d+[.)])\s+/gm, "").replace(/```[a-z0-9_-]*\s*/gi, "").replace(/`([^`]*)`/g, "$1").replace(/(\*\*|__)(.*?)\1/g, "$2").replace(/([*_~])([^\n]*?)\1/g, "$2").replace(/\s+/g, " ").trim();
  if (hasHtmlImage) {
    text5 = text5.replace(/^Generated(?:\s+image)?\s*:\s*/i, "Generated image: ").replace(/Generated image:\s*(?:Image\s*)+$/i, "Generated image");
  }
  return text5;
}
function chatListPreviewLine(role, content) {
  const rawContent = content ?? "";
  const parsed = role === "assistant" ? parseChatModelOutput(rawContent) : null;
  const previewContent = parsed ? parsed.answer || (isPromptEnhancementReasoningLabel(parsed.reasoningLabel) ? parsed.reasoning ?? "" : "") : rawContent;
  const text5 = chatPreviewPlainText(previewContent);
  if (!text5) return "";
  const prefixed = role === "user" ? `You: ${text5}` : text5;
  return prefixed.length > CHAT_PREVIEW_MAX_CHARS ? `${prefixed.slice(0, CHAT_PREVIEW_MAX_CHARS - 1).trimEnd()}...` : prefixed;
}

// src/chat-thread.ts
var THREAD_ROOT = "^";
function threadParents(rows) {
  const known = new Set(rows.map((row) => row.uuid));
  const parents = /* @__PURE__ */ new Map();
  let versioned = false;
  rows.forEach((row, index) => {
    const explicit = row.parent === THREAD_ROOT ? null : row.parent && row.parent !== row.uuid && known.has(row.parent) ? row.parent : void 0;
    if (explicit !== void 0) {
      versioned = true;
      parents.set(row.uuid, explicit);
      return;
    }
    if (index === 0) parents.set(row.uuid, null);
    else if (!versioned) parents.set(row.uuid, rows[index - 1].uuid);
    else parents.set(row.uuid, shownTail(rows.slice(0, index), parents));
  });
  return parents;
}
function shownTail(rows, parents) {
  return walk(rows, parents).messages.at(-1)?.uuid ?? null;
}
function chatThread(rows) {
  return walk(rows, threadParents(rows));
}
function walk(rows, parents) {
  const order = new Map(rows.map((row, index) => [row.uuid, index]));
  const children = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const parent = parents.get(row.uuid) ?? null;
    const list = children.get(parent);
    if (list) list.push(row);
    else children.set(parent, [row]);
  }
  const shown = (siblings) => siblings.reduce((best, row) => {
    const a = best.selectedAt ?? -1;
    const b = row.selectedAt ?? -1;
    return b > a || b === a && order.get(row.uuid) > order.get(best.uuid) ? row : best;
  });
  const messages = [];
  const versions = /* @__PURE__ */ new Map();
  const seen = /* @__PURE__ */ new Set();
  let at = null;
  for (; ; ) {
    const siblings = children.get(at);
    if (!siblings?.length) break;
    const next = shown(siblings);
    if (seen.has(next.uuid)) break;
    seen.add(next.uuid);
    messages.push(next);
    if (siblings.length > 1) {
      versions.set(next.uuid, {
        index: siblings.indexOf(next),
        count: siblings.length,
        uuids: siblings.map((row) => row.uuid)
      });
    }
    at = next.uuid;
  }
  return { messages, versions };
}
function parentForNext(rows) {
  return chatThread(rows).messages.at(-1)?.uuid ?? THREAD_ROOT;
}
function appendPlace(rows) {
  return rows.some((row) => typeof row.parent === "string" && row.parent.length > 0) ? { parent: parentForNext(rows) } : {};
}
function parentOfVersion(rows, uuid) {
  const parents = threadParents(rows);
  return parents.has(uuid) ? parents.get(uuid) ?? THREAD_ROOT : void 0;
}
function neighbourVersion(rows, uuid, direction) {
  const group = chatThread(rows).versions.get(uuid);
  if (!group) return void 0;
  return group.uuids[group.index + Math.sign(direction)];
}
function threadBefore(rows, uuid) {
  const parents = threadParents(rows);
  const byUuid = new Map(rows.map((row) => [row.uuid, row]));
  const path = [];
  const seen = /* @__PURE__ */ new Set();
  for (let at = parents.get(uuid) ?? null; at && !seen.has(at); at = parents.get(at) ?? null) {
    seen.add(at);
    const row = byUuid.get(at);
    if (row) path.unshift(row);
  }
  return path;
}

// src/chat-queue.ts
function chatQueueHoldAfter(signal) {
  switch (signal) {
    case "done":
    case "resume":
      return void 0;
    case "stop":
      return "stop";
    case "error":
      return "failure";
  }
}
function chatQueueHeld(hold, queue) {
  return hold === "failure" || hold === "stop" && !queue.some((entry) => entry.now);
}
function takeNextQueued(queue) {
  const urgent = queue.findIndex((entry) => entry.now);
  if (urgent !== -1) {
    return { batch: [queue[urgent]], rest: queue.filter((_, i) => i !== urgent) };
  }
  const first = queue[0];
  if (!first) return { batch: [], rest: [] };
  return {
    batch: queue.filter((entry) => entry.conversationId === first.conversationId),
    rest: queue.filter((entry) => entry.conversationId !== first.conversationId)
  };
}
function markQueuedSendNow(queue, id) {
  const target = queue.find((entry) => entry.id === id);
  if (!target) return [...queue];
  const others = queue.filter((entry) => entry.id !== id).map((entry) => entry.now ? { ...entry, now: false } : entry);
  return [{ ...target, now: true }, ...others];
}

// src/task-guidance.ts
var TASK_GUIDANCE_CHANNEL = "offgrid.task-guidance.v1";
var MAX_TASK_GUIDANCE_CHARS = 2e3;
var record7 = (value) => typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
var text3 = (value, max = 256) => typeof value === "string" && value.trim().length > 0 && value.length <= max ? value : void 0;
var timestamp3 = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : void 0;
function parseTaskGuidanceRequest(value) {
  const fields = record7(value);
  if (!fields || fields.version !== 1 || fields.type !== "guidance_request") return null;
  const guidanceId = text3(fields.guidanceId);
  const taskId = text3(fields.taskId);
  const conversationId = text3(fields.conversationId);
  const executionDeviceId = text3(fields.executionDeviceId);
  const requestingDeviceId = text3(fields.requestingDeviceId);
  const guidance = text3(fields.text, MAX_TASK_GUIDANCE_CHARS);
  const sentAt = timestamp3(fields.sentAt);
  if (!guidanceId || !taskId || !conversationId || !executionDeviceId || !requestingDeviceId || !guidance || sentAt === void 0) return null;
  return {
    version: 1,
    type: "guidance_request",
    guidanceId,
    taskId,
    conversationId,
    executionDeviceId,
    requestingDeviceId,
    text: guidance.trim(),
    sentAt
  };
}
function parseTaskGuidanceResult(value) {
  const fields = record7(value);
  if (!fields || fields.version !== 1 || fields.type !== "guidance_result") return null;
  const guidanceId = text3(fields.guidanceId);
  const taskId = text3(fields.taskId);
  const outcome = fields.outcome === "accepted" || fields.outcome === "rejected" ? fields.outcome : void 0;
  const message2 = fields.message === void 0 ? void 0 : text3(fields.message, 2e3);
  const respondedAt = timestamp3(fields.respondedAt);
  if (!guidanceId || !taskId || !outcome || respondedAt === void 0) return null;
  if (fields.message !== void 0 && !message2) return null;
  return {
    version: 1,
    type: "guidance_result",
    guidanceId,
    taskId,
    outcome,
    ...message2 ? { message: message2 } : {},
    respondedAt
  };
}

// src/completed-transfer-history.ts
var COMPLETED_TRANSFER_CONFIRMATION_MS = 5e3;
var DEFAULT_COMPLETED_TRANSFER_HISTORY_LIMIT = 100;
var DEFAULT_LIVE_TRANSFER_ACTIVITY_LIMIT = 20;
var TERMINAL2 = new Set(
  FILE_TRANSFER_TERMINAL_STATUSES
);
var isTerminalTransferRecord = (record8) => TERMINAL2.has(record8.status ?? "completed");
var nonEmptyString = (value) => typeof value === "string" && value.length > 0 && value.length <= 1024;
var validAmount = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
var completedTransferKey = (identity) => JSON.stringify([identity.deviceId, identity.direction, identity.requestId]);
function parseCompletedTransferRecord(value) {
  if (!value || typeof value !== "object") return null;
  const record8 = value;
  if (!nonEmptyString(record8.requestId) || !nonEmptyString(record8.deviceId) || !nonEmptyString(record8.deviceName) || !nonEmptyString(record8.fileName) || record8.direction !== "send" && record8.direction !== "receive" || !validAmount(record8.bytesTransferred) || !validAmount(record8.totalBytes) || record8.bytesTransferred > record8.totalBytes) {
    return null;
  }
  const status2 = FILE_TRANSFER_STATUSES.includes(
    record8.status
  ) ? record8.status : "completed";
  const updatedAt = validAmount(record8.updatedAt) ? record8.updatedAt : validAmount(record8.completedAt) ? record8.completedAt : void 0;
  if (updatedAt === void 0) return null;
  const terminal = TERMINAL2.has(status2);
  return {
    requestId: record8.requestId,
    deviceId: record8.deviceId,
    deviceName: record8.deviceName,
    direction: record8.direction,
    fileName: record8.fileName,
    ...nonEmptyString(record8.mimeType) ? { mimeType: record8.mimeType } : {},
    ...nonEmptyString(record8.error) ? { error: record8.error } : {},
    ...nonEmptyString(record8.kind) ? { kind: record8.kind } : {},
    status: status2,
    bytesTransferred: record8.bytesTransferred,
    totalBytes: record8.totalBytes,
    // Only a terminal row has finished, so only a terminal row gets a completion time. A stored
    // `completedAt` on a row that is still moving is stale data from a previous terminal state.
    ...terminal ? {
      completedAt: validAmount(record8.completedAt) ? record8.completedAt : updatedAt
    } : {},
    updatedAt
  };
}
var cloneRecord = (record8) => ({ ...record8 });
var sameTransferState = (left, right) => left.requestId === right.requestId && left.deviceId === right.deviceId && left.direction === right.direction && left.deviceName === right.deviceName && left.fileName === right.fileName && left.bytesTransferred === right.bytesTransferred && left.totalBytes === right.totalBytes && left.status === right.status && left.completedAt === right.completedAt && left.mimeType === right.mimeType && left.error === right.error && left.kind === right.kind;
var settleRestoredAttempt = (record8) => isTerminalTransferRecord(record8) ? record8 : {
  ...record8,
  status: "failed",
  error: "Transfer stopped when Off Grid closed.",
  // Preserve the attempt's last real activity time. Stamping the restart time here would make
  // an old interruption look new and move it to the top of Activity on every launch.
  completedAt: record8.updatedAt
};
var CompletedTransferHistory = class {
  constructor(options) {
    this.options = options;
    this.maxItems = positiveInteger2(
      options.maxItems,
      DEFAULT_COMPLETED_TRANSFER_HISTORY_LIMIT
    );
    this.confirmationMs = positiveInteger2(
      options.confirmationMs,
      COMPLETED_TRANSFER_CONFIRMATION_MS
    );
    this.now = options.now ?? Date.now;
  }
  records = /* @__PURE__ */ new Map();
  listeners = /* @__PURE__ */ new Set();
  maxItems;
  confirmationMs;
  now;
  loaded = false;
  loadTask = null;
  writeTask = Promise.resolve();
  expiryTimer = null;
  async load() {
    if (this.loaded) return;
    if (this.loadTask) return this.loadTask;
    this.loadTask = this.loadFromAdapter();
    try {
      await this.loadTask;
    } finally {
      this.loadTask = null;
    }
  }
  /**
   * Persist where a transfer is now, at ANY state.
   *
   * This used to accept only `completed` and `failed` and return early on everything else, which is
   * what made an in-flight transfer exist solely in memory. The consequence was not a cosmetic one:
   * an item queued for a device that was switched off left no trace, so a restart could not tell the
   * user it was still coming, and nothing was holding it to be retried.
   */
  async record(progress, deviceName) {
    await this.load();
    const identity = {
      requestId: progress.requestId,
      deviceId: progress.deviceId,
      direction: progress.direction
    };
    const key = completedTransferKey(identity);
    const existing = this.records.get(key);
    const now = this.now();
    const record8 = parseCompletedTransferRecord({
      ...identity,
      deviceName,
      fileName: progress.fileName,
      mimeType: progress.mimeType,
      // The typed transfer queue owns the category. Existing rows remain the upgrade fallback.
      kind: progress.kind ?? existing?.kind,
      error: progress.error,
      bytesTransferred: progress.bytesTransferred,
      totalBytes: progress.totalBytes,
      // The first arrival at a terminal state stamps it; later writes of the same terminal row keep
      // the original instant, so the confirmation window is not restarted by a duplicate event.
      completedAt: TERMINAL2.has(progress.status) ? existing?.completedAt ?? now : void 0,
      updatedAt: now,
      status: progress.status
    });
    if (!record8) throw new Error("invalid completed transfer");
    this.records.delete(key);
    this.records.set(key, record8);
    this.trimMemory();
    this.emitAndSchedule();
    await this.queueWrite(async () => {
      await this.options.adapter.upsert(record8);
      await this.options.adapter.prune(this.maxItems);
    });
  }
  /**
   * Write a row a caller has already built, through the same identity, trim and persist path.
   *
   * `record()` exists for callers holding a live `FileTransferProgress`. The queue also carries rows
   * that never were one - a file announced by its control while its bytes are still coming. Both go
   * through here so dedup, retention and the change notification cannot differ between them.
   */
  async upsertRecord(candidate) {
    await this.load();
    const record8 = parseCompletedTransferRecord(candidate);
    if (!record8) throw new Error("invalid queue record");
    const key = completedTransferKey(record8);
    const existing = this.records.get(key);
    const settled = existing?.completedAt !== void 0 && record8.completedAt !== void 0 ? { ...record8, completedAt: existing.completedAt } : record8;
    if (existing && sameTransferState(existing, settled)) return;
    this.records.delete(key);
    this.records.set(key, settled);
    this.trimMemory();
    this.emitAndSchedule();
    await this.queueWrite(async () => {
      await this.options.adapter.upsert(settled);
      await this.options.adapter.prune(this.maxItems);
    });
  }
  /**
   * Give up on a row that has not finished, so the queue stops claiming the file is still owed.
   *
   * This exists because a durable row can OUTLIVE the transfer that made it. After a restart the
   * queue still says a file is coming, but the in-memory transfer it belonged to is gone - so the
   * host had nothing to cancel, and the Cancel button on the restored row reached nothing at all.
   * The row is durable, so the thing that ends it has to be durable too, and it belongs to whatever
   * owns the row rather than to a service that only remembers this session.
   *
   * Cancellation is a distinct shared terminal state, so every host presents the user's action as
   * Cancelled instead of reporting a transport failure.
   *
   * Returns false when there is nothing to end - no such row, or one that has already finished -
   * so a caller can fall through to whatever else owns the id rather than assume it acted.
   */
  async cancel(identity) {
    await this.load();
    const key = completedTransferKey(identity);
    const existing = this.records.get(key);
    if (!existing || isTerminalTransferRecord(existing)) return false;
    await this.upsertRecord({
      ...existing,
      status: "cancelled",
      error: "Transfer cancelled.",
      completedAt: this.now(),
      updatedAt: this.now()
    });
    return true;
  }
  /**
   * The history: rows that have finished.
   *
   * Deliberately unchanged in meaning. Before this store held non-terminal rows, every row was
   * terminal, so filtering here is what keeps every existing caller reading exactly what it read
   * before. Rows still moving are `pending()`.
   */
  list() {
    return this.sortedRecords().filter(isTerminalTransferRecord).map(cloneRecord);
  }
  /** Rows that have not finished. The durable answer to "what is still coming". */
  pending() {
    return this.sortedRecords().filter((record8) => !isTerminalTransferRecord(record8)).map(cloneRecord);
  }
  project(liveProgress = []) {
    const currentByKey = /* @__PURE__ */ new Map();
    for (const record8 of this.sortedRecords()) {
      if (isTerminalTransferRecord(record8)) {
        if ((record8.completedAt ?? record8.updatedAt) + this.confirmationMs <= this.now())
          continue;
      }
      currentByKey.set(
        completedTransferKey(record8),
        progressFromRecord(record8)
      );
    }
    const current = [];
    for (const progress of liveProgress) {
      if (progress.status === "completed") continue;
      const key = completedTransferKey(progress);
      currentByKey.delete(key);
      current.push({ ...progress });
    }
    current.push(...currentByKey.values());
    return { current, completed: this.list() };
  }
  async dismiss(identity) {
    await this.load();
    const key = completedTransferKey(identity);
    if (!this.records.delete(key)) return false;
    this.emitAndSchedule();
    await this.queueWrite(() => this.options.adapter.delete(key));
    return true;
  }
  onChanged(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  flush() {
    return this.writeTask;
  }
  dispose() {
    if (this.expiryTimer) clearTimeout(this.expiryTimer);
    this.expiryTimer = null;
    this.listeners.clear();
  }
  async loadFromAdapter() {
    const values = await this.options.adapter.load(this.maxItems);
    const admitted = /* @__PURE__ */ new Map();
    const restoredAttemptKeys = /* @__PURE__ */ new Set();
    for (const value of values) {
      const parsed = parseCompletedTransferRecord(value);
      if (!parsed) continue;
      const record8 = settleRestoredAttempt(parsed);
      const key = completedTransferKey(record8);
      const existing = admitted.get(key);
      if (!existing || record8.updatedAt > existing.updatedAt) {
        admitted.set(key, record8);
        if (record8 !== parsed) restoredAttemptKeys.add(key);
        else restoredAttemptKeys.delete(key);
      }
    }
    this.records.clear();
    for (const record8 of keepWithinLimit(
      [...admitted.values()].sort((a, b) => b.updatedAt - a.updatedAt),
      this.maxItems
    ).reverse()) {
      this.records.set(completedTransferKey(record8), record8);
    }
    this.loaded = true;
    this.emitAndSchedule();
    const restoredAttempts = [...restoredAttemptKeys].map((key) => admitted.get(key)).filter(
      (record8) => record8 !== void 0
    );
    if (restoredAttempts.length > 0) {
      await this.queueWrite(async () => {
        for (const record8 of restoredAttempts) {
          await this.options.adapter.upsert(record8);
        }
        await this.options.adapter.prune(this.maxItems);
      });
    }
  }
  /**
   * Bound the history without ever dropping work that has not finished.
   *
   * The limit exists so a log does not grow forever, and a finished row is the only kind that is
   * safely forgettable. Trimming by recency alone would evict an item queued for a device that has
   * been offline a while - which is precisely the row the user is waiting on, deleted by the
   * mechanism meant to tidy up behind it.
   */
  trimMemory() {
    const sorted = this.sortedRecords();
    const kept = keepWithinLimit(sorted, this.maxItems);
    this.records.clear();
    for (const record8 of kept.reverse()) {
      this.records.set(completedTransferKey(record8), record8);
    }
  }
  /**
   * Newest first, and deterministic when two rows share an instant.
   *
   * Three transfers finishing inside one millisecond is not a contrived case - a multi-file model
   * package does it every time. `updatedAt` alone leaves those tied, and a tied sort falls back to
   * whatever order the map happens to hold, so the list could reorder itself between two reads of
   * the same data. Reversing first makes the most recently WRITTEN row win a tie, which is the
   * order the user watched them happen in.
   */
  sortedRecords() {
    return [...this.records.values()].reverse().sort((a, b) => b.updatedAt - a.updatedAt);
  }
  queueWrite(operation) {
    this.writeTask = this.writeTask.then(operation, operation);
    return this.writeTask;
  }
  emitAndSchedule() {
    for (const listener of this.listeners) listener();
    if (this.expiryTimer) clearTimeout(this.expiryTimer);
    const now = this.now();
    const nextExpiry = this.sortedRecords().reduce((next, record8) => {
      if (!isTerminalTransferRecord(record8)) return next;
      const expiry = (record8.completedAt ?? record8.updatedAt) + this.confirmationMs;
      return expiry > now ? Math.min(next, expiry) : next;
    }, Number.POSITIVE_INFINITY);
    if (!Number.isFinite(nextExpiry)) {
      this.expiryTimer = null;
      return;
    }
    this.expiryTimer = setTimeout(
      () => {
        this.expiryTimer = null;
        this.emitAndSchedule();
      },
      Math.max(0, nextExpiry - now)
    );
    this.expiryTimer.unref?.();
  }
};
var positiveInteger2 = (value, fallback) => value !== void 0 && Number.isSafeInteger(value) && value > 0 ? value : fallback;
function keepWithinLimit(newestFirst, maxItems) {
  const kept = [];
  let finished = 0;
  for (const record8 of newestFirst) {
    if (!isTerminalTransferRecord(record8)) {
      kept.push(record8);
      continue;
    }
    if (finished >= maxItems) continue;
    finished += 1;
    kept.push(record8);
  }
  return kept;
}
var progressFromRecord = (record8) => ({
  requestId: record8.requestId,
  deviceId: record8.deviceId,
  direction: record8.direction,
  fileName: record8.fileName,
  ...record8.mimeType ? { mimeType: record8.mimeType } : {},
  kind: record8.kind ?? receiveCategoryForTransfer(record8.mimeType),
  ...record8.error ? { error: record8.error } : {},
  bytesTransferred: record8.bytesTransferred,
  totalBytes: record8.totalBytes,
  // The row's own state, not an assumption. This was hardcoded to "completed", which was true only
  // while the store refused to hold anything else.
  status: record8.status ?? "completed"
});

// src/file-notifications.ts
var SYNC_NOTIFICATION_NAMESPACE = "offgrid.sync";
var isRecord3 = (value) => typeof value === "object" && value !== null;
var nonEmpty = (value) => typeof value === "string" && value.trim().length > 0 && value.length <= 1024;
function createSyncFileNotificationTarget(syncId) {
  if (!nonEmpty(syncId))
    throw new RangeError("sync file notification requires a sync id");
  return {
    namespace: SYNC_NOTIFICATION_NAMESPACE,
    kind: "file",
    syncId
  };
}
function parseSyncFileNotificationTarget(value) {
  if (!isRecord3(value) || value.namespace !== SYNC_NOTIFICATION_NAMESPACE || value.kind !== "file" || !nonEmpty(value.syncId)) {
    return null;
  }
  return createSyncFileNotificationTarget(value.syncId);
}
var syncFileCompletionNotificationId = (fact) => JSON.stringify([fact.syncId, fact.direction, fact.deviceId]);
function projectSyncFileNotifications(input) {
  const readIds = new Set(input.readIds ?? []);
  const dismissedIds = new Set(input.dismissedIds ?? []);
  const admitted = /* @__PURE__ */ new Map();
  for (const fact of input.completions) {
    if (!validCompletion(fact)) continue;
    const id = syncFileCompletionNotificationId(fact);
    if (!dismissedIds.has(id) && !admitted.has(id)) admitted.set(id, fact);
  }
  const items = [...admitted.entries()].map(([id, fact]) => {
    const received = fact.direction === "receive";
    return {
      ...fact,
      id,
      target: createSyncFileNotificationTarget(fact.syncId),
      title: received ? "File received" : "File sent",
      message: received ? `${fact.name} was received from ${fact.deviceName}.` : `${fact.name} was sent to ${fact.deviceName}.`,
      read: readIds.has(id),
      actions: {
        open: labelledAction("Open", received, received && fact.available),
        view: labelledAction("View in Files", true, true)
      }
    };
  }).sort(
    (a, b) => b.completedAt - a.completedAt || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
  );
  return {
    unreadCount: items.filter(({ read }) => !read).length,
    items
  };
}
var validCompletion = (fact) => sharedFileKindShowsInActivity(fact.kind) && nonEmpty(fact.syncId) && (fact.direction === "send" || fact.direction === "receive") && nonEmpty(fact.deviceId) && nonEmpty(fact.deviceName) && nonEmpty(fact.name) && Number.isSafeInteger(fact.completedAt) && fact.completedAt >= 0 && typeof fact.available === "boolean";
var labelledAction = (label, visible, enabled) => ({
  label,
  visible,
  enabled,
  ...visible && !enabled ? { disabledReason: "unavailable" } : {}
});

// src/discoverability-health.ts
var UNKNOWN_HEALTH = { state: "idle" };
function projectSyncDiscoverabilityHealth(input) {
  const transportById = new Map(
    (input.transport?.routes ?? []).map((route) => [route.id, route])
  );
  const discoveryById = new Map(
    (input.discovery?.routes ?? []).map((route) => [route.id, route])
  );
  const routeIds = [
    .../* @__PURE__ */ new Set([...transportById.keys(), ...discoveryById.keys()])
  ].sort();
  const routes = routeIds.map((id) => {
    const transport = transportById.get(id);
    const discovery = discoveryById.get(id);
    const listen = healthFact(transport);
    const advertise = healthFact(discovery?.advertise);
    const browse = healthFact(discovery?.browse);
    const errors2 = [
      listen.error,
      advertise.error,
      browse.error
    ].filter((error) => Boolean(error));
    return {
      id,
      listen,
      advertise,
      browse,
      peerCount: discovery?.peerCount ?? 0,
      operational: listen.state === "ready" && advertise.state === "ready",
      errors: [...new Set(errors2)]
    };
  });
  const listener = healthFact(input.transport?.listener);
  const operationalCount = routes.filter(({ operational }) => operational).length;
  const errors = [
    listener.error,
    input.scan.error,
    ...routes.flatMap((route) => route.errors)
  ].filter((error) => Boolean(error));
  const status2 = listener.state !== "ready" || operationalCount === 0 ? "not_discoverable" : operationalCount < routes.length || errors.length > 0 ? "partially_available" : "discoverable";
  return {
    status: status2,
    title: status2 === "discoverable" ? "Discoverable" : status2 === "partially_available" ? "Partially available" : "Not discoverable",
    description: status2 === "discoverable" ? "This device is listening and visible on every available route." : status2 === "partially_available" ? "This device can sync, but one or more routes are unavailable." : "This device is not currently listening and visible to other devices.",
    listener,
    routes,
    discovery: {
      state: input.scan.state,
      ...input.scan.startedAt ? { startedAt: input.scan.startedAt } : {},
      ...input.scan.lastCompletedAt ?? input.scan.finishedAt ? { lastCompletedAt: input.scan.lastCompletedAt ?? input.scan.finishedAt } : {},
      ...input.scan.error ? { error: input.scan.error } : {},
      peerCount: Math.max(0, Math.floor(input.peerCount))
    },
    errors: [...new Set(errors)]
  };
}
var healthFact = (fact) => fact ? {
  state: fact.state,
  ...fact.error ? { error: fact.error } : {},
  ...fact.updatedAt ? { updatedAt: fact.updatedAt } : {}
} : { ...UNKNOWN_HEALTH };

// src/control-center.ts
function composeManagedDeviceFacts(deviceId, paired, discovered, installation) {
  return {
    id: deviceId,
    // Non-null because every caller supplies at least one of `discovered` or `installation`, and a
    // DeviceInfo always carries a platform. There is no "unknown" platform to fall back to.
    platform: paired?.platform ?? discovered?.platform ?? installation?.platform,
    version: paired?.version ?? discovered?.version ?? "",
    host: paired?.host ?? discovered?.host ?? "",
    port: paired?.port ?? discovered?.port ?? 0,
    // What the device is advertising RIGHT NOW wins for everything it can tell us better than we
    // remember - above all its address, which goes stale the moment DHCP moves it.
    ...discovered,
    capabilities: discovered?.capabilities ?? paired?.capabilities,
    // Except what it is called. A name you chose is not something the device knows better; before
    // this line sat below the spread, a renamed device reverted to its advertised name as soon as
    // it appeared on the network, and your name for it came back only once it went away.
    name: paired?.alias ?? discovered?.name ?? installation?.deviceName ?? "",
    installationId: installation?.installationId,
    pairedAt: paired?.pairedAt,
    // No local pairing AT ALL means no credential - that much is certain, and saying so is what
    // makes the repair offer pairing rather than promise a reconnection with nothing to reconnect
    // with.
    hasCredential: paired ? paired.hasCredential : false,
    lastSeenAt: Math.max(
      installation?.lastActiveAt ?? 0,
      paired?.lastSeenAt ?? 0,
      discovered?.lastSeenAt ?? 0
    ) || void 0
  };
}
function projectSyncControlCenter(input) {
  const max = normalizedDeviceCap(input.maxDevices, input.registry.maxDevices);
  const pairedById = uniqueById(input.paired);
  const discoveredById = uniqueById(input.discovered);
  const revocationByDevice = new Map(
    (input.membershipRevocations ?? []).filter(({ stage }) => stage !== "completed").map((revocation) => [revocation.device.id, revocation])
  );
  const installations = uniqueInstallations(input.registry.installations);
  const used = Math.min(max, installations.size);
  const full = max > 0 && used >= max;
  const reclaim = meshReclaim(
    [...installations.values()],
    max,
    input.localDevice?.id
  );
  const notice = meshNotice(full, reclaim);
  const mesh = {
    used,
    remaining: Math.max(0, max - used),
    max,
    full,
    ...reclaim ? { reclaim } : {},
    ...notice ? { notice } : {},
    registry: registryProjection(input.registry)
  };
  const connectedIds = new Set(input.connectedIds);
  const repairIds = new Set(input.repairDeviceIds ?? []);
  const roster = [...installations.values()].filter(
    (installation) => installation.syncDeviceId !== input.localDevice?.id && // A device being evicted belongs in ONE list, and it is not this one. Its own row below carries
    // the eviction's state and the actions for finishing or abandoning it; a second row here would
    // show the same device twice and offer to repair a membership that is on its way out.
    !revocationByDevice.has(installation.syncDeviceId)
  ).map((installation) => {
    const deviceId = installation.syncDeviceId;
    const paired2 = pairedById.get(deviceId);
    const discovered = discoveredById.get(deviceId);
    const connected = connectedIds.has(deviceId);
    const state = connected ? "connected" : !paired2 || repairIds.has(deviceId) ? "needs_repair" : discovered ? "available" : "offline";
    return managedDevice(
      input,
      mesh,
      composeManagedDeviceFacts(deviceId, paired2, discovered, installation),
      true,
      state,
      // The host owns the live discovery set and removes a peer when discovery reports it lost.
      // A past connection or authentication issue cannot turn a peer that is present now into an
      // absent one; it only changes the row state and actions.
      connected || Boolean(discovered)
    );
  });
  const unverified = input.registry.freshness === "unavailable" ? [...pairedById.values()].filter(
    (paired2) => paired2.id !== input.localDevice?.id && paired2.hasCredential !== false && !revocationByDevice.has(paired2.id)
  ).map((paired2) => {
    const discovered = discoveredById.get(paired2.id);
    const connected = connectedIds.has(paired2.id);
    const state = connected ? "connected" : repairIds.has(paired2.id) ? "needs_repair" : discovered ? "available" : "offline";
    return {
      ...managedDevice(
        input,
        mesh,
        composeManagedDeviceFacts(paired2.id, paired2, discovered),
        true,
        state,
        connected || Boolean(discovered)
      ),
      rosterUnverified: true
    };
  }) : [];
  roster.push(...unverified);
  const authoritativeDeviceIds = new Set(
    [
      ...[...installations.values()].map(({ syncDeviceId }) => syncDeviceId),
      ...unverified.map(({ id }) => id)
    ].map((id) => id.trim()).filter(Boolean)
  );
  const available = [...discoveredById.values()].filter((device) => !authoritativeDeviceIds.has(device.id)).filter((device) => !revocationByDevice.has(device.id)).map(
    (device) => managedDevice(
      input,
      mesh,
      composeManagedDeviceFacts(device.id, pairedById.get(device.id), device),
      false,
      connectedIds.has(device.id) ? "connected" : "available",
      true
    )
  );
  roster.sort(compareManagedDevices);
  available.sort(compareAvailableDevices);
  const paired = roster.filter(isSyncDeviceReachable);
  const saved = roster.filter((device) => !isSyncDeviceReachable(device));
  const licensedOnly = licensedRemainder(
    installations,
    [...paired, ...saved, ...available],
    input,
    mesh
  );
  const serviceEnabled = input.serviceState === "running";
  const health = input.runtimeHealth ? projectSyncDiscoverabilityHealth(input.runtimeHealth) : void 0;
  const discoverable = effectiveDiscoverable(
    input.discoverable,
    input.licensed ?? true
  );
  return {
    local: {
      // Asking to be hidden WINS over the not_discoverable health fault. When you turned advertising
      // off, "we cannot advertise" is no longer a problem to report - it is the state you asked for,
      // and showing it as an error would send you to fix a network that is working.
      state: !discoverable ? localState(input.serviceState, discoverable) : health?.status === "not_discoverable" ? "error" : localState(input.serviceState, discoverable),
      device: input.localDevice ? { ...input.localDevice } : void 0,
      routes: uniqueRoutes(input.availableRouteIds ?? []),
      error: input.serviceState === "error" ? input.serviceError : void 0,
      discovery: {
        state: input.discoveryState,
        ...input.discoveryState === "failed" && input.discoveryError ? { error: input.discoveryError } : {}
      },
      rename: action(
        Boolean(input.localDevice),
        Boolean(input.localDevice) && !input.localRenamePending,
        input.localRenamePending ? "action_pending" : void 0
      ),
      scan: action(
        true,
        serviceEnabled && input.discoveryState !== "scanning",
        !serviceEnabled ? "service_not_running" : input.discoveryState === "scanning" ? "action_pending" : void 0
      ),
      discoverable,
      setDiscoverable: action(
        true,
        serviceEnabled && !input.discoverabilityPending,
        !serviceEnabled ? "service_not_running" : input.discoverabilityPending ? "action_pending" : void 0
      ),
      ...discoverabilityNotice(serviceEnabled, discoverable) ? {
        discoverabilityNotice: discoverabilityNotice(
          serviceEnabled,
          discoverable
        )
      } : {},
      ...health ? { health } : {}
    },
    mesh,
    available,
    paired,
    saved,
    reachable: [...paired, ...available].sort(compareManagedDevices),
    allDevices: [...paired, ...saved, ...available].sort(compareManagedDevices),
    sections: deviceSections(available, paired, saved, licensedOnly)
  };
}
var licensedRemainder = (installations, shown, input, mesh) => {
  const already = new Set(shown.map(({ id }) => id));
  return [...installations.values()].filter(({ syncDeviceId }) => !already.has(syncDeviceId)).filter(({ syncDeviceId }) => syncDeviceId !== input.localDevice?.id).map(
    (installation) => managedDevice(
      input,
      mesh,
      composeManagedDeviceFacts(
        installation.syncDeviceId,
        void 0,
        void 0,
        installation
      ),
      true,
      installation.syncDeviceId === input.localDevice?.id ? "connected" : "offline",
      installation.syncDeviceId === input.localDevice?.id
    )
  ).sort(compareManagedDevices);
};
var deviceSections = (available, paired, saved, licensed) => [
  {
    id: "available",
    label: "Available",
    description: "On your network now, paired or not",
    emptyMessage: "No devices are on your network right now.",
    devices: [...paired, ...available].sort(compareManagedDevices)
  },
  {
    id: "saved",
    label: "Saved",
    // Every seat the licence holds that is not on the network right now, including this device - so the
    // roster and the control that frees a seat are on the screen, not behind a panel.
    description: "Licensed devices that are not on your network right now",
    emptyMessage: "Every licensed device is on your network.",
    devices: [...saved, ...licensed].sort(compareManagedDevices)
  }
];
function isSyncDeviceReachable(device) {
  return device.onNetwork;
}
function syncRouteDisplay(routeId) {
  if (routeId === "lan") return { id: routeId, kind: "lan", label: "WiFi" };
  if (routeId === "private")
    return { id: routeId, kind: "private", label: "Private network" };
  if (routeId === "proximity")
    return { id: routeId, kind: "nearby", label: "Nearby" };
  return {
    ...routeId ? { id: routeId } : {},
    kind: "unknown",
    label: "Unknown"
  };
}
var managedDevice = (input, mesh, device, saved, state, onNetwork, membershipRevocation, revocationPeerDiscovered = false) => {
  const pendingAction2 = input.pendingActionByDeviceId?.[device.id];
  const pending = pendingAction2 !== void 0;
  const running = input.serviceState === "running";
  const pairReason = actionReason(
    running,
    pending,
    input.pairingCodeReady,
    !saved && mesh.full && !mesh.reclaim
  );
  const ordinaryReason = !running ? "service_not_running" : pending ? "action_pending" : void 0;
  const canReceiveModels = input.capabilityByDeviceId?.[device.id]?.canReceiveModels ?? (device.capabilities?.modelTransfer ?? (saved && state === "connected"));
  const canReconnect = saved && (state === "available" || state === "offline");
  const connected = state === "connected";
  const issue = connected ? void 0 : input.issueByDeviceId?.[device.id];
  const revoking = state === "revocation_pending";
  const canRepairPairing = saved && (state === "needs_repair" || state === "offline");
  const credentialLost = saved && device.hasCredential === false;
  const canRepairRevocation = revoking && membershipRevocation?.stage === "failed" && revocationPeerDiscovered;
  const availableRoutes = uniqueRoutes(device.availableRouteIds ?? []);
  return {
    id: device.id,
    name: device.name,
    platform: device.platform,
    version: device.version,
    host: device.host,
    port: device.port,
    capabilities: device.capabilities,
    installationId: device.installationId,
    saved,
    state,
    onNetwork,
    pairedAt: device.pairedAt,
    lastSeenAt: device.lastSeenAt,
    route: syncRouteDisplay(input.routeByDeviceId?.[device.id]),
    issue,
    pendingAction: pendingAction2,
    membershipRevocation,
    ...canRepairPairing || canRepairRevocation ? {
      membershipRepair: {
        kind: canRepairRevocation || state === "offline" ? "pair_again" : credentialLost ? "pair" : "reconnect",
        title: canRepairRevocation || state === "offline" ? `Pair with ${device.name} again` : credentialLost ? `${device.name} needs pairing again` : `Reconnect to ${device.name}`,
        // Three different situations were all being described as one. Whether this device still
        // HOLDS the credential decides which it is, and it is knowledge we already have: without
        // it there is nothing to reconnect with and the code is genuinely required, while with it
        // the other side simply did not recognise us and another handshake may be all it takes.
        description: canRepairRevocation ? "A new pairing replaces the unfinished eviction and creates a new trusted membership." : state === "offline" ? "Enter the code this device is showing to replace the saved pairing. The old pairing stays until the new one succeeds." : credentialLost ? "This device no longer holds the pairing for it - most likely it was reinstalled. Enter the code it is showing to pair again." : "The other device did not recognise this one. Trying the saved pairing again may be enough; if it is not, its code will be asked for.",
        actionLabel: credentialLost && !canRepairRevocation && state !== "offline" ? "Pair" : "Pair again"
      }
    } : {},
    availableRoutes,
    // `connected` (an authenticated session) is the only reachability fact strong enough to
    // promise the target's credential will actually be cleared during this eviction.
    evictionConfirmation: projectMembershipEvictionConfirmation(
      device.name,
      connected
    ),
    actions: {
      pair: action(
        !saved && !revoking,
        !saved && !revoking && pairReason === void 0,
        !saved && !revoking ? pairReason : void 0
      ),
      // Repair. It carries `hasCredential` so the host can try the saved credential before asking
      // the user for anything.
      pairAgain: action(
        canRepairPairing || canRepairRevocation,
        (canRepairPairing || canRepairRevocation) && pairReason === void 0,
        canRepairPairing || canRepairRevocation ? pairReason : void 0
      ),
      reconnect: action(
        canReconnect,
        canReconnect && ordinaryReason === void 0,
        canReconnect ? ordinaryReason : void 0
      ),
      disconnect: action(
        saved && !revoking && (connected || state === "available"),
        saved && !revoking && (connected || state === "available") && ordinaryReason === void 0,
        saved && !revoking && (connected || state === "available") ? ordinaryReason : void 0
      ),
      // A device owns its advertised name. Remote aliases made one peer appear under different
      // names across the mesh and put a pencil on every remote card. Rename belongs to `local.rename`.
      rename: action(false, false),
      evict: action(
        saved,
        saved && !pending,
        saved && pending ? "action_pending" : void 0
      ),
      retryEviction: action(
        revoking && membershipRevocation?.actions.retry.visible === true,
        revoking && membershipRevocation?.actions.retry.enabled === true && !pending,
        revoking && membershipRevocation?.actions.retry.visible === true && pending ? "action_pending" : void 0
      ),
      dismissEviction: action(
        revoking && membershipRevocation?.actions.dismiss.visible === true,
        revoking && membershipRevocation?.actions.dismiss.enabled === true && !pending,
        revoking && membershipRevocation?.actions.dismiss.visible === true && pending ? "action_pending" : void 0
      ),
      sendModel: action(
        connected,
        connected && ordinaryReason === void 0 && canReceiveModels,
        connected ? ordinaryReason ?? (canReceiveModels ? void 0 : "unsupported") : void 0
      )
    }
  };
};
function projectMembershipEvictionConfirmation(deviceName, reachable) {
  const credentialOutcome = reachable ? `Because ${deviceName} is reachable now, Off Grid AI will also remove its saved licence.` : `${deviceName} is offline, so removing its saved licence stays queued until it next connects.`;
  return {
    title: `Evict ${deviceName}?`,
    description: `This removes ${deviceName} from your licensed devices, frees its seat and ends its Sync trust. ${credentialOutcome} Either device must pair again before Sync can reconnect.`,
    confirmLabel: "Evict device"
  };
}
var meshReclaim = (installations, max, localDeviceId) => {
  if (max <= 0 || installations.length < max) return void 0;
  const candidate = personalMeshEvictionOrder(installations, {
    syncDeviceId: "",
    localDeviceId
  })[0];
  if (!candidate) return void 0;
  return {
    installationId: candidate.installationId,
    deviceName: candidate.deviceName,
    unclaimed: isUnclaimedSeat(candidate)
  };
};
var meshNotice = (full, reclaim) => {
  if (!full) return void 0;
  if (!reclaim) {
    return "All slots are in use. Forget a saved device before pairing another.";
  }
  if (reclaim.unclaimed) {
    return "All slots are in use. Pairing another device will reclaim a seat no device is using.";
  }
  return `All slots are in use. Pairing another device will remove ${reclaim.deviceName}, the one away longest.`;
};
var actionReason = (running, pending, pairingCodeReady, meshFull) => {
  if (!running) return "service_not_running";
  if (pending) return "action_pending";
  if (!pairingCodeReady) return "pairing_code_required";
  if (meshFull) return "mesh_full";
  return void 0;
};
var action = (visible, enabled, disabledReason) => ({
  visible,
  enabled,
  ...visible && !enabled && disabledReason ? { disabledReason } : {}
});
var localState = (state, discoverable) => {
  if (state === "running") return discoverable ? "discoverable" : "hidden";
  if (state === "starting") return "starting";
  if (state === "error") return "error";
  return "off";
};
var discoverabilityNotice = (running, discoverable) => {
  if (!running || discoverable) return void 0;
  return "Hidden from new devices. Devices you have already paired can still connect, and you can still find them.";
};
var uniqueRoutes = (routeIds) => {
  const routes = [...new Set(routeIds)].map(syncRouteDisplay);
  return routes.sort(
    (a, b) => ["lan", "nearby", "unknown"].indexOf(a.kind) - ["lan", "nearby", "unknown"].indexOf(b.kind) || (a.id ?? "").localeCompare(b.id ?? "")
  );
};
var uniqueById = (devices) => {
  const result = /* @__PURE__ */ new Map();
  for (const device of devices) result.set(device.id, device);
  return result;
};
var uniqueInstallations = (installations) => {
  const result = /* @__PURE__ */ new Map();
  for (const installation of installations) {
    if (installation.installationId.trim()) {
      result.set(installation.installationId, installation);
    }
  }
  return result;
};
var registryProjection = (registry) => {
  const count = registry.installations.length;
  if (registry.freshness === "fresh") {
    return {
      freshness: "fresh",
      stale: false,
      label: "Licensed devices current",
      description: `${count} of ${registry.maxDevices ?? PERSONAL_MESH_DEVICE_CAP} licensed devices.`,
      ...registry.checkedAt !== void 0 ? { checkedAt: registry.checkedAt } : {}
    };
  }
  if (registry.freshness === "cached") {
    return {
      freshness: "cached",
      stale: true,
      label: "Showing cached licensed devices",
      description: "The device roster will refresh when an internet connection is available.",
      ...registry.checkedAt !== void 0 ? { checkedAt: registry.checkedAt } : {}
    };
  }
  return {
    freshness: "unavailable",
    stale: true,
    label: "Licensed devices unavailable",
    description: "Connect to the internet to load the authoritative device roster."
  };
};
var compareManagedDevices = (a, b) => {
  const stateRank = {
    connected: 0,
    needs_repair: 1,
    revocation_pending: 2,
    available: 3,
    offline: 4
  };
  return stateRank[a.state] - stateRank[b.state] || (b.lastSeenAt ?? 0) - (a.lastSeenAt ?? 0) || (b.pairedAt ?? 0) - (a.pairedAt ?? 0) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
};
var compareAvailableDevices = (a, b) => (b.lastSeenAt ?? 0) - (a.lastSeenAt ?? 0) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
var normalizedDeviceCap = (override, licensed) => {
  const value = override ?? licensed ?? PERSONAL_MESH_DEVICE_CAP;
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
};

// src/gateway-access.ts
var GATEWAY_ACCESS_CHANNEL = "gateway-access";
var GATEWAY_HEALTH_COMPUTER_ID = "computer_id";
var GATEWAY_ACCESS_REVOKED = "This computer's key for this phone was revoked. Pair again.";
var text4 = (value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
function parseGatewayAccessMessage(data) {
  if (typeof data !== "object" || data === null) return void 0;
  const value = data;
  if (value.version !== 1 || !text4(value.computerId, 200) || !text4(value.name, 200)) return void 0;
  const base = { version: 1, computerId: value.computerId, name: value.name };
  if (text4(value.error, 500)) return { ...base, error: value.error };
  if (!text4(value.key, 200) || !text4(value.endpoint, 500)) return void 0;
  if (!/^https?:\/\/[^\s/]+$/.test(value.endpoint)) return void 0;
  return { ...base, endpoint: value.endpoint, key: value.key };
}
function isGatewayAccessGrant(message2) {
  return "key" in message2;
}
function readGatewayComputerId(health) {
  if (typeof health !== "object" || health === null) return void 0;
  const id = health[GATEWAY_HEALTH_COMPUTER_ID];
  return text4(id, 200) ? id : void 0;
}
function gatewayDeviceKeyName(deviceName) {
  return `Sync \xB7 ${deviceName.trim() || "Paired device"}`.slice(0, 80);
}

// src/peer-refusal.ts
var PEER_REFUSAL_REASONS = [
  "remote_actions_off",
  "device_tools_off",
  "remote_tasks_off",
  "not_paired"
];
function parsePeerRefusalReason(value) {
  return typeof value === "string" && PEER_REFUSAL_REASONS.includes(value) ? value : void 0;
}
function peerRefusalReason(state) {
  if (!state.paired) return "not_paired";
  if (state.remoteActionsOn === false) return "remote_actions_off";
  if (!state.deviceToolsAllowed) return "device_tools_off";
  if (state.remoteTasksAllowed === false) return "remote_tasks_off";
  return void 0;
}
function peerRefusalLine(reason, computerName) {
  const name = computerName.trim() || "the computer";
  switch (reason) {
    case "remote_actions_off":
      return `Turned off on ${name}. Turn on Remote actions in Devices there.`;
    case "device_tools_off":
      return `${name} no longer shares its tools with this device. Turn on Desktop tools in Pro tools.`;
    case "remote_tasks_off":
      return `Tasks from this device are turned off on ${name}.`;
    case "not_paired":
      return `This device is no longer paired with ${name}. Pair again in Sync.`;
  }
}
function parseToolRevokeMessage(data) {
  const fields = typeof data === "object" && data !== null && !Array.isArray(data) ? data : {};
  const url = typeof fields.url === "string" ? fields.url : void 0;
  const reason = parsePeerRefusalReason(fields.reason);
  const deviceName = typeof fields.deviceName === "string" && fields.deviceName.length <= 256 ? fields.deviceName : void 0;
  return {
    ...url ? { url } : {},
    ...reason ? { reason } : {},
    ...deviceName ? { deviceName } : {}
  };
}

// src/index.ts
var VERSION2 = "0.0.1";
var APP_NAME = "Off Grid Sync";
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ACK_EVERY_CHUNKS,
  ACTION_APPROVAL_ENTITY,
  ACTION_APPROVAL_STATUSES,
  AMBIENT_AUTO_DOCUMENT_KINDS,
  AMBIENT_DELIVERY_STATUSES,
  AMBIENT_DOCUMENT_KINDS,
  AMBIENT_DOCUMENT_KIND_DEFINITIONS,
  AMBIENT_SHARE_ANY_DESTINATION,
  AMBIENT_SHARE_MODES,
  AMBIENT_SHARE_OFFLINE_BEHAVIORS,
  APP_NAME,
  AmbientDirectorySource,
  BLOB_AUTH_SCHEME,
  BLOB_CHANNEL_MIN_BYTES,
  BLOB_FRAME_BYTES,
  BLOB_NONCE_BYTES,
  BLOB_TAG_BYTES,
  BLOB_TOKEN_HEADER,
  BLOB_TOKEN_TTL_MS,
  CHAT_PREVIEW_MAX_CHARS,
  CHAT_QUEUE_KIND,
  CHAT_STREAM_CHANNEL,
  CHAT_STREAM_KEEPALIVE_MS,
  CHAT_STREAM_SETTLE_MS,
  CHAT_STREAM_STALE_MS,
  CHUNK_SIZE,
  CLIPBOARD_CHANNEL,
  CLIPBOARD_QUEUE_KIND,
  COMPLETED_TRANSFER_CONFIRMATION_MS,
  CONTROLLED_FILE_SUBJECTS,
  ChatStreamCoordinator,
  ChatStreamOrchestrator,
  ChatStreamSender,
  ClipboardSyncCoordinator,
  CompletedTransferHistory,
  CompositeDiscoveryService,
  ControlledFileSync,
  DEFAULT_ADMISSION_CONFIRM_TIMEOUT_MS,
  DEFAULT_AMBIENT_DOCUMENT_KINDS,
  DEFAULT_CLIPBOARD_ECHO_WINDOW_MS,
  DEFAULT_CLIPBOARD_HISTORY_LIMIT,
  DEFAULT_COMPLETED_TRANSFER_HISTORY_LIMIT,
  DEFAULT_DISCOVERY_RESCAN_SETTLE_MS,
  DEFAULT_LIVE_TRANSFER_ACTIVITY_LIMIT,
  DEFAULT_LOCAL_ADDRESS_POLL_MS,
  DEFAULT_MEMBERSHIP_REVOCATION_TIMEOUT_MS,
  DEFAULT_PAIRING_TIMEOUT_MS,
  DEFAULT_RECEIVE_POLICY,
  DEFAULT_RECONNECT_BACKOFF_MS,
  DEFAULT_SYNC_FILE_VIEW_MODE,
  DiscoveryOrchestrator,
  FILE_TRANSFER_STATUSES,
  FILE_TRANSFER_TERMINAL_STATUSES,
  FRAME_HEADER_LENGTH,
  FRAME_KIND_ENCRYPTED,
  FRAME_KIND_PAIRING_ENTITLEMENT,
  FRAME_KIND_PLAINTEXT,
  FileTransferManager,
  FrameBuffer,
  GATEWAY_ACCESS_CHANNEL,
  GATEWAY_ACCESS_REVOKED,
  GATEWAY_HEALTH_COMPUTER_ID,
  HEADER_LENGTH,
  IncrementalChecksum,
  KNOWLEDGE_DOCUMENT_ENTITY,
  KNOWLEDGE_DOCUMENT_MIME,
  KNOWLEDGE_DOCUMENT_QUEUE_KIND,
  KeyedSerialQueue,
  KnowledgeDocumentSync,
  KnowledgeDocumentTransferReservations,
  MAX_CHAT_STREAM_CONTENT_BYTES,
  MAX_CHAT_STREAM_TOOLS,
  MAX_CHAT_STREAM_TOOL_NAME_BYTES,
  MAX_CHAT_STREAM_TOOL_RESULT_BYTES,
  MAX_CLIPBOARD_FUTURE_SKEW_MS,
  MAX_CLIPBOARD_HISTORY_BYTES,
  MAX_CLIPBOARD_TEXT_BYTES,
  MAX_FRAME_SIZE,
  MAX_KNOWLEDGE_DOCUMENT_BYTES,
  MAX_MESSAGE_SIZE,
  MAX_NOTE_FILE_BYTES,
  MAX_PAIRING_ENTITLEMENT_CREDENTIAL_BYTES,
  MAX_SHARED_FILE_BYTES,
  MAX_STATE_MESSAGE_BYTES,
  MAX_STATE_OPS_PER_MESSAGE,
  MAX_SYNCED_TASK_FRAME_BYTES,
  MAX_SYNCED_TASK_FRAME_DIMENSION,
  MAX_SYNCED_TASK_PROGRESS_ENTRIES,
  MAX_SYNCED_TASK_VISUAL_STEPS,
  MAX_TASK_GUIDANCE_CHARS,
  MAX_TEXT_LENGTH,
  MDNS_BARE_SERVICE_TYPE,
  MDNS_DOMAIN,
  MDNS_SERVICE_NAME,
  MDNS_SERVICE_TYPE,
  MESSAGE_CODE_TYPES,
  MESSAGE_TYPE_CODES,
  MIN_CLIPBOARD_UNIX_TIMESTAMP_MS,
  MODEL_QUEUE_KIND,
  MODEL_TRANSFER_CATEGORIES,
  MODEL_TRANSFER_CATEGORY_LABELS,
  MODEL_TRANSFER_MIME,
  MembershipRevocationCoordinator,
  MessageBuffer,
  ModelPackageReceiveSink,
  ModelPackageReceiveTransaction,
  ModelPackageSendCoordinator,
  ModelTransferJobStore,
  MultiTransportBridge,
  NOTE_FILE_ENTITY,
  NOTE_FILE_MIME,
  NOTE_VAULT_CHANNEL,
  NoteFileSync,
  OFFGRID_SYNC_PORT,
  OpLog,
  PAIRING_CODE_ALPHABET,
  PAIRING_CODE_COPY,
  PAIRING_CODE_LENGTH,
  PAIRING_PRIVACY_COPY,
  PAIRING_PROTOCOL_VERSION,
  PAIRING_QR_FUTURE_CLOCK_SKEW_MS,
  PAIRING_QR_MAX_ENCODED_BYTES,
  PAIRING_QR_MAX_ROUTES,
  PAIRING_QR_VALIDITY_MS,
  PAIRING_QR_VERSION,
  PEER_REFUSAL_REASONS,
  PEER_SHARING_CATEGORY_IDS,
  PEER_SHARING_STATE_CHANNEL,
  PERSONAL_MESH_DEVICE_CAP,
  PERSONAL_MESH_ENTITLEMENT_REVALIDATION_INTERVAL_MS,
  PERSONAL_MESH_GOSSIP_CHANNEL,
  PERSONAL_MESH_GOSSIP_DEDUPE_LIMIT,
  PERSONAL_MESH_GOSSIP_DEDUPE_MS,
  PERSONAL_MESH_GOSSIP_VERSION,
  PORTABLE_MESSAGE_CONTEXT_KEYS,
  PORTABLE_MODEL_ENGINES,
  PROMPT_ENHANCEMENT_REASONING_LABEL,
  PROMPT_ENHANCEMENT_STATUS,
  PROTOCOL_VERSION,
  PairingAttemptError,
  PairingEntitlementCoordinator,
  PeerLinkService,
  PeerSharingStateExchange,
  PersistentPairingCode,
  PersonalMeshCapacityCoordinator,
  PersonalMeshDeviceEvictionCoordinator,
  PersonalMeshEntitlementError,
  PersonalMeshGossipCoordinator,
  PersonalMeshReconciliationCoordinator,
  PersonalMeshRegistrationCoordinator,
  REASONING_DELIMITERS,
  REMOVE_WINS_ENTITIES,
  SHARED_FILE_ENTITY,
  SHARED_FILE_FORWARDING_VERSION,
  SHARED_FILE_KINDS,
  SHARED_FILE_MAX_METADATA_JSON_BYTES,
  SHARED_FILE_METADATA_VERSION,
  SHARED_FILE_MIME,
  SHARED_FILE_PREVIEW_HEIGHT,
  SHARED_FILE_PREVIEW_WIDTH,
  SHARED_FILE_REPAIR_CHANNEL,
  SHARED_FILE_REPAIR_VERSION,
  SHARED_FILE_TEXT_PREVIEW_BYTES,
  STATE_APP_ENVELOPE_RESERVE_BYTES,
  SYNC_ACTIVITY_FILTERS,
  SYNC_ACTIVITY_TYPE_FILTERS,
  SYNC_AMBIENT_SOURCE_DEFINITIONS,
  SYNC_CONFIGURABLE_RECEIVE_CATEGORIES,
  SYNC_FILES_LIBRARY_COPY,
  SYNC_FILE_DIRECTION_FILTERS,
  SYNC_FILE_FILTERS,
  SYNC_FILE_KINDS,
  SYNC_FILE_VIEW_MODES,
  SYNC_RECEIVE_CATEGORIES,
  SYNC_RELEASE_WORKSPACE_CATEGORIES,
  SYNC_SHARING_SETTINGS_COPY,
  SYNC_WRITING_WORKSPACE_CATEGORY,
  SharedFileDelivery,
  SharedFilePeerSelector,
  SharedFileRepairCoordinator,
  SharedFileRepairScheduler,
  SharedFileSync,
  StateSync,
  SyncEngine,
  TASK_CONTROL_ENTITY,
  TASK_CONTROL_KINDS,
  TASK_CONTROL_OUTCOMES,
  TASK_FAILURE_RECOVERY_ACTIONS,
  TASK_FRAME_MIME_TYPES,
  TASK_GUIDANCE_CHANNEL,
  TASK_LAUNCH_ENTITY,
  TASK_ORIGIN_META_KEY,
  TASK_RUN_ENTITY,
  TASK_RUN_KINDS,
  TASK_RUN_PHASES,
  TASK_RUN_STATUSES,
  TASK_TOOL_NAME_BY_KIND,
  TASK_VISUAL_STEP_ENTITY,
  TASK_VISUAL_STEP_RESULT_STATUSES,
  THREAD_ROOT,
  TOOL_CALL_CLOSERS,
  TOOL_CALL_OPENERS,
  TXT_ADDRESS,
  TXT_CAPABILITIES,
  TXT_DEVICE_ID,
  TXT_DEVICE_NAME,
  TXT_PLATFORM,
  TXT_VERSION,
  TransferSinkRegistry,
  UNKNOWN_PAIRED_DEVICE_NAME,
  VAULT_CHANNEL,
  VAULT_SNAPSHOT_KEY_BYTES,
  VAULT_SYNC_BATCH_BYTES,
  VAULT_SYNC_CATEGORY_ID,
  VAULT_SYNC_IDENTITY_FIELDS,
  VAULT_SYNC_ITEM_KINDS,
  VAULT_SYNC_MAX_FUTURE_SKEW_MS,
  VAULT_SYNC_MAX_LIST,
  VAULT_SYNC_MAX_STRING,
  VERSION,
  VIDEO_MODEL_ENGINE,
  VaultSyncCoordinator,
  WIRE_TIMESTAMP_FIELDS,
  WRITING_LEARNED_ENTITY,
  WRITING_PREFERENCE_ENTITY,
  WRITING_STYLE_GUIDE_ENTITY,
  WRITING_STYLE_GUIDE_MIME,
  WRITING_STYLE_GUIDE_VAULT_ID,
  WRITING_SYNCED_PREFERENCES,
  WRITING_SYNCED_REWRITE_MODES,
  XML_TOOL_CALL_FUNCTION_MARKER,
  XML_TOOL_CALL_PARAMETER_MARKER,
  acceptsIncoming,
  acceptsSyncedTaskRunOrigin,
  acceptsSyncedTaskStateOp,
  acceptsSyncedTaskVisualStepOrigin,
  activationFailureFromEntitlementError,
  activityCapabilities,
  admitAmbientDirectoryCandidate,
  admitClipboardHistoryRecord,
  admitInboundOps,
  admitPairingEntitlementCredential,
  admitPersonalMeshRegistryChangedMessage,
  admitPersonalMeshRoutesAnnouncedMessage,
  advanceSyncedActionApproval,
  advertisableAddress,
  allowedAutomationTaskControls,
  ambientDeliveryAllowsCancel,
  ambientDeliveryAllowsDismiss,
  ambientDeliveryAllowsRepair,
  ambientDeliveryAllowsRetry,
  ambientDeliveryCapabilities,
  ambientDeliverySettled,
  ambientDirectoryContentKey,
  ambientDirectorySourceKey,
  appendPlace,
  attachmentKindFor,
  attachmentRendersFromPath,
  automationTaskControlLabel,
  automationTaskKindBadgeLabel,
  automationTaskKindLabel,
  automationTaskStatusLabel,
  blobFrameAad,
  blobFrameCount,
  blobFrameLength,
  blobFrameNonce,
  blobKeyBase64,
  blobResumeOffset,
  blobSealedLength,
  calculateChecksum,
  calculateProgress,
  canonicalSharedFileMetadataJson,
  canonicalVaultSyncItem,
  categoryShowsInActivity,
  chatListPreviewLine,
  chatPreviewPlainText,
  chatQueueHeld,
  chatQueueHoldAfter,
  chatStreamPhaseFor,
  chatStreamPhaseIsStatus,
  chatStreamPhaseLabel,
  chatStreamPreviewExpired,
  chatStreamPreviewHasMessageBody,
  chatStreamPreviewRows,
  chatThread,
  checksumFromSha512Hex,
  chunkFile,
  classifyAmbientDocument,
  clipboardTextByteLength,
  codeAuthenticator,
  compareVaultSyncRecords,
  compareVaultSyncStamps,
  completeChatStreamTool,
  completedTransferKey,
  connectableHost,
  contentAlreadyDelivered,
  controlledFileActivityId,
  controlledFileSyncStatus,
  controlledFileTrace,
  controlledFileTraceLine,
  copyClipboardHistoryRecord,
  countOps,
  createAppMessage,
  createAppliedWinnerCheckpointStore,
  createBlobMaterial,
  createChallengeResponse,
  createClipboardTextMessage,
  createDiscoveredDevice,
  createEncryptedFrame,
  createEncryptedTextMessage,
  createErrorMessage,
  createFileAccept,
  createFileAcceptHttp,
  createFileAck,
  createFileChunk,
  createFileChunkFromBase64,
  createFileComplete,
  createFileCompleteStreaming,
  createFileReject,
  createFileRequest,
  createFileRequestHttp,
  createFileRequestStreaming,
  createFileTransfer,
  createHello,
  createKnowledgeDocumentFollowerSink,
  createKnowledgeDocumentStateFields,
  createKnowledgeDocumentTransferMetadata,
  createMeshAdmissionResolver,
  createNoteFileStateFields,
  createNoteFileTransferMetadata,
  createNoteVaultNotice,
  createPairAck,
  createPairChallenge,
  createPairComplete,
  createPairConfirm,
  createPairReject,
  createPairRequest,
  createPairResponse,
  createPairedDevice,
  createPairingCode,
  createPairingEphemeralIdentity,
  createPairingState,
  createPeerSharingState,
  createPingMessage,
  createPongMessage,
  createRecordProvenance,
  createSharedFileDescriptor,
  createSharedFileStateFields,
  createSharedFileTransferMetadata,
  createSyncFileNotificationTarget,
  createTextMessage,
  createTextTransfer,
  createTxtRecord,
  createVaultSnapshotKey,
  createVaultSyncItemsMessages,
  createVaultSyncManifest,
  createWritingLearnedFields,
  createWritingPreferenceFields,
  createWritingStyleGuideStateFields,
  createWritingStyleGuideSync,
  createWritingStyleGuideTransferMetadata,
  decideAmbientShares,
  decideExplicitShare,
  decideMeshAdmission,
  decideSyncedActionApproval,
  decodeBase64,
  decodeFrameBody,
  decodeUTF8,
  decrypt,
  decryptMessage,
  decryptTextMessage,
  decryptToString,
  deriveBlobKey,
  deriveKey,
  deriveLegacyMembershipId,
  deriveMembershipRevocationSecret,
  deriveMeshAdmissionSecret,
  derivePairingEntitlementChannelKey,
  derivePairingV2KeyMaterial,
  deriveSharedSecret,
  describeAttachment,
  describeGeneratedImage,
  describeGeneratedVideo,
  deserializeMessage,
  devicePlatformFromNode,
  durableControlLog,
  effectiveDiscoverable,
  effectivePeerLimit,
  emptyAmbientSharePolicy,
  encodeBase64,
  encodeEncryptedFrame,
  encodePairingEntitlementFrame,
  encodePairingQrPayload,
  encodePlaintextFrame,
  encodeUTF8,
  encrypt,
  encryptMessage,
  fileActivitySyncId,
  filterStaleDevices,
  flattenTraceDetail,
  forgetDeviceReceiveRule,
  forgetOps,
  formatDuration,
  formatEta,
  formatFileSize,
  formatPairingCode,
  formatPairingCodeInput,
  formatProgressInfo,
  formatTransferSpeed,
  gatewayDeviceKeyName,
  generateChallenge,
  generateDeviceId,
  generateMessageId,
  generatedImageMetadataJson,
  generatedVideoMetadataJson,
  getMessageLength,
  getMimeType,
  getPairedDevice,
  groupModelTransferItems,
  handlePairingMessage,
  hasProAccess,
  incomingFileQueueRow,
  initialPeerLink,
  isAmbientShareOfflineBehavior,
  isAutomationTaskTerminal,
  isBlobNonce,
  isBlobOffset,
  isBlobToken,
  isChatStreamFrame,
  isClipboardAckMessage,
  isClipboardHistoryRecord,
  isClipboardPendingDelivery,
  isClipboardRecordId,
  isClipboardSyncMessage,
  isClipboardTextMessage,
  isClipboardUnixTimestamp,
  isDestructiveFileDecision,
  isDeviceStale,
  isDialableAddress,
  isDialableBlobUrl,
  isDialableRemoteHost,
  isFileTransferInFlight,
  isGatewayAccessGrant,
  isGeneratedVideoFile,
  isModelTransferActive,
  isModelTransferMime,
  isPaired,
  isPairingAttemptActive,
  isPortableSharedFile,
  isPromptEnhancementReasoningLabel,
  isPromptEnhancementStatus,
  isRecordProvenance,
  isRuntimeOnlyMessage,
  isSafeVaultPath,
  isSupportingChatContext,
  isSyncDeviceReachable,
  isSyncedTaskToolName,
  isTerminalActivityStatus,
  isTerminalTransferRecord,
  isUnclaimedSeat,
  isVaultSyncDeviceOnly,
  isVaultSyncId,
  isWritingStyleGuidePath,
  keepWithinLimit,
  knowledgeDocumentActivityId,
  knowledgeDocumentAssociationDrift,
  knowledgeDocumentControlMismatches,
  knowledgeDocumentIdentityMismatches,
  knowledgeDocumentMetadataMatchesControl,
  loadOpWatermarks,
  loadOps,
  loadWinningOps,
  markQueuedSendNow,
  matchesSyncQuery,
  maxPartialTagSuffix,
  mergeAuthenticatedEndpointFacts,
  mergeSyncedMessageContext,
  mergeVaultSyncRecords,
  meshAuthenticator,
  meshNetworkKey,
  migrateOpStore,
  migrateOpsIntoSqlite,
  modelPackageAttemptId,
  modelPackageBytes,
  modelPackageIdentity,
  modelPackageIsComplete,
  modelPackagePhase,
  modelPackageReceiveContext,
  modelTransferBlocker,
  modelTransferCategory,
  modelTransferManifestFileError,
  modelTransferMatchesModel,
  modelTransferPercent,
  modelTransferStatusLine,
  neighbourVersion,
  newVaultSyncId,
  nextUnfinishedFile,
  normalizeAmbientOfflineBehavior,
  normalizePairingFailure,
  normalizeReceivePolicy,
  normalizeWireTimestamps,
  noteConflictCopyPath,
  noteFileActivityId,
  noteFileControlMismatches,
  noteFileMetadataMatchesControl,
  ogamModelTransferBlocker,
  openVaultSnapshot,
  orphanedDeliveries,
  outgoingFileQueueRow,
  pairingAllowed,
  pairingFailureMessage,
  parentForNext,
  parentOfVersion,
  parseAmbientDeliveryStatus,
  parseBlobEndpoint,
  parseChatModelOutput,
  parseChatThinkingContent,
  parseCompletedTransferRecord,
  parseEncryptedFrame,
  parseGatewayAccessMessage,
  parseKnowledgeDocumentControl,
  parseKnowledgeDocumentTransferMetadata,
  parseModelTransferMetadata,
  parseNoteFileControl,
  parseNoteFileTransferMetadata,
  parseNoteFileTransferMetadataFor,
  parseNoteVaultNotice,
  parsePairingCode,
  parsePairingQrPayload,
  parsePeerRefusalReason,
  parsePeerSharingState,
  parsePrivateNetworkHost,
  parseSharedFileControl,
  parseSharedFileTransferMetadata,
  parseSyncFileNotificationTarget,
  parseSyncPort,
  parseSyncedActionApproval,
  parseSyncedMessageContext,
  parseSyncedTaskControl,
  parseSyncedTaskLaunch,
  parseSyncedTaskRun,
  parseSyncedTaskVisualStep,
  parseTaskGuidanceRequest,
  parseTaskGuidanceResult,
  parseTaskOriginMetadata,
  parseToolRevokeMessage,
  parseTxtRecord,
  parseVaultSyncItem,
  parseVaultSyncMessage,
  parseVaultSyncRecord,
  parseWireTimestamp,
  parseWritingLearned,
  parseWritingPreference,
  parseWritingStyleGuideTransferMetadata,
  partialTagSuffix,
  peerLinkAction,
  peerLinkStatus,
  peerRefusalLine,
  peerRefusalReason,
  peerSharingCategoryLabel,
  persistOp,
  personalMeshDeviceCap,
  personalMeshEntitlementErrorMessage,
  personalMeshEvictionOrder,
  personalMeshFallbackDeviceName,
  personalMeshPolicy,
  planDesktopVaultJoin,
  planNoteRevision,
  planNoteVaultFollow,
  platformTransferBlocker,
  preprocessChatMarkdown,
  privateNetworkConnectionFailureMessage,
  projectClipboardHistory,
  projectExplicitFileShare,
  projectMembershipEvictionConfirmation,
  projectMembershipRevocationCopy,
  projectModelTransfers,
  projectPairingAttemptActions,
  projectPairingAttemptCopy,
  projectPairingEntitlementClaim,
  projectPairingQrRoutes,
  projectPersonalMeshActivationFailure,
  projectSharedFilePreview,
  projectSyncActivity,
  projectSyncCategoryHeader,
  projectSyncControlCenter,
  projectSyncDiscoverabilityHealth,
  projectSyncFileNotifications,
  projectSyncFiles,
  projectSyncReceiving,
  projectSyncSharing,
  projectSyncSharingApprovalResult,
  projectSyncSharingApprovals,
  projectSyncedMessageTurn,
  putVaultSyncRecords,
  queueActivityFacts,
  queueActivityFactsWithProgress,
  queueItemCapabilities,
  queueItemShowsInActivity,
  queuedCountByDevice,
  readGatewayComputerId,
  readGeneratedImageMetadata,
  readGeneratedVideoMetadata,
  reassembleChunks,
  receiveCategoriesCoverEveryFileKind,
  receiveCategoryForEntity,
  receiveCategoryForSharedFileKind,
  receiveCategoryForTransfer,
  receivedMeshContentAlreadyKnown,
  receivedMeshFile,
  reconnectDelayMs,
  reducePeerLink,
  removeDevice,
  removePairedDevice,
  requirePairingCode,
  resolveAmbientDocumentKinds,
  resolveAmbientShareRule,
  resolvePairingEntitlement,
  safeChatExternalUrl,
  sameSharedFileContentPlacement,
  sameStateFields,
  scoreVaultSearch,
  sealVaultSnapshot,
  searchVault,
  selectOldestPersonalMeshInstallation,
  serializeMessage,
  serializeSyncedMessageContext,
  setAmbientShareRule,
  setVaultSyncDeviceOnly,
  sharedFileActivityId,
  sharedFileAssociationDrift,
  sharedFileIdentityMismatches,
  sharedFileKindLabel,
  sharedFileKindShowsInActivity,
  sharedFileKindShowsInLibrary,
  sharedFileMetadataControlMismatches,
  sharedFileMetadataMatchesControl,
  sharedFileQueueKind,
  sharedFileStateIsMaterialized,
  shouldUseBlobChannel,
  sightingTxt,
  splitInlineReasoning,
  stableClipboardTextHash,
  startChatStreamTool,
  stateOpsMessageEncodedBytes,
  stateSummaryBucket,
  stripChatControlTokens,
  stripChatReasoningProtocol,
  subnetHosts,
  supportsAppleProximity,
  sweepSubnets,
  syncFileCompletionNotificationId,
  syncRouteDisplay,
  syncSharedFileSendMode,
  syncWorkspaceEntitySendMode,
  syncedMessageContentText,
  syncedTaskVisualStepOwner,
  takeNextQueued,
  taskOriginFromRequestMeta,
  taskRunKindForToolName,
  taskVisualStepId,
  threadBefore,
  threadParents,
  toWireTimestamp,
  updateDeviceList,
  updateLastConnected,
  validatePairingQrPayload,
  validatePairingQrRoute,
  vaultBase32Decode,
  vaultQueryWords,
  vaultSyncIdsToSend,
  vaultSyncItemSearchFields,
  vaultSyncManifestStamps,
  vaultSyncSharedStamps,
  vaultSyncStamp,
  vaultSyncTime,
  vaultSyncWinners,
  vaultTotpCode,
  verifyChallengeResponse,
  verifyChecksum,
  verifyFileIntegrity,
  verifyPairingV2Proof,
  videoModelManifest,
  visiblePairingAttempt,
  watchLocalAddress,
  wireTimestampMs,
  withDeviceOptionalReceiving,
  withDeviceReceiveCategory,
  withOptionalReceivingEnabled,
  withPrivateNetworkEndpoint,
  withReceiveCategory,
  writingLearnedEntityId
});
//# sourceMappingURL=index.js.map