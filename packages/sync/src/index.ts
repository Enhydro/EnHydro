// @offgrid/sync - platform-agnostic device-to-device sync engine.
// Extracted from EasyShare. Pairing, discovery contracts, encrypted framed
// messaging, and transfer live here; the actual sockets and mDNS are provided
// by the host through TransportBridge / DiscoveryService so this package is
// embeddable in Off Grid Desktop (Node) and Off Grid Mobile (React Native).

// Types
export * from "./types";
// One answer to "what kind is this attachment", for every device that renders one.
export * from "./attachment-kind";

// Crypto utilities
export * from "./crypto";

// Discovery protocol + DiscoveryService interface
export * from "./discovery";
export * from "./composite-discovery";

// Pairing protocol / state machine
export * from "./pairing";
export * from "./pairing-code";
export * from "./pairing-qr";
// Pairing by code on networks that drop mDNS: find listeners on this device's own subnet.
export * from "./subnet-sweep";
export * from "./peer-link";
export * from "./peer-link-service";
export * from "./wire-timestamp";
export * from "./membership-revocation";
export * from "./personal-mesh-entitlement";
export * from "./personal-mesh-activation";
export * from "./personal-mesh-gossip";
export * from "./mesh-admission";

// Transfer protocol
export * from "./transfer";

// Message protocol (serialization, framing, encryption)
export * from "./protocol";

// Wire codec (length-prefixed plaintext/encrypted frames)
export * from "./wire";

// Transport abstraction (sockets injected by the host)
export * from "./transport";
export * from "./multi-transport";

// High-level engine that ties pairing + messaging over a transport
export * from "./engine";

// Device cap (open-core policy over a host-supplied entitlement limit)
export * from "./cap";

// Discovery orchestrator (auto-reconnect known devices on discovery)
export * from "./orchestrator";

// Op-log replication: chats / projects / memory converge across devices
// (Lamport + last-writer-wins). Pure; reused by desktop and mobile.
export * from "./oplog";
export * from "./op-store-sqlite";
export * from "./op-store-migration";
export * from "./state-sync";
export * from "./record-provenance";

// Knowledge-document control/file ordering over StateSync + FileTransferManager.
export * from "./knowledge-document-sync";
export * from "./note-file-sync";
export * from "./writing-sync";
// The Vault across paired devices: its own encrypted channel, last writer wins, sealed at rest.
export * from "./vault-sync";
export * from "./vault-totp";
export * from "./vault-search";
// What each paired device lets through (switches, vault open), told to the other side.
export * from "./peer-sharing-state";
export { KeyedSerialQueue } from "./keyed-serial-queue";
export * from "./knowledge-document-transfer-reservations";
export * from "./controlled-file-sync";
export * from "./controlled-file-trace";
export * from "./received-mesh-file";
export * from "./shared-file-sync";
export * from "./shared-file-forwarding";
export * from "./shared-file-repair";
// One rule for describing a generated image, and one set of names for what made it. Both platforms
// had their own copy; the copies had already drifted on the name of the model.
export * from "./generated-image";
export * from "./generated-video";

// User-controlled Off / Ask / Auto policy for ambient shared files.
export * from "./ambient-share-policy";
export * from "./ambient-delivery-status";
// Receive-side rules: the sharing catalogue read the other way, global and per-device.
export * from "./receive-policy";
export * from "./queue-activity";

// Live chat streaming: ephemeral frames alongside the durable op-log. The orchestrator owns the
// lifecycle for every platform; hosts supply transport, preferences and drawing only.
export * from "./chat-stream";
export * from "./chat-stream-orchestrator";
export * from "./ambient-directory-source";
export * from "./model-transfer-jobs";
export * from "./model-transfer-picker";
// One definition of what a model PACKAGE's state is, so two senders cannot disagree about "done".
export * from "./model-package-state";
// Model packages are one transaction: shared sync owns identity, ordering, commit and rollback;
// hosts implement only transport, filesystem validation/promotion, and registry primitives.
export * from "./model-package-transfer";

// Universal clipboard app-channel contract shared by desktop and mobile.
export * from "./clipboard";
export * from "./clipboard-history";
export * from "./clipboard-sync-coordinator";

// Portable reasoning and completed tool artifacts carried by synced chat messages.
export * from "./message-context";
export * from "./chat-content";
export * from "./chat-thread";
export * from "./chat-queue";
export * from "./action-approval";
export * from "./task-run";
export * from "./task-guidance";

// Completed transfer identity, retention, and current-versus-history projection.
export * from "./completed-transfer-history";
export * from "./file-notifications";

// Pure shared view-model projection for the cross-platform Sync control center.
export * from "./control-center";
export * from "./control-center-data";
export * from "./sync-sharing-catalog";
export * from "./discoverability-health";
export * from "./network-endpoint";

// A paired computer lends its model gateway to a phone: the key message and the /health identity.
export * from "./gateway-access";
export * from "./peer-refusal";

export const VERSION = "0.0.1";
export const APP_NAME = "Off Grid Sync";
