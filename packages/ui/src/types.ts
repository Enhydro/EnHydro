// Settings/control-plane state, shared across desktop and mobile.

export type SourcePolicy = 'allow' | 'deny';

/** Theme preference, mirrors Off Grid Mobile. 'system' follows the OS. */
export type ThemeMode = 'system' | 'light' | 'dark';

export interface CaptureSettings {
  /** Global capture on/off. false = paused (nothing is captured). */
  enabled: boolean;
  /** Pause capture when idle longer than this (ms). */
  idleThresholdMs: number;
  /** How long captured memory is kept (days). */
  retentionDays: number;
  /** Policy for apps not explicitly listed in `sources`. */
  defaultPolicy: SourcePolicy;
  /** Per-app overrides: appId -> allow/deny. */
  sources: Record<string, SourcePolicy>;
}

export interface SyncSettings {
  /** Whether device-to-device sync is on. */
  enabled: boolean;
  /** Sync frame images too (heavy). Default false = text/metadata only, images on demand. */
  syncImages: boolean;
}

export interface DeviceView {
  id: string;
  name: string;
  platform: string;
  /** Paired (counts against the cap). */
  paired: boolean;
  /** Currently reachable. */
  online: boolean;
  lastSeen?: number;
}

export interface Entitlement {
  isPro: boolean;
  /** Max paired devices. Free tier is 2; pro lifts it. */
  deviceCap: number;
}

export interface SettingsState {
  /** Theme preference (dark default, like Off Grid Mobile). */
  themeMode: ThemeMode;
  capture: CaptureSettings;
  sync: SyncSettings;
  devices: DeviceView[];
  entitlement: Entitlement;
}

export type Listener = (state: SettingsState) => void;
