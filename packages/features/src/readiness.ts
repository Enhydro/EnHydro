// Readiness: why a feature cannot run right now, in one line, and the one next step.
// A screen asks before it lets a person start: is the model there, is the computer awake, is the
// permission on. Every app shows the same words and offers the same step, so the person learns one rule.
// The words are English keys: apps show them with t(line, ...lineArgs).
import type { ModelKind } from './index';

/** What a feature needs from a model. 'tools' = a chat model that can call tools. */
export type ModelNeed = ModelKind | 'tools';

/** An OS permission a feature needs. */
export type PermissionKind =
  | 'microphone'
  | 'camera'
  | 'photos'
  | 'notifications'
  | 'calendar'
  | 'local-network'
  | 'accessibility'
  | 'screen-recording';

/** 'ask' = the app can still show the system prompt; 'blocked' = only Settings can change it. */
export type PermissionStatus = 'granted' | 'ask' | 'blocked';

export type ReadinessAction =
  /** Open Models on the tab for this kind. */
  | { kind: 'get-model'; label: string; tab: ModelKind }
  /** Open the model picker: a fitting model is here, it is not chosen. */
  | { kind: 'choose-model'; label: string }
  | { kind: 'retry'; label: string }
  /** Show the system prompt. */
  | { kind: 'allow'; label: string; permission: PermissionKind }
  /** Open this app's page in the system Settings. */
  | { kind: 'open-settings'; label: string; permission: PermissionKind };

export interface Readiness {
  ready: boolean;
  /** One line on why it cannot run. Empty when ready. */
  line: string;
  lineArgs: string[];
  /** The one next step. */
  action?: ReadinessAction;
  /** A second step, when there are two honest ways forward (an offline computer). */
  also?: ReadinessAction;
}

const NEED_LINE: Record<ModelNeed, string> = {
  chat: 'Needs a chat model.',
  vision: 'Needs a model that can see pictures.',
  image: 'Needs an image model.',
  video: 'Needs a video model.',
  speech: 'Needs a speech model.',
  voice: 'Needs a voice.',
  tools: 'Needs a model that can use tools.',
};

const PERMISSION_LINE: Record<PermissionKind, string> = {
  microphone: 'Microphone access is off.',
  camera: 'Camera access is off.',
  photos: 'Photo access is off.',
  notifications: 'Notifications are off.',
  calendar: 'Calendar access is off.',
  'local-network': 'Local Network access is off.',
  accessibility: 'Accessibility access is off.',
  'screen-recording': 'Screen recording is off.',
};

const OFFLINE_LINE = '{0} is offline. Wake it, or get a model here.';
/** Network, not a permission: sync and a computer's models need the same Wi-Fi. */
export const NOT_ON_WIFI_LINE = 'This phone is not on Wi-Fi.';

export const READINESS_LABEL = {
  getModel: 'Get a model',
  chooseModel: 'Choose model',
  retry: 'Try again',
  allow: 'Allow',
  openSettings: 'Open Settings',
} as const;

const READY: Readiness = { ready: true, line: '', lineArgs: [] };

/** The Models tab where a need is met: 'tools' and 'vision' are chat models. */
export const modelTabFor = (need: ModelNeed): ModelKind => (need === 'tools' || need === 'vision' ? 'chat' : need);

export interface ModelReadinessInput {
  need: ModelNeed;
  /** A model that meets the need is chosen and can run here (on this device or on a reachable computer). */
  ready: boolean;
  /** A model that meets the need is on this device but not chosen. */
  canChoose?: boolean;
  /** The paired computer this would run on, when it is not reachable. */
  offlineComputer?: string;
}

/** Can a feature that needs a model run now; if not, the line and the step. */
export function modelReadiness(input: ModelReadinessInput): Readiness {
  if (input.ready) return READY;
  const getModel: ReadinessAction = { kind: 'get-model', label: READINESS_LABEL.getModel, tab: modelTabFor(input.need) };
  if (input.offlineComputer) {
    return {
      ready: false,
      line: OFFLINE_LINE,
      lineArgs: [input.offlineComputer],
      action: { kind: 'retry', label: READINESS_LABEL.retry },
      also: input.canChoose ? { kind: 'choose-model', label: READINESS_LABEL.chooseModel } : getModel,
    };
  }
  return {
    ready: false,
    line: NEED_LINE[input.need],
    lineArgs: [],
    action: input.canChoose ? { kind: 'choose-model', label: READINESS_LABEL.chooseModel } : getModel,
  };
}

/** What this device has for one kind of model: one is chosen and runs, or one is here to choose. */
export interface ModelKindState {
  ready: boolean;
  canChoose?: boolean;
}

/** Each kind of model on this device, as the app reads it. A kind left out has no model here. */
export type DeviceModels = Partial<Record<ModelNeed, ModelKindState>>;

/**
 * Can a picked use run here ("What you use"): ready when every model it needs is ready, else the
 * first missing one, with its line and its step. 'vision' asks for a chat model that sees, not any chat model.
 */
export function partReadiness(needs: readonly ModelNeed[], models: DeviceModels): Readiness {
  for (const need of needs) {
    const have = models[need];
    if (!have?.ready) return modelReadiness({ need, ready: false, canChoose: have?.canChoose });
  }
  return READY;
}

/** Can a feature that needs a permission run now; if not, the line and the step. */
export function permissionReadiness(permission: PermissionKind, status: PermissionStatus): Readiness {
  if (status === 'granted') return READY;
  return {
    ready: false,
    line: PERMISSION_LINE[permission],
    lineArgs: [],
    action:
      status === 'ask'
        ? { kind: 'allow', label: READINESS_LABEL.allow, permission }
        : { kind: 'open-settings', label: READINESS_LABEL.openSettings, permission },
  };
}

/** Can a feature that finds devices on the local network run now: off Wi-Fi, nothing nearby can be seen. */
export function wifiReadiness(onWifi: boolean): Readiness {
  if (onWifi) return READY;
  return { ready: false, line: NOT_ON_WIFI_LINE, lineArgs: [], action: { kind: 'retry', label: READINESS_LABEL.retry } };
}

/** The words above, for the apps' translation collect pass. */
export const READINESS_I18N_KEYS: string[] = [
  ...Object.values(NEED_LINE),
  ...Object.values(PERMISSION_LINE),
  OFFLINE_LINE,
  NOT_ON_WIFI_LINE,
  ...Object.values(READINESS_LABEL),
];
