// Writing companion settings — the single shared config. Rich by design: the user
// controls language, tone, where it runs, when it's paused, and how deep it thinks.
// Voice/dictation inherits this same object (auto-edit dictation), so it lives here
// in the pure engine, not in any one surface.
import type { Rule } from './rules/types'

export type Tone =
  | 'neutral'
  | 'professional'
  | 'friendly'
  | 'confident'
  | 'concise'
  | 'academic'
  | 'casual'

export type Audience = 'general' | 'knowledgeable' | 'expert'
export type Formality = 'informal' | 'neutral' | 'formal'
export type Domain = 'general' | 'email' | 'academic' | 'creative' | 'technical' | 'casual'

/** How the system-wide feature decides which apps it runs in. */
export interface AppRules {
  mode: 'all' | 'allowlist' | 'denylist'
  /** macOS bundle ids (or app names) it's allowed in (allowlist mode). */
  allow: string[]
  /** macOS bundle ids it's disabled in (denylist mode). */
  deny: string[]
}

export interface CheckToggles {
  spelling: boolean
  grammar: boolean
  punctuation: boolean
  style: boolean
  clarity: boolean
  /** Reserved: the tone-consistency check is an LLM/on-demand pass, not one of the
   *  synchronous rule groups, so no Rule.group maps to it (see GROUP_TO_CHECK). Kept
   *  as a user toggle for that pass; it deliberately gates none of the DEFAULT_RULES. */
  toneConsistency: boolean
}

/**
 * The explicit, type-safe bridge from a Rule's `group` to the CheckToggles key
 * that gates it. This is the single source of truth: adding a new Rule.group
 * without a mapping here is a compile error, so no rule can slip through an
 * `?? true` silent fallback. Spelling is handled separately (it's SymSpell, not
 * a Rule), so it is not a Rule.group and not listed here.
 */
export const GROUP_TO_CHECK: Record<Rule['group'], keyof CheckToggles> = {
  style: 'style',
  clarity: 'clarity',
  punctuation: 'punctuation',
  grammar: 'grammar'
}

/** Is the given rule enabled under these toggles? Type-safe: every Rule.group
 *  maps to a real CheckToggles key via GROUP_TO_CHECK, no silent fallback. */
export function isRuleEnabled(group: Rule['group'], checks: CheckToggles): boolean {
  return checks[GROUP_TO_CHECK[group]]
}

/** The companion (converse/brainstorm/think) capability, distinct from correction. */
export interface CompanionSettings {
  enabled: boolean
  /** Enable the model's reasoning ("thinking mode") for brainstorm/think actions. */
  thinkingMode: boolean
  /** Pull entities/RAG/preferences from the shared brain into companion + rewrite context. */
  useMemoryContext: boolean
  /** Fold what you write + companion sessions into memory as observations (like dictation). */
  createEntities: boolean
}

export interface WritingSettings {
  /** Master on/off. */
  enabled: boolean

  // --- language ---
  /** Correction dialect, e.g. 'en-US', 'en-GB'. */
  language: string
  /** If set, exposes the Translate action targeting this language. */
  translateTo?: string

  // --- tone / voice ---
  defaultTone: Tone
  audience: Audience
  formality: Formality
  domain: Domain
  /** Free-text steer, e.g. "sound like a calm senior engineer". */
  customToneNote?: string

  // --- where it runs ---
  surfaces: {
    inApp: boolean
    systemWide: boolean
    /** Draw live inline squiggles in other apps (the native overlay), not just the hotkey. */
    inlineOverlay: boolean
  }
  appRules: AppRules

  // --- when it runs (pause / quiet) ---
  /** Epoch ms; while now < pausedUntil the companion is snoozed everywhere. */
  pausedUntil?: number

  // --- behaviour ---
  trigger: 'realtime' | 'on-pause' | 'manual'
  applyMode: 'suggest' | 'autofix'
  showDiff: boolean
  checks: CheckToggles

  // --- companion ---
  companion: CompanionSettings

  // --- dictionary ---
  /** Never-flag terms on top of the entity-derived dictionary. */
  customDictionary: string[]

  // --- system-wide invoke ---
  /** Accelerator string for the global hotkey (Voice is Option+Space). */
  hotkey: string
}

/** Every check turned on — the default, and the fallback the proofreader uses when
 *  no toggles are supplied. Single source of truth for "all checks enabled". */
export const ALL_CHECKS_ON: CheckToggles = {
  spelling: true,
  grammar: true,
  punctuation: true,
  style: true,
  clarity: true,
  toneConsistency: true
}

export const DEFAULT_WRITING_SETTINGS: WritingSettings = {
  enabled: true,
  language: 'en-US',
  defaultTone: 'neutral',
  audience: 'general',
  formality: 'neutral',
  domain: 'general',
  surfaces: { inApp: true, systemWide: true, inlineOverlay: true },
  appRules: { mode: 'all', allow: [], deny: [] },
  trigger: 'realtime',
  applyMode: 'suggest',
  showDiff: true,
  checks: { ...ALL_CHECKS_ON },
  companion: {
    enabled: true,
    thinkingMode: false,
    useMemoryContext: true,
    createEntities: true
  },
  customDictionary: [],
  hotkey: 'Cmd+Alt+Space'
}

// --- patch sanitization -----------------------------------------------------
// scribe:set-settings forwards a renderer-supplied patch straight into the engine,
// which shallow-merges it and then dereferences nested shapes (customDictionary spread,
// surfaces.systemWide, appRules.allow/deny). A malformed patch (null arrays/objects,
// wrong enum values) would crash the main process. Sanitize at the single choke point
// (updateSettings) so every caller is protected. Pure + tested.

