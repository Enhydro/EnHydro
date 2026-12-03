/** The ways back. Each app maps an action to its own screen, sheet or link. */
type LicenceAction = 'renew' | 'pair-again' | 'enter-key' | 'get-pro' | 'open-desktop' | 'retry' | 'support';
declare const LICENCE_ACTION_LABEL: Record<LicenceAction, string>;
type LicenceLineKind = 'expired' | 'removed' | 'seat-lost' | 'needs-pro';
interface LicenceLine {
    kind: LicenceLineKind;
    text: string;
    /** In order: the first is the main way back. */
    actions: LicenceAction[];
}
interface LicenceFacts {
    /** Pro works here now: nothing to say. */
    hasAccess: boolean;
    /** When the saved license ended or ends: ISO text or milliseconds. */
    expiry?: string | number | null;
    /** A saved license passed its end, when only that is known. */
    expired?: boolean;
    /** Another device removed this one: its name, or '' when the name is not known. */
    removedBy?: string | null;
    /** A license was on this device before (a saved key, a verified status) and no longer covers it. */
    hadLicence?: boolean;
    /**
     * What is asking. `device`: this app holds the license. `browser`: the extension, which gets Pro
     * from the desktop it is paired with.
     */
    subject?: 'device' | 'browser';
    /** The extension: paired, and the desktop has no Pro. */
    needsPro?: boolean;
    now?: number;
    /** How the app writes a date. Default: 3 Nov 2026. */
    formatDate?: (ms: number) => string;
}
/** The line to show, or null when Pro is on or was never here (the buy page says enough). */
declare function licenceLine(facts: LicenceFacts): LicenceLine | null;
/**
 * The way forward after a license key was refused, by the activation failure's code
 * (@offgrid/sync's PersonalMeshActivationFailureCode). A fault you can retry offers Try again.
 */
declare function activationFailureActions(code: string, retryable: boolean): LicenceAction[];
/** The text these lines show, for the apps' translation collect pass. Lines with a name or a date are built at run time. */
declare const LICENCE_I18N_KEYS: string[];

/** The other app a screen points at. */
type OtherProduct = 'desktop' | 'mobile' | 'extension';
/** The two extension stores. Every Chromium browser installs from the Chrome Web Store. */
type BrowserStore = 'chrome' | 'firefox';
declare const PRODUCT_NAME: Record<OtherProduct, string>;
declare const EXTENSION_STORE_URL: Record<BrowserStore, string>;
declare const EXTENSION_STORE_NAME: Record<BrowserStore, string>;
/** Where each app is downloaded. The extension has one page per store (EXTENSION_STORE_URL). */
declare const PRODUCT_GET_URL: Record<Exclude<OtherProduct, 'extension'>, string>;
/** Where Pro is bought, for an app that has no checkout of its own (the extension). */
declare const PRO_GET_URL = "https://getoffgridai.co/pro/#buy";
/** Opens or focuses the desktop app from a browser on the same computer. */
declare const DESKTOP_OPEN_URL = "offgrid://open";
/** The store a browser installs from, by its name or user agent. Unknown reads as Chrome. */
declare function browserStore(browser: string | null | undefined): BrowserStore;
interface ProductActionInput {
    product: OtherProduct;
    /** That app is already there: paired with this one, or known to be installed. */
    have?: boolean;
    /** The person's browser (name or user agent), for the extension's store. */
    browser?: string | null;
}
interface ProductAction {
    product: OtherProduct;
    /** `open`: the app is there, go to it. `get`: it is not, go to where it is installed. */
    kind: 'open' | 'get';
    label: string;
    /**
     * Where the button goes. For `get`, the download page or store. For `open`, the desktop's own
     * link when the desktop is the target; any other `open` is a screen of the app showing it
     * (Devices, Sync), so there is no URL.
     */
    url?: string;
    /** For the extension: the store `url` points at. */
    store?: BrowserStore;
}
/** The action to show where a feature needs `product`. */
declare function productAction(input: ProductActionInput): ProductAction;
/** Both stores, for a device that cannot know the computer's browser (the phone). */
declare function extensionStores(): Array<{
    store: BrowserStore;
    name: string;
    url: string;
}>;
/** The text these actions show, for the apps' translation collect pass. */
declare const PRODUCT_LINK_I18N_KEYS: string[];

