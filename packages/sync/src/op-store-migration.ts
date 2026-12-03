import type { Op } from "./oplog";
import {
  countOps,
  migrateOpStore,
  persistOp,
  type OpStoreDriver,
} from "./op-store-sqlite";

/**
 * Move an op-log out of a single blob and into the ops table, once.
 *
 * Mobile kept the whole log as one AsyncStorage value. That store rewrote every op on every append
 * and had to be parsed in full at launch, which is how a 1,752-op log came to block the JS thread for
 * eleven seconds and get the app killed. This carries those ops across.
 *
 * The rules that matter, because this runs against the durability spine of sync and a mistake here
 * loses history that no peer will resend (version vectors say the device already has it):
 *
 *  - IDEMPOTENT. Ops insert with INSERT OR IGNORE and op ids are immutable, so running twice is a
 *    no-op. A device that dies mid-migration finishes on the next launch.
 *  - NON-DESTRUCTIVE. The blob is not touched. The caller decides when to drop it, and only after a
 *    launch has proven the table works - a migration that deletes its own source cannot be retried.
 *  - ADDITIVE. If the table already holds ops, the blob is merged rather than replacing anything. Two
 *    sources for one log is exactly the situation being ended, so nothing is thrown away on a guess.
 *
 * Pure of platform: it takes the ops the host has already read and a driver. That makes it testable
 * without a device, which for a data migration is the difference between checked and hoped-for.
 */
export interface OpStoreMigrationResult {
  /** Ops found in the legacy blob. */
  found: number;
  /** Ops in the table before this ran. */
  existing: number;
  /** Ops in the table after this ran. */
  total: number;
  /** True when the blob had ops the table did not. */
  migrated: boolean;
}

export function migrateOpsIntoSqlite(
  driver: OpStoreDriver,
  legacyOps: readonly Op[],
): OpStoreMigrationResult {
  migrateOpStore(driver);
  const existing = countOps(driver);
  for (const op of legacyOps) {
    // One at a time and ignoring duplicates: a single malformed row must not abandon the rest, and
    // the whole point is that re-running is safe.
    persistOp(driver, op);
  }
  const total = countOps(driver);
  return {
    found: legacyOps.length,
    existing,
    total,
    migrated: total > existing,
  };
}
