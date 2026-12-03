/**
 * The normalized application identity supplied by a platform discovery adapter.
 * `id` is opaque to shared logic (for example, a bundle id or app user model id).
 */
export interface ApplicationTargetDescriptor {
  id: string
  displayName: string
  aliases?: readonly string[]
  launchable: boolean
  running: boolean
  hasVisibleWindow: boolean
}

export type ApplicationTargetSelection =
  | {
      outcome: 'selected'
      target: ApplicationTargetDescriptor
      match: 'name' | 'alias' | 'id' | 'prefix'
    }
  | { outcome: 'not_found' }
  | { outcome: 'ambiguous'; candidates: readonly ApplicationTargetDescriptor[] }

interface RankedTarget {
  target: ApplicationTargetDescriptor
  identityScore: number
  availabilityScore: number
  match: 'name' | 'alias' | 'id' | 'prefix'
}

/**
 * Select by verified application identity, never icon color or screen position.
 * Availability breaks ties only after identity matching, so a running wrong app
 * cannot outrank the requested app.
 */
export function selectApplicationTarget(
  requestedName: string,
  candidates: readonly ApplicationTargetDescriptor[]
): ApplicationTargetSelection {
  const query = normalizeName(requestedName)
  if (!query) return { outcome: 'not_found' }

  const ranked = candidates
    .filter(isValidTarget)
    .map((target) => rankTarget(query, target))
    .filter((target): target is RankedTarget => target !== undefined)
    .sort(compareRankedTargets)
  return selectRankedTarget(ranked)
}

/**
 * Resolve an installed application named inside a natural-language task goal.
 * The longest declared name wins (for example, "Visual Studio Code" before
 * "Visual Studio"). The caller can exclude the host application by id.
 */
export function selectApplicationTargetFromGoal(
  goal: string,
  candidates: readonly ApplicationTargetDescriptor[],
  excludedIds: readonly string[] = []
): ApplicationTargetSelection {
  const normalizedGoal = normalizeName(goal)
  if (!normalizedGoal) return { outcome: 'not_found' }
  const excluded = new Set(excludedIds)
  const ranked = candidates
    .filter((target) => !excluded.has(target.id) && isValidTarget(target))
    .map((target) => rankTargetInGoal(normalizedGoal, target))
    .filter((target): target is RankedTarget => target !== undefined)
    .sort(compareRankedTargets)

  return selectRankedTarget(ranked)
}

function rankTarget(
  query: string,
  target: ApplicationTargetDescriptor
): RankedTarget | undefined {
  const name = normalizeName(target.displayName)
  const id = normalizeName(target.id)
  const aliases = (target.aliases ?? []).map(normalizeName).filter(Boolean)

  let identityScore = 0
  let match: RankedTarget['match'] = 'prefix'
  if (sameNormalizedName(name, query)) {
    identityScore = 400
    match = 'name'
  } else if (aliases.some((alias) => sameNormalizedName(alias, query))) {
    identityScore = 350
    match = 'alias'
  } else if (id === query) {
    identityScore = 300
    match = 'id'
  } else if (
    query.length >= 3 &&
    (compactName(name).startsWith(compactName(query)) ||
      aliases.some((alias) => compactName(alias).startsWith(compactName(query))))
  ) {
    identityScore = 200
  }

  if (identityScore === 0) return undefined
  const availabilityScore =
    (target.hasVisibleWindow ? 2 : 0) + (target.running ? 1 : 0) + (target.launchable ? 1 : 0)
  return { target, identityScore, availabilityScore, match }
}

function compareRankedTargets(a: RankedTarget, b: RankedTarget): number {
  return (
    b.identityScore - a.identityScore ||
    b.availabilityScore - a.availabilityScore ||
    a.target.id.localeCompare(b.target.id)
  )
}

function rankTargetInGoal(
  goal: string,
  target: ApplicationTargetDescriptor
): RankedTarget | undefined {
  const declaredNames = [
    { value: normalizeName(target.displayName), match: 'name' as const },
    ...(target.aliases ?? []).map((value) => ({ value: normalizeName(value), match: 'alias' as const }))
  ].filter(
    ({ value }) =>
      value.length >= 2 &&
      containsNormalizedName(goal, value) &&
      hasApplicationReferenceContext(goal, value)
  )
  if (declaredNames.length === 0) return undefined

  declaredNames.sort((a, b) => b.value.length - a.value.length)
  const best = declaredNames[0]
  return {
    target,
    identityScore: (goal === best.value ? 2_000 : 1_000) + best.value.length,
    availabilityScore:
      (target.hasVisibleWindow ? 2 : 0) + (target.running ? 1 : 0) + (target.launchable ? 1 : 0),
    match: best.match
  }
}

/**
 * A multi-word application name is normally distinctive enough to identify the
 * target. A one-word name can also be an ordinary word in the user's request
 * (for example, "computer" in "installed on my computer"). Require nearby
 * application-directed language before treating such a word as app identity.
 */
function hasApplicationReferenceContext(goal: string, name: string): boolean {
  if (name.includes(' ') || goal === name) return true

  const words = goal.split(' ')
  const directCues = new Set([
    'from',
    'in',
    'inside',
    'launch',
    'open',
    'run',
    'start',
    'use',
    'using',
    'via',
    'with',
    'within'
  ])
  const appNouns = new Set(['app', 'application', 'browser', 'program'])

  for (let index = 0; index < words.length; index += 1) {
    if (words[index] !== name) continue
    if (index > 0 && directCues.has(words[index - 1])) return true
    if (
      index > 2 &&
      words[index - 1] === 'to' &&
      words[index - 2] === 'in' &&
      ['sign', 'log'].includes(words[index - 3])
    ) {
      return true
    }
    if (index > 1 && words[index - 1] === 'to' && ['go', 'switch'].includes(words[index - 2])) {
      return true
    }
    if (
      index > 1 &&
      words[index - 1] === 'on' &&
      /\b(?:message|chat|call|post)\b/.test(words.slice(Math.max(0, index - 9), index - 1).join(' '))
    ) {
      return true
    }
    if (index + 1 < words.length && appNouns.has(words[index + 1])) return true
  }
  return false
}

function selectRankedTarget(ranked: readonly RankedTarget[]): ApplicationTargetSelection {
  if (ranked.length === 0) return { outcome: 'not_found' }
  const best = ranked[0]
  const tied = ranked.filter(
    (candidate) =>
      candidate.identityScore === best.identityScore &&
      candidate.availabilityScore === best.availabilityScore
  )
  if (tied.length > 1) {
    return { outcome: 'ambiguous', candidates: tied.map(({ target }) => target) }
  }
  return { outcome: 'selected', target: best.target, match: best.match }
}

function containsPhrase(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `)
}

function compactName(value: string): string {
  return value.replace(/\s+/g, '')
}

function sameNormalizedName(left: string, right: string): boolean {
  return left === right || compactName(left) === compactName(right)
}

function containsNormalizedName(goal: string, name: string): boolean {
  if (containsPhrase(goal, name)) return true
  const compactTarget = compactName(name)
  const words = goal.split(' ')
  for (let start = 0; start < words.length; start += 1) {
    let candidate = ''
    for (let end = start; end < words.length && candidate.length <= compactTarget.length; end += 1) {
      candidate += words[end]
      if (candidate === compactTarget) return true
    }
  }
  return false
}

function isValidTarget(target: ApplicationTargetDescriptor): boolean {
  return Boolean(target.id.trim() && target.displayName.trim() && (target.launchable || target.running))
}

function normalizeName(value: string): string {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase('en-US')
    .replace(/\p{Cf}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}
