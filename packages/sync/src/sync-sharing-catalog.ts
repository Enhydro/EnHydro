import type { SharedFileKind } from "./transfer/shared-file";

/** One catalogue for shared-file policy, projections, persistence migration, and enforcement. */
export const SYNC_AMBIENT_SOURCE_DEFINITIONS = [
  {
    kind: "screenshot",
    label: "Screenshots",
    description: "New screenshots saved after you turn this on",
    supportsDocumentFilter: false,
    activity: "transfer",
    library: "listed",
    send: "configurable",
    receive: "configurable",
  },
  {
    kind: "download",
    label: "Downloads",
    description: "New completed downloads saved after you turn this on",
    supportsDocumentFilter: true,
    activity: "transfer",
    library: "listed",
    send: "configurable",
    receive: "configurable",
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
    receive: "always",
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
    receive: "always",
  },
] as const satisfies readonly {
  kind: Exclude<SharedFileKind, "file">;
  label: string;
  description: string;
  supportsDocumentFilter: boolean;
  activity: "transfer" | "hidden";
  /** Whether the synced-files LIBRARY lists this kind. Distinct from `activity`: generated media is
   *  hidden from the transfer list but browsable in the library, a message attachment is neither. */
  library: "listed" | "hidden";
  send: "always" | "configurable";
  receive: "always" | "configurable";
}[];

const SHARED_FILE_SEND_MODE = new Map<
  SharedFileKind,
  "always" | "configurable"
>(
  SYNC_AMBIENT_SOURCE_DEFINITIONS.map((source) => [
    source.kind,
    source.send,
  ]),
);

export function syncSharedFileSendMode(
  kind: SharedFileKind,
): "always" | "configurable" | undefined {
  return SHARED_FILE_SEND_MODE.get(kind);
}

const SHARED_FILE_LIBRARY_MODE = new Map<SharedFileKind, "listed" | "hidden">(
  SYNC_AMBIENT_SOURCE_DEFINITIONS.map((source) => [
    source.kind,
    source.library,
  ]),
);

/**
 * Whether the synced-files library lists this kind.
 *
 * Read from the catalogue, like every other rule about a kind, so no surface keeps its own list.
 * A kind the catalogue does not declare - the direct "file" send - is listed: the library exists
 * for exactly those.
 */
export function sharedFileKindShowsInLibrary(kind: SharedFileKind): boolean {
  return (SHARED_FILE_LIBRARY_MODE.get(kind) ?? "listed") === "listed";
}