const TONES: Tone[] = [
  'neutral', 'professional', 'friendly', 'confident', 'concise', 'academic', 'casual'
]
const AUDIENCES: Audience[] = ['general', 'knowledgeable', 'expert']
const FORMALITIES: Formality[] = ['informal', 'neutral', 'formal']
const DOMAINS: Domain[] = ['general', 'email', 'academic', 'creative', 'technical', 'casual']
const TRIGGERS: WritingSettings['trigger'][] = ['realtime', 'on-pause', 'manual']
const APPLY_MODES: WritingSettings['applyMode'][] = ['suggest', 'autofix']
const APP_RULE_MODES: AppRules['mode'][] = ['all', 'allowlist', 'denylist']

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** Coerce to an array of trimmed non-empty strings (drops non-strings). */
const strArray = (v: unknown): string[] =>
  Array.isArray(v)
    ? v.filter((x): x is string => typeof x === 'string').map((x) => x.trim()).filter(Boolean)
    : []

const oneOf = <T>(v: unknown, allowed: readonly T[], fallback: T): T =>
  (allowed as readonly unknown[]).includes(v) ? (v as T) : fallback

const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback)

const str = (v: unknown, fallback: string): string => (typeof v === 'string' ? v : fallback)

/**
 * Validate a renderer-supplied settings patch against the known shape, keeping only
 * recognized keys and coercing/validating each. Nested objects fall back to the current
 * value for any invalid field. Returns a safe partial to merge.
 */
export function sanitizeWritingSettingsPatch(
  patch: unknown,
  current: WritingSettings
): Partial<WritingSettings> {
  if (!isObj(patch)) return {}
  const out: Partial<WritingSettings> = {}

  if ('enabled' in patch) out.enabled = bool(patch.enabled, current.enabled)
  if ('language' in patch) out.language = str(patch.language, current.language)
  if ('translateTo' in patch)
    out.translateTo = typeof patch.translateTo === 'string' ? patch.translateTo : undefined
  if ('defaultTone' in patch) out.defaultTone = oneOf(patch.defaultTone, TONES, current.defaultTone)
  if ('audience' in patch) out.audience = oneOf(patch.audience, AUDIENCES, current.audience)
  if ('formality' in patch) out.formality = oneOf(patch.formality, FORMALITIES, current.formality)
  if ('domain' in patch) out.domain = oneOf(patch.domain, DOMAINS, current.domain)
  if ('customToneNote' in patch)
    out.customToneNote = typeof patch.customToneNote === 'string' ? patch.customToneNote : undefined
  if ('trigger' in patch) out.trigger = oneOf(patch.trigger, TRIGGERS, current.trigger)
  if ('applyMode' in patch) out.applyMode = oneOf(patch.applyMode, APPLY_MODES, current.applyMode)
  if ('showDiff' in patch) out.showDiff = bool(patch.showDiff, current.showDiff)
  if ('hotkey' in patch) out.hotkey = str(patch.hotkey, current.hotkey)
  if ('customDictionary' in patch) out.customDictionary = strArray(patch.customDictionary)
  if ('pausedUntil' in patch)
    out.pausedUntil = typeof patch.pausedUntil === 'number' ? patch.pausedUntil : undefined

  if ('surfaces' in patch && isObj(patch.surfaces)) {
    out.surfaces = {
      inApp: bool(patch.surfaces.inApp, current.surfaces.inApp),
      systemWide: bool(patch.surfaces.systemWide, current.surfaces.systemWide),
      inlineOverlay: bool(patch.surfaces.inlineOverlay, current.surfaces.inlineOverlay)
    }
  }

  if ('appRules' in patch && isObj(patch.appRules)) {
    out.appRules = {
      mode: oneOf(patch.appRules.mode, APP_RULE_MODES, current.appRules.mode),
      allow: 'allow' in patch.appRules ? strArray(patch.appRules.allow) : current.appRules.allow,
      deny: 'deny' in patch.appRules ? strArray(patch.appRules.deny) : current.appRules.deny
    }
  }

  if ('checks' in patch && isObj(patch.checks)) {
    const c = patch.checks
    out.checks = {
      spelling: bool(c.spelling, current.checks.spelling),
      grammar: bool(c.grammar, current.checks.grammar),
      punctuation: bool(c.punctuation, current.checks.punctuation),
      style: bool(c.style, current.checks.style),
      clarity: bool(c.clarity, current.checks.clarity),
      toneConsistency: bool(c.toneConsistency, current.checks.toneConsistency)
    }
  }

  if ('companion' in patch && isObj(patch.companion)) {
    const co = patch.companion
    out.companion = {
      enabled: bool(co.enabled, current.companion.enabled),
      thinkingMode: bool(co.thinkingMode, current.companion.thinkingMode),
      useMemoryContext: bool(co.useMemoryContext, current.companion.useMemoryContext),
      createEntities: bool(co.createEntities, current.companion.createEntities)
    }
  }

  return out
}

/** Is the companion active right now, given master switch + snooze? */
export function isActive(s: WritingSettings, now: number): boolean {
  if (!s.enabled) return false
  if (s.pausedUntil !== undefined && now < s.pausedUntil) return false
  return true
}

/** Should it run in the given app (system-wide), per app rules? The DENY (disabled-apps) list
 *  always wins — a user who disabled an app means it, in every mode. 'allowlist' further restricts
 *  to the allow list; 'all' / 'denylist' run everywhere the deny list doesn't block. */
export function isAllowedApp(rules: AppRules, appId: string): boolean {
  if (rules.deny.includes(appId)) return false
  if (rules.mode === 'allowlist') return rules.allow.includes(appId)
  return true
}
