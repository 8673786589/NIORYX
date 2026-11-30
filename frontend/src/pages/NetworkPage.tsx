import { Maximize2, Minus, Plus, ShieldAlert, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { inr } from '../features/dashboard/metrics'
import { buildGraph, riskRank, type EdgeInput, type GraphNode } from '../features/network/buildGraph'
import { NetworkCanvas, type NetworkCanvasHandle } from '../features/network/NetworkCanvas'
import { edgesFromLive, loadDatasetEdges, sources, type SourceKey } from '../features/network/sources'
import type { Transaction } from '../types/domain'
import { Badge, Button, Card, EmptyState, ErrorState, RiskBadge, Skeleton, cn, focusRing } from '../ui'

// Phones get a smaller, simpler graph (fewer rows to load and draw).
const isPhone = () => window.matchMedia('(max-width: 767px)').matches

type DatasetState = { key: SourceKey; edges: EdgeInput[]; totalRows: number } | null

export default function NetworkPage({
  transactions,
  onSelectTransaction,
}: {
  transactions: Transaction[]
  onSelectTransaction: (t: Transaction) => void
}) {
  const [source, setSource] = useState<SourceKey>('live')
  const [dataset, setDataset] = useState<DatasetState>(null)
  const [datasetError, setDatasetError] = useState<{ key: SourceKey; message: string } | null>(null)
  const [retry, setRetry] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [highlight, setHighlight] = useState(false)
  const canvas = useRef<NetworkCanvasHandle>(null)
  const pages = useMemo(() => (isPhone() ? 2 : 5), [])

  // Research datasets load on demand (live data is already in memory).
  useEffect(() => {
    if (source === 'live') return
    let cancelled = false
    loadDatasetEdges(source, pages)
      .then((result) => {
        if (!cancelled) setDataset({ key: source, ...result })
      })
      .catch((e: unknown) => {
        if (!cancelled) setDatasetError({ key: source, message: e instanceof Error ? e.message : 'Unable to load dataset.' })
      })
    return () => {
      cancelled = true
    }
  }, [source, pages, retry])

  const liveEdges = useMemo(() => edgesFromLive(transactions), [transactions])
  const edges = source === 'live' ? liveEdges : dataset?.key === source ? dataset.edges : null
  const error = source !== 'live' && datasetError?.key === source && dataset?.key !== source ? datasetError.message : null
  const graph = useMemo(() => (edges ? buildGraph(edges) : null), [edges])

  const byId = useMemo(() => new Map(graph?.nodes.map((n) => [n.id, n]) ?? []), [graph])
  const selected = selectedId ? byId.get(selectedId) ?? null : null
  const suspiciousClusters = graph?.clusters.filter((c) => c.suspicious) ?? []
  const riskiest = useMemo(
    () =>
      [...(graph?.nodes ?? [])]
        .sort((a, b) => riskRank[b.risk] - riskRank[a.risk] || b.flaggedCount - a.flaggedCount || b.txCount - a.txCount)
        .slice(0, 8),
    [graph]
  )
  const info = sources.find((s) => s.key === source)!

  const chooseSource = (key: SourceKey) => {
    setSource(key)
    setSelectedId(null)
    setDatasetError(null)
  }

  const focusNode = (id: string) => {
    setSelectedId(id)
    canvas.current?.focus(id)
  }

  const focusCluster = (nodeIds: string[]) => {
    const top = nodeIds
      .map((id) => byId.get(id)!)
      .sort((a, b) => b.flaggedCount - a.flaggedCount || b.txCount - a.txCount)[0]
    if (top) focusNode(top.id)
  }

  return (
    <div className="flex flex-col gap-6 font-sans text-fg">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 font-display text-3xl font-semibold">Entity network</h1>
          <p className="m-0 flex flex-wrap items-center gap-2 text-sm text-fg-3">
            {info.kind === 'live' ? <Badge tone="signal">Live</Badge> : <Badge tone="info">Research dataset</Badge>}
            <span>{info.description}</span>
          </p>
        </div>
        <div role="group" aria-label="Data source" className="flex rounded-md border border-line bg-surface-1 p-1">
          {sources.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={source === s.key}
              onClick={() => chooseSource(s.key)}
              className={cn(
                'h-8 cursor-pointer rounded-sm border-0 px-3 text-sm transition-colors duration-(--duration-fast)',
                source === s.key ? 'bg-surface-3 text-fg' : 'bg-transparent text-fg-3 hover:text-fg-2',
                focusRing
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </header>

      {error ? (
        <ErrorState title="Dataset unavailable" message={error} onRetry={() => { setDatasetError(null); setRetry((n) => n + 1) }} />
      ) : !graph ? (
        <Card><div role="status"><span className="sr-only">Loading network</span><Skeleton height={480} /></div></Card>
      ) : graph.nodes.length === 0 ? (
        <EmptyState title="No connections to draw" description="This source has no transactions with both an account and a counterparty yet." />
      ) : (
        <>
          <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Nodes', graph.nodes.length],
              ['Links', graph.links.length],
              ['Clusters', graph.clusters.length],
              ['Suspicious clusters', suspiciousClusters.length],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-line bg-surface-1 px-4 py-3">
                <dt className="text-xs text-fg-3">{label}</dt>
                <dd className={cn('m-0 font-display text-xl tabular-nums', label === 'Suspicious clusters' && Number(value) > 0 ? 'text-risk-critical' : 'text-fg')}>
                  {Number(value).toLocaleString('en-IN')}
                </dd>
              </div>
            ))}
          </dl>
          {dataset && source !== 'live' && (
            <p className="m-0 -mt-3 text-xs text-fg-3">
              Showing the first {dataset.edges.length.toLocaleString('en-IN')} of {dataset.totalRows.toLocaleString('en-IN')} rows{isPhone() ? ' (reduced on phones)' : ''}.
            </p>
          )}

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="flex flex-col gap-3 p-3 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <Button
                  size="sm"
                  variant={highlight ? 'primary' : 'secondary'}
                  aria-pressed={highlight}
                  onClick={() => setHighlight((v) => !v)}
                  disabled={suspiciousClusters.length === 0}
                  icon={<ShieldAlert size={14} aria-hidden="true" />}
                >
                  Highlight suspicious
                </Button>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" aria-label="Zoom in" onClick={() => canvas.current?.zoomIn()}><Plus size={16} aria-hidden="true" /></Button>
                  <Button size="sm" variant="ghost" aria-label="Zoom out" onClick={() => canvas.current?.zoomOut()}><Minus size={16} aria-hidden="true" /></Button>
                  <Button size="sm" variant="ghost" aria-label="Fit graph to view" onClick={() => canvas.current?.fit()}><Maximize2 size={15} aria-hidden="true" /></Button>
                </div>
              </div>

              <div className="h-[55vh] min-h-72 lg:h-[600px]">
                <NetworkCanvas
                  ref={canvas}
                  graph={graph}
                  selectedId={selectedId}
                  highlightSuspicious={highlight}
                  onSelect={setSelectedId}
                  label={`Network of ${graph.nodes.length} accounts and merchants with ${graph.links.length} links and ${suspiciousClusters.length} suspicious clusters. Use the lists beside the graph to explore it with a keyboard.`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-xs text-fg-3">
                <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-full bg-fg-3" />Account</span>
                <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 bg-fg-3" />Merchant</span>
                <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-4 bg-risk-critical" />{source === 'live' ? 'Flagged payment' : 'Labelled fraud'}</span>
                <span>Color = highest risk · drag to pan · scroll or pinch to zoom · click a node</span>
              </div>
            </Card>

            <div className="flex flex-col gap-4">
              {selected ? (
                <NodeDetails
                  node={selected}
                  edges={edges ?? []}
                  neighbors={[...(graph.neighbors.get(selected.id) ?? [])].map((id) => byId.get(id)!).filter(Boolean)}
                  onClose={() => setSelectedId(null)}
                  onFocus={focusNode}
                  onOpenTransaction={onSelectTransaction}
                />
              ) : (
                <Card title="Suspicious clusters" subtitle="Connected groups containing flagged or fraud payments">
                  {suspiciousClusters.length === 0 ? (
                    <p className="m-0 text-sm text-fg-3">None in this data. No payment is flagged or labelled as fraud.</p>
                  ) : (
                    <ul className="m-0 flex max-h-64 list-none flex-col gap-1 overflow-y-auto p-0">
                      {suspiciousClusters.slice(0, 12).map((c) => (
                        <li key={c.id}>
                          <button type="button" onClick={() => focusCluster(c.nodeIds)} className={cn('flex w-full cursor-pointer items-center justify-between gap-3 rounded-md border-0 bg-transparent p-2 text-left text-sm hover:bg-surface-2', focusRing)}>
                            <span className="text-fg">Cluster {c.id}</span>
                            <span className="font-mono text-xs text-fg-3">{c.nodeIds.length} nodes · <span className="text-risk-critical">{c.flaggedCount} fraud</span></span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              )}

              <Card title="Highest-risk nodes">
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {riskiest.map((n) => (
                    <li key={n.id}>
                      <button type="button" onClick={() => focusNode(n.id)} className={cn('flex w-full cursor-pointer items-center justify-between gap-3 rounded-md border-0 bg-transparent p-2 text-left hover:bg-surface-2', n.id === selectedId && 'bg-surface-3', focusRing)}>
                        <span className="min-w-0 truncate font-mono text-sm text-fg">{n.label}</span>
                        <RiskBadge level={n.risk} />
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>

          <p className="m-0 text-xs text-fg-3">
            Device nodes are not shown: the backend does not record devices yet.
          </p>
        </>
      )}
    </div>
  )
}

function NodeDetails({
  node,
  edges,
  neighbors,
  onClose,
  onFocus,
  onOpenTransaction,
}: {
  node: GraphNode
  edges: EdgeInput[]
  neighbors: GraphNode[]
  onClose: () => void
  onFocus: (id: string) => void
  onOpenTransaction: (t: Transaction) => void
}) {
  const own = edges.filter((e) => e.source === node.id || e.target === node.id)
  const liveTx = own.map((e) => e.tx).filter((t): t is Transaction => Boolean(t))

  return (
    <Card
      title={<span className="font-mono text-base">{node.label}</span>}
      subtitle={node.kind === 'merchant' ? 'Merchant' : 'Account'}
      glow={node.risk === 'Critical' ? 'critical' : 'none'}
      actions={<Button size="sm" variant="ghost" aria-label="Close details" onClick={onClose}><X size={16} aria-hidden="true" /></Button>}
    >
      <div className="flex flex-col gap-4">
        <RiskBadge level={node.risk} />
        <dl className="m-0 grid grid-cols-3 gap-2 text-center">
          <div><dt className="text-xs text-fg-3">Payments</dt><dd className="m-0 font-mono text-lg text-fg">{node.txCount}</dd></div>
          <div><dt className="text-xs text-fg-3">Flagged</dt><dd className={cn('m-0 font-mono text-lg', node.flaggedCount ? 'text-risk-critical' : 'text-fg')}>{node.flaggedCount}</dd></div>
          <div><dt className="text-xs text-fg-3">Volume</dt><dd className="m-0 font-mono text-lg text-fg">{inr(node.volume, true)}</dd></div>
        </dl>

        <div>
          <p className="m-0 mb-2 text-xs text-fg-3">Connected to {neighbors.length}</p>
          <ul className="m-0 flex max-h-48 list-none flex-col gap-1 overflow-y-auto p-0">
            {neighbors.slice(0, 20).map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => onFocus(n.id)} className={cn('flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border-0 bg-transparent p-1.5 text-left hover:bg-surface-2', focusRing)}>
                  <span className="min-w-0 truncate font-mono text-xs text-fg-2">{n.kind === 'merchant' ? '■' : '●'} {n.label}</span>
                  <RiskBadge level={n.risk} />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {liveTx.length > 0 && (
          <div>
            <p className="m-0 mb-2 text-xs text-fg-3">Transactions</p>
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {liveTx.slice(0, 6).map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => onOpenTransaction(t)} className={cn('flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border-0 bg-transparent p-1.5 text-left hover:bg-surface-2', focusRing)}>
                    <span className="min-w-0 truncate font-mono text-xs text-signal">{t.id}</span>
                    <span className="font-mono text-xs text-fg">{inr(t.amount)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  )
}
