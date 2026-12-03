// SettingsStore: a tiny observable store for the Off Grid control plane. Pure
// TS - desktop (React) and mobile (RN) subscribe and render thin views. Wire its
// selectors into the engines (isSourceAllowed -> @offgrid/capture; deviceCap ->
// @offgrid/sync) and persist/sync the state as a settings memory entity.

import type {
  DeviceView,
  Entitlement,
  Listener,
  SettingsState,
  SourcePolicy,
  ThemeMode,
} from './types';

/** Resolve a theme preference to a concrete palette, given the OS scheme.
 * Mirrors Off Grid Mobile's useTheme. Dark is the default. */
export function resolveTheme(mode: ThemeMode, systemPrefersDark: boolean): 'light' | 'dark' {
  if (mode === 'system') return systemPrefersDark ? 'dark' : 'light';
  return mode;
}

export function defaultSettings(): SettingsState {
  return {
    themeMode: 'system',
    capture: {
      enabled: true,
      idleThresholdMs: 60_000,
      retentionDays: 30,
      defaultPolicy: 'allow',
      sources: {},
    },
    sync: { enabled: true, syncImages: false },
    devices: [],
    // Sync is Pro-only: an unlicensed install has no mesh at all, not a smaller one. This used to
    // default to 2, mirroring a free-tier cap that the product does not have.
    entitlement: { isPro: false, deviceCap: 0 },
  };
}

export class SettingsStore {
  private state: SettingsState;
  private listeners = new Set<Listener>();

  constructor(initial?: Partial<SettingsState>) {
    this.state = { ...defaultSettings(), ...initial };
  }

  getState(): SettingsState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private set(next: SettingsState): void {
    this.state = next;
    for (const l of this.listeners) l(this.state);
  }

  // ---- theme ----
  setThemeMode(mode: ThemeMode): void {
    this.set({ ...this.state, themeMode: mode });
  }

  // ---- capture ----
  setCaptureEnabled(enabled: boolean): void {
    this.set({ ...this.state, capture: { ...this.state.capture, enabled } });
  }
  setRetentionDays(days: number): void {
    this.set({ ...this.state, capture: { ...this.state.capture, retentionDays: days } });
  }
  setIdleThresholdMs(ms: number): void {
    this.set({ ...this.state, capture: { ...this.state.capture, idleThresholdMs: ms } });
  }
  setDefaultPolicy(policy: SourcePolicy): void {
    this.set({ ...this.state, capture: { ...this.state.capture, defaultPolicy: policy } });
  }
  setSourcePolicy(appId: string, policy: SourcePolicy): void {
    const sources = { ...this.state.capture.sources, [appId]: policy };
    this.set({ ...this.state, capture: { ...this.state.capture, sources } });
  }
  clearSourcePolicy(appId: string): void {
    const sources = { ...this.state.capture.sources };
    delete sources[appId];
    this.set({ ...this.state, capture: { ...this.state.capture, sources } });
  }

  // ---- sync ----
  setSyncEnabled(enabled: boolean): void {
    this.set({ ...this.state, sync: { ...this.state.sync, enabled } });
  }
  setSyncImages(syncImages: boolean): void {
    this.set({ ...this.state, sync: { ...this.state.sync, syncImages } });
  }

  // ---- devices ----
  upsertDevice(device: DeviceView): void {
    const others = this.state.devices.filter((d) => d.id !== device.id);
    this.set({ ...this.state, devices: [...others, device] });
  }
  removeDevice(id: string): void {
    this.set({ ...this.state, devices: this.state.devices.filter((d) => d.id !== id) });
  }

  // ---- entitlement ----
  setEntitlement(entitlement: Entitlement): void {
    this.set({ ...this.state, entitlement });
  }

  // ---- selectors ----
  /** Whether a source should be captured (gates @offgrid/capture). */
  isSourceAllowed(appId: string): boolean {
    if (!this.state.capture.enabled) return false;
    return (this.state.capture.sources[appId] ?? this.state.capture.defaultPolicy) === 'allow';
  }
  pairedCount(): number {
    return this.state.devices.filter((d) => d.paired).length;
  }
  /** Whether another device may be paired under the cap. */
  canPairMore(): boolean {
    return this.pairedCount() < this.state.entitlement.deviceCap;
  }
  /** Show the upgrade prompt: at the cap and not pro. */
  upgradeNeeded(): boolean {
    return !this.canPairMore() && !this.state.entitlement.isPro;
  }
}
