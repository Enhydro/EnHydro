// One licence-state line for every app: why Pro is not on here, and the way back. The desktop's
// Pro page, the phone's Pro page and the extension's panel each pass the facts they hold and draw
// the line with its actions. Nobody lands on the plain buy page without the reason.

/** The ways back. Each app maps an action to its own screen, sheet or link. */
export type LicenceAction =
  | 'renew'
  | 'pair-again'
  | 'enter-key'
  | 'get-pro'
  | 'open-desktop'
  | 'retry'
  | 'support';

export const LICENCE_ACTION_LABEL: Record<LicenceAction, string> = {
  renew: 'Renew',
  'pair-again': 'Pair again',
  'enter-key': 'Enter key',
  'get-pro': 'Get Pro',
  'open-desktop': 'Open Desktop',
  retry: 'Try again',
  support: 'Contact support',
};

export type LicenceLineKind = 'expired' | 'removed' | 'seat-lost' | 'needs-pro';

export interface LicenceLine {
  kind: LicenceLineKind;
  text: string;
  /** In order: the first is the main way back. */
  actions: LicenceAction[];
}

export interface LicenceFacts {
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

const defaultDate = (ms: number): string =>
  new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function endedAt(expiry: LicenceFacts['expiry'], now: number): number | null {
  if (expiry === null || expiry === undefined) return null;
  const ms = typeof expiry === 'number' ? expiry : Date.parse(expiry);
  return Number.isFinite(ms) && ms <= now ? ms : null;
}

/** The line to show, or null when Pro is on or was never here (the buy page says enough). */
export function licenceLine(facts: LicenceFacts): LicenceLine | null {
  if (facts.hasAccess) return null;
  if (facts.subject === 'browser') {
    if (typeof facts.removedBy === 'string') {
      return {
        kind: 'removed',
        text: 'This browser was removed in Off Grid AI Desktop.',
        actions: ['pair-again'],
      };
    }
    return facts.needsPro
      ? {
          kind: 'needs-pro',
          text: 'The browser extension needs Off Grid AI Pro on your desktop.',
          actions: ['get-pro', 'open-desktop'],
        }
      : null;
  }
  if (typeof facts.removedBy === 'string') {
    const who = facts.removedBy.trim();
    return {
      kind: 'removed',
      text: who
        ? `${who} removed this device from your license.`
        : 'Another device removed this one from your license.',
      actions: ['pair-again', 'enter-key'],
    };
  }
  const ended = endedAt(facts.expiry, facts.now ?? Date.now());
  if (ended !== null) {
    return {
      kind: 'expired',
      text: `Your Pro license ended on ${(facts.formatDate ?? defaultDate)(ended)}.`,
      actions: ['renew', 'enter-key'],
    };
  }
  if (facts.expired) {
    return { kind: 'expired', text: 'Your Pro license has ended.', actions: ['renew', 'enter-key'] };
  }
  if (facts.hadLicence) {
    return {
      kind: 'seat-lost',
      text: 'This device is no longer on your Pro license.',
      actions: ['enter-key', 'pair-again'],
    };
  }
  return null;
}

/**
 * The way forward after a license key was refused, by the activation failure's code
 * (@offgrid/sync's PersonalMeshActivationFailureCode). A fault you can retry offers Try again.
 */
export function activationFailureActions(code: string, retryable: boolean): LicenceAction[] {
  switch (code) {
    case 'expired':
      return ['renew'];
    case 'invalid_credential':
      return ['support'];
    default:
      return retryable ? ['retry', 'support'] : ['support'];
  }
}

/** The text these lines show, for the apps' translation collect pass. Lines with a name or a date are built at run time. */
export const LICENCE_I18N_KEYS: string[] = [
  ...Object.values(LICENCE_ACTION_LABEL),
  'This browser was removed in Off Grid AI Desktop.',
  'The browser extension needs Off Grid AI Pro on your desktop.',
  'Another device removed this one from your license.',
  'Your Pro license has ended.',
  'This device is no longer on your Pro license.',
];
