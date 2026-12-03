// A rewrite that keeps the main verb but drops its auxiliary changes the tense: "the team has
// shipped the fix" becomes "the team shipped the fix". Small models do this even when told not to,
// so the modes that keep the writer's sentences put the auxiliary back here, locally. Pure.

const AUXILIARIES = 'has|have|had|will|would|shall'
/** Words after an auxiliary that are not its main verb ("has not", "have the", "will be"). */
const NOT_A_VERB = new Set(['not', 'never', 'the', 'and', 'any', 'all', 'been', 'its', 'our', 'your', 'their', 'this', 'that', 'some', 'one', 'two'])

/** The modes that keep the writer's tense. Persuasive, Tone, Expand and Structure may recast it. */
const KEEPS_TENSE = new Set(['improve', 'simplify', 'shorten', 'fix-grammar'])

export function keepsTense(action: string): boolean {
  return KEEPS_TENSE.has(action)
}

const count = (text: string, re: RegExp): number => text.match(re)?.length ?? 0

/**
 * Put back an auxiliary the rewrite dropped in front of an unchanged main verb ("shipped" →
 * "has shipped"). Only when it is unambiguous: the source always uses that verb behind that
 * auxiliary (never bare), and the rewrite has the verb bare exactly as many times as it lost the
 * pair. Returns the text and what was restored, for the host's log.
 */
export function restoreAuxiliaries(source: string, output: string): { text: string; restored: string[] } {
  const restored: string[] = []
  let text = output
  const pairs = new Map<string, { aux: string; verb: string }>()
  for (const m of source.matchAll(new RegExp(`\\b(${AUXILIARIES})\\s+([a-z]{3,})\\b`, 'gi'))) {
    const verb = (m[2] as string).toLowerCase()
    if (!NOT_A_VERB.has(verb)) pairs.set(`${(m[1] as string).toLowerCase()} ${verb}`, { aux: (m[1] as string).toLowerCase(), verb })
  }
  for (const { aux, verb } of pairs.values()) {
    const pairRe = new RegExp(`\\b${aux}\\s+${verb}\\b`, 'gi')
    const verbRe = new RegExp(`\\b${verb}\\b`, 'gi')
    const inSource = count(source, pairRe)
    if (count(source, verbRe) !== inSource) continue // the writer also uses it bare
    const lost = inSource - count(text, pairRe)
    if (lost <= 0 || count(text, verbRe) - count(text, pairRe) !== lost) continue
    // Already behind an auxiliary, maybe with an adverb between ("has already shipped").
    const behindAux = new RegExp(`\\b(?:${AUXILIARIES})\\s+(?:(?:\\w+ly|already|just|not|never|also|since)\\s+)?$`, 'i')
    text = text.replace(verbRe, (word: string, offset: number, whole: string) => {
      if (behindAux.test(whole.slice(0, offset))) return word
      restored.push(`${aux} ${verb}`)
      return `${aux} ${word}`
    })
  }
  return { text, restored }
}
