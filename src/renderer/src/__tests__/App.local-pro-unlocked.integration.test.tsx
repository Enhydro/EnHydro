import { describe, expect, it } from 'vitest'
import { effectiveProLicenseInfo } from '../../../main/licensing/effective-license'
import { getForcedProActivation } from '../../../main/bootstrap/pro-activation'

describe('EnHydro local Pro unlocked by default', () => {
  it('promotes unlicensed info to active lifetime Pro when local Pro is enabled', () => {
    const info = effectiveProLicenseInfo(
      {
        isPro: false,
        tier: null,
        expiry: null,
        verifiedAt: 0
      },
      true
    )
    expect(info.isPro).toBe(true)
    expect(info.tier).toBe('lifetime')
    expect(info.expiry).toBeNull()
  })

  it('enables forced local Pro activation when pro/ is bundled unless overridden to 0', () => {
    expect(getForcedProActivation(true, undefined)).toBe(true)
    expect(getForcedProActivation(true, '0')).toBe(false)
    expect(getForcedProActivation(false, undefined)).toBe(false)
  })
})
