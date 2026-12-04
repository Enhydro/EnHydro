import fs from 'node:fs'
import path from 'node:path'

/**
 * Close the app database opened under `databaseDir`. A journey that resets the module registry
 * holds one connection per registry, so it calls this before each reset.
 */
export async function closeProfileDatabase(databaseDir: string): Promise<void> {
  if (!fs.existsSync(path.join(databaseDir, 'memories.db'))) return
  const { getDB } = await import('../../database')
  getDB().close()
}

/**
 * Delete a test profile. Windows refuses to delete an open database or the folder of a process
 * that is still exiting, so the app's connection closes first and a short-lived lock is retried.
 */
export async function removeProfile(profile: string, databaseDir = profile): Promise<void> {
  await closeProfileDatabase(databaseDir)
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 })
}
