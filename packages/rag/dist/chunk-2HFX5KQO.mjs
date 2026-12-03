// src/documents/langchain-shim.ts
var Document = class {
  pageContent;
  metadata;
  id;
  constructor(fields) {
    this.pageContent = fields.pageContent;
    this.metadata = fields.metadata ?? {};
    if (fields.id !== void 0) this.id = fields.id;
  }
};
var BaseDocumentTransformer = class {
  // The splitter passes its constructor fields up; nothing here needs them.
  constructor(_fields) {
  }
};

// ../../node_modules/@langchain/textsplitters/dist/text_splitter.js
var TextSplitter = class extends BaseDocumentTransformer {
  lc_namespace = [
    "langchain",
    "document_transformers",
    "text_splitters"
  ];
  chunkSize = 1e3;
  chunkOverlap = 200;
  keepSeparator = false;
  lengthFunction;
  constructor(fields) {
    super(fields);
    this.chunkSize = fields?.chunkSize ?? this.chunkSize;
    this.chunkOverlap = fields?.chunkOverlap ?? this.chunkOverlap;
    this.keepSeparator = fields?.keepSeparator ?? this.keepSeparator;
    this.lengthFunction = fields?.lengthFunction ?? ((text) => text.length);
    if (this.chunkOverlap >= this.chunkSize) throw new Error("Cannot have chunkOverlap >= chunkSize");
  }
  async transformDocuments(documents, chunkHeaderOptions = {}) {
    return this.splitDocuments(documents, chunkHeaderOptions);
  }
  splitOnSeparator(text, separator) {
    let splits;
    if (separator) {
      if (this.keepSeparator) {
        const regexEscapedSeparator = separator.replace(/[/\-\\^$*+?.()|[\]{}]/g, "\\$&");
        splits = text.split(new RegExp(`(?=${regexEscapedSeparator})`));
      } else splits = text.split(separator);
    } else splits = text.split("");
    return splits.filter((s) => s !== "");
  }
  async createDocuments(texts, metadatas = [], chunkHeaderOptions = {}) {
    const _metadatas = metadatas.length > 0 ? metadatas : [...Array(texts.length)].map(() => ({}));
    const { chunkHeader = "", chunkOverlapHeader = "(cont'd) ", appendChunkOverlapHeader = false } = chunkHeaderOptions;
    const documents = new Array();
    for (let i = 0; i < texts.length; i += 1) {
      const text = texts[i];
      let lineCounterIndex = 1;
      let prevChunk = null;
      let indexPrevChunk = -1;
      for (const chunk of await this.splitText(text)) {
        let pageContent = chunkHeader;
        const indexChunk = text.indexOf(chunk, indexPrevChunk + 1);
        if (prevChunk === null) {
          const newLinesBeforeFirstChunk = this.numberOfNewLines(text, 0, indexChunk);
          lineCounterIndex += newLinesBeforeFirstChunk;
        } else {
          const indexEndPrevChunk = indexPrevChunk + prevChunk.length;
          if (indexEndPrevChunk < indexChunk) {
            const numberOfIntermediateNewLines = this.numberOfNewLines(text, indexEndPrevChunk, indexChunk);
            lineCounterIndex += numberOfIntermediateNewLines;
          } else if (indexEndPrevChunk > indexChunk) {
            const numberOfIntermediateNewLines = this.numberOfNewLines(text, indexChunk, indexEndPrevChunk);
            lineCounterIndex -= numberOfIntermediateNewLines;
          }
          if (appendChunkOverlapHeader) pageContent += chunkOverlapHeader;
        }
        const newLinesCount = this.numberOfNewLines(chunk);
        const loc = _metadatas[i].loc && typeof _metadatas[i].loc === "object" ? { ..._metadatas[i].loc } : {};
        loc.lines = {
          from: lineCounterIndex,
          to: lineCounterIndex + newLinesCount
        };
        const metadataWithLinesNumber = {
          ..._metadatas[i],
          loc
        };
        pageContent += chunk;
        documents.push(new Document({
          pageContent,
          metadata: metadataWithLinesNumber
        }));
        lineCounterIndex += newLinesCount;
        prevChunk = chunk;
        indexPrevChunk = indexChunk;
      }
    }
    return documents;
  }
  numberOfNewLines(text, start, end) {
    return (text.slice(start, end).match(/\n/g) || []).length;
  }
  async splitDocuments(documents, chunkHeaderOptions = {}) {
    const selectedDocuments = documents.filter((doc) => doc.pageContent !== void 0);
    const texts = selectedDocuments.map((doc) => doc.pageContent);
    const metadatas = selectedDocuments.map((doc) => doc.metadata);
    return this.createDocuments(texts, metadatas, chunkHeaderOptions);
  }
  joinDocs(docs, separator) {
    const text = docs.join(separator).trim();
    return text === "" ? null : text;
  }
  async mergeSplits(splits, separator) {
    const docs = [];
    const currentDoc = [];
    let total = 0;
    for (const d of splits) {
      const _len = await this.lengthFunction(d);
      if (total + _len + currentDoc.length * separator.length > this.chunkSize) {
        if (total > this.chunkSize) console.warn(`Created a chunk of size ${total}, +
which is longer than the specified ${this.chunkSize}`);
        if (currentDoc.length > 0) {
          const doc2 = this.joinDocs(currentDoc, separator);
          if (doc2 !== null) docs.push(doc2);
          while (total > this.chunkOverlap || total + _len + currentDoc.length * separator.length > this.chunkSize && total > 0) {
            total -= await this.lengthFunction(currentDoc[0]);
            currentDoc.shift();
          }
        }
      }
      currentDoc.push(d);
      total += _len;
    }
    const doc = this.joinDocs(currentDoc, separator);
    if (doc !== null) docs.push(doc);
    return docs;
  }
};
var RecursiveCharacterTextSplitter = class RecursiveCharacterTextSplitter2 extends TextSplitter {
  static lc_name() {
    return "RecursiveCharacterTextSplitter";
  }
  separators = [
    "\n\n",
    "\n",
    " ",
    ""
  ];
  constructor(fields) {
    super(fields);
    this.separators = fields?.separators ?? this.separators;
    this.keepSeparator = fields?.keepSeparator ?? true;
  }
  async _splitText(text, separators) {
    const finalChunks = [];
    let separator = separators[separators.length - 1];
    let newSeparators;
    for (let i = 0; i < separators.length; i += 1) {
      const s = separators[i];
      if (s === "") {
        separator = s;
        break;
      }
      if (text.includes(s)) {
        separator = s;
        newSeparators = separators.slice(i + 1);
        break;
      }
    }
    const splits = this.splitOnSeparator(text, separator);
    let goodSplits = [];
    const _separator = this.keepSeparator ? "" : separator;
    for (const s of splits) if (await this.lengthFunction(s) < this.chunkSize) goodSplits.push(s);
    else {
      if (goodSplits.length) {
        const mergedText = await this.mergeSplits(goodSplits, _separator);
        finalChunks.push(...mergedText);
        goodSplits = [];
      }
      if (!newSeparators) finalChunks.push(s);
      else {
        const otherInfo = await this._splitText(s, newSeparators);
        finalChunks.push(...otherInfo);
      }
    }
    if (goodSplits.length) {
      const mergedText = await this.mergeSplits(goodSplits, _separator);
      finalChunks.push(...mergedText);
    }
    return finalChunks;
  }
  async splitText(text) {
    return this._splitText(text, this.separators);
  }
  static fromLanguage(language, options) {
    return new RecursiveCharacterTextSplitter2({
      ...options,
      separators: RecursiveCharacterTextSplitter2.getSeparatorsForLanguage(language)
    });
  }
  static getSeparatorsForLanguage(language) {
    if (language === "cpp") return [
      "\nclass ",
      "\nvoid ",
      "\nint ",
      "\nfloat ",
      "\ndouble ",
      "\nif ",
      "\nfor ",
      "\nwhile ",
      "\nswitch ",
      "\ncase ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "go") return [
      "\nfunc ",
      "\nvar ",
      "\nconst ",
      "\ntype ",
      "\nif ",
      "\nfor ",
      "\nswitch ",
      "\ncase ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "java") return [
      "\nclass ",
      "\npublic ",
      "\nprotected ",
      "\nprivate ",
      "\nstatic ",
      "\nif ",
      "\nfor ",
      "\nwhile ",
      "\nswitch ",
      "\ncase ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "js") return [
      "\nfunction ",
      "\nconst ",
      "\nlet ",
      "\nvar ",
      "\nclass ",
      "\nif ",
      "\nfor ",
      "\nwhile ",
      "\nswitch ",
      "\ncase ",
      "\ndefault ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "php") return [
      "\nfunction ",
      "\nclass ",
      "\nif ",
      "\nforeach ",
      "\nwhile ",
      "\ndo ",
      "\nswitch ",
      "\ncase ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "proto") return [
      "\nmessage ",
      "\nservice ",
      "\nenum ",
      "\noption ",
      "\nimport ",
      "\nsyntax ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "python") return [
      "\nclass ",
      "\ndef ",
      "\n	def ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "rst") return [
      "\n===\n",
      "\n---\n",
      "\n***\n",
      "\n.. ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "ruby") return [
      "\ndef ",
      "\nclass ",
      "\nif ",
      "\nunless ",
      "\nwhile ",
      "\nfor ",
      "\ndo ",
      "\nbegin ",
      "\nrescue ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "rust") return [
      "\nfn ",
      "\nconst ",
      "\nlet ",
      "\nif ",
      "\nwhile ",
      "\nfor ",
      "\nloop ",
      "\nmatch ",
      "\nconst ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "scala") return [
      "\nclass ",
      "\nobject ",
      "\ndef ",
      "\nval ",
      "\nvar ",
      "\nif ",
      "\nfor ",
      "\nwhile ",
      "\nmatch ",
      "\ncase ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "swift") return [
      "\nfunc ",
      "\nclass ",
      "\nstruct ",
      "\nenum ",
      "\nif ",
      "\nfor ",
      "\nwhile ",
      "\ndo ",
      "\nswitch ",
      "\ncase ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "markdown") return [
      "\n## ",
      "\n### ",
      "\n#### ",
      "\n##### ",
      "\n###### ",
      "```\n\n",
      "\n\n***\n\n",
      "\n\n---\n\n",
      "\n\n___\n\n",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "latex") return [
      "\n\\chapter{",
      "\n\\section{",
      "\n\\subsection{",
      "\n\\subsubsection{",
      "\n\\begin{enumerate}",
      "\n\\begin{itemize}",
      "\n\\begin{description}",
      "\n\\begin{list}",
      "\n\\begin{quote}",
      "\n\\begin{quotation}",
      "\n\\begin{verse}",
      "\n\\begin{verbatim}",
      "\n\\begin{align}",
      "$$",
      "$",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else if (language === "html") return [
      "<body>",
      "<div>",
      "<p>",
      "<br>",
      "<li>",
      "<h1>",
      "<h2>",
      "<h3>",
      "<h4>",
      "<h5>",
      "<h6>",
      "<span>",
      "<table>",
      "<tr>",
      "<td>",
      "<th>",
      "<ul>",
      "<ol>",
      "<header>",
      "<footer>",
      "<nav>",
      "<head>",
      "<style>",
      "<script>",
      "<meta>",
      "<title>",
      " ",
      ""
    ];
    else if (language === "sol") return [
      "\npragma ",
      "\nusing ",
      "\ncontract ",
      "\ninterface ",
      "\nlibrary ",
      "\nconstructor ",
      "\ntype ",
      "\nfunction ",
      "\nevent ",
      "\nmodifier ",
      "\nerror ",
      "\nstruct ",
      "\nenum ",
      "\nif ",
      "\nfor ",
      "\nwhile ",
      "\ndo while ",
      "\nassembly ",
      "\n\n",
      "\n",
      " ",
      ""
    ];
    else throw new Error(`Language ${language} is not supported.`);
  }
};
var MarkdownTextSplitter = class extends RecursiveCharacterTextSplitter {
  constructor(fields) {
    super({
      ...fields,
      separators: RecursiveCharacterTextSplitter.getSeparatorsForLanguage("markdown")
    });
  }
};

// src/documents/split.ts
var CHUNK_CHARS = 900;
var CHUNK_OVERLAP = 150;
var MIN_CHUNK_CHARS = 40;
var CJK = /[\p{Script=Han}\p{Script_Extensions=Hiragana}\p{Script_Extensions=Katakana}\p{Script=Hangul}]/u;
function estimateTokens(text) {
  let units = 0;
  for (const ch of text) units += CJK.test(ch) ? 8 : 3;
  return Math.ceil(units / 12);
}
var HEADING = /^(#{1,6}\s+\S.*|(chapter|book|part|section|canto|article|schedule|annex(ure)?|appendix|clause)\s+[\p{L}\p{N}.-]+.*|[\p{Lu}\p{N}][\p{Lu}\p{N}\s.,:'’&-]{2,60})$/iu;
function headingOf(line) {
  const text = line.trim();
  if (text.length < 3 || text.length > 80 || /[.!?;]$/.test(text)) return null;
  if (!HEADING.test(text)) return null;
  if (!/\p{L}{3,}/u.test(text)) return null;
  return text.replace(/^#+\s*/, "");
}
function lastHeading(text, current) {
  let heading = current;
  for (const line of text.split("\n")) heading = headingOf(line) ?? heading;
  return heading;
}
function makeSplitter(kind) {
  const options = { chunkSize: CHUNK_CHARS, chunkOverlap: CHUNK_OVERLAP };
  return kind === "markdown" ? new MarkdownTextSplitter(options) : new RecursiveCharacterTextSplitter(options);
}
function contextualHeader(name, chunk) {
  const where = chunk.label ?? `p. ${chunk.page}`;
  return [name, chunk.heading, where].filter(Boolean).join(" \u203A ");
}
function indexedText(name, chunk) {
  return `${contextualHeader(name, chunk)}
${chunk.text}`;
}
async function splitPages(documentId, kind, pages, startPosition = 0, heading) {
  const splitter = makeSplitter(kind);
  const chunks = [];
  let position = startPosition;
  let current = heading;
  for (const page of pages) {
    const text = page.text.trim();
    if (!text) continue;
    const pieces = text.length <= CHUNK_CHARS ? [text] : await splitter.splitText(text);
    let offsetHeading = current;
    for (const piece of pieces) {
      const body = piece.trim();
      if (body.length < MIN_CHUNK_CHARS && chunks.length && chunks[chunks.length - 1].page === page.page) {
        const previous = chunks[chunks.length - 1];
        previous.text = `${previous.text}
${body}`;
        previous.tokens = estimateTokens(previous.text);
        continue;
      }
      if (!body) continue;
      offsetHeading = headingOf(body.split("\n", 1)[0]) ?? offsetHeading;
      chunks.push({
        documentId,
        position: position++,
        page: page.page,
        ...page.label ? { label: page.label } : {},
        ...offsetHeading ? { heading: offsetHeading } : {},
        text: body,
        tokens: estimateTokens(body)
      });
      offsetHeading = lastHeading(body, offsetHeading);
    }
    current = lastHeading(text, current);
  }
  return { chunks, heading: current };
}

// src/documents/broad.ts
var STOPWORDS = new Set(
  "the a an and or but of to in on at by for with from into onto about above after again also are was were be been being is it its this that these those there here what whats which who whom whose when where why how do does did doing done can could would should will shall may might must have has had having not no yes you your yours me my mine we our us they them their he him his she her i am so if then than too very just only any all some each more most other such please tell give show explain say said file document doc pdf attached attachment page pages one two \u0939\u0948 \u0939\u0948\u0902 \u0925\u093E \u0925\u0947 \u0925\u0940 \u0915\u094D\u092F\u093E \u092F\u0939 \u092F\u0947 \u0935\u0939 \u0935\u0947 \u092E\u0947\u0902 \u0915\u093E \u0915\u0940 \u0915\u0947 \u0915\u094B \u0914\u0930 \u0938\u0947 \u0907\u0938 \u0909\u0938 \u092A\u0930 \u092D\u0940 \u0924\u094B \u0939\u0940 \u0915\u093F \u090F\u0915 \u0932\u093F\u090F \u0915\u0930 \u0915\u0930\u0947\u0902 \u092C\u0924\u093E\u0913 \u092C\u0924\u093E\u0907\u090F \u0938\u092E\u091D\u093E\u0913".split(/\s+/)
);
function contentTerms(text) {
  return [
    ...new Set(
      text.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((word) => [...word].length >= 3 && !STOPWORDS.has(word))
    )
  ];
}
var OVERVIEW = /\b(summar(y|ise|ize|ies)|overview|tl;?dr|gist|outline|recap|synopsis|main (points|ideas|themes)|key (points|takeaways|ideas|themes)|what('?s| is) (this|it|the (document|file|pdf|book|paper)) about|what('?s| is) happening|what happens|walk me through|explain (this|it|the (document|file|pdf|book|paper)))\b|सारांश|मुख्य बिंदु|सार/iu;
function isBroadQuestion(question) {
  return OVERVIEW.test(question) || contentTerms(question).length === 0;
}

// src/retrieval/rank.ts
var RRF_K60 = 60;
function fuseLists(lists, key, k = RRF_K60) {
  const fused = /* @__PURE__ */ new Map();
  for (const list of lists) {
    const weight = list.weight ?? 1;
    if (!weight) continue;
    list.items.forEach((item, index) => {
      const id = key(item);
      const entry = fused.get(id) ?? { item, score: 0 };
      entry.score += weight / (k + index + 1);
      fused.set(id, entry);
    });
  }
  return [...fused.values()].sort((a, b) => b.score - a.score);
}
function recencyOf(ts, now) {
  if (!ts) return 0.5;
  const days = Math.max(0, (now - ts) / 864e5);
  return Math.max(0.1, Math.min(1, 1 - days / 365));
}
function temporalProximity(ts, window) {
  if (!window || !ts) return 0.5;
  const mid = (window.start + window.end) / 2;
  const half = Math.max(1, (window.end - window.start) / 2);
  return 1 - Math.min(Math.abs(ts - mid) / half, 1);
}
function combinedScore(input) {
  const factor = (value, weight) => 1 + weight * ((value ?? 0.5) - 0.5);
  return input.relevance * factor(input.recency, 0.2) * factor(input.temporal, 0.2) * factor(input.evidence, 0.1);
}
function rankSeed(rank, count) {
  return count > 1 ? 1 - 0.9 * rank / (count - 1) : 1;
}
function wordSet(text) {
  return new Set(text.toLowerCase().normalize("NFC").split(/[^\p{L}\p{M}\p{N}]+/u).filter((word) => word.length > 1));
}
function setJaccard(left, right) {
  if (!left.size || !right.size) return 0;
  let shared = 0;
  for (const word of left) if (right.has(word)) shared++;
  return shared / (left.size + right.size - shared);
}
function jaccard(a, b) {
  return setJaccard(wordSet(a), wordSet(b));
}
function mmr(items, relevance, similarity, limit, lambda = 0.7) {
  const pool = [...items];
  const picked = [];
  while (pool.length && picked.length < limit) {
    let best = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const candidate = pool[i];
      const redundancy = picked.length ? Math.max(...picked.map((chosen) => similarity(candidate, chosen))) : 0;
      const score = lambda * relevance(candidate) - (1 - lambda) * redundancy;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    picked.push(pool.splice(best, 1)[0]);
  }
  return picked;
}
function fillByBudget(items, tokens, budget) {
  const kept = [];
  let used = 0;
  for (const item of items) {
    const cost = tokens(item);
    if (used + cost > budget && kept.length) continue;
    kept.push(item);
    used += cost;
  }
  return kept;
}

export {
  CHUNK_CHARS,
  CHUNK_OVERLAP,
  estimateTokens,
  contextualHeader,
  indexedText,
  splitPages,
  STOPWORDS,
  contentTerms,
  isBroadQuestion,
  RRF_K60,
  fuseLists,
  recencyOf,
  temporalProximity,
  combinedScore,
  rankSeed,
  wordSet,
  setJaccard,
  jaccard,
  mmr,
  fillByBudget
};
