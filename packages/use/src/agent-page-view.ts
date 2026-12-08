/**
 * The ranked page view (contract v2 candidate): the request's AX block cut to a character budget,
 * keeping the lines that matter for the current step. A line-for-line port of OGAD
 * scripts/action-data/train/pageview.py (training data) and pageview_server.py (two-stage ranking);
 * the training views and the app's views must match, so change the three together.
 *
 * Selection: a round-robin of four streams without duplicates (ranker order for the [>] step line,
 * BM25 order for goal + step, input-role lines, icon-only controls); [active] lines first and each
 * ranked line followed by its parent's small subtree; then lines in rank order with their ancestors
 * while the text fits; output in page order between the snapshot header and its closing fence.
 * The host scores lines with the fine-tuned cross-encoder (a port: it runs the model).
 */
import { compactSnapshot } from './agent-contract'

const REF = /\[ref=([^\]]+)\]/
const TREE = /^\s*- /
// Every control a form is filled with, radios and checkboxes too (25 Nov: the seat grid is radios, and
// the cut kept 17 of 36 seats, the aisle seats among those dropped).
const INPUT_ROLE = /^\s*- '?(textbox|searchbox|combobox|button|radio|checkbox|spinbutton|switch|slider)\b/
const NOISE = /\s*\[(ref|cursor|active|level|checked|expanded|selected|pressed|disabled)[^\]]*\]/g
const GLYPH_CTRL = /^\s*- '?(link|button|generic|img|menuitem|tab)\b(?: "([^"]*)")?.*\[ref=[^\]]+\](?: \[cursor=pointer\])?:?\s*(.*)$/
const TOKEN = /[a-z0-9]+/g
const STOP = new Set(
  'the a an to of in on for and or is be by with this that it at as from open click type find tell what which page then into'.split(' ')
)
/** The note the 18k cut puts first; the training views kept it, so the app adds it the same way. */
const SHORTENED_NOTE = '[Snapshot shortened. Lines about the goal, controls and their labels retained.]'
const OLD_CUT_CHARS = 18_000
/**
 * A page this short is shown whole: about 4k tokens, read in well under a second, and a cut only
 * loses controls the step needs. The full page is the view the older training rows had (fullPageAx).
 */
const WHOLE_PAGE_CHARS = 16_000

/** Scores each unit (one per AX line) for the query: higher is more relevant. */
export type PageLineScorer = (query: string, units: readonly string[]) => Promise<readonly number[]>

function toks(text: string): string[] {
  return (text.toLowerCase().match(TOKEN) ?? []).filter((token) => !STOP.has(token))
}

