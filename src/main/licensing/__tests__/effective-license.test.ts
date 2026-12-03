import { describe, expect, it } from 'vitest'
import { effectiveProLicenseInfo } from '../effective-license'
import {
  clearPro,
  getProLicenseInfo,
  isProEntitled,
  registerBundledProEntitlement,
  revalidateProEntitlement
} from '../license-service'

const inactive = {
  isPro: false,
  tier: null,
  expiry: null,
  verifiedAt: 0
} as const

describe('effectiveProLicenseInfo', () => {
  it('projects included Pro as a lifetime entitlement when no provider metadata is available', () => {
    expect(effectiveProLicenseInfo(inactive, true)).toEqual({
      isPro: true,
      tier: 'lifetime',
      expiry: null,
      verifiedAt: expect.any(Number)
    })
  })

  it('preserves an unchanged provider result by reference', () => {
    expect(effectiveProLicenseInfo(inactive, false)).toBe(inactive)
  })
})

it('keeps bundled Pro active without a key, even after clear and revalidation', async () => {
  const unregister = registerBundledProEntitlement()
  try {
    clearPro()
    await revalidateProEntitlement('foreground')
    expect(isProEntitled()).toBe(true)
    expect(getProLicenseInfo()).toMatchObject({ isPro: true, tier: 'lifetime', expiry: null })
  } finally {
    unregister()
  }
})
