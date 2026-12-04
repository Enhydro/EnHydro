/**
 * Regression guard for the auto-updater publish target. The repo was renamed from
 * `desktop` to `off-grid-ai-desktop` to `OGAD`, and the product now ships from the
 * EnHydro fork (`Enhydro/Enhydro`). Old names use redirects, which can stop working
 * if one of those names is reused. Pin the real owner and repo name.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const yml = readFileSync(new URL('../../../electron-builder.yml', import.meta.url), 'utf8')

describe('electron-builder publish target', () => {
  it('publishes to the Enhydro owner', () => {
    expect(yml).toMatch(/owner:\s*Enhydro\b/)
    // The upstream org is not this fork's release channel.
    expect(yml).not.toMatch(/^\s*owner:\s*off-grid-ai\s*$/m)
  })

  it('uses the current repo name, not a redirect-only old name', () => {
    expect(yml).toMatch(/repo:\s*Enhydro\b/)
    // Old repo names (`repo: desktop`, `repo: OGAD`) must not come back.
    expect(yml).not.toMatch(/^\s*repo:\s*(desktop|OGAD)\s*$/m)
  })
})
