// Is this English? Rules and spelling are English-only at launch; on anything else Scribe stays
// silent rather than wrong. A cheap heuristic: the script, then the share of common English
// function words. Pure.

const EN_FUNCTION_WORDS = new Set(
  (
    'the a an and or but if of to in on at for with from by as is are was were be been being am ' +
    'i you he she it we they me him her us them my your his its our their this that these those ' +
    'not no do does did have has had will would can could should shall may might must there here ' +
    'what which who when where why how all any some so than then too very just also about into ' +
    'up out over after before because while yes ok okay hi hey thanks please'
  ).split(' ')
)

/** Words that are function words in another Latin-script language and rarely English. */
const NON_EN_FUNCTION_WORDS = new Set(
  (
    'le la les des du un une est et pas pour dans qui que avec sur ce cette mais ' + // fr
    'der die das und ist nicht ein eine ich du wir sie mit auf für von zu den dem ' + // de
    'el los las del una es por para con como pero más muy esta este ' + // es
    'il della di che è non per una sono gli ' + // it
    'o os da do em um uma não com mais ' + // pt
    'het een en van ik je niet dat zijn op ' + // nl
    'och att jag det är inte på ' + // sv
    'ya na ki hai kya nahi aur mein ' // romanised hi/ur
  ).split(' ')
)

const WORD_RE = /\p{L}+(?:['’]\p{L}+)?/gu

/**
 * 'en' when the text reads as English (or is too short to tell and uses the Latin script),
 * null otherwise.
 */
export function detectLanguage(text: string): 'en' | null {
  const letters = text.match(/\p{L}/gu)
  if (!letters || letters.length === 0) return 'en'
  const latin = letters.filter((c) => /\p{Script=Latin}/u.test(c)).length
  if (latin / letters.length < 0.8) return null

  const words = (text.match(WORD_RE) ?? []).map((w) => w.toLowerCase())
  if (words.length < 4) return 'en'
  let en = 0
  let other = 0
  for (const w of words) {
    if (EN_FUNCTION_WORDS.has(w)) en++
    else if (NON_EN_FUNCTION_WORDS.has(w)) other++
  }
  // Too few function words either way (a list of names, a heading): treat as English.
  if (en + other < 2) return 'en'
  if (other > en) return null
  // Accented letters are rare in English; many of them point to another language.
  const accented = letters.filter((c) => /[À-ÖØ-öø-ÿĀ-ž]/.test(c)).length
  if (accented / letters.length > 0.03 && other > 0) return null
  return 'en'
}
