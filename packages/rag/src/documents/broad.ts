// Is the question about the whole document ("whats happening in this?", "summarize it") rather than
// a specific fact? Top-k retrieval cannot answer those; they get the document map instead. Pure.

export const STOPWORDS = new Set(
  (
    'the a an and or but of to in on at by for with from into onto about above after again also are was were be been being ' +
    'is it its this that these those there here what whats which who whom whose when where why how do does did doing done ' +
    'can could would should will shall may might must have has had having not no yes you your yours me my mine we our us ' +
    'they them their he him his she her i am so if then than too very just only any all some each more most other such ' +
    'please tell give show explain say said file document doc pdf attached attachment page pages one two ' +
    // Hindi function words
    'है हैं था थे थी क्या यह ये वह वे में का की के को और से इस उस पर भी तो ही कि एक लिए कर करें बताओ बताइए समझाओ'
  ).split(/\s+/)
);

/** Words that carry meaning: letters or digits, at least 3 long, not a stop-word. */
export function contentTerms(text: string): string[] {
  return [
    ...new Set(
      text
        .toLowerCase()
        .split(/[^\p{L}\p{M}\p{N}]+/u)
        .filter((word) => [...word].length >= 3 && !STOPWORDS.has(word))
    ),
  ];
}

const OVERVIEW =
  /\b(summar(y|ise|ize|ies)|overview|tl;?dr|gist|outline|recap|synopsis|main (points|ideas|themes)|key (points|takeaways|ideas|themes)|what('?s| is) (this|it|the (document|file|pdf|book|paper)) about|what('?s| is) happening|what happens|walk me through|explain (this|it|the (document|file|pdf|book|paper)))\b|सारांश|मुख्य बिंदु|सार/iu;

export function isBroadQuestion(question: string): boolean {
  return OVERVIEW.test(question) || contentTerms(question).length === 0;
}
