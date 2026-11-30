import type { SimulationLinkDatum, SimulationNodeDatum } from 'd3-force'
import type { Risk, Transaction } from '../../types/domain'

/*
 * Turns a list of payments (edges) into a graph: nodes, merged links,
 * and clusters (groups of connected nodes). Pure: no drawing, no React.
 */

export type NodeKind = 'account' | 'merchant'

/** One payment from `source` to `target`. */
export type EdgeInput = {
  id: string
  source: string
  sourceKind: NodeKind
  target: string
  targetKind: NodeKind
  amount: number
  risk: Risk
  /** Flagged (live: High/Critical score) or fraud (dataset label). */
  flagged: boolean
  /** Payment type / category, e.g. TRANSFER or es_transportation. */
  label: string
  /** The original live transaction, so it can open in the drawer. */
  tx?: Transaction
}

export type GraphNode = SimulationNodeDatum & {
  id: string
  label: string
  kind: NodeKind
  txCount: number
  volume: number
  flaggedCount: number
  /** Highest risk among its payments. */
  risk: Risk
  cluster: number
  /** Drawn radius (grows with number of connections). */
  r: number
}

export type GraphLink = SimulationLinkDatum<GraphNode> & {
  id: string
  source: string | GraphNode
  target: string | GraphNode
  /** All payments between this pair (parallel payments are merged). */
  edges: EdgeInput[]
  amount: number
  flagged: boolean
  risk: Risk
}

export type Cluster = {
  id: number
  nodeIds: string[]
  flaggedCount: number
  volume: number
  suspicious: boolean
}

export type Graph = {
  nodes: GraphNode[]
  links: GraphLink[]
  /** Suspicious clusters first, then by flagged count and size. */
  clusters: Cluster[]
  /** node id -> neighbouring node ids */
  neighbors: Map<string, Set<string>>
}

export const riskRank: Record<Risk, number> = { Low: 0, Medium: 1, High: 2, Critical: 3 }
const maxRisk = (a: Risk, b: Risk) => (riskRank[b] > riskRank[a] ? b : a)

export function buildGraph(edges: EdgeInput[]): Graph {
  const nodes = new Map<string, GraphNode>()
  const links = new Map<string, GraphLink>()

  const node = (id: string, kind: NodeKind) => {
    let n = nodes.get(id)
    if (!n) {
      n = { id, label: id.replace(/^(acct|merch):/, ''), kind, txCount: 0, volume: 0, flaggedCount: 0, risk: 'Low', cluster: -1, r: 3 }
      nodes.set(id, n)
    }
    return n
  }

  for (const e of edges) {
    if (!e.source || !e.target || e.source === e.target) continue
    for (const n of [node(e.source, e.sourceKind), node(e.target, e.targetKind)]) {
      n.txCount++
      n.volume += e.amount
      if (e.flagged) n.flaggedCount++
      n.risk = maxRisk(n.risk, e.risk)
    }

    // Merge payments between the same pair (either direction) into one link.
    const key = e.source < e.target ? `${e.source}|${e.target}` : `${e.target}|${e.source}`
    const link = links.get(key)
    if (link) {
      link.edges.push(e)
      link.amount += e.amount
      link.flagged ||= e.flagged
      link.risk = maxRisk(link.risk, e.risk)
    } else {
      links.set(key, { id: key, source: e.source, target: e.target, edges: [e], amount: e.amount, flagged: e.flagged, risk: e.risk })
    }
  }

  // Neighbours + union-find to group connected nodes into clusters.
  const neighbors = new Map<string, Set<string>>()
  const parent = new Map<string, string>()
  const find = (x: string): string => {
    let root = x
    while (parent.get(root) !== root) root = parent.get(root)!
    parent.set(x, root)
    return root
  }
  for (const id of nodes.keys()) {
    parent.set(id, id)
    neighbors.set(id, new Set())
  }
  for (const l of links.values()) {
    const s = l.source as string
    const t = l.target as string
    neighbors.get(s)!.add(t)
    neighbors.get(t)!.add(s)
    parent.set(find(s), find(t))
  }

  const groups = new Map<string, string[]>()
  for (const id of nodes.keys()) {
    const root = find(id)
    const list = groups.get(root)
    if (list) list.push(id)
    else groups.set(root, [id])
  }

  const clusters: Cluster[] = [...groups.values()]
    .map((nodeIds) => {
      const members = nodeIds.map((id) => nodes.get(id)!)
      // Each flagged payment touches two nodes, so halve the node sum.
      const flaggedCount = members.reduce((s, n) => s + n.flaggedCount, 0) / 2
      return {
        id: 0,
        nodeIds,
        flaggedCount,
        volume: members.reduce((s, n) => s + n.volume, 0) / 2,
        suspicious: flaggedCount > 0,
      }
    })
    .sort((a, b) => b.flaggedCount - a.flaggedCount || b.nodeIds.length - a.nodeIds.length)
    .map((c, i) => ({ ...c, id: i + 1 }))

  for (const c of clusters) for (const id of c.nodeIds) nodes.get(id)!.cluster = c.id
  for (const n of nodes.values()) n.r = 3 + Math.min(9, Math.sqrt(neighbors.get(n.id)!.size) * 1.6)

  return { nodes: [...nodes.values()], links: [...links.values()], clusters, neighbors }
}