declare const FEATURE_NAMES: {
    readonly chat: "Chat";
    readonly images: "Images";
    readonly video: "Video";
    /** Talking with it and hearing the answer. */
    readonly voiceMode: "Voice mode";
    /** Speaking instead of typing. */
    readonly dictation: "Dictation";
    /** Spelling, grammar, rewrites and tone ("Improve" is its action, not its name). */
    readonly scribe: "Scribe";
    readonly notes: "Notes";
    /** Your documents, and the chats that use them. */
    readonly projects: "Projects";
    readonly vault: "Vault";
    readonly clipboard: "Clipboard";
    /** Pairing your devices and what moves between them. */
    readonly sync: "Sync";
    /** Accounts (Google, Microsoft, email, calendar) and MCP servers the assistant can use. */
    readonly connectors: "Connectors";
    /** The assistant that knows your day and asks before it acts. Ares is its wake word, not its name. */
    readonly assistant: "Assistant";
    readonly models: "Models";
    readonly tasks: "Tasks";
    readonly day: "Day";
    readonly reflect: "Reflect";
    readonly replay: "Replay";
    readonly meetings: "Meetings";
    readonly actions: "Actions";
    readonly entities: "Entities";
    readonly search: "Search";
    readonly notifications: "Notifications";
};
type FeatureNameId = keyof typeof FEATURE_NAMES;

type SwitchableFeature = 'vault' | 'scribe';
interface FeatureSwitch {
    id: SwitchableFeature;
    name: string;
    does: string;
}
declare const FEATURE_SWITCHES: readonly FeatureSwitch[];
type FeatureSwitches = Readonly<Record<SwitchableFeature, boolean>>;
declare const DEFAULT_FEATURE_SWITCHES: FeatureSwitches;
/** Stored switches, read safely: anything but an explicit `false` is on. */
declare const parseFeatureSwitches: (raw: unknown) => FeatureSwitches;
declare const withFeatureSwitch: (switches: FeatureSwitches, id: SwitchableFeature, on: boolean) => FeatureSwitches;
declare const SWITCH_I18N_KEYS: string[];

type FeatureGroup = 'models' | 'work';
type ModelKind = 'chat' | 'vision' | 'image' | 'video' | 'speech' | 'voice';
interface Feature {
    key: string;
    name: string;
    group: FeatureGroup;
    does: string;
    modelKinds: ModelKind[];
    keywords: string[];
    guides: string[];
    parts?: FeaturePart[];
}
type OnboardingPlatform = 'desktop' | 'mobile' | 'extension';
type OnboardingGroupId = 'chat' | 'create' | 'write' | 'remember' | 'meetings' | 'work' | 'private';
type Tier = 'free' | 'pro';
type Availability = 'yes' | 'via-computer' | 'large';
interface FeaturePart {
    id: string;
    name: string;
    does: string;
    intent: OnboardingGroupId;
    tier: Tier | Partial<Record<OnboardingPlatform, Tier>>;
    platforms: Partial<Record<OnboardingPlatform, Availability>>;
    modelKinds: ModelKind[];
    guide: Partial<Record<OnboardingPlatform, string>>;
    wording?: Partial<Record<OnboardingPlatform, {
        name: string;
        does: string;
    }>>;
}
interface OnboardingGroup {
    id: OnboardingGroupId;
    name: string;
    does: string;
}
declare const FEATURES: Feature[];
declare const ONBOARDING_GROUPS: OnboardingGroup[];
declare const I18N_KEYS: string[];
declare const DEFAULT_PICKS: {
    groups: OnboardingGroupId[];
    parts: string[];
};
declare const FEATURE_PARTS: Array<FeaturePart & {
    feature: string;
}>;
declare const partById: (id: string) => (FeaturePart & {
    feature: string;
}) | undefined;
declare const tierOf: (part: FeaturePart, platform: OnboardingPlatform) => Tier;
declare const onboardingGroups: (platform: OnboardingPlatform) => OnboardingGroup[];
declare const partsFor: (groups: readonly string[], platform: OnboardingPlatform) => {
    name: string;
    does: string;
    id: string;
    intent: OnboardingGroupId;
    tier: Tier | Partial<Record<OnboardingPlatform, Tier>>;
    platforms: Partial<Record<OnboardingPlatform, Availability>>;
    modelKinds: ModelKind[];
    guide: Partial<Record<OnboardingPlatform, string>>;
    wording?: Partial<Record<OnboardingPlatform, {
        name: string;
        does: string;
    }>>;
    feature: string;
}[];
interface Picks {
    groups: OnboardingGroupId[];
    parts: string[];
}
declare const cleanPicks: (picks: Picks, platform: OnboardingPlatform) => Picks;
declare const toggleGroupPick: (picks: Picks, id: OnboardingGroupId, platform: OnboardingPlatform) => Picks;
declare const togglePartPick: (picks: Picks, id: string) => Picks;
declare const togglePartAnywhere: (picks: Picks, id: string, platform: OnboardingPlatform) => Picks;
declare const modelKindsFor: (parts: readonly string[], platform: OnboardingPlatform, pro: boolean) => ModelKind[];
declare const guideTopicsFor: (parts: readonly string[], platform: OnboardingPlatform) => string[];
declare const featureByKey: (key: string) => Feature | undefined;
declare const featuresIn: (text: string) => string[];

