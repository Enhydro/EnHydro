import type { TransferFileSink } from "./transfer";

interface ReservationEntry {
  fingerprint: string;
  completion: Promise<boolean>;
  finish(success: boolean): void;
}

export type KnowledgeDocumentTransferClaim =
  | {
      role: "owner";
      finish(success: boolean): void;
    }
  | {
      role: "follower";
      completion: Promise<boolean>;
    };

/**
 * One write owner for a knowledge document, with idempotent followers for the same bytes.
 *
 * A full mesh can reconnect at once. Two peers can then offer the same replicated document to a
 * third peer. That is not a conflict. The first offer owns the staging path; matching offers wait
 * for its result and send no bytes. A different checksum under the same sync id remains a conflict.
 */
export class KnowledgeDocumentTransferReservations {
  private readonly entries = new Map<string, ReservationEntry>();

  claim(input: {
    syncId: string;
    fileSize: number;
    checksum: string;
  }): KnowledgeDocumentTransferClaim {
    const fingerprint = `${input.fileSize}:${input.checksum}`;
    const existing = this.entries.get(input.syncId);
    if (existing) {
      if (existing.fingerprint !== fingerprint) {
        throw new Error(
          "a transfer owns different bytes for this knowledge document",
        );
      }
      return { role: "follower", completion: existing.completion };
    }

    let resolveCompletion!: (success: boolean) => void;
    const completion = new Promise<boolean>((resolve) => {
      resolveCompletion = resolve;
    });
    let finished = false;
    const entry: ReservationEntry = {
      fingerprint,
      completion,
      finish: (success) => {
        if (finished) return;
        finished = true;
        if (this.entries.get(input.syncId) === entry) {
          this.entries.delete(input.syncId);
        }
        resolveCompletion(success);
      },
    };
    this.entries.set(input.syncId, entry);
    return { role: "owner", finish: entry.finish };
  }

  clear(): void {
    for (const entry of this.entries.values()) entry.finish(false);
    this.entries.clear();
  }
}

/**
 * A matching offer joins the active owner without opening the shared staging path.
 *
 * Returning the full size tells the sender that the bytes are already being supplied. Finalization
 * still waits for the owner, so a failed owner cannot make a follower report false success.
 */
export function createKnowledgeDocumentFollowerSink(
  fileSize: number,
  completion: Promise<boolean>,
): TransferFileSink {
  return {
    prepare: async () => fileSize,
    write: async () => {
      throw new Error("a knowledge document follower does not accept bytes");
    },
    finalize: async () => completion,
    abort: async () => undefined,
  };
}