function clean(line: string): string {
  let text = line.replace(NOISE, '').trim()
  text = text.replace(/^- /, '').replace(/["']/g, '')
  return text.replace(/\s+/g, ' ').replace(/^[: ]+|[: ]+$/g, '')
}

interface ParsedRequest {
  goal: string
  step: string
  prefix: string
  header: string[]
  tail: string[]
  tree: string[]
  parent: number[]
  children: number[][]
  units: string[]
}

function parse(request: string): ParsedRequest | null {
  const goal = (/^GOAL: (.*)$/m.exec(request)?.[1] ?? '').trim()
  const stepLine = /^\[>\](.*)$/m.exec(request)?.[1]
  const step = stepLine !== undefined ? stepLine.trimStart().replace(/^\d+/, '').trim() : ''
  const at = request.indexOf('\nAX:\n')
  if (at < 0) return null
  const prefix = request.slice(0, at + 5)
  const lines = request.slice(at + 5).split('\n')
  let start = lines.findIndex((line) => line.startsWith('```yaml')) + 1
  if (start <= 0) start = 0
  let end = lines.length
  for (let i = lines.length - 1; i >= start; i -= 1) {
    if (lines[i]?.startsWith('```')) {
      end = i
      break
    }
  }
  const tree = lines.slice(start, end)
  const parent = new Array<number>(tree.length).fill(-1)
  const stack: [number, number][] = []
  tree.forEach((line, i) => {
    if (!line.trim()) return
    const indent = line.length - line.trimStart().length
    while (stack.length && (stack[stack.length - 1]?.[1] ?? -1) >= indent) stack.pop()
    parent[i] = stack.length ? (stack[stack.length - 1]?.[0] ?? -1) : -1
    if (TREE.test(line)) stack.push([i, indent])
  })
  const children: number[][] = tree.map(() => [])
  parent.forEach((p, i) => {
    if (p >= 0) children[p]?.push(i)
  })
  const descText = (i: number, budget = 160): string => {
    const out: string[] = []
    const todo = [...(children[i] ?? [])].reverse()
    while (todo.length && out.reduce((n, s) => n + s.length, 0) < budget) {
      const j = todo.pop() as number
      const c = clean(tree[j] ?? '')
      if (c) out.push(c)
      todo.push(...[...(children[j] ?? [])].reverse())
    }
    return out.join(' ').slice(0, budget)
  }
  const units = tree.map((line, i) => {
    const c = clean(line)
    const afterDash = line.includes('- ') ? (line.replace(NOISE, '').split('- ').slice(1).join('- ')) : ''
    const named = line.includes('"') || /:\s*\S/.test(afterDash)
    const extra =
      REF.test(line) && !named
        ? descText(i)
        : (children[i] ?? [])
            .filter((j) => !REF.test(tree[j] ?? ''))
            .map((j) => clean(tree[j] ?? ''))
            .join(' ')
            .slice(0, 160)
    return extra ? `${c} ${extra}`.trim() : c
  })
  return { goal, step, prefix, header: lines.slice(0, start), tail: lines.slice(end), tree, parent, children, units }
}

function isGlyph(line: string): boolean {
  const m = GLYPH_CTRL.exec(line)
  if (!m || (!line.includes('cursor=pointer') && !/^\s*- (link|button)/.test(line))) return false
  return !/[A-Za-z0-9]/.test(`${m[2] ?? ''}${m[3] ?? ''}`)
}

function roundRobin(...orders: readonly number[][]): number[] {
  const out: number[] = []
  const seen = new Set<number>()
  const positions = orders.map(() => 0)
  let alive = true
  while (alive) {
    alive = false
    orders.forEach((order, k) => {
      while ((positions[k] ?? 0) < order.length) {
        const x = order[positions[k] ?? 0] as number
        positions[k] = (positions[k] ?? 0) + 1
        if (!seen.has(x)) {
          seen.add(x)
          out.push(x)
          alive = true
          break
        }
      }
    })
  }
  return out
}

function expand(r: ParsedRequest, order: readonly number[], maxSub = 12): number[] {
  const subtree = (p: number): number[] | null => {
    const out: number[] = []
    const todo = [p]
    while (todo.length && out.length <= maxSub) {
      const j = todo.pop() as number
      out.push(j)
      todo.push(...[...(r.children[j] ?? [])].reverse())
    }
    return out.length <= maxSub ? out : null
  }
  const res: number[] = []
  const seen = new Set<number>()
  const add = (i: number): void => {
    if (!seen.has(i)) {
      seen.add(i)
      res.push(i)
    }
  }
  r.tree.forEach((line, i) => {
    if (line.includes('[active]') && line.includes('[ref=')) add(i)
  })
  for (const i of order) {
    add(i)
    const p = r.parent[i] ?? -1
    if (p >= 0) {
      const sub = subtree(p)
      if (sub) for (const j of [...sub].sort((a, b) => a - b)) add(j)
    }
  }
  return res
}

function selectBudget(r: ParsedRequest, order: readonly number[], budget: number): Set<number> {
  let used = r.prefix.length + [...r.header, ...r.tail].reduce((n, line) => n + line.length + 1, 0)
  const picked = new Set<number>()
  for (const i of order) {
    if (picked.has(i)) continue
    const chain: number[] = []
    let j = i
    while (j >= 0 && !picked.has(j)) {
      chain.push(j)
      j = r.parent[j] ?? -1
    }
    const cost = chain.reduce((n, k) => n + (r.tree[k]?.length ?? 0) + 1, 0)
    if (used + cost > budget + r.prefix.length) continue
    for (const k of chain) picked.add(k)
    used += cost
  }
  return picked
}

/** BM25 (Okapi, k1 1.5, b 0.75), as rank_bm25 scores it. */
function bm25(docs: readonly string[][], query: readonly string[]): number[] {
  const n = docs.length
  const avg = docs.reduce((s, d) => s + d.length, 0) / Math.max(n, 1)
  const df = new Map<string, number>()
  for (const doc of docs) for (const token of new Set(doc)) df.set(token, (df.get(token) ?? 0) + 1)
  let idfSum = 0
  const idf = new Map<string, number>()
  for (const [token, f] of df) {
    const value = Math.log(n - f + 0.5) - Math.log(f + 0.5)
    idf.set(token, value)
    idfSum += value
  }
  const floor = 0.25 * (idfSum / Math.max(idf.size, 1))
  for (const [token, value] of idf) if (value < 0) idf.set(token, floor)
  return docs.map((doc) => {
    const tf = new Map<string, number>()
    for (const token of doc) tf.set(token, (tf.get(token) ?? 0) + 1)
    let score = 0
    for (const token of query) {
      const f = tf.get(token) ?? 0
      if (!f) continue
      score += (idf.get(token) ?? 0) * ((f * 2.5) / (f + 1.5 * (0.25 + (0.75 * doc.length) / avg)))
    }
    return score
  })
}

const descending = (scores: readonly number[]): number[] =>
  scores.map((_, i) => i).sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0) || a - b)

