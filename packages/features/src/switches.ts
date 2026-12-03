// Features a person can switch off on an app. Off means gone from that app: no screen, no offers on
// pages, no help in text boxes. Each app keeps its own switches; on is the default, so only a stored
// `false` turns a feature off.
import { FEATURE_NAMES } from './names';

export type SwitchableFeature = 'vault' | 'scribe';

export interface FeatureSwitch {
  id: SwitchableFeature;
  name: string;
  does: string;
}

export const FEATURE_SWITCHES: readonly FeatureSwitch[] = [
  { id: 'vault', name: FEATURE_NAMES.vault, does: 'Saves, fills and offers your passwords' },
  { id: 'scribe', name: FEATURE_NAMES.scribe, does: 'Spelling, grammar and rewrites in text boxes' },
];

export type FeatureSwitches = Readonly<Record<SwitchableFeature, boolean>>;

export const DEFAULT_FEATURE_SWITCHES: FeatureSwitches = { vault: true, scribe: true };

/** Stored switches, read safely: anything but an explicit `false` is on. */
export const parseFeatureSwitches = (raw: unknown): FeatureSwitches => {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  return { vault: r.vault !== false, scribe: r.scribe !== false };
};

export const withFeatureSwitch = (
  switches: FeatureSwitches,
  id: SwitchableFeature,
  on: boolean,
): FeatureSwitches => ({ ...switches, [id]: on });

export const SWITCH_I18N_KEYS: string[] = FEATURE_SWITCHES.flatMap((s) => [s.name, s.does]);
