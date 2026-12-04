// Off Grid AI's features: the one list every surface and tool names a feature by. The apps, the website, Signals and
// Argus read it, so a crash, a search, an article, a sale and a branch about the same feature carry the same key.
// The data lives in features.json so tools in any language can read it as it is.
import data from './features.json'
import { LICENCE_I18N_KEYS } from './licence-state'
import { PRODUCT_LINK_I18N_KEYS } from './product-links'

// Why Pro is not on, and the way to another Off Grid AI app: one rule each, drawn by every app.
export * from './licence-state'
export * from './product-links'
import { READINESS_I18N_KEYS } from './readiness'

export * from './readiness'

export { FEATURE_NAMES, type FeatureNameId } from './names'

import { SWITCH_I18N_KEYS } from './switches'

// Features a person can switch off on an app (Vault, Scribe).
export * from './switches'

export type FeatureGroup = 'models' | 'work'
// Model kinds as the model catalog and launch tracking name them.
export type ModelKind = 'chat' | 'vision' | 'image' | 'video' | 'speech' | 'voice'

export interface Feature {
  key: string
  name: string
  group: FeatureGroup
  // One line: what the user gets.
  does: string
  modelKinds: ModelKind[]
  // Lowercase words and phrases people use for it; matched as whole words.
  keywords: string[]
  // The website's step-by-step guides for it.
  guides: string[]
  // What a person can pick in onboarding for this feature (see ONBOARDING_GROUPS).
  parts?: FeaturePart[]
}

export type OnboardingPlatform = 'desktop' | 'mobile' | 'extension'
export type OnboardingGroupId =
  'chat' | 'create' | 'write' | 'remember' | 'meetings' | 'work' | 'private'
export type Tier = 'free' | 'pro'
// How a part runs on a platform: on it, through a connected computer, or on it only with a lot of memory.
export type Availability = 'yes' | 'via-computer' | 'large'

// One thing a person can pick in onboarding: a feature, or one way of using it.
export interface FeaturePart {
  id: string
  name: string
  does: string
  intent: OnboardingGroupId
  tier: Tier | Partial<Record<OnboardingPlatform, Tier>>
  platforms: Partial<Record<OnboardingPlatform, Availability>>
  modelKinds: ModelKind[]
  // The guide topic that shows how it works, per app.
  guide: Partial<Record<OnboardingPlatform, string>>
  // Wording for an app that sees the part from the other side (the computer that serves the phone).
  wording?: Partial<Record<OnboardingPlatform, { name: string; does: string }>>
}

export interface OnboardingGroup {
  id: OnboardingGroupId
  name: string
  does: string
}

export const FEATURES = data as Feature[]

// Onboarding's first question, in this order. A group shows on an app when one of its parts runs there.
export const ONBOARDING_GROUPS: OnboardingGroup[] = [
  { id: 'chat', name: 'Chat and ask', does: 'Questions, your documents, your photos' },
  { id: 'create', name: 'Create', does: 'Pictures and short films from a sentence' },
  { id: 'write', name: 'Write', does: 'Fix, rewrite and dictate' },
  { id: 'remember', name: 'Remember', does: 'Find anything you saw or did' },
  { id: 'meetings', name: 'Meetings and people', does: 'Notes from every call, with no bot' },
  { id: 'work', name: 'Get work done', does: 'It does the clicking, with your approval' },
  { id: 'private', name: 'Private and connected', does: 'Passwords, sync and your own models' }
]

// The text onboarding shows from this data (group and part names and lines). It is data, not JSX, so the
// apps' translation collect pass reads this list: `offgrid-i18n collect ... --keys @offgrid/features`.
export const I18N_KEYS: string[] = [
  ...new Set(
    ONBOARDING_GROUPS.flatMap((g) => [g.name, g.does]).concat(
      FEATURES.flatMap((f) =>
        (f.parts ?? []).flatMap((p) => [
          p.name,
          p.does,
          ...Object.values(p.wording ?? {}).flatMap((w) => (w ? [w.name, w.does] : []))
        ])
      ),
      READINESS_I18N_KEYS,
      LICENCE_I18N_KEYS,
      PRODUCT_LINK_I18N_KEYS,
      SWITCH_I18N_KEYS
    )
  )
]

// Picked for a person who skips or picks nothing.
export const DEFAULT_PICKS: { groups: OnboardingGroupId[]; parts: string[] } = {
  groups: ['chat'],
  parts: ['chat']
}

export const FEATURE_PARTS: Array<FeaturePart & { feature: string }> = FEATURES.flatMap((f) =>
  (f.parts ?? []).map((p) => ({ ...p, feature: f.key }))
)

export const partById = (id: string): (FeaturePart & { feature: string }) | undefined =>
  FEATURE_PARTS.find((p) => p.id === id)

