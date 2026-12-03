// The graph model for graph view: notes, unresolved targets and (optionally) tags and attachments
// as nodes; links and tag uses as edges. Layout belongs to the view.
import type { LinkIndex } from './link-index'
import { isNote, linkName } from './paths'

export type GraphNodeKind = 'note' | 'attachment' | 'unresolved' | 'tag'

export interface GraphNode {
  /** A vault path, `unresolved:<target>` or `tag:<tag>`. */
  id: string
  kind: GraphNodeKind
  label: string
  /** Edges in + out. */
  degree: number
}

export interface GraphEdge {
  source: string
  target: string
  kind: 'link' | 'embed' | 'tag'
  /** Links between the same pair are folded into one edge. */
  count: number
}

export interface GraphModel {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export interface GraphOptions {
  includeUnresolved?: boolean
  includeTags?: boolean
  includeAttachments?: boolean
  /** Drop notes with no edges. */
  hideOrphans?: boolean
  /** Local graph: only nodes within `depth` steps of this path. */
  focus?: string
  depth?: number
}

export function buildGraph(index: LinkIndex, opts: GraphOptions = {}): GraphModel {
  const nodes = new Map<string, GraphNode>()
  const edges = new Map<string, GraphEdge>()
  const node = (id: string, kind: GraphNodeKind, label: string): void => {
    if (!nodes.has(id)) nodes.set(id, { id, kind, label, degree: 0 })
  }
  const edge = (source: string, target: string, kind: GraphEdge['kind']): void => {
    if (source === target) return
    const k = `${source}\u0000${target}\u0000${kind}`
    const e = edges.get(k)
    if (e) e.count++
    else edges.set(k, { source, target, kind, count: 1 })
  }

  for (const p of index.paths()) {
    if (isNote(p)) node(p, 'note', linkName(p))
    else if (opts.includeAttachments) node(p, 'attachment', linkName(p))
  }
  for (const p of index.notes()) {
    for (const r of index.outgoing(p)) {
      if (!r.link.target) continue
      if (r.path === null) {
        if (!opts.includeUnresolved) continue
        const id = `unresolved:${r.link.target.toLowerCase()}`
        node(id, 'unresolved', r.link.target)
        edge(p, id, 'link')
      } else if (nodes.has(r.path)) {
        edge(p, r.path, r.link.embed ? 'embed' : 'link')
      }
    }
    if (opts.includeTags) {
      for (const t of index.parsed(p)?.tags ?? []) {
        const id = `tag:${t.tag.toLowerCase()}`
        node(id, 'tag', `#${t.tag}`)
        edge(p, id, 'tag')
      }
    }
  }

  for (const e of edges.values()) {
    nodes.get(e.source)!.degree++
    nodes.get(e.target)!.degree++
  }

  let keep: Set<string> | null = null
  if (opts.focus && nodes.has(opts.focus)) {
    keep = new Set([opts.focus])
    const adj = new Map<string, string[]>()
    for (const e of edges.values()) {
      adj.set(e.source, [...(adj.get(e.source) ?? []), e.target])
      adj.set(e.target, [...(adj.get(e.target) ?? []), e.source])
    }
    let frontier = [opts.focus]
    for (let d = 0; d < (opts.depth ?? 1); d++) {
      const next: string[] = []
      for (const n of frontier) for (const m of adj.get(n) ?? []) {
          if (keep.has(m)) continue
          keep.add(m)
          next.push(m)
        }
      frontier = next
    }
  }

  const outNodes = [...nodes.values()].filter(
    (n) => (!keep || keep.has(n.id)) && !(opts.hideOrphans && n.degree === 0 && n.id !== opts.focus)
  )
  const ids = new Set(outNodes.map((n) => n.id))
  const outEdges = [...edges.values()].filter((e) => ids.has(e.source) && ids.has(e.target))
  return { nodes: outNodes, edges: outEdges }
}
