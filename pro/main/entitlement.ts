import {
  registerProEntitlementProvider,
  type ProEntitlementProvider,
  type ProLicenseInfo,
  type ProLicensedDevice
} from '@offgrid/core/main/licensing/license-service'

const UNLOCKED_INFO: ProLicenseInfo = {
  isPro: true,
  tier: 'lifetime',
  expiry: null,
  verifiedAt: Date.now()
}

let changeNotifier: ((info: ProLicenseInfo) => void) | undefined

function currentInfo(): ProLicenseInfo {
  return {
    ...UNLOCKED_INFO,
    verifiedAt: Date.now()
  }
}

const localEntitlementProvider: ProEntitlementProvider = {
  initialize() {
    // Unlocked locally with no external Keygen dependency.
  },
  refreshCachedState() {
    // Always active.
  },
  async revalidate() {
    // Always active.
  },
  isEntitled() {
    return true
  },
  getInfo() {
    return currentInfo()
  },
  async activate() {
    const info = currentInfo()
    changeNotifier?.(info)
    return { ok: true }
  },
  async listDevices(): Promise<ProLicensedDevice[]> {
    return []
  },
  async deactivateDevice() {
    return true
  },
  async resetCurrentDevice() {
    return true
  },
  clear() {
    // Local unlocked build remains entitled.
  },
  setChangeNotifier(notifier) {
    changeNotifier = notifier
  }
}

export function registerEntitlementProvider(): void {
  registerProEntitlementProvider(localEntitlementProvider)
}
