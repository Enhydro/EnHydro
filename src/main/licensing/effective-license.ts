import type { ProLicenseInfo } from './license-service'

/** Keep every renderer license projection aligned with the main-process gate. */
export function effectiveProLicenseInfo(info: ProLicenseInfo, enabled: boolean): ProLicenseInfo {
  if (info.isPro === enabled) return info
  if (enabled) {
    return {
      ...info,
      isPro: true,
      tier: info.tier ?? 'lifetime',
      expiry: null,
      verifiedAt: info.verifiedAt || Date.now()
    }
  }
  return { ...info, isPro: false }
}