/** What a feature needs from a model. 'tools' = a chat model that can call tools. */
type ModelNeed = ModelKind | 'tools';
/** An OS permission a feature needs. */
type PermissionKind = 'microphone' | 'camera' | 'photos' | 'notifications' | 'calendar' | 'local-network' | 'accessibility' | 'screen-recording';
/** 'ask' = the app can still show the system prompt; 'blocked' = only Settings can change it. */
type PermissionStatus = 'granted' | 'ask' | 'blocked';
type ReadinessAction = 
/** Open Models on the tab for this kind. */
{
    kind: 'get-model';
    label: string;
    tab: ModelKind;
}
/** Open the model picker: a fitting model is here, it is not chosen. */
 | {
    kind: 'choose-model';
    label: string;
} | {
    kind: 'retry';
    label: string;
}
/** Show the system prompt. */
 | {
    kind: 'allow';
    label: string;
    permission: PermissionKind;
}
/** Open this app's page in the system Settings. */
 | {
    kind: 'open-settings';
    label: string;
    permission: PermissionKind;
};
interface Readiness {
    ready: boolean;
    /** One line on why it cannot run. Empty when ready. */
    line: string;
    lineArgs: string[];
    /** The one next step. */
    action?: ReadinessAction;
    /** A second step, when there are two honest ways forward (an offline computer). */
    also?: ReadinessAction;
}
/** Network, not a permission: sync and a computer's models need the same Wi-Fi. */
declare const NOT_ON_WIFI_LINE = "This phone is not on Wi-Fi.";
declare const READINESS_LABEL: {
    readonly getModel: "Get a model";
    readonly chooseModel: "Choose model";
    readonly retry: "Try again";
    readonly allow: "Allow";
    readonly openSettings: "Open Settings";
};
/** The Models tab where a need is met: 'tools' and 'vision' are chat models. */
declare const modelTabFor: (need: ModelNeed) => ModelKind;
interface ModelReadinessInput {
    need: ModelNeed;
    /** A model that meets the need is chosen and can run here (on this device or on a reachable computer). */
    ready: boolean;
    /** A model that meets the need is on this device but not chosen. */
    canChoose?: boolean;
    /** The paired computer this would run on, when it is not reachable. */
    offlineComputer?: string;
}
/** Can a feature that needs a model run now; if not, the line and the step. */
declare function modelReadiness(input: ModelReadinessInput): Readiness;
/** What this device has for one kind of model: one is chosen and runs, or one is here to choose. */
interface ModelKindState {
    ready: boolean;
    canChoose?: boolean;
}
/** Each kind of model on this device, as the app reads it. A kind left out has no model here. */
type DeviceModels = Partial<Record<ModelNeed, ModelKindState>>;
/**
 * Can a picked use run here ("What you use"): ready when every model it needs is ready, else the
 * first missing one, with its line and its step. 'vision' asks for a chat model that sees, not any chat model.
 */
declare function partReadiness(needs: readonly ModelNeed[], models: DeviceModels): Readiness;
/** Can a feature that needs a permission run now; if not, the line and the step. */
declare function permissionReadiness(permission: PermissionKind, status: PermissionStatus): Readiness;
/** Can a feature that finds devices on the local network run now: off Wi-Fi, nothing nearby can be seen. */
declare function wifiReadiness(onWifi: boolean): Readiness;
/** The words above, for the apps' translation collect pass. */
declare const READINESS_I18N_KEYS: string[];

export { type Availability, type BrowserStore, DEFAULT_FEATURE_SWITCHES, DEFAULT_PICKS, DESKTOP_OPEN_URL, type DeviceModels, EXTENSION_STORE_NAME, EXTENSION_STORE_URL, FEATURES, FEATURE_NAMES, FEATURE_PARTS, FEATURE_SWITCHES, type Feature, type FeatureGroup, type FeatureNameId, type FeaturePart, type FeatureSwitch, type FeatureSwitches, I18N_KEYS, LICENCE_ACTION_LABEL, LICENCE_I18N_KEYS, type LicenceAction, type LicenceFacts, type LicenceLine, type LicenceLineKind, type ModelKind, type ModelKindState, type ModelNeed, type ModelReadinessInput, NOT_ON_WIFI_LINE, ONBOARDING_GROUPS, type OnboardingGroup, type OnboardingGroupId, type OnboardingPlatform, type OtherProduct, PRODUCT_GET_URL, PRODUCT_LINK_I18N_KEYS, PRODUCT_NAME, PRO_GET_URL, type PermissionKind, type PermissionStatus, type Picks, type ProductAction, type ProductActionInput, READINESS_I18N_KEYS, READINESS_LABEL, type Readiness, type ReadinessAction, SWITCH_I18N_KEYS, type SwitchableFeature, type Tier, activationFailureActions, browserStore, cleanPicks, extensionStores, featureByKey, featuresIn, guideTopicsFor, licenceLine, modelKindsFor, modelReadiness, modelTabFor, onboardingGroups, parseFeatureSwitches, partById, partReadiness, partsFor, permissionReadiness, productAction, tierOf, toggleGroupPick, togglePartAnywhere, togglePartPick, wifiReadiness, withFeatureSwitch };
