// A chat as a thread of versions, shared by every surface (Desktop, mobile, the paired browser).
//
// Every saved message follows one other message: its `parent` (a uuid), or nothing for the first.
// Messages that follow the same message are VERSIONS of each other: retrying an answer, resending
// a question or editing it adds a version beside the old one, and nothing is deleted. Each version
// keeps the turns that came after it, so going back to a version brings its whole thread back.
//
// Which version is shown is the one chosen last: the greatest `selectedAt`. Choosing a version
// writes only that message, so two devices that choose differently settle by the same last-write
// rule that syncs every other message field, with no shared selection record to conflict over.
//
// A chat without versions stores no parents at all: each message follows the one stored before it,
// so turns from several devices interleave by time, and chats saved before versions need no
// rewrite. Only once a chat has a version do its messages store the message they follow
// (appendPlace).

/** The `parent` of a message that starts the chat: a version of the first message is one too. */
export const THREAD_ROOT = "^";

export interface ThreadMessage {
  readonly uuid: string;
  /** The message this one follows, THREAD_ROOT for the first, or absent in older chats.
   *  An unknown uuid falls back to storage order. */
  readonly parent?: string | null;
  /** When this version was last chosen (epoch ms). */
  readonly selectedAt?: number;
}

/** Where a shown message sits among its versions. `index` is 0-based. */
export interface ThreadVersions {
  readonly index: number;
  readonly count: number;
  /** All versions, oldest first, by uuid. */
  readonly uuids: readonly string[];
}

export interface ChatThread<T extends ThreadMessage> {
  /** The messages to show and to send as history, in order. */
  readonly messages: T[];
  /** Version groups of the shown messages that have more than one version, by shown uuid. */
  readonly versions: ReadonlyMap<string, ThreadVersions>;
}

/**
 * The message each message follows, by uuid. `rows` are in storage order (oldest first).
 * A message without a known parent follows the end of the thread shown when it was stored: the
 * message before it in an older chat, and never a version a later retry replaced (a message from a
 * build that does not know versions yet).
 */
export function threadParents<T extends ThreadMessage>(
  rows: readonly T[],
): Map<string, string | null> {
  const known = new Set(rows.map((row) => row.uuid));
  const parents = new Map<string, string | null>();
  let versioned = false;
  rows.forEach((row, index) => {
    const explicit =
      row.parent === THREAD_ROOT
        ? null
        : row.parent && row.parent !== row.uuid && known.has(row.parent)
          ? row.parent
          : undefined;
    if (explicit !== undefined) {
      versioned = true;
      parents.set(row.uuid, explicit);
      return;
    }
    if (index === 0) parents.set(row.uuid, null);
    else if (!versioned) parents.set(row.uuid, rows[index - 1]!.uuid);
    else parents.set(row.uuid, shownTail(rows.slice(0, index), parents));
  });
  return parents;
}

/** The last shown message of `rows`, whose parents are already resolved. */
function shownTail<T extends ThreadMessage>(
  rows: readonly T[],
  parents: ReadonlyMap<string, string | null>,
): string | null {
  return walk(rows, parents).messages.at(-1)?.uuid ?? null;
}

/** The shown thread: from the first message, always the latest-chosen version, to the end. */
export function chatThread<T extends ThreadMessage>(
  rows: readonly T[],
): ChatThread<T> {
  return walk(rows, threadParents(rows));
}

function walk<T extends ThreadMessage>(
  rows: readonly T[],
  parents: ReadonlyMap<string, string | null>,
): ChatThread<T> {
  const order = new Map(rows.map((row, index) => [row.uuid, index]));
  const children = new Map<string | null, T[]>();
  for (const row of rows) {
    const parent = parents.get(row.uuid) ?? null;
    const list = children.get(parent);
    if (list) list.push(row);
    else children.set(parent, [row]);
  }
  const shown = (siblings: readonly T[]): T =>
    siblings.reduce((best, row) => {
      const a = best.selectedAt ?? -1;
      const b = row.selectedAt ?? -1;
      // Unchosen versions (older chats) show the newest; a later choice always wins.
      return b > a || (b === a && order.get(row.uuid)! > order.get(best.uuid)!)
        ? row
        : best;
    });
  const messages: T[] = [];
  const versions = new Map<string, ThreadVersions>();
  const seen = new Set<string>();
  let at: string | null = null;
  for (;;) {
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
        uuids: siblings.map((row) => row.uuid),
      });
    }
    at = next.uuid;
  }
  return { messages, versions };
}

/** The parent to store on a message added at the end of the shown thread. */
export function parentForNext<T extends ThreadMessage>(rows: readonly T[]): string {
  return chatThread(rows).messages.at(-1)?.uuid ?? THREAD_ROOT;
}

/**
 * What a message appended at the end stores. A chat without versions stays a plain list in
 * storage order, so nothing is stored and a turn another device made earlier, synced late, still
 * takes its place by time. Once the chat has versions, a new message names the message it follows,
 * so it stays on the version it was written under whichever version is shown later.
 */
export function appendPlace<T extends ThreadMessage>(
  rows: readonly T[],
): { parent?: string } {
  return rows.some((row) => typeof row.parent === "string" && row.parent.length > 0)
    ? { parent: parentForNext(rows) }
    : {};
}

/** The parent to store on a new version of `uuid`: the message `uuid` follows. */
export function parentOfVersion<T extends ThreadMessage>(
  rows: readonly T[],
  uuid: string,
): string | undefined {
  const parents = threadParents(rows);
  return parents.has(uuid) ? (parents.get(uuid) ?? THREAD_ROOT) : undefined;
}

/**
 * The version `direction` steps from the shown version `uuid` (-1 older, +1 newer), or undefined
 * when there is none that way.
 */
export function neighbourVersion<T extends ThreadMessage>(
  rows: readonly T[],
  uuid: string,
  direction: number,
): string | undefined {
  const group = chatThread(rows).versions.get(uuid);
  if (!group) return undefined;
  return group.uuids[group.index + Math.sign(direction)];
}

/** The shown messages up to, not including, `uuid`: what the model saw before that turn. */
export function threadBefore<T extends ThreadMessage>(
  rows: readonly T[],
  uuid: string,
): T[] {
  const parents = threadParents(rows);
  const byUuid = new Map(rows.map((row) => [row.uuid, row]));
  const path: T[] = [];
  const seen = new Set<string>();
  for (let at = parents.get(uuid) ?? null; at && !seen.has(at); at = parents.get(at) ?? null) {
    seen.add(at);
    const row = byUuid.get(at);
    if (row) path.unshift(row);
  }
  return path;
}