export const tierOf = (part: FeaturePart, platform: OnboardingPlatform): Tier =>
  typeof part.tier === 'string' ? part.tier : (part.tier[platform] ?? 'pro')

// The groups to offer on an app: those with a part that runs there, in order.
export const onboardingGroups = (platform: OnboardingPlatform): OnboardingGroup[] =>
  ONBOARDING_GROUPS.filter((g) =>
    FEATURE_PARTS.some((p) => p.intent === g.id && p.platforms[platform])
  )

// The parts to offer for the picked groups on an app, in group order.
export const partsFor = (
  groups: readonly string[],
  platform: OnboardingPlatform
): Array<FeaturePart & { feature: string }> =>
  ONBOARDING_GROUPS.filter((g) => groups.includes(g.id)).flatMap((g) =>
    FEATURE_PARTS.filter((p) => p.intent === g.id && p.platforms[platform]).map((p) => ({
      ...p,
      ...p.wording?.[platform]
    }))
  )

// What a person picked: the groups (what they want to do) and the parts (which ones).
export interface Picks {
  groups: OnboardingGroupId[]
  parts: string[]
}

// Drops groups this app does not offer, and parts whose group is not picked.
export const cleanPicks = (picks: Picks, platform: OnboardingPlatform): Picks => {
  const offered = new Set(onboardingGroups(platform).map((g) => g.id))
  const groups = picks.groups.filter((g) => offered.has(g))
  const parts = new Set(partsFor(groups, platform).map((p) => p.id))
  return { groups, parts: picks.parts.filter((p) => parts.has(p)) }
}

// Picks or unpicks a group. A newly picked group starts with its first part picked, so the next
// step never opens empty; unpicking a group drops its parts.
export const toggleGroupPick = (
  picks: Picks,
  id: OnboardingGroupId,
  platform: OnboardingPlatform
): Picks => {
  if (picks.groups.includes(id)) {
    return cleanPicks(
      { groups: picks.groups.filter((g) => g !== id), parts: picks.parts },
      platform
    )
  }
  const first = partsFor([id], platform)[0]
  return cleanPicks(
    {
      groups: [...picks.groups, id],
      parts: first && !picks.parts.includes(first.id) ? [...picks.parts, first.id] : picks.parts
    },
    platform
  )
}

// Picks or unpicks a part within the picked groups.
export const togglePartPick = (picks: Picks, id: string): Picks => ({
  groups: picks.groups,
  parts: picks.parts.includes(id) ? picks.parts.filter((p) => p !== id) : [...picks.parts, id]
})

// Picks or unpicks a part where every group is on show (Settings): a group counts as picked while
// any of its parts is.
export const togglePartAnywhere = (
  picks: Picks,
  id: string,
  platform: OnboardingPlatform
): Picks => {
  const parts = picks.parts.includes(id)
    ? picks.parts.filter((p) => p !== id)
    : [...picks.parts, id]
  const groups = onboardingGroups(platform)
    .map((g) => g.id)
    .filter((g) => partsFor([g], platform).some((p) => parts.includes(p.id)))
  return cleanPicks({ groups, parts }, platform)
}

// The model kinds to set up for the picks on this app: parts that run on it (not through a computer),
// and Pro parts only when Pro is on. Chat is always there, so every pick has something to answer it.
export const modelKindsFor = (
  parts: readonly string[],
  platform: OnboardingPlatform,
  pro: boolean
): ModelKind[] => {
  const kinds = new Set<ModelKind>(['chat'])
  for (const id of parts) {
    const p = partById(id)
    if (!p || !p.platforms[platform] || p.platforms[platform] === 'via-computer') continue
    if (tierOf(p, platform) === 'pro' && !pro) continue
    for (const k of p.modelKinds) kinds.add(k)
  }
  return [...kinds]
}

// The guide topics that show how the picks work on this app, in pick order, each once.
export const guideTopicsFor = (
  parts: readonly string[],
  platform: OnboardingPlatform
): string[] => [
  ...new Set(
    parts.map((id) => partById(id)?.guide[platform]).filter((t): t is string => Boolean(t))
  )
]

export const featureByKey = (key: string): Feature | undefined =>
  FEATURES.find((f) => f.key === key)

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
const MATCHERS = FEATURES.map((f) => ({
  key: f.key,
  re: new RegExp('(^|[^a-z0-9])(' + f.keywords.map(escape).join('|') + ')($|[^a-z0-9])')
}))

// Every feature a piece of text is about, by its keywords. For text with no declared feature (a search, a mention);
// a record that knows its feature should say so instead.
export const featuresIn = (text: string): string[] => {
  const t = String(text || '')
    .toLowerCase()
    .replace(/[-_/]+/g, ' ')
  return MATCHERS.filter((m) => m.re.test(t)).map((m) => m.key)
}