/**
 * The full page in the request format: the compact snapshot with no length cut, with the 18k cut's
 * note first when the page is longer than that cut (as the training rows had it).
 */
export function fullPageAx(snapshot: string): string {
  const compact = compactSnapshot(snapshot)
  return compact.length > OLD_CUT_CHARS ? `${SHORTENED_NOTE}\n${compact}` : compact
}

/**
 * The request with its AX block cut to the ranked view. `request` carries the full page as AX
 * (fullPageAx). Two stages keep a long page fast: BM25 picks the top candidates, plus every input,
 * icon-only control and [active] line; only those go to the scorer.
 */
export async function rankedPageView(
  request: string,
  scorer: PageLineScorer,
  { budget = 4_000, candidates = 300 }: { budget?: number; candidates?: number } = {}
): Promise<string> {
  const r = parse(request)
  if (!r || !r.tree.length) return request
  if (r.tree.reduce((n, line) => n + line.length + 1, 0) <= WHOLE_PAGE_CHARS) return request
  const bmScores = bm25(r.units.map((u) => (toks(u).length ? toks(u) : ['_'])), toks(`${r.goal} ${r.step}`))
  const bmOrder = descending(bmScores)
  const pool = new Set(bmOrder.slice(0, candidates))
  r.tree.forEach((line, i) => {
    if ((INPUT_ROLE.test(line) && REF.test(line)) || isGlyph(line) || (line.includes('[active]') && line.includes('[ref=')))
      pool.add(i)
  })
  const ids = [...pool].sort((a, b) => a - b)
  const modelScores = new Array<number>(r.tree.length).fill(-1e9)
  if (ids.length) {
    const scored = await scorer(r.step || r.goal, ids.map((i) => r.units[i] || '-'))
    ids.forEach((i, k) => {
      modelScores[i] = scored[k] ?? -1e9
    })
  }
  const modelOrder = descending(modelScores)
  const inputs = modelOrder.filter((i) => INPUT_ROLE.test(r.tree[i] ?? '') && REF.test(r.tree[i] ?? ''))
  const glyphs = modelOrder.filter((i) => isGlyph(r.tree[i] ?? ''))
  const picked = selectBudget(r, expand(r, roundRobin(modelOrder, bmOrder, inputs, glyphs)), budget)
  const body = [...picked].sort((a, b) => a - b).map((i) => r.tree[i] ?? '')
  return r.prefix + [...r.header, ...body, ...r.tail].join('\n')
}
