/**
 * Public GitHub telemetry target. EnHydro replaces the legacy PostHog endpoint with a local
 * scrubbed telemetry ledger that users can inspect and submit publicly to GitHub Issues
 * (`Enhydro/EnHydro`, label `telemetry`). No private keys or third-party servers are used.
 */
export const GITHUB_TELEMETRY_REPO = 'Enhydro/EnHydro'
export const GITHUB_TELEMETRY_HOST = 'https://github.com/Enhydro/EnHydro'
export const POSTHOG_API_KEY = GITHUB_TELEMETRY_REPO
export const POSTHOG_HOST = GITHUB_TELEMETRY_HOST
