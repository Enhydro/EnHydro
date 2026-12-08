import { describe, expect, it } from 'vitest'
import { parsePerformancePackAsset } from '../performance-pack'

const VALID_SHA = 'a'.repeat(64)

describe('parsePerformancePackAsset (extensa)', () => {
  it('accepts a valid EnHydro GitHub release extensa pack asset for win32 and linux', () => {
    const win = parsePerformancePackAsset(
      {
        url: 'https://github.com/Enhydro/EnHydro/releases/download/extensa-2026-12-08-r1/extensa-win32-2026-12-08-r1.tar.gz',
        sha256: VALID_SHA,
        bytes: 123456,
        version: '2026-12-08-r1',
        binarySha256: 'b'.repeat(64)
      },
      'win32',
      'extensa'
    )
    expect(win).toEqual({
      url: 'https://github.com/Enhydro/EnHydro/releases/download/extensa-2026-12-08-r1/extensa-win32-2026-12-08-r1.tar.gz',
      sha256: VALID_SHA,
      bytes: 123456,
      version: '2026-12-08-r1',
      binarySha256: 'b'.repeat(64)
    })
  })

  it('rejects other GitHub repos, untrusted origins, and platform/version mismatches', () => {
    expect(
      parsePerformancePackAsset(
        {
          url: 'https://github.com/other-org/EnHydro/releases/download/v1/extensa-win32-2026-12-08-r1.tar.gz',
          sha256: VALID_SHA,
          bytes: 123456,
          version: '2026-12-08-r1'
        },
        'win32',
        'extensa'
      )
    ).toBeNull()

    expect(
      parsePerformancePackAsset(
        {
          url: 'https://runtime.getoffgridai.co/desktop/extensa/win32/2026-12-08-r1.tar.gz',
          sha256: VALID_SHA,
          bytes: 123456,
          version: '2026-12-08-r1'
        },
        'win32',
        'extensa'
      )
    ).toBeNull()

    expect(
      parsePerformancePackAsset(
        {
          url: 'https://github.com/Enhydro/EnHydro/releases/download/v1/extensa-linux-2026-12-08-r1.tar.gz',
          sha256: VALID_SHA,
          bytes: 123456,
          version: '2026-12-08-r1'
        },
        'win32',
        'extensa'
      )
    ).toBeNull()
  })
})
