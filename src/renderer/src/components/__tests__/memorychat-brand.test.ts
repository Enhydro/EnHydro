/**
 * Brand-name guard for the chat surface. The product brand mark is "EnHydro"
 * (matching the sidebar), never an upstream name ("Off Grid AI", "OFF GRID", "Off Grid").
 * MemoryChat/index.tsx is a coverage-excluded .tsx, so guard the contract by reading
 * the source (§D). Fails-before (upstream brand header) / passes-after.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'

const src = readFileSync(join(__dirname, '../MemoryChat/index.tsx'), 'utf8')

describe('MemoryChat brand mark — "EnHydro"', () => {
  it('renders the chat header as "EnHydro", not an upstream brand', () => {
    // Chat's header is the brand; God's chat shows the companion's name instead.
    expect(src).toMatch(/(>|')EnHydro('\}\s*|)<\/h2>/)
    expect(src).not.toMatch(/(>|')(Off Grid AI|OFF GRID|Off Grid)('\}\s*|)<\/h2>/)
  })

  it('labels the generating turn with the brand, not a bare upstream name', () => {
    // The small caps label above a streaming answer must never be the bare "Off Grid".
    expect(src).not.toMatch(/tracking-wider text-neutral-600">\s*Off Grid( AI)?\s*<\/div>/)
    expect(src).not.toMatch(/tracking-wider[^>]*>\s*(OFF GRID|Off Grid AI)\s*<\/div>/)
  })
})
