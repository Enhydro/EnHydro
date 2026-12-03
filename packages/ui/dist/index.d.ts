type SourcePolicy = 'allow' | 'deny';
/** Theme preference, mirrors Off Grid Mobile. 'system' follows the OS. */
type ThemeMode = 'system' | 'light' | 'dark';
interface CaptureSettings {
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
interface SyncSettings {
    /** Whether device-to-device sync is on. */
    enabled: boolean;
    /** Sync frame images too (heavy). Default false = text/metadata only, images on demand. */
    syncImages: boolean;
}
interface DeviceView {
    id: string;
    name: string;
    platform: string;
    /** Paired (counts against the cap). */
    paired: boolean;
    /** Currently reachable. */
    online: boolean;
    lastSeen?: number;
}
interface Entitlement {
    isPro: boolean;
    /** Max paired devices. Free tier is 2; pro lifts it. */
    deviceCap: number;
}
interface SettingsState {
    /** Theme preference (dark default, like Off Grid Mobile). */
    themeMode: ThemeMode;
    capture: CaptureSettings;
    sync: SyncSettings;
    devices: DeviceView[];
    entitlement: Entitlement;
}
type Listener = (state: SettingsState) => void;

/**
 * Byte-progress fields already emitted by Off Grid download and transfer boundaries.
 *
 * The aliases are intentional: Desktop model downloads, Mobile background downloads, and Sync
 * transfers predate one another. This headless presentation boundary accepts each established name
 * and projects one canonical view, so hosts do not maintain separate mapping or percentage rules.
 */
interface ProgressLike {
    currentBytes?: unknown;
    transferredBytes?: unknown;
    bytesTransferred?: unknown;
    downloadedBytes?: unknown;
    bytesDownloaded?: unknown;
    totalBytes?: unknown;
    bytesTotal?: unknown;
    bytesPerSecond?: unknown;
    speedBytesPerSec?: unknown;
    /** A percentage in the range 0..100. */
    percentage?: unknown;
    /** Desktop's percentage field, also in the range 0..100. */
    percent?: unknown;
    /** A download fraction in the range 0..1. */
    progress?: unknown;
    status?: unknown;
}
type ProgressTerminalState = 'completed' | 'failed' | 'cancelled';
interface ProgressPresentation {
    /** Bytes moved so far. Always finite, non-negative, and no greater than a known total. */
    currentBytes: number;
    /** Absent when the source reports no positive, finite total. */
    totalBytes?: number;
    /** Absent when no finite, non-negative rate is available. */
    bytesPerSecond?: number;
    /** Absent for indeterminate progress. When present, always finite and within 0..100. */
    percentage?: number;
    /** True only when a finite percentage can be shown. */
    determinate: boolean;
    /** Canonical terminal state. Mobile's `error` state projects to `failed`. */
    terminalState?: ProgressTerminalState;
    terminal: boolean;
}
/** One caller-owned observation used to measure transfer rate. */
interface ProgressRateSample {
    currentBytes: number;
    sampledAtMs: number;
}
interface ProgressRateMeasurement {
    /** The valid next sample to retain. Absent when the new observation itself is invalid. */
    sample?: ProgressRateSample;
    /** Average rate between the two samples. When present, always finite and non-negative. */
    bytesPerSecond?: number;
    /** Discard prior history before the next measurement. */
    reset: boolean;
}
/**
 * Measure byte rate from two explicit observations, with no timer or module state.
 *
 * The new sample becomes the next baseline. A byte counter reset, clock regression, or repeated
 * timestamp starts a new baseline instead of producing a negative or infinite rate.
 */
declare function sampleProgressRate(previous: ProgressRateSample | undefined, next: ProgressRateSample): ProgressRateMeasurement;
/**
 * Project any current Off Grid byte-progress event into one finite, display-safe contract.
 *
 * Known byte totals own the percentage. A supplied fraction/percentage is used only when byte
 * progress is unavailable or the total is unknown. Completion is authoritative: missed final
 * progress ticks still project the full known total and 100 percent.
 */
declare function projectProgress(input: ProgressLike): ProgressPresentation;

/** Resolve a theme preference to a concrete palette, given the OS scheme.
 * Mirrors Off Grid Mobile's useTheme. Dark is the default. */
declare function resolveTheme(mode: ThemeMode, systemPrefersDark: boolean): 'light' | 'dark';
declare function defaultSettings(): SettingsState;
declare class SettingsStore {
    private state;
    private listeners;
    constructor(initial?: Partial<SettingsState>);
    getState(): SettingsState;
    subscribe(listener: Listener): () => void;
    private set;
    setThemeMode(mode: ThemeMode): void;
    setCaptureEnabled(enabled: boolean): void;
    setRetentionDays(days: number): void;
    setIdleThresholdMs(ms: number): void;
    setDefaultPolicy(policy: SourcePolicy): void;
    setSourcePolicy(appId: string, policy: SourcePolicy): void;
    clearSourcePolicy(appId: string): void;
    setSyncEnabled(enabled: boolean): void;
    setSyncImages(syncImages: boolean): void;
    upsertDevice(device: DeviceView): void;
    removeDevice(id: string): void;
    setEntitlement(entitlement: Entitlement): void;
    /** Whether a source should be captured (gates @offgrid/capture). */
    isSourceAllowed(appId: string): boolean;
    pairedCount(): number;
    /** Whether another device may be paired under the cap. */
    canPairMore(): boolean;
    /** Show the upgrade prompt: at the cap and not pro. */
    upgradeNeeded(): boolean;
}

/**
 * How a chat list groups conversations by when they were last active: Today, Yesterday, This week,
 * Older (desktop's chat list and mobile's Chats tab). Days are local calendar days, so a chat from
 * 11pm is "Yesterday" just after midnight. Groups keep the order the items were given; empty groups
 * are left out.
 */
type RecencyLabel = 'Today' | 'Yesterday' | 'This week' | 'Older';
interface RecencyGroup<T> {
    label: RecencyLabel;
    items: T[];
}
declare function groupByRecency<T>(items: readonly T[], activeAt: (item: T) => number, now?: number): RecencyGroup<T>[];

export { type CaptureSettings, type DeviceView, type Entitlement, type Listener, type ProgressLike, type ProgressPresentation, type ProgressRateMeasurement, type ProgressRateSample, type ProgressTerminalState, type RecencyGroup, type RecencyLabel, type SettingsState, SettingsStore, type SourcePolicy, type SyncSettings, type ThemeMode, defaultSettings, groupByRecency, projectProgress, resolveTheme, sampleProgressRate };
